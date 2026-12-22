// BP-049: swap an exercise mid-session (designs/session-swap-sheet-mobile.png).
import { expect, test } from "@playwright/test";
import { api, noSidewaysScroll, signIn, watchErrors } from "./helpers.js";

test("swap the current exercise for one with the same muscles", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await page.click("#t-start");
  const before = await page.locator("#ps-name").textContent();

  await page.click("#ps-swap");
  const sheet = page.locator("#swap");
  await expect(sheet).toBeVisible();
  await expect(page.locator("#sw-title")).toHaveText(`Swap ${before}`);
  await noSidewaysScroll(page);

  // Escape closes the sheet, not the workout.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.locator("#ph-set")).toBeVisible();

  await page.click("#ps-swap");
  const pick = page.locator("#sw-same .sw-row").first();
  const name = (await pick.locator("strong").textContent())!;
  await pick.click();
  await expect(sheet).toBeHidden();
  await expect(page.locator("#ps-name")).toHaveText(name);

  // The swap is saved with the session, so a resumed workout keeps it. Wait for the save that carries the set
  // just logged: the swap's own save may still be in flight, and the two can land in either order.
  const saved = page.waitForResponse((r) => r.url().includes("/api/session") && r.request().postDataJSON()?.sets?.[0]?.length === 1);
  await page.click("#ps-done");
  await expect(page.locator("#pr-name")).toHaveText(name);
  expect((await saved).ok()).toBe(true);
  type Today = { progress: { sets: number[][]; swaps: unknown[] } | null };
  const { progress } = await api<Today>(page, "/api/today");
  expect(progress?.swaps).toHaveLength(1);
  expect(progress?.sets[0]).toHaveLength(1);
  errors();
});
