// The 3D figure's motions (browser code, plain JS) checked against the guides the pages render.
import { describe, expect, it } from "vitest";
import { guideFor } from "../src/app/guides.ts";
import { LIBRARY } from "../src/app/library.ts";
import { buildMotions } from "../src/app/web/figure/motions.js";

// Close to the model's measurements (figure3d.js reads the real ones from the skeleton).
const D = { shin: 0.44, thigh: 0.45, upper: 0.29, fore: 0.33, sh: 0.18, hip: 0.09, foot: 0.13, torso: 0.5 };
const M = buildMotions(D);

describe("3D figure motions", () => {
  it("cover exactly the exercises with a guide, one still per how-to step", () => {
    const guided = LIBRARY.filter((e) => guideFor(e.id)).map((e) => e.id).sort();
    expect(Object.keys(M).sort()).toEqual(guided);
    for (const [id, m] of Object.entries(M)) expect(m.stills, id).toHaveLength(guideFor(id).steps.length);
  });

  it("keep the arms their length and the hands on the bar or floor in every pose", () => {
    for (const [id, m] of Object.entries(M)) {
      for (let i = 0; i <= 10; i++) {
        const b = m.pose(i / 10);
        for (const s of ["L", "R"]) {
          expect(b["s" + s].distanceTo(b["e" + s]), `${id} upper arm`).toBeCloseTo(D.upper, 3);
          expect(b["e" + s].distanceTo(b["w" + s]), `${id} forearm`).toBeCloseTo(D.fore, 3);
          // A hand that can't reach its grip stops short of it: the bar's height or the floor.
          if (m.free) continue; // hands in the air (dead bug, hollow body)
          const gripY = m.bars ? m.bars.y : m.bar ? m.bar.y : 0;
          expect(Math.abs(b["w" + s].y - gripY), `${id} hand at p=${i / 10}`).toBeLessThan(0.06);
        }
      }
    }
  });

  it("never put a joint through the floor", () => {
    const joints = ["s", "e", "w", "hip", "k", "a", "t"].flatMap((j) => [j + "L", j + "R"]);
    for (const [id, m] of Object.entries(M)) {
      for (let i = 0; i <= 10; i++) {
        const b = m.pose(i / 10);
        for (const j of joints) expect(b[j].y, `${id} ${j} at p=${i / 10}`).toBeGreaterThan(-0.005);
      }
    }
  });

  it("keep the feet off the floor on the dip bars", () => {
    for (const [id, m] of Object.entries(M).filter(([, m]) => m.bars)) {
      for (let i = 0; i <= 10; i++) {
        const b = m.pose(i / 10);
        for (const j of ["aL", "aR", "tL", "tR", "kL", "kR"]) expect(b[j].y, `${id} ${j} at p=${i / 10}`).toBeGreaterThan(0.1);
      }
    }
  });

  it("keep the muscle-up's torso off the bar: the bar stays 7-12 cm in front of the torso line", () => {
    const m = M["muscle-up"];
    let crossings = 0;
    for (let i = 0; i <= 40; i++) {
      const { sC, pC } = m.pose(i / 40);
      if (m.bar.y < Math.min(sC.y, pC.y) || m.bar.y > Math.max(sC.y, pC.y)) continue; // torso not at bar height
      crossings++;
      const torsoX = pC.x + (sC.x - pC.x) * ((m.bar.y - pC.y) / (sC.y - pC.y));
      expect(m.bar.x - torsoX, `torso at p=${i / 40}`).toBeGreaterThan(0.07);
      expect(m.bar.x - torsoX, `torso at p=${i / 40}`).toBeLessThan(0.12);
    }
    expect(crossings).toBeGreaterThan(0); // the check really ran
  });
});
