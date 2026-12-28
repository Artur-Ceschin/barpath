---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-059: Every tap target is 44px and no text is under 12px

## Why
`tour.json`: the four Goals "Pick" buttons are 64×40, routine-builder "Save" is 37×44, "1s up · 2s down" on the set screen is 11px, onboarding "Best start" is 11px.

![Evidence](img/ux-2026-12-28-goals.png)

## Scope
- Give Goals "Pick" and the builder "Save" a 44px minimum, and raise the two 11px labels to 12px or more.
- No other restyling.

## Acceptance criteria
- [ ] `pnpm ux` lists no small tap target on Goals or the builder at 390.
- [ ] `pnpm ux` lists no text under 12px.

## Validation
Standard, plus a 390 screenshot of the changed screen.

## Out of scope
- Anything not listed in Scope.

## Notes
Size S (CSS). Needs a Paper design before ready.

## Build log
_Filled in by the agent in the PR._
