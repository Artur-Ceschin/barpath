---
status: done
priority: 1
depends_on: []
design: []
---

# BP-023: Revoke sessions

## Why
Session tokens are stateless 30-day JWTs, so a password reset (BP-009) couldn't log out a stolen session: the token
kept working until it expired. Owner asked for this on 2026-12-07.

## Scope
- `tokenVersion` on the user's profile (missing = 0). Tokens carry `v`, the version they were signed with.
- `authenticate()` rejects a token whose `v` doesn't match. It already reads the profile, so this costs no extra read.
- `revokeSessions(userId)` in `src/core/auth.ts` bumps the version. BP-009 calls it after a reset.

## Acceptance criteria
- [x] After `revokeSessions()`, every earlier token gets 401 and a new login works.
- [x] Tokens issued before this change (no `v`) keep working until the first revoke, so the deploy logs no one out.

## Validation
- Standard.

## Out of scope
- Refresh tokens or short-lived access tokens, and moving the token to an httpOnly cookie.
- A "Log out everywhere" button in Account (needs a design; see the PR question).

## Build log
- `src/core/auth.ts` (core file, changed on purpose): `signToken(userId, version)`, `verifyToken()` returns
  `{ userId, version }`, `authenticate()` compares versions, new `revokeSessions()`.
- `tests/auth.test.ts`: revoke logs out every device; legacy tokens without `v` still work until revoked.
  (`tests/core.test.ts` is marked do-not-edit, so the tests live in a new file.)
- `ARCHITECTURE.md` request flow and BP-009's reset scope and criteria updated.
