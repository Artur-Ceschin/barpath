---
status: done
priority: 1
depends_on: [BP-015]
design: [designs/app-exercise-detail-mobile.png]
---

# BP-016: 3D figure for the dip chain

## Why
The dip chain (bench dip → weighted dip) still shows stick figures, while pull and push now play the 3D
mannequin. Dips are the next chain in the library order and work muscles the figure already highlights.

## Scope
Follow `.claude/skills/add-3d-exercise/SKILL.md`.
- 3D motions (`src/app/web/figure/motions.js`) and guides (`src/app/guides.ts`) for bench dip, support
  hold, negative dip, dip and weighted dip.
- **Parallel bars:** dips need two bars running forward (along x) at each side of the body, not the
  single crosswise pull-up bar. Add them to `figure3d.js` next to the existing bar, as a separate motion
  field (e.g. `bars: { y, z, length }`), so pull-ups are unchanged.
- **Bench dip:** hands on a bench edge behind the hips, heels on the floor, knees slightly bent.
  Draw the bench the same way as incline push-up does (a low bar).
- **On the bars** (support hold, negative dip, dip, weighted dip): one `support()` factory, like `hang()`.
  - Neutral grip (palms facing in) with straight arms at the top.
  - At the bottom, the shoulders are just below the elbows.
  - The torso leans slightly forward, and the elbows point back.
  - Knees are bent with the feet together behind, and the feet stay clear of the floor in every pose.
- Variants:
  - **Support hold:** a timed hold. The loop is a slow shoulder set (shrug → push the bars away → hold).
    Stills: jump up, lock out, shoulders down, hold.
  - **Negative dip:** jump to the top, then 5 s down. The stills start at the top, like negative pull-up.
  - **Weighted dip:** the same rep as dip, with the load not drawn.
- Tests:
  - The hand-contact check in `tests/figure3d.test.mjs` also covers `bars`.
  - New check: the feet stay above the floor on the bars.
  - The "no guide" check in `tests/app.test.ts` (`dip`, line ~380) moves to an exercise that still has no
    figure, e.g. `squat`.

## Acceptance criteria
- [x] The 5 exercises play their 3D motion in the Set phase and open a detail page with 4 steps.
- [x] Dip, negative dip, weighted dip and support hold are drawn on two parallel bars. Bench dip is drawn on
      a bench behind the hips.
- [x] Bone lengths stay fixed, and the hands stay on their bars or bench, in every pose (test).
- [x] On the bars, the feet never touch the floor (test).
- [x] Pull-up, push-up and the other existing figures look and move the same as before.

## Validation
- Standard, plus a visual check at 390px of the Set phase and the 5 detail pages (the dip bottom reads
  as "shoulders just below elbows", and nothing cuts through the bars).

## Out of scope
- Ring versions (ring support hold, ring dip): there are no rings on the figure yet.
- Legs, arms and core chains, muscle-up, pike push-up and wall handstand (one ticket each).
- Drawing the load on weighted exercises.

## Notes
- Owner asked for this ticket on 2026-12-07, after BP-015; one ticket per chain.
- Muscles: chest, triceps and delts are already regions in `figure3d.js`. Use `work`: dip and negative dip
  `{ main: [chest, triceps], help: [delts, abs] }`; bench dip `{ main: [triceps], help: [chest, delts] }`;
  support hold `{ main: [triceps, delts], help: [chest, abs] }`.
- Tempos come from `library.ts` (e.g. dip "Lean in · 2s down · lock out").
- If the neutral grip needs a new hand option in `figure3d.js` (like `thumbsOut`), add it there.

## Build log
- `motions.js`: `support()` for the four bar exercises (`bars` 1.3 m up, 50 cm apart; the bottom is solved so the
  shoulders sit 3 cm under the elbows; lean 6° at the top to 23° at the bottom; knees bent, feet together behind).
  Support hold maps p onto the top 30% of a dip (land on bent arms, press to lockout, hold); negative dip's stills
  start at the top; weighted dip doesn't draw the load. `benchDip`: hands on a bench edge 45 cm up behind the hips,
  heels fixed on the floor (knees solved by IK), upper arms level at the bottom.
- `figure3d.js`: parallel bars (`m.bars`: two rails along x with four posts) and `hand.thumb` for the neutral grip.
- `guides.ts`: 5 guides. Tests: the guide loop covers the 5 ids (the "no guide" example moved to `squat`); the hand
  check reads `bars`; a new check keeps knees, ankles and toes above 10 cm on the bars.
- Legs on the bars: bent with feet behind (the ticket's recommended option; the PR question went unanswered).
- **Validation:** see the PR. The 390px visual check is left to the owner (no browser available to the agent).
