// BarPath API. Everything personal lives under pk=USER#<id> so account deletion removes it:
//   BASELINE                baseline answers + current level per chain
//   WEEK#<monday>           the week's plan (structure only; exercises resolve from levels)
//   WORKOUT#<iso ts>#<id>   a finished session (plan day, or a custom routine when it has routineId)
//   ROUTINE#<id>            a custom routine (see routines.ts)
//   SESSION#<monday>#<day>  an unfinished session (reps and swaps so far); expires via DynamoDB TTL
import { completeJson } from "../core/ai.js";
import { db, id, now, type Item } from "../core/db.js";
import { rateLimit } from "../core/ratelimit.js";
import { SMOKE_PREFIX, track } from "../core/events.js";
import { asset, HttpError, json, requireFields, type Router, type User } from "../core/http.js";
import {
  EQUIPMENT, FOCUSES, GENDERS, GOALS, capLevels, exerciseFor, estimateMinutes, progress, rulePlan, sessionStatus, startingLevels, streak,
  SCHEDULE, tier, validateAiPlan, weekdayOf, weeksBetween, weekStart, addWeeks,
  type Baseline, type Focus, type Gender, type Levels, type PlanDay,
} from "./coach.js";
import { figureFor } from "./figures.js";
import { guideFor } from "./guides.js";
import figureJs from "figure-bundle";
import shareJs from "share-bundle";
import thumbsJs from "thumbs-bundle";
import iconsJson from "icons-bundle";
import { registerRoutineRoutes } from "./routines.js";
import { doneItems, parseSwaps, swappedItems, type Swap } from "./swaps.js";
import { getProfile, int, isPro, localNow, parseEffort, pk, planWorkouts, workoutsOf, type Profile, type Workout } from "./store.js";
import { goalSummary, registerGoalRoutes } from "./goals.js";
import { CHAIN_LABEL, CHAINS, chainOf, LIBRARY, skillOf, type Exercise } from "./library.js";

type Week = Item & { week: string; days: PlanDay[]; levels: Partial<Levels>; source: "ai" | "rules"; generatedAt: string }

/** The model only re-balances sets on the rule template; exercises and order stay in code. */
async function aiSets(u: User, p: Profile, template: PlanDay[], levels: Levels): Promise<PlanDay[] | undefined> {
  if (u.id.startsWith(SMOKE_PREFIX)) return undefined; // smoke checks never call Bedrock
  const describe = (d: PlanDay) => resolveDay(d, levels, p.baseline).items.map((i) => `${i.name} (${i.role})`).join(", ");
  try {
    const raw = await completeJson({
      system:
        "You are a calisthenics coach. For each day, choose sets (2-5) for each listed exercise, in order. " +
        'Reply as {"days":[{"sets":[<n>,...]}]}. Do not add, remove or rename exercises.',
      prompt:
        `Goal: ${p.baseline.goal}. Minutes per session: ${p.baseline.minutes}. ` +
        `Focus: ${p.baseline.focus ?? "balanced"} body (keep that balance).` +
        (p.baseline.gender && p.baseline.gender !== "unspecified" ? ` Trainee: ${p.baseline.gender}.` : "") + "\n" +
        template.map((d, i) => `Day ${i + 1}: ${describe(d)}`).join("\n"),
      maxTokens: 400,
    });
    return validateAiPlan(raw, template);
  } catch {
    return undefined;
  }
}

async function generateWeek(u: User, p: Profile, week: string): Promise<Week> {
  const template = rulePlan(p.baseline, p.levels, isPro(u));
  const ai = await aiSets(u, p, template, p.levels);
  const item: Week = {
    pk: pk(u), sk: `WEEK#${week}`, week, days: ai ?? template, levels: p.levels,
    source: ai ? "ai" : "rules", generatedAt: now(),
  };
  await db().put(item);
  return item;
}

