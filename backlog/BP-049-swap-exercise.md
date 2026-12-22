---
status: done           # draft | needs-design | ready | done
priority: 1            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: [designs/session-set-swap-mobile.png, designs/session-swap-sheet-mobile.png]
---

# BP-049: Swap an exercise during a workout

## Why
Asked for by the owner on 2026-12-22. If a user doesn't like the current exercise mid-workout, they should be able
to pick another one for the same muscles, or something completely different.

## Scope
- A **Swap** button in the Set screen's kicker row opens a bottom sheet:
  - "Same muscles · <main muscles>": the 3 closest links of the current exercise's chain (ring versions included),
    with equipment and how much harder or easier;
  - "Something else": a chip per other chain, then that chain's exercises.
  - Only exercises the user's equipment allows; skills only on Pro (no checkout mid-workout).
- A pick replaces the exercise for this set and the ones left, at the library's starting target. Swapping again
  before a set replaces the swap.
- Server: `swaps: [{ item, from, exerciseId }]` on `PUT /api/session`, `POST /api/workouts` and routine workouts
  (`src/app/swaps.ts`). The saved workout splits a swapped item into what was done (`swappedFor`).
- Progression (owner's decision): a swapped item keeps its level; the coach adds "swapped this time, so its level stays."

## Acceptance criteria
- [x] Swap shows on the Set screen; the sheet matches the approved frames at 390px.
- [x] Picking an exercise shows it (name, target, figure, cue) for the remaining sets; Rest's "Up next" too.
- [x] A resumed plan workout keeps its swaps.
- [x] The saved workout stores the swapped-in sets as their own item; totals and the share card use the real units.
- [x] The replaced exercise's level doesn't change, even on "hard" with fewer sets.
- [x] Bad swaps → 400; a skill on Free → 402.
- [x] Escape or a tap outside closes the sheet, not the session.

## Validation
- Headless Chrome (local, 390 and 1440): swap after one set, resume data on the server, finish, save, notes; no
  sideways scroll. `tests/app.swaps.test.ts`.

## Out of scope
- Changing next week's plan from a swap; a 1440 Paper frame (the sheet is a centered 560px bottom sheet).

## Build log
- `src/app/swaps.ts` (parse, split), wired in `routes.ts` and `routines.ts`; `Workout.items[].swappedFor` in `store.ts`.
- `index.html`: `#ps-swap`, `#swap` dialog, `cur(i)` / `doneRows()` in the session, "session swap" section.
  `theme.css`: `.s-kick-row`, `.s-swap`, `.sheet`, `.sw-*`.
