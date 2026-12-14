---
status: done
priority: 1
depends_on: [BP-035]
design: [designs/auth-login-mobile.png, designs/auth-forgot-mobile.png, designs/auth-new-password-mobile.png, designs/auth-wrong-code-mobile.png]
---

# BP-009: Forgot password

## Why
There is no way to recover an account. A user who forgets their password is locked out.

## Scope
Rewritten on 2026-12-14 for Cognito (BP-035), which emails a 6-digit code instead of a link. The owner approved the new
frames the same day.
- `POST /api/auth/forgot` `{ email }`: Cognito emails the code. Same answer whether or not the account exists.
- `POST /api/auth/reset` `{ email, code, password }`: sets the password, logs out every other device
  (`revokeSessions`, BP-025) and signs the user in.
- Screens in the auth dialog: "Forgot password?" on Log in → email → code and new password together. "Check your inbox"
  and "Link expired" are gone with the link.
- Limits: 3 codes per email an hour; per IP, 10 codes and 30 reset attempts an hour.

## Acceptance criteria
- [x] Known, unknown and unconfirmed emails get the same response, limit included.
- [x] A code works once. Wrong, used, expired and unknown-account codes get the same message.
- [x] After a reset the old password fails, the new one works, and sessions from before get a 401.
- [x] A login lockout from wrong guesses is lifted by the reset.
- [x] Screens match the approved frames at 390px.

## Validation
- Standard, plus the flow in Chrome at 390px and 1440px.
- After the deploy, the owner resets a real account once: Cognito's real email isn't covered by tests.

## Out of scope
- The designed reset email: needs SES, moved to BP-017.
- Changing the password while signed in (follow-up).

## Notes
- Core files touched: `auth.ts`, `idp.ts`, `i18n.ts`, `web/sdk.txt`, and the code email's text in `serverless.yml` (Cognito
  uses one text for both codes, so it no longer mentions sign-up or 24 hours).
- Someone who never confirmed their sign-up gets no reset code (Cognito has no verified email to send to). Logging in
  with their password sends a sign-up code; otherwise the sign-up is deleted after 24 hours (BP-037).

## Build log
- Six new tests in `tests/auth.cognito.test.ts` cover the criteria above. 21 browser checks passed, and the BP-039 sign-up checks
  still pass.
- The in-memory Cognito now refuses a reset for unconfirmed users, as the real one does.
