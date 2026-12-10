---
status: done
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
- [x] A Pro user with more than 200 workouts can reach the oldest one from Progress.
- [x] "Show older workouts" hides only when there is nothing older.
- [x] Route tests: happy path, paging, 401, 402 for Free.

## Validation
- Standard.

## Out of scope
- Workout detail view, search or filters.

## Notes
- Owner marked ready on 2026-12-09. The button reuses the Progress list style from the frame above
  (an outline button under the last workout); no new screen.
- Source: review summary on PR #18.

## Build log
- `GET /api/history?before=<createdAt>` returns 50 workouts newest first plus `hasMore` (queries 51 rows, key condition, no scan). Invalid cursor: 400.
- `src/core/db.ts`: `query` gets a `before` option (sort-key upper bound, DynamoDB `BETWEEN`) in both drivers; needed for the key condition.
- Progress: "Show older workouts" fetches the next page with `before=<oldest loaded createdAt>` when loaded workouts run out; hides only when `hasMore` is false and all loaded are shown.
- Validation: new test pages through 260 workouts to the oldest (no duplicates); existing test covers Free 402 and 401; lint, typecheck, test pass.
- Review fixes: cursor is `createdAt#id` (`next`), so workouts sharing a millisecond are not skipped; double taps are ignored while a page loads; `before` uses DynamoDB `ExclusiveStartKey`, no `prefix` requirement.
