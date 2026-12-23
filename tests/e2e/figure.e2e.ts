// BP-055: the yellow 3D mannequin is the only body the app draws. When the 3D module can't load (slow network,
// no WebGL), the set screen and the how-to page show its still, never the old stick figure.
import { expect, test } from "@playwright/test";
import { signIn, watchErrors } from "./helpers.js";

test("without the 3D module, the set screen and how-to page show the mannequin still", async ({ page }) => {
  const errors = watchErrors(page);
  await page.route("**/_figure.js*", (r) => r.abort()); // the 3D figure never arrives
  await signIn(page);

  await page.click("#t-start");
  await expect(page.locator("#ps-fig img.fig-still")).toHaveAttribute("src", /^data:image\/webp/);
  await expect(page.locator("#ps-fig svg")).toHaveCount(0);
  await page.locator("#s-close").click();

  await page.locator('[data-view="exercises"]:visible').first().click();
  await page.locator("#x-chains .lib-open").first().click();
  await expect(page.locator(".xd-shot img.fig-still").first()).toHaveAttribute("src", /^data:image\/webp/);
  await expect(page.locator(".xd-shot svg")).toHaveCount(0);
  errors();
});
