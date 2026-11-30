import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { db } from "../src/core/db.js";
import { progress, rulePlan, startingLevels, streak, validateAiPlan, weekStart, addWeeks, DEFAULT_BASELINE } from "../src/app/coach.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);
afterEach(() => {
  delete process.env.AI_STUB_RESPONSE;
});

const baseline = { pullups: 3, pushups: 10, equipment: ["pullup-bar", "floor"], daysPerWeek: 3, minutes: 30, goal: "strength" };

/** Ticks every set of today's workout at its target and saves it. */
async function finishToday(token: string, effort = "ok") {
  const today = (await call("GET", "/api/today", { token })).body;
  const sets = today.day.items.map((i: { sets: number; target: number }) => Array(i.sets).fill(i.target));
  return call("POST", "/api/workouts", { token, body: { day: today.dayIndex, sets, effort, durationSec: 1800 } });
}

describe("auth", () => {
  it("every app route requires a login", async () => {
    for (const [m, p] of [["GET", "/api/today"], ["PUT", "/api/baseline"], ["POST", "/api/plan"], ["POST", "/api/workouts"], ["GET", "/api/history"], ["PUT", "/api/session"]])
      expect((await call(m!, p!, { body: {} })).status).toBe(401);
  });
});

describe("baseline", () => {
  it("sets the starting level from max reps", async () => {
    const { token } = await signup();
    const r = await call("PUT", "/api/baseline", { token, body: { ...baseline, pullups: 7, pushups: 20 } });
    expect(r.status).toBe(200);
    const byChain = Object.fromEntries(r.body.levels.map((l: any) => [l.chain, l]));
    expect(byChain.pull).toMatchObject({ exercise: "Pull-up", target: 4 }); // 60% of 7
    expect(byChain.push.exercise).toBe("Diamond push-up");
  });

  it("starts at australian rows with zero pull-ups, and without a bar stays there", async () => {
    expect(startingLevels({ ...DEFAULT_BASELINE, pullups: 0 }).pull.step).toBe(1);
    expect(startingLevels({ ...DEFAULT_BASELINE, pullups: 8, equipment: ["floor"] }).pull.step).toBe(1);
  });

  it("rejects bad input with a clear message", async () => {
    const { token } = await signup();
    const bad = await call("PUT", "/api/baseline", { token, body: { ...baseline, pullups: -1 } });
    expect(bad.status).toBe(400);
    expect(bad.body.message).toMatch(/Pull-ups/);
    expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, equipment: ["kettlebell"] } })).status).toBe(400);
    expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, goal: "cardio" } })).status).toBe(400);
  });
});

describe("today", () => {
  it("builds a beginner plan on first visit", async () => {
    const { token } = await signup();
    const r = await call("GET", "/api/today", { token });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ plan: "free", assumedBaseline: true, dayIndex: 0, week: { number: 1, days: 3 } });
    expect(r.body.day.name).toBe("Pull day");
    expect(r.body.day.items[0]).toMatchObject({ exerciseId: "australian-row", sets: 4, target: 8, unit: "reps" });
    expect(r.body.chains.map((c: any) => c.step)).toEqual([1, 1, 1]);
    expect(r.body.stats).toMatchObject({ streak: 0, total: 0, lastWeeks: [false, false, false, false] });
  });

  it("uses the AI plan but drops exercises outside the library", async () => {
    process.env.AI_STUB_RESPONSE = JSON.stringify({
      days: [
        { exercises: [{ id: "australian-row", sets: 9 }, { id: "burpee", sets: 3 }] },
        { exercises: [{ id: "incline-pushup", sets: 3 }, { id: "dead-bug", sets: 2 }] },
        { exercises: [{ id: "muscle-up", sets: 3 }, { id: "dead-bug", sets: 3 }] },
      ],
    });
    const { token } = await signup();
    const day = (await call("GET", "/api/today", { token })).body.day;
    expect(day.name).toBe("Pull day");
    expect(day.items).toEqual([expect.objectContaining({ exerciseId: "australian-row", sets: 5 })]);
  });
});