const trainingOf = (b: Baseline) => ({ daysPerWeek: b.daysPerWeek, focus: b.focus ?? "balanced", gender: b.gender ?? "unspecified" });

function parseFocus(v: unknown): Focus {
  if (!FOCUSES.includes(v as Focus)) throw new HttpError(400, `Pick a focus: ${FOCUSES.join(", ")}.`, "bad_request");
  return v as Focus;
}
function parseGender(v: unknown): Gender {
  if (!GENDERS.includes(v as Gender)) throw new HttpError(400, `Pick a gender: ${GENDERS.join(", ")}.`, "bad_request");
  return v as Gender;
}

/** Until a workout is logged this week, drop the saved week (and its unfinished first session) so Today rebuilds it. */
async function dropUnstartedWeek(u: User, t: Date) {
  const week = weekStart(t);
  if (!planWorkouts(await workoutsOf(u), week).length)
    await Promise.all([db().delete(pk(u), `WEEK#${week}`), db().delete(pk(u), sessionKey(week, 0))]);
}

/** Free plans keep the levels they were generated with; Pro plans follow the live levels. */
const planLevels = (u: User, p: Profile, plan: Week): Levels => (isPro(u) ? p.levels : { ...p.levels, ...plan.levels });

function resolveDay(day: PlanDay, levels: Levels, b: Baseline) {
  const items = day.items.map(({ chain, sets, role = "main" }) => {
    const lv = levels[chain];
    // Skill practice uses the skill's starting target; main work uses the user's current target.
    const ex = role === "skill" ? skillOf(chain)! : exerciseFor(chain, lv.step, b);
    return {
      chain, role, sets, target: role === "skill" ? ex.base : lv.target, exerciseId: ex.id, name: ex.name, unit: ex.unit,
      rest: ex.rest, note: ex.note ?? null, cue: ex.cue,
    };
  });
  return { name: day.name, minutes: estimateMinutes(items), items };
}


/** Validates logged reps (one array per exercise, at most `sets` entries each) against the day. */
function parseSets(raw: unknown, day: ReturnType<typeof resolveDay>) {
  if (!Array.isArray(raw) || raw.length !== day.items.length)
    throw new HttpError(400, "Sets don't match today's exercises.", "bad_request");
  return day.items.map((it, i) => {
    const reps = raw[i];
    if (!Array.isArray(reps) || reps.length > it.sets) throw new HttpError(400, `Too many sets for ${it.name}.`, "bad_request");
    return reps.map((n) => int(n, 0, 999, "Reps"));
  });
}

/**
 * The next session of the week, or a 409 explaining why there isn't one.
 * Sessions go in order; a missed one can be caught up on any later day of the week.
 */
async function currentDay(u: User, dayParam: unknown, t: Date) {
  const week = weekStart(t);
  const [p, plan, workouts] = await Promise.all([getProfile(u, t), db().get<Week>(pk(u), `WEEK#${week}`), workoutsOf(u)]);
  if (!plan) throw new HttpError(409, "Open Today to get this week's plan first.", "conflict");
  const expected = planWorkouts(workouts, week).length;
  if (expected >= plan.days.length) throw new HttpError(409, "This week's plan is done. Next plan lands Monday.", "conflict");
  if (dayParam !== expected) throw new HttpError(409, "That workout is already saved. Reload to see today's.", "conflict");
  return { p, week, index: expected, day: resolveDay(plan.days[expected]!, planLevels(u, p, plan), p.baseline) };
}

function parseEquipment(raw: unknown): Baseline["equipment"] {
  const equipment = [...new Set(raw as unknown[])];
  if (!equipment.length || equipment.some((e) => !EQUIPMENT.includes(e as never)))
    throw new HttpError(400, `Pick your equipment from: ${EQUIPMENT.join(", ")}.`, "bad_request");
  return equipment as Baseline["equipment"];
}

