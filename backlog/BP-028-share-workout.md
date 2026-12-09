---
status: needs-design
priority: 2
depends_on: []
design: []
---

# BP-028: Share a workout card

## Why
Finishing a hard session is the moment people want to show it. A good-looking card shared to Instagram or
WhatsApp brings in friends who train the same way.

## Scope
- Done screen: a "Share" button (secondary, under the effort rating) that renders a 1080×1350 PNG card in the
  browser (canvas): the date, the session's exercises with sets × reps, total time, the weekly streak, and the
  BarPath logo and URL.
- Shares through the phone's share sheet (`navigator.share` with the image file); where that's missing,
  downloads the PNG.
- Nothing personal on the card (no email or name), nothing sent to the server.

## Acceptance criteria
- [ ] Share opens the share sheet with the image on iOS Safari and Android Chrome; desktop downloads it.
- [ ] The card shows the right exercises, totals and streak for the session just finished (card data built by a
      pure function with a unit test).
- [ ] The card and the button match the approved frames.

## Validation
- Standard, plus a manual share on a phone, noted in the PR.

## Out of scope
- Public share links, social login, sharing from History.

## Notes
- Design: two frames, the card (1080×1350, shown scaled) and the Done screen with the button.
- Fonts on the canvas: wait for `document.fonts.ready` so the display font draws.

## Build log
_Filled in by the agent in the PR._
