# Changelog

User-facing changes per release. How releases work: `README.md` → Releases.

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
