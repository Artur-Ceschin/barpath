---
status: draft
priority: 1
depends_on: [BP-008]
design: []
---

# BP-009: Forgot password

## Why
There is no way to recover an account. A paying user who forgets their password is locked out.

## Scope
- `POST /api/auth/forgot` `{ email }`: always 200 (no account enumeration); emails a one-time link
  valid 30 minutes, stored hashed with a DynamoDB TTL.
- `POST /api/auth/reset` `{ token, password }`: sets the password, burns the token, signs the user in.
- Sign-in screen: "Forgot password?" link → email form → "Check your inbox"; reset screen from the link.
- Rate limit: 3 requests per email per hour.

## Acceptance criteria
- [ ] Unknown and known emails get the same response.
- [ ] A token works once, expires after 30 minutes and can't be guessed (≥ 128 bits).
- [ ] After a reset the old password fails and the new one works.
- [ ] Screens match approved frames at 390px.

## Validation
- Standard; tests for every case above.

## Out of scope
- Changing the password while signed in (follow-up).

## Notes
- Touches `src/core/auth.ts` (core file): say so in the PR. UI needs Paper frames first.

## Build log
_Filled in by the agent in the PR._
