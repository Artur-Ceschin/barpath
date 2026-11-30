# BarPath

Calisthenics coach web app (spec: `SPEC.md`). Node 22 / TypeScript, one AWS Lambda + one DynamoDB
table, deployed with `osls` (open-source Serverless Framework v3). Moved out of mvp-factory
(`../mvp-factory`) on 2026-11-30 to be developed on its own.

## Rules (always)

- **Never run `git add`, `git commit`, `git push`, `git reset`, `git checkout` or anything that
  changes git state.** The owner makes every commit. Finish each task with a summary of changed
  files, net lines (`git diff --stat`) and a suggested Conventional Commit message.
- **pnpm only** (never npm/yarn). `pnpm typecheck && pnpm test` must pass before finishing any task.
- **Never read or print `.env`** or any secret value.
- **UI first, in Paper, then code.** Any new screen or UI change is drafted in Paper first
  (file "Scratchpad", `designs/design.json` has the URL), desktop 1440px and mobile 390px, in the
  brand from SPEC.md. Then stop and wait for the owner's explicit approval before writing UI code.
  Export approved frames to `designs/` (PNG + JSX).
- Don't spend money without asking: `pnpm run deploy` touches AWS.
- Simplicity: build the smallest version that solves today's problem; no speculative options,
  abstractions or dependencies. Delete before adding.

## Commands

```bash
pnpm install
pnpm typecheck && pnpm test
pnpm dev                    # http://localhost:3000, in-memory DB, stub AI
pnpm run deploy dev         # needs AWS credentials and the SSM secrets (see README.md)
```

## Status

- Mockups in `designs/`: landing + app "Today" (desktop + mobile), approved. The guided training
  session (Start, Set, Rest, Done) and the sign-up baseline (max pull-ups / push-ups) are in the
  spec but only partly drawn in Paper (Session Start mobile done, Session Set mobile partial).
  Finish them in Paper and get approval before coding those screens.
- `src/app/*` is still the template's placeholder notes app: replace it with BarPath.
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
