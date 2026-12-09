---
status: needs-design
priority: 1
depends_on: []
design: []
---

# BP-026: Session cues: rest beeps, vibration and screen awake

## Why
At the bar the phone sits on the ground. Users miss the end of a rest, and the screen locks mid-set, so they
pick up the phone and unlock it between sets.

## Scope
- Rest countdown: a short beep at 3, 2 and 1 seconds left and a longer one at zero (Web Audio, generated tones,
  no audio files), plus a vibration at zero where `navigator.vibrate` exists (Android).
- Keep the screen on while the guided session is open (Screen Wake Lock API; re-acquire on `visibilitychange`,
  release on quit or done). Silently skipped where unsupported.
- A "Sound" toggle in the session (on by default), remembered on the device (`localStorage`).
- Audio unlocks on the Start workout tap (browsers need a user gesture).

## Acceptance criteria
- [ ] With sound on, the rest countdown beeps at 3, 2, 1 and 0; with sound off, it is silent.
- [ ] The phone vibrates at the end of rest where supported.
- [ ] The screen stays on for the whole session and is released when the session closes.
- [ ] The toggle keeps its state across sessions on the same device.
- [ ] Matches the approved frame at 390px.

## Validation
- Standard. The cue logic (which second beeps) is a pure function with a unit test. Manual check on an
  iPhone and an Android phone, noted in the PR.

## Out of scope
- Voice counting, music, custom sounds, cues during sets (only rest).

## Notes
- iOS ignores `navigator.vibrate`; the beep is the cue there.
- Design: the toggle's place in the Rest and Set phases (`designs/session-rest-mobile.png` as the base).

## Build log
_Filled in by the agent in the PR._
