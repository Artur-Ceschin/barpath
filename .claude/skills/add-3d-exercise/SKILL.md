---
name: add-3d-exercise
description: Give a BarPath library exercise the 3D mannequin and a how-to guide (motion in src/app/web/figure/motions-*.js, guide in src/app/guides/, tests, docs). Use for any ticket that adds or changes a 3D exercise figure.
---

# Add a 3D exercise

An exercise shows the 3D figure in the session's Set phase and gets a detail page as soon as it has
**both** a motion and a guide; `tests/figure3d.test.mjs` fails if one exists without the other.
Background: `src/app/web/figure/README.md`. Ids come from `src/app/library.ts`.

## 1. Motion (`src/app/web/figure/`)

Shared helpers (`V`, `ik`, `solve`, `plank`, `finish`, body lengths) live in `rig.js`. Put the motion in its
chain's file: `motions-upper.js` (push, pull, arms, dips), `motions-core.js` (core and skills) or
`motions-legs.js`, and add its id to that file's return map. Ring versions are in `motions.js` (`onRings`).

Reuse a factory before writing a new one. Each variant should be a few lines with a one-line comment
on what makes it different.

| Factory | Covers | Knobs |
| --- | --- | --- |
| `press({...})` | push-ups on the toes | `handY` (0.04 floor, 0.45 bench), `handZ` (half grip width), `handBack`, `bench`, `pole` |
| `hang({...})` | bar 2.25 m up | `half` (half grip width), `hand: { curl, thumbsOut }`, `pole` |
| `lean({...})` | under a low bar, heels down (row, curl) | `gap`, `half`, `overhead`, `pole` |
| `support({...})` | parallel dip bars (`bars`) | `range` (part of the dip to play) |
| `extension(handY)` | triceps extension on the toes | hand height |
| `supine(pose)` | on the back, hands free | the pose function |
| `onRings(base, y)` | ring version of any motion | grip height; draws rings on straps |
| `standing({...})` | on the feet (squats) | `ankles`, `kneePole`, `feet`, `hands`; see `squatMotion`, `split` |

Any key you pass (`work`, `phases`, `stills`, `still`, `target`, `view`) overrides the factory default.

A new movement family (dip, squat, hollow body...) gets its own factory next to the others:
- `pose(p)` returns joints `sL eL wL hipL kL aL tL` (+ `R`), `u` (body up) and `f` (chest facing),
  for `p` from 0 (start) to 1 (other end). Build the trunk with `plank()` or by hand, then call
  `finish(b, hands, pole, footDir)`; it places shoulders and solves the elbows with `ik()`.
- Find limits with `solve(fn, lo, hi)` instead of hand-tuned angles.
- `bar: { x, y, half }` draws a bar (also used for a bench edge or dip bars).

Fields every motion needs:
- `work: { main: [...], help: [...] }`, using the muscle regions in `figure3d.js` (`REGION`): chest, abs,
  delts, biceps, triceps, forearms, lats, upperBack, quads, hamstrings, calves. Glutes have no region: the
  shorts always draw over them.
- `phases`: `{ to, dur }` loop matching the guide's tempo (seconds).
- `stills`: one `p` per guide step, in step order; `still: { aspect, zoom }` for their frames.
- `pole(s)` per side (`s` = 1 left, -1 right): where the elbows point.

Lessons already paid for:
- Narrow or wide grips: compute reach with the lateral offset (`press` does
  `sqrt((ARM*0.985)^2 - (D.sh - handZ)^2)`), or the hands float above the floor.
- Underhand grip: `hand.thumbsOut: true` turns the forearms (chin-up).
- Load (vest, plate) is not drawn; say so in the comment and the ticket's build log.

## 2. Guide (`src/app/guides/<group>.ts`, same grouping as the motions)

`muscles` [main, helpers] matching `work`; `tempo` like "2s down · 1s up"; exactly one step per still
(title 1–3 words, text one or two short sentences); 3 `mistakes` written as "Problem. Fix.". en-US,
brand voice: short, direct, no emoji.

## 3. Tests

- Add the id to the guide loop in `tests/app.test.ts`. If the "no guide" check uses this exercise,
  move it to one still without a figure.
- `tests/figure3d.test.mjs` already checks every motion: arm lengths stay fixed, hands stay on their bar,
  bars or floor (skipped for `free: true` motions, hands in the air), and no joint goes through the floor.
  Add a check there only for something new (a foot on a box).

## 4. Docs and check

- Render the list thumbnails: `node --import tsx src/app/web/figure/make_thumbs.mjs` (needs Chrome), look at the new
  `thumbs/<id>.webp` and commit it. If another key position reads better small, set it in the script's `STEP`.
- Update the coverage lists in `src/app/web/figure/README.md`, `src/app/README.md` and the Status line
  of `CLAUDE.md`.
- `pnpm lint && pnpm typecheck && pnpm test`.
- Look at it at 390px with `pnpm dev`: the Set phase plays the loop, the detail page shows the 4 stills
  and the guide. If no browser is available, say so in the PR and leave the visual check to the owner.
