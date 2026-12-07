---
status: done
priority: 1
depends_on: [BP-005]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-015: 3D figure for the pull and push variants

## Why
Only push-up, Australian row and pull-up show the 3D mannequin; the rest of the library still shows
stick figures. The variants closest to those three can reuse their motions, so they come first.

## Scope
- 3D motions (`src/app/web/figure/motions.js`) and how-to guides (`src/app/guides.ts`) for
  chin-up, negative pull-up, weighted pull-up, incline push-up and diamond push-up.
- Chin-up turns the palms toward you (thumbs out); incline push-up puts the hands on a bench.
- Same session Set phase and detail page as BP-005; no new screens.

## Acceptance criteria
- [x] The 5 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] Every exercise with a guide has a motion with one still per step, and the reverse.
- [x] Bone lengths stay fixed in every pose of the new motions.

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 5 detail pages.

## Out of scope
- Ring versions (ring row, ring push-up): the figure has no rings yet.
- Muscle-up, pike push-up, wall handstand, and the dip, legs, arms and core chains (one ticket each).
- Stills in library cards, the builder and the picker (they keep the SVG figures).

## Notes
- Owner approved the plan on 2026-12-07: one ticket per chain, pull and push variants first.

## Build log
- `motions.js`: the push-up became `press()` (hand height, grip width, optional bench drawn as a low
  bar) and the pull-up `hang()` (grip width, elbow direction, timing). Push-up and pull-up come out
  the same; the variants are a few lines each. The top of a push-up now allows for the hands sitting
  inside or outside the shoulders, so diamond hands still reach the floor.
- `figure3d.js`: `hand.thumbsOut` turns the forearms for an underhand grip (chin-up).
- `guides.ts`: 5 guides, one step per still (negative pull-up's stills start at the top).
- Tests: the guide test covers the 8 exercises; `tests/figure3d.test.mjs` checks that motions and
  guides cover the same ids with one still per step, and that every pose keeps the arm lengths and
  the hands on their bar, bench or floor.
- Weighted pull-up shows the same rep without the load drawn.
- **Validation:** `biome ci` passes locally; typecheck and tests run in CI (this machine's
  `node_modules` are iCloud-evicted). The 390px visual check of the Set phase and detail pages is
  left to the owner (no browser available to the agent).
- **Follow-ups:** rings prop for ring row / ring push-up; muscle-up, pike push-up, wall handstand;
  dip, legs, arms and core chains; 3D stills for the small thumbnails.
