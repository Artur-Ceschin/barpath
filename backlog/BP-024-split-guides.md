---
status: done
priority: 3
depends_on: [BP-022]
design: []
---

# BP-024: Split guides.ts by exercise chain

## Why
`src/app/guides.ts` is 557 lines after BP-022, over the ~400-line limit for new files in CLAUDE.md. It is
getting harder to review and will keep growing with every 3D exercise.

## Scope
- Split the `GUIDES` record into one module per chain (pull, push, dip, core, legs, rings, ...) under
  `src/app/guides/`, keeping `Guide` and `guideFor` exported from one entry point.
- No change to guide content or the routes that use it.
- Update `src/app/README.md` if it names `guides.ts`.

## Acceptance criteria
- [x] No guide file is over ~400 lines.
- [x] `guideFor(id)` returns the same data for every id as before.
- [x] Existing guide tests pass unchanged.

## Validation
Standard.

## Out of scope
- Changing guide copy; changing the figure motions.

## Notes
From the review of the BP-022 PR (#38).

## Build log
- Owner chose to split (2026-12-08). Done together with BP-023/BP-024 in one PR.
- `src/app/web/figure/`: `rig.js` (helpers and `rig(D)`), `motions-upper.js` (211 lines), `motions-core.js` (181),
  `motions-legs.js` (80); `motions.js` (49) merges them and keeps the ring versions and `phaseAt`. `LEG` moved
  into the rig because the pike push-up and the legs both use it.
- `src/app/guides/`: `upper.ts` (275), `core.ts` (111), `legs.ts` (80), `rings.ts` (95); `guides.ts` (21) keeps
  `Guide` and `guideFor`, so importers are unchanged.
- Checked with throwaway scripts against copies of the old files: all 36 motions give identical fields and poses
  at 21 points, and all 36 guides are deep-equal. Existing tests unchanged.
