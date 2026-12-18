import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("sound toggle storage", () => {
  // Blocked or full storage throws; unguarded, the page script dies at load (BP-026 review).
  it("guards every localStorage access to barpath.sound with try/catch", () => {
    const lines = readFileSync("src/app/web/index.html", "utf8").split("\n");
    const hits = lines.filter((l) => l.includes("localStorage") && l.includes("barpath.sound"));
    expect(hits.length).toBe(2);
    for (const l of hits) expect(l).toMatch(/try\s*\{.*\}\s*catch/);
  });
});
