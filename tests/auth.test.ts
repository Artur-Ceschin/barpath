// Session revocation (BP-025): tokens are stateless JWTs, so revoking them relies on the user's tokenVersion.
import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { revokeSessions } from "../src/core/auth.js";
import { requireSecret } from "../src/core/secrets.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

const login = async (email: string) =>
  (await call("POST", "/api/auth/login", { body: { email, password: "password123" } })).body.token as string;

describe("sessions", () => {
  it("revokeSessions logs out every device, and the next login works", async () => {
    const { token, user } = await signup("r@test.local");
    const other = await login("r@test.local");
    await revokeSessions(user.id);
    expect((await call("GET", "/api/auth/me", { token })).status).toBe(401);
    expect((await call("GET", "/api/auth/me", { token: other })).status).toBe(401);
    const fresh = await login("r@test.local");
    expect((await call("GET", "/api/auth/me", { token: fresh })).status).toBe(200);
  });

  it("keeps tokens issued before versions existed working until the first revoke", async () => {
    const { user } = await signup("old@test.local");
    // The pre-BP-025 token shape: sub and exp, no `v`. Users already logged in must not be kicked out by the deploy.
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 60 })}`;
    const sig = createHmac("sha256", await requireSecret("JWT_SECRET")).update(head).digest("base64url");
    const legacy = `${head}.${sig}`;
    expect((await call("GET", "/api/auth/me", { token: legacy })).status).toBe(200);
    await revokeSessions(user.id);
    expect((await call("GET", "/api/auth/me", { token: legacy })).status).toBe(401);
  });
});
