import { beforeEach, describe, expect, it } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

const arms = {
  name: "Arms after work",
  items: [
    { exerciseId: "dip", sets: 3, target: 8 },
    { exerciseId: "chin-up", sets: 3, target: 6 },
    { exerciseId: "hollow-body-hold", sets: 2, target: 30 },
  ],
};

describe("routines", () => {
  it("require a login", async () => {
    for (const [m, p] of [["GET", "/api/routines"], ["POST", "/api/routines"], ["PUT", "/api/routines/x"], ["DELETE", "/api/routines/x"], ["POST", "/api/routines/x/workouts"]])
      expect((await call(m!, p!, { body: {} })).status).toBe(401);
  });

  it("create, list, edit and delete a routine", async () => {
    const { token } = await signup();
    const c = await call("POST", "/api/routines", { token, body: arms });
    expect(c.status).toBe(201);
    expect(c.body.routine.items[0]).toMatchObject({ exerciseId: "dip", name: "Dip", unit: "reps", sets: 3, target: 8 });
    expect(c.body.routine.items[2]).toMatchObject({ unit: "s", target: 30 });
    expect(c.body.routine.minutes).toBeGreaterThan(5);
    const routineId = c.body.routine.id;

    const list = await call("GET", "/api/routines", { token });
    expect(list.body).toMatchObject({ limit: 1, routines: [{ id: routineId, name: "Arms after work" }] });

    const e = await call("PUT", `/api/routines/${routineId}`, { token, body: { ...arms, name: "Arms" } });
    expect(e.body.routine).toMatchObject({ id: routineId, name: "Arms" });

    expect((await call("DELETE", `/api/routines/${routineId}`, { token })).status).toBe(200);
    expect((await call("GET", "/api/routines", { token })).body.routines).toEqual([]);
  });

  it("validates names, exercises, sets and targets", async () => {
    const { token } = await signup();
    const bad = async (body: unknown) => (await call("POST", "/api/routines", { token, body })).status;
    expect(await bad({ ...arms, name: " " })).toBe(400);
    expect(await bad({ ...arms, name: "x".repeat(41) })).toBe(400);
    expect(await bad({ ...arms, items: [] })).toBe(400);
    expect(await bad({ ...arms, items: Array(13).fill(arms.items[0]) })).toBe(400);
    expect(await bad({ ...arms, items: [{ exerciseId: "burpee", sets: 3, target: 8 }] })).toBe(400);
    expect(await bad({ ...arms, items: [{ exerciseId: "dip", sets: 11, target: 8 }] })).toBe(400);
    expect(await bad({ ...arms, items: [{ exerciseId: "dip", sets: 3, target: 0 }] })).toBe(400);
  });

  it("users cannot see, edit, run or delete each other's routines", async () => {
    const a = await signup();
    const b = await signup();
    const routineId = (await call("POST", "/api/routines", { token: a.token, body: arms })).body.routine.id;
    expect((await call("GET", "/api/routines", { token: b.token })).body.routines).toEqual([]);
    expect((await call("PUT", `/api/routines/${routineId}`, { token: b.token, body: arms })).status).toBe(404);
    expect((await call("DELETE", `/api/routines/${routineId}`, { token: b.token })).status).toBe(404);
    expect((await call("POST", `/api/routines/${routineId}/workouts`, { token: b.token, body: { sets: [[8], [6], [30]], effort: "ok" } })).status).toBe(404);
  });

  it("Free: one routine and no skills (402); Pro: unlimited with skills", async () => {
    const { token, user } = await signup();
    expect((await call("POST", "/api/routines", { token, body: arms })).status).toBe(201);
    const second = await call("POST", "/api/routines", { token, body: { ...arms, name: "Second" } });
    expect(second.status).toBe(402);
    expect(second.body.error).toBe("payment_required");
    const skill = { name: "Lever day", items: [{ exerciseId: "tuck-front-lever", sets: 3, target: 10 }] };
    expect((await call("POST", "/api/routines", { token, body: skill })).status).toBe(402);

    await setPlan(user.id, "pro");
    expect((await call("POST", "/api/routines", { token, body: { ...arms, name: "Second" } })).status).toBe(201);
    expect((await call("POST", "/api/routines", { token, body: skill })).status).toBe(201);
    expect((await call("GET", "/api/routines", { token })).body).toMatchObject({ limit: null });
  });

  it("a routine workout is logged for stats but doesn't advance the weekly plan", async () => {
    const { token } = await signup();
    const before = (await call("GET", "/api/today", { token })).body;
    const routineId = (await call("POST", "/api/routines", { token, body: arms })).body.routine.id;
    const w = await call("POST", `/api/routines/${routineId}/workouts`, { token, body: { sets: [[8, 8, 7], [6, 5], []], effort: "ok", durationSec: 900 } });
    expect(w.status).toBe(201);
    expect(w.body.workout).toMatchObject({ name: "Arms after work", sets: 5, reps: 34, held: 0, durationSec: 900 });

    const after = (await call("GET", "/api/today", { token })).body;
    expect(after.dayIndex).toBe(before.dayIndex);
    expect(after.stats.total).toBe(1);
    expect(after.stats.streak).toBe(1);

    const bad = (sets: unknown) => call("POST", `/api/routines/${routineId}/workouts`, { token, body: { sets, effort: "ok" } });
    expect((await bad([[8]])).status).toBe(400);
    expect((await bad([[8, 8, 8, 8], [], []])).status).toBe(400);
    expect((await bad([[], [], []])).status).toBe(400);
  });
});

describe("this week", () => {
  it("today's schedule lists every session with its exercises", async () => {
    const { token } = await signup();
    const t = (await call("GET", "/api/today", { token })).body;
    expect(t.schedule).toHaveLength(3);
    expect(t.schedule[0]).toMatchObject({ name: "Full body", done: false, minutes: expect.any(Number) });
    expect(t.schedule[0].items.map((i: { exerciseId: string }) => i.exerciseId)).toEqual(t.day.items.map((i: { exerciseId: string }) => i.exerciseId));
    expect(t.schedule[1].items.at(-1)).toMatchObject({ exerciseId: "bench-triceps-extension", sets: 2 });
  });
});
