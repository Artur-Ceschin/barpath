---
status: needs-design
priority: 2
depends_on: []
design: []
---

# BP-002: Progress screen

## Why
Users can't see how far they've come. SPEC.md lists a Progress screen (weekly streak, total
workouts, current level per chain; history is Pro).

## Scope
- A Progress view reached from Today or Account (the tab bar already has 5 items).
- Streak, total workouts, current link per chain; Pro: past workouts (`GET /api/history`).

## Acceptance criteria
- [ ] Free users see streak, totals and chains; history shows the Pro price and opens checkout.
- [ ] Pro users see their past workouts, newest first.
- [ ] Empty state for a user with no workouts.

## Validation
- Standard.

## Out of scope
- Charts beyond what the approved design shows.

## Notes
- Design first (mobile 390px in Paper), then `status: ready`.

## Build log
_Filled in by the agent in the PR._
