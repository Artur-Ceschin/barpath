// BP-035: sign-up and login on Cognito (in-memory stand-in here), with our own session cookie on top.
import { afterEach, describe, expect, it, vi } from "vitest";
import { IdpError, memoryIdp } from "../src/core/idp.js";
import { expireUnconfirmed, handle } from "../src/core/handler.js";
import { db } from "../src/core/db.js";
import { call, resetDb } from "./helpers.js";

afterEach(resetDb);

const email = "maya@test.local", password = "password123";
const signupPending = async () => {
  memoryIdp.requireConfirmation = true;
  return call("POST", "/api/auth/signup", { body: { email, password } });
};

describe("sign-up with an emailed code", () => {
  it("answers 202 with no session until the code is confirmed", async () => {
    const r = await signupPending();
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ confirm: true, email });
    expect(r.body.token).toBeUndefined();
    expect(await db().get(`EMAIL#${email}`, "EMAIL")).toBeUndefined(); // no profile before the code
  });

  it("the right code creates the profile and signs in", async () => {
    await signupPending();
    const r = await call("POST", "/api/auth/confirm", { body: { email, code: memoryIdp.codeFor(email), password } });
    expect(r.status).toBe(201);
    expect(r.body.user.email).toBe(email);
    expect((await call("GET", "/api/auth/me", { token: r.body.token })).status).toBe(200);
  });

  it("a wrong or malformed code is a 400 and creates nothing", async () => {
    await signupPending();
    const wrong = memoryIdp.codeFor(email) === "000000" ? "111111" : "000000";
    expect((await call("POST", "/api/auth/confirm", { body: { email, code: wrong, password } })).body.error).toBe("invalid_code");
    expect((await call("POST", "/api/auth/confirm", { body: { email, code: "12ab", password } })).status).toBe(400);
    expect(await db().get(`EMAIL#${email}`, "EMAIL")).toBeUndefined();
  });

  it("logging in before confirming sends a fresh code instead of a session", async () => {
    await signupPending();
    const first = memoryIdp.codeFor(email);
    vi.spyOn(Math, "random").mockReturnValueOnce(first === "100000" ? 0.5 : 0);
    const r = await call("POST", "/api/auth/login", { body: { email, password } });
    expect(r.status).toBe(202);
    expect(r.body.confirm).toBe(true);
    expect(memoryIdp.codeFor(email)).not.toBe(first);
  });

  it("an existing email stays a 409, even with the right password (no login without the lockout)", async () => {
    expect((await call("POST", "/api/auth/signup", { body: { email, password } })).status).toBe(201);
    expect((await call("POST", "/api/auth/signup", { body: { email, password } })).status).toBe(409);
  });

  it("resend answers the same for unknown emails, so it can't probe accounts", async () => {
    expect((await call("POST", "/api/auth/resend", { body: { email: "nobody@test.local" } })).body).toEqual({ ok: true });
  });

  it("smoke-check users are confirmed by the server, since they can't read email", async () => {
    memoryIdp.requireConfirmation = true;
    const r = await call("POST", "/api/auth/signup", { body: { email: "deploy-1@smoke.invalid", password } });
    expect(r.status).toBe(201);
    expect(r.body.user.id).toMatch(/^smoke-/);
  });
});

describe("one id in both systems", () => {
  it("our user id is Cognito's sub, so USER#<id> matches the user in the Cognito console", async () => {
    const r = await call("POST", "/api/auth/signup", { body: { email, password } });
    const { sub } = await memoryIdp.signIn(email, password);
    expect(r.body.user.id).toBe(sub);
    expect(await db().get(`USER#${sub}`, "PROFILE")).toBeDefined();
  });
});

describe("account deletion", () => {
  it("removes the login from Cognito, so the email can sign up again", async () => {
    const { body } = await call("POST", "/api/auth/signup", { body: { email, password } });
    expect((await call("DELETE", "/api/auth/me", { token: body.token })).status).toBe(200);
    expect((await call("POST", "/api/auth/login", { body: { email, password } })).status).toBe(401);
    expect((await call("POST", "/api/auth/signup", { body: { email, password } })).status).toBe(201);
  });
});

describe("login on an unconfirmed account (BP-036)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("answers 429, not 500, when Cognito refuses another code", async () => {
    await signupPending();
    vi.spyOn(memoryIdp, "resendCode").mockRejectedValue(new IdpError("rate_limited"));
    const r = await call("POST", "/api/auth/login", { body: { email, password } });
    expect(r.status).toBe(429);
    expect(r.body.error).toBe("rate_limited");
  });

  it("stops sending codes after the per-IP resend limit", async () => {
    await signupPending();
    const resend = vi.spyOn(memoryIdp, "resendCode");
    const login = () =>
      handle({
        method: "POST", path: "/api/auth/login", query: {}, params: {}, ip: "203.0.113.20",
        rawBody: JSON.stringify({ email, password }), body: { email, password },
        headers: { host: "test.local", "content-type": "application/json" },
      });
    for (let i = 0; i < 10; i++) expect((await login()).status).toBe(202);
    expect((await login()).status).toBe(429);
    expect(resend).toHaveBeenCalledTimes(10);
  });
});

