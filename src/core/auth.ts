// Email + password auth: Amazon Cognito checks passwords and emails codes (idp.ts); we keep the session as an
// HS256 JWT in an httpOnly cookie, plus the user's profile and plan in our table.
// CORE FILE — generated apps must not edit anything under src/core.
import { createHmac, timingSafeEqual } from "node:crypto";
import { deleteCustomer } from "./billing.js";
import { ConflictError, db, now } from "./db.js";
import { SMOKE_PREFIX, track } from "./events.js";
import { HttpError, json, requireFields, type Req, type Res, type Router, type User } from "./http.js";
import { t } from "./i18n.js";
import { idp, IdpError } from "./idp.js";
import { ipKey, rateLimit } from "./ratelimit.js";
import { requireSecret } from "./secrets.js";

const TOKEN_TTL_S = 60 * 60 * 24 * 30;
const MAX_FAILED_PER_HOUR = 10;
const SIGNUPS_PER_IP_HOUR = 10;
const RESETS_PER_EMAIL_HOUR = 3;
const RESET_TRIES_PER_IP_HOUR = 30;
// Cognito accepts up to 256; a lower cap keeps the request small and the rule the same everywhere.
const MAX_PASSWORD = 200;

// tokenVersion: bumped by revokeSessions(); tokens carry the version they were signed with (missing = 0).
type UserItem = User & {
  pk: string;
  sk: string;
  tokenVersion?: number;
  stripeCustomerId?: string;
  [k: string]: unknown;
};

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export async function signToken(userId: string, version = 0) {
  const secret = await requireSecret("JWT_SECRET");
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ sub: userId, v: version, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_S }),
  );
  const sig = createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

export async function verifyToken(token: string): Promise<{ userId: string; version: number } | undefined> {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return undefined;
  const secret = await requireSecret("JWT_SECRET");
  const expected = createHmac("sha256", secret).update(`${h}.${p}`).digest();
  const got = Buffer.from(s, "base64url");
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(p, "base64url").toString());
    if (typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return undefined;
    if (typeof payload.sub !== "string") return undefined;
    // Tokens signed before versions existed have no `v`: they count as version 0.
    return { userId: payload.sub, version: typeof payload.v === "number" ? payload.v : 0 };
  } catch {
    return undefined;
  }
}

const userKey = (userId: string) => ({ pk: `USER#${userId}`, sk: "PROFILE" });
const emailKey = (email: string) => ({ pk: `EMAIL#${email}`, sk: "EMAIL" });

export async function getUser(userId: string): Promise<User | undefined> {
  const k = userKey(userId);
  const item = await db().get<UserItem>(k.pk, k.sk);
  return item ? publicUser(item) : undefined;
}

export async function setPlan(userId: string, plan: User["plan"], extra: Record<string, unknown> = {}) {
  const k = userKey(userId);
  await db().patch(k.pk, k.sk, { plan, ...extra });
}

function publicUser(u: UserItem): User {
  return { id: u.id, email: u.email, plan: u.plan, createdAt: u.createdAt };
}

/**
 * The browser keeps its session in an httpOnly cookie, so page scripts (and any injected script) can't read it.
 * `__Host-` pins it to this host over HTTPS with Path=/. SameSite=Strict keeps other sites from sending it.
 */