describe("workouts", () => {
  it("saves the workout, tracks activation and moves to the next day", async () => {
    const { token, user } = await signup();
    const r = await finishToday(token);
    expect(r.status).toBe(201);
    expect(r.body.workout).toMatchObject({ name: "Pull day", sets: 8, effort: "ok" });
    expect(r.body.next.length).toBeGreaterThan(0);
    expect(await db().get(`USER#${user.id}`, "FIRST#workout_completed")).toBeTruthy();
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.dayIndex).toBe(1);
    expect(today.day.name).toBe("Push day");
    expect(today.stats).toMatchObject({ streak: 1, total: 1, thisWeek: 1 });
  });

  it("rejects replays, empty sessions and bad ratings", async () => {
    const { token } = await signup();
    const today = (await call("GET", "/api/today", { token })).body;
    const empty = today.day.items.map(() => []);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: empty, effort: "ok" } })).status).toBe(400);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[8]], effort: "brutal" } })).status).toBe(400);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[1, 1, 1, 1, 1], []], effort: "ok" } })).status).toBe(400);
    expect((await finishToday(token)).status).toBe(201);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[8]], effort: "ok" } })).status).toBe(409);
  });

  it("closes the week after the last planned day", async () => {
    const { token } = await signup();
    for (let i = 0; i < 3; i++) expect((await finishToday(token)).status).toBe(201);
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.day).toBeNull();
    expect(today.dayIndex).toBe(3);
  });

  it("users never see each other's workouts", async () => {
    const a = await signup();
    const b = await signup();
    await finishToday(a.token);
    await setPlan(b.user.id, "pro");
    expect((await call("GET", "/api/history", { token: b.token })).body.workouts).toHaveLength(0);
    expect((await call("GET", "/api/today", { token: b.token })).body.stats.total).toBe(0);
  });
});

describe("session progress", () => {
  it("saves sets so the session resumes, and clears them on finish", async () => {
    const { token, user } = await signup();
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.progress).toBeNull();
    const first = await call("PUT", "/api/session", { token, body: { day: 0, sets: [[8, 7], []] } });
    expect(first.status).toBe(200);
    const again = await call("PUT", "/api/session", { token, body: { day: 0, sets: [[8, 7, 8], []] } });
    expect(again.body.startedAt).toBe(first.body.startedAt); // start time survives later saves
    const resumed = (await call("GET", "/api/today", { token })).body.progress;
    expect(resumed.sets).toEqual([[8, 7, 8], []]);
    const item = await db().get(`USER#${user.id}`, `SESSION#${today.week.start}#0`);
    expect(item!.ttl).toBeGreaterThan(Date.now() / 1000);

    const done = await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[8, 7, 8], [20]], effort: "ok" } });
    expect(done.body.workout).toMatchObject({ reps: 43, held: 0, sets: 4 });
    expect(await db().get(`USER#${user.id}`, `SESSION#${today.week.start}#0`)).toBeUndefined();
  });

  it("rejects bad shapes and stale days, and stays private", async () => {
    const a = await signup();
    const b = await signup();
    await call("GET", "/api/today", { token: a.token });
    expect((await call("PUT", "/api/session", { token: a.token, body: { day: 0, sets: [[1, 1, 1, 1, 1], []] } })).status).toBe(400);
    expect((await call("PUT", "/api/session", { token: a.token, body: { day: 2, sets: [[], []] } })).status).toBe(409);
    await call("PUT", "/api/session", { token: a.token, body: { day: 0, sets: [[8], []] } });
    expect((await call("GET", "/api/today", { token: b.token })).body.progress).toBeNull();
  });
});

