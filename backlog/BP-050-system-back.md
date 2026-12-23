---
status: done
priority: 1
depends_on: []
design: []
---

# BP-050: The phone's Back gesture stays inside the app

## Why
On a phone, Back is the first thing a thumb reaches for. The page never touches browser history (`index.html` has no
`pushState`/`popstate`; the only history call is `replaceState` after checkout), so Back or the edge swipe leaves BarPath
from every screen. Steps: sign in, Exercises, open any detail page, press browser Back: the user lands on the previous
page of the browser (blank in the test), not on Exercises. The same happens in a session, the builder and Goals. In
the middle of a set that means losing the screen the user was looking at. The in-page arrow ("Exercises", "Today")
works, so users learn two ways to go back and only one of them works. Also: after the in-page back from a detail page,
Exercises is at scroll 0 again (opened from scroll 1500), so a user who browses the library loses their place.

## Scope
- Push one history entry when a screen opens above its parent (exercise detail, Goals/Progress, routine builder,
  session) and handle `popstate` by doing what the in-page back control does.
- In a session, Back closes it the same way the x button does (pause, not discard).
- Remember the Exercises scroll position and chain filter when returning from a detail page.

## Acceptance criteria
- [x] Browser Back from an exercise detail page shows Exercises, scrolled to where the user left it, same filter.
- [x] Browser Back inside a session pauses it and shows Today with "Resume workout".
- [x] Browser Back from Goals, Progress and the routine builder shows the screen they were opened from.
- [x] Back on a top-level screen (Today) still leaves the app normally.
- [x] A test covers Back from the detail page and from a session.

## Validation
Standard, plus Back/forward by hand at 390.

## Out of scope
- Deep links or URLs per screen.

## Notes
Needs a Paper design before ready only if the user should see a "Paused" state (otherwise no UI change).
Evidence: UX audit 2026-12-23, steps above; no screenshot (the page after Back is blank).

## Build log
- `index.html`: `layer(fn)` / `unlayer()` / `back()` and one `popstate` handler. `show(view, back)` takes what Back
  does for a sub-screen; top-level screens drop any entry. Session open adds a layer (Back = ×), `closeSession` drops
  it. An open dialog closes first. A layer opened while the previous entry is still popping waits for that pop.
- Exercises keeps `libFilter` (already did) and now restores the scroll from before the detail page.
- Progress's back link says "Today" or "Account", whichever opened it.
- No UI change, so no Paper design (the owner approved building without one).
- Validation: `tests/e2e/back.e2e.ts` at 390 and 1440: detail (filter + scroll), session (pauses, Resume), swap sheet
  then session, Progress from Account, builder, Progress → Start workout, tabs add no history.
- Follow-ups: none.
