// The flow every user goes through. Runs on every PR: if this breaks, nothing else matters.
import { expect, test } from "@playwright/test";
import { noSidewaysScroll, signIn, watchErrors } from "./helpers.js";

test("landing page loads", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.locator('[data-auth="login"]').first()).toBeVisible();
  await noSidewaysScroll(page);
  errors();
});

test("log in, train one set, finish early and save", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await noSidewaysScroll(page);

  await page.click("#t-start");
  await expect(page.locator("#ph-set")).toBeVisible();
  await expect(page.locator("#ps-name")).not.toBeEmpty();
  await noSidewaysScroll(page);

  await page.click("#ps-done");
  await expect(page.locator("#ph-rest")).toBeVisible();
  await page.click("#pr-skip");
  await expect(page.locator("#ph-set")).toBeVisible();
  await expect(page.locator("#s-count")).toHaveText(/^1\//);

  page.once("dialog", (d) => d.accept()); // BP-047 confirm
  await page.click("#s-finish");
  await expect(page.locator("#ph-done")).toBeVisible();
  await expect(page.locator("#pd-sets")).toHaveText("1");
  await page.click("#pd-save");
  await expect(page.getByText("Saved. Good work.")).toBeVisible();
  await noSidewaysScroll(page);
  errors();
});
