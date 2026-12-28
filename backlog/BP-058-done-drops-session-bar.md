---
status: draft
priority: 3
depends_on: []
design: []
---

# BP-058: Work done is a result screen, not a paused session

## Why
The Done screen keeps ×, sound, a running timer and "2/14" progress dashes above "WORK DONE." (`done` shot). The progress reads as unfinished and the timer keeps counting after the last set.

![Evidence](img/ux-2026-12-28-done.png)

## Scope
- Hide the session bar on the Done phase; stop the clock at the last set; keep the Done content as is.

## Acceptance criteria
- [ ] The Done screen shows no ×, sound toggle, running timer or progress dashes at 390.
- [ ] The totals' time stays fixed while the user rates and saves.

## Validation
Standard, plus a 390 screenshot of the changed screen.

## Out of scope
- Anything not listed in Scope.

## Notes
Size S. Needs a Paper design before ready.

## Build log
_Filled in by the agent in the PR._
