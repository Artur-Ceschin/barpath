---
status: done
priority: 1
depends_on: []
design: [designs/session-set-thumb-mobile.png, designs/session-rest-thumb-mobile.png]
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
- [x] On the rest screen both actions have their center in the bottom 40% (`primaryActions` in the tour).
- [x] Less/More are at least 56x56 and no `smallTapTargets` entry remains in the session.
- [x] The rep target, timer and set count stay readable at arm's length (no size reduced).
- [x] The e2e session test still passes at 390 and 1440.

## Validation
Standard, `pnpm ux` before and after.

## Out of scope
- Voice or gesture controls.

## Notes
Needs a Paper design before ready. Finish placement is the owner's call: approved 2026-12-23 to stay in the header (top right), so it is hard to hit by accident.

## Build log
- Cause of the 40×40 Less/More: the builder's global `.stepper` rules (later in `theme.css`) overrode the session's.
  The session stepper is now `.s-stepper`, so desktop is back to 52px and the phone gets 64px.
- 390 (`@media` mobile block): Less/More 64×64 at the two ends of the bottom bar, the value (48px) with "Reps done" /
  "Seconds held" under it, Set done full width. Desktop row unchanged.
- Rest: "Up next" moved right under the timer; "+15s" (outline) and "Skip rest" (primary, 2/3 width) in a sticky bottom
  bar on phones, at the bottom of the column on desktop.
- Finish stays in the header (owner's call).
- Validation: `tests/e2e/thumb.e2e.ts` at 390 and 1440 (stepper ≥ 56 on phones, ≥ 44 on desktop; both rest actions
  centered in the bottom 40%; Up next above them). `pnpm ux`: no small tap targets in the session, Set done and Skip
  rest at 93% down at 390. Timer, target and set count sizes unchanged.
- Follow-ups: none.
