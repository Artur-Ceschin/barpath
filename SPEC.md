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
- Fixed exercise library in code with progression chains (e.g. australian row → negative pull-up → full pull-up → weighted pull-up), each with a short description and form cues.
- Weekly plan generation with AI (completeJson) restricted to library IDs; the server validates the JSON and drops unknown exercises. Without AI, a rule-based plan is generated.
- Guided training session (replaces a checklist) — Start screen with the day's exercises and a big Start workout button; then one step at a time: exercise, set X of Y, big rep or hold target, a form cue and a reps-done stepper with Set done; a rest countdown (+15s, Skip rest) with what's next; a session progress bar and elapsed time; can quit and resume the same day. Done screen with summary (sets, reps, time), effort rating (easy / ok / hard) and what changes next time; saving tracks workout_completed.
- Automatic progression — after 2 "easy" sessions on an exercise, move up the chain; after "hard", hold or step back.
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
