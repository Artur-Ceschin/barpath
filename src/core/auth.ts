// Email + password auth with scrypt hashes and HS256 JWTs (no external deps).
// CORE FILE — generated apps must not edit anything under src/core.
import { createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { deleteCustomer } from "./billing.js";
import { ConflictError, db, id, now } from "./db.js";
import { SMOKE_PREFIX, track } from "./events.js";
import { HttpError, json, requireFields, type Req, type Res, type Router, type User } from "./http.js";
import { t } from "./i18n.js";
import { ipKey, rateLimit } from "./ratelimit.js";
import { requireSecret } from "./secrets.js";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const TOKEN_TTL_S = 60 * 60 * 24 * 30;
const MAX_FAILED_PER_HOUR = 10;
const SIGNUPS_PER_IP_HOUR = 10;
// scrypt cost grows with the input; a cap keeps a huge password from tying up the Lambda.
const MAX_PASSWORD = 200;

// tokenVersion: bumped by revokeSessions(); tokens carry the version they were signed with (missing = 0).
type UserItem = User & {
  pk: string;
  sk: string;
  passwordHash: string;
  tokenVersion?: number;
  stripeCustomerId?: string;
  [k: string]: unknown;
};

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(pw, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

async function verifyPassword(pw: string, stored: string) {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const hash = await scrypt(pw, Buffer.from(saltHex, "hex"), 64);
  return timingSafeEqual(hash, Buffer.from(hashHex, "hex"));
}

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

// Bearer stays for API clients (the deploy's smoke checks, tests) and for the one-time move of old
// localStorage tokens into the cookie (POST /api/auth/session).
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

export function registerAuthRoutes(r: Router) {
  r.post("/api/auth/signup", async (req) => {
    const body = requireFields(req.body, { email: "string", password: "string" });
    const email = normalizeEmail(body.email);
    // Caps account spam (each sign-up writes several items) from one address.
    if (req.ip) await rateLimit(ipKey(req.ip), "signup", SIGNUPS_PER_IP_HOUR, "hour");
    if (body.password.length < 8) throw new HttpError(400, t("weak_password"), "weak_password");
    if (body.password.length > MAX_PASSWORD) throw new HttpError(400, t("password_too_long"), "password_too_long");
    // Factory smoke tests sign up as *@smoke.invalid; those users are excluded from metrics.
    const userId = email.endsWith("@smoke.invalid") ? `${SMOKE_PREFIX}${id()}` : id();
    try {
      await db().put({ ...emailKey(email), userId }, { ifNotExists: true });
    } catch (e) {
      if (e instanceof ConflictError) throw new HttpError(409, t("email_taken"), "email_taken");
      throw e;
    }
    const user: UserItem = {
      ...userKey(userId),
      id: userId,
      email,
      plan: "free",
      createdAt: now(),
      passwordHash: await hashPassword(body.password),
    };
    await db().put(user);
    await track("signup", userId);
    const token = await signToken(userId);
    return withSession(json({ token, user: publicUser(user) }, 201), token);
  });

  r.post("/api/auth/login", async (req) => {
    const body = requireFields(req.body, { email: "string", password: "string" });
    const email = normalizeEmail(body.email);
    const hour = new Date().toISOString().slice(0, 13);
    const throttle = await db().get(`THROTTLE#${email}`, hour);
    if (((throttle?.failed as number) ?? 0) >= MAX_FAILED_PER_HOUR)
      throw new HttpError(429, t("rate_limited"), "rate_limited");
    if (body.password.length > MAX_PASSWORD) throw new HttpError(401, t("invalid_credentials"), "invalid_credentials");
    const ref = await db().get(emailKey(email).pk, "EMAIL");
    const user = ref ? await db().get<UserItem>(`USER#${ref.userId}`, "PROFILE") : undefined;
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      await db().increment(`THROTTLE#${email}`, hour, { failed: 1 });
      // The counter holds the email outside USER#, so it must expire on its own (2 h covers its hour).
      await db().patch(`THROTTLE#${email}`, hour, { ttl: Math.floor(Date.now() / 1000) + 2 * 3600 });
      throw new HttpError(401, t("invalid_credentials"), "invalid_credentials");
    }
    await track("login", user.id);
    const token = await signToken(user.id, user.tokenVersion);
    return withSession(json({ token, user: publicUser(user) }), token);
  });

  r.get("/api/auth/me", async (req) => json({ user: req.user }), "user");

  r.post("/api/auth/logout", async () => withSession(json({ ok: true }), undefined));

  // Moves a pre-cookie localStorage token (sent as Bearer) into the cookie, keeping its token version, so the
  // switch logs no one out. The token never goes back in the body: scripts can't read the session again.
  r.post(
    "/api/auth/session",
    async (req) => {
      const k = userKey(req.user!.id);
      const item = await db().get<UserItem>(k.pk, k.sk);
      return withSession(json({ user: req.user }), await signToken(req.user!.id, item?.tokenVersion));
    },
    "user",
  );

  // LGPD: users can delete their account and every item stored under USER#<id>.
  // Apps must keep all personal data under pk=USER#<id> so this stays complete.
  r.delete(
    "/api/auth/me",
    async (req) => {
      const user = req.user!;
      const profile = await db().get<UserItem>(userKey(user.id).pk, userKey(user.id).sk);
      // Cancel billing first: if Stripe fails, nothing is deleted and the user can retry.
      if (profile?.stripeCustomerId) await deleteCustomer(profile.stripeCustomerId);
      const items = await db().query(`USER#${user.id}`);
      for (const it of items) await db().delete(it.pk, it.sk);
      await db().delete(emailKey(user.email).pk, "EMAIL");
      return withSession(json({ deleted: true }), undefined);
    },
    "user",
  );
}
