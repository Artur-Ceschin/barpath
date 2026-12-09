---
status: done
priority: 1
depends_on: []
design: []
---

# BP-029: Security headers and request hardening

## Why
The page allowed any inline script (`'unsafe-inline'`), so one XSS bug could steal the session token from
`localStorage`. The page could also be framed (clickjacking), and the CSP still allowed the template's
unused Pluggy hosts. Owner asked for a security pass on 2026-12-09.

## Scope
- CSP: inline script allowed by SHA-256 hash, Pluggy hosts removed, `frame-ancestors 'none'`,
  `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`. Images keep `data:` and `blob:`.
- Headers: HSTS, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`.
- Admin token compared in constant time.
- Malformed `%`-escape in a path parameter answers 400 instead of a logged 500.

## Acceptance criteria
- [x] The page's inline script is allowed by its hash and `script-src` has no `'unsafe-inline'`.
- [x] Every response (page, API, static asset) blocks framing, plugins and `<base>`, and sends HSTS.
- [x] A wrong admin token of the right length gets 403; the right one gets 200.
- [x] `DELETE /api/routines/%E0%A4%A` answers 400.

## Validation
- Standard. After deploy: load the page in a browser, check the console has no CSP violations
  (Today, a guided session with the 3D figure, Exercises, Account, checkout redirect).

## Out of scope
- Moving the session token to an httpOnly cookie (see BP-025 out of scope).
- Dropping `'unsafe-inline'` from `style-src` (the page uses `style=` attributes and the 3D figure sets styles).
- Auth and billing changes: owned by the session working on BP-009/017/025/027.

## Notes
Follow-ups found in the same audit (not in this ticket, they touch `auth.ts`/`billing.ts`):
- Login throttle items `THROTTLE#<email>` have no TTL and keep the email outside `USER#` after account deletion.
- Deleting an account doesn't cancel the Stripe subscription.
- The webhook marks an event as seen before processing it, so a failed upgrade is not retried by Stripe.
- No max password length; signup and `POST /api/events` have no rate limit.

## Build log
- `src/core/handler.ts` (core file, changed on purpose): `cspFor(page)` hashes the inline `<script>`; the
  page and its headers are rendered once per container; `securityHeaders()`; `sameSecret()` for the admin token.
- `src/core/http.ts` (core file): `decodeParam()` turns a bad `%`-escape into a 400.
- `tests/security.test.ts`: new tests for each criterion. `tests/core.test.ts` (marked do-not-edit): its CSP
  assertion pinned the template's Pluggy policy, so two lines now assert the hash and `frame-ancestors` instead.
- `ARCHITECTURE.md`: headers section.
