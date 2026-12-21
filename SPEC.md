# BarPath

**Pitch:** Your calisthenics coach in your pocket — a weekly plan that adapts to your level, your equipment and your goal.

**Audience:** Adults aged 18–40 who train at home, in parks or at outdoor bar spots, want to progress in calisthenics (first pull-up, muscle-up, handstand) and find personal trainers too expensive.

**Problem:** Generic online workouts ignore the person's level, have no progression and never tell them when to move on. A personal trainer costs $200+ per month.

**Locale:** `en-US` — all user-facing text (UI, emails, error messages, AI output) in US English.

## Pricing
- Pro: $12.99/month (Stripe Checkout is already implemented by the core)
- Free tier: Initial assessment and 1 generated workout per week with basic progressions.
- Pro tier: Full adaptive weekly plan, progressions up to skills (muscle-up, front lever, handstand), automatic adjustment from each workout's feedback, and progress history.

## Activation event
`workout_completed` — track it with `track("workout_completed", user.id)` at the moment a user gets real value.

## Features (MVP scope)
- Sign-up baseline — max strict pull-ups and max push-ups in one set (steppers, with an "I can't do one yet" option for 0), plus available equipment (pull-up bar, parallel bars, rings, floor only), days per week, minutes per session and goal (strength, muscle, a specific skill). Shows the starting level it implies before Continue.
- Starting progression from the baseline — pull-ups 0 → australian rows + negatives, 1–4 → negatives + low-rep pull-ups, 5–9 → pull-ups, 10+ → harder variants; push-ups 0–4 → incline, 5–14 → full, 15+ → harder variants. First rep target per set ≈ 60% of the max (at least 3); retesting the max later recalculates it.
- Fixed exercise library in code with 7 progression chains — pull, push, dips, legs, biceps, triceps, core (e.g. australian row → negative pull-up → full pull-up → weighted pull-up) — each exercise with a tempo, form cues and an animated figure. Skill links (muscle-up, handstand, pistol squat, front lever) are Pro.
- Optional gymnastic rings — with rings, ring versions replace their floor/bar counterparts (ring row, ring push-up, ring support hold, ring dip, ring curl, ring triceps extension). Rings also count as a bar and as dip bars. Equipment is picked in sign-up and can be changed in Account; changing it keeps progress (levels above what the equipment allows step down).
- Full-body sessions on fixed weekdays — every session: pull, push, dips, legs, then a biceps or triceps finisher (alternating); intermediate adds core; advanced (Pro) opens with skill practice. Rest days show the next session with a "Train now" option; a missed day can be caught up later in the week (not in the week you sign up). After a workout is saved, Today says "Done for today" and offers the next session only through "Train now". This week shows "Done Thu" when a session was done on a different day than planned.
- Exercises screen — every chain with its links, animations, the user's current link and equipment tags.
- Weekly plan generation with AI (completeJson) restricted to library IDs; the server validates the JSON and drops unknown exercises. Without AI, a rule-based plan is generated.
- Guided training session (replaces a checklist) — Start screen with the day's exercises and a big Start workout button; then one step at a time: exercise, set X of Y, big rep or hold target, a form cue and a reps-done stepper with Set done; a rest countdown (+15s, Skip rest) with what's next; a session progress bar and elapsed time; can quit and resume the same day. Done screen with summary (sets, reps, time), effort rating (easy / ok / hard) and what changes next time; saving tracks workout_completed.
- Automatic progression — after 2 "easy" sessions on an exercise, move up the chain; after "hard", hold or step back.
- Custom routines — the user builds workouts from the library (name, 1–12 exercises, sets, reps or seconds) and runs them in the guided session. They count for streak and totals, never for plan levels. Free: 1 routine, no skill exercises; Pro: unlimited, skills included.
- This week screen — every weekday with done, next (start or train now), later and rest days.
- Goals — pick a target link (first pull-up, 10 push-ups, first dip, 30s hollow hold; Pro: muscle-up, pistol squat, wall handstand, tuck front lever) and see the chain's ladder up to it with where you are. Progress comes from the plan's levels and logged sets. Free: 1 active goal; Pro: 3.
- Progress screen with weekly streak, total workouts and current level in each chain.

## Integrations
- bedrock
- stripe

## Constraints
- Health disclaimer visible during onboarding — the app does not replace medical or professional advice; stop if you feel pain.
- The plan may only contain library exercises; never free-form AI text as exercise instructions.
- Free tier enforced server-side (1 workout generation per week).

## Out of scope
- Own videos, nutrition, community, native app, wearable integrations.

## Visual identity

**Personality:** athletic, raw, confident, disciplined

**Voice:** Short, direct coaching cues. Second person, active verbs, no hype words; talks like a coach who respects your time.

### Palette
Set these in `src/app/web/theme.css` (`:root`). Contrast pairs are checked for WCAG AA.

| Role | Token | Value |
|---|---|---|
| background | `--color-bg` | `#121417` |
| surface | `--color-surface` | `#1C1F24` |
| text | `--color-text` | `#F2F0EA` |
| muted | `--color-muted` | `#A3A9B1` |
| primary | `--color-primary` | `#C6F432` |
| primaryInk | `--color-primary-ink` | `#121417` |
| accent | `--color-accent` | `#FF7A1A` |

### Typography
- Display (headlines, numbers that matter): **Big Shoulders Display** → `--font-display`
- Body (UI and copy): **Inter** → `--font-body`
- Load them in `index.html` with exactly:
  `<link rel="stylesheet" href="https://fonts.bunny.net/css?family=big-shoulders-display:500,600,700,800|inter:400,500,600,700&display=swap" />`

### Design references (quality bar only — never copy their branding)
- Nike Training Club
- Whoop
- Strava

### Avoid
- stock gym photos
- neon overload
- emoji icons
