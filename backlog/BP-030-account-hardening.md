---
status: done
priority: 1
depends_on: []
design: []
---

# BP-030: Account and billing hardening

## Why
Four gaps found by the security pass (barpath-f2, BP-029 Notes) in auth and billing:
- **Billing:** deleting an account left the Stripe subscription running, so the user kept being charged.
- **Webhook:** an event that failed mid-handling was marked as seen, so Stripe's retry skipped it and a paid
  upgrade could be lost.
- **Login throttle:** failed-login counters held the email forever, outside the user's data.
- **Passwords:** had no maximum length, so a huge one ties up scrypt.

## Scope
- `DELETE /api/auth/me` deletes the Stripe customer (cancels its subscriptions) before any data; Stripe failure →
  502 and nothing deleted. The `STRIPE_CUS#` link goes too.
- The webhook marks `STRIPE_EVT#<id>` only after handling it.
- `THROTTLE#<email>` items get a 2-hour `ttl`.
- Passwords capped at 200 characters: sign-up answers 400 `password_too_long`, login answers 401 without hashing.
- Core files changed on purpose: `src/core/auth.ts`, `billing.ts`, `i18n.ts`.

## Acceptance criteria
- [x] Deleting a paying account calls Stripe's customer delete and removes the link (test, Stripe mocked).
- [x] If Stripe fails, the account stays (test).
- [x] A webhook event that failed is handled on Stripe's retry (test).
- [x] Throttle items carry a future `ttl` (test).
- [x] Passwords over 200 characters are refused on sign-up and login (test).

## Validation
- Standard.

## Out of scope
- Refunding the current period on deletion (BP-010 refund rule; done by hand in Stripe for now).

## Build log
- `billing.ts`: `stripe()` takes a method; new `deleteCustomer()` (treats "No such customer" as done). Webhook writes
  the seen marker last.
- `auth.ts`: deletion cancels billing first; password cap; throttle `ttl`. `i18n.ts`: `password_too_long`.
- Tests in `tests/auth.test.ts` (core tests are marked do-not-edit). Each one fails without its fix.
- `ARCHITECTURE.md`: data table lists the throttle, Stripe link and event items; Stripe section describes deletion.
