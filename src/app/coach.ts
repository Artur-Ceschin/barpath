// Pure coaching logic: starting levels, progression, plans and week math. No I/O.
import { atStep, CHAINS, chainOf, forEquipment, skillOf, type Chain, type Exercise } from "./library.js";

export const EQUIPMENT = ["pullup-bar", "parallel-bars", "rings", "floor"] as const;
export const GOALS = ["strength", "muscle", "skill"] as const;
export const FOCUSES = ["upper", "balanced", "lower"] as const;
export const GENDERS = ["male", "female", "unspecified"] as const;
export type Focus = (typeof FOCUSES)[number];
export type Gender = (typeof GENDERS)[number];

export interface Baseline {
  pullups: number;
  pushups: number;
  equipment: (typeof EQUIPMENT)[number][];
  daysPerWeek: number;
  minutes: number;
  goal: (typeof GOALS)[number];
  /** Absent on profiles saved before BP-034: read as "balanced" and "unspecified". */
  focus?: Focus;
  gender?: Gender;
}

export interface Level {
  step: number;
  target: number;
  /** Consecutive "easy" sessions at this step. */
  easy: number;
}
export type Levels = Record<Chain, Level>;

/** main = the chain's current link; skill = practice of the next skill link (advanced only). */
export type Role = "main" | "skill";
export interface PlanDay {
  name: string;
  items: { chain: Chain; sets: number; role?: Role }[];
}

export type Effort = "easy" | "ok" | "hard";

/** Used until the sign-up baseline screen ships: a beginner who has a bar. */
export const DEFAULT_BASELINE: Baseline = {
  pullups: 0,
  pushups: 0,
  equipment: ["pullup-bar", "floor"],
  daysPerWeek: 3,
  minutes: 30,
  goal: "strength",
};

const firstTarget = (max: number) => Math.max(3, Math.round(max * 0.6));
export const hasRings = (b: Baseline) => b.equipment.includes("rings");
const hasBar = (b: Baseline) => hasRings(b) || b.equipment.includes("pullup-bar");
const hasDips = (b: Baseline) => hasRings(b) || b.equipment.includes("parallel-bars");

/** The exercise the user does at a link, given their equipment (ring version when they have rings). */
export const exerciseFor = (chain: Chain, step: number, b: Baseline): Exercise => forEquipment(atStep(chain, step), hasRings(b));

/** Highest step a user may reach in a chain: skills are Pro, bar and dip exercises need the equipment. */
export function maxStep(chain: Chain, b: Baseline, pro: boolean) {
  let max = 1;
  for (const e of chainOf(chain)) {
    if ((e.skill && !pro) || (e.needsBar && !hasBar(b)) || (e.needsDips && !hasDips(b))) break;
    max = e.step;
  }
  return max;
}

const level = (chain: Chain, step: number, target?: number): Level => ({
  step,
  target: target ?? atStep(chain, step).base,
  easy: 0,
});

export function startingLevels(b: Baseline): Levels {
  const p = b.pullups;
  const pull =
    p === 0 ? level("pull", 1) : p < 5 ? level("pull", 2) : p < 10 ? level("pull", 4, firstTarget(p)) : level("pull", 5);
  const q = b.pushups;
  const push = q < 5 ? level("push", 1) : q < 15 ? level("push", 2, firstTarget(q)) : level("push", 3);
  // No squat test in the baseline: most adults start at the bodyweight squat; very new trainees hold a post.
  const legs = level("legs", q < 5 ? 1 : 2);
  // Dips and arms follow the push-up and pull-up tests.
  const dip = level("dip", q < 5 ? 1 : q < 15 ? 2 : 3);
  const biceps = level("biceps", p < 5 ? 1 : 2);
  const triceps = level("triceps", q < 15 ? 1 : 2);
  const core = level("core", q < 5 ? 1 : 2);
  const levels = { pull, push, dip, legs, biceps, triceps, core };
  // Without a bar, stay on the first link that doesn't need one.
  for (const c of CHAINS) {
    const cap = maxStep(c, b, false);
    if (levels[c].step > cap) levels[c] = level(c, cap);
  }
  return levels;
}

