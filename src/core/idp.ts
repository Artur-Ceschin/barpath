// Identity provider: Amazon Cognito in AWS, in-memory for tests and `pnpm dev` (no COGNITO_CLIENT_ID).
// Cognito stores and checks passwords and emails the codes; our own session cookie (auth.ts) does the rest,
// so the page only ever talks to this app and our screens stay ours.
import { randomUUID } from "node:crypto";
import {
  AdminConfirmSignUpCommand, AdminDeleteUserCommand, CognitoIdentityProviderClient, ConfirmForgotPasswordCommand, ListUsersCommand,
  ConfirmSignUpCommand, ForgotPasswordCommand, InitiateAuthCommand, ResendConfirmationCodeCommand, SignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";

export type IdpErrorKind =
  | "exists" | "weak_password" | "bad_credentials" | "unconfirmed" | "bad_code" | "expired_code" | "rate_limited"
  | "invalid_input";

export class IdpError extends Error {
  constructor(public kind: IdpErrorKind) {
    super(kind);
  }
}

export interface Idp {
  /** Creates the user; `confirmed` is false while the emailed code is pending. `sub` is Cognito's user id. */
  signUp(email: string, password: string): Promise<{ confirmed: boolean; sub: string }>;
  confirmSignUp(email: string, code: string): Promise<void>;
  resendCode(email: string): Promise<void>;
  /** Throws bad_credentials or unconfirmed; resolves with the user's `sub` when the password is right. */
  signIn(email: string, password: string): Promise<{ sub: string }>;
  /** Emails a reset code. Resolves the same whether or not the account exists. */
  forgotPassword(email: string): Promise<void>;
  resetPassword(email: string, code: string, password: string): Promise<void>;
  /** Server-side only: smoke-check users can't receive email. */
  adminConfirm(email: string): Promise<void>;
  /** Removes the user; a user that's already gone is fine. */
  adminDelete(email: string): Promise<void>;
  /** Deletes users who never confirmed their email and signed up before `cutoff`. Returns how many. */
  deleteUnconfirmedBefore(cutoff: Date): Promise<number>;
}

const COGNITO_ERRORS: Record<string, IdpErrorKind> = {
  UsernameExistsException: "exists",
  InvalidPasswordException: "weak_password",
  NotAuthorizedException: "bad_credentials",
  UserNotFoundException: "bad_credentials",
  InvalidParameterException: "invalid_input", // an email or password format Cognito refuses, e.g. spaces at the ends
  UserNotConfirmedException: "unconfirmed",
  CodeMismatchException: "bad_code",
  ExpiredCodeException: "expired_code",
  LimitExceededException: "rate_limited",
  TooManyRequestsException: "rate_limited",
  TooManyFailedAttemptsException: "rate_limited",
};

class CognitoIdp implements Idp {
  private client = new CognitoIdentityProviderClient({});
  private get clientId() {
    return process.env.COGNITO_CLIENT_ID!;
  }
  private get poolId() {
    return process.env.COGNITO_USER_POOL_ID!;
  }

  /** Runs one Cognito call, turning its named errors into IdpError. */
  private async call<T>(fn: (c: CognitoIdentityProviderClient) => Promise<T>): Promise<T> {
    try {
      return await fn(this.client);
    } catch (e) {
      const kind = COGNITO_ERRORS[(e as Error).name];
      if (kind) throw new IdpError(kind);
      throw e;
    }
  }

  async signUp(email: string, password: string) {
    const out = await this.call((c) => c.send(new SignUpCommand({
      ClientId: this.clientId, Username: email, Password: password, UserAttributes: [{ Name: "email", Value: email }],
    })));
    return { confirmed: !!out.UserConfirmed, sub: out.UserSub! };
  }
  async confirmSignUp(email: string, code: string) {
    await this.call((c) => c.send(new ConfirmSignUpCommand({ ClientId: this.clientId, Username: email, ConfirmationCode: code })));
  }
  async resendCode(email: string) {
    await this.call((c) => c.send(new ResendConfirmationCodeCommand({ ClientId: this.clientId, Username: email })));
  }
  async signIn(email: string, password: string) {
    const out = await this.call((c) => c.send(new InitiateAuthCommand({
      ClientId: this.clientId, AuthFlow: "USER_PASSWORD_AUTH", AuthParameters: { USERNAME: email, PASSWORD: password },
    })));
    // A challenge (e.g. a new password set by an admin) isn't a finished login; our screens don't offer one.
    const idToken = out.AuthenticationResult?.IdToken;
    if (!idToken) throw new IdpError("bad_credentials");
    // The token came straight from Cognito over TLS in this call, so reading its payload needs no signature check.
    return { sub: JSON.parse(Buffer.from(idToken.split(".")[1]!, "base64url").toString()).sub as string };
  }
  async forgotPassword(email: string) {
    await this.call((c) => c.send(new ForgotPasswordCommand({ ClientId: this.clientId, Username: email })));
  }
  async resetPassword(email: string, code: string, password: string) {
    await this.call((c) => c.send(new ConfirmForgotPasswordCommand({ ClientId: this.clientId, Username: email, ConfirmationCode: code, Password: password })));
  }
  async adminConfirm(email: string) {
    await this.call((c) => c.send(new AdminConfirmSignUpCommand({ UserPoolId: this.poolId, Username: email })));
  }
  async adminDelete(email: string) {
    try {
      await this.client.send(new AdminDeleteUserCommand({ UserPoolId: this.poolId, Username: email }));
    } catch (e) {
      if ((e as Error).name !== "UserNotFoundException") throw e;
    }
  }
  async deleteUnconfirmedBefore(cutoff: Date) {
    let deleted = 0;
    let token: string | undefined;
    do {
      const page = await this.client.send(new ListUsersCommand({
        UserPoolId: this.poolId, Filter: 'cognito:user_status = "UNCONFIRMED"', Limit: 60, PaginationToken: token,
      }));
      for (const u of page.Users ?? []) {
        if (!u.Username || !u.UserCreateDate || u.UserCreateDate >= cutoff) continue;
        await this.client.send(new AdminDeleteUserCommand({ UserPoolId: this.poolId, Username: u.Username }));
        deleted++;
      }
      token = page.PaginationToken;
    } while (token);
    return deleted;
  }
}

/** Behaves like the Cognito pool (min 8 characters, 6-digit codes). Codes are readable for tests and printed in dev. */
export class MemoryIdp implements Idp {
  /** Off by default so tests and `pnpm dev` sign up in one step; tests turn it on, and `AUTH_CONFIRM=1 pnpm dev`
   * shows the code screen (the code is printed in the terminal). */
  requireConfirmation = process.env.AUTH_CONFIRM === "1";
  private users = new Map<string, { sub: string; password: string; confirmed: boolean; createdAt: Date; code?: string; resetCode?: string }>();

  reset() {
    this.users.clear();
    this.requireConfirmation = process.env.AUTH_CONFIRM === "1";
  }
  /** The last code emailed to this address (sign-up or reset). */
  codeFor(email: string) {
    const u = this.users.get(email);
    return u?.resetCode ?? u?.code;
  }
  private newCode(email: string) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (process.env.NODE_ENV !== "test" && !process.env.VITEST) console.log(`[dev] code for ${email}: ${code}`);
    return code;
  }

  async signUp(email: string, password: string) {
    if (this.users.has(email)) throw new IdpError("exists");
    if (password.length < 8) throw new IdpError("weak_password");
    const confirmed = !this.requireConfirmation, sub = randomUUID();
    this.users.set(email, { sub, password, confirmed, createdAt: new Date(), code: confirmed ? undefined : this.newCode(email) });
    return { confirmed, sub };
  }
  async confirmSignUp(email: string, code: string) {
    const u = this.users.get(email);
    if (!u || u.code !== code) throw new IdpError("bad_code");
    u.confirmed = true;
    u.code = undefined;
  }
  async resendCode(email: string) {
    const u = this.users.get(email);
    if (u && !u.confirmed) u.code = this.newCode(email);
  }
  async signIn(email: string, password: string) {
    const u = this.users.get(email);
    if (!u || u.password !== password) throw new IdpError("bad_credentials");
    if (!u.confirmed) throw new IdpError("unconfirmed");
    return { sub: u.sub };
  }
  async forgotPassword(email: string) {
    const u = this.users.get(email);
    if (u && !u.confirmed) throw new IdpError("invalid_input"); // like Cognito: no verified email to send to
    if (u) u.resetCode = this.newCode(email);
  }
  async resetPassword(email: string, code: string, password: string) {
    const u = this.users.get(email);
    if (!u?.resetCode || u.resetCode !== code) throw new IdpError("bad_code");
    if (password.length < 8) throw new IdpError("weak_password");
    u.password = password;
    u.resetCode = undefined;
  }
  async adminConfirm(email: string) {
    const u = this.users.get(email);
    if (u) u.confirmed = true;
  }
  async adminDelete(email: string) {
    this.users.delete(email);
  }
  async deleteUnconfirmedBefore(cutoff: Date) {
    let deleted = 0;
    for (const [email, u] of this.users) {
      if (u.confirmed || u.createdAt >= cutoff) continue;
      this.users.delete(email);
      deleted++;
    }
    return deleted;
  }
}

export const memoryIdp = new MemoryIdp();
let cognito: CognitoIdp | undefined;

export function idp(): Idp {
  if (!process.env.COGNITO_CLIENT_ID) return memoryIdp;
  if (!cognito) cognito = new CognitoIdp();
  return cognito;
}
