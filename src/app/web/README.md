# src/app/web — BarPath pages

One HTML page (`index.html`) holds the landing and the logged-in app; `theme.css` holds the brand
tokens and every app style. Approved designs are in `/designs` (Paper file "Scratchpad").
**Update the page's section here in the same change whenever you touch that page.**

Shared pieces in the script: `$`/`el`/`svgUse` (DOM via `textContent`, never `innerHTML` with
data), `thumbnail(id)` (still of the 3D figure for every list, from `/_thumbs.js`), `figure(id)` (animated SVG from
the server's frames, the stand-in while the 3D figure loads or without WebGL), `loadLibrary()` (fetches
`/api/exercises` once), `tz()` (local timezone for date-aware calls), `show(view)` (switches views),
`liveFigure(box, id, keep)` / `stopFigure()` (plays the 3D figure for exercises with a `guide`,
SVG until `/_figure.js` loads or when WebGL is missing). The 3D figure lives in `figure/` (own README).
`share.js` is the workout share card (served as `/_share.js`, see Guided session).
Icons are `<symbol>`s at the top of `index.html`. The app icon (lime "B", `designs/brand-app-icon-*.png`) is in
`icons/`, PNGs exported from Paper; the 1024px master for an App Store listing is `designs/brand-app-icon-1024.png`. Only external host: `fonts.bunny.net`.

---

## Landing (`#landing`)

- **Goal:** convince a beginner who can't do a pull-up yet that BarPath gets them there; one action: sign up.
- **Design:** `designs/landing-desktop.png`, `designs/landing-mobile.png` (+ `.jsx`).
- **Sections:** hero with a live mock of Today, progression chains, how it works, pricing (Free vs Pro, real price), FAQ.
- **API:** `App.auth` (sign-up / log-in dialog), `App.checkout()` for Pro.
- **Sign-up / log-in dialog** (`designs/signup-account-mobile.png`, `signup-account-mismatch-mobile.png`): email + password; sign-up adds **Confirm password**, checked on submit (red border + "Passwords don't match. Type it again.", focus moves to it, nothing is sent; typing clears the error). Log in has no confirm field. The eye button shows or hides both password fields (hidden every time the dialog opens).
- **Dialog errors and loading** (BP-039): server errors show inside the dialog above the button. A taken email switches to Log in with what was typed kept. After a login the dialog stays up until the app is ready, and loading retries once after a network or server error.
- **Confirm email** (`designs/auth-confirm-email-mobile.png`, wrong code `auth-wrong-code-mobile.png`; BP-035): after "Create account" (or a log in to an account that was never confirmed) the dialog shows six digit boxes. Typing moves on, Backspace moves back, pasting fills all six. "Confirm and start" calls `App.auth.confirm(email, code, password)`; a wrong code turns the boxes red with the message below them. "Send a new one" calls `App.auth.resend`; "Change email" goes back to the form. A phone's autofill fills all six boxes, and typing over a digit replaces it. Locally, `AUTH_CONFIRM=1 pnpm dev` shows this screen and prints the code in the terminal.
- **Forgot password** (`designs/auth-forgot-mobile.png`, `auth-new-password-mobile.png`; BP-009): the link on Log in opens the email form (`App.auth.forgot`), then the code form with two password fields added (`openCode(email)` without a password = reset). "Save and log in" calls `App.auth.reset`. The screen never says whether the email has an account.

## Sign-up baseline flow (`#ob`, full-screen overlay over the app)

- **Goal:** give a new user a plan that matches what they can do and own, in five short steps.
- **Design:** `designs/signup-flow.md` + `signup-{strength,schedule,equipment,goal,start}-mobile.png`; step 1 and the focus row: `signup-about-mobile.png`, `signup-goal-focus-mobile.png` (BP-034). Desktop is the same centered column (max 520px).
- **When:** after `GET /api/today` returns `assumedBaseline: true` and the browser has no `onboarded-<userId>` flag. Finishing or "Skip for now" sets the flag, so it shows once; skipping keeps `DEFAULT_BASELINE`.
- **API:** `PUT /api/baseline` on step 5 ("See my starting point"); then `GET /api/today` on "Start my plan".
- **Steps:** 1 About you (Male / Female / Prefer not to say; Continue with nothing picked sends `unspecified`), 2 Strength (steppers 0–100 / 0–200, "I can't do one yet" = 0), 3 Schedule (2–5 days, 20/30/45/60 min), 4 Equipment (floor always on), 5 Goal (strength, muscle, skill is tagged Pro but free users may pick it) + Focus pills (Upper / 50 / 50 / Lower, default 50 / 50, hint for the selected one). Back keeps answers.
- **Summary:** one row per chain from the response (`label`, `exercise`, `target` + `unit`); "Edit answers" returns to step 1 with answers kept.
- **States:** submit disables the button and toasts the server message on error. Steppers can't leave their limits.

