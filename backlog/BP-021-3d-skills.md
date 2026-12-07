---
status: done
priority: 1
depends_on: [BP-020]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-021: 3D figure for muscle-up, pike push-up and wall handstand

## Why
The owner asked for every exercise to get the 3D mannequin (2026-12-07). These three skills finish the chains.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`. Motions and guides for muscle-up, pike push-up and wall handstand
(with a wall prop).

## Acceptance criteria
- [x] The 3 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] Every chain exercise now has a guide and a motion (test over the whole library).
- [x] The muscle-up's torso never passes through the bar.

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 3 detail pages.

## Out of scope
- Ring versions (BP-022).

## Build log
- Muscle-up: keyframes for the shoulders and torso lean (dead hang, pull to the chest leaning back, chest over the
  bar, dip bottom, lockout), hands fixed; the elbow pole swings from forward to back as the chest passes the bar. The
  bar stays 9-11 cm in front of the torso centerline wherever the torso is at bar height (checked).
- Pike push-up: the shoulders travel from straight arms to just above the hands (head 14 cm off the floor); the hips
  are solved between the toes and the shoulders, so the legs stay straight.
- Wall handstand: plank with the feet on the wall, walking up to a straight body, chest to the wall, hands 31 cm out;
  `figure3d.js` draws a wall when the motion has `wall`.
- Tests: the guide test now covers every chain exercise instead of a list; ring versions are the "no guide" case.
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
