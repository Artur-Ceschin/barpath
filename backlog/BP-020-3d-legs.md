---
status: done
priority: 1
depends_on: [BP-019]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-020: 3D figure for the legs chain

## Why
The owner asked for every exercise to get the 3D mannequin (2026-12-07). Legs need muscle regions first.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`.
- Leg muscle regions in `figure3d.js`: quads, hamstrings, calves.
- Motions and guides for assisted squat, squat, split squat, Bulgarian split squat and pistol squat.

## Acceptance criteria
- [x] The 5 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] The trained leg muscles fill in (quads main; hamstrings, calves as helpers).
- [x] No joint goes through the floor in any motion (new test, all exercises).

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 5 detail pages, and the leg fill.

## Out of scope
- Glutes fill: the shorts cover them and always draw on top.
- Showing both legs for split squat, Bulgarian and pistol (the guide says to switch).

## Build log
- `figure3d.js`: `legRegion()` splits each leg by its own hip-knee-ankle axis: front of the thigh = quads, back =
  hamstrings, back of the lower leg = calves.
- `motions.js`: `standing()` places each foot, the hip and the torso and solves the knees by IK. `squatMotion()`
  (hips back and 6 cm under the knees, torso leaning in; the assisted version holds a rail at chest height, drawn as
  a bar, and stays more upright), `split()` (front foot flat, back foot on its toes or laces down on a bench; the
  bottom is solved: back knee 9 cm off the floor, or front thigh level), and the pistol (hips near the heel, free leg
  straight out).
- Tests: every joint stays above the floor in every motion; the guide test covers the 5 ids (the "no guide" example
  moved to `muscle-up`). The `add-3d-exercise` skill lists the new factories and regions.
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
