---
status: done
priority: 1
depends_on: [BP-016]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-018: 3D figure for the biceps and triceps chains

## Why
The owner asked for every exercise to get the 3D mannequin (2026-12-07). The arm chains reuse the hang,
row and push-up motions, so they come right after the dip chain.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`.
- Motions and guides for bodyweight curl, chin-up hold, close-grip chin-up, bench triceps extension and
  triceps extension (low bar).
- Curl: palms up under a low bar, elbows high, forehead to the bar. Extensions: hands ahead of the shoulders on a
  bench or low bar, only the elbows bend, the head goes past the hands.

## Acceptance criteria
- [x] The 5 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] Bone lengths and hands on their bar or bench in every pose (test).
- [x] Australian row and the push-ups look the same as before.

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 5 detail pages.

## Out of scope
- Ring curl and ring triceps extension (rings ticket).

## Notes
- One ticket per chain, as approved for BP-015.

## Build log
- `motions.js`: the row became `lean()` (gap to the bar at the top, grip width, `overhead` to put the bar above the
  head); `bodyweight-curl` uses it with an underhand grip and the elbows pulled up, and stops where the body passes
  closest to the bar (forehead ~15 cm from it). The toe pivot shared by push-ups moved out of `press()` so
  `extension()` can use it: straight arms 34° ahead of vertical at the top, shoulders 6 cm under the grip at the
  bottom, elbows pointing down. Chin-up hold and close-grip chin-up are `hang()` variants (underhand; hands
  10 cm apart for close grip).
- `guides.ts`: 5 guides; the guide test covers them.
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
