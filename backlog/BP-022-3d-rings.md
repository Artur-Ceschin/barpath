---
status: done
priority: 1
depends_on: [BP-021]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-022: 3D figure for the ring versions

## Why
The owner asked for every exercise to get the 3D mannequin (2026-12-07). The ring versions were the last ones on the
stick figure.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`. A rings prop, and motions and guides for ring row, ring push-up,
ring support hold, ring dip, ring curl and ring triceps extension.

## Acceptance criteria
- [x] The 6 ring versions play their 3D motion with rings on straps and open a detail page with 4 steps.
- [x] `/api/exercises` sends a guide with each ring version (test over every exercise and variant).

## Validation
- Standard, plus a visual check at 390px of a ring session's Set phase and the 6 detail pages.

## Out of scope
- Ring sway and the turn-out rotation (the rings follow the hands; thumbs-out is shown on the support hold only).

## Build log
- `figure3d.js`: two wooden rings, each on a strap angled out to an anchor 2.6 m up; they follow the hands every frame
  (`placeRings`), shown only for motions with `rings`.
- `motions.js`: `onRings(base, y)` reuses the bar motion and swaps the bar for rings: row, curl, dip, support hold
  (thumbs out) and the low-bar triceps extension; the ring push-up is `press()` with the hands 14 cm up and wider.
- `routes.ts`: the variants in `/api/exercises` now carry their guide, so the page opens their detail view.
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
