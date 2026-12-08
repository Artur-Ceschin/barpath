---
status: ready
priority: 1
depends_on: [BP-008]
design: [designs/auth-login-mobile.png, designs/auth-forgot-mobile.png, designs/auth-check-inbox-mobile.png, designs/auth-new-password-mobile.png, designs/auth-link-expired-mobile.png, designs/email-reset-password-mobile.png, designs/email-reset-password-mobile.jsx]
---

# BP-009: Forgot password

## Why
There is no way to recover an account. A paying user who forgets their password is locked out.

## Scope
- `POST /api/auth/forgot` `{ email }`: always 200 (no account enumeration); emails a one-time link
  valid 30 minutes, stored hashed with a DynamoDB TTL.
- `POST /api/auth/reset` `{ token, password }`: sets the password, burns the token, calls `revokeSessions()` (BP-025)
  so every other device is logged out, then signs the user in.
- Screens, in the auth dialog: "Forgot password?" link on Log in → Forgot password (email form) → Check your
  inbox ("Send it again") → New password (from the link) → Link expired (used or older than 30 minutes).
- **Account email template** (`designs/email-reset-password-*`): dark header with the logo and lime stripe, white
  body, one dark button, a copyable fallback link, the orange "Didn't ask for this?" note, footer. Build it once
  as a shared layout (HTML with tables and inline styles, ~560px max, plain-text part too) so BP-017 reuses it.
  Subject: "Reset your BarPath password".
- Rate limit: 3 requests per email per hour.

## Acceptance criteria
- [ ] Unknown and known emails get the same response.
- [ ] A token works once, expires after 30 minutes and can't be guessed (≥ 128 bits).
- [ ] After a reset the old password fails and the new one works, and tokens issued before the reset get 401.
- [ ] A used or expired link shows the Link expired screen.
- [ ] The reset email has an HTML and a plain-text part, and the link in both works (test).
- [ ] Screens and email match the approved frames at 390px.

## Validation
- Standard; tests for every case above. Send one real reset email to the owner's inbox on staging or dev and
  check it in Gmail and Apple Mail (light and dark mode); note the result in the PR.

## Out of scope
- Email codes at log in and sign-up (BP-017).
- Changing the password while signed in (follow-up).

## Notes
- Touches `src/core/auth.ts` (core file): say so in the PR.
- Frames approved by the owner on 2026-12-07. Email fonts: Big Shoulders won't load in most clients; fall back
  to "Arial Narrow", Arial, sans-serif.
- The link uses the domain from BP-008 (`barpath.app` in the frames is a placeholder).

## Build log
_Filled in by the agent in the PR._
