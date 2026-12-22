// Shared steps for the browser tests. Locally any password logs in, and a new email creates the account (dev.ts).
import { expect, type Page } from "@playwright/test";

// Top-level names in the page script. Callbacks passed to page.evaluate run in the page, where they resolve by
// name (they're `let`s, not window properties). String expressions would need eval, which the page's CSP blocks.
declare const me: { id: string } | null | undefined;
declare const App: { api: (path: string) => Promise<unknown> };

let n = 0;

/** Fails the test on any uncaught page error. Call first. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return () => expect(errors, "page errors").toEqual([]);
}

/** Logs in as a fresh user and lands on Today (sign-up questions skipped). */
export async function signIn(page: Page) {
  await page.goto("/");
  await page.locator('[data-auth="login"]').first().click();
  await page.fill("#email", `e2e-${Date.now()}-${n++}@test.local`);
  await page.fill("#password", "any-password");
  await page.click("#auth-submit");
  await page.waitForFunction(() => typeof me !== "undefined" && !!me?.id);
  // The sign-up questions show once per user; tests start from Today with the default baseline.
  await page.evaluate(() => localStorage.setItem(`onboarded-${me!.id}`, "1"));
  await page.reload();
  await expect(page.locator("#t-start")).toBeVisible();
}

/** Nothing scrolls sideways (a common break at 390px). */
export async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), "sideways scroll").toBe(false);
}

/** GET an API route as the signed-in user, from inside the page (its session cookie) and with the page's time
 *  zone, like the app sends it: without `tz` the server reads "today" in UTC. */
export function api<T>(page: Page, path: string) {
  return page.evaluate((p) => App.api(`${p}${p.includes("?") ? "&" : "?"}tz=${new Date().getTimezoneOffset()}`), path) as Promise<T>;
}