## Back (BP-050)

The phone's Back gesture (browser Back) does what the in-page back control does. A screen opened above its parent adds
one history entry (`layer()` in the views section): exercise detail → Exercises (same filter and scroll), Goals →
Today, Progress → Today or Account (its back link names which), routine builder → Routines, session → paused, like
the ×. Back closes an open sheet (Swap, the exercise picker) first. Tabs add no entry, so Back on a top-level screen
leaves the app. A reload on a layered screen steps off its entry, so the first Back still works. No URLs per screen.

## Today (`#view-today`)

- **Goal:** show exactly what to do today and start it in one tap.
- **Design:** `designs/app-today-desktop.png`, `designs/app-today-mobile.png`, rest day: `designs/app-today-rest-mobile.png`,
  thumbnails: `designs/app-today-thumbs-mobile.png` (BP-040).
- **API:** `GET /api/today?tz=` (+ `GET /api/exercises` for figures).
- **States** (from `today.status`):
  - `today` — the session's exercises with figures, sets done so far, Start / Resume workout.
  - `catch-up` — same list; kicker says "Catching up <weekday>".
  - `rest` — "Rest day" (or "Done for today" after a plan workout was saved today; lead "Nice work. Next one is <weekday>."), week strip (done / today / next / later / rest), card with the next
    session, secondary "Train now" which shows the session today. A started session skips this.
  - `done` (no `day`) — "Week done." empty state.
- **Side** (desktop): week streak card (opens Progress) and "Your chains" (current link per chain). Free users see the Pro upsell.
- **Goal card** (end of the main column, `#t-goal`): first active goal with `step/of` and links to go,
  or "Set a goal". Opens Goals.

## This week (`#view-week`)

