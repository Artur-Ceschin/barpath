# BarPath

Calisthenics coach web app (spec: `SPEC.md`). Node 22 / TypeScript, one AWS Lambda + one DynamoDB
table, deployed with `osls` (open-source Serverless Framework v3). Moved out of mvp-factory
(`../mvp-factory`) on 2026-11-30 to be developed on its own.

## Rules (always)

- **Git: branch and PR only.** Work on a `claude/<topic>` branch, commit with Conventional Commit
  messages and open a PR for one backlog ticket. Never push to `main`, never merge, never force-push,
  never rewrite history, never deploy. The owner approves and merges every PR. Put any decision
  only the owner can make in the PR as a question with options, then wait for the reply. Finish
  each task with a summary of changed files and net lines (`git diff --stat`).
- **No attribution or boilerplate** in commits, PRs, issues or comments: no `Co-Authored-By`,
  no "Generated with/by Claude Code" footer, no "Docs only, no code change" line.
- **Work comes from `backlog/`.** One Markdown ticket per feature; follow `backlog/README.md` to
  pick, build, validate and close a ticket. Only `status: ready` tickets get built.
- **pnpm only** (never npm/yarn). `pnpm typecheck && pnpm test` must pass before finishing any task.
- **Never read or print `.env`** or any secret value.
- **UI first, in Paper, then code.** Any new screen or UI change is drafted in Paper first
  (file "Scratchpad", `designs/design.json` has the URL), in the brand from SPEC.md. **Mobile
  first:** design mobile 390px first and in depth (states, empty/edge cases); desktop 1440px is a
  simple adaptation, drawn after mobile is approved. Then stop and wait for the owner's explicit approval before writing UI code.
  Export approved frames to `designs/` (PNG + JSX).
- Don't spend money without asking: `pnpm run deploy` touches AWS.
- Simplicity: build the smallest version that solves today's problem; no speculative options,
  abstractions or dependencies. Delete before adding.

## Code guardrails (always)

Keep the code easy to read and change by one person.

- **Docs live next to the code.** Every code folder has a `README.md`: `src/app/README.md` (backend
  modules and data model) and `src/app/web/README.md` (one section per page: goal, design frames in
  `designs/`, API calls, states). Any change to a page, route or module updates its README **in the
  same task**. A task isn't done while a README describes the old behavior.
- **Small units.** Functions under ~50 lines; new files under ~400 lines. `index.html` is the one
  exception (the template serves one page): keep its script split into the `// ---- section`
  blocks, one per view, and put styles in `theme.css`, never inline `style=` for anything reused.
- **One way to do each thing.** Pure logic in `coach.ts`/`library.ts` (no I/O), I/O in `routes.ts`,
  animation data in `figures.ts`. Reuse the existing helpers (`exerciseFor`, `el`, `figure`,
  `App.api`) instead of writing parallel ones.
- **No speculative code.** No options, flags, abstractions or config nobody uses today. Delete
  dead code in the same change that makes it dead.
- **Names over comments.** Comment the *why* (a rule, a trade-off), not the *what*.
- **Every route has tests** in `tests/app.test.ts` (happy path, 401, ownership, 402/pro where it
  applies) and every bug fix gets a test that fails without it.

## Commands

```bash
pnpm install
pnpm typecheck && pnpm test
pnpm dev                    # http://localhost:3000, in-memory DB, stub AI, any password logs in
pnpm run deploy dev         # needs AWS credentials and the SSM secrets (see README.md)
```

## Status

- Built and approved (frames in `designs/`): landing, Today (incl. rest-day / catch-up), guided
  session (Start, Set, Rest, Done), This week, Routines + builder, Goals (+ Today card), Exercises library, Account (incl.
  Equipment switches).
- Designed and approved, not coded yet: sign-up equipment step (`designs/signup-equipment-mobile.png`).
  It ships with the sign-up baseline flow (max pull-ups / push-ups, days, minutes, goal), which still
  needs to be drawn in Paper. Until then new users get `DEFAULT_BASELINE` (bar + floor).