export const SESSION_COOKIE = "__Host-bp_session";
const sessionCookie = (token: string) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TOKEN_TTL_S}`;
const clearedCookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** A JSON response that also sets (or, with no token, clears) the session cookie. */
function withSession(res: Res, token: string | undefined): Res {
  return { ...res, headers: { ...res.headers, "set-cookie": token ? sessionCookie(token) : clearedCookie } };
}

function cookieToken(req: Req) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=") || undefined;
  }
  return undefined;
}

// Bearer stays for API clients (the deploy's smoke checks, tests); browsers use the cookie.
export async function authenticate(req: Req): Promise<User | undefined> {
  const h = req.headers["authorization"] ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : cookieToken(req);
  if (!token) return undefined;
  const claims = await verifyToken(token);
  if (!claims) return undefined;
  const k = userKey(claims.userId);
  const item = await db().get<UserItem>(k.pk, k.sk);
  // A token signed before the last revokeSessions() is dead even though its signature and expiry are fine.
  if (!item || (item.tokenVersion ?? 0) !== claims.version) return undefined;
  return publicUser(item);
}

/** Logs the user out everywhere: every token issued so far stops working. Call it after a password change. */
export async function revokeSessions(userId: string) {
  const k = userKey(userId);
  await db().increment(k.pk, k.sk, { tokenVersion: 1 });
}

function normalizeEmail(e: string) {
  const email = e.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200)
    throw new HttpError(400, t("invalid_email"), "invalid_email");
  return email;
}

/** Maps Cognito's answers to our errors (en-US messages from i18n). */
function idpHttpError(e: unknown): never {
  if (!(e instanceof IdpError)) throw e;
  const map: Record<IdpError["kind"], [number, Parameters<typeof t>[0]]> = {
    exists: [409, "email_taken"],
    weak_password: [400, "weak_password"],
    bad_credentials: [401, "invalid_credentials"],
    unconfirmed: [403, "confirm_email"],
    bad_code: [400, "invalid_code"],
    expired_code: [400, "code_expired"],
    rate_limited: [429, "rate_limited"],
    invalid_input: [400, "invalid_input"],
  };
  const [status, code] = map[e.kind];
  throw new HttpError(status, t(code), code);
}

/**
 * The user's profile, created the first time they finish sign-up (Cognito holds the password, we hold the rest).
 * Our user id is Cognito's `sub`, so USER#<sub> in the table is the same user as in the Cognito console.
 */
async function ensureProfile(email: string, sub: string): Promise<UserItem> {
  const ref = await db().get(emailKey(email).pk, "EMAIL");
  const existing = ref ? await db().get<UserItem>(`USER#${ref.userId}`, "PROFILE") : undefined;
  if (existing) return existing;
  // Smoke checks sign up as *@smoke.invalid; those users are excluded from metrics and Bedrock.
  const userId = (ref?.userId as string | undefined) ?? (email.endsWith("@smoke.invalid") ? `${SMOKE_PREFIX}${sub}` : sub);
  if (!ref) {
    try {
      await db().put({ ...emailKey(email), userId }, { ifNotExists: true });
    } catch (e) {
      if (!(e instanceof ConflictError)) throw e;
      return ensureProfile(email, sub); // a parallel request created it first
    }
  }
  const user: UserItem = { ...userKey(userId), id: userId, email, plan: "free", createdAt: now() };
  await db().put(user);
  await track("signup", userId);
  return user;
}

async function startSession(email: string, sub: string, status = 200): Promise<Res> {
  const user = await ensureProfile(email, sub);
  const token = await signToken(user.id, user.tokenVersion);
  return withSession(json({ token, user: publicUser(user) }, status), token);
}

function checkPassword(password: string) {
  if (password.length < 8) throw new HttpError(400, t("weak_password"), "weak_password");
  if (password.length > MAX_PASSWORD) throw new HttpError(400, t("password_too_long"), "password_too_long");
}

const CODE_RE = /^\d{6}$/;
const needsCode = (email: string) => json({ confirm: true, email }, 202);

