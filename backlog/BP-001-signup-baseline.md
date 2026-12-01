---
status: ready
priority: 1
depends_on: []
design:
  - designs/signup-flow.md          # exact spacing, type, colors and copy
  - designs/signup-strength-mobile.png
  - designs/signup-schedule-mobile.png
  - designs/signup-equipment-mobile.png
  - designs/signup-goal-mobile.png
  - designs/signup-start-mobile.png
---

# BP-001: Sign-up baseline flow

## Why
New users start on `DEFAULT_BASELINE` (bar + floor, beginner levels), so their first plan ignores
what they can actually do and what they own.

## Scope
- After sign-up, a 4-step flow (mobile first, see `designs/signup-flow.md`): 1 Strength (max strict
  pull-ups and push-ups, steppers, "I can't do one yet" = 0), 2 Schedule (days 2–5, minutes
  20/30/45/60), 3 Equipment, 4 Goal (strength, muscle, skill).
- A summary screen with the starting exercise and target per chain (from the `PUT /api/baseline`
  response) and "Start my plan".
- Back keeps the answers; "Edit answers" on the summary returns to step 1 with them filled in.
- Submits to the existing `PUT /api/baseline`, then opens Today with the new plan.
- "Skip for now" (step 1) keeps `DEFAULT_BASELINE` (`assumedBaseline: true` on Today).

## Acceptance criteria
- [ ] A new user sees the flow once after sign-up; a returning user never does.
- [ ] Every step works at 390px with tap targets of at least 44px.
- [ ] Submitting saves the baseline and Today's plan reflects the new levels and equipment.
- [ ] Invalid values can't be submitted (limits match `PUT /api/baseline`).
- [ ] "Skip for now" leaves the user on Today with the default baseline.
- [ ] The summary lists all 7 chains with the exercise and target the server returned.

## Validation
- Standard, plus a test that a submitted baseline changes `/api/today` levels and equipment.

## Out of scope
- Retesting the max later (separate ticket).
- Desktop layout beyond a simple centered column.
- Making the goal change the plan (the plan ignores `goal` today; the copy doesn't promise it).

## Notes
- Design approved by the owner on 2026-12-01 (frames above).

## Build log
_Filled in by the agent in the PR._
