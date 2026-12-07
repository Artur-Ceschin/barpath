---
status: draft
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
- [ ] No figure or guide file is over ~400 lines.
- [ ] Every exercise keeps its exact motion and guide (existing `tests/figure3d.test.mjs` passes unchanged).
- [ ] Docs list the new files.

## Validation
Standard.

## Out of scope
- Any change to motions, guides or copy.

## Notes
Review finding on PR #37. Owner decision: split, or accept the overshoot for the 3D stack.

## Build log
_Filled in by the agent in the PR._
