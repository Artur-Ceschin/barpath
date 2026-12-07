---
name: design-in-paper
description: Draft a BarPath screen or UI change in Paper (390px first, then 1440px), get the owner's approval, and export the frames to designs/. Use before building any new screen or visible UI change, and for tickets with status needs-design.
---

# Design in Paper

CLAUDE.md rule: UI first, in Paper, then code. No UI code before the owner approves the frames.

## Draft

1. Paper file: `designs/design.json` (`fileId`, `url`). Load the Paper guide
   (`get_guide({ topic: "paper-mcp-instructions" })`), then `get_basic_info` and
   `get_font_family_info` before any text styling.
2. Start from what exists: duplicate the closest approved frame (`get_tree_summary` to find it) rather
   than drawing from scratch, so tokens, type and spacing stay the app's.
3. **390px first**, then 1440px only if the ticket asks for desktop. Frame names:
   `<area>-<screen>[-<state>]-<mobile|desktop>`, e.g. `app-week-desktop`, `app-progress-empty-mobile`.
4. Follow CLAUDE.md → Design and SPEC.md: `base.css` tokens, display font for headlines and numbers,
   Inter for the rest, left-aligned, one primary action, tap targets ≥ 44px, real en-US copy.
5. `get_screenshot` after each visual group and fix what looks off. Paper has no `margin-block`: use the
   parent's `gap`. Set `height: fit-content` when content clips. End with `finish_working_on_nodes`.

## Approval

Show the owner the frames (names and what changed) and wait for an explicit approval. Apply requested
changes in Paper, not in code. Ask only the questions that are theirs to answer, with a recommendation.

## Export (after approval)

1. `export` each approved frame as PNG to `designs/<frame>.png`; for a new screen layout also save
   `get_jsx` to `designs/<frame>.jsx` (exact values for the build: read sizes and colors from it or from
   `get_computed_styles`, never from the PNG).
2. Add the frames to `designs/design.json` (`name`, `width`) and update `exportedAt`.
3. List the files in the ticket's `design:` field; the owner moves it from `needs-design` to `ready`.
4. Build it faithfully at both widths: new desktop rules only under `@media (min-width: 761px)`
   in `theme.css`, so 390px stays unchanged.
