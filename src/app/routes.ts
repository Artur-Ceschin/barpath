// BarPath API. Everything personal lives under pk=USER#<id> so account deletion removes it:
//   BASELINE           baseline answers + current level per chain
//   WEEK#<monday>      the week's plan (structure only; exercises resolve from levels)
//   WORKOUT#<iso ts>#<id>  a finished session
//   SESSION#<monday>#<day>  an unfinished session (reps so far); expires via DynamoDB TTL
import { completeJson } from "../core/ai.js";
import { db, id, now, type Item } from "../core/db.js";
import { SMOKE_PREFIX, track } from "../core/events.js";
import { HttpError, json, requireFields, type Router, type User } from "../core/http.js";
import {
  DEFAULT_BASELINE, EQUIPMENT, GOALS, estimateMinutes, progress, rulePlan, startingLevels, streak,
  validateAiPlan, weeksBetween, weekStart, addWeeks,
  type Baseline, type Effort, type Levels, type PlanDay,
} from "./coach.js";
import { atStep, CHAIN_LABEL, CHAINS, chainOf, type Chain } from "./library.js";

type Profile = Item & { baseline: Baseline; levels: Levels; assumed: boolean; firstWeek: string }
type Week = Item & { week: string; days: PlanDay[]; levels: Levels; source: "ai" | "rules"; generatedAt: string }
type Workout = Item & {
  week: string; day: number; name: string; effort: Effort; durationSec: number; createdAt: string;
  items: { exerciseId: string; chain: Chain; sets: number; target: number; unit: string; reps: number[] }[];
}

const pk = (u: User) => `USER#${u.id}`;
const isPro = (u: User) => u.plan === "pro";

async function getProfile(u: User): Promise<Profile> {
  const p = await db().get<Profile>(pk(u), "BASELINE");
  if (p) return p;
  // The baseline screen isn't built yet: start everyone as a beginner until they submit one.
  const fresh: Profile = {
    pk: pk(u), sk: "BASELINE", baseline: DEFAULT_BASELINE, levels: startingLevels(DEFAULT_BASELINE),
    assumed: true, firstWeek: weekStart(),
  };
  await db().put(fresh);
  return fresh;
}

async function aiPlan(u: User, p: Profile): Promise<PlanDay[] | undefined> {
  if (u.id.startsWith(SMOKE_PREFIX)) return undefined; // smoke checks never call Bedrock
  const current = CHAINS.map((c) => atStep(c, p.levels[c].step));
  try {
    const raw = await completeJson({
      system:
        "You are a calisthenics coach. Build a weekly plan using ONLY the exercise ids given. " +
        'Reply as {"days":[{"exercises":[{"id":"<id>","sets":<2-5>}]}]}. Use each id at most once per day.',
      prompt:
        `Days per week: ${p.baseline.daysPerWeek}. Minutes per session: ${p.baseline.minutes}. Goal: ${p.baseline.goal}.\n` +
        `Exercise ids: ${current.map((e) => `${e.id} (${e.chain})`).join(", ")}.\n` +
        "Balance pull and push across the week; include core on most days.",
      maxTokens: 600,
    });
    return validateAiPlan(raw, new Set(current.map((e) => e.id)), p.baseline.daysPerWeek);
  } catch {
    return undefined;
  }
}

async function generateWeek(u: User, p: Profile, week: string): Promise<Week> {
  const ai = await aiPlan(u, p);
  const item: Week = {
    pk: pk(u), sk: `WEEK#${week}`, week, days: ai ?? rulePlan(p.baseline), levels: p.levels,
    source: ai ? "ai" : "rules", generatedAt: now(),
  };
  await db().put(item);
  return item;
}

/** Free plans keep the levels they were generated with; Pro plans follow the live levels. */
function resolveDay(day: PlanDay, levels: Levels) {
  const items = day.items.map(({ chain, sets }) => {
    const lv = levels[chain];
    const ex = atStep(chain, lv.step);
    return {
      chain, sets, target: lv.target, exerciseId: ex.id, name: ex.name, unit: ex.unit,
      rest: ex.rest, note: ex.note ?? null, cue: ex.cue,
    };
  });
  return { name: day.name, minutes: estimateMinutes(items), items };
}

const workoutsOf = (u: User) => db().query<Workout>(pk(u), { prefix: "WORKOUT#", newestFirst: true });

