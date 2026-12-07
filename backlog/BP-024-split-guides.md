---
status: draft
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
- [ ] No guide file is over ~400 lines.
- [ ] `guideFor(id)` returns the same data for every id as before.
- [ ] Existing guide tests pass unchanged.

## Validation
Standard.

## Out of scope
- Changing guide copy; changing the figure motions.

## Notes
From the review of the BP-022 PR (#38).

## Build log
_Filled in by the agent in the PR._
