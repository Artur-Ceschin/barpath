// BP-011: the post-deploy smoke runner, driven against the app in-process through a fake fetch.
import { beforeEach, describe, expect, it } from "vitest";
import pkg from "../package.json";
import { manifest } from "../src/app/manifest.js";
import { runSmoke } from "../smoke.js";
import { call, resetDb } from "./helpers.js";

beforeEach(() => {
  resetDb();
  sent = [];
});

let sent: string[] = [];
const inProcess: typeof fetch = async (input, init) => {
  if (typeof init?.body === "string") sent.push(init.body);
  const u = new URL(String(input));
  const headers = Object.fromEntries(Object.entries((init?.headers ?? {}) as Record<string, string>));
  const r = await call(init?.method ?? "GET", u.pathname + u.search, {
    headers,
    rawBody: typeof init?.body === "string" ? init.body : undefined,
  });
  return new Response(r.raw, { status: r.status });
};

describe("smoke runner", () => {
  it("passes against a healthy deploy and deletes its user", async () => {
    expect(await runSmoke("https://app.test/", manifest.smoke, pkg.version, inProcess)).toEqual([]);
    // The smoke user must not pile up in prod after every deploy: its email is free again.
    const { email } = JSON.parse(sent[0]!);
    expect(email).toMatch(/@smoke\.invalid$/);
    expect((await call("POST", "/api/auth/signup", { body: { email, password: "password123" } })).status).toBe(201);
  });

  it("fails when prod runs another version (deploy from the wrong checkout)", async () => {
    const failures = await runSmoke("https://app.test", manifest.smoke, "9.9.9", inProcess);
    expect(failures).toEqual([`version: expected 9.9.9, prod reports ${pkg.version}`]);
  });

  it("fails when the app ignores the browser's session cookie (BP-038)", async () => {
    const noCookies: typeof fetch = (input, init) => {
      const { cookie: _dropped, ...headers } = (init?.headers ?? {}) as Record<string, string>;
      return inProcess(input, { ...init, headers });
    };
    const failures = await runSmoke("https://app.test", manifest.smoke, pkg.version, noCookies);
    expect(failures).toEqual(["browser session cookie: expected HTTP 200, got 401"]);
  });

  it("names the failing check", async () => {
    const broken = [{ name: "landing renders", method: "GET" as const, path: "/", expectStatus: 200, expectBodyIncludes: "nope" }];
    const failures = await runSmoke("https://app.test", broken, pkg.version, inProcess);
    expect(failures).toEqual(['landing renders: body lacks "nope"']);
  });

  it("reports an unreachable app instead of throwing", async () => {
    const down: typeof fetch = async () => {
      throw new Error("connect ECONNREFUSED");
    };
    const failures = await runSmoke("https://app.test", manifest.smoke.slice(0, 1), pkg.version, down);
    expect(failures).toEqual([
      "version: expected " + pkg.version + ", prod reports connect ECONNREFUSED",
      "signup: HTTP 0 connect ECONNREFUSED",
      "landing renders: expected HTTP 200, got 0",
    ]);
  });
});
