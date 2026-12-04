---
status: done
priority: 1
depends_on: []
design: []
---

# BP-006: Lint with Biome, CI and an agent code review on every PR

## Why
PRs are written by agents and merged by one person. A linter, a CI run and a second agent that reviews each PR
against TypeScript and AWS conventions catch problems before the owner reads the diff.

## Scope
- Biome as a dev dependency, `biome.json` with the recommended rules, `pnpm lint`.
- `.github/workflows/ci.yml`: install, lint, typecheck, test on every PR and on `main`.
- `.github/workflows/review.yml` + `.github/review.md`: a Claude agent reviews each opened PR and comments.
- Fix what the linter reports as errors today.

## Acceptance criteria
- [x] `pnpm lint` passes on `main`'s code (no errors).
- [x] CI runs lint, typecheck and tests on PRs.
- [x] Opening a (non-draft) PR from this repo starts the review agent; it only comments.
- [x] CLAUDE.md, README.md and backlog/README.md list `pnpm lint` among the required checks.

## Validation
- Standard. The workflows run on this ticket's own PR.

## Out of scope
- Formatting the whole codebase with Biome (see Notes).
- Fixing the lint warnings (24 `any`, mostly in tests).

## Notes
- The formatter is configured (2 spaces, double quotes, 120 columns) but off: turning it on rewrites
  29 files (+5800/−1148), mostly `theme.css`, `base.css`, `figures.ts` and `library.ts`, and would conflict with
  the open PRs. Owner decision in the PR.
- Rules turned off: `noNonNullAssertion` (64 hits, idiomatic after checks), `useTemplate`,
  CSS `noDescendingSpecificity` and `noImportantStyles` (intended cascade), `noFocusedTests` outside `tests/`
  (it flagged a function named `fit`).

## Build log
- Added `@biomejs/biome` 2.6.9 (exact), `biome.json`, `pnpm lint` (`biome ci .`).
- Fixed the 3 lint errors in `src/app/web/figure/` (assignment in a ternary, a `forEach` returning a value) and
  2 unused imports in `routes.ts`.
- Added the CI and review workflows and the review checklist; documented them in README.md.
