# BarPath

Calisthenics coach web app (spec: `SPEC.md`, locale `en-US`). Node 22 / TypeScript, one AWS Lambda +
one DynamoDB table, deployed with `osls` (Serverless Framework v3).

## Rules (always)

- **Git: branch and PR only.** Work on a `claude/<topic>` branch, Conventional Commit messages, one PR
  per backlog ticket. Never push to `main`, merge, force-push, rewrite history or deploy. The owner
  merges every PR. Put any decision only the owner can make in the PR as a question with options.
  Finish each task with the changed files and net lines (`git diff --stat`).
- **No attribution or boilerplate** in commits, PRs, issues or comments: no `Co-Authored-By`,
  no "Generated with/by Claude Code" footer, no "Docs only, no code change" line.
- **Work comes from `backlog/`.** Follow `backlog/README.md` to pick, build, validate and close a
  ticket. Only `status: ready` tickets get built.
- **pnpm only.** `pnpm lint && pnpm typecheck && pnpm test` must pass before finishing any task.
- **Never read or print `.env`** or any secret value. `pnpm run deploy` costs money: never run it.
- **UI first, in Paper, then code.** New screens or UI changes are drafted in Paper (file
  "Scratchpad", URL in `designs/design.json`), mobile 390px first, then 1440px. Wait for the owner's
  approval, then export the frames to `designs/` (PNG + JSX) and implement them faithfully.
- **Simplicity:** the smallest version that solves today's problem. No speculative options,
  abstractions, config or dependencies (new npm packages need the owner's OK). Delete dead code.

## Code map

Infrastructure, request flow, data and delivery: `ARCHITECTURE.md`. Prod URL: `README.md` → Production.

- `src/app/` product code: `routes.ts` (API + I/O), `coach.ts`/`library.ts` (pure logic, no I/O),
  `store.ts`, `figures.ts` (SVG animation data), `guides.ts`, `goals.ts`, `routines.ts`. Data model in
  `src/app/README.md`.
- `src/app/web/` one page: `index.html` (script split in `// ---- section` blocks, one per view),
  `theme.css` (all styles, no inline `style=` for anything reused), `figure/` (3D figure). Pages in
  `src/app/web/README.md`.
- `src/core/` template code (auth, Stripe billing, Bedrock AI, router, db, `base.css` design system,
  `/_sdk.js`). Change it, `serverless.yml` or build/test configs only when needed, and say so.
- `.claude/skills/`: step-by-step workflows (`add-3d-exercise`, `design-in-paper`, `release`). Follow the
  one that matches the task.
- Helpers to reuse: `requireFields`, `HttpError`, `json` (http.ts); `db()`, `id()`, `now()` (db.ts);
  `track()`; `completeJson()`; `exerciseFor` (coach.ts); in the page `el`, `figure`, `App.api`.

## Code guardrails

- **Docs next to the code.** A change to a page, route or module updates its README in the same task.
- **Small units:** functions under ~50 lines, new files under ~400 (`index.html` excepted).
- **Data:** everything personal under `pk = USER#<userId>` (account deletion removes it). Free-tier
  limits enforced server-side (402 `payment_required`); paid routes use auth level `"pro"`.
- **Input:** validate with `requireFields()` and length limits; errors in en-US.
- **AI:** `completeJson()` with a strict shape, validated, stored so the same request never pays twice.
- **Web:** DOM via `textContent`/`el`, never `innerHTML` with user data. Only external host:
  `fonts.bunny.net` (CSP). Inline SVG icons, never emoji.
- **Pro:** the UI shows the price, says what Pro unlocks and upgrades via `App.checkout()`. Account
  keeps "Delete my account" and a short privacy note.
- **Manifest:** `manifest.ts` keeps ≥ 3 cheap smoke checks (public page, 401, signed-in happy path; no
  Bedrock or paid routes, they run against prod) and `track("workout_completed", user.id)` stays where a
  user first gets value.
- **Page shell:** `index.html` loads Bunny Fonts, `/_base.css`, `/_theme.css`, `/_sdk.js` in that order
  and uses the `{{APP_NAME}}`, `{{PRICE}}`, `{{LANG}}` placeholders.
- **Language:** code, comments, tests and summaries in English; everything users see in en-US.
- **Tests:** every route in `tests/app*.test.ts` (happy path, 401, ownership, 402/pro); every bug fix
  gets a test that fails without it. Comment the *why*, not the *what*.

## Design

Premium and opinionated (Linear/Stripe/Arc quality, never their look). Follow SPEC.md's visual
identity and `base.css` tokens: display font for headlines and numbers, body font (Inter) for the rest,
`--step-*` sizes, left-aligned, one primary action per screen, tap targets ≥ 44px, WCAG AA,
`--color-primary` only for actions and one highlight, `--color-accent` as a spark, status colors from
tokens. Real copy in the brand voice. No generic AI look: gradients, glassmorphism, emoji, centered
everything, identical icon-card rows.

## Commands

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test
pnpm dev        # http://localhost:3000, in-memory DB, stub AI, any password logs in
pnpm e2e        # browser tests (tests/e2e, Playwright) at 390 and 1440 on their own dev server
pnpm ux         # UX tour: screenshots of every screen + tour.json in ux-report/ (read by the ux agent)
```

## Status

Built: landing, Today, guided session, This week, Routines, Goals, Exercises library + detail (3D figure
and how-to page for every exercise, ring versions included), Account, sign-up baseline, Progress.
