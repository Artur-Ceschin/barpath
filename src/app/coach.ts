// Pure coaching logic: starting levels, progression, plans and week math. No I/O.
import { atStep, byId, CHAINS, chainOf, type Chain } from "./library.js";

export const EQUIPMENT = ["pullup-bar", "parallel-bars", "rings", "floor"] as const;
export const GOALS = ["strength", "muscle", "skill"] as const;

export interface Baseline {
  pullups: number;
  pushups: number;
  equipment: (typeof EQUIPMENT)[number][];
  daysPerWeek: number;
  minutes: number;
  goal: (typeof GOALS)[number];
}

export interface Level {
  step: number;
  target: number;
  /** Consecutive "easy" sessions at this step. */
  easy: number;
}
export type Levels = Record<Chain, Level>;

export interface PlanDay {
  name: string;
  items: { chain: Chain; sets: number }[];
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
const hasBar = (b: Baseline) => b.equipment.some((e) => e === "pullup-bar" || e === "rings");

/** Highest step a user may reach in a chain: skills are Pro, bar exercises need a bar. */
export function maxStep(chain: Chain, b: Baseline, pro: boolean) {
  let max = 1;
  for (const e of chainOf(chain)) {
    if ((e.skill && !pro) || (e.needsBar && !hasBar(b))) break;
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
    p === 0 ? level("pull", 1) : p < 5 ? level("pull", 2) : p < 10 ? level("pull", 3, firstTarget(p)) : level("pull", 4);
  const q = b.pushups;
  const push = q < 5 ? level("push", 1) : q < 15 ? level("push", 2, firstTarget(q)) : level("push", 3);
  const core = level("core", q < 5 ? 1 : 2);
  const levels = { pull, push, core };
  // Without a bar, stay on the first link that doesn't need one.
  for (const c of CHAINS) {
    const cap = maxStep(c, b, false);
    if (levels[c].step > cap) levels[c] = level(c, cap);
  }
  return levels;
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
    const ex = atStep(item.chain, lv.step);
    const ratio = item.reps.reduce((a, r) => a + r, 0) / (item.sets * item.target);
    const bump = ex.unit === "s" ? 5 : 1;
    const unit = ex.unit === "s" ? "s" : " reps";
    if (effort === "hard") {
      lv.easy = 0;
      if (ratio < 0.8 && lv.step > 1) {
        next[item.chain] = level(item.chain, lv.step - 1);
        notes.push(`${ex.name} was too much. Back to ${atStep(item.chain, lv.step - 1).name} to build it up.`);
      } else notes.push(`${ex.name}: same target, ${lv.target}${unit}. Own it first.`);
      continue;
    }
    if (ratio < 1) {
      notes.push(`${ex.name}: same target, ${lv.target}${unit}. Finish every set first.`);
      continue;
    }
    if (effort === "easy") lv.easy += 1;
    if (lv.easy >= 2 && lv.step < maxStep(item.chain, b, pro)) {
      const up = atStep(item.chain, lv.step + 1);
      next[item.chain] = level(item.chain, up.step);
      notes.push(`Two easy sessions in a row. Next: ${up.name}.`);
    } else {
      lv.target += bump;
      notes.push(`${ex.name}: ${lv.target}${unit} per set next time.`);
    }
  }
  return { levels: next, notes };
}

const DAY_TEMPLATES: PlanDay["items"][number]["chain"][][] = [
  ["pull", "core"],
  ["push", "core"],
  ["pull", "push", "core"],
];

export function dayName(chains: Chain[]) {
  if (chains.includes("pull") && chains.includes("push")) return "Full body";
  if (chains.includes("pull")) return "Pull day";
  if (chains.includes("push")) return "Push day";
  return "Core day";
}

/** Rule-based weekly plan, used when the AI is unavailable or returns nothing usable. */
export function rulePlan(b: Baseline): PlanDay[] {
  const sets = b.minutes < 30 ? 3 : 4;
  const templates = b.daysPerWeek === 1 ? [DAY_TEMPLATES[2]!] : DAY_TEMPLATES;
  return Array.from({ length: b.daysPerWeek }, (_, i) => {
    const chains = templates[i % templates.length]!;
    return { name: dayName(chains), items: chains.map((chain) => ({ chain, sets: chains.length > 2 ? 3 : sets })) };
  });
}

/**
 * Validates the model's plan: only the user's current library exercises survive, sets are clamped,
 * names come from code (never from the model). Returns undefined if nothing usable is left.
 */
export function validateAiPlan(raw: unknown, allowedIds: Set<string>, days: number): PlanDay[] | undefined {
  const list = (raw as { days?: unknown })?.days;
  if (!Array.isArray(list)) return undefined;
  const out: PlanDay[] = [];
  for (const d of list.slice(0, days)) {
    const items: PlanDay["items"] = [];
    for (const e of Array.isArray(d?.exercises) ? d.exercises : []) {
      const ex = typeof e?.id === "string" && allowedIds.has(e.id) ? byId.get(e.id) : undefined;
      if (!ex || items.some((i) => i.chain === ex.chain)) continue;
      const sets = Math.min(5, Math.max(2, Math.round(Number(e.sets) || 3)));
      items.push({ chain: ex.chain, sets });
    }
    if (items.length) out.push({ name: dayName(items.map((i) => i.chain)), items });
  }
  return out.length === days ? out : undefined;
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
