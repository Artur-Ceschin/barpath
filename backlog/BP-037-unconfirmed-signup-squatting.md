---
status: draft
priority: 2
depends_on: [BP-035]
design: []
---

# BP-037: Decide how unconfirmed sign-ups hold an email

## Why
An unconfirmed Cognito user holds the email indefinitely: the real owner gets 409 on sign-up and 401 on login. **Owner decision needed.** Options: (1) accept it for the friends round; (2) delete unconfirmed users after N hours (Cognito has no built-in expiry); (3) let sign-up on an unconfirmed email replace the password and resend the code.

## Scope
- Implement the option the owner picks (set status to ready once chosen).

## Acceptance criteria
- [ ] A victim can sign up with an email an attacker left unconfirmed (options 2 or 3), or the risk is documented as accepted (option 1).

## Validation
Standard

## Out of scope
Anything not listed in Scope.

## Notes
Found in review of PR #56 (BP-035).

## Build log
_Filled in by the agent in the PR._
