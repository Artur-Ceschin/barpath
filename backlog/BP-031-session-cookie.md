---
status: done
priority: 1
depends_on: [BP-030]
design: []
---

# BP-031: Session in an httpOnly cookie

## Why
The 30-day session token lived in `localStorage`, so any script running on the page could read it and use it
elsewhere. Owner asked to move it to a cookie on 2026-12-09.

## Scope
- Signup and login set `__Host-bp_session` (httpOnly, Secure, SameSite=Strict, Path=/, 30 days).
  `POST /api/auth/logout` and account deletion clear it.
- `authenticate()` reads the Bearer header first (smoke checks, tests), then the cookie. Tokens keep `v` (BP-025).
- CSRF guard in `handle()`: non-GET requests with a foreign `Origin`, or `Sec-Fetch-Site: cross-site|same-site`, get 403.
- `/_sdk.js`: no token in `localStorage`, only a `mvp_signed_in` hint. A pre-cookie `mvp_token` is moved into the
  cookie once by `POST /api/auth/session` (Bearer in, cookie out, no token in the body), then deleted.
- `index.html`: logout and account deletion wait for `App.auth.logout()`.

## Acceptance criteria
- [x] Login sets an httpOnly, Secure, SameSite=Strict cookie, and the cookie alone signs the user in.
- [x] Page scripts can't read the session: `document.cookie` and `localStorage` don't contain it (browser check).
- [x] Logout and account deletion clear the cookie.
- [x] A user signed in before the deploy stays signed in: the old token moves into the cookie and is deleted.
- [x] `revokeSessions()` still logs out cookie sessions, including moved ones.
- [x] A state-changing request from another origin gets 403; same-origin requests and callers without
  `Origin` (Stripe webhook, smoke checks) work.

## Validation
- Standard, plus a real-browser run (Playwright + Chrome on `pnpm dev`): login, reload, Today, Exercises, logout,
  legacy-token move, no CSP errors.

## Out of scope
- Short-lived access tokens with refresh.
- Removing the token from the signup/login JSON body (tests and API clients use it; it needs the password anyway).

## Build log
- `src/core/auth.ts` (core file, changed on purpose): `SESSION_COOKIE`, `withSession()`, cookie parsing in
  `authenticate()`, `POST /api/auth/logout`, `POST /api/auth/session`; deletion still cancels Stripe first (BP-030).
- `src/core/handler.ts` (core file): `crossSite()` CSRF guard.
- `src/core/web/sdk.txt` (core file): cookie session, `mvp_signed_in` hint, `moveLegacyToken()`; async `logout()`.
- `src/app/web/index.html`: awaits logout in Account.
- `tests/session.test.ts`: 9 tests for the criteria above. `ARCHITECTURE.md`: request flow and page sections.
- Browser run (system Chrome, 390px): cookie `httpOnly/secure/Strict`; `localStorage` = `{"mvp_signed_in":"1"}`;
  reload keeps the session; logout → `/api/auth/me` 401; legacy token → signed in, `mvp_token` removed; no CSP errors.
- Local dev: Chrome and Firefox accept `Secure` cookies on `http://localhost`; Safari may not.
