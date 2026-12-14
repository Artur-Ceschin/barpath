---
status: ready
priority: 1
depends_on: [BP-008, BP-009]
design: [designs/auth-enter-code-mobile.png, designs/auth-enter-code-mobile.jsx, designs/auth-confirm-email-mobile.png, designs/auth-wrong-code-mobile.png, designs/email-login-code-mobile.png, designs/email-login-code-mobile.jsx]
---

# BP-017: Email codes at log in and sign-up

## Why
A password alone lets anyone who has it in. A code sent by email stops logins with a leaked password, and
confirming the email at sign-up makes sure password reset (BP-009) can reach the user.

## Scope
- **Log in on a new device:** after a correct password, the server answers "code needed" instead of a session
  and emails a 6-digit code. The Enter code screen takes it; "Trust this device for 30 days" (checked by default)
  skips the code on that device for 30 days. A trusted device is a random token in a long-lived cookie, stored
  hashed under the user with a TTL.
- **Sign-up:** after "Create account", the Confirm email screen takes the code before the first plan is shown
  ("Change email" goes back to the form). The account stays unconfirmed, and can't log in, until then.
- Codes: 6 digits, 10 minutes, stored hashed, one live code per user (a new one replaces the old), 3 wrong tries
  then the code dies (Wrong code screen shows tries left; "Send a new one" active). Resend after a 60 s countdown;
  at most 5 codes per email per hour.
- Emails: same layout as BP-009. Login: subject "<code> is your BarPath code", the code large, "Requested from
  <browser> on <device>" and the time, "Wasn't you? … Reset it now" linking to Forgot password. Sign-up: headline
  "Confirm your email" (see the notes in `designs/email-login-code-mobile.jsx`).
- Existing accounts: confirmed the first time they enter a code; nothing to migrate.

## Acceptance criteria
- [ ] Log in from an untrusted device needs the password and then the emailed code; no session before the code.
- [ ] With "Trust this device" checked, the next log in on that device skips the code for 30 days; unchecked, it doesn't.
- [ ] A new account can't log in or see a plan until its email is confirmed.
- [ ] A code works once, expires after 10 minutes, dies after 3 wrong tries; codes and device tokens are stored hashed.
- [ ] Resend and send limits hold (60 s, 5 per hour) and the screen shows the countdown.
- [ ] Screens and emails match the approved frames at 390px.

## Validation
- Standard; route tests for every case above (happy path, wrong code, expired, reused, limits, trusted device).
- One real login code email to the owner's inbox, checked in Gmail and Apple Mail.

## Out of scope
- Authenticator apps, SMS, passkeys.
- A list of trusted devices in Account to revoke them (follow-up; a password reset revokes all of them here).

## Notes
- The designed reset email (`designs/email-reset-password-mobile.png`) moved here from BP-009: it needs SES. It must show
  the 6-digit code instead of the button and link.
- Owner decisions (2026-12-07): codes only on a new device, trusted 30 days; the sign-up code is required before
  the first plan.
- Touches `src/core/auth.ts` (core file): say so in the PR. The smoke checks' signed-in path (`manifest.ts`) must
  keep working without email: give smoke a way in that doesn't weaken prod (e.g. a pre-trusted device token in
  SSM), and say how in the PR.
- A password reset (BP-009) revokes every trusted device.

## Build log
_Filled in by the agent in the PR._
