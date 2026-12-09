// How-to guides for the exercises that have a 3D figure (see web/figure/). Each step matches one of
// the figure's still positions, in order; the page renders the stills in the browser. A guide and a
// motion always come together (tests/figure3d.test.mjs). The guides live in guides/, one file per group of
// chains, matching web/figure/motions-*.js.

export interface Guide {
  /** Main muscles (orange on the figure), then helpers (peach). */
  muscles: [string, string];
  /** Tempo shown next to the muscles, e.g. "1s up · 3s down". */
  tempo: string;
  steps: { title: string; text: string }[];
  mistakes: string[];
}
import { CORE } from "./guides/core.js";
import { LEGS } from "./guides/legs.js";
import { RINGS } from "./guides/rings.js";
import { UPPER } from "./guides/upper.js";

const GUIDES: Record<string, Guide> = { ...UPPER, ...CORE, ...LEGS, ...RINGS };

export const guideFor = (id: string): Guide | undefined => GUIDES[id];
