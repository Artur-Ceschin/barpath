---
status: done           # draft | needs-design | ready | done
priority: 1            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: []             # owner described it in chat: a Finish button with a confirm; no Paper frame
---

# BP-047: Finish a workout early, and carry an edited set forward

## Why
Asked for by the owner on 2026-12-21. A workout could only end after the last set (✕ only pauses), and
when a set was logged at more (or fewer) reps than the plan, the next set still showed the plan's number.

## Scope
- A **Finish** button in the session header (Set and Rest). It asks to confirm first (the browser's own
  confirm, like account deletion):
  - with sets logged: "Finish the workout now? You've done N of M sets…", then the Done screen (rate it,
    save what was done; the server already accepts fewer sets than planned);
  - with none: "End this workout?…", then the session closes, nothing saved.
- The amount for the next set of an exercise is the last one logged for it: the big target, the stepper and
  the rest screen's "Up next" all show it (5 → 10 makes the next set 10).

## Acceptance criteria
- [x] Finish shows on Set and Rest, not on Done; tap target ≥ 44px; fits the header at 390px.
- [x] Cancel keeps the session where it was.
- [x] With 1+ sets, confirming opens Done with only those sets; Save stores them.
- [x] With 0 sets, confirming closes the session.
- [x] Logging 13 on a set of 8 shows 13 as the next set's target, stepper value and "Up next".

## Validation
- Chrome (local, 390 and 1440): the steps above, no sideways scroll; lint, typecheck, tests.

## Out of scope
- An in-app styled confirm sheet (would need a Paper design).
- Changing the plan's target on the server; next time's targets still come from the coach.

## Build log
- `src/app/web/index.html`: `#s-finish` in the header, `finishEarly()`, `goal(i)` used by `showSet` and
  `showRest`. `theme.css`: `.s-bar-right`, `.s-finish`. Doc in `src/app/web/README.md` → Guided session.
