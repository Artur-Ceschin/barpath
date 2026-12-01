---
status: needs-design
priority: 1
depends_on: []
design: [designs/signup-equipment-mobile.png]
---

# BP-001: Sign-up baseline flow

## Why
New users start on `DEFAULT_BASELINE` (bar + floor, beginner levels), so their first plan ignores
what they can actually do and what they own.

## Scope
- After sign-up, a short step-by-step flow (mobile first): max strict pull-ups, max push-ups
  (steppers, with "I can't do one yet" for 0), equipment (approved frame), days per week,
  minutes per session, goal (strength, muscle, a skill).
- A summary step with the starting link per chain before Continue.
- Submits to the existing `PUT /api/baseline`, then opens Today with the new plan.
- Users who skip or close it keep `DEFAULT_BASELINE` (`assumedBaseline: true` on Today).

## Acceptance criteria
- [ ] A new user sees the flow once after sign-up; a returning user never does.
- [ ] Every step works at 390px with tap targets of at least 44px.
- [ ] Submitting saves the baseline and Today's plan reflects the new levels and equipment.
- [ ] Invalid values can't be submitted (limits match `PUT /api/baseline`).
- [ ] Closing the flow leaves the user on Today with the default baseline.

## Validation
- Standard, plus a test that a submitted baseline changes `/api/today` levels and equipment.

## Out of scope
- Retesting the max later (separate ticket).
- Desktop layout beyond a simple centered column.

## Notes
- Design first: draw the missing steps in Paper (mobile 390px), get approval, export to `designs/`,
  then set `status: ready`.

## Build log
_Filled in by the agent in the PR._
