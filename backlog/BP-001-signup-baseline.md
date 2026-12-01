---
status: done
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
- [x] A new user sees the flow once after sign-up; a returning user never does.
- [x] Every step works at 390px with tap targets of at least 44px.
- [x] Submitting saves the baseline and Today's plan reflects the new levels and equipment.
- [x] Invalid values can't be submitted (limits match `PUT /api/baseline`).
- [x] "Skip for now" leaves the user on Today with the default baseline.
- [x] The summary lists all 7 chains with the exercise and target the server returned.

## Validation
- Standard, plus a test that a submitted baseline changes `/api/today` levels and equipment.

## Out of scope
- Retesting the max later (separate ticket).
- Desktop layout beyond a simple centered column.
- Making the goal change the plan (the plan ignores `goal` today; the copy doesn't promise it).

## Notes
- Design approved by the owner on 2026-12-01 (frames above).

## Build log
Added the `#ob` overlay in `index.html` (steps, summary, `// ---- sign-up baseline flow` block) and its styles in `theme.css`. `PUT /api/baseline` now also returns each chain's `unit` so the summary can print "8 reps" / "20s". READMEs updated.

Validation:
- Shown once: appears when `assumedBaseline` is true and no `onboarded-<id>` flag; the flag is set on finish or skip. Checked in headless Chromium at 390px (a reload after finishing doesn't show it again).
- 390px / 44px: steppers 48px, tiles 64px, pills 48px, radio cards and button 56px. Checked screenshots of every step.
- Saves and plan follows: test "returns every chain ... and the plan follows the answers" (`/api/today` equipment, days, levels).
- Invalid values: steppers clamp to the limits; test "rejects out-of-range numbers".
- Skip: closes to Today with the default baseline (`assumedBaseline` stays true).
- Summary: test asserts 7 chains with exercise, target, unit; browser run counted 7 rows.

Follow-ups: the flag lives in the browser (localStorage), so a user who skipped and later logs in on another device sees the flow once more. A server-side flag would fix it if you want that.

