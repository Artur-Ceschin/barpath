---
status: done           # draft | needs-design | ready | done
priority: 1            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: []             # no visual change
---

# BP-043: Keep the screen on during a workout

## Why
With the phone down between sets it locks, the page pauses, and the rest countdown (and its BP-042 beeps) stops.
Asked for by the owner on 2026-12-15.

## Scope
- A screen Wake Lock while the guided session is open; asked for again when the page comes back into view
  (browsers drop it when hidden); released when the session closes.

## Acceptance criteria
- [x] Opening a session asks for a screen wake lock; Today alone doesn't.
- [x] After the page is hidden and shown again during a session, the lock is asked for again.
- [x] Closing the session releases it, and hiding or showing the page afterwards asks for nothing.
- [x] Browsers without Wake Lock, or that refuse it, run the session as before.

## Validation
- Chrome (local, 390px) with `navigator.wakeLock` recorded, and with it removed.

## Out of scope
- A setting to turn it off (would need a Paper design).

## Notes
- Wake Lock works in Safari 16.4+ (iPhone) and Chrome on Android. Battery saver can refuse it; nothing breaks.

## Build log
- `src/app/web/index.html`: "screen awake" section (`keepAwake`, `letSleep`, a `visibilitychange` listener),
  called from `openSession` and `closeSession`. Doc in `src/app/web/README.md` → Guided session.
- Chrome check: Today -; start request; hidden release; visible request; Set done -; close release; after close -.
  Without Wake Lock: nothing requested, session runs (Set done → rest).