describe("expiring unconfirmed sign-ups (BP-037)", () => {
  afterEach(() => vi.useRealTimers());

  it("frees an email held by a sign-up left unconfirmed for over 24 hours", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-10T08:00:00Z"), toFake: ["Date"] });
    await signupPending(); // someone else signed up with this email and never entered the code
    expect((await call("POST", "/api/auth/signup", { body: { email, password: "other-password" } })).status).toBe(409);
    vi.setSystemTime(new Date("2026-12-11T09:00:00Z"));
    expect(await expireUnconfirmed()).toEqual({ deleted: 1 });
    const r = await call("POST", "/api/auth/signup", { body: { email, password: "other-password" } });
    expect(r.status).toBe(202); // the real owner gets a fresh code
  });

  it("keeps confirmed accounts and sign-ups from the last 24 hours", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-10T08:00:00Z"), toFake: ["Date"] });
    await call("POST", "/api/auth/signup", { body: { email: "done@test.local", password } }); // confirmed
    await signupPending();
    vi.setSystemTime(new Date("2026-12-11T07:00:00Z")); // 23 hours later
    expect(await expireUnconfirmed()).toEqual({ deleted: 0 });
    vi.setSystemTime(new Date("2026-12-20T08:00:00Z"));
    expect(await expireUnconfirmed()).toEqual({ deleted: 1 });
    expect((await call("POST", "/api/auth/login", { body: { email: "done@test.local", password } })).status).toBe(200);
  });
});

describe("input Cognito refuses (BP-039)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("answers 400 with a hint, not a 500, on sign-up and login", async () => {
    vi.spyOn(memoryIdp, "signUp").mockRejectedValue(new IdpError("invalid_input"));
    vi.spyOn(memoryIdp, "signIn").mockRejectedValue(new IdpError("invalid_input"));
    for (const path of ["/api/auth/signup", "/api/auth/login"]) {
      const r = await call("POST", path, { body: { email, password } });
      expect(r.status).toBe(400);
      expect(r.body.error).toBe("invalid_input");
    }
  });
});

describe("password reset (BP-009)", () => {
  afterEach(() => vi.restoreAllMocks());
  const next = "new-password-1";
  const signup = () => call("POST", "/api/auth/signup", { body: { email, password } });
  const forgot = (e = email) => call("POST", "/api/auth/forgot", { body: { email: e } });
  const reset = (code: string | undefined, over = {}) => call("POST", "/api/auth/reset", { body: { email, code, password: next, ...over } });
  const login = (p: string) => call("POST", "/api/auth/login", { body: { email, password: p } });

  it("the code sets the new password, signs in here and logs out every other device", async () => {
    const old = (await signup()).body;
    expect((await forgot()).body).toEqual({ ok: true });
    const r = await reset(memoryIdp.codeFor(email));
    expect(r.status).toBe(200);
    expect(r.body.user.id).toBe(old.user.id);
    expect((await call("GET", "/api/auth/me", { token: r.body.token })).status).toBe(200);
    expect((await call("GET", "/api/auth/me", { token: old.token })).status).toBe(401);
    expect((await login(password)).status).toBe(401);
    expect((await login(next)).status).toBe(200);
  });

  it("answers the same for known, unknown and unconfirmed emails, limit included", async () => {
    await signup();
    memoryIdp.requireConfirmation = true;
    await call("POST", "/api/auth/signup", { body: { email: "pending@test.local", password } });
    for (const e of [email, "nobody@test.local", "pending@test.local"]) {
      for (let i = 0; i < 3; i++) expect((await forgot(e)).body, e).toEqual({ ok: true });
      expect((await forgot(e)).status, e).toBe(429);
    }
  });

  it("a wrong, used, expired or unknown-account code gets one and the same answer", async () => {
    await signup();
    await forgot();
    const code = memoryIdp.codeFor(email)!;
    const wrong = await reset(code === "000000" ? "111111" : "000000");
    expect(wrong.status).toBe(400);
    expect((await login(password)).status).toBe(200); // nothing changed
    expect((await reset(code)).status).toBe(200);
    const used = await reset(code);
    const unknown = await reset(code, { email: "nobody@test.local" });
    vi.spyOn(memoryIdp, "resetPassword").mockRejectedValue(new IdpError("expired_code"));
    const expired = await reset(code);
    for (const r of [used, unknown, expired]) expect([r.status, r.body]).toEqual([wrong.status, wrong.body]);
  });

  it("refuses a short password without using up the code", async () => {
    await signup();
    await forgot();
    expect((await reset(memoryIdp.codeFor(email), { password: "short" })).body.error).toBe("weak_password");
    expect((await reset(memoryIdp.codeFor(email))).status).toBe(200);
  });

  it("lifts the login lockout, so the new password works right away", async () => {
    await signup();
    for (let i = 0; i < 10; i++) await login("wrong-password");
    expect((await login(password)).status).toBe(429);
    await forgot();
    await reset(memoryIdp.codeFor(email));
    expect((await login(next)).status).toBe(200);
  });

  it("caps reset attempts per IP", async () => {
    const body = { email, code: "000000", password: next };
    const attempt = () => handle({
      method: "POST", path: "/api/auth/reset", query: {}, params: {}, ip: "203.0.113.30",
      rawBody: JSON.stringify(body), body, headers: { host: "test.local", "content-type": "application/json" },
    });
    for (let i = 0; i < 30; i++) expect((await attempt()).status).toBe(400);
    expect((await attempt()).status).toBe(429);
  });
});
