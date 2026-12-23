// BP-051: mid-set controls where a thumb reaches (designs/session-set-thumb-mobile.png, session-rest-thumb-mobile.png).
import { expect, type Locator, test } from "@playwright/test";
import { signIn, watchErrors } from "./helpers.js";

const box = async (l: Locator) => (await l.boundingBox())!;

test("reps stepper is big enough for a sweaty thumb, rest actions sit at the bottom", async ({ page }, info) => {
  const errors = watchErrors(page);
  const mobile = info.project.name === "mobile";
  const vh = page.viewportSize()!.height;
  await signIn(page);
  await page.click("#t-start");

  // 64px on a phone; the desktop row keeps its 52px buttons (the builder's 40px .stepper used to win here).
  for (const id of ["#ps-minus", "#ps-plus"]) {
    const b = await box(page.locator(id));
    expect(Math.min(b.width, b.height), id).toBeGreaterThanOrEqual(mobile ? 56 : 44);
  }
  if (mobile) await expect(page.locator("#ps-log-label")).toBeVisible();

  await page.click("#ps-done");
  await expect(page.locator("#ph-rest")).toBeVisible();
  for (const id of ["#pr-more", "#pr-skip"]) {
    const b = await box(page.locator(id));
    expect(b.y + b.height / 2, `${id} in the bottom 40%`).toBeGreaterThan(vh * 0.6);
  }
  // Up next now sits above the actions.
  expect((await box(page.locator("#pr-name"))).y).toBeLessThan((await box(page.locator("#pr-more"))).y);
  errors();
});
