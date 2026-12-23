# Changelog

User-facing changes per release. How releases work: `README.md` → Releases.

## 0.12.0 — 2026-12-23

- Your phone's Back gesture stays in the app: it closes an exercise page (back to the list, same filter and scroll), Goals, Progress and the routine builder, and pauses a workout like ×. Back on a main tab still leaves the app (BP-050).
- Easier to use mid-set: bigger Less/More buttons at the bottom of the set screen, and +15s and Skip rest at the bottom of the rest screen, right under your thumb (BP-051).
- The yellow mannequin is the only figure you see: it shows as a still while the moving one loads, or on phones that can't play it (BP-055).

## 0.11.0 — 2026-12-22

- Swap an exercise mid-workout: Swap on the set screen offers exercises for the same muscles or anything else your equipment allows. The rest of that exercise's sets use the new one, and your plan and levels stay the same (BP-049).
- Finish a workout early: Finish in the session header asks to confirm, then you rate and save the sets you did (BP-047).
- Change a set's reps and the next set of that exercise follows the new number (BP-047).
- One workout a day: after saving today's workout, Today says "Done for today" and names your next session; Train now is still there (BP-045).
- Your first week starts the day you sign up, so it no longer says you're catching up on days before you joined. This week shows the day you actually trained ("Done Thu") (BP-045).
- Share your workout: after a session, Share makes an image of what you did (exercises, sets, time and streak) to post or send. Where your browser can't share, it downloads the image (BP-028).
- Turn sound on or off from the session header; it stays the way you left it. Your phone also buzzes when rest ends (BP-026).
- Fix: a new message replaces the one on screen instead of stacking, and on phones it sits above the tab bar (BP-046).
- Fix: the exercise list, the set screen and the how-to page show the same tempo (BP-046).
- Fix: footer links and "Send a new one" / "Change email" are easier to tap; Progress counts "since" your sign-up date; the sign-up summary says "up to N minutes each" (BP-046).

## 0.10.0 — 2026-12-16

- Sounds during a workout: a beep when a set starts, a chime when it ends, a countdown in the last 3 seconds of rest, and a short run when the workout is done (BP-042).
- The screen stays on while a workout is open, so the phone doesn't lock between sets (BP-043).

## 0.9.0 — 2026-12-15

- BarPath has its own icon: a lime "B" in the browser tab and on your phone's home screen when you add the site
  to it (BP-041)

## 0.8.0 — 2026-12-15

- Forgot your password? "Forgot password?" on Log in emails you a 6-digit code to set a new one. Resetting logs
  out your other devices (BP-009)
- Exercise lists (Today, the Exercises library, Up next between sets) show a still of the 3D figure instead of the old
  stick figure (BP-040)

## 0.7.1 — 2026-12-14

- Fix: logging in or creating an account now opens the app instead of staying on the landing page, and you stay
  logged in after a reload (BP-038)
- Fix: login and sign-up errors show inside the dialog, and signing up with an email that already has an account
  takes you to Log in (BP-039)
- Fix: the 6-digit code can be autofilled, and typed over after a mistake (BP-039)
- Fix: a slow connection or a failed request no longer makes you look logged out (BP-039)

## 0.7.0 — 2026-12-11

- Sign-up now confirms your email: enter the 6-digit code we send to finish your account. Logins and
  passwords are handled by Amazon Cognito; the screens stay BarPath's (BP-035)
- An email someone signed up with but never confirmed is freed after 24 hours, so its real owner can sign up (BP-037)
- Fix: asking for too many codes now says "Too many attempts" instead of failing, and repeated logins can't
  flood an inbox with codes (BP-036)

## 0.6.0 — 2026-12-10

- Tell us who's training and where you want the work: sign-up asks gender (optional, only the coach sees it)
  and a focus of upper body, 50 / 50 or lower body, which shifts your sets. Change days a week, focus and gender
  anytime in Account (BP-034).
- Pro with a promo code: when a code makes Pro free, checkout no longer asks for a card (BP-033).
- Progress shows your whole workout history: "Show older workouts" now reaches past the first 200 (BP-012).
- Safer sign-in: the session lives in a secure cookie that page scripts can't read, and requests from other
  sites are refused. Nobody is logged out by this update (BP-031).
- Limits against abuse: at most 10 sign-ups per hour from one network and 10 Pro plan rebuilds per day (BP-032).
- Deleting your account also cancels your Pro subscription (BP-030).
- Fix: passwords over 200 characters are refused, a Stripe event that failed is retried, and old failed-login records
  are cleaned up after two hours (BP-030).

## 0.5.0 — 2026-12-07

- 3D figure and how-to page for every exercise in the library: the dip chain on parallel bars and a bench (BP-016),
  biceps and triceps (BP-018), core (BP-019), legs, with the trained leg muscles highlighted (BP-020), muscle-up,
  pike push-up and wall handstand (BP-021), and every ring version, with rings on straps (BP-022).
- Sessions can now be ended on every device at once, ready for password reset; nobody is logged out by this
  update (BP-025).

## 0.4.0 — 2026-12-07

- 3D figure and how-to page for five more exercises: chin-up, negative pull-up, weighted pull-up,
  incline push-up and diamond push-up (BP-015).
- Desktop layouts for This week, Routines, the routine builder and Goals; phones look the same (BP-003).

## 0.3.0 — 2026-12-06

First tagged release: everything shipped since the first prod deploy on 2026-12-01. (0.2.0 was
prepared but never tagged or deployed, so its changes ship here.)

- Prod alerts: email when the API crashes, returns 5xx errors or slows down (BP-011).
- Every deploy runs smoke checks and fails if prod reports a different version (BP-011).
- Progress screen: weekly streak, total workouts, current level per chain; Pro sees past workouts (BP-002).
- 3D exercise figure and exercise detail page (BP-005).
- Sign-up baseline flow, with password confirmation (BP-001).
- Version number at the bottom of Account (BP-014).
- Fix: landing preview keeps exercise names on one line at 390px (BP-004).
- Fix: this week's plan is rebuilt when sign-up answers arrive after Today.

## 0.1.0 — 2026-12-01

First prod deploy: landing, Today, guided session, This week, Routines, Goals, Exercises library, Account.
