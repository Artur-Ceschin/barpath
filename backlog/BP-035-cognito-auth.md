---
status: done
priority: 1
depends_on: []
design: [designs/auth-confirm-email-mobile.png, designs/auth-wrong-code-mobile.png, designs/auth-enter-code-mobile.jsx]
---

# BP-035: Logins on Amazon Cognito, with our own screens

## Why
The owner decided on 2026-12-10 to move authentication to Cognito: AWS stores and checks passwords and sends
the email codes, so we stop keeping password hashes. The screens stay ours (no hosted UI). Cognito's default
email sender also confirms emails before the domain exists.

## Scope
- `serverless.yml`:
  - A user pool (Lite tier, email as username, min 8 characters, codes by email, default sender, Retain,
    deletion protection).
  - An app client (no secret, `USER_PASSWORD_AUTH`, user-existence errors hidden).
  - Pool and client ids in the Lambda's environment.
  - IAM for `AdminConfirmSignUp` and `AdminDeleteUser` only.
- `src/core/idp.ts`: Cognito calls, and an in-memory stand-in for tests and `pnpm dev`.
- `src/core/auth.ts`:
  - Sign-up answers 202 `{ confirm }`. `POST /api/auth/confirm` (code + password) creates the profile and sets
    the cookie. `POST /api/auth/resend` sends a new code.
  - Login goes through Cognito; an unconfirmed account gets a new code.
  - Account deletion removes the Cognito user.
  - No password hashes in our table anymore. The pre-cookie token move (`POST /api/auth/session`) is gone,
    since prod has no users.
- The session stays ours: the httpOnly cookie, `tokenVersion` revocation, the CSRF guard and the rate limits.
- The page: the Confirm email screen in the login dialog (six digit boxes, wrong-code state, Send a new one,
  Change email).
- Smoke checks: `*@smoke.invalid` users are confirmed by the server, since they can't read email.

## Acceptance criteria
- [x] Sign-up creates no profile and no session until the emailed code is entered.
- [x] A wrong code is a 400 and creates nothing. The right one signs in and opens the sign-up steps.
- [x] Logging in to an unconfirmed account sends a fresh code instead of a session.
- [x] An existing email stays a 409 on sign-up, even with the right password, so sign-up can't be used to
  guess passwords without the lockout.
- [x] Resend answers the same for unknown emails.
- [x] Account deletion removes the login, and the email can sign up again.
- [x] The deploy's smoke checks still sign in, through the server-side confirmation.
- [x] Our user id is Cognito's `sub` (`USER#<sub>`), so both systems share one id.

## Validation
- Standard.
- Walked through at 390px with `AUTH_CONFIRM=1 pnpm dev`: sign-up, then a wrong code, then the right code.
- The owner's first deploy creates the pool. See README → Deploy for the `barpath-deploy` permissions.

## Out of scope
- Password reset screens: BP-009. They will use Cognito's code, not the link in the old frames.
- Login codes on every new device: BP-017. Cognito's email MFA needs SES, so it waits for the domain.
- Social login.

## Notes
- No users exist in prod, so nothing needs migrating.
- Cognito's default sender allows about 50 emails a day. Enough for the friends round; SES comes with BP-008.

## Build log
- `idp.ts` maps Cognito's errors to our en-US messages (`email_taken`, `invalid_code`, `code_expired`,
  `confirm_email`, `rate_limited`).
- New package `@aws-sdk/client-cognito-identity-provider`, approved by the owner. It's external in the bundle
  like the other `@aws-sdk/*` packages.
- The `sub` comes from `SignUp` (the user's id) or from the ID token of the password check.
- `tests/helpers.ts` also resets the in-memory Cognito between tests.
- `dev.ts` sends confirm through the same local password swap as sign-up and login.
- Tests: `tests/auth.cognito.test.ts` has 8 new tests. The two tests for the removed token move are gone.
