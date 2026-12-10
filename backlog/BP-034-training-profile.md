---
status: needs-design
priority: 1
depends_on: []
design: []
---

# BP-034: Gender, training days and upper/lower focus

## Why
Users want to say who they are and where they want the work: mostly upper body, mostly legs, or even.
Days a week is asked at sign-up today but can't be changed later.

## Scope
- **Sign-up** becomes 5 steps:
  - New step 1, "Who's training?": Male / Female / Prefer not to say. Skippable. Note: "Only your coach sees it.
    Change it anytime in Account."
  - Then Strength, Schedule, Equipment as today. Their step counters change from "of 4" to "of 5".
  - Step 5, "What are you after?": the goal cards, plus a **Focus** row of pills (Upper / 50 / 50 / Lower,
    default 50 / 50). A hint line explains the selected one.
- **Account**: a new "Your training" card above Equipment. It has Days a week (2–5, with the weekdays from
  `SCHEDULE`), Focus and Gender. Each tap saves.
- **Data**: `Baseline` gains `gender: "male" | "female" | "unspecified"` (default "unspecified") and
  `focus: "upper" | "balanced" | "lower"` (default "balanced"). Existing profiles read the defaults, so nothing
  needs migrating.
- **Route**: `PUT /api/training` with `{ daysPerWeek?, focus?, gender? }`. It keeps levels and progress, and
  follows the `PUT /api/baseline` rule: if no workout is logged this week, it drops this week's plan so Today
  rebuilds it; otherwise the change applies from next week.
- **Plan rules** (`rulePlan`), with sets always clamped to 2–5:
  - 50 / 50: today's plan.
  - Upper: legs 2 sets; pull and push +1.
  - Lower: legs +2; pull, push and dip −1.
- **Gender**:
  - Sent to the Pro AI plan prompt as context. Plan rules never read it.
  - `/api/_metrics` counts sign-ups by gender.

## Acceptance criteria
- [ ] Sign-up shows 5 steps, and the gender step can be skipped (saved as "unspecified").
- [ ] The focus choice changes the week's sets as above, and 50 / 50 gives exactly today's plan.
- [ ] Account changes days, focus and gender without resetting levels. This week is rebuilt only when nothing
  is logged yet.
- [ ] Profiles saved before this change read gender "unspecified" and focus "balanced".
- [ ] Route tests: happy path, 401, validation (days 2–5, unknown focus or gender → 400).

## Validation
- Standard. Check the sign-up steps and the Account card at 390px.

## Out of scope
- A female 3D figure, and starting levels by gender (owner decided on 2026-12-10: coach context only).
- New leg exercises (see Notes).

## Notes
- Owner decisions on 2026-12-10:
  - Gender options are Male, Female and Prefer not to say.
  - The new "About you" step is step 1.
  - Focus sits on the goal step.
  - Account edits all three.
- "Lower mostly" can only add sets to the one legs chain (squat → pistol). More leg variety (hinge, calves,
  lunges) would be its own ticket.
- Frames (Paper, waiting for approval):
  - `signup-about-mobile`
  - `signup-goal-focus-mobile`
  - `app-account-training-mobile`

## Build log
_Filled in by the agent in the PR._
