---
status: done
priority: 1
depends_on: [BP-031]
design: []
---

# BP-038: Logging in or signing up opens the app

## Why
Reported by the owner on 2026-12-14: after logging in or creating an account, the user stays on the landing page.

## Scope
- `toReq()` reads the session cookie from `event.cookies`, where API Gateway (payload v2) puts it.
- `dev.ts` sends events in the same shape, so local runs behave like prod.
- The deploy's smoke checks also sign in with the cookie.
- The page starts at the top after login.

## Acceptance criteria
- [x] After sign-up, the setup questions open, then Today.
- [x] After login, the app opens on Today (or on the setup questions if they were never answered).
- [x] Reloading the page keeps the user signed in.
- [x] A deploy where the cookie doesn't work fails the smoke checks.

## Validation
- Standard, plus the flow in Chrome at 390px.

## Out of scope
- Any new screen or a different start page.

## Notes
- Login itself worked. The next call (`GET /api/auth/me`) got a 401 because the server never saw the cookie, so the
  page showed the landing again. The old smoke checks use a Bearer token and `dev.ts` passed cookies as a header, so
  neither caught it.

## Build log
- Reproduced in Chrome after making `dev.ts` match AWS: sign-up 201, then `/me` 401 and the landing. With the fix,
  `/me` is 200 and the app opens.
- Tests: `tests/session.test.ts` (cookie in `event.cookies`), `tests/app.smoke.test.ts` (ignored cookie fails the deploy).
