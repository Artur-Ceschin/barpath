---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-052: "Saved. Good work." stops covering the screen it confirms

## Why
After Save the toast appears at 85% down, in the middle of the screen's lower area. On the Done screen it covers the last
"Next time" lines the user was about to read, and after "Back to Today" it covers the fifth exercise row
(`saved` and `d2-saved` shots). The text under it is the coaching the user just earned. It is the single most
motivating moment of the app and the confirmation hides part of it.

![Saved](img/ux-2026-12-23-saved.png)

## Scope
- Place the toast above the bottom bar of the current screen (above Share/Back to Today, or above the tab bar on Today),
  and keep it clear of text by giving the Done list bottom padding.
- Same position for every toast (one component).

## Acceptance criteria
- [ ] On the Done screen the toast does not overlap the "Next time" card or the two buttons.
- [ ] On Today after saving it does not overlap an exercise row or the tab bar.
- [ ] Toast stays at least as long as it does now and respects `prefers-reduced-motion`.

## Validation
Standard, plus screenshots at 390 on Done and Today after saving.

## Out of scope
- New toast copy.

## Notes
Needs a Paper design before ready if the position changes visually.

## Build log
_Filled in by the agent in the PR._
