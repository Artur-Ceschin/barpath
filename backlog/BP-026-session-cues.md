---
status: done
priority: 1
depends_on: []
design: [designs/session-rest-sound-mobile.png, designs/session-header-sound-off-mobile.png]
---

# BP-026: Session cues: sound toggle and vibration

## Why
At the bar the phone sits on the ground. Users miss the end of a rest, and the screen locks mid-set, so they
pick up the phone and unlock it between sets. Some places (a shared gym, home at night) need a quiet session.

## Scope
Beeps (BP-042) and keeping the screen on (BP-043) shipped first, so this ticket is what's left:
- A "Sound" button in the session header (next to ✕), on by default, remembered on the device (`localStorage`).
  Off mutes every session sound.
- A vibration at the end of a rest where `navigator.vibrate` exists (Android).

## Acceptance criteria
- [x] With sound on, the session plays its sounds; with sound off, it is silent.
- [x] The phone vibrates at the end of rest where supported.
- [x] The toggle keeps its state across sessions on the same device.
- [x] Matches the approved frames at 390px.

## Validation
- Standard. Chrome check of the toggle, the stored choice and the vibration call; manual check on a phone
  after deploy.

## Out of scope
- Voice counting, music, custom sounds, a separate vibration setting.

## Notes
- iOS ignores `navigator.vibrate`; the beep is the cue there.
- The vibration ignores the sound toggle: muting is about noise, and a buzz is what a muted user still wants.

## Build log
- `index.html`: speaker button `#s-sound` (`aria-pressed`) next to ✕, icons `i-sound` / `i-sound-off`;
  `soundOn` read from `localStorage["barpath.sound"]`, `playSound()` returns early when off;
  `navigator.vibrate?.(400)` when the rest countdown reaches zero (not on Skip rest: the user is holding the
  phone then).
- `theme.css`: `.s-sound` (22px icon, muted color when off); no gap between ✕ and the speaker on mobile, as
  in the frame.
- Docs: `src/app/web/README.md` → Guided session. Designs exported to `designs/`.
