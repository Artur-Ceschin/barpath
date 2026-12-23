---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-054: Show what you did last time on the set screen

## Why
Returning user, day 10: the set screen shows only the target ("8 reps per set", `session-set`). The user can't see
whether 8 is a step up from last week, so progress is invisible exactly where effort happens, and Done only says
"same target" after the fact. The Today list does show "1/3 done" for the current session, so the pattern exists.

![Set](img/ux-2026-12-23-session-set.png)

## Scope
- Under "reps per set" show one short line from the last saved session with this exercise: "Last time 8, 8, 7".
  Nothing on the first time the user does the exercise.
- When the target went up since last time, say so in the same line: "Last time 7. Up 1 today."

## Acceptance criteria
- [ ] Line shows the logged reps of the last session of the same exercise (including a swapped-in one).
- [ ] No line and no empty gap for a new exercise.
- [ ] Number text is at least 16px and fits at 390 without moving the rep target.
- [ ] A route or unit test covers the lookup.

## Validation
Standard.

## Out of scope
- Charts, PRs and history screens (BP-002, BP-012).

## Notes
Needs a Paper design before ready.

## Build log
_Filled in by the agent in the PR._
