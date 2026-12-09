// Cookie sessions (BP-031): the browser's session lives in an httpOnly cookie, guarded against CSRF.
import { beforeEach, describe, expect, it } from "vitest";
import { revokeSessions, SESSION_COOKIE } from "../src/core/auth.js";
import { handle } from "../src/core/handler.js";
import type { Res } from "../src/core/http.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

// call() drops response headers, so these go through handle() directly.
async function raw(method: string, path: string, headers: Record<string, string> = {}, body?: unknown): Promise<Res> {
  const rawBody = body === undefined ? "" : JSON.stringify(body);
  return handle({
    method, path, query: {}, params: {}, rawBody, body,
    headers: { host: "test.local", "content-type": "application/json", ...headers },
  });
}

const cookieOf = (res: Res) => res.headers?.["set-cookie"] ?? "";
const sessionFrom = (res: Res) => cookieOf(res).split(";")[0]!; // "__Host-bp_session=<jwt>"

async function login() {
  const email = `c${Date.now()}${Math.random()}@test.local`;
  await call("POST", "/api/auth/signup", { body: { email, password: "password123" } });
  return raw("POST", "/api/auth/login", {}, { email, password: "password123" });
}

describe("session cookie", () => {
  it("login sets an httpOnly, Secure, SameSite=Strict host cookie that signs the user in", async () => {
    const res = await login();
    const cookie = cookieOf(res);
    expect(cookie.startsWith(`${SESSION_COOKIE}=`)).toBe(true);
    for (const attr of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) expect(cookie).toContain(attr);
    const me = await raw("GET", "/api/auth/me", { cookie: `theme=dark; ${sessionFrom(res)}` });
    expect(me.status).toBe(200);
  });

  it("logout clears the cookie", async () => {
    const res = await raw("POST", "/api/auth/logout");
    expect(cookieOf(res)).toMatch(new RegExp(`^${SESSION_COOKIE}=;.*Max-Age=0`));
  });

  it("a revoked session's cookie gets 401", async () => {
    const res = await login();
    const userId = JSON.parse(res.body).user.id;
    await revokeSessions(userId);
    expect((await raw("GET", "/api/auth/me", { cookie: sessionFrom(res) })).status).toBe(401);
  });

  it("an old localStorage token moves into the cookie without exposing a token", async () => {
    const { token } = await signup();
    const res = await raw("POST", "/api/auth/session", { authorization: `Bearer ${token}` });
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body).token).toBeUndefined();
    expect((await raw("GET", "/api/auth/me", { cookie: sessionFrom(res) })).status).toBe(200);
    expect((await raw("POST", "/api/auth/session")).status).toBe(401);
  });

  it("the moved cookie keeps the token version, so a later revoke still logs it out", async () => {
    const { token, user } = await signup();
    await revokeSessions(user.id);
    expect((await raw("POST", "/api/auth/session", { authorization: `Bearer ${token}` })).status).toBe(401);
  });

  it("deleting the account clears the cookie", async () => {
    const res = await login();
    const del = await raw("DELETE", "/api/auth/me", { cookie: sessionFrom(res) });
    expect(del.status).toBe(200);
    expect(cookieOf(del)).toContain("Max-Age=0");
  });
});

describe("CSRF guard", () => {
  it("refuses a state-changing request from another origin", async () => {
    const res = await login();
    const evil = await raw("DELETE", "/api/auth/me", { cookie: sessionFrom(res), origin: "https://evil.example" });
    expect(evil.status).toBe(403);
    // The account is still there.
    expect((await raw("GET", "/api/auth/me", { cookie: sessionFrom(res) })).status).toBe(200);
  });

  it("refuses cross-site and same-site fetch metadata, and a null origin", async () => {
    const probes: Record<string, string>[] = [{ "sec-fetch-site": "cross-site" }, { "sec-fetch-site": "same-site" }, { origin: "null" }];
    for (const h of probes) {
      expect((await raw("POST", "/api/auth/logout", h)).status).toBe(403);
    }
  });

  it("allows same-origin requests, reads, and callers without Origin (Stripe, smoke checks)", async () => {
    const same = { origin: "https://test.local", "sec-fetch-site": "same-origin" };
    expect((await raw("POST", "/api/auth/logout", same)).status).toBe(200);
    expect((await raw("GET", "/api/health", { origin: "https://evil.example" })).status).toBe(200);
    expect((await raw("POST", "/api/auth/logout")).status).toBe(200);
  });
});
