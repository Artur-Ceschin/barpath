---
status: done           # draft | needs-design | ready | done
priority: 1            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: [designs/brand-app-icon-directions.png, designs/brand-app-icon-1024.png]
---

# BP-041: App icon for the browser tab and home screen

## Why
The tab shows the browser's blank page icon, and a phone that saves the site gets a screenshot as its icon.
The owner wants one icon for the tab now and for an App Store listing later.

## Scope
- Direction C from Paper: a dark Big Shoulders "B" on lime (`#C6F432` / `#121417`), approved 2026-12-15.
- Tab icon (16 and 32 px, also at `/favicon.ico`), iPhone home-screen icon (180 px), Android icons (192, 512 px)
  and a web app manifest.
- A 1024px full-bleed master in `designs/` for a future App Store listing.

## Acceptance criteria
- [x] The page links a 16 and 32 px tab icon, an `apple-touch-icon` and a manifest.
- [x] Every icon route answers a real PNG of the right size (not base64 text).
- [x] The manifest names the app and its icons exist.
- [x] Pages and API answers are unchanged (still text).

## Validation
- Chrome loads the page with no console errors, decodes every linked icon and reports no manifest errors.

## Out of scope
- Changing the logo mark in the app header (stays as it is).
- App Store submission, splash screens, offline support.

## Notes
- The Lambda sent text only. Phones and browsers fetch icons as real PNG files from fixed paths, so
  `Res` got an optional `base64` flag that the handler passes on as `isBase64Encoded` (core change).

## Build log
- Exported from Paper: `src/app/web/icons/*.png` (28 KB in all) and `designs/brand-app-icon-1024.png`.
- `bundleIcons()` inlines them into the Lambda as the `icons-bundle` import (same pattern as the thumbnails).
- Routes in `src/app/routes.ts`; links in `index.html`; `dev.ts` sends binary bodies too.
- Tests: `tests/app.icons.test.ts` (each size, the base64 flag, text responses unchanged, manifest, page links).
- Chrome (local, 390px): manifest errors none; 16, 32 and 180 px icons decode; no console errors.