describe("progression", () => {
  it("Pro moves up the chain after two easy sessions, in this week's plan", async () => {
    const { token, user } = await signup();
    await setPlan(user.id, "pro");
    await finishToday(token, "easy"); // Pull day: australian row 8 → 9
    await finishToday(token, "easy"); // Push day
    const r = await finishToday(token, "easy"); // Full body: second easy on pull → next link
    expect(r.body.next).toContain("Two easy sessions in a row. Next: Negative pull-up.");
    const chains = (await call("GET", "/api/today", { token })).body.chains;
    expect(chains[0]).toMatchObject({ exercise: "Negative pull-up", step: 2 });
  });

  it("Free keeps this week's plan as generated", async () => {
    const { token } = await signup();
    const r = await finishToday(token, "easy");
    expect(r.body.next).toContain("Free plan: these changes land in next week's plan.");
    // Full body (day 3) still shows the week's original target.
    await finishToday(token);
    const day = (await call("GET", "/api/today", { token })).body.day;
    expect(day.items[0]).toMatchObject({ exerciseId: "australian-row", target: 8 });
  });

  it("hard with missed reps steps back; hard with full sets holds", () => {
    const levels = { ...startingLevels(DEFAULT_BASELINE), pull: { step: 2, target: 5, easy: 1 } };
    const missed = progress(levels, [{ chain: "pull", sets: 4, target: 5, reps: [5, 3, 2] }], "hard", DEFAULT_BASELINE, false);
    expect(missed.levels.pull).toEqual({ step: 1, target: 8, easy: 0 });
    const held = progress(levels, [{ chain: "pull", sets: 4, target: 5, reps: [5, 5, 5, 5] }], "hard", DEFAULT_BASELINE, false);
    expect(held.levels.pull).toEqual({ step: 2, target: 5, easy: 0 });
  });

  it("Free never reaches skill links", () => {
    const levels = { ...startingLevels(DEFAULT_BASELINE), pull: { step: 4, target: 5, easy: 1 } };
    const item = [{ chain: "pull" as const, sets: 4, target: 5, reps: [5, 5, 5, 5] }];
    expect(progress(levels, item, "easy", DEFAULT_BASELINE, false).levels.pull.step).toBe(4);
    expect(progress(levels, item, "easy", DEFAULT_BASELINE, true).levels.pull.step).toBe(5);
  });
});

describe("free vs pro", () => {
  it("Free gets one plan generation per week; Pro can rebuild", async () => {
    const { token, user } = await signup();
    await call("GET", "/api/today", { token });
    const r = await call("POST", "/api/plan", { token });
    expect(r.status).toBe(402);
    expect(r.body.error).toBe("payment_required");
    await setPlan(user.id, "pro");
    expect((await call("POST", "/api/plan", { token })).status).toBe(201);
  });

  it("Free can generate when no plan exists yet this week", async () => {
    const { token } = await signup();
    expect((await call("POST", "/api/plan", { token })).status).toBe(201);
  });

  it("progress history is Pro only", async () => {
    const { token, user } = await signup();
    await finishToday(token);
    expect((await call("GET", "/api/history", { token })).status).toBe(402);
    await setPlan(user.id, "pro");
    const h = await call("GET", "/api/history", { token });
    expect(h.status).toBe(200);
    expect(h.body.workouts[0]).toMatchObject({ name: "Pull day", effort: "ok" });
    expect(h.body.workouts[0].pk).toBeUndefined();
  });

  it("account deletion removes plan, baseline and workouts", async () => {
    const { token, user } = await signup();
    await finishToday(token);
    expect((await call("DELETE", "/api/auth/me", { token })).status).toBe(200);
    expect(await db().query(`USER#${user.id}`)).toHaveLength(0);
  });
});

describe("coach helpers", () => {
  it("rule plan follows days per week", () => {
    expect(rulePlan({ ...DEFAULT_BASELINE, daysPerWeek: 1 }).map((d) => d.name)).toEqual(["Full body"]);
    expect(rulePlan({ ...DEFAULT_BASELINE, daysPerWeek: 4 }).map((d) => d.name)).toEqual(["Pull day", "Push day", "Full body", "Pull day"]);
  });

  it("AI plan with the wrong number of days is rejected", () => {
    expect(validateAiPlan({ days: [{ exercises: [{ id: "pushup", sets: 3 }] }] }, new Set(["pushup"]), 3)).toBeUndefined();
    expect(validateAiPlan("nope", new Set(), 1)).toBeUndefined();
  });

  it("streak counts back from last week when this week is empty", () => {
    const w = weekStart(new Date("2026-12-03T10:00:00Z"));
    expect(w).toBe("2026-11-30");
    expect(streak(new Set([addWeeks(w, -1), addWeeks(w, -2)]), w)).toBe(2);
    expect(streak(new Set([w, addWeeks(w, -2)]), w)).toBe(1);
  });
});
