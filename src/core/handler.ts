// Lambda entry point: one function serves the API (/api/*) and the single-page web app.
// CORE FILE — generated apps must not edit anything under src/core.
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { registerAppRoutes } from "../app/routes.js";
import indexHtml from "../app/web/index.html";
import themeCss from "../app/web/theme.css";
import { authenticate, registerAuthRoutes } from "./auth.js";
import { registerBillingRoutes } from "./billing.js";
import { registerEventRoutes } from "./events.js";
import { createHash, timingSafeEqual } from "node:crypto";
import { asset, html, HttpError, json, Router, type Req, type Res } from "./http.js";
import { idp } from "./idp.js";
import { formatMoney, locale, t } from "./i18n.js";
import { secret } from "./secrets.js";
import pkg from "../../package.json";
import baseCss from "./web/base.css";
import sdkJs from "./web/sdk.txt";

/**
 * Content-Security-Policy for every response. Scripts: our own files plus the page's one inline
 * <script>, allowed by its hash (not 'unsafe-inline'), so an injected script can't run. Fonts come only
 * from Bunny Fonts. No framing (clickjacking), no plugins, no <base> rewrites.
 * (The Pluggy hosts the template allowed are gone: this app doesn't use bank connections.)
 */
export function cspFor(pageHtml: string) {
  const hashes = [...pageHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (m) => `'sha256-${createHash("sha256").update(m[1]!).digest("base64")}'`,
  );
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.bunny.net",
    "font-src https://fonts.bunny.net",
    "img-src 'self' data: blob:", // data:/blob: for the 3D figure stills and the share card
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const BASE_HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=63072000; includeSubDomains",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

export const router = new Router();
router.get("/api/health", () =>
  json({ ok: true, app: process.env.APP_SLUG ?? "dev", stage: process.env.STAGE ?? "dev", version: pkg.version }),
);
registerAuthRoutes(router);
registerBillingRoutes(router);
registerEventRoutes(router);
registerAppRoutes(router);

const page = () =>
  indexHtml
    .replaceAll("{{APP_NAME}}", process.env.APP_NAME ?? "App")
    .replaceAll("{{LANG}}", locale())
    .replaceAll("{{VERSION}}", pkg.version)
    .replaceAll("{{PRICE}}", formatMoney(Number(process.env.PRICE_CENTS ?? 0), process.env.PRICE_CURRENCY ?? "usd"));

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF guard for the cookie session (with SameSite=Strict as the first line): a browser request that changes
 * something must come from this site. Browsers send Origin and Sec-Fetch-Site on such requests; server-to-server
 * callers (the Stripe webhook, smoke checks) send neither and pass.
 */
function crossSite(req: Req) {
  if (SAFE_METHODS.has(req.method)) return false;
  if (req.headers["sec-fetch-site"] === "cross-site" || req.headers["sec-fetch-site"] === "same-site") return true;
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host !== req.headers.host;
  } catch {
    return true; // "null" or garbage: a sandboxed or privacy-redirected page, not ours
  }
}

// The page only changes with env vars, so render it and its CSP once per Lambda container.
let rendered: { html: string; headers: Record<string, string> } | undefined;
function renderedPage() {
  if (!rendered) {
    const body = page();
    rendered = { html: body, headers: { "content-security-policy": cspFor(body), ...BASE_HEADERS } };
  }
  return rendered;
}

/** Headers added to every response. */
export const securityHeaders = () => renderedPage().headers;

/** Constant-time string compare, so the admin token can't be guessed byte by byte from response times. */
function sameSecret(got: string | undefined, want: string) {
  const a = Buffer.from(got ?? "");
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handle(req: Req): Promise<Res> {
  try {
    if (crossSite(req)) throw new HttpError(403, "Cross-site request refused", "forbidden");
    if (req.method === "GET" && req.path === "/_sdk.js") return asset(sdkJs, "text/javascript; charset=utf-8");
    if (req.method === "GET" && req.path === "/_base.css") return asset(baseCss, "text/css; charset=utf-8");
    if (req.method === "GET" && req.path === "/_theme.css") return asset(themeCss, "text/css; charset=utf-8");

    const m = router.match(req.method, req.path);
    if (!m) {
      if (req.path.startsWith("/api/")) throw new HttpError(404, "Not found", "not_found");
      if (req.method === "GET") return html(renderedPage().html); // SPA fallback
      throw new HttpError(405, "Method not allowed", "method_not_allowed");
    }
    req.params = m.params;
    req.user = await authenticate(req).catch(() => undefined);

    switch (m.route.auth) {
      case "user":
        if (!req.user) throw new HttpError(401, t("unauthorized"), "unauthorized");
        break;
      case "pro":
        if (!req.user) throw new HttpError(401, t("unauthorized"), "unauthorized");
        if (req.user.plan !== "pro") throw new HttpError(402, t("payment_required"), "payment_required");
        break;
      case "admin": {
        const token = await secret("ADMIN_TOKEN");
        if (!token || !sameSecret(req.headers["x-admin-token"], token)) throw new HttpError(403, "Forbidden", "forbidden");
        break;
      }
    }
    return await m.route.handler(req);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status);
    console.error(JSON.stringify({ level: "error", path: req.path, err: String((e as Error)?.stack ?? e) }));
    return json({ error: "internal", message: t("internal") }, 500);
  }
}

export function toReq(event: APIGatewayProxyEventV2): Req {
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(event.headers ?? {})) if (v !== undefined) headers[k.toLowerCase()] = v;
  // API Gateway (payload v2) takes cookies out of the headers and into their own list.
  if (event.cookies?.length) headers.cookie = event.cookies.join("; ");
  const rawBody = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body) : "";
  let body: unknown;
  if (rawBody && (headers["content-type"] ?? "").includes("application/json")) {
    try {
      body = JSON.parse(rawBody);
    } catch {
      body = undefined;
    }
  }
  return {
    method: event.requestContext.http.method,
    path: event.rawPath,
    query: (event.queryStringParameters ?? {}) as Record<string, string>,
    headers,
    params: {},
    rawBody,
    body,
    ip: event.requestContext.http.sourceIp,
  };
}

/**
 * BP-037, run daily by EventBridge: deletes sign-ups left unconfirmed for over 24 hours, so nobody can hold
 * someone else's email by signing up with it and never entering the code. They have no data in our table yet
 * (the profile is created on confirmation).
 */
export async function expireUnconfirmed() {
  const deleted = await idp().deleteUnconfirmedBefore(new Date(Date.now() - 24 * 3600_000));
  console.log(JSON.stringify({ job: "expire-unconfirmed", deleted }));
  return { deleted };
}

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const res = await handle(toReq(event));
  return {
    statusCode: res.status,
    headers: { ...securityHeaders(), ...res.headers },
    body: res.body,
    isBase64Encoded: res.base64 ?? false,
  };
}
