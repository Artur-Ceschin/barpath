// The UX tour (`pnpm ux`): walks a new user through every screen, saves a screenshot of each and measures what
// hurts on a phone. Not a pass/fail test: the UX agent (.claude/agents/ux.md) reads its output in ux-report/.
// Runs only with UX=1 (see playwright.config.ts), so `pnpm e2e` stays fast.
import { mkdirSync, writeFileSync } from "node:fs";
import { type Page, test } from "@playwright/test";

declare const me: { id: string } | null | undefined;

type Step = { n: number; screen: string; taps: number; metrics: unknown };

/** What the agent can't judge reliably from a picture: sizes, positions and lengths. */
function measure(page: Page) {
  return page.evaluate(() => {
    const vh = innerHeight;
    const visible = (e: Element) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      if (r.width === 0 || r.height === 0 || s.visibility === "hidden" || r.bottom < 0 || r.top > vh) return false;
      // On top, not under an overlay (the session covers Today): the element under its center is it or inside it.
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), vh - 1);
      const hit = document.elementFromPoint(x, y);
      return !!hit && (e === hit || e.contains(hit) || hit.contains(e));
    };
    const label = (e: Element) =>
      (e.getAttribute("aria-label") || e.textContent || e.id || e.tagName).replace(/\s+/g, " ").trim().slice(0, 40);
    const controls = [...document.querySelectorAll("button, a[href], input, select, textarea, [role=button]")].filter(visible);
    const small = controls
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ e, r }) => (r.width < 44 || r.height < 44) && !(e instanceof HTMLInputElement && ["checkbox", "radio"].includes(e.type)))
      .map(({ e, r }) => `${label(e)} (${Math.round(r.width)}×${Math.round(r.height)})`);
    // Primary actions: where the thumb has to go. Bottom 40% of the screen is easy, the top 25% is a stretch.
    const primary = [...document.querySelectorAll(".btn-primary-lg, .btn-primary, .ob-next, [type=submit], #ps-done, #pd-save")]
      .filter(visible)
      .map((e) => {
        const r = e.getBoundingClientRect();
        const mid = (r.top + r.bottom) / 2;
        const zone = mid > vh ? "below the fold" : mid > vh * 0.6 ? "easy reach" : mid > vh * 0.25 ? "middle" : "hard reach";
        return `${label(e)}: ${zone} (${Math.round((mid / vh) * 100)}% down)`;
      });
    const tinyText = [...document.querySelectorAll("body *")]
      .filter((e) => visible(e) && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim()))
      .filter((e) => Number.parseFloat(getComputedStyle(e).fontSize) < 13)
      .map((e) => `${label(e)} (${getComputedStyle(e).fontSize})`);
    return {
      screens: Math.round((document.documentElement.scrollHeight / vh) * 10) / 10,
      sidewaysScroll: document.documentElement.scrollWidth > innerWidth,
      smallTapTargets: [...new Set(small)].slice(0, 20),
      primaryActions: primary,
      textUnder13px: [...new Set(tinyText)].slice(0, 20),
    };
  });
}

test("UX tour: a new user's first day", async ({ page }, info) => {
  test.setTimeout(180_000);
  const width = page.viewportSize()!.width;
  const dir = `ux-report/${width}`;
  mkdirSync(dir, { recursive: true });
  const steps: Step[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let taps = 0;
  const tap = async (selector: string) => {
    taps++;
    await page.locator(selector).first().click();
  };
  const shot = async (screen: string) => {
    await page.waitForTimeout(400); // let transitions settle; this is a screenshot, not an assertion
    const n = steps.length + 1;
    const file = `${String(n).padStart(2, "0")}-${screen}`;
    await page.screenshot({ path: `${dir}/${file}.png` });
    if (info.project.name === "mobile") await page.screenshot({ path: `${dir}/${file}-full.png`, fullPage: true });
    steps.push({ n, screen, taps, metrics: await measure(page) });
    taps = 0;
  };

  await page.goto("/");
  await shot("landing");
  await tap('[data-auth="login"]');
  await shot("login");
  await page.fill("#email", `ux-${Date.now()}-${width}@test.local`);
  await page.fill("#password", "any-password");
  await tap("#auth-submit");
  await page.waitForFunction(() => typeof me !== "undefined" && !!me?.id);

  // Sign-up questions, as a real new user sees them (the e2e helper skips these).
  const ob = page.locator("#ob");
  await ob.waitFor();
  for (let step = 1; step <= 8 && (await ob.isVisible()); step++) {
    const title = await ob.locator("h1").textContent();
    await shot(`onboarding-${step}`);
    await tap("#ob .ob-next");
    // Next step (new title) or the end (closed): the last tap saves first, so don't race it.
    await page.waitForFunction((t) => {
      const o = document.getElementById("ob")!;
      return o.classList.contains("hidden") || o.querySelector("h1")?.textContent !== t;
    }, title);
  }
  await page.locator("#t-start").waitFor();
  await shot("today");

  await tap("#t-start");
  await page.locator("#ph-set").waitFor();
  await shot("session-set");
  await tap("#ps-swap");
  await page.locator("#swap[open]").waitFor();
  await shot("session-swap-sheet");
  await page.keyboard.press("Escape");
  await tap("#ps-done");
  await page.locator("#ph-rest").waitFor();
  await shot("session-rest");
  await tap("#pr-skip");
  await page.locator("#ph-set").waitFor();
  page.once("dialog", (d) => d.accept());
  await tap("#s-finish");
  await page.locator("#ph-done").waitFor();
  await shot("session-done");
  await tap("#pd-save");
  await page.getByText("Saved. Good work.").waitFor();
  await shot("saved");
  await tap("#pd-save"); // now "Back to Today"
  await page.locator("#session").waitFor({ state: "hidden" });

  const nav = async (view: string) => {
    const buttons = page.locator(`[data-view="${view}"]`);
    for (let i = 0; i < (await buttons.count()); i++) {
      if (await buttons.nth(i).isVisible()) {
        taps++;
        await buttons.nth(i).click();
        return;
      }
    }
  };
  await nav("today");
  await page.locator("#view-today:not(.hidden)").waitFor();
  await tap((await page.locator("#t-progress").isVisible()) ? "#t-progress" : "#t-goal");
  await shot((await page.locator("#view-progress").isVisible()) ? "progress" : "goals");
  await nav("week");
  await shot("week");
  await nav("routines");
  await shot("routines");
  await tap(".r-new:not(.locked)");
  await shot("routine-builder");
  await tap("#b-cancel");
  await nav("exercises");
  await shot("exercises");
  await tap(".lib-open");
  await page.locator("#view-exercise:not(.hidden)").waitFor();
  await shot("exercise-detail");
  await nav("account");
  await shot("account");

  writeFileSync(`${dir}/tour.json`, JSON.stringify({ width, pageErrors: errors, steps }, null, 2));
});
