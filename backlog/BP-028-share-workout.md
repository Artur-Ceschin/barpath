---
status: done
priority: 2
depends_on: []
design: [designs/session-done-share-mobile.png, designs/share-card.png, designs/share-card.jsx]
---

# BP-028: Share a workout card

## Why
Finishing a hard session is the moment people want to show it. A good-looking card shared to Instagram or
WhatsApp brings in friends who train the same way.

## Scope
- Done screen: a "Share" button (secondary, next to Save workout, as in the approved frame) that renders a
  1080×1350 PNG card in the browser (canvas): the date, the session's exercises with sets × reps, total time, the
  weekly streak, and the BarPath mark.
- Shares through the phone's share sheet (`navigator.share` with the image file); where that's missing,
  downloads the PNG.
- Nothing personal on the card (no email or name), nothing sent to the server.

## Acceptance criteria
- [x] Share opens the share sheet with the image where file sharing exists; desktop downloads it.
- [x] The card shows the right exercises, totals and streak for the session just finished (card data built by a
      pure function with a unit test).
- [x] The card and the button match the approved frames.

## Validation
- Standard, plus a manual share on a phone after deploy.

## Out of scope
- Public share links, social login, sharing from History, the site address on the card (no custom domain yet,
  BP-008).

## Notes
- Fonts on the canvas: `document.fonts.load` before drawing so the display font draws.
- Phones only open the share sheet straight after a tap, so the card is drawn when Done opens, not on the tap.

## Build log
- `src/app/web/share.js` (new, browser module): `cardData()` (pure: rows "4 × 5" when every set matches, else
  "10 · 9 · 8"; seconds get "s"; exercises with no sets left out; up to 5 lines, then 4 + "+N more"; streak + 1
  when this is the week's first workout), `cardFile()` (canvas → PNG `File`), `shareFile()` (share sheet or
  download; closing the sheet is not an error).
- Served as `/_share.js`: `bundleShare()` in `figure/bundle.mjs`, the `share-bundle` import in `build.mjs`,
  `vitest.config.ts`, `src/types.d.ts` and `routes.ts` (same pattern as `/_figure.js`; build config touched for it).
- `index.html`: runs get a `title` (plan day or routine name); `prepareShare()` on Done; `#pd-share` button with
  the `i-share` icon. `theme.css`: `.s-foot` is a row, `.s-share`.
- Five rows are 84px instead of 98 so they clear the headline; four or fewer match the frame.
- Tests: `tests/share.test.mjs` (card data), `/_share.js` route in `tests/app.test.ts`. Chrome: the share sheet
  gets `barpath-workout.png` (image/png); without file sharing the PNG downloads; the drawn card checked against
  the frame; the button stays after Save workout.
- Docs: `src/app/web/README.md`, `src/app/README.md`, `ARCHITECTURE.md`.
