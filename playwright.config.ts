// Browser tests (tests/e2e/*.e2e.ts): the real page against the local dev server (in-memory DB, stub AI).
// Run with `pnpm e2e`. The QA agent (.claude/agents/qa.md) runs them on every PR that changes src/.
import { defineConfig } from "@playwright/test";

const PORT = 3100; // not 3000, so a `pnpm dev` you already have open doesn't get in the way

export default defineConfig({
  testDir: "tests/e2e",
  // Not *.spec.ts: Vitest would pick those up too. UX=1 (`pnpm ux`) runs only the UX tour (tour.ux.ts).
  testMatch: process.env.UX ? "*.ux.ts" : "*.e2e.ts",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Locally: the Chrome you already have, no browser download. CI installs Playwright's Chromium.
    channel: process.env.CI ? undefined : "chrome",
    screenshot: "on",
    trace: "retain-on-failure",
  },
  // Mobile first (CLAUDE.md): every test runs at 390 and at 1440.
  projects: [
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `PORT=${PORT} pnpm dev`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
