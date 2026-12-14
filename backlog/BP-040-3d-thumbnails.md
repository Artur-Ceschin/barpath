---
status: done
priority: 1
depends_on: [BP-022]
design: [designs/app-today-thumbs-mobile.png, designs/app-exercises-thumbs-mobile.png]
---

# BP-040: 3D thumbnails in every list

## Why
Every exercise has the 3D figure, but the lists still showed the old stick figures (left out of BP-015 and never
ticketed). The owner spotted it on Today on 2026-12-14 and approved the two frames the same day.

## Scope
A still of the 3D figure replaces the stick figure in every list, made ahead of time so phones don't load the 3D model
to show a list. 72×72 on Today and in the library on mobile; the other lists keep their thumbnail size.

## Acceptance criteria
- [x] Today, the rest-day list, the library, the routine builder, the picker and the next set in a session show the 3D still.
- [x] All 36 exercises, ring versions included, have one.
- [x] Lists don't download `/_figure.js`.
- [x] If the thumbnails fail to load, the lists still work, with empty boxes.
- [x] The stick figure only stands in for the 3D one in the session and how-to pages.

## Validation
- Standard, plus every list in Chrome at 390px and 1440px.

## Out of scope
- Telling the pull-up variations apart by picture: the movements look nearly the same, the name does that.

## Build log
- `make_thumbs.mjs` renders `thumbs/*.webp` from the motions in headless Chrome; `bundleThumbs()` packs them into
  `/_thumbs.js` (~250 KB, cached for a day, `?v=<version>`). One file because the Lambda sends only text, and 36 separate
  images would mean 36 Lambda calls for the library.
- `thumbnail(id)` in the page; `figure(id)` stays as the stand-in for the live figure.
- Test: `/_thumbs.js` has exactly one WebP per library exercise.
- Checked in Chrome at both widths: no broken images, no stick figures, no sideways scroll, and `/_figure.js` is only
  requested once a session starts.
