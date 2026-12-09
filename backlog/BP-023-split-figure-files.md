---
status: done
priority: 2
depends_on: []
design: []
---

# BP-023: Split the 3D figure motions and guides files by chain

## Why
`src/app/web/figure/motions.js` (about 514 lines) and `src/app/guides.ts` (about 467) are over CLAUDE.md's ~400-line limit for new files. Every further 3D ticket (BP-022 rings) grows them and makes review harder.

## Scope
- Split `motions.js` by chain (for example `motions-legs.js`, `motions-core.js`), each exporting a builder that takes `D`; `buildMotions` merges them.
- Split `guides.ts` by chain the same way; `guideFor` stays the single entry point.
- Update the page's script loading, `src/app/web/README.md` and `src/app/README.md`.

## Acceptance criteria
- [x] No figure or guide file is over ~400 lines.
- [x] Every exercise keeps its exact motion and guide (existing `tests/figure3d.test.mjs` passes unchanged).
- [x] Docs list the new files.

## Validation
Standard.

## Out of scope
- Any change to motions, guides or copy.

## Notes
Review finding on PR #37. Owner decision: split, or accept the overshoot for the 3D stack.

## Build log
- Owner chose to split (2026-12-08). Done together with BP-023/BP-024 in one PR.
- `src/app/web/figure/`: `rig.js` (helpers and `rig(D)`), `motions-upper.js` (211 lines), `motions-core.js` (181),
  `motions-legs.js` (80); `motions.js` (49) merges them and keeps the ring versions and `phaseAt`. `LEG` moved
  into the rig because the pike push-up and the legs both use it.
- `src/app/guides/`: `upper.ts` (275), `core.ts` (111), `legs.ts` (80), `rings.ts` (95); `guides.ts` (21) keeps
  `Guide` and `guideFor`, so importers are unchanged.
- Checked with throwaway scripts against copies of the old files: all 36 motions give identical fields and poses
  at 21 points, and all 36 guides are deep-equal. Existing tests unchanged.
