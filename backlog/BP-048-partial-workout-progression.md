---
status: draft          # draft | needs-design | ready | done
priority: 2            # 1 = next, 2 = soon, 3 = later
depends_on: [BP-047]
design: []
---

# BP-048: Score a workout finished early correctly

## Why
Found in the review of PR #78 (BP-047). Finishing early now sends fewer sets than planned, but `progress()` in
`coach.ts` judges the session by `sum(reps) / (sets * target)`. Surplus reps can make a partial workout look
complete (3 sets at 8, logging 13 and 13 gives 26/24 and a +1 target), and a `hard` partial workout (1 of 4
sets at 8, ratio 0.25) demotes the level.

## Scope
- Owner decision first (see Notes), then change `progress()` and, if needed, the `/api/workouts` caller.
- Add a failing-first test in `tests/app*.test.ts` for a partial save, for both examples above.

## Acceptance criteria
- [ ] A workout with fewer sets than planned never raises a target or counts toward a level-up.
- [ ] A `hard` workout finished early never demotes the level.
- [ ] Full workouts progress exactly as before.

## Validation
- Standard

## Out of scope
- Changes to the Finish button or the session UI.

## Notes
Question for the owner, from PR #78:
1. Skip progression entirely when the workout is partial (simplest).
2. Judge completeness on sets logged (`reps.length >= item.sets`) and compute the ratio per logged set, so
   partial work still counts.

## Build log
_Filled in by the agent in the PR._
