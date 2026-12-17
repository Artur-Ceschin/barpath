---
status: ready
priority: 2
depends_on: []
design: []   # no layout change: copy, spacing and one core style
---

# BP-046: Small fixes from the regression run

## Why
Found in the 2026-12-17 regression (390px and 1440px, sign-up to account deletion). Nothing broken, but these
read as unfinished.

## Scope
- **Minutes:** the last sign-up step says "about 30 minutes" (the answer given) while Today shows the plan's
  estimate (20 min). Change it to "up to <N> minutes each", which is what the answer means.
- **Toasts:** a new toast replaces the one on screen instead of stacking on top of it (`src/core/web/sdk.txt`,
  core file, needed). On phones (≤ 760px) signed in, toasts sit above the tab bar instead of over its labels.
- **Tempo:** the session's Set screen shows the library tempo ("Pull fast · 2s down") while the exercise page shows
  the guide's ("1s up · 2s down"). Use the guide's tempo wherever the exercise has a guide; library tempo only
  for exercises without one.
- **Tap targets:** the landing footer links (Privacy, Delete my account) and the code screen's "Send a new one" /
  "Change email" get a 44px tap area (padding, same look).
- **Progress kicker:** "1 workout since Dec 14" uses the first week's Monday; use the sign-up date instead
  (`me.createdAt`).

## Acceptance criteria
- [ ] The sign-up summary says "up to 30 minutes each" for a 30-minute answer.
- [ ] Two toasts in a row: only the newest is visible; on a phone it doesn't cover the tab bar.
- [ ] Set screen and exercise page show the same tempo for every exercise with a guide (test over the library).
- [ ] The four links measure ≥ 44px tall at 390px.
- [ ] Progress says "since <sign-up date>".

## Validation
- Standard, plus a 390px browser check of each item.

## Out of scope
- New screens, the "cancel anytime" copy (waits for BP-044).

## Build log
_Filled in by the agent in the PR._
