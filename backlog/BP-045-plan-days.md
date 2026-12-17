---
status: ready
priority: 1
depends_on: []
design: [designs/app-today-rest-mobile.png]   # existing Rest day layout, new copy only
---

# BP-045: One workout a day, and no "catching up" in your first week

## Why
Found in the 2026-12-17 regression. Right after saving a workout, Today offers the next session at once ("Catching
up Wednesday" + Start workout), which invites two full workouts in one day. And a user who signs up on a Thursday
is told they're "Catching up Monday" on day one, then sees Thursday's workout listed under Monday in This week.

## Scope
- **Done for today:** when a plan workout was saved today (user's local date, `?tz=`), `/api/today` returns
  `status: "rest"` (with `due` = the next session's weekday as now). Today shows the existing Rest day view with
  title "Done for today" and lead "Nice work. Next one is <weekday>." (or "Next one is tomorrow."). "Train now"
  stays, so someone who really wants a second session can still start it. Routine workouts don't count here.
- **First week:** in the week the account was created (`user.createdAt`, local date), a session scheduled before the
  sign-up weekday is not "catch-up": it's offered as today's session (kicker "Week 1, Day N" as on a normal day).
- **This week shows the real day:** a done session's row says the weekday it was done on ("Done Thu") when that
  differs from its planned day. `/api/today` → `schedule[i]` gets `doneOn` (0 = Monday) for done sessions.
- Pure logic in `coach.ts` (`sessionStatus` gets the extra inputs), unit tested.

## Acceptance criteria
- [ ] After saving today's plan workout, Today shows "Done for today" with the next session's day and Train now;
      the next day it shows the next session as usual.
- [ ] Train now from that screen starts the next session and saves it normally.
- [ ] A user who signs up on Thursday (3-day plan) sees Day 1 as today's session, no "Catching up".
- [ ] Missed sessions in later weeks still say "Catching up <day>" (unchanged).
- [ ] This week shows "Done Thu" for a session planned Monday but done Thursday.
- [ ] Tests in `tests/app.test.ts` with a fixed clock for each case above.

## Validation
- Standard, plus a browser run: sign up, finish a workout, check Today and This week at 390px.

## Out of scope
- Moving sessions to other days by hand, changing the weekly schedule, routines.

## Notes
- Copy-only change to an approved layout, so no new Paper frame; if the owner wants a different look for
  "Done for today", move this to `needs-design` first.

## Build log
_Filled in by the agent in the PR._