export function registerAuthRoutes(r: Router) {
  // 201 with a session when the account is ready, or 202 { confirm } while the emailed code is pending.
  r.post("/api/auth/signup", async (req) => {
    const body = requireFields(req.body, { email: "string", password: "string" });
    const email = normalizeEmail(body.email);
    // Caps account spam (each sign-up writes several items and sends an email) from one address.
    if (req.ip) await rateLimit(ipKey(req.ip), "signup", SIGNUPS_PER_IP_HOUR, "hour");
    checkPassword(body.password);
    let sub: string;
    try {
      const out = await idp().signUp(email, body.password);
      sub = out.sub;
      // Smoke users can't read email; they're deleted at the end of the check.
      if (!out.confirmed && email.endsWith("@smoke.invalid")) await idp().adminConfirm(email);
      else if (!out.confirmed) return needsCode(email);
    } catch (e) {
      // "exists" stays a 409 even with the right password: sign-up must not become a login without the lockout.
      // An unfinished sign-up recovers through Log in, which sends a fresh code.
      idpHttpError(e);
    }
    return startSession(email, sub, 201);
  });

  // The 6-digit code from the sign-up email. The page sends the password again so we can sign in right away.
  r.post("/api/auth/confirm", async (req) => {
    const body = requireFields(req.body, { email: "string", code: "string", password: "string" });
    const email = normalizeEmail(body.email);
    if (!CODE_RE.test(body.code)) throw new HttpError(400, t("invalid_code"), "invalid_code");
    if (body.password.length > MAX_PASSWORD) throw new HttpError(401, t("invalid_credentials"), "invalid_credentials");
    let sub: string;
    try {
      await idp().confirmSignUp(email, body.code);
      ({ sub } = await idp().signIn(email, body.password));
    } catch (e) {
      idpHttpError(e);
    }
    return startSession(email, sub, 201);
  });

  r.post("/api/auth/resend", async (req) => {
    const body = requireFields(req.body, { email: "string" });
    const email = normalizeEmail(body.email);
    if (req.ip) await rateLimit(ipKey(req.ip), "resend", SIGNUPS_PER_IP_HOUR, "hour");
    try {
      await idp().resendCode(email);
    } catch (e) {
      if (e instanceof IdpError && e.kind === "rate_limited") idpHttpError(e);
      // Anything else (unknown or already confirmed email) answers the same, so this can't probe accounts.
    }
    return json({ ok: true });
  });

  r.post("/api/auth/login", async (req) => {
    const body = requireFields(req.body, { email: "string", password: "string" });
    const email = normalizeEmail(body.email);
    const hour = new Date().toISOString().slice(0, 13);
    const throttle = await db().get(`THROTTLE#${email}`, hour);
    if (((throttle?.failed as number) ?? 0) >= MAX_FAILED_PER_HOUR)
      throw new HttpError(429, t("rate_limited"), "rate_limited");
    if (body.password.length > MAX_PASSWORD) throw new HttpError(401, t("invalid_credentials"), "invalid_credentials");
    let sub: string;
    try {
      ({ sub } = await idp().signIn(email, body.password));
    } catch (e) {
      if (e instanceof IdpError && e.kind === "unconfirmed") {
        // The right password, but sign-up wasn't finished: send a fresh code, under the same per-IP cap as
        // /api/auth/resend so repeated logins can't flood an inbox, and with Cognito's limit as a 429.
        if (req.ip) await rateLimit(ipKey(req.ip), "resend", SIGNUPS_PER_IP_HOUR, "hour");
        try {
          await idp().resendCode(email);
        } catch (e2) {
          idpHttpError(e2);
        }
        return needsCode(email);
      }
      if (e instanceof IdpError && e.kind === "bad_credentials") {
        await db().increment(`THROTTLE#${email}`, hour, { failed: 1 });
        // The counter holds the email outside USER#, so it must expire on its own (2 h covers its hour).
        await db().patch(`THROTTLE#${email}`, hour, { ttl: Math.floor(Date.now() / 1000) + 2 * 3600 });
      }
      idpHttpError(e);
    }
    const res = await startSession(email, sub);
    await track("login", JSON.parse(res.body).user.id);
    return res;
  });

  // BP-009: emails a 6-digit reset code. Known and unknown emails get the same answer, including the 429.
  r.post("/api/auth/forgot", async (req) => {
    const body = requireFields(req.body, { email: "string" });
    const email = normalizeEmail(body.email);
    if (req.ip) await rateLimit(ipKey(req.ip), "forgot", SIGNUPS_PER_IP_HOUR, "hour");
    await rateLimit(`THROTTLE#${email}`, "forgot", RESETS_PER_EMAIL_HOUR, "hour");
    try {
      await idp().forgotPassword(email);
    } catch (e) {
      if (!(e instanceof IdpError)) throw e;
      // Cognito refused to send (unconfirmed email, its own limit): logged, not told, so this can't probe accounts.
      console.warn(JSON.stringify({ level: "warn", path: req.path, idp: e.kind }));
    }
    return json({ ok: true });
  });

  // Code and new password in one call, as Cognito takes them. Logs out every other device, then signs in here.
  r.post("/api/auth/reset", async (req) => {
    const body = requireFields(req.body, { email: "string", code: "string", password: "string" });
    const email = normalizeEmail(body.email);
    if (!CODE_RE.test(body.code)) throw new HttpError(400, t("reset_code"), "invalid_code");
    checkPassword(body.password);
    if (req.ip) await rateLimit(ipKey(req.ip), "reset", RESET_TRIES_PER_IP_HOUR, "hour");
    let sub: string;
    try {
      await idp().resetPassword(email, body.code, body.password);
      // Right after the change, so a failure further down can't leave old sessions alive.
      const ref = await db().get(emailKey(email).pk, "EMAIL");
      if (ref) await revokeSessions(ref.userId as string);
      // The wrong guesses that led here shouldn't lock out the new password.
      await db().delete(`THROTTLE#${email}`, new Date().toISOString().slice(0, 13));
      ({ sub } = await idp().signIn(email, body.password));
    } catch (e) {
      // One answer for wrong, expired and no such account: telling them apart would reveal who has one.
      if (e instanceof IdpError && ["bad_code", "expired_code", "bad_credentials", "unconfirmed"].includes(e.kind))
        throw new HttpError(400, t("reset_code"), "invalid_code");
      idpHttpError(e);
    }
    return startSession(email, sub);
  });

  r.get("/api/auth/me", async (req) => json({ user: req.user }), "user");

  r.post("/api/auth/logout", async () => withSession(json({ ok: true }), undefined));

  // LGPD: users can delete their account and every item stored under USER#<id>.
  // Apps must keep all personal data under pk=USER#<id> so this stays complete.
  r.delete(
    "/api/auth/me",
    async (req) => {
      const user = req.user!;
      const profile = await db().get<UserItem>(userKey(user.id).pk, userKey(user.id).sk);
      // Cancel billing first: if Stripe fails, nothing is deleted and the user can retry.
      if (profile?.stripeCustomerId) await deleteCustomer(profile.stripeCustomerId);
      await idp().adminDelete(user.email); // the login goes before the data, so a failure leaves a usable account
      const items = await db().query(`USER#${user.id}`);
      for (const it of items) await db().delete(it.pk, it.sk);
      await db().delete(emailKey(user.email).pk, "EMAIL");
      return withSession(json({ deleted: true }), undefined);
    },
    "user",
  );
}