const PRO_REBUILDS_PER_DAY = 10;
const HISTORY_PAGE = 50;
const sessionKey = (week: string, day: number) => `SESSION#${week}#${day}`;
const SESSION_TTL_SEC = 2 * 86_400; // DynamoDB deletes abandoned sessions after ~2 days

// The library never changes at runtime, so build the JSON (with animation frames) once per Lambda container.
let exercisesJson: string | undefined;
// The guide's tempo wins over the library's short cue, so the list, the Set screen and the exercise page agree.
const withGuide = (e: Exercise) => {
  const guide = guideFor(e.id);
  return { ...e, tempo: guide?.tempo ?? e.tempo, figure: figureFor(e.id), guide };
};
function libraryJson() {
  exercisesJson ??= JSON.stringify({
    chains: CHAINS.map((c) => ({
      chain: c,
      label: CHAIN_LABEL[c],
      exercises: chainOf(c).map(withGuide),
    })),
    // Ring versions: swapped in for users with rings (each names the link it replaces in `variantOf`).
    variants: LIBRARY.filter((e) => e.variantOf).map(withGuide),
  });
  return exercisesJson;
}

// App icon (BP-041, designs/brand-app-icon-*.png): browser tab, home screen, and the manifest Android reads.
const ICONS: Record<string, string> = JSON.parse(iconsJson);
const ICON_PATHS: Record<string, string> = {
  "/favicon.ico": "favicon-32.png", // browsers ask for it on their own; a PNG body is fine
  "/icons/favicon-16.png": "favicon-16.png",
  "/icons/favicon-32.png": "favicon-32.png",
  "/apple-touch-icon.png": "apple-touch-icon.png", // iPhone "Add to Home Screen", also asked for unprompted
  "/icons/icon-192.png": "icon-192.png",
  "/icons/icon-512.png": "icon-512.png",
};

