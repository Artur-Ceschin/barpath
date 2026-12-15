// App icon (BP-041): favicon, home-screen icons and the web app manifest, sent as real PNG files.
import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { describe, expect, it } from "vitest";
import { handler } from "../src/core/handler.js";

type Out = { statusCode: number; headers: Record<string, string>; body: string; isBase64Encoded: boolean };
const get = async (path: string) =>
  (await handler({ rawPath: path, headers: {}, requestContext: { http: { method: "GET" } } } as unknown as APIGatewayProxyEventV2)) as Out;

const PNG = "89504e470d0a1a0a";
const size = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)];

describe("app icon", () => {
  it.each([
    ["/favicon.ico", 32],
    ["/icons/favicon-16.png", 16],
    ["/icons/favicon-32.png", 32],
    ["/apple-touch-icon.png", 180],
    ["/icons/icon-192.png", 192],
    ["/icons/icon-512.png", 512],
  ])("%s is a %ipx PNG, flagged base64 so API Gateway sends bytes, not text", async (path, px) => {
    const r = await get(path);
    expect(r.statusCode).toBe(200);
    expect(r.headers["content-type"]).toBe("image/png");
    // Without the flag API Gateway would send the base64 text itself and the browser shows a broken icon.
    expect(r.isBase64Encoded).toBe(true);
    const png = Buffer.from(r.body, "base64");
    expect(png.subarray(0, 8).toString("hex")).toBe(PNG);
    expect(size(png)).toEqual([px, px]);
  });

  it("pages and API answers stay plain text", async () => {
    expect((await get("/")).isBase64Encoded).toBe(false);
    expect((await get("/api/health")).isBase64Encoded).toBe(false);
  });

  it("the manifest names the app and points at icons that exist", async () => {
    const r = await get("/manifest.webmanifest");
    expect(r.statusCode).toBe(200);
    const m = JSON.parse(r.body);
    expect(m.name).toBe("Test App");
    expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["192x192", "512x512"]);
    for (const i of m.icons) expect((await get(i.src)).statusCode).toBe(200);
  });

  it("the page links the tab icon, the home-screen icon and the manifest", async () => {
    const html = (await get("/")).body;
    expect(html).toContain('<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
  });
});