/** Keeps levels within what the equipment allows (used when equipment changes; progress is kept otherwise). */
export function capLevels(levels: Levels, b: Baseline, pro: boolean): Levels {
  const out = structuredClone(levels);
  for (const c of CHAINS) {
    const cap = maxStep(c, b, pro);
    if (out[c].step > cap) out[c] = level(c, cap);
  }
  return out;
}

/** Fills chains added after a profile was created (e.g. legs) from its baseline. */
export function withAllChains(levels: Partial<Levels>, b: Baseline): Levels {
  return { ...startingLevels(b), ...levels };
}

export interface LoggedItem {
  chain: Chain;
  sets: number;
  target: number;
  reps: number[];
}

/** Applies one session's effort to the levels. Returns new levels and coach notes for next time. */
export function progress(levels: Levels, done: LoggedItem[], effort: Effort, b: Baseline, pro: boolean) {
  const next = structuredClone(levels);
  const notes: string[] = [];
  for (const item of done) {
    const lv = next[item.chain];
    const ex = exerciseFor(item.chain, lv.step, b);
    const ratio = item.reps.reduce((a, r) => a + r, 0) / (item.sets * item.target);
    const bump = ex.unit === "s" ? 5 : 1;
    const unit = ex.unit === "s" ? "s" : " reps";
    if (effort === "hard") {
      lv.easy = 0;
      if (ratio < 0.8 && lv.step > 1) {
        next[item.chain] = level(item.chain, lv.step - 1);
        notes.push(`${ex.name} was too much. Back to ${exerciseFor(item.chain, lv.step - 1, b).name} to build it up.`);
      } else notes.push(`${ex.name}: same target, ${lv.target}${unit}. Own it first.`);
      continue;
    }
    if (ratio < 1) {
      notes.push(`${ex.name}: same target, ${lv.target}${unit}. Finish every set first.`);
      continue;
    }
    if (effort === "easy") lv.easy += 1;
    if (lv.easy >= 2 && lv.step < maxStep(item.chain, b, pro)) {
      const up = exerciseFor(item.chain, lv.step + 1, b);
      next[item.chain] = level(item.chain, up.step);
      notes.push(`Two easy sessions in a row. Next: ${up.name}.`);
    } else {
      lv.target += bump;
      notes.push(`${ex.name}: ${lv.target}${unit} per set next time.`);
    }
  }
  return { levels: next, notes };
}

export type Tier = "beginner" | "intermediate" | "advanced";
const BIG: Chain[] = ["pull", "push", "legs"];

/** Chains whose skill is the next link (and reachable with the user's equipment). */
export function skillsReady(levels: Levels, b: Baseline): Chain[] {
  return CHAINS.filter((c) => {
    const sk = skillOf(c);
    return sk && levels[c].step === sk.step - 1 && maxStep(c, b, true) >= sk.step;
  });
}

/** Beginner until pull, push and legs all reach link 3; advanced = Pro with a skill unlocked. */
export function tier(levels: Levels, b: Baseline, pro: boolean): Tier {
  if (BIG.some((c) => levels[c].step < 3)) return "beginner";
  return pro && skillsReady(levels, b).length ? "advanced" : "intermediate";
}

/** Upper: legs drop to 2 sets, pull and push +1. Lower: legs +2, pull, push and dip −1. Always 2–5 sets. */
export function focusSets(chain: Chain, sets: number, focus: Focus = "balanced") {
  const delta =
    focus === "upper" ? (chain === "legs" ? 2 - sets : chain === "pull" || chain === "push" ? 1 : 0)
    : focus === "lower" ? (chain === "legs" ? 2 : chain === "dip" || chain === "pull" || chain === "push" ? -1 : 0)
    : 0;
  return Math.min(5, Math.max(2, sets + delta));
}

/**
 * Rule-based weekly plan. Every session is full body: pull, push, dips, legs, then one arm
 * finisher (biceps and triceps alternate). Intermediate adds core; advanced (Pro) opens each
 * session with skill practice, rotating through the skills that are next.
 */
