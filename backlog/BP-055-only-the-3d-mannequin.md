---
status: done
priority: 1
depends_on: []
design: []
---

# BP-055: Only the 3D mannequin, no stick figure

## Why
The owner asked to stop showing the old stick-figure "sticker" and use only the yellow 3D mannequin. Every one of the
36 exercises already has the mannequin, but the SVG stick figure still flashed on the set screen while the 3D module
loaded, and replaced the how-to stills on phones without WebGL. Two different bodies for the same exercise look
unfinished.

## Scope
- While `/_figure.js` loads, or when it fails (no WebGL), show the mannequin still from `/_thumbs.js` instead.
- Delete the SVG figure: `figure(id)` and its helpers in `index.html`, the `.fig*` styles, `src/app/figures.ts` and
  the `figure` field in `GET /api/exercises`.

## Acceptance criteria
- [x] With `/_figure.js` blocked, the set screen and the how-to page show the mannequin still and no SVG body.
- [x] `GET /api/exercises` has no `figure` field on any exercise or ring version.
- [x] With the 3D module available, the set screen still plays the 3D mannequin.

## Validation
Standard.

## Out of scope
- Old Paper frames that show the stick figure (design history, not shipped).

## Notes
Asked directly by the owner (2026-12-23). No Paper design: no new layout, the existing still takes the stick figure's
place in the same box.

## Build log
- `index.html`: `liveFigure` and the how-to fallback use `thumbnail(id, "fig-still")`; the SVG figure code (50 lines)
  is gone. `thumbnail` takes an optional class.
- `theme.css`: 12 `.fig*` rules removed, `.fig-still` sizes the still like the live figure.
- `routes.ts`: no `figure: figureFor(...)`; `src/app/figures.ts` (343 lines) deleted with its bone-length test.
- Validation: `tests/e2e/figure.e2e.ts` (blocks `/_figure.js`, 390 and 1440); `tests/app.test.ts` checks no `figure`
  field; `pnpm ux` at 390 shows the 3D mannequin on the set screen, no page errors.
- Follow-ups: none.
