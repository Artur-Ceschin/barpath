// Small helpers shared by the route files (routes.ts, routines.ts, goals.ts): keys, plan checks, input parsing, local time.
import { db, type Item } from "../core/db.js";
import { HttpError, type Req, type User } from "../core/http.js";
import { DEFAULT_BASELINE, startingLevels, weekStart, withAllChains, type Baseline, type Effort, type Levels } from "./coach.js";
import type { Chain } from "./library.js";

export type Workout = Item & {
  week: string;
  /** Plan day index; absent for a custom routine workout. */
  day?: number;
  /** Set when the workout came from a custom routine (it doesn't advance the weekly plan). */
  routineId?: string;
  name: string; effort: Effort; durationSec: number; createdAt: string;
  items: {
    exerciseId: string; chain: Chain; sets: number; target: number; unit: string; reps: number[];
    /** BP-049: swapped in mid-session for this planned exercise (never counts for progression). */
    swappedFor?: string;
  }[];
};

export const pk = (u: User) => `USER#${u.id}`;
export const isPro = (u: User) => u.plan === "pro";

export type Profile = Item & { baseline: Baseline; levels: Levels; assumed: boolean; firstWeek: string }

export async function getProfile(u: User, t: Date): Promise<Profile> {
  const p = await db().get<Profile>(pk(u), "BASELINE");
  if (p) return { ...p, levels: withAllChains(p.levels, p.baseline) };
  // The baseline screen isn't built yet: start everyone as a beginner until they submit one.
  const fresh: Profile = {
    pk: pk(u), sk: "BASELINE", baseline: DEFAULT_BASELINE, levels: startingLevels(DEFAULT_BASELINE),
    assumed: true, firstWeek: weekStart(t),
  };
  await db().put(fresh);
  return fresh;
}

export const workoutsOf = (u: User) => db().query<Workout>(pk(u), { prefix: "WORKOUT#", newestFirst: true });
/** This week's plan sessions (routine workouts count for streaks, not for the plan). */
export const planWorkouts = (workouts: Workout[], week: string) => workouts.filter((w) => w.week === week && !w.routineId);

/**
 * The user's local time, so weeks start on *their* Monday and "today" is *their* weekday.
 * The browser sends ?tz=<Date.getTimezoneOffset()>; we shift UTC by it and read UTC fields.
 */
export function localNow(req: Req) {
  const tz = Number(req.query.tz);
  return new Date(Date.now() - (Number.isInteger(tz) && Math.abs(tz) <= 840 ? tz : 0) * 60_000);
}

export function int(v: unknown, min: number, max: number, field: string) {
  if (!Number.isInteger(v) || (v as number) < min || (v as number) > max)
    throw new HttpError(400, `${field} must be a whole number from ${min} to ${max}.`, "bad_request");
  return v as number;
}

export function parseEffort(raw: unknown): Effort {
  if (!["easy", "ok", "hard"].includes(raw as string)) throw new HttpError(400, "Rate it easy, ok or hard.", "bad_request");
  return raw as Effort;
}
