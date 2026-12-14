// Post-deploy smoke checks: `pnpm smoke <url|stage>` runs manifest.smoke against a deployed app and
// exits 1 if any check fails. `pnpm run deploy <stage>` runs it right after deploying.
import { execFileSync } from "node:child_process";
import pkg from "./package.json";
import { manifest } from "./src/app/manifest.js";
import { SESSION_COOKIE } from "./src/core/auth.js";
import type { SmokeCheck } from "./src/core/contract.js";

type Fetch = typeof fetch;

/** Runs every check and returns the failures (empty when all pass). Never throws on a failed check. */
export async function runSmoke(base: string, checks: SmokeCheck[], version: string, f: Fetch = fetch): Promise<string[]> {
  const url = base.replace(/\/$/, "");
  const failures: string[] = [];
  const ask = async (method: string, path: string, token?: string, body?: unknown, extra?: Record<string, string>) => {
    const headers: Record<string, string> = { "content-type": "application/json", ...extra };
    if (token) headers.authorization = `Bearer ${token}`;
    try {
      const r = await f(url + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, text: await r.text() };
    } catch (e) {
      return { status: 0, text: (e as Error).message }; // unreachable app: a failure, not a crash
    }
  };

  // A deploy from the wrong checkout passes every other check, so the version comes first.
  const health = await ask("GET", "/api/health");
  const live = safeJson(health.text)?.version;
  if (live !== version) failures.push(`version: expected ${version}, prod reports ${live ?? health.text.slice(0, 120)}`);

  // *@smoke.invalid users are kept out of metrics and never call Bedrock; deleted at the end.
  const email = `deploy-${Date.now()}@smoke.invalid`;
  const signup = await ask("POST", "/api/auth/signup", undefined, { email, password: `smoke-${Date.now()}-pw` });
  const token: string | undefined = safeJson(signup.text)?.token;
  if (!token) failures.push(`signup: HTTP ${signup.status} ${signup.text.slice(0, 120)}`);

  // Browsers sign in with the cookie, not the Bearer token used below, and API Gateway delivers it differently (BP-038).
  if (token) {
    const me = await ask("GET", "/api/auth/me", undefined, undefined, { cookie: `${SESSION_COOKIE}=${token}` });
    if (me.status !== 200) failures.push(`browser session cookie: expected HTTP 200, got ${me.status}`);
  }

  for (const c of checks) {
    if (c.auth === "user" && !token) continue; // already reported as the signup failure
    const r = await ask(c.method, c.path, c.auth === "user" ? token : undefined, c.body);
    if (r.status !== c.expectStatus) failures.push(`${c.name}: expected HTTP ${c.expectStatus}, got ${r.status}`);
    else if (c.expectBodyIncludes && !r.text.includes(c.expectBodyIncludes))
      failures.push(`${c.name}: body lacks ${JSON.stringify(c.expectBodyIncludes)}`);
  }

  if (token) await ask("DELETE", "/api/auth/me", token);
  return failures;
}

function safeJson(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

/** A stage name becomes its API URL, read from `osls info` (the endpoint line it prints). */
function resolveUrl(target: string): string {
  if (/^https?:\/\//.test(target)) return target;
  const info = execFileSync("pnpm", ["exec", "osls", "info", "--stage", target], { encoding: "utf8" });
  const m = /https:\/\/[^\s]+\.amazonaws\.com/.exec(info);
  if (!m) throw new Error(`No endpoint for stage "${target}" in osls info output`);
  return m[0];
}

if (process.argv[1]?.endsWith("smoke.ts")) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: pnpm smoke <url|stage>");
    process.exit(2);
  }
  const url = resolveUrl(target);
  const failures = await runSmoke(url, manifest.smoke, pkg.version);
  for (const f of failures) console.error(`FAIL ${f}`);
  console.log(failures.length ? `${failures.length} smoke check(s) failed on ${url}` : `Smoke OK on ${url} (v${pkg.version})`);
  process.exit(failures.length ? 1 : 0);
}
