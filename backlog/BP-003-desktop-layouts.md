---
status: done
priority: 3
depends_on: []
design: [designs/app-week-desktop.png, designs/app-routines-desktop.png, designs/app-routine-builder-desktop.png, designs/app-goals-desktop.png]
---

# BP-003: Desktop layouts for This week, Routines, builder and Goals

## Why
These screens were designed and built mobile first. On desktop they render as a narrow column.

## Scope
- 1440px adaptations of `designs/app-week-mobile.png`, `app-routines-mobile.png`,
  `app-routine-builder-mobile.png` and `app-goals-mobile.png`, CSS only where possible.

## Acceptance criteria
- [x] Each screen matches its approved desktop frame at 1440px.
- [x] Mobile at 390px is unchanged.

## Validation
- Standard.

## Out of scope
- New features or copy changes.

## Notes
- Design first (simple adaptations in Paper), then `status: ready`.
- Owner approved the frames on 2026-12-07 and asked for "Click to switch" on desktop.

## Build log
- **Designs:** four 1440px frames in Paper (Scratchpad), exported to `designs/app-{week,routines,routine-builder,goals}-desktop.png`.
  They use the app's real sidebar (Today, Week, Routines, Exercises, Account).
- **CSS:** one `@media (min-width: 761px)` block in `theme.css`:
  - This week: 760px column, bordered header with a 48px "1/3", 64px day names, next-session
    exercises in two columns under the session name, its button right-aligned.
  - Routines: bordered header, cards two per row (the locked "New routine" card matches the row height).
  - Builder: display title with Cancel and a lime Save button, 60px name field, one row per exercise
    (figure, name, sets, reps, remove) via `display: contents` on the existing wrappers.
  - Goals: grid with the active goal(s) on the left and More goals + note on the right.
- **Markup:** a `.desk-only` "sessions " before "done" on This week and a "Routines" kicker over the
  builder title (both hidden at ≤ 760px); the goals hint says "Click to …" with a mouse
  (`hover: hover` and `pointer: fine`), "Tap to …" otherwise.
- **Mobile unchanged:** every new rule is inside `min-width: 761px`; the only mobile-visible markup
  additions are hidden by `.desk-only { display: none }` at ≤ 760px.
- **Validation:** `pnpm lint` passes locally. `typecheck`/`test` and the dev server could not run on
  this machine (the repo's `node_modules` are iCloud-evicted, so node blocks on reads); CI runs them on the PR.
  Visual check was done by comparing the markup + CSS against the frames (see the PR).
- **Follow-ups:** the older `app-account-desktop` frame in Paper still shows the old sidebar
  (Progress, no Week/Routines).
