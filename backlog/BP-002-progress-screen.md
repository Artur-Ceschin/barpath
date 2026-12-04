---
status: done
priority: 2
depends_on: []
design: [designs/app-progress-free-mobile.png, designs/app-progress-pro-mobile.png, designs/app-progress-empty-mobile.png, designs/app-today-progress-row-mobile.png]
---

# BP-002: Progress screen

## Why
Users can't see how far they've come. SPEC.md lists a Progress screen (weekly streak, total
workouts, current level per chain; history is Pro).

## Scope
- A Progress view reached from Today or Account (the tab bar already has 5 items).
- Streak, total workouts, current link per chain; Pro: past workouts (`GET /api/history`).

## Acceptance criteria
- [x] Free users see streak, totals and chains; history shows the Pro price and opens checkout.
- [x] Pro users see their past workouts, newest first.
- [x] Empty state for a user with no workouts.

## Validation
- Standard.

## Out of scope
- Charts beyond what the approved design shows.

## Notes
- Design first (mobile 390px in Paper), then `status: ready`.

## Build log
- **Changed:** `index.html` gets `#view-progress` (markup + `// ---- progress` section), the Today
  streak card becomes a button to it, Account gets a Progress row; `theme.css` gets the `.p-*` styles.
  No API change: the screen reuses `GET /api/today` and the existing Pro route `GET /api/history`.
- **Free:** streak, totals and chains from `/api/today`; History shows the {{PRICE}} teaser whose Get Pro
  button is `data-checkout` (`App.checkout()`). Checked in a 390px headless Chrome screenshot.
- **Pro:** `/api/history` (newest first from the store), 20 rows at a time, "Show older workouts" adds
  20 and hides at the end (24 sample workouts: 20, then 24 and the button hidden).
- **Empty:** total 0 shows "Week 1 · your starting point", gray 0 streak, dashed weeks, "Start <day>"
  (opens today's session) and "From your sign-up test". Screenshot checked against the frame.
- **Entry points:** Today streak card (desktop), a streak row under the goal card (mobile, approved in
  the PR) and an Account row. Tapping the mobile row opens Progress (checked in headless Chrome).
- **Review fix:** "Show older workouts" no longer sticks: every visit resets to the first 20.
- **Follow-ups:** BP-012 (history past 200 workouts). History rows aren't tappable (no workout detail view).
