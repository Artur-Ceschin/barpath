# Architecture

How BarPath runs, end to end. Product behavior: `SPEC.md`. Routes and data: `src/app/README.md`.
Pages: `src/app/web/README.md`. Update this file when infrastructure, a core module or the delivery
flow changes.

## Environments

| Stage | URL | Stack (CloudFormation) | Data |
| --- | --- | --- | --- |
| prod | https://pd4x8dklef.execute-api.us-east-1.amazonaws.com | `mvp-calisthenics-coach-prod`, us-east-1 | DynamoDB, real Stripe |
| dev (optional) | printed by `pnpm run deploy dev` | `mvp-calisthenics-coach-dev` | DynamoDB, Stripe test mode |
| local | http://localhost:3000 (`pnpm dev`) | none | in-memory DB, stub AI, any password logs in |

Prod was first deployed on 2026-12-01. There is no custom domain yet (BP-008), so the API Gateway URL is
the public one.

## Overview

```mermaid
flowchart LR
  B[Browser<br/>single-page app] -->|HTTPS| G[API Gateway<br/>HTTP API, $default]
  B -.->|fonts| F[fonts.bunny.net]
  G --> L[Lambda `api`<br/>Node 22, arm64]
  L --> D[(DynamoDB<br/>one table)]
  L --> S[SSM Parameter Store<br/>secrets]
  L --> A[Amazon Bedrock<br/>Claude Haiku 4.5]
  L --> P[Stripe API]
  P -->|webhook| G
  L --> C[CloudWatch Logs<br/>14 days]
```

Everything is one Lambda behind one catch-all HTTP API route. It serves the page, its CSS/JS and the
JSON API. There are no servers, containers, queues or CDN.

## AWS resources (`serverless.yml`)

| Resource | Settings | Notes |
| --- | --- | --- |
| HTTP API | route `*` → Lambda, stage `$default` | Created by `httpApi: "*"`. Throttled to 50 req/s, burst 100 (429 above that). |
| Lambda `api` | Node 22, arm64, 512 MB, 29 s timeout, `dist/handler.handler` | One bundle (`dist/handler.mjs`), AWS SDK v3 from the runtime. |
| DynamoDB `Table` | on-demand, `pk`/`sk` strings, TTL attribute `ttl`, point-in-time recovery | `DeletionPolicy: Retain`: deleting the stack keeps the data. |
| IAM role | DynamoDB item ops on the table, `ssm:GetParametersByPath` on `/mvp/calisthenics-coach/<stage>`, KMS decrypt via SSM, `bedrock:InvokeModel*` | Least privilege per service. |
| CloudWatch Logs | 14-day retention | Errors are one JSON line: `{ level, path, err }`. |
| SNS topic + 3 alarms | `<service>-<stage>-alerts`; Lambda errors ≥ 1/5 min, API 5xx ≥ 5/5 min, Lambda p95 > 5 s | Emails the owner once subscribed (`README.md` → Alerts). |

App identity (slug, name, price, locale, Bedrock model and region) comes from `factory.app.json` and
reaches the Lambda as environment variables.

### Secrets

Read at cold start from SSM `/mvp/calisthenics-coach/<stage>/<NAME>` (SecureString), from `process.env`
outside AWS (`src/core/secrets.ts`).

| Name | Used for |
| --- | --- |
| `JWT_SECRET` | Signing session tokens. |
| `ADMIN_TOKEN` | `GET /api/_metrics` (`x-admin-token` header). |
| `STRIPE_SECRET_KEY` | Checkout sessions. Without it billing answers 503 and everyone stays Free. |
| `STRIPE_WEBHOOK_SECRET` | Verifying `POST /api/billing/webhook`. |

### Logins: Amazon Cognito (BP-035)

The user pool (`UserPool` in `serverless.yml`, Lite tier) holds email + password and emails the 6-digit
codes. The page never talks to Cognito: our routes call it from the Lambda (`src/core/idp.ts`), so the
screens, the session cookie and the CSP stay ours. Its ids reach the Lambda as `COGNITO_USER_POOL_ID` and
`COGNITO_CLIENT_ID`; without them (tests, `pnpm dev`) an in-memory stand-in is used.

- Sign-up: `POST /api/auth/signup` → 202 `{ confirm }` and Cognito emails a code → `POST /api/auth/confirm`
  `{ email, code, password }` creates our `PROFILE` and sets the cookie. `POST /api/auth/resend` sends a new
  code (same answer for unknown emails).
- Login: Cognito checks the password, then we set our cookie. An unconfirmed account gets a fresh code
  (202 `{ confirm }`) instead of a session. Our per-email lockout (`THROTTLE#`) stays in front.