- **Goal:** see the whole week at a glance and know what's next.
- **Design:** `designs/app-week-mobile.png`, `designs/app-week-desktop.png` (760px column; the next
  session's exercises in two columns, its button right-aligned).
- **API:** none of its own; renders `today.schedule` from `GET /api/today`.
- **Rows** (one per weekday): done (check), next session (highlighted card with `~N min` in accent,
  exercises and "Start workout" when due, "Train now" when it's later in the week; both open the
  guided session), later session (the whole row opens its exercises, chevron on the right), rest day
  (ring when it's today). Rest days that close the week share one row ("Rest · Sun too. New plan
  Monday."), starting at today if today is one of them. Today gets a "Today" pill.

## Routines (`#view-routines`) and builder (`#view-builder`)

- **Goal:** the user's own workouts from the library, run in the guided session. They never change plan levels.
- **Design:** `designs/app-routines-mobile.png`, `designs/app-routine-builder-mobile.png`; desktop:
  `designs/app-routines-desktop.png` (cards two per row), `designs/app-routine-builder-desktop.png`
  (title + Cancel/Save header, one row per exercise: figure, name, sets, reps, remove).
- **API:** `GET /api/routines`, `POST /api/routines`, `PUT/DELETE /api/routines/:id`,
  `POST /api/routines/:id/workouts?tz=` (when a routine session is saved).
- **List:** one card per routine (exercises, sets × target, ~minutes, Edit, "Start routine").
  Below: "New routine", or on Free with 1 routine a locked card with the price and `App.checkout()`.
- **Builder:** name, exercises with a sets stepper and a reps/seconds stepper (max 12 exercises),
  remove, "Add exercise" (picker dialog `#picker`: chain chips, every link + ring version; skills show
  "Pro" for Free users and open checkout), Save, Delete (with confirm).

## Goals (`#view-goals`, opened from the Today card; the Today tab stays lit)

- **Goal:** a concrete target (first pull-up, 10 push-ups…) and how far the user is, with nothing extra to log.
- **Design:** `designs/app-goals-mobile.png`, `designs/app-goals-desktop.png` (active goal left,
  more goals right). The hint says "Click to …" with a mouse and "Tap to …" on touch screens.
- **API:** `GET /api/goals?tz=`, `PUT /api/goals?tz=` (then Today reloads for its card).
- **Active card:** name, `step/of` links, the ladder (done ✓, "You're here" with target and easy sessions
  left, next, goal ★), a note; "Goal reached" when done. Pro (or a reached goal) shows Remove/Clear.
- **More goals:** every other goal. Free: "Switch" (replaces; "Pick" while no goal is active), skill goals show Pro and open checkout.
  Pro: "Add" up to 3. Goals the equipment can't reach are disabled with what's missing.

## Guided session (`#session`, full-screen dialog)

- **Goal:** one step at a time so the user never has to think during a workout.
- **Design:** `designs/session-start-mobile.png`, `session-set-*.png`, `session-rest-mobile.png`, `session-done-mobile.png`,
  `session-rest-sound-mobile.png`, `session-header-sound-off-mobile.png` (sound toggle), thumb zone (BP-051):
  `session-set-thumb-mobile.png`, `session-rest-thumb-mobile.png`.
- **Phases:** Set (exercise figure: 3D for push-up, Australian row and pull-up, drag to turn it;
  stopped when the set ends, set X of Y, big target, cue, reps stepper, Set done) → Rest
  (countdown, what's next, then +15s and Skip rest at the bottom) → Done (summary, effort easy / ok / hard, what changes next time).
- **Thumb zone (BP-051):** on phones the reps stepper (`.s-stepper`, not the builder's `.stepper`) has 64px Less/More
  at the two ends of the bottom bar with the value between them, and the rest screen's +15s / Skip rest (primary) sit in
  a sticky bottom bar. Finish stays in the header so it isn't hit by accident.
- **Sounds (BP-042):** a long high beep when a set starts (first set, end of rest, Skip rest), short ticks in the
  last 3 seconds of rest, a two-note chime on Set done and a rising four-note one on the last set. Web Audio
  tones, no files; Start workout unlocks audio. They follow the phone's volume and silent switch.
- **Finish early (BP-047):** the Finish button in the header (Set and Rest) asks to confirm, then shows Done with
  the sets logged so far (none logged: the session just closes). The next set of an exercise targets the amount
  last logged for it, not the plan's number.
- **Swap (BP-049, `designs/session-set-swap-mobile.png`, `session-swap-sheet-mobile.png`):** Swap next to the Set
  kicker opens a bottom sheet: "Same muscles" (the 3 closest links of the same chain, ring versions included) and
  "Something else" (chain chips, then that chain's exercises). Only what the user's equipment allows; skills only on
  Pro. The pick replaces the exercise for this set and the ones left, at its library starting target. Swaps go to
  the server with the sets (`PUT /api/session`, the save) so a resumed workout keeps them; Done and the share card
  show what was actually done. The plan and the replaced exercise's level don't change.
- **Sound toggle (BP-026):** the speaker button next to ✕ mutes those sounds; the choice is kept on the device
  (`localStorage` `barpath.sound`). Android also vibrates when a rest runs out (even muted); iOS has no vibration.
- **Plays a "run":** today's plan (`planRun`: `PUT /api/session?tz=` after each set so it can resume
  the same day, `POST /api/workouts?tz=` on finish) or a routine (`routineRun`: saved only at the end).
- **Share (BP-028):** on Done, "Share" next to Save workout. When Done opens, `prepareShare()` loads
  `/_share.js` and draws a 1080×1350 PNG on a canvas (`share.js`: `cardData()` is pure and tested, then fonts,
  `cardFile()`): the day and date, each exercise with sets × reps (up to 5 lines, then "+N more"), the week streak
  counting this workout, the time and the BarPath mark. No name or email, nothing uploaded. The tap opens the share
  sheet (`navigator.share` with the file); without file sharing (most desktops) the PNG downloads.
  Design: `designs/session-done-share-mobile.png`, `designs/share-card.png`.
- **Screen stays on (BP-043):** a Wake Lock while the session is open, asked for again when the page comes
  back into view, released on close. Browsers without it (or that refuse it) just behave as before.

## Exercises (`#view-exercises`)

- **Goal:** show every link of every chain so users see where they are and what's next.
- **Design:** `designs/app-exercises-desktop.png` (cards per chain), `designs/app-exercises-mobile.png` (rows);
  thumbnails from `designs/app-exercises-thumbs-mobile.png`.
- **API:** `GET /api/exercises` (chains + ring versions); "You're here" comes from `today.chains`.
- **Details:** chain filter chips (All + 7 chains); tags "You're here", "Pro skill", "Needs a bar",
  "Needs dip bars"; "With rings: …" when a link has a ring version. Cards of exercises with a
  `guide` open the exercise detail (click, Enter or Space).

## Exercise detail (`#view-exercise`, opened from a library card; the Exercises tab stays lit)

- **Goal:** show how to do the exercise right: which muscles work, the tempo, the steps and the
  common mistakes.
- **Design:** `designs/app-exercise-detail-mobile.png` (+ `.jsx`). Desktop is the same column with 4 steps per row.
- **API:** none of its own; uses the exercise's `guide` from `GET /api/exercises`.
- **Details:** kicker "Pull chain · Link 4 of 6", name, legend (orange = main muscles, peach =
  helpers, matching the figure), tempo; "How to": 2×2 steps, each a still of the 3D figure
  (`stills()` from `/_figure.js`, rendered once per page load; skeleton while loading, SVG figure
  without WebGL); "Watch out": the mistakes.

## Progress (`#view-progress`, opened from the Today streak card or Account; the Today tab stays lit)

- **Goal:** show how far the user has come: weekly streak, totals, where they are on each chain; history is Pro.
- **Design:** `designs/app-progress-{free,pro,empty}-mobile.png`.
- **API:** reuses the loaded `GET /api/today` (`stats`, `chains`, `week`, `day`); Pro adds `GET /api/history`
  (newest first, 50 per page, cached until Today reloads). "Show older workouts" reveals 20 more and, when
  the loaded ones run out, fetches the next page with `?before=<next>`; it hides when `hasMore` is false.
- **Top:** "N workouts since <first plan week>", the streak (orange; gray at 0) with a hint for the next
  week, the last 4 weeks as blocks (trained = filled, otherwise dashed), workouts total and this week.
- **Where you are:** one row per chain: label, current exercise, ladder, `step/of`.
- **History:** Pro lists workouts 20 at a time (date, name, "Routine" for custom ones, exercises · sets ·
  minutes, effort) with "Show older workouts". Free shows a teaser with the price and Get Pro (`App.checkout()`).
- **Empty (no workouts):** "Week 1 · your starting point", chains "From your sign-up test", and one
  primary "Start <day>" button that opens today's session.

## Account (`#view-account`)

- **Goal:** training, equipment, plan and data controls in one place.
- **Design:** `designs/app-account-desktop.png`; Your training: `designs/app-account-training-mobile.png`.
- **Your training:** Days a week (2–5 tiles, weekdays on the right), Focus (Upper / 50 / 50 / Lower) and
  Gender (Male / Female / Not saying). Each tap calls `PUT /api/training`, reloads Today and toasts; on error
  the card redraws from Today.
- **Equipment:** switches for pull-up bar, dip bars, gymnastic rings (floor always included). A
  change calls `PUT /api/equipment`, reloads Today and keeps progress.
- **Progress:** a row that opens Progress.
- **Plan:** Free/Pro text and `App.checkout()`.
- **Your data:** privacy note, Log out, Delete my account (outlined in danger red so Go Pro stays the one filled button; `DELETE /api/auth/me`, with confirm).
- **Version:** `Version {{VERSION}}` at the bottom, filled from `package.json` so you can see which
  release prod runs.

## Not built yet

- **Sign-up baseline** (max pull-ups / push-ups, equipment, days, minutes, goal). The equipment step
  is approved: `designs/signup-equipment-mobile.png`; the rest still needs a Paper draft.
