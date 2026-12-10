---
status: draft
priority: 2
depends_on: [BP-035]
design: []
---

# BP-036: Rate-limit and map errors on login code resend

## Why
On login with an unconfirmed account, `resendCode` runs inside the `catch` block, so Cognito's `LimitExceededException` surfaces as a 500, and there is no per-IP limit, so repeated logins can spam code emails to a pre-registered address.

## Scope
- In `src/core/auth.ts` login, wrap the resend in `try/catch` + `idpHttpError` so rate-limit errors return 429 `rate_limited`.
- Apply `rateLimit(ipKey(req.ip), "resend", ...)` before sending, as `/api/auth/resend` does.
- Test both.

## Acceptance criteria
- [ ] Login to an unconfirmed account when Cognito rate-limits the resend returns 429 `rate_limited`.
- [ ] Repeated logins from one IP to an unconfirmed account stop sending codes after the resend limit.

## Validation
Standard

## Out of scope
Anything not listed in Scope.

## Notes
Found in review of PR #56 (BP-035).

## Build log
_Filled in by the agent in the PR._