- Forgot password (BP-009): `POST /api/auth/forgot` `{ email }` makes Cognito email a reset code (3 per email an
  hour; same answer for unknown emails) → `POST /api/auth/reset` `{ email, code, password }` sets the password, logs
  out every other device (`revokeSessions`), clears the login lockout and sets the cookie.
- Our user id is Cognito's `sub`: `USER#<sub>` in the table is the same user as in the Cognito console
  (smoke users get `smoke-<sub>`). `EMAIL#<email>` still maps an email to that id.
- Account deletion removes the Cognito user (after Stripe, before the data).
- Sign-ups left unconfirmed for over 24 hours are deleted by the daily `expireUnconfirmed` Lambda (BP-037), so
  nobody can hold someone else's email by never entering the code.
- Smoke-check users (`*@smoke.invalid`) can't read email, so the server confirms them (`AdminConfirmSignUp`).
- Email comes from Cognito's default sender (about 50 a day, generic address) until the domain (BP-008)
  moves it to SES. Look up users in the console: Cognito → User pools → `mvp-calisthenics-coach-<stage>`.

## Request lifecycle (`src/core/handler.ts`)

1. API Gateway passes the event; `toReq()` turns it into `{ method, path, query, headers, body }`
   (API Gateway sends cookies in `event.cookies`, not in the headers; `toReq()` puts them back, and `dev.ts` mimics it).
   CSRF guard first: a non-GET request whose `Origin` isn't this host, or whose `Sec-Fetch-Site` is
   `cross-site`/`same-site`, gets 403. Callers without those headers (Stripe, smoke checks) pass.
2. Static assets: `/_sdk.js`, `/_base.css`, `/_theme.css`. (`/_figure.js`, the 3D figure, `/_thumbs.js`, its list thumbnails, and `/_share.js`, the workout share card, are app routes, and so are
   the app icons and `/manifest.webmanifest`. Icons are the only binary responses: the route returns base64 with
   `base64: true`, the handler sets `isBase64Encoded`, and API Gateway sends the bytes.)
3. The router matches the method and path. No match: `/api/*` → 404, any other `GET` → the page
   (SPA fallback, with `{{APP_NAME}}`, `{{PRICE}}`, `{{LANG}}`, `{{VERSION}}` filled in).
4. The session becomes `req.user`. Browsers send it as the `__Host-bp_session` cookie (httpOnly, Secure,
   SameSite=Strict, set by signup confirmation/login, cleared by `POST /api/auth/logout` and account deletion); API clients
   (smoke checks, tests) send `Authorization: Bearer <jwt>`, which wins if both are present. The token (30 days, no refresh token) carries
   the user's `tokenVersion`; `revokeSessions(userId)` bumps it, so every earlier token stops working.
5. Auth level of the route: `public`; `user` (401 without a user); `pro` (401, then 402
   `payment_required` on Free); `admin` (403 without the admin token).
6. The handler runs. An `HttpError` becomes `{ error, message }` with its status; anything else is
   logged and becomes a 500 with a generic en-US message.

Every response carries a Content-Security-Policy and hardening headers (`cspFor()` and `securityHeaders()`
in `handler.ts`, tested in `tests/security.test.ts`):

- Scripts: `self` plus the page's one inline `<script>`, allowed by its SHA-256 hash (computed once per
  container from the rendered page), never `'unsafe-inline'`. Editing that script needs no CSP change.
- Fonts and styles: only Bunny Fonts as an external host. Images: `self`, `data:`, `blob:`.
- `frame-ancestors 'none'` + `X-Frame-Options: DENY`, `object-src 'none'`, `base-uri 'none'`,
  `form-action 'self'`, HSTS (2 years), `nosniff`, strict referrer policy, `Cross-Origin-Opener-Policy`,
  and a `Permissions-Policy` that turns off camera, microphone, location, payment and USB.

The admin token is compared in constant time, and a malformed `%`-escape in a path parameter is a 400.

## Code

```
src/core/      template code shared with other apps (change only when needed, and say so)
  handler.ts   Lambda entry, router wiring, page placeholders, CSP
  http.ts      Req/Res types, Router with :params and auth levels, HttpError, json(), requireFields()
  auth.ts      sign-up / confirm / login / me / delete account; HS256 session JWTs in the cookie
  idp.ts       Cognito calls (sign-up, codes, password check, admin confirm/delete) + in-memory stand-in
  billing.ts   Stripe Checkout + webhook over the REST API (no SDK); plan stored on the user
  ai.ts        completeJson() over Bedrock Converse with the Lambda role; stub driver for tests/dev
  db.ts        single-table access: DynamoDB, or memory (DB_DRIVER=memory); id(), now()
  events.ts    track(): daily counters and first-time markers in the same table; /api/_metrics
  secrets.ts   SSM loader;  i18n.ts  en-US messages and money;  contract.ts  app manifest types
  pluggy.ts    Open Finance client from the template, unused by BarPath
  web/         base.css (design tokens), sdk.txt (served as /_sdk.js: App.api, auth, checkout)
src/app/       BarPath itself
  routes.ts    API routes and I/O; coach.ts / library.ts pure logic; goals.ts, routines.ts, store.ts
  figures.ts   stick-figure animation data; guides.ts how-to text; manifest.ts smoke checks
  web/         index.html (the whole UI, one section per view), theme.css, figure/ (three.js 3D figure)
tests/         vitest, in-process against the router with the memory DB and stub AI
```

