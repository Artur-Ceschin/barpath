// BP-049: swapping an exercise mid-session (plan workouts, session resume, routines).
import { beforeEach, describe, expect, it } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { db } from "../src/core/db.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

type Item = { exerciseId: string; name: string; sets: number; target: number };
const full = (items: Item[]) => items.map((i) => Array(i.sets).fill(i.target));

async function todayOf(token: string) {
  return (await call("GET", "/api/today", { token })).body as { dayIndex: number; week: { start: string }; day: { items: Item[] } };
}

describe("swap an exercise (BP-049)", () => {
  it("saves the swapped-in sets as their own item and keeps the replaced exercise's level", async () => {
    const { token, user } = await signup();
    const today = await todayOf(token);
    const first = today.day.items[0]!;
    const sets = full(today.day.items);
    sets[0] = [first.target, 9, 9]; // 1 set of the plan's exercise, then 2 of the swap
    const r = await call("POST", "/api/workouts", {
      token, body: { day: today.dayIndex, sets, effort: "easy", swaps: [{ item: 0, from: 1, exerciseId: "pushup" }] },
    });
    expect(r.status).toBe(201);
    expect(r.body.next).toContain(`${first.name}: swapped this time, so its level stays.`);
    expect(r.body.next.some((n: string) => n.startsWith(`${first.name}: `) && n.includes("next time"))).toBe(false);

    const [w] = await db().query<any>(`USER#${user.id}`, { prefix: "WORKOUT#" });
    expect(w.items.slice(0, 2)).toEqual([
      expect.objectContaining({ exerciseId: first.exerciseId, sets: 1, reps: [first.target] }),
      expect.objectContaining({ exerciseId: "pushup", chain: "push", sets: 2, target: 8, reps: [9, 9], swappedFor: first.exerciseId }),
    ]);
    expect(w.items).toHaveLength(today.day.items.length + 1);
  });

  it("drops the planned exercise when it was swapped before its first set", async () => {
    const { token, user } = await signup();
    const today = await todayOf(token);
    const sets = full(today.day.items);
    const r = await call("POST", "/api/workouts", {
      token, body: { day: today.dayIndex, sets, effort: "hard", swaps: [{ item: 0, from: 0, exerciseId: "negative-pullup" }] },
    });
    expect(r.status).toBe(201);
    const [w] = await db().query<any>(`USER#${user.id}`, { prefix: "WORKOUT#" });
    expect(w.items[0]).toMatchObject({ exerciseId: "negative-pullup", swappedFor: today.day.items[0]!.exerciseId });
    expect(w.items).toHaveLength(today.day.items.length);
    // "hard" with a short session would step a chain down; a swapped item must not.
    expect((await todayOf(token)).day.items[0]!.exerciseId).toBe(today.day.items[0]!.exerciseId);
  });

  it("keeps swaps in the session progress so a resumed workout shows them", async () => {
    const { token } = await signup();
    const today = await todayOf(token);
    const empty = today.day.items.map(() => []);
    const swaps = [{ item: 1, from: 0, exerciseId: "pushup" }];
    expect((await call("PUT", "/api/session", { token, body: { day: 0, sets: empty, swaps } })).body.swaps).toEqual(swaps);
    expect((await call("GET", "/api/today", { token })).body.progress.swaps).toEqual(swaps);
    await call("PUT", "/api/session", { token, body: { day: 0, sets: empty } }); // an older page sends none
    expect((await call("GET", "/api/today", { token })).body.progress.swaps).toEqual([]);
  });

  it("rejects bad swaps, and skills are Pro", async () => {
    const { token, user } = await signup();
    const today = await todayOf(token);
    const body = (swaps: unknown) => ({ day: 0, sets: today.day.items.map(() => []), swaps });
    const put = (swaps: unknown) => call("PUT", "/api/session", { token, body: body(swaps) });
    const sets = today.day.items[0]!.sets;
    expect((await put("pushup")).status).toBe(400);
    expect((await put([{ item: 99, from: 0, exerciseId: "pushup" }])).status).toBe(400);
    expect((await put([{ item: 0, from: sets, exerciseId: "pushup" }])).status).toBe(400); // no set left to swap
    expect((await put([{ item: 0, from: 0, exerciseId: "nope" }])).status).toBe(400);
    expect((await put([{ item: 0, from: 1, exerciseId: "pushup" }, { item: 0, from: 1, exerciseId: "chin-up" }])).status).toBe(400);
    expect((await put([{ item: 0, from: 0, exerciseId: "muscle-up" }])).status).toBe(402);
    await setPlan(user.id, "pro");
    expect((await put([{ item: 0, from: 0, exerciseId: "muscle-up" }])).status).toBe(200);
  });

  it("keeps a skill swap saved while Pro after the user lapses, but not a new one", async () => {
    const { token, user } = await signup();
    const today = await todayOf(token);
    const swaps = [{ item: 0, from: 0, exerciseId: "muscle-up" }];
    await setPlan(user.id, "pro");
    await call("PUT", "/api/session", { token, body: { day: 0, sets: today.day.items.map(() => []), swaps } });
    await setPlan(user.id, "free");
    const sets = full(today.day.items);
    expect((await call("PUT", "/api/session", { token, body: { day: 0, sets: today.day.items.map(() => []), swaps } })).status).toBe(200);
    const other = [{ item: 1, from: 0, exerciseId: "muscle-up" }];
    expect((await call("PUT", "/api/session", { token, body: { day: 0, sets, swaps: other } })).status).toBe(402);
    expect((await call("POST", "/api/workouts", { token, body: { day: today.dayIndex, sets, effort: "ok", swaps } })).status).toBe(201);
  });

  it("splits a swapped routine item the same way", async () => {
    const { token, user } = await signup();
    const routine = (await call("POST", "/api/routines", { token, body: { name: "Arms", items: [{ exerciseId: "pushup", sets: 3, target: 10 }] } })).body.routine;
    const r = await call("POST", `/api/routines/${routine.id}/workouts`, {
      token, body: { sets: [[10, 6, 6]], effort: "ok", swaps: [{ item: 0, from: 1, exerciseId: "incline-pushup" }] },
    });
    expect(r.status).toBe(201);
    expect(r.body.workout).toMatchObject({ sets: 3, reps: 22 });
    const [w] = await db().query<any>(`USER#${user.id}`, { prefix: "WORKOUT#" });
    expect(w.items.map((i: any) => [i.exerciseId, i.reps])).toEqual([["pushup", [10]], ["incline-pushup", [6, 6]]]);
  });
});
