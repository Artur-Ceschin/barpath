// BP-050: the phone's Back gesture (browser Back) stays inside the app and does what the in-page back control does.
import { expect, type Page, test } from "@playwright/test";
import { signIn, watchErrors } from "./helpers.js";

/** The bottom tab bar at 390 and the sidebar at 1440 both have the nav buttons: click the visible one. */
async function tab(page: Page, view: string) {
  await page.locator(`[data-view="${view}"]:visible`).first().click();
}

test("Back from an exercise detail returns to Exercises, same filter and scroll", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await tab(page, "exercises");
  await page.locator("#x-filters .chip", { hasText: "Push" }).click();
  const card = page.locator("#x-chains .lib-open").nth(3);
  await card.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await card.click();
  await expect(page.locator("#view-exercise")).toBeVisible();

  await page.goBack();
  await expect(page.locator("#view-exercises")).toBeVisible();
  await expect(page.locator("#x-filters .chip", { hasText: "Push" })).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  errors();
});

test("Back in a session pauses it and shows Today with Resume", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await page.click("#t-start");
  await page.click("#ps-done"); // one set done, so there is something to resume
  await expect(page.locator("#ph-rest")).toBeVisible();

  await page.goBack();
  await expect(page.locator("#session")).toBeHidden();
  await expect(page.locator("#t-start")).toContainText("Resume");
  await page.click("#t-start");
  await expect(page.locator("#session")).toBeVisible();
  errors();
});

test("Back closes the swap sheet first, then the session", async ({ page }) => {
  await signIn(page);
  await page.click("#t-start");
  await page.click("#ps-swap");
  await expect(page.locator("#swap")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#swap")).toBeHidden();
  await expect(page.locator("#session")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#session")).toBeHidden();
});

test("Back from Progress returns to where it was opened; the builder returns to Routines", async ({ page }) => {
  await signIn(page);
  await tab(page, "account");
  await page.click("#a-progress");
  await expect(page.locator("#p-back")).toHaveText("Account");
  await page.goBack();
  await expect(page.locator("#view-account")).toBeVisible();

  await tab(page, "routines");
  await page.locator(".r-new:not(.locked)").click();
  await expect(page.locator("#view-builder")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#view-routines")).toBeVisible();
});

test("tabs add no history, so Back on a top-level screen leaves the app", async ({ page }) => {
  await signIn(page);
  const start = await page.evaluate(() => history.length);
  await tab(page, "week");
  await tab(page, "routines");
  await tab(page, "exercises");
  await page.locator("#x-chains .lib-open").first().click();
  await page.locator("#xd-back").click(); // in-page back drops the entry it added
  await expect(page.locator("#view-exercises")).toBeVisible();
  await expect.poll(() => page.evaluate(() => history.length)).toBe(start + 1); // the detail's entry, now forward
  await expect.poll(() => page.evaluate(() => history.state?.bp ?? null)).toBe(null);
  // Forward lands on the stale entry; the app steps back over it instead of leaving a dead press
  await page.goForward();
  await expect.poll(() => page.evaluate(() => history.state?.bp ?? null)).toBe(null);
  await expect(page.locator("#view-exercises")).toBeVisible();
});

test("starting a workout from Progress: Back pauses it (one layer closes as the next opens)", async ({ page }) => {
  await signIn(page);
  await tab(page, "account");
  await page.click("#a-progress");
  await page.click("#p-start");
  await expect(page.locator("#session")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#session")).toBeHidden();
  await expect(page.locator("#view-today")).toBeVisible();
});

test("a reload mid-workout leaves no dead Back press behind", async ({ page }) => {
  await signIn(page);
  await page.click("#t-start");
  await expect(page.locator("#session")).toBeVisible();
  await page.reload();
  await expect(page.locator("#t-start")).toBeVisible();
  // Without the fix the reloaded page still sits on the session's { bp } entry with no layer open.
  await expect.poll(() => page.evaluate(() => history.state?.bp ?? null)).toBe(null);
});