function registerIconRoutes(r: Router) {
  const cache = "public, max-age=86400";
  for (const [path, file] of Object.entries(ICON_PATHS)) {
    r.get(path, () => ({ status: 200, headers: { "content-type": "image/png", "cache-control": cache }, body: ICONS[file]!, base64: true }));
  }
  r.get("/manifest.webmanifest", () => ({
    status: 200,
    headers: { "content-type": "application/manifest+json", "cache-control": cache },
    body: JSON.stringify({
      name: process.env.APP_NAME ?? "BarPath",
      short_name: process.env.APP_NAME ?? "BarPath",
      start_url: "/",
      display: "browser",
      background_color: "#121417",
      theme_color: "#121417",
      icons: [192, 512].map((n) => ({ src: `/icons/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any maskable" })),
    }),
  }));
}

export function registerAppRoutes(r: Router) {
  registerRoutineRoutes(r);
  registerGoalRoutes(r);

  // Public exercise library with animation data. Cached by browsers for 5 minutes.
  r.get("/api/exercises", () => asset(libraryJson(), "application/json; charset=utf-8"));

  // The 3D exercise figure (three.js + model, ~1.3 MB), imported by the page on demand.
  r.get("/_figure.js", () => asset(figureJs, "text/javascript; charset=utf-8"));

  // The workout share card (BP-028), imported by the page when a session reaches Done.
  r.get("/_share.js", () => asset(shareJs, "text/javascript; charset=utf-8"));

  // A still of that figure per exercise, for every list. The page asks with ?v=<version>, so a day in cache is safe.
  r.get("/_thumbs.js", () => ({
    status: 200,
    headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=86400" },
    body: thumbsJs,
  }));

  registerIconRoutes(r);

  // Sign-up baseline (and later retests). Recalculates the starting levels.
  r.put(
    "/api/baseline",
    async (req) => {
      const body = requireFields(req.body, {
        pullups: "number", pushups: "number", equipment: "array", daysPerWeek: "number", minutes: "number", goal: "string",
      });
      const equipment = parseEquipment(body.equipment);
      if (!GOALS.includes(body.goal)) throw new HttpError(400, `Pick a goal: ${GOALS.join(", ")}.`, "bad_request");
      const baseline: Baseline = {
        pullups: int(body.pullups, 0, 100, "Pull-ups"),
        pushups: int(body.pushups, 0, 200, "Push-ups"),
        equipment,
        daysPerWeek: int(body.daysPerWeek, 1, 6, "Days per week"),
        minutes: int(body.minutes, 15, 90, "Minutes per session"),
        goal: body.goal,
      };
      const extra = req.body as { focus?: unknown; gender?: unknown };
      if (extra.focus !== undefined) baseline.focus = parseFocus(extra.focus);
      if (extra.gender !== undefined) baseline.gender = parseGender(extra.gender);
      const prev = await db().get<Profile>(pk(req.user!), "BASELINE");
      const profile: Profile = {
        pk: pk(req.user!), sk: "BASELINE", baseline, levels: startingLevels(baseline), assumed: false,
        firstWeek: prev?.firstWeek ?? weekStart(localNow(req)),
      };
      await db().put(profile);
      if (baseline.gender) await track(`gender_${baseline.gender}`, req.user!.id); // unique_gender_* = sign-ups by gender
      // Today runs before the sign-up flow and saves a week from the default answers.
      await dropUnstartedWeek(req.user!, localNow(req));
      return json({
        baseline,
        levels: CHAINS.map((c) => {
          const ex = exerciseFor(c, profile.levels[c].step, baseline);
          return { chain: c, label: CHAIN_LABEL[c], exercise: ex.name, target: profile.levels[c].target, unit: ex.unit };
        }),
      });
    },
    "user",
  );

  // Days a week, focus and gender (Account). Keeps levels and progress.
  r.put(
    "/api/training",
    async (req) => {
      const u = req.user!;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const p = await getProfile(u, localNow(req));
      const baseline: Baseline = { ...p.baseline };
      if (body.daysPerWeek !== undefined) baseline.daysPerWeek = int(body.daysPerWeek, 2, 5, "Days per week");
      if (body.focus !== undefined) baseline.focus = parseFocus(body.focus);
      if (body.gender !== undefined) baseline.gender = parseGender(body.gender);
      const training = trainingOf(baseline);
      // A no-op tap must not drop the week: Pro would pay Bedrock again to rebuild it.
      if (JSON.stringify(training) === JSON.stringify(trainingOf(p.baseline))) return json({ training });
      await db().patch(pk(u), "BASELINE", { baseline });
      await dropUnstartedWeek(u, localNow(req));
      return json({ training });
    },
    "user",
  );

  // Change equipment only (Account). Keeps progress; levels above what the equipment allows step down.
  r.put(
    "/api/equipment",
    async (req) => {
      const u = req.user!;
      const body = requireFields(req.body, { equipment: "array" });
      const equipment = parseEquipment(body.equipment);
      const p = await getProfile(u, localNow(req));
      const baseline = { ...p.baseline, equipment };
      const levels = capLevels(p.levels, baseline, isPro(u));
      await db().patch(pk(u), "BASELINE", { baseline, levels });
      return json({ equipment });
    },
    "user",
  );

  // Everything the Today screen needs. Generates this week's plan on first visit.
  r.get(
    "/api/today",
    async (req) => {
      const u = req.user!;
      const t = localNow(req);
      const p = await getProfile(u, t);
      const week = weekStart(t);
      const plan = (await db().get<Week>(pk(u), `WEEK#${week}`)) ?? (await generateWeek(u, p, week));
      const workouts = await workoutsOf(u);
      const planDone = planWorkouts(workouts, week).reverse(); // oldest first: planDone[i] is session i
      const doneThisWeek = planDone.length;
      const weeks = new Set(workouts.map((w) => w.week));
      const dayIndex = Math.min(doneThisWeek, plan.days.length);
      // The user's local calendar day of a UTC timestamp (t is already shifted by their ?tz=).
      const shift = Date.now() - t.getTime();
      const localDay = (iso: string) => new Date(Date.parse(iso) - shift);
      const dayKey = (d: Date) => d.toISOString().slice(0, 10);
      const doneToday = planDone.some((w) => dayKey(localDay(w.createdAt)) === dayKey(t));
      const weekdays = SCHEDULE[plan.days.length] ?? [];
      const session = await db().get(pk(u), sessionKey(week, dayIndex));
      const levels = planLevels(u, p, plan);
      return json({
        plan: u.plan,
        tier: tier(p.levels, p.baseline, isPro(u)),
        equipment: p.baseline.equipment,
        training: trainingOf(p.baseline),
        assumedBaseline: p.assumed,
        week: { number: weeksBetween(p.firstWeek, week) + 1, start: week, days: plan.days.length },
        weekday: weekdayOf(t),
        doneToday,
        ...sessionStatus(plan.days.length, dayIndex, weekdayOf(t), {
          doneToday,
          signedUpOn: weekStart(localDay(u.createdAt)) === week ? weekdayOf(localDay(u.createdAt)) : null,
        }),
        schedule: plan.days.map((d, i) => {
          const r = resolveDay(d, levels, p.baseline);
          return {
            name: d.name, weekday: weekdays[i] ?? null, done: i < doneThisWeek,
            doneOn: i < doneThisWeek ? weekdayOf(localDay(planDone[i]!.createdAt)) : null, minutes: r.minutes,
            items: r.items.map(({ exerciseId, name, sets, target, unit }) => ({ exerciseId, name, sets, target, unit })),
          };
        }),
        dayIndex,
        day: dayIndex < plan.days.length ? resolveDay(plan.days[dayIndex]!, levels, p.baseline) : null,
        progress: session ? { sets: session.sets, swaps: session.swaps ?? [], startedAt: session.startedAt } : null,
        goal: await goalSummary(u, p.levels, p.baseline, workouts),
        stats: {
          streak: streak(weeks, week),
          total: workouts.length,
          thisWeek: doneThisWeek,
          lastWeeks: [3, 2, 1, 0].map((n) => weeks.has(addWeeks(week, -n))),
        },
        chains: CHAINS.map((c) => ({
          chain: c, label: CHAIN_LABEL[c], exercise: exerciseFor(c, p.levels[c].step, p.baseline).name,
          step: p.levels[c].step, of: chainOf(c).length,
        })),
      });
    },
    "user",
  );

  // Rebuild this week's plan. Free: one generation per week (the first visit uses it).
  r.post(
    "/api/plan",
    async (req) => {
      const u = req.user!;
      const t = localNow(req);
      const week = weekStart(t);
      if (!isPro(u) && (await db().get(pk(u), `WEEK#${week}`)))
        throw new HttpError(402, "Your plan for this week is set. Pro rebuilds it whenever you need.", "payment_required");
      // Each rebuild can be a Bedrock call: a daily cap keeps a script on a Pro account from running up the bill.
      if (isPro(u)) await rateLimit(pk(u), "plan", PRO_REBUILDS_PER_DAY, "day",
        `You've rebuilt your plan ${PRO_REBUILDS_PER_DAY} times today. Try again tomorrow.`);
      const plan = await generateWeek(u, await getProfile(u, t), week);
      return json({ days: plan.days.length, source: plan.source }, 201);
    },
    "user",
  );

  // Save an unfinished session after each set so it can be resumed the same day (any device).
  r.put(
    "/api/session",
    async (req) => {
      const u = req.user!;
      const body = requireFields(req.body, { day: "number", sets: "array" });
      const { week, index, day } = await currentDay(u, body.day, localNow(req));
      const sets = parseSets(body.sets, day);
      const key = sessionKey(week, index);
      const prev = await db().get(pk(u), key);
      const swaps = parseSwaps(req.body.swaps, day.items, u, (prev?.swaps as Swap[] | undefined) ?? []);
      const startedAt = (prev?.startedAt as string) ?? now();
      await db().put({ pk: pk(u), sk: key, sets, swaps, startedAt, ttl: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC });
      return json({ sets, swaps, startedAt });
    },
    "user",
  );

  // Finish the session: log it, apply progression, track activation.
  r.post(
    "/api/workouts",
    async (req) => {
      const u = req.user!;
      const body = requireFields(req.body, { day: "number", sets: "array", effort: "string" });
      const effort = parseEffort(body.effort);
      const durationSec = req.body.durationSec === undefined ? 0 : int(req.body.durationSec, 0, 6 * 3600, "Duration");

      const { p, week, index, day } = await currentDay(u, body.day, localNow(req));
      const sets = parseSets(body.sets, day);
      const saved = await db().get(pk(u), sessionKey(week, index));
      const swaps = parseSwaps(req.body.swaps, day.items, u, (saved?.swaps as Swap[] | undefined) ?? []);
      const items = doneItems(day.items, sets, swaps);
      if (!items.some((i) => i.reps.length)) throw new HttpError(400, "Log at least one set before you finish.", "bad_request");

      const createdAt = now();
      const workout: Workout = { pk: pk(u), sk: `WORKOUT#${createdAt}#${id()}`, week, day: index, name: day.name, effort, durationSec, createdAt, items };
      // Progression only counts each chain's main exercise at the current level (not skill practice,
      // and not a Free plan that lags behind the live level). A swapped item keeps its level (BP-049): the
      // coach has no fair way to judge a different exercise, nor to read leaving one as a failed session.
      const swapped = swappedItems(swaps);
      const logged = day.items
        .map((it, n) => ({ ...it, reps: sets[n]! }))
        .filter((it, n) => it.role === "main" && !swapped.has(n) && it.exerciseId === exerciseFor(it.chain, p.levels[it.chain].step, p.baseline).id);
      const { levels, notes } = progress(p.levels, logged, effort, p.baseline, isPro(u));
      for (const n of swapped) notes.push(`${day.items[n]!.name}: swapped this time, so its level stays.`);
      await Promise.all([
        db().put(workout),
        db().patch(pk(u), "BASELINE", { levels }),
        db().delete(pk(u), sessionKey(week, index)),
      ]);
      await track("workout_completed", u.id);

      const total = (unit: string) =>
        items.filter((i) => i.unit === unit).reduce((a, i) => a + i.reps.reduce((x, y) => x + y, 0), 0);
      const setsDone = items.reduce((a, i) => a + i.reps.length, 0);
      if (!isPro(u) && notes.length) notes.push("Free plan: these changes land in next week's plan.");
      return json({
        workout: { name: day.name, sets: setsDone, reps: total("reps"), held: total("s"), durationSec, effort },
        next: notes,
      }, 201);
    },
    "user",
  );

  // Progress history (Pro).
  r.get(
    "/api/history",
    async (req) => {
      const before = req.query.before;
      if (before !== undefined && !/^\d{4}-\d{2}-\d{2}T[\d:.]+Z(#[\w-]+)?$/.test(before)) throw new HttpError(400, "Invalid before cursor.");
      // One extra row tells us whether older workouts exist.
      const rows = await db().query<Workout>(pk(req.user!), {
        prefix: "WORKOUT#",
        newestFirst: true,
        limit: HISTORY_PAGE + 1,
        before: before && `WORKOUT#${before}`,
      });
      const page = rows.slice(0, HISTORY_PAGE);
      return json({
        workouts: page.map(({ pk: _p, sk: _s, ...w }) => w),
        hasMore: rows.length > HISTORY_PAGE,
        // `createdAt#id` of the last row: unique, so workouts sharing a millisecond are never skipped.
        next: page.at(-1)?.sk.slice("WORKOUT#".length),
      });
    },
    "pro",
  );
}

