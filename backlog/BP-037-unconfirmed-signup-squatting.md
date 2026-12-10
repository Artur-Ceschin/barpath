---
status: done
priority: 2
depends_on: [BP-035]
design: []
---

# BP-037: Decide how unconfirmed sign-ups hold an email

## Why
An unconfirmed Cognito user holds the email indefinitely: the real owner gets 409 on sign-up and 401 on login. **Owner decision needed.** Options: (1) accept it for the friends round; (2) delete unconfirmed users after N hours (Cognito has no built-in expiry); (3) let sign-up on an unconfirmed email replace the password and resend the code.

## Scope
- Option 2, chosen by the owner on 2026-12-10: a daily job deletes Cognito users left unconfirmed for over 24
  hours. The real owner can then sign up and gets the code. Built before 0.7.0, as the owner asked.

## Acceptance criteria
- [x] A victim can sign up with an email an attacker left unconfirmed (options 2 or 3), or the risk is documented as accepted (option 1).

## Validation
Standard

## Out of scope
Anything not listed in Scope.

## Notes
Found in review of PR #56 (BP-035).

## Build log
- The `expireUnconfirmed` Lambda runs from the same bundle, on an EventBridge schedule (`rate(1 day)`). It
  calls `idp().deleteUnconfirmedBefore(now - 24 h)`: Cognito `ListUsers`, filtered on
  `cognito:user_status = "UNCONFIRMED"` and paged, then `AdminDeleteUser` for the old ones. It logs the count.
- Unconfirmed users have nothing in our table (the profile is created on confirmation), so only Cognito is touched.
- IAM: `cognito-idp:ListUsers` on the pool.
- Tests in `tests/auth.cognito.test.ts`: a held email is freed after 24 h, and the real owner gets 202 with a
  code. Confirmed accounts and sign-ups under 24 h old stay.
