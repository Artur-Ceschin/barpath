---
status: done
priority: 1
depends_on: [BP-038]
design: [designs/auth-confirm-email-mobile.png, designs/auth-wrong-code-mobile.png]
---

# BP-039: Smooth sign-up, login and first run

## Why
The owner asked on 2026-12-14 to find the remaining bugs in the first-run flow before friends are invited.

## Scope
Fix what a run through the flow in Chrome at 390px turned up (wrong input, slow network, failed requests, reloads).
No new screens: errors reuse the approved wrong-code style.

## Acceptance criteria
- [x] Login and sign-up errors show inside the dialog. Before, they were dimmed behind it.
- [x] Toasts raised while a dialog is open show on top of it.
- [x] Tapping the button twice sends one request.
- [x] A code the phone autofills fills all six boxes. Before, only the first digit stayed.
- [x] After a wrong code, the first box is focused and typing replaces the old digits. A new code clears the boxes.
- [x] Signing up with an email that has an account switches to Log in and keeps what was typed. An unfinished
  sign-up gets a fresh code from there.
- [x] The landing never shows between a successful login and the app, even on a slow network.
- [x] One failed request while loading is retried. If it fails again the page says so, and the session is kept.
- [x] If checkout fails right after a Pro sign-up, the app still opens. Esc forgets the pending checkout.
- [x] An email or password format Cognito refuses gets a 400 with a hint instead of a 500.

## Validation
- Standard, plus the flow in Chrome at 390px.

## Out of scope
- Password reset (BP-009).
- Keeping half-finished setup answers after a reload: they start again at step 1.

## Build log
- Page: `authError`, `whileBusy`, `dismissAuth`, `clearCode`, `retryOnce`; `render()` closes the dialog once the app is ready.
- Core: `App.auth.me()` returns null only on a 401 and throws otherwise; `App.toast` goes inside an open dialog;
  `InvalidParameterException` maps to `invalid_input`.
- 22 browser checks passed against the local server, with the code step on. The server mapping has a test in
  `tests/auth.cognito.test.ts`. Real phone autofill and the real Cognito error weren't tested.
