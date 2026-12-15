---
status: done           # draft | needs-design | ready | done
priority: 1            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: []             # sound only, no visual change
---

# BP-042: Sounds when a set starts and ends

## Why
Between sets the user puts the phone down. They should hear when the next set starts and get a confirmation
when they finish one, without watching the screen. Asked for by the owner on 2026-12-15.

## Scope
- Guided session only: a "go" beep when a set starts (first set, end of rest, Skip rest), ticks in the last
  3 seconds of rest, a chime on Set done and a longer one on the last set.
- Web Audio tones generated in the page: no audio files, no packages.

## Acceptance criteria
- [x] Nothing plays before Start workout (browsers require a tap first).
- [x] Start workout plays the "go" beep for the first set.
- [x] Set done plays the two-note chime; the last set plays the four-note finish instead.
- [x] The last 3 seconds of rest tick, then the "go" beep plays as the next set opens; Skip rest plays "go" too.
- [x] Without Web Audio the session works as before, silently.

## Validation
- Chrome (local, 390px) with the tones recorded in order at each step.

## Out of scope
- A mute switch in the session (needs a Paper design); the phone's volume and silent switch apply.
- Keeping the screen awake during rest.

## Notes
- With the phone locked, browsers pause the page, so the rest-end beep can be late or missing. A
  "keep screen on during a workout" option (Wake Lock API) would fix that; follow-up if the owner wants it.

## Build log
- `src/app/web/index.html`: new "session sounds" section (`unlockSound`, `SOUNDS`, `playSound`) and four calls in
  the session (`openSession`, `tick`, `showSet`, `setDone`). Doc in `src/app/web/README.md` → Guided session.
- Chrome check (`playwright`, AudioContext wrapped to record each tone): before start silent; start 988;
  Set done 523,784; rest end 660,660,660,988; Skip rest 988; last set 523,659,784,1047 then the Done screen.