### Build

`node build.mjs` (esbuild) bundles `src/core/handler.ts` into `dist/handler.mjs`: ESM, Node 22,
minified, with `.html`/`.css`/`.txt` files and the 3D figure's browser bundle inlined as strings. The
deployed package is only `dist/**`.

### Front end

One HTML page, no framework or client build step. `index.html` loads Bunny Fonts, `/_base.css`,
`/_theme.css` and `/_sdk.js`, then switches views by hash. The session lives in an httpOnly cookie that
page scripts can't read; `localStorage` only keeps a `mvp_signed_in` hint. The exercise figure is three.js with a glTF body model,
served as `/_figure.js` only on the pages that show it. Lists use ready-made stills of it (`/_thumbs.js`).

## Data

One DynamoDB table, keys by prefix:

| pk | sk | What |
| --- | --- | --- |
| `USER#<id>` | `PROFILE` (email, plan; the password lives in Cognito), `BASELINE`, `WEEK#…`, `WORKOUT#…`, `GOALS`, `ROUTINE#…`, `SESSION#…`, `FIRST#<event>` | Everything personal. Deleting the account deletes every item under it. |
| `EMAIL#<email>` | `EMAIL` | Email → user id, written with `ifNotExists` so emails stay unique. |
| `THROTTLE#<email>` | `<hour>` | Failed logins in that hour (max 10). Expires after 2 h through `ttl`. |
| `IP#<sha256 of IP>` | `RATE#<name>#<hour>` | Per-IP hits: sign-ups (max 10/h), `POST /api/events` (max 600/h). Only a hash of the IP; expires after 2 hours. |
| `USER#<id>` | `RATE#plan#<day>` | Pro plan rebuilds that day (max 10). Expires after 2 days; removed with the account. |
| `STRIPE_CUS#<customer>` | `C` | Stripe customer → user id. Removed with the account. |
| `STRIPE_EVT#<event>` | `E` | Webhook events already handled, written after handling so failures are retried. 30-day `ttl`. |
| `METRIC#<day>` | `<event>` | Daily event counters. |
| `DAU#<day>` | `<userId>` | Daily active users. |

App items are described in `src/app/README.md`. Unfinished sessions expire through the `ttl` attribute.
Smoke-test users (`*@smoke.invalid`) get `smoke-` ids, are kept out of metrics and never call Bedrock.

## Integrations

- **Stripe:** `POST /api/billing/checkout` creates a Checkout session at the price from
  `factory.app.json` ($12.99/month). The webhook (`checkout.session.completed`,
  `customer.subscription.deleted`) sets the user's plan to `pro` or back to `free`. Deleting the account first
  deletes the Stripe customer, which cancels the subscription; if Stripe fails, nothing is deleted.
- **Bedrock:** Claude Haiku 4.5 in us-east-1 rebalances Pro users' sets within the rule-based plan.
  Results are validated and stored with the week, so a plan is never paid for twice.
- **Bunny Fonts:** the only external host the browser talks to.

## Delivery

```mermaid
flowchart LR
  T[backlog ticket<br/>status: ready] --> BR[claude/BP-n branch]
  BR --> PR[pull request]
  PR --> CI[CI: lint, typecheck, test]
  PR --> RV[review agent<br/>+ follow-up fixes]
  CI & RV --> M[owner merges to main]
  M --> TAG[tag v&lt;version&gt;]
  TAG --> DEP[owner deploys:<br/>pnpm run deploy prod<br/>+ smoke checks]
```

- Work comes from `backlog/` (rules in `backlog/README.md`); agents never push to `main` or deploy.
- The agents (builder, reviewer, fixer) and how the loop runs: `README.md` → Agents; CI: Checks on every PR.
- Releases, tags, rollback: `README.md` → Releases. `GET /api/health` and the bottom of Account show
  the live version.
- The owner deploys with the restricted AWS profile `barpath-deploy` (scoped to
  `mvp-calisthenics-coach-*`; it can write SSM secrets but not read them).

## Not in place yet

- Custom domain and email from our own address (BP-008), login codes and designed emails (BP-017, needs SES).
