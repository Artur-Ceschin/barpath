---
status: draft
priority: 1
depends_on: []
design: []
---

# BP-051: Mid-set controls where a thumb and a sweaty hand reach

## Why
Mid-set the phone lies 1 to 2 m away and the user has one free hand. Three things fail that user:
- **Rest screen:** "+15s" and "Skip rest" sit at about 43% down the screen (`session-rest`, 780px-tall shot: buttons at
  y 650-750 of 1688) while the bottom 40% holds only "Up next". The two actions that matter are in the middle.
- **Reps Less/More** are 40x40 (`tour.json`, session-set), under the 44px rule, and sit next to each other in a small
  box. Correcting 8 to 7 after a hard set takes a precise tap.
- **Finish** and the close x are in the top corners of every session screen, the hardest reach, and Finish ends the
  workout with one tap plus a confirm dialog.

![Rest](img/ux-2026-12-23-session-rest.png) ![Set](img/ux-2026-12-23-session-set.png)

## Scope
- Rest screen: move "+15s" and "Skip rest" to the bottom of the screen, above the safe area; "Up next" moves above them.
- Reps stepper: buttons at least 56x56 with a gap, in the bottom bar.
- Keep Finish reachable but off the top-right corner (for example in the same overflow as Swap) or leave it and make
  its target bigger; owner decides in the design.

## Acceptance criteria
- [ ] On the rest screen both actions have their center in the bottom 40% (`primaryActions` in the tour).
- [ ] Less/More are at least 56x56 and no `smallTapTargets` entry remains in the session.
- [ ] The rep target, timer and set count stay readable at arm's length (no size reduced).
- [ ] The e2e session test still passes at 390 and 1440.

## Validation
Standard, `pnpm ux` before and after.

## Out of scope
- Voice or gesture controls.

## Notes
Needs a Paper design before ready. Finish placement is the owner's call.

## Build log
_Filled in by the agent in the PR._