export function rulePlan(b: Baseline, levels: Levels, pro: boolean): PlanDay[] {
  const t = tier(levels, b, pro);
  const sets = b.minutes >= 45 ? 4 : 3;
  const skills = skillsReady(levels, b);
  return Array.from({ length: b.daysPerWeek }, (_, i) => {
    const items: PlanDay["items"] = [];
    if (t === "advanced") items.push({ chain: skills[i % skills.length]!, sets: 3, role: "skill" });
    for (const chain of ["pull", "push", "dip", "legs"] as Chain[]) items.push({ chain, sets: focusSets(chain, sets, b.focus), role: "main" });
    items.push({ chain: i % 2 === 0 ? "biceps" : "triceps", sets: 2, role: "main" });
    if (t !== "beginner") items.push({ chain: "core", sets: 3, role: "main" });
    return { name: "Full body", items };
  });
}

/**
 * The model may only re-balance sets on the rule template (exercises, order and names come from code).
 * Expected shape: {"days":[{"sets":[3,4,3]}]}, one number per item. Returns undefined if unusable.
 */
export function validateAiPlan(raw: unknown, template: PlanDay[]): PlanDay[] | undefined {
  const days = (raw as { days?: unknown })?.days;
  if (!Array.isArray(days) || days.length !== template.length) return undefined;
  const out: PlanDay[] = [];
  for (const [i, day] of template.entries()) {
    const sets = (days[i] as { sets?: unknown })?.sets;
    if (!Array.isArray(sets) || sets.length !== day.items.length) return undefined;
    out.push({
      name: day.name,
      items: day.items.map((it, j) => ({ ...it, sets: Math.min(5, Math.max(2, Math.round(Number(sets[j]) || it.sets))) })),
    });
  }
  return out;
}

/** Training weekdays per days-per-week (0 = Monday). Spread out so muscles get a rest day. */
export const SCHEDULE: Record<number, number[]> = {
  1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5],
};
export const weekdayOf = (d: Date) => (d.getUTCDay() + 6) % 7;

export interface StatusContext {
  /** A plan workout was already saved today: the next session waits for another day. */
  doneToday?: boolean;
  /** Weekday (0 = Monday) the account was created on, when that is this week: earlier sessions aren't "catch-up". */
  signedUpOn?: number | null;
}

/**
 * today = the next session is scheduled today; catch-up = it was due earlier this week; rest = it's due later.
 * Week 1 is special: a session scheduled before the sign-up day is just today's session.
 */
export function sessionStatus(sessions: number, next: number, today: number, ctx: StatusContext = {}) {
  const due = (SCHEDULE[sessions] ?? SCHEDULE[3]!)[next];
  if (due === undefined) return { status: "done" as const, due: null };
  if (ctx.doneToday) return { status: "rest" as const, due };
  const firstWeek = ctx.signedUpOn != null && due < ctx.signedUpOn;
  if (due === today || (firstWeek && due < today)) return { status: "today" as const, due };
  return { status: due < today ? ("catch-up" as const) : ("rest" as const), due };
}

/** Estimated session length in minutes: ~3s per rep or the hold time, plus rest. */
export function estimateMinutes(items: { sets: number; target: number; unit: "reps" | "s"; rest: number }[]) {
  const sec = items.reduce((a, i) => a + i.sets * ((i.unit === "s" ? i.target : i.target * 3) + i.rest), 0);
  return Math.max(5, Math.round(sec / 60));
}

const DAY_MS = 86_400_000;

/** Monday (UTC) of the week containing `d`, as yyyy-mm-dd. */
export function weekStart(d = new Date()) {
  const day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}

export const addWeeks = (week: string, n: number) =>
  new Date(Date.parse(week) + n * 7 * DAY_MS).toISOString().slice(0, 10);

export const weeksBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / (7 * DAY_MS));

/** Consecutive weeks with at least one workout, counting back from this week (or last week if this one is empty). */
export function streak(weeksWithWorkouts: Set<string>, current: string) {
  let w = weeksWithWorkouts.has(current) ? current : addWeeks(current, -1);
  let n = 0;
  while (weeksWithWorkouts.has(w)) {
    n++;
    w = addWeeks(w, -1);
  }
  return n;
}
