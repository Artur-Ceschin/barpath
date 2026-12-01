// Goals: a target link in a chain (e.g. first pull-up). Progress comes from the levels the plan
// already trains and the sets the user logged, so there is nothing extra to log.
// Free: one active goal, no skill goals. Pro: up to three, skills included.
import { db } from "../core/db.js";
import { HttpError, json, requireFields, type Router, type User } from "../core/http.js";
import { exerciseFor, maxStep, type Baseline, type Levels } from "./coach.js";
import { atStep, CHAIN_LABEL, chainOf, type Chain } from "./library.js";
import { getProfile, isPro, localNow, pk, workoutsOf, type Workout } from "./store.js";

export const FREE_GOALS = 1;
const PRO_GOALS = 3;

interface Goal {
  id: string;
  name: string;
  chain: Chain;
  /** The link the goal sits on. */
  step: number;
  /** Reps (or seconds) in one set of that link that count as reaching it. */
  target: number;
}

export const GOAL_LIST: Goal[] = [
  { id: "first-pullup", name: "First pull-up", chain: "pull", step: 4, target: 1 },
  { id: "ten-pushups", name: "10 strict push-ups", chain: "push", step: 2, target: 10 },
  { id: "first-dip", name: "First full dip", chain: "dip", step: 4, target: 1 },
  { id: "hollow-30", name: "30s hollow body hold", chain: "core", step: 2, target: 30 },
  { id: "first-muscle-up", name: "First muscle-up", chain: "pull", step: 6, target: 1 },
  { id: "pistol-squat", name: "Pistol squat", chain: "legs", step: 5, target: 1 },
  { id: "wall-handstand", name: "30s wall handstand", chain: "push", step: 5, target: 30 },
  { id: "tuck-front-lever", name: "10s tuck front lever", chain: "core", step: 4, target: 10 },
];
const goalById = new Map(GOAL_LIST.map((g) => [g.id, g]));
const isSkill = (g: Goal) => Boolean(atStep(g.chain, g.step).skill);

/** Why the user's equipment can't reach the goal's link, or null (skills are a plan question, not equipment). */
function missingEquipment(g: Goal, b: Baseline) {
  if (maxStep(g.chain, b, true) >= g.step) return null;
  const dips = chainOf(g.chain).some((e) => e.step <= g.step && e.needsDips);
  return dips ? "Needs parallel bars or rings." : "Needs a pull-up bar or rings.";
}

type GoalsItem = { active: string[] };

/** Best single set the user logged on the goal's link (either equipment version). */
function bestSet(g: Goal, workouts: Workout[]) {
  const link = atStep(g.chain, g.step);
  const ids = new Set([link.id, link.rings]);
  let best = 0;
  for (const w of workouts) for (const it of w.items) if (ids.has(it.exerciseId)) best = Math.max(best, ...it.reps);
  return best;
}

/** Pure: where the user stands on one goal. */
export function goalProgress(g: Goal, levels: Levels, b: Baseline, workouts: Workout[]) {
  const lv = levels[g.chain];
  const at = Math.min(lv.step, g.step);
  const reached = lv.step > g.step || bestSet(g, workouts) >= g.target;
  const goalEx = exerciseFor(g.chain, g.step, b);
  const unit = goalEx.unit === "s" ? "s" : g.target === 1 ? " strict rep" : " reps";
  return {
    id: g.id, name: g.name, chain: g.chain, chainLabel: CHAIN_LABEL[g.chain], skill: isSkill(g),
    step: reached ? g.step : at, of: g.step, toGo: reached ? 0 : g.step - at, reached,
    needs: missingEquipment(g, b),
    ladder: chainOf(g.chain).filter((e) => e.step <= g.step).map((e) => ({
      name: e.step === g.step ? `${goalEx.name} · ${g.target}${unit}` : exerciseFor(g.chain, e.step, b).name,
      state: reached || e.step < at ? "done" : e.step === at ? "current" : e.step === g.step ? "goal" : "next",
    })),
    current: reached ? null : { target: lv.target, unit: exerciseFor(g.chain, at, b).unit, easyLeft: Math.max(0, 2 - lv.easy) },
  };
}

const activeOf = async (u: User) => (await db().get<GoalsItem & { pk: string; sk: string }>(pk(u), "GOALS"))?.active ?? [];

/** The first active goal, for the Today card. */
export async function goalSummary(u: User, levels: Levels, b: Baseline, workouts: Workout[]) {
  const g = goalById.get((await activeOf(u))[0] ?? "");
  if (!g) return null;
  const { id, name, step, of, toGo, reached } = goalProgress(g, levels, b, workouts);
  return { id, name, step, of, toGo, reached };
}

function parseActive(body: unknown, u: User) {
  const ids = requireFields(body, { active: "array" }).active.map(String);
  if (new Set(ids).size !== ids.length) throw new HttpError(400, "Pick each goal once.", "bad_request");
  if (ids.length > PRO_GOALS) throw new HttpError(400, `You can follow up to ${PRO_GOALS} goals. Remove one first.`, "bad_request");
  if (!isPro(u) && ids.length > FREE_GOALS)
    throw new HttpError(402, "Free includes one goal at a time. Go Pro to follow up to three.", "payment_required");
  for (const id of ids) {
    const g = goalById.get(id);
    if (!g) throw new HttpError(400, "Pick a goal from the list.", "bad_request");
    if (isSkill(g) && !isPro(u)) throw new HttpError(402, `${g.name} is a Pro skill goal. Go Pro to unlock it.`, "payment_required");
  }
  return ids;
}

export function registerGoalRoutes(r: Router) {
  const list = async (u: User, t: Date) => {
    const [p, workouts, active] = await Promise.all([getProfile(u, t), workoutsOf(u), activeOf(u)]);
    return {
      goals: GOAL_LIST.map((g) => goalProgress(g, p.levels, p.baseline, workouts)),
      active,
      limit: isPro(u) ? PRO_GOALS : FREE_GOALS,
    };
  };

  r.get("/api/goals", async (req) => json(await list(req.user!, localNow(req))), "user");

  // Replaces the active goals (Switch on Free, Add/Remove on Pro).
  r.put(
    "/api/goals",
    async (req) => {
      const u = req.user!;
      const active = parseActive(req.body, u);
      const { baseline } = await getProfile(u, localNow(req));
      for (const id of active) {
        const g = goalById.get(id)!;
        const missing = missingEquipment(g, baseline);
        if (missing) throw new HttpError(400, `${g.name}: ${missing} Add it in Account first.`, "bad_request");
      }
      await db().put({ pk: pk(u), sk: "GOALS", active });
      return json(await list(u, localNow(req)));
    },
    "user",
  );
}
