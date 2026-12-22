// Custom routines: the user's own workouts built from the library, run in the guided session.
// Free: 1 saved routine and no skill exercises. Pro: unlimited, skills included.
// Routine workouts are logged (streak, totals, activation) but never change plan levels.
import { db, id, now, type Item } from "../core/db.js";
import { track } from "../core/events.js";
import { HttpError, json, requireFields, type Router, type User } from "../core/http.js";
import { byId } from "./library.js";
import { int, isPro, localNow, parseEffort, pk, type Workout } from "./store.js";
import { estimateMinutes, weekStart } from "./coach.js";
import { doneItems, parseSwaps } from "./swaps.js";

export const FREE_ROUTINES = 1;
const MAX_ITEMS = 12;

type RoutineItem = { exerciseId: string; sets: number; target: number };
type Routine = Item & { id: string; name: string; items: RoutineItem[]; createdAt: string; updatedAt: string };

const routinesOf = (u: User) => db().query<Routine>(pk(u), { prefix: "ROUTINE#" });

async function routineOf(u: User, routineId: string) {
  const r = await db().get<Routine>(pk(u), `ROUTINE#${routineId}`);
  if (!r) throw new HttpError(404, "Routine not found.", "not_found");
  return r;
}

/** Validates a routine body: a name and 1–12 library exercises. Skills are Pro only (402). */
function parseRoutine(body: unknown, u: User) {
  const b = requireFields(body, { name: "string", items: "array" });
  const name = b.name.trim();
  if (!name || name.length > 40) throw new HttpError(400, "Give the routine a name of up to 40 characters.", "bad_request");
  if (!b.items.length || b.items.length > MAX_ITEMS)
    throw new HttpError(400, `Add between 1 and ${MAX_ITEMS} exercises.`, "bad_request");
  const items = (b.items as Record<string, unknown>[]).map((it): RoutineItem => {
    const ex = byId.get(String(it?.exerciseId));
    if (!ex) throw new HttpError(400, "Pick exercises from the library.", "bad_request");
    if (ex.skill && !isPro(u))
      throw new HttpError(402, `${ex.name} is a Pro skill. Go Pro to add skills to your routines.`, "payment_required");
    return { exerciseId: ex.id, sets: int(it.sets, 1, 10, "Sets"), target: int(it.target, 1, ex.unit === "s" ? 300 : 100, "Target") };
  });
  return { name, items };
}

/** A routine as the browser needs it: each item with the exercise's name, unit, rest and cue, plus minutes. */
function view({ pk: _p, sk: _s, ...r }: Routine) {
  const items = r.items.map((it) => {
    const ex = byId.get(it.exerciseId)!;
    return { ...it, name: ex.name, chain: ex.chain, unit: ex.unit, rest: ex.rest, cue: ex.cue, note: ex.note ?? null };
  });
  return { ...r, items, minutes: estimateMinutes(items) };
}

export function registerRoutineRoutes(r: Router) {
  r.get(
    "/api/routines",
    async (req) => {
      const u = req.user!;
      const list = (await routinesOf(u)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return json({ routines: list.map(view), limit: isPro(u) ? null : FREE_ROUTINES });
    },
    "user",
  );

  r.post(
    "/api/routines",
    async (req) => {
      const u = req.user!;
      const parsed = parseRoutine(req.body, u);
      if (!isPro(u) && (await routinesOf(u)).length >= FREE_ROUTINES)
        throw new HttpError(402, "Free includes one routine. Go Pro for as many as you want.", "payment_required");
      const routineId = id();
      const at = now();
      const routine: Routine = { pk: pk(u), sk: `ROUTINE#${routineId}`, id: routineId, ...parsed, createdAt: at, updatedAt: at };
      await db().put(routine);
      return json({ routine: view(routine) }, 201);
    },
    "user",
  );

  r.put(
    "/api/routines/:id",
    async (req) => {
      const u = req.user!;
      const prev = await routineOf(u, req.params.id!);
      const routine: Routine = { ...prev, ...parseRoutine(req.body, u), updatedAt: now() };
      await db().put(routine);
      return json({ routine: view(routine) });
    },
    "user",
  );

  r.delete(
    "/api/routines/:id",
    async (req) => {
      const u = req.user!;
      await routineOf(u, req.params.id!);
      await db().delete(pk(u), `ROUTINE#${req.params.id}`);
      return json({ deleted: true });
    },
    "user",
  );

  // Finish a routine workout: log it (streak, totals) and track activation. No progression.
  r.post(
    "/api/routines/:id/workouts",
    async (req) => {
      const u = req.user!;
      const body = requireFields(req.body, { sets: "array", effort: "string" });
      const effort = parseEffort(body.effort);
      const durationSec = req.body.durationSec === undefined ? 0 : int(req.body.durationSec, 0, 6 * 3600, "Duration");
      const routine = view(await routineOf(u, req.params.id!));
      if (body.sets.length !== routine.items.length) throw new HttpError(400, "Sets don't match the routine.", "bad_request");
      const reps = routine.items.map((it, i) => {
        const r = body.sets[i];
        if (!Array.isArray(r) || r.length > it.sets) throw new HttpError(400, `Too many sets for ${it.name}.`, "bad_request");
        return r.map((n) => int(n, 0, 999, "Reps"));
      });
      const items = doneItems(routine.items, reps, parseSwaps(req.body.swaps, routine.items, u));
      if (!items.some((i) => i.reps.length)) throw new HttpError(400, "Log at least one set before you finish.", "bad_request");

      const createdAt = now();
      const workout: Workout = {
        pk: pk(u), sk: `WORKOUT#${createdAt}#${id()}`, week: weekStart(localNow(req)), routineId: routine.id,
        name: routine.name, effort, durationSec, createdAt, items,
      };
      await db().put(workout);
      await track("workout_completed", u.id);
      const total = (unit: string) => items.filter((i) => i.unit === unit).reduce((a, i) => a + i.reps.reduce((x, y) => x + y, 0), 0);
      return json({
        workout: { name: routine.name, sets: items.reduce((a, i) => a + i.reps.length, 0), reps: total("reps"), held: total("s"), durationSec, effort },
        next: ["Routines don't change your plan levels. Your weekly plan keeps the progression."],
      }, 201);
    },
    "user",
  );
}
