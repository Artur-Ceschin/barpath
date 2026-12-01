---
status: ready
priority: 2
depends_on: []
design: []             # bug fix: the landing preview should look like the approved landing frame
---

# BP-004: Landing preview rows wrap at 390px

## Why
On the live landing page at 390px, the "Today" preview card squeezes the exercise name: "Australian
row" breaks onto two lines and its note ("4 × 10 · feet on floor · rest 60s") wraps beside it.
It is the first product screen a visitor sees, so it should look as tidy as the app.

## Scope
- The preview rows in the landing's product preview (`src/app/web/index.html` + `theme.css`) at 390px:
  name on one line, the note on its own line below it (as in the app's Today list), no mid-word
  or mid-name breaks.

## Acceptance criteria
- [ ] At 390px every preview row shows the exercise name on one line and the note below it.
- [ ] At 1440px the landing preview looks as it does today.

## Validation
- Standard, plus 390px and 1440px screenshots of the preview in the PR description.

## Out of scope
- Any other landing change or copy edit.

## Notes
- Found on prod on 2026-12-01.

## Build log
_Filled in by the agent in the PR._
