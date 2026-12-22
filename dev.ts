// Local dev server: bundles the Lambda and serves it on http://localhost:3000 (or $PORT) with an in-memory DB.
import { execSync } from "node:child_process";
import { createServer, type IncomingHttpHeaders } from "node:http";

process.env.JWT_SECRET ??= "dev-secret";
process.env.ADMIN_TOKEN ??= "dev-admin";
process.env.APP_NAME ??= "BarPath";
process.env.PRICE_CENTS ??= "1299"; // $12.99/month, from SPEC.md
process.env.PRICE_CURRENCY ??= "usd";
execSync("node build.mjs", { stdio: "inherit" });
const { handler } = await import(`./dist/handler.mjs?t=${Date.now()}`);

type Out = { statusCode: number; headers: Record<string, string>; body: string; isBase64Encoded?: boolean };
const call = (method: string, url: URL, { cookie, ...headers }: IncomingHttpHeaders, body: string): Promise<Out> =>
  handler({
    rawPath: url.pathname,
    queryStringParameters: Object.fromEntries(url.searchParams),
    headers,
    cookies: cookie?.split("; "), // like API Gateway: cookies come in their own field, not in headers
    body,
    isBase64Encoded: false,
    requestContext: { http: { method } },
  });

// Local only (this file is never deployed): any password works, and logging in with an email that
// doesn't exist yet creates it, since the in-memory DB empties on every restart.
const DEV_PASSWORD = "local-dev-password";
const PORT = Number(process.env.PORT) || 3000; // the browser tests (playwright.config.ts) use their own port
async function devAuth(url: URL, headers: IncomingHttpHeaders, raw: string): Promise<Out> {
  let body: { email?: string; password?: string };
  try { body = JSON.parse(raw); } catch { return call("POST", url, headers, raw); }
  const fixed = JSON.stringify({ ...body, password: DEV_PASSWORD });
  const out = await call("POST", url, headers, fixed);
  if (url.pathname === "/api/auth/login" && out.statusCode === 401) return call("POST", new URL("/api/auth/signup", url), headers, fixed);
  if (url.pathname === "/api/auth/signup" && out.statusCode === 409) return call("POST", new URL("/api/auth/login", url), headers, fixed);
  return out;
}

createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const url = new URL(req.url ?? "/", "http://localhost");
  const body = Buffer.concat(chunks).toString();
  const isAuth = req.method === "POST" && ["/api/auth/login", "/api/auth/signup", "/api/auth/confirm", "/api/auth/reset"].includes(url.pathname);
  const out = isAuth ? await devAuth(url, req.headers, body) : await call(req.method ?? "GET", url, req.headers, body);
  res.writeHead(out.statusCode, out.headers);
  res.end(out.isBase64Encoded ? Buffer.from(out.body, "base64") : out.body);
}).listen(PORT, () => console.log(`dev server on http://localhost:${PORT} (any password works locally)`));
