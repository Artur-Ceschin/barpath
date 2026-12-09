---
status: ready
priority: 2
depends_on: [BP-002]
design: [designs/app-progress-pro-mobile.png]
---

# BP-012: History past 200 workouts

## Why
`GET /api/history` returns at most 200 workouts. A Pro user past 200 sees the list end with no sign that
older workouts exist (found by the review of PR #18, BP-002).

## Scope
- `GET /api/history?before=<createdAt>` pages through workouts (newest first, e.g. 50 per page) with a
  DynamoDB key condition, never a scan; the response says whether more exist.
- Progress "Show older workouts" fetches the next page when the loaded ones run out.

## Acceptance criteria
- [ ] A Pro user with more than 200 workouts can reach the oldest one from Progress.
- [ ] "Show older workouts" hides only when there is nothing older.
- [ ] Route tests: happy path, paging, 401, 402 for Free.

## Validation
- Standard.

## Out of scope
- Workout detail view, search or filters.

## Notes
- Owner marked ready on 2026-12-09. The button reuses the Progress list style from the frame above
  (an outline button under the last workout); no new screen.
- Source: review summary on PR #18.

## Build log
_Filled in by the agent in the PR._
