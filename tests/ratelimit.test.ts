// Rate limits (BP-032): per-IP caps on public writes, a daily cap on Pro plan rebuilds.
import { beforeEach, describe, expect, it } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { db } from "../src/core/db.js";
import { handle } from "../src/core/handler.js";
import { ipKey } from "../src/core/ratelimit.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

// call() can't set the client IP, so these go through handle() directly.
const from = (ip: string | undefined, method: string, path: string, body: unknown) =>
  handle({
    method, path, query: {}, params: {}, rawBody: JSON.stringify(body), body, ip,
    headers: { host: "test.local", "content-type": "application/json" },
  });
const signupFrom = (ip: string | undefined, n: number) =>
  from(ip, "POST", "/api/auth/signup", { email: `s${n}-${Math.random()}@test.local`, password: "password123" });

describe("per-IP limits", () => {
  it("caps sign-ups at 10 an hour per IP, without touching other IPs", async () => {
    for (let i = 0; i < 10; i++) expect((await signupFrom("203.0.113.7", i)).status).toBe(201);
    const over = await signupFrom("203.0.113.7", 10);
    expect(over.status).toBe(429);
    expect(JSON.parse(over.body).error).toBe("rate_limited");
    expect((await signupFrom("198.51.100.2", 11)).status).toBe(201);
  });

  it("caps public events at 600 an hour per IP", async () => {
    for (let i = 0; i < 600; i++) await from("203.0.113.8", "POST", "/api/events", { event: "pageview" });
    expect((await from("203.0.113.8", "POST", "/api/events", { event: "pageview" })).status).toBe(429);
  });

  it("stores a hash of the IP with an expiry, never the address", async () => {
    await signupFrom("203.0.113.9", 0);
    const items = await db().query(ipKey("203.0.113.9"));
    expect(items).toHaveLength(1);
    expect(JSON.stringify(items)).not.toContain("203.0.113.9");
    expect(items[0]!.ttl as number).toBeGreaterThan(Date.now() / 1000);
  });

  it("no client IP (local dev, tests) means no IP limit", async () => {
    for (let i = 0; i < 12; i++) expect((await signupFrom(undefined, i)).status).toBe(201);
  });
});

describe("Pro plan rebuilds", () => {
  it("stop after 10 a day with a clear message", async () => {
    const { token, user } = await signup();
    await setPlan(user.id, "pro");
    for (let i = 0; i < 10; i++) expect((await call("POST", "/api/plan", { token })).status).toBe(201);
    const over = await call("POST", "/api/plan", { token });
    expect(over.status).toBe(429);
    expect(over.body.message).toBe("You've rebuilt your plan 10 times today. Try again tomorrow.");
  });

  it("the counter lives under the user, so account deletion removes it", async () => {
    const { token, user } = await signup();
    await setPlan(user.id, "pro");
    await call("POST", "/api/plan", { token });
    expect((await db().query(`USER#${user.id}`, { prefix: "RATE#plan#" })).length).toBe(1);
    await call("DELETE", "/api/auth/me", { token });
    expect(await db().query(`USER#${user.id}`)).toHaveLength(0);
  });
});
