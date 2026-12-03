---
status: done
priority: 1
depends_on: []
design: [designs/app-exercise-detail-mobile.png]
---

# BP-005: 3D exercise figure and exercise detail page

## Why
The stick figures show the path of a rep but not which muscles work or what good form looks like.
Beginners need to see the body: where the hands go, how the hips stay, what should burn.

## Scope
- A 3D figure (three.js, drawn look) for push-up, Australian row and pull-up: plays the rep in the
  guided session's Set phase, with the trained muscles filled in. Drag to turn it.
- Exercise detail page, opened from the library card: chain and link, name, muscles legend, tempo,
  "How to" in 4 steps (stills of the 3D figure) and "Watch out" (common mistakes).
- `GET /_figure.js` serves the figure as one module; `GET /api/exercises` adds `guide` per exercise.

## Acceptance criteria
- [x] The Set phase shows the 3D figure for the 3 exercises and the SVG figure for all others.
- [x] The SVG figure stays when WebGL is missing or the module fails to load.
- [x] The figure stops when the set ends or the session closes; reduced motion holds one position.
- [x] Library cards of the 3 exercises open the detail page (mouse and keyboard); Back returns.
- [x] Detail page matches the approved mobile frame at 390px.
- [x] `/_figure.js` and the guides are covered by tests.

## Validation
- Standard, plus a visual check at 390px of the session Set phase and the 3 detail pages.

## Out of scope
- 3D motions for the other exercises (follow-up ticket).
- A desktop frame for the detail page (it reuses the mobile column, 4 steps per row).

## Notes
- three.js 0.170.0 added as a dev dependency (approved by the owner); it is only bundled into
  `/_figure.js`, never into the Lambda's own code.
- Model: Quaternius "Universal Base Characters" (CC0). See `src/app/web/figure/README.md`.

## Build log
- Prototyped the look in a scratch page (toon shading, outlines, mask head, muscle fills, flat shorts).
- Reduced the model to `body.glb` (464 KB) and baked the ink lines and shorts mask into `marks.png` (104 KB).
- Ported the motions and renderer to `src/app/web/figure/`, bundled with esbuild (~1.3 MB, loaded on demand).
