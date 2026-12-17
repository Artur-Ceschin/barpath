// The workout share card's data (BP-028): what the card says about the session just finished.
import { describe, expect, it } from "vitest";
import { cardData } from "../src/app/web/share.js";

const items = [
  { name: "Negative pull-up", unit: "reps" },
  { name: "Australian row", unit: "reps" },
  { name: "Hollow body hold", unit: "s" },
];
const base = {
  title: "Pull day", items, done: [[5, 5, 5, 5], [10, 9, 8], [25, 25, 25, 25]],
  durationSec: 2172.6, streak: 4, trainedThisWeek: false, date: new Date(2026, 11, 16, 18),
};

describe("share card data", () => {
  it("shows the day, each exercise with its sets and the time", () => {
    const d = cardData(base);
    expect(d.kicker).toBe("Pull day · Wed, Dec 16");
    expect(d.rows).toEqual([
      { name: "Negative pull-up", amount: "4 × 5" },
      { name: "Australian row", amount: "10 · 9 · 8" },
      { name: "Hollow body hold", amount: "4 × 25s" },
    ]);
    expect(d.more).toBe(0);
    expect(d.time).toBe("36:12");
  });

  it("counts this workout in the streak only when it is the week's first", () => {
    expect(cardData(base).streak).toBe(5);
    expect(cardData({ ...base, trainedThisWeek: true }).streak).toBe(4);
    expect(cardData({ ...base, streak: 0 }).streak).toBe(1);
  });

  it("leaves out exercises with no sets done", () => {
    const d = cardData({ ...base, done: [[5], [], [20]] });
    expect(d.rows.map((r) => r.name)).toEqual(["Negative pull-up", "Hollow body hold"]);
  });

  it("fits a long session: four rows and a '+N more' line", () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ name: `Exercise ${i + 1}`, unit: "reps" }));
    const d = cardData({ ...base, items: many, done: many.map(() => [8, 8]) });
    expect(d.rows).toHaveLength(4);
    expect(d.more).toBe(3);
  });

  it("puts nothing personal on the card", () => {
    expect(Object.keys(cardData(base)).sort()).toEqual(["kicker", "more", "rows", "streak", "time"]);
  });
});
