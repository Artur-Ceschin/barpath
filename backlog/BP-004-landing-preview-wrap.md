---
status: done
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
- [x] At 390px every preview row shows the exercise name on one line and the note below it.
- [x] At 1440px the landing preview looks as it does today.

## Validation
- Standard, plus 390px and 1440px screenshots of the preview in the PR description.

## Out of scope
- Any other landing change or copy edit.

## Notes
- Found on prod on 2026-12-01.

## Build log
- **Cause:** at ≤760px `.preview .ex-info` was a flex row with `space-between`, so the name and the
  note shared one line and both wrapped once the note was long ("Australian row").
- **Fix (`theme.css`, mobile block only):** `.ex-info` stays a grid, so the note sits below the name;
  the name gets `white-space: nowrap`.
- **390px:** measured in headless Chrome with a 390px viewport: all 3 rows have the name on 1 line
  and the note on 1 line below it (main: "Australian row" 2 lines, note beside it). No horizontal
  scroll (`scrollWidth` 390). Before/after: `img/BP-004-390-before.png`, `img/BP-004-390-after.png`.
- **1440px:** the change sits inside `@media (max-width: 760px)`; the 1440 screenshot matches main
  (`img/BP-004-1440-after.png`).
- **Follow-up (not fixed, out of scope):** at ≤760px the "Hollow body hold" row (`.ex.opt`) still
  shows, because `.preview .ex { display: grid }` comes after `.preview .opt { display: none }`
  with the same specificity. The note card (`.preview-note.opt`) is hidden as intended. Worth a
  small ticket if the row was meant to be hidden on phones.
