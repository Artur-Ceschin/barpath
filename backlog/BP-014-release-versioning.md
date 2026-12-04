---
status: done
priority: 1
depends_on: []
design: []             # one line of text in Account, no new layout
---

# BP-014: Numbered releases with tags and a changelog

## Why
Nothing says which code prod runs: no tags, no changelog, and `package.json` has said `0.1.0` since the
start. The owner needs to know what a deploy ships, check it went out, and roll back to a known release.

## Scope
- Semantic version in `package.json` (`0.MINOR.PATCH` until launch); this release is `0.2.0`.
- `CHANGELOG.md` with one entry per release.
- Release steps (release PR, tag `v<version>`, deploy, check, roll back) in `README.md`.
- The version at the bottom of Account (`{{VERSION}}` placeholder) and in `GET /api/health`.

## Acceptance criteria
- [x] `GET /api/health` returns the `package.json` version.
- [x] Account shows "Version <version>" at the bottom.
- [x] `CHANGELOG.md` has a 0.2.0 entry and `README.md` documents the release steps.

## Validation
- Standard.

## Out of scope
- Release tooling (changesets, release-please), deploys from CI, git SHA in the health check.

## Notes
- The owner tags and deploys; agents only open the release PR.

## Build log
- `package.json` 0.1.0 → 0.2.0. `src/core/handler.ts` imports the version from `package.json` for
  `/api/health` and the new `{{VERSION}}` page placeholder; the unused `APP_VERSION` env var is gone
  from `serverless.yml` (BP-011's note updated to match).
- `index.html` Account: `<p class="meta" id="a-version">Version {{VERSION}}</p>` under the advice line.
- `CHANGELOG.md` (0.2.0 dated 2026-12-04, the planned deploy day, + 0.1.0), `README.md` → Releases, `src/app/web/README.md` → Account.
- Evidence: `tests/app.test.ts` "release version" (health version, page shows it, no raw placeholder);
  `node build.mjs` bundles `version:"0.2.0"` into `dist/handler.mjs`.
- Follow-ups: none.
