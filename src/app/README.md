# src/app — BarPath backend

Calisthenics coach API. One Lambda, one DynamoDB table. Pages are documented in `web/README.md`.
Update this file in the same change whenever a module, route or stored item changes.

## Modules

| File | Goal | Rules |
| --- | --- | --- |
| `library.ts` | The fixed exercise library: 7 chains (pull, push, dip, legs, biceps, triceps, core), each an ordered list of links with tempo, cues, rest, `needsBar` / `needsDips`, `skill` (Pro). Ring versions are separate entries with `variantOf`; the base link points to them with `rings`. | Data only. `chainOf()` never returns ring versions. |
| `coach.ts` | Pure coaching logic: starting levels from the baseline, equipment caps (`maxStep`, `capLevels`), the exercise a user does (`exerciseFor`), progression after a session, tier, the rule-based weekly plan, the weekday schedule and session status, streaks. | No I/O. Everything here is unit-tested. |
| `figures.ts` | Animation data for every exercise: a stick figure solved with fixed bone lengths (forward + inverse kinematics) into 25 frames of 11 joints, plus props (bar, bench, rings, dip station). | Bone lengths never change between frames (a test checks it). |
| `guides.ts` | Entry point (`guideFor`) for the how-to guides in `guides/` (upper, core, legs, rings). How-to guides (muscles, tempo, 4 steps, mistakes) for the exercises with a 3D figure: push-up, incline and diamond push-up, Australian row, pull-up, chin-up, negative and weighted pull-up, bench dip, support hold, negative, regular and weighted dip, bodyweight curl, chin-up hold, close-grip chin-up, bench and low-bar triceps extension, dead bug, hollow body hold, hanging knee raise, tuck front lever, assisted squat, squat, split squat, Bulgarian split squat, pistol squat, muscle-up, pike push-up, wall handstand, and the 6 ring versions (every exercise in the library). | One step per still of the figure's motion (`web/figure/motions.js`), in order. |
| `routes.ts` | The HTTP API: loads/stores profiles, plans and workouts, calls the AI to rebalance sets. | Validate input and answer errors in en-US. |
| `routines.ts` | Custom routines: CRUD and finishing a routine workout. Free: 1 routine, no skills (402). | Routine workouts count for streak/totals/activation, never for plan levels or the week's plan. |
| `goals.ts` | Goals (a target link, e.g. first pull-up): the list, progress from levels + logged sets, active goals. Free: 1, no skills (402); Pro: 3. | Progress is derived, never logged separately. |
| `store.ts` | Helpers shared by the route files: keys, `workoutsOf`, `planWorkouts`, `localNow`, `int`, `parseEffort`. | Keep it small; no business rules. |
| `manifest.ts` | Activation event (`workout_completed`) and production smoke checks. | Smoke checks never call Bedrock or paid routes. `smoke.ts` runs them after every deploy. |

## How a plan works

1. **Levels.** Each chain has `{ step, target, easy }`. Sign-up sets them from max pull-ups / push-ups
   (`startingLevels`), capped by equipment.
2. **Week.** `rulePlan` builds every session as full body: pull, push, dip, legs, then biceps or
   triceps (alternating), + core from intermediate, + skill practice first for advanced (Pro).
   Focus (`focusSets`, BP-034) shifts sets: upper = legs 2, pull and push +1; lower = legs +2, pull, push
   and dip −1; 50 / 50 = unchanged; always 2–5.
   Pro users get the AI to rebalance sets (2–5) on that template; it can't pick exercises. Its prompt gets
   the focus and, when given, the gender (gender never changes the rules).
3. **Days.** `SCHEDULE` spreads sessions over fixed weekdays. `sessionStatus` says if the next
   session is today, a catch-up (due earlier this week) or later (rest day). Once a plan workout is saved
   today (the user's local day), it says rest, so one day never offers two sessions (`doneToday` in
   `/api/today`; "Train now" still works). In the week the account was created, sessions scheduled before
   the sign-up weekday count as today's, not catch-up. `schedule[i].doneOn` is the weekday a done session
   was actually saved on (0 = Monday).
4. **Exercises.** A plan stores chains, not exercises. `exerciseFor(chain, step, baseline)` resolves
   the link, swapping in the ring version when the user has rings.
5. **Progression.** After a session, "easy" twice in a row with every rep done moves up a link;
   "hard" with under 80% done steps back; otherwise the target grows by 1 rep or 5 s.

## Routes

