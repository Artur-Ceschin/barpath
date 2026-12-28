---
status: draft
priority: 3
depends_on: []
design: []
---

# BP-057: The rest screen shows one clock

## Why
On rest the top bar shows elapsed `0:00` while the hero shows the rest countdown `0:59` (`session-rest` shot). At arm's length the small one reads like the end of the countdown.

![Evidence](img/ux-2026-12-28-session-rest.png)

## Scope
- Hide the elapsed clock in the top bar while resting, or label it, so only the rest countdown is a clock.

## Acceptance criteria
- [ ] During rest only one running time is visible at 390.
- [ ] The elapsed time still shows on the set screen and counts rest time.

## Validation
Standard, plus a 390 screenshot of the changed screen.

## Out of scope
- Anything not listed in Scope.

## Notes
Size S (CSS/copy). Needs a Paper design before ready.

## Build log
_Filled in by the agent in the PR._
