---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-056: Reloading mid-workout puts you back in the workout

## Why
Mid-set, a phone that sleeps or a tab the browser kills reloads the page. The user lands on Today with "Resume workout" (`after-reload` shot): one more tap, and a rest timer that was running is gone. BP-050 covers Back and ×, not reload.

![Evidence](img/ux-2026-12-28-after-reload.png)

## Scope
- On load, if a workout is in progress (the state that makes Today say "Resume workout"), reopen the session at the current set, or the rest screen with the time left.
- Back and × keep pausing to Today as in BP-050.

## Acceptance criteria
- [ ] Reload during a set reopens the same set.
- [ ] Reload during rest reopens the rest screen with the remaining time.
- [ ] × and browser Back still land on Today with "Resume workout".

## Validation
Standard, plus a 390 screenshot of the changed screen.

## Out of scope
- Anything not listed in Scope.

## Notes
Size S. Touches the session and Today. No UI change, so no Paper design needed.

## Build log
_Filled in by the agent in the PR._