| Route | Auth | Does |
| --- | --- | --- |
| `GET /api/exercises` | public | Library by chain + ring versions, with animation frames and `guide` (when the exercise has one). Cached in memory. |
| `GET /_figure.js` | public | The 3D figure as one browser module (three.js + model + texture, ~1.3 MB, built by `web/figure/bundle.mjs`). |
| `GET /favicon.ico`, `/apple-touch-icon.png`, `/icons/*.png` | public | The app icon (BP-041) as PNG files: browser tab (16, 32), iPhone home screen (180), Android (192, 512). Cached for a day. |
| `GET /manifest.webmanifest` | public | Name, colors and icons Android uses when the site is added to the home screen. |
| `GET /_thumbs.js` | public | The list thumbnails: one WebP still of the 3D figure per exercise, as data URLs in one module (~250 KB, cached for a day; the page adds `?v=<version>`). |
| `GET /_share.js` | public | The workout share card (BP-028): draws the Done screen's 1080×1350 PNG in the browser and opens the share sheet. Source `web/share.js`. |
| `PUT /api/baseline` | user | Saves sign-up answers (optional `focus` and `gender`, BP-034) and resets levels from them. Returns `baseline` and `levels` (per chain: `label`, `exercise`, `target`, `unit`), which the sign-up summary lists. If no workout is logged this week yet, it drops this week's saved plan (and any unfinished first session) so Today rebuilds it from the new answers. |
| `PUT /api/training` | user | Account "Your training": any of `daysPerWeek` (2–5), `focus` (`upper`/`balanced`/`lower`), `gender` (`male`/`female`/`unspecified`). Keeps levels; drops this week's plan if no workout is logged yet (else applies next week). A new gender is tracked as `gender_<value>`. Returns `training`. |
| `PUT /api/equipment` | user | Changes equipment only; keeps progress, steps levels down to what the equipment allows. |
| `GET /api/today?tz=` | user | Everything Today needs: status, schedule, the day's resolved items, saved progress, stats, chains, equipment. Generates the week's plan on first visit. |
| `POST /api/plan` | user | Rebuilds this week's plan (Free: once a week, then 402; Pro: 10 a day, then 429). |
| `PUT /api/session?tz=` | user | Saves reps so far, so a session can be resumed the same day. |
| `POST /api/workouts?tz=` | user | Finishes a session, applies progression, tracks `workout_completed`. |
| `GET /api/history?before=<createdAt>` | pro | Past workouts, newest first, 50 per page; `hasMore` says whether older ones exist (pass `next` as `before`). |
| `GET /api/routines` | user | The user's routines (items resolved with name, unit, rest, cue; plus `minutes`) and `limit` (1 on Free, `null` on Pro). |
| `POST /api/routines` | user | Creates a routine: name ≤ 40 chars, 1–12 library exercises, sets 1–10, target 1–100 reps or 1–300 s. 402 for a 2nd routine or a skill on Free. |
| `PUT /api/routines/:id` | user | Replaces name and items (same rules). 404 for someone else's routine. |
| `DELETE /api/routines/:id` | user | Deletes it; logged workouts stay. |
| `POST /api/routines/:id/workouts?tz=` | user | Logs a routine workout and tracks `workout_completed`. No progression. |
| `GET /api/goals?tz=` | user | Every goal with its ladder (`done/current/next/goal`), `step/of`, `toGo`, `reached`, `needs` (missing equipment), plus `active` and `limit` (1 Free, 3 Pro). |
| `PUT /api/goals?tz=` | user | `{ active: [ids] }` replaces the active goals. 402 for a 2nd goal or a skill goal on Free; 400 for unknown, repeated, more than 3, or out of the equipment's reach. |

`?tz=` is the browser's `getTimezoneOffset()` so "today" is the user's local day. `GET /api/today`'s
`schedule` lists every session of the week with its resolved items (used by the This week page) and
`goal` is the first active goal's summary (or `null`) for the Today card.

## Data (all under `pk = USER#<id>`, removed by account deletion)

- `BASELINE` — baseline answers + current level per chain.
- `WEEK#<monday>` — the week's plan (chains and sets; exercises resolve from levels).
- `WORKOUT#<iso ts>#<id>` — a finished session (plan day, or a routine when it has `routineId`). Items are what was
  done: an exercise swapped in mid-session (BP-049, `swaps.ts`) is its own item with `swappedFor` and never counts
  for progression; the replaced exercise keeps its level.
- `GOALS` — `{ active: [goalId] }`.
- `ROUTINE#<id>` — a custom routine: name and items `{ exerciseId, sets, target }`.
- `SESSION#<monday>#<day>` — an unfinished session (`sets`, `swaps`); expires via TTL.
