// BP-049: swapping an exercise mid-session. A swap replaces an item's exercise from set `from` on. The sets
// the browser sends keep the plan's shape (one array per planned item); the saved workout splits a swapped
// item into what was actually done, so history and totals show the real exercises.
import { HttpError, type User } from "../core/http.js";
import { byId, type Chain } from "./library.js";
import { int, isPro, type Workout } from "./store.js";

export type Swap = { item: number; from: number; exerciseId: string };
type Planned = { exerciseId: string; chain: Chain; sets: number; target: number; unit: string };
type DoneItem = Workout["items"][number];

const MAX_SWAPS = 24;

/**
 * Validates swaps against the planned items. Optional: older pages send none. New skill swaps are Pro (402);
 * `saved` are the session's stored swaps, which stay valid if the user lapses from Pro mid-workout.
 */
export function parseSwaps(raw: unknown, items: Planned[], u: User, saved: Swap[] = []): Swap[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_SWAPS) throw new HttpError(400, "Invalid swaps.", "bad_request");
  const swaps = raw.map((s: Record<string, unknown>) => {
    const item = int(s?.item, 0, items.length - 1, "Swap item");
    const from = int(s?.from, 0, items[item]!.sets - 1, "Swap set");
    const ex = byId.get(String(s?.exerciseId));
    if (!ex) throw new HttpError(400, "Pick a swap from the library.", "bad_request");
    const isSaved = saved.some((p) => p.item === item && p.from === from && p.exerciseId === ex.id);
    if (ex.skill && !isPro(u) && !isSaved) throw new HttpError(402, `${ex.name} is a Pro skill. Go Pro to swap in skills.`, "payment_required");
    return { item, from, exerciseId: ex.id };
  });
  // A later swap of the same item must start at a later set, or the split below would overlap.
  swaps.forEach((s, n) => {
    const prev = swaps.slice(0, n).filter((p) => p.item === s.item).at(-1);
    if (prev && prev.from >= s.from) throw new HttpError(400, "Swaps are out of order.", "bad_request");
  });
  return swaps;
}

export const swappedItems = (swaps: Swap[]) => new Set(swaps.map((s) => s.item));

/**
 * The items as done. An item without swaps is kept as is (even with no sets, like before). A swapped item
 * becomes its parts: the planned exercise for the sets before the first swap, then each swapped-in
 * exercise at its library start target, marked `swappedFor`. Parts with no sets logged are left out.
 */
export function doneItems(items: Planned[], reps: number[][], swaps: Swap[]): DoneItem[] {
  return items.flatMap((it, i) => {
    const own = swaps.filter((s) => s.item === i);
    const planned = { exerciseId: it.exerciseId, chain: it.chain, sets: it.sets, target: it.target, unit: it.unit, reps: reps[i]! };
    if (!own.length) return [planned];
    const cuts = [...own.map((s) => s.from), it.sets];
    const parts: DoneItem[] = [{ ...planned, sets: cuts[0]!, reps: reps[i]!.slice(0, cuts[0]) }];
    own.forEach((s, n) => {
      const ex = byId.get(s.exerciseId)!;
      parts.push({
        exerciseId: ex.id, chain: ex.chain, sets: cuts[n + 1]! - s.from, target: ex.base, unit: ex.unit,
        reps: reps[i]!.slice(s.from, cuts[n + 1]), swappedFor: it.exerciseId,
      });
    });
    return parts.filter((p) => p.reps.length);
  });
}
