// Security headers and request hardening in src/core (handler.ts, http.ts).
import { createHash } from "node:crypto";
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { beforeEach, describe, expect, it } from "vitest";
import { cspFor, handler } from "../src/core/handler.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

const get = async (path: string, headers: Record<string, string> = {}) => {
  const event = {
    rawPath: path,
    headers,
    requestContext: { http: { method: "GET" } },
  } as unknown as APIGatewayProxyEventV2;
  return (await handler(event)) as { statusCode: number; headers: Record<string, string>; body: string };
};

describe("security headers", () => {
  it("the page's inline script runs by hash, never through 'unsafe-inline'", async () => {
    const res = await get("/");
    const csp = res.headers["content-security-policy"]!;
    const script = /<script>([\s\S]*?)<\/script>/.exec(res.body)![1]!;
    const hash = createHash("sha256").update(script).digest("base64");
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"))!;
    expect(scriptSrc).toContain(`'sha256-${hash}'`);
    expect(scriptSrc).not.toContain("unsafe-inline");
    expect(csp).not.toContain("pluggy");
  });

  it("blocks framing, plugins and <base> rewrites on every response", async () => {
    for (const path of ["/", "/api/health", "/_sdk.js"]) {
      const { headers } = await get(path);
      expect(headers["content-security-policy"]).toMatch(/frame-ancestors 'none'/);
      expect(headers["content-security-policy"]).toMatch(/object-src 'none'/);
      expect(headers["content-security-policy"]).toMatch(/base-uri 'none'/);
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["strict-transport-security"]).toMatch(/max-age=\d{8}/);
      expect(headers["x-content-type-options"]).toBe("nosniff");
    }
  });

  it("an injected <script> is not covered by the policy", () => {
    const csp = cspFor("<script>ok()</script>");
    const evil = createHash("sha256").update("steal()").digest("base64");
    expect(csp).not.toContain(evil);
  });
});

describe("request hardening", () => {
  it("a malformed %-escape in a path param is a 400, not a 500", async () => {
    const { token } = await signup();
    const r = await call("DELETE", "/api/routines/%E0%A4%A", { token });
    expect(r.status).toBe(400);
  });

  it("the admin route rejects a wrong token of the same length", async () => {
    // vitest.config.ts sets ADMIN_TOKEN=test-admin.
    const r = await call("GET", "/api/_metrics?days=1", { headers: { "x-admin-token": "test-admiX" } });
    expect(r.status).toBe(403);
    const ok = await call("GET", "/api/_metrics?days=1", { headers: { "x-admin-token": "test-admin" } });
    expect(ok.status).toBe(200);
  });
});
