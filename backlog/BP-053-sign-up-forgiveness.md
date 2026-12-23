---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-053: Sign-up and login forgive an empty field and a reload

## Why
First day: two small snags in the first 30 seconds.
- Tapping "Log in" with both fields empty says only "Invalid email address" in red (`login-empty`). It names the
  wrong problem for a user who simply hasn't typed yet, and says nothing about the password.
- Reloading in the middle of the sign-up questions (done at step 3) restarts at step 1 (`onboarding-reload`), so a
  user who switches app, comes back and the browser reloads the tab redoes three screens.

![Empty login](img/ux-2026-12-23-login-empty.png) ![Reload](img/ux-2026-12-23-onboarding-reload.png)

## Scope
- Empty email: "Enter your email." Empty password: "Enter your password." Malformed email: keep a clear "That email
  doesn't look right." Mark the offending field.
- Keep the current onboarding step and answers in `localStorage` per user until the last step is saved.

## Acceptance criteria
- [ ] Empty email, empty password and a malformed email each show their own en-US message under the right field.
- [ ] Reload at sign-up step 3 returns to step 3 with the earlier answers.
- [ ] Finishing or skipping clears the saved step; Back and "Edit answers" still work.

## Validation
Standard.

## Out of scope
- New password rules.

## Notes
Needs a Paper design before ready for the field-level error state.

## Build log
_Filled in by the agent in the PR._