function int(v: unknown, min: number, max: number, field: string) {
  if (!Number.isInteger(v) || (v as number) < min || (v as number) > max)
    throw new HttpError(400, `${field} must be a whole number from ${min} to ${max}.`, "bad_request");
  return v as number;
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

/** Today's planned day for the user, or a 409 explaining why there isn't one. */
async function currentDay(u: User, dayParam: unknown) {
  const week = weekStart();
  const [p, plan, workouts] = await Promise.all([getProfile(u), db().get<Week>(pk(u), `WEEK#${week}`), workoutsOf(u)]);
  if (!plan) throw new HttpError(409, "Open Today to get this week's plan first.", "conflict");
  const expected = workouts.filter((w) => w.week === week).length;
  if (expected >= plan.days.length) throw new HttpError(409, "This week's plan is done. Next plan lands Monday.", "conflict");
  if (dayParam !== expected) throw new HttpError(409, "That workout is already saved. Reload to see today's.", "conflict");
  return { p, week, index: expected, day: resolveDay(plan.days[expected]!, isPro(u) ? p.levels : plan.levels) };
}

const sessionKey = (week: string, day: number) => `SESSION#${week}#${day}`;
const SESSION_TTL_SEC = 2 * 86_400; // DynamoDB deletes abandoned sessions after ~2 days

export function registerAppRoutes(r: Router) {
  // Sign-up baseline (and later retests). Recalculates the starting levels.
  r.put(
    "/api/baseline",
    async (req) => {
      const body = requireFields(req.body, {
        pullups: "number", pushups: "number", equipment: "array", daysPerWeek: "number", minutes: "number", goal: "string",
      });
      const equipment = [...new Set(body.equipment as unknown[])];
      if (!equipment.length || equipment.some((e) => !EQUIPMENT.includes(e as never)))
        throw new HttpError(400, `Pick your equipment from: ${EQUIPMENT.join(", ")}.`, "bad_request");
      if (!GOALS.includes(body.goal)) throw new HttpError(400, `Pick a goal: ${GOALS.join(", ")}.`, "bad_request");
      const baseline: Baseline = {
        pullups: int(body.pullups, 0, 100, "Pull-ups"),
        pushups: int(body.pushups, 0, 200, "Push-ups"),
        equipment: equipment as Baseline["equipment"],
        daysPerWeek: int(body.daysPerWeek, 1, 6, "Days per week"),
        minutes: int(body.minutes, 15, 90, "Minutes per session"),
        goal: body.goal,
      };
      const prev = await db().get<Profile>(pk(req.user!), "BASELINE");
      const profile: Profile = {
        pk: pk(req.user!), sk: "BASELINE", baseline, levels: startingLevels(baseline), assumed: false,
        firstWeek: prev?.firstWeek ?? weekStart(),
      };
      await db().put(profile);
      return json({
        baseline,
        levels: CHAINS.map((c) => ({ chain: c, label: CHAIN_LABEL[c], exercise: atStep(c, profile.levels[c].step).name, target: profile.levels[c].target })),
      });
    },
    "user",
  );

  // Everything the Today screen needs. Generates this week's plan on first visit.
  r.get(
    "/api/today",
    async (req) => {
      const u = req.user!;
      const p = await getProfile(u);
      const week = weekStart();
      const plan = (await db().get<Week>(pk(u), `WEEK#${week}`)) ?? (await generateWeek(u, p, week));
      const workouts = await workoutsOf(u);
      const doneThisWeek = workouts.filter((w) => w.week === week).length;
      const weeks = new Set(workouts.map((w) => w.week));
      const levels = isPro(u) ? p.levels : plan.levels;
      const dayIndex = Math.min(doneThisWeek, plan.days.length);
      const session = await db().get(pk(u), sessionKey(week, dayIndex));
      return json({
        progress: session ? { sets: session.sets, startedAt: session.startedAt } : null,
        plan: u.plan,
        assumedBaseline: p.assumed,
        week: { number: weeksBetween(p.firstWeek, week) + 1, start: week, days: plan.days.length },
        dayIndex,
        day: dayIndex < plan.days.length ? resolveDay(plan.days[dayIndex]!, levels) : null,
        stats: {
          streak: streak(weeks, week),
          total: workouts.length,
          thisWeek: doneThisWeek,
          lastWeeks: [3, 2, 1, 0].map((n) => weeks.has(addWeeks(week, -n))),
        },
        chains: CHAINS.map((c) => ({
          chain: c, label: CHAIN_LABEL[c], exercise: atStep(c, p.levels[c].step).name,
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
      const week = weekStart();
      if (!isPro(u) && (await db().get(pk(u), `WEEK#${week}`)))
        throw new HttpError(402, "Your plan for this week is set. Pro rebuilds it whenever you need.", "payment_required");
      const plan = await generateWeek(u, await getProfile(u), week);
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
      const { week, index, day } = await currentDay(u, body.day);
      const sets = parseSets(body.sets, day);
      const key = sessionKey(week, index);
      const prev = await db().get(pk(u), key);
      const startedAt = (prev?.startedAt as string) ?? now();
      await db().put({ pk: pk(u), sk: key, sets, startedAt, ttl: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC });
      return json({ sets, startedAt });
    },
    "user",
  );

  // Finish today's workout: log it, apply progression, track activation.
  r.post(
    "/api/workouts",
    async (req) => {
      const u = req.user!;
      const body = requireFields(req.body, { day: "number", sets: "array", effort: "string" });
      const effort = body.effort as Effort;
      if (!["easy", "ok", "hard"].includes(effort)) throw new HttpError(400, "Rate it easy, ok or hard.", "bad_request");
      const durationSec = req.body.durationSec === undefined ? 0 : int(req.body.durationSec, 0, 6 * 3600, "Duration");

      const { p, week, index, day } = await currentDay(u, body.day);
      const sets = parseSets(body.sets, day);
      const items = day.items.map((it, i) => ({
        exerciseId: it.exerciseId, chain: it.chain, sets: it.sets, target: it.target, unit: it.unit, reps: sets[i]!,
      }));
      if (!items.some((i) => i.reps.length)) throw new HttpError(400, "Log at least one set before you finish.", "bad_request");

      const createdAt = now();
      const workout: Workout = { pk: pk(u), sk: `WORKOUT#${createdAt}#${id()}`, week, day: index, name: day.name, effort, durationSec, createdAt, items };
      // Progression only counts exercises from the current level (a Free plan may lag behind).
      const logged = items.filter((i) => i.exerciseId === atStep(i.chain, p.levels[i.chain].step).id);
      const { levels, notes } = progress(p.levels, logged, effort, p.baseline, isPro(u));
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
      const workouts = await workoutsOf(req.user!);
      return json({
        workouts: workouts.slice(0, 200).map(({ pk: _p, sk: _s, ...w }) => w),
      });
    },
    "pro",
  );
}
