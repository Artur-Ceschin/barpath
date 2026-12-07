---
status: done
priority: 1
depends_on: [BP-018]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-019: 3D figure for the core chain

## Why
The owner asked for every exercise to get the 3D mannequin (2026-12-07). One ticket per chain.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`. Motions and guides for dead bug, hollow body hold, hanging knee
raise and tuck front lever.

## Acceptance criteria
- [x] The 4 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] Bone lengths stay fixed; hands stay on the bar for the hanging ones (test). Floor exercises are marked `free`.

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 4 detail pages.

## Out of scope
- Showing both sides of the dead bug (the loop shows one side; the guide says to switch).

## Build log
- `motions.js`: `supine()` sets up the floor exercises (hips on the floor, head toward -x, hands `free`). Dead bug
  reaches the left arm overhead while the right leg straightens from a tabletop; hollow body lifts the shoulders
  and straight legs from flat. Knee raise reuses the dead hang with the thighs swinging up to above the hips. Tuck
  front lever swings straight arms back until the back is level under the bar, thighs tight along the torso.
- Tests: the hand check skips `free` motions; the guide test covers the 4 ids.
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
