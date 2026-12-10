// Session revocation (BP-025): tokens are stateless JWTs, so revoking them relies on the user's tokenVersion.
// Account hardening (BP-030): password cap, expiring login throttles, billing on deletion, webhook retries.
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revokeSessions, setPlan } from "../src/core/auth.js";
import { db, memoryDb } from "../src/core/db.js";
import { requireSecret, resetSecrets } from "../src/core/secrets.js";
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

describe("account hardening (BP-030)", () => {
  it("caps the password at 200 characters without hashing it", async () => {
    const long = "x".repeat(201);
    const r = await call("POST", "/api/auth/signup", { body: { email: "long@test.local", password: long } });
    expect(r.body.code ?? r.body.error?.code ?? r.raw).toMatch(/password_too_long/);
    expect(r.status).toBe(400);
    await signup("cap@test.local");
    expect((await call("POST", "/api/auth/login", { body: { email: "cap@test.local", password: long } })).status).toBe(401);
    // Without the cap this is a hashed wrong password, which writes a failed-login counter; the early return skips it.
    const hour = new Date().toISOString().slice(0, 13);
    expect(await db().get("THROTTLE#cap@test.local", hour)).toBeUndefined();
  });

  it("lets failed-login counters expire, since they hold the email outside the user's data", async () => {
    await call("POST", "/api/auth/login", { body: { email: "nobody@test.local", password: "wrong-pass" } });
    const hour = new Date().toISOString().slice(0, 13);
    const item = await db().get("THROTTLE#nobody@test.local", hour);
    expect(item?.failed).toBe(1);
    expect(item?.ttl).toBeGreaterThan(Date.now() / 1000);
  });
});

describe("account deletion with a subscription (BP-030)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.STRIPE_SECRET_KEY;
    resetSecrets();
  });

  async function payingUser(customer: string) {
    const { token, user } = await signup();
    await setPlan(user.id, "pro", { stripeCustomerId: customer });
    await db().put({ pk: `STRIPE_CUS#${customer}`, sk: "C", userId: user.id });
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
    resetSecrets();
    return token;
  }

  it("deletes the Stripe customer (cancelling the subscription) before the data", async () => {
    const token = await payingUser("cus_1");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "cus_1", deleted: true })));
    vi.stubGlobal("fetch", fetchMock);
    expect((await call("DELETE", "/api/auth/me", { token })).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith("https://api.stripe.com/v1/customers/cus_1", expect.objectContaining({ method: "DELETE" }));
    expect(await db().get("STRIPE_CUS#cus_1", "C")).toBeUndefined();
  });

  it("keeps the account when Stripe fails, so the user is never charged for a deleted account", async () => {
    const token = await payingUser("cus_2");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { message: "Stripe is down" } }), { status: 500 })));
    expect((await call("DELETE", "/api/auth/me", { token })).status).toBe(502);
    expect((await call("GET", "/api/auth/me", { token })).status).toBe(200);
  });
});

describe("Stripe webhook retries (BP-030)", () => {
  afterEach(() => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    resetSecrets();
  });

  it("runs a retried event again when the first delivery failed", async () => {
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    resetSecrets();
    const { token, user } = await signup();
    const send = () => {
      const body = JSON.stringify({ id: "evt_retry", type: "checkout.session.completed", data: { object: { metadata: { userId: user.id }, customer: "cus_r" } } });
      const ts = Math.floor(Date.now() / 1000);
      const sig = createHmac("sha256", "whsec_test").update(`${ts}.${body}`).digest("hex");
      return call("POST", "/api/billing/webhook", { rawBody: body, headers: { "stripe-signature": `t=${ts},v1=${sig}` } });
    };
    // First delivery fails while handling (the DB write of the plan throws).
    const patch = memoryDb.patch.bind(memoryDb);
    memoryDb.patch = async () => { throw new Error("db down"); };
    expect((await send()).status).toBe(500);
    memoryDb.patch = patch;
    expect((await send()).body.duplicate).toBeUndefined();
    expect((await call("GET", "/api/auth/me", { token })).body.user.plan).toBe("pro");
  });
});

describe("Checkout for friends with a 100%-off code (BP-033)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.STRIPE_SECRET_KEY;
    resetSecrets();
  });

  it("accepts promo codes and asks for a card only when the total isn't $0", async () => {
    const { token } = await signup();
    process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
    resetSecrets();
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ url: "https://checkout.stripe.test/s" })));
    vi.stubGlobal("fetch", fetchMock);
    const r = await call("POST", "/api/billing/checkout", { token, body: {} });
    expect(r.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.stripe.com/v1/checkout/sessions");
    const body = new URLSearchParams(init.body as string);
    expect(body.get("allow_promotion_codes")).toBe("true");
    expect(body.get("payment_method_collection")).toBe("if_required");
  });
});