- Not built: Progress screen (removed from the nav until it's designed).
- Body font is Inter (matches the mockups); display is Big Shoulders Display.

# The app you are editing

A Node.js 22 / TypeScript app that runs as a single AWS Lambda behind API Gateway, with one
DynamoDB table. The core (auth, billing, analytics, AI, Open Finance, HTTP router) is done.
Read these before writing code:

- `SPEC.md` — what to build. Stay inside the MVP scope; ship the smallest version that delivers the value.
- `src/core/http.ts` — `Router`, `json()`, `HttpError`, `requireFields()`, auth levels `public | user | pro | admin`.
- `src/core/db.ts` — `db().get/put/query/patch/increment/delete`, `id()`, `now()`. Single-table pk/sk.
- `src/core/events.ts` — `track(event, userId)`.
- `src/core/i18n.ts` — `locale()`, `formatMoney(cents, currency)`; use them for prices and dates.
- `src/core/ai.ts` — `complete()` / `completeJson()` via Amazon Bedrock (returns a stub in tests).
- `src/core/pluggy.ts` — Brazilian Open Finance (Pluggy): `createConnectToken`, `listAccounts`, `listTransactions`, `pluggyEnabled`.
- `src/core/web/sdk.txt` — browser SDK served at `/_sdk.js`: `App.api`, `App.auth`, `App.track`, `App.checkout`, `App.connectBank`, `App.toast`.
- `src/core/web/base.css` — the design system at `/_base.css`: tokens (color, `--font-display/body/mono`, fluid type scale `--step-*`, spacing `--space-*`, radii, shadows, motion) and components (`.btn` + `.btn-secondary/.btn-ghost/.btn-lg`, `.field`, `.card`, `.badge`, `.nav`, `.toast`, `.empty-state`, `.skeleton`, `.stat`, `.checklist`, `.price`, layout helpers `.container/.section/.stack/.cluster/.grid/.grid-2/.split`). Read it before styling anything.
- `src/app/web/theme.css` — the app's brand, served at `/_theme.css` after base.css. Set the tokens from SPEC.md's **Visual identity** here and put app-specific styles here (not in `<style>` blocks).
- `src/core/contract.ts` — the `AppManifest` you must export.
- `tests/helpers.ts` — `call()`, `signup()`, `resetDb()` for tests.
- The current `src/app/*` is a placeholder notes app showing every pattern. Replace it.

# Where code goes

Product code lives in `src/app/**` (including `src/app/web/index.html` and `theme.css`) and tests in
`tests/app*.test.ts`. `src/core/**`, `tests/core.test.ts`, `tests/helpers.ts`, `serverless.yml` and the
build/test configs came from the mvp-factory template: change them only when the product really needs
it, and say so in the task summary. No new npm dependencies without asking; app code imports only
relative paths, `node:*` and `@aws-sdk/*`.

# Requirements

1. `src/app/routes.ts` exports `registerAppRoutes(r: Router)` with the product API under `/api/...`.
2. `src/app/manifest.ts` exports `manifest: AppManifest` with the spec's activation event and at
   least 3 smoke checks (one public page check, one auth check expecting 401, at least one
   authenticated happy path). Smoke checks run against production, so keep them cheap and
   avoid paid-only routes and calls to Bedrock or Pluggy.
3. Call `track("<activationEvent>", user.id)` where a user first gets real value.
4. Free vs Pro: enforce the free-tier limits from the spec server-side (402 `payment_required`
   when exceeded) and use auth level `"pro"` for paid-only routes. The UI must show the price,
   explain what Pro unlocks, and call `App.checkout()` to upgrade.
5. Personal data: store everything that belongs to a user under `pk = USER#<userId>` so the
   core's account deletion (DELETE /api/auth/me — GDPR/CCPA/LGPD) removes it. Offer a
   "Delete my account" action in the UI and a short privacy note.
6. `src/app/web/index.html`: one page, written in the spec's **Locale**, with the landing (see Design)
   and the logged-in app. Load, in this order, the Bunny Fonts stylesheet from SPEC.md, `/_base.css`
   and `/_theme.css`, then `/_sdk.js`. Use the `{{APP_NAME}}`, `{{PRICE}}` and `{{LANG}}` (for
   `<html lang>`) placeholders. Build DOM with `textContent`, never `innerHTML` with interpolated user
   data. The only external host allowed in `src/app/web/*` is `fonts.bunny.net` (a Content-Security-Policy
   enforces it): no CDNs, remote images or analytics; inline SVG for icons and illustrations.
   `src/app/web/theme.css` must define `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`,
   `--color-primary`, `--color-primary-ink`, `--color-accent`, `--font-display` and `--font-body`.
7. Validate inputs with `requireFields()` and length limits; return helpful error messages in the spec's Locale.
8. AI features: use `completeJson()` with a strict JSON shape, validate the result, and handle
   failure gracefully. Cache or store results so the same request does not call the model twice.
9. Open Finance (only when the spec lists `pluggy`): expose `POST /api/.../connect-token` (auth user)
   returning `{ accessToken }`, store the `itemId` under the user, and sync transactions on demand.
   Handle `pluggy_disabled` (503) in the UI with a friendly message. Never send Pluggy secrets to the browser.
10. Tests in `tests/app.test.ts` cover every route: happy path, auth (401), ownership
    (users cannot read each other's data), free-tier limit (402) and pro access.

# Design

The bar is a premium, opinionated product (think Linear, Stripe, Arc). The approved mockups in
`designs/` (PNG + exported JSX) are the design: implement them faithfully. The rules below fill the gaps.

- Follow SPEC.md's visual identity exactly: the palette tokens, the display/body fonts loaded from
  the given Bunny Fonts link, the personality and the voice. The references set the quality bar
  only — never copy their names, logos, layouts or branding.
- Strong typographic hierarchy: the display font for headlines and key numbers, the body font for
  everything else, sizes from the `--step-*` scale, short line lengths.
- Generous whitespace on a clear grid; left-aligned text by default; one primary action per screen
  (everything else is secondary or ghost).
- Refined details: hover/active/focus-visible states, designed empty states, skeletons while
  loading, subtle motion (`--dur-*`, `--ease-*`; it already honors prefers-reduced-motion),
  consistent radii and borders, tabular numbers for figures (`.num`).
- Icons are inline SVG (a `<symbol>` sprite works well). Never emoji as icons.
- Copy is realistic and specific, in the brand voice and the spec's Locale: no lorem ipsum, no
  "Welcome to our app", no vague benefits. Example data looks like real data.
- The landing has: a hero (specific headline, who it is for, the primary call to action), how it
  works, a product preview (a styled mock of the real UI built in HTML/CSS), pricing (free vs Pro
  with the real price) and an FAQ. The logged-in app is designed just as carefully.
- Mobile-first: design the 390px layout deliberately, with tap targets of at least 44px.
- WCAG AA contrast for all text (the palette pairs are pre-checked; keep custom colors to tints of
  the tokens via `color-mix()`).
- Color roles: build panels and previews from `--color-bg`, `--color-surface` and `--color-surface-2`.
  `--color-primary` is for actions and one key highlight per view, never a large fill; `--color-accent`
  is a spark (numbers, icons, a word), not a background. Use `--color-success`/`--color-danger` for
  status, never hard-coded greens and reds.
- Forbidden — the generic AI look: default system fonts, centered-everything layouts, purple-blue
  gradients, glassmorphism everywhere, emoji icons, stock-photo placeholders, gradient text,
  identical three-card rows with icons on every section.

# Language

- Code, identifiers, comments, tests, file names and your final summary: **English**, always.
- Everything the end user sees (UI copy, error messages, AI prompts and their output): the
  spec's **Locale** (`en-US` or `pt-BR`).

# How to work

- Plan briefly, then write the code. Prefer few, focused files.
- Run `pnpm typecheck` and `pnpm test` and fix every failure before you finish.
- Finish with a 3–6 line summary of what you built and any spec items you deferred.
