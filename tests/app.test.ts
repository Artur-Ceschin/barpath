import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { db } from "../src/core/db.js";
import {
  capLevels, exerciseFor, maxStep, progress, rulePlan, sessionStatus, startingLevels, streak, tier, validateAiPlan, weekStart, withAllChains, addWeeks, DEFAULT_BASELINE,
} from "../src/app/coach.js";
import { figureFor } from "../src/app/figures.js";
import { LIBRARY } from "../src/app/library.js";
import pkg from "../package.json";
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

  it("returns every chain with its exercise, target and unit, and the plan follows the answers", async () => {
    const { token } = await signup();
    const r = await call("PUT", "/api/baseline", { token, body: { ...baseline, pullups: 7, equipment: ["pullup-bar", "rings", "floor"], daysPerWeek: 4 } });
    expect(r.body.levels).toHaveLength(7);
    expect(r.body.levels[0]).toMatchObject({ chain: expect.any(String), label: expect.any(String), exercise: expect.any(String), target: expect.any(Number), unit: expect.stringMatching(/^(reps|s)$/) });
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today).toMatchObject({ assumedBaseline: false, equipment: ["pullup-bar", "rings", "floor"], week: { days: 4 } });
    expect(today.chains.find((c: any) => c.chain === "pull").exercise).toBe(r.body.levels.find((l: any) => l.chain === "pull").exercise);
  });

  it("rebuilds this week's plan when the answers arrive after Today was opened (the sign-up flow order)", async () => {
    const { token } = await signup();
    expect((await call("GET", "/api/today", { token })).body.week.days).toBe(3); // default baseline
    await call("PUT", "/api/baseline", { token, body: { ...baseline, pullups: 3, equipment: ["pullup-bar", "parallel-bars", "floor"], daysPerWeek: 4 } });
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.week.days).toBe(4);
    const pull = today.day.items.find((i: any) => i.chain === "pull");
    expect(pull.name).toBe(today.chains.find((c: any) => c.chain === "pull").exercise);
  });

  it("keeps this week's plan once a workout is logged", async () => {
    const { token } = await signup();
    await finishToday(token);
    await call("PUT", "/api/baseline", { token, body: { ...baseline, daysPerWeek: 5 } });
    expect((await call("GET", "/api/today", { token })).body.week.days).toBe(3);
  });

  it("rejects out-of-range numbers (limits the sign-up flow relies on)", async () => {
    const { token } = await signup();
    for (const patch of [{ pullups: 101 }, { pushups: 201 }, { minutes: 5 }, { daysPerWeek: 9 }])
      expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, ...patch } })).status).toBe(400);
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
    expect(r.body.tier).toBe("beginner");
    expect(r.body.day.name).toBe("Full body");
    // Beginners: full body every session, pull + push + legs.
    expect(r.body.day.items.map((i: any) => i.exerciseId)).toEqual(["australian-row", "incline-pushup", "bench-dip", "assisted-squat", "bodyweight-curl"]);
    expect(r.body.day.items[0]).toMatchObject({ sets: 3, target: 8, unit: "reps", role: "main" });
    expect(r.body.chains.map((c: any) => c.step)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    expect(r.body.schedule.map((d: any) => d.weekday)).toEqual([0, 2, 4]); // Mon, Wed, Fri
    expect(r.body.stats).toMatchObject({ streak: 0, total: 0, lastWeeks: [false, false, false, false] });
  });

  it("lets the AI re-balance sets (clamped 2-5) but never change the exercises", async () => {
    process.env.AI_STUB_RESPONSE = JSON.stringify({ days: [{ sets: [9, 1, 4, 3, 2] }, { sets: [3, 3, 3, 3, 2] }, { sets: [3, 3, 3, 3, 2] }] });
    const { token } = await signup();
    const day = (await call("GET", "/api/today", { token })).body.day;
    expect(day.items.map((i: any) => [i.exerciseId, i.sets]).slice(0, 3)).toEqual([["australian-row", 5], ["incline-pushup", 2], ["bench-dip", 4]]);
  });

  it("falls back to the rule plan when the AI shape is wrong", async () => {
    process.env.AI_STUB_RESPONSE = JSON.stringify({ days: [{ exercises: [{ id: "burpee", sets: 3 }] }] });
    const { token } = await signup();
    const day = (await call("GET", "/api/today", { token })).body.day;
    expect(day.items.map((i: any) => i.sets)).toEqual([3, 3, 3, 3, 2]);
  });

  it("fills the legs chain for profiles saved before it existed", async () => {
    const { token, user } = await signup();
    const old = startingLevels(DEFAULT_BASELINE) as any;
    delete old.legs;
    await db().put({ pk: `USER#${user.id}`, sk: "BASELINE", baseline: DEFAULT_BASELINE, levels: old, assumed: true, firstWeek: weekStart() });
    const r = await call("GET", "/api/today", { token });
    expect(r.status).toBe(200);
    expect(r.body.day.items[3].exerciseId).toBe("assisted-squat");
  });
});

describe("workouts", () => {
  it("saves the workout, tracks activation and moves to the next day", async () => {
    const { token, user } = await signup();
    const r = await finishToday(token);
    expect(r.status).toBe(201);
    expect(r.body.workout).toMatchObject({ name: "Full body", sets: 14, effort: "ok" });
    expect(r.body.next.length).toBeGreaterThan(0);
    expect(await db().get(`USER#${user.id}`, "FIRST#workout_completed")).toBeTruthy();
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.dayIndex).toBe(1);
    expect(today.day.name).toBe("Full body");
    expect(today.schedule.map((d: any) => d.done)).toEqual([true, false, false]);
    expect(today.stats).toMatchObject({ streak: 1, total: 1, thisWeek: 1 });
  });

  it("rejects replays, empty sessions and bad ratings", async () => {
    const { token } = await signup();
    const today = (await call("GET", "/api/today", { token })).body;
    const empty = today.day.items.map(() => []);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: empty, effort: "ok" } })).status).toBe(400);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[8]], effort: "brutal" } })).status).toBe(400);
    expect((await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[1, 1, 1, 1, 1], [], [], [], []], effort: "ok" } })).status).toBe(400);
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
    const first = await call("PUT", "/api/session", { token, body: { day: 0, sets: [[8, 7], [], [], [], []] } });
    expect(first.status).toBe(200);
    const again = await call("PUT", "/api/session", { token, body: { day: 0, sets: [[8, 7, 8], [], [], [], []] } });
    expect(again.body.startedAt).toBe(first.body.startedAt); // start time survives later saves
    const resumed = (await call("GET", "/api/today", { token })).body.progress;
    expect(resumed.sets).toEqual([[8, 7, 8], [], [], [], []]);
    const item = await db().get(`USER#${user.id}`, `SESSION#${today.week.start}#0`);
    expect(item!.ttl).toBeGreaterThan(Date.now() / 1000);

    const done = await call("POST", "/api/workouts", { token, body: { day: 0, sets: [[8, 7, 8], [8], [], [], []], effort: "ok" } });
    expect(done.body.workout).toMatchObject({ reps: 31, held: 0, sets: 4 });
    expect(await db().get(`USER#${user.id}`, `SESSION#${today.week.start}#0`)).toBeUndefined();
  });

  it("rejects bad shapes and stale days, and stays private", async () => {
    const a = await signup();
    const b = await signup();
    await call("GET", "/api/today", { token: a.token });
    expect((await call("PUT", "/api/session", { token: a.token, body: { day: 0, sets: [[1, 1, 1, 1, 1], [], [], [], []] } })).status).toBe(400);
    expect((await call("PUT", "/api/session", { token: a.token, body: { day: 2, sets: [[], [], [], [], []] } })).status).toBe(409);
    await call("PUT", "/api/session", { token: a.token, body: { day: 0, sets: [[8], [], [], [], []] } });
    expect((await call("GET", "/api/today", { token: b.token })).body.progress).toBeNull();
  });
});

describe("progression", () => {
  it("Pro moves up the chain after two easy sessions, in this week's plan", async () => {
    const { token, user } = await signup();
    await setPlan(user.id, "pro");
    await finishToday(token, "easy"); // every chain: target +1
    const r = await finishToday(token, "easy"); // second easy session → next link
    expect(r.body.next).toContain("Two easy sessions in a row. Next: Negative pull-up.");
    expect(r.body.next).toContain("Two easy sessions in a row. Next: Squat.");
    const chains = (await call("GET", "/api/today", { token })).body.chains;
    expect(chains[0]).toMatchObject({ exercise: "Negative pull-up", step: 2 });
  });

  it("Free keeps this week's plan as generated", async () => {
    const { token } = await signup();
    const r = await finishToday(token, "easy");
    expect(r.body.next).toContain("Free plan: these changes land in next week's plan.");
    // The next session still shows the week's original target.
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
    const levels = { ...startingLevels(DEFAULT_BASELINE), pull: { step: 5, target: 5, easy: 1 } };
    const item = [{ chain: "pull" as const, sets: 4, target: 5, reps: [5, 5, 5, 5] }];
    expect(progress(levels, item, "easy", DEFAULT_BASELINE, false).levels.pull.step).toBe(5);
    expect(progress(levels, item, "easy", DEFAULT_BASELINE, true).levels.pull.step).toBe(6);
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
    expect(h.body.workouts[0]).toMatchObject({ name: "Full body", effort: "ok" });
    expect(h.body.workouts[0].pk).toBeUndefined();
    expect(h.body.hasMore).toBe(false);
  });

  it("history pages past 200 workouts, newest first, to the oldest one", async () => {
    const { token, user } = await signup();
    await setPlan(user.id, "pro");
    for (let i = 0; i < 260; i++) {
      // Pairs share a millisecond so a page boundary can fall between them.
      const createdAt = new Date(Date.UTC(2026, 0, 1) + Math.floor(i / 2) * 60_000).toISOString();
      await db().put({ pk: `USER#${user.id}`, sk: `WORKOUT#${createdAt}#w${i}`, name: `W${i}`, createdAt });
    }
    const seen: string[] = [];
    let path = "/api/history";
    for (let guard = 0; guard < 10; guard++) {
      const r = await call("GET", path, { token });
      expect(r.status).toBe(200);
      seen.push(...r.body.workouts.map((w: { name: string }) => w.name));
      if (!r.body.hasMore) break;
      path = `/api/history?before=${encodeURIComponent(r.body.next)}`;
    }
    expect(seen).toHaveLength(260);
    expect(seen[0]).toBe("W259");
    expect(seen.at(-1)).toBe("W0");
    expect(new Set(seen).size).toBe(260);
    expect((await call("GET", "/api/history?before=nope", { token })).status).toBe(400);
  });

  it("account deletion removes plan, baseline and workouts", async () => {
    const { token, user } = await signup();
    await finishToday(token);
    expect((await call("DELETE", "/api/auth/me", { token })).status).toBe(200);
    expect(await db().query(`USER#${user.id}`)).toHaveLength(0);
  });
});

describe("coach helpers", () => {
  const L = (step: number) => ({ step, target: 5, easy: 0 });
  const lv = (pull: number, push: number, legs: number, core = 2) => ({
    pull: L(pull), push: L(push), dip: L(1), legs: L(legs), biceps: L(1), triceps: L(1), core: L(core),
  });

  it("every session is full body with dips and an alternating arm finisher; intermediate adds core", () => {
    const beginner = rulePlan({ ...DEFAULT_BASELINE, daysPerWeek: 2 }, lv(3, 3, 2), false);
    expect(beginner.map((d) => d.items.map((i) => i.chain))).toEqual([
      ["pull", "push", "dip", "legs", "biceps"], ["pull", "push", "dip", "legs", "triceps"],
    ]);
    const mid = rulePlan({ ...DEFAULT_BASELINE, daysPerWeek: 2 }, lv(3, 3, 3), false);
    expect(mid[0]!.items.map((i) => i.chain)).toEqual(["pull", "push", "dip", "legs", "biceps", "core"]);
  });

  it("rings swap in ring versions; equipment caps dip and bar links", () => {
    const rings = { ...DEFAULT_BASELINE, equipment: ["rings" as const] };
    expect(exerciseFor("pull", 1, rings).id).toBe("ring-row");
    expect(exerciseFor("dip", 4, rings).id).toBe("ring-dip");
    expect(exerciseFor("dip", 4, DEFAULT_BASELINE).id).toBe("dip");
    expect(maxStep("dip", DEFAULT_BASELINE, false)).toBe(1); // bar + floor: bench dips only
    expect(maxStep("dip", rings, false)).toBe(5);
    expect(maxStep("dip", { ...DEFAULT_BASELINE, equipment: ["parallel-bars"] }, false)).toBe(5);
  });

  it("advanced (Pro, a skill is next) opens with skill practice", () => {
    const b = DEFAULT_BASELINE;
    expect(tier(lv(5, 3, 3), b, false)).toBe("intermediate"); // muscle-up is next, but Free
    expect(tier(lv(5, 4, 3), b, true)).toBe("advanced");
    const plan = rulePlan(b, lv(5, 4, 3), true);
    expect(plan.map((d) => d.items[0])).toEqual([
      { chain: "pull", sets: 3, role: "skill" }, { chain: "push", sets: 3, role: "skill" }, { chain: "pull", sets: 3, role: "skill" },
    ]);
  });

  it("sessions are pinned to weekdays and missed ones can be caught up", () => {
    expect(sessionStatus(3, 0, 0)).toEqual({ status: "today", due: 0 }); // Monday, first session
    expect(sessionStatus(3, 1, 1)).toEqual({ status: "rest", due: 2 }); // Tuesday, next is Wednesday
    expect(sessionStatus(3, 1, 3)).toEqual({ status: "catch-up", due: 2 }); // Thursday, missed Wednesday
    expect(sessionStatus(3, 3, 4)).toEqual({ status: "done", due: null });
  });

  it("a session done today waits for another day; week 1 has no catch-up before the sign-up day", () => {
    expect(sessionStatus(3, 1, 0, { doneToday: true })).toEqual({ status: "rest", due: 2 });
    expect(sessionStatus(3, 1, 3, { doneToday: true })).toEqual({ status: "rest", due: 2 }); // next is already due: still rest
    expect(sessionStatus(3, 0, 3, { signedUpOn: 3 })).toEqual({ status: "today", due: 0 }); // joined Thursday
    expect(sessionStatus(3, 1, 4, { signedUpOn: 3 })).toEqual({ status: "today", due: 2 });
    expect(sessionStatus(3, 1, 4, { signedUpOn: 1 })).toEqual({ status: "catch-up", due: 2 }); // missed after joining
    expect(sessionStatus(3, 0, 3, { signedUpOn: null })).toEqual({ status: "catch-up", due: 0 }); // later weeks
  });

  it("AI sets with the wrong shape are rejected", () => {
    const template = rulePlan(DEFAULT_BASELINE, startingLevels(DEFAULT_BASELINE), false);
    expect(validateAiPlan({ days: [{ sets: [3, 3, 3] }] }, template)).toBeUndefined();
    expect(validateAiPlan({ days: template.map(() => ({ sets: [3] })) }, template)).toBeUndefined();
    expect(validateAiPlan("nope", template)).toBeUndefined();
  });

  it("old profiles get the chains added later", () => {
    const { legs: _l, dip: _d, ...old } = startingLevels(DEFAULT_BASELINE);
    expect(withAllChains(old, DEFAULT_BASELINE).legs.step).toBe(1);
  });

  it("streak counts back from last week when this week is empty", () => {
    const w = weekStart(new Date("2026-12-03T10:00:00Z"));
    expect(w).toBe("2026-11-30");
    expect(streak(new Set([addWeeks(w, -1), addWeeks(w, -2)]), w)).toBe(2);
    expect(streak(new Set([w, addWeeks(w, -2)]), w)).toBe(1);
  });
});

describe("equipment", () => {
  it("adding rings swaps in ring versions and keeps progress", async () => {
    const { token } = await signup();
    await finishToday(token, "easy");
    const r = await call("PUT", "/api/equipment", { token, body: { equipment: ["rings", "floor"] } });
    expect(r.status).toBe(200);
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.day.items[0]).toMatchObject({ exerciseId: "ring-row", target: 8 }); // Free: this week's target
    expect(today.chains[0].exercise).toBe("Ring row");
    expect(today.equipment).toEqual(["rings", "floor"]);
    expect((await call("PUT", "/api/equipment", { token, body: { equipment: ["sofa"] } })).status).toBe(400);
    expect((await call("PUT", "/api/equipment", { body: { equipment: ["rings"] } })).status).toBe(401);
  });

  it("losing the dip station steps dips back to what you can do", () => {
    const b = { ...DEFAULT_BASELINE, equipment: ["floor" as const] };
    const levels = { ...startingLevels(DEFAULT_BASELINE), dip: { step: 4, target: 8, easy: 1 } };
    expect(capLevels(levels, b, false).dip).toEqual({ step: 1, target: 10, easy: 0 });
  });
});

describe("exercise library", () => {
  it("is public and lists every exercise with its animation", async () => {
    const r = await call("GET", "/api/exercises");
    expect(r.status).toBe(200);
    const all = r.body.chains.flatMap((c: any) => c.exercises);
    expect(r.body.chains.map((c: any) => c.chain)).toEqual(["pull", "push", "dip", "legs", "biceps", "triceps", "core"]);
    expect(all).toHaveLength(LIBRARY.filter((e) => !e.variantOf).length);
    expect(all.find((e: any) => e.id === "chin-up")).toMatchObject({ name: "Chin-up", chain: "pull" });
    expect(r.body.variants.find((e: any) => e.id === "ring-dip")).toMatchObject({ variantOf: "dip", figure: expect.any(Object) });
  });

  it("gives every exercise and ring version a how-to guide with one step per figure still", async () => {
    const body = (await call("GET", "/api/exercises")).body;
    for (const e of [...body.chains.flatMap((c: any) => c.exercises), ...body.variants]) {
      expect(e.guide?.muscles, e.id).toHaveLength(2);
      expect(e.guide.steps, e.id).toHaveLength(4);
      expect(e.guide.mistakes.length, e.id).toBeGreaterThan(0);
    }
  });

  it("shows the guide's tempo wherever an exercise has a guide, so the Set screen and the exercise page agree", async () => {
    const body = (await call("GET", "/api/exercises")).body;
    for (const e of [...body.chains.flatMap((c: any) => c.exercises), ...body.variants]) expect(e.tempo, e.id).toBe(e.guide.tempo);
  });

  it("serves the 3D figure bundle as JavaScript", async () => {
    const r = await call("GET", "/_figure.js");
    expect(r.status).toBe(200);
    expect(r.raw).toContain("export{");
  });

  it("serves the share card module as JavaScript", async () => {
    const r = await call("GET", "/_share.js");
    expect(r.status).toBe(200);
    expect(r.raw).toContain("export{");
  });

  it("serves a thumbnail for every exercise and ring version", async () => {
    const r = await call("GET", "/_thumbs.js");
    expect(r.status).toBe(200);
    const thumbs = JSON.parse(r.raw.replace(/^export default /, "").replace(/;$/, ""));
    expect(Object.keys(thumbs).sort()).toEqual(LIBRARY.map((e) => e.id).sort());
    for (const [id, url] of Object.entries(thumbs)) expect(url, id).toMatch(/^data:image\/webp;base64,UklGR/);
  });

  it("animations keep bone lengths fixed in every frame", () => {
    const len = (f: number[], a: number, b: number) => Math.hypot(f[a * 2]! - f[b * 2]!, f[a * 2 + 1]! - f[b * 2 + 1]!);
    for (const e of LIBRARY) {
      const fig = figureFor(e.id);
      expect(fig, e.id).not.toBeNull();
      for (const f of fig!.frames) {
        expect(len(f, 1, 4), `${e.id} torso`).toBeCloseTo(46, 0);
        expect(len(f, 4, 5), `${e.id} thigh`).toBeCloseTo(40, 0);
        expect(len(f, 5, 6), `${e.id} shin`).toBeCloseTo(40, 0);
        expect(len(f, 1, 2), `${e.id} upper arm`).toBeCloseTo(26, 0);
      }
    }
  });
});

// BP-014: prod must say which release it runs, so a deploy can be checked against its git tag.
describe("release version", () => {
  it("health reports the package.json version", async () => {
    const r = await call("GET", "/api/health");
    expect(r.body.version).toBe(pkg.version);
  });

  it("the page shows it in Account", async () => {
    const home = await call("GET", "/");
    expect(home.raw).toContain(`<p class="meta" id="a-version">Version ${pkg.version}</p>`);
    expect(home.raw).not.toContain("{{VERSION}}");
  });
});

// UI audit against the Paper frames: regressions found by screenshotting every screen at 390 and 1440px.
describe("ui polish", () => {
  it("goal buttons say Pick until a goal is active, so nothing claims to switch from nothing", async () => {
    const home = (await call("GET", "/")).raw;
    expect(home).toContain(`const verb = adds ? "Add" : active.length ? "Switch" : "Pick";`);
  });

  it("Account keeps its first card off the header rule on mobile and a long email on one line", async () => {
    const theme = (await call("GET", "/_theme.css")).raw;
    expect(theme).toMatch(/@media \(max-width: 760px\)[\s\S]*?\.account \{ margin-top: 24px; \}/);
    expect(theme).toMatch(/#a-email \{[^}]*text-overflow: ellipsis/);
  });

  it("sign-up steps focus the title, not the Skip link, so no stray focus ring shows on open", async () => {
    const home = (await call("GET", "/")).raw;
    expect(home).toContain("h1.focus();");
    expect(home).not.toContain(`root.querySelector(".ob-link")?.focus()`);
  });

  it("This week follows its frames: minutes on the next card, chevron rows, closing rest days merged", async () => {
    const home = (await call("GET", "/")).raw;
    expect(home).toContain(`el("span", "wday-min num", \`~\${s.minutes} min\`)`);
    expect(home).toContain(`head.append(svgUse("i-chevron"));`);
    expect(home).not.toContain(`"Show exercises"`);
    expect(home).toContain(`Rest · \${from === 5 ? "Sun too" : "through Sun"}. New plan Monday.`);
  });

  it("Delete my account is outlined, so Go Pro stays the one filled action on Account", async () => {
    const home = (await call("GET", "/")).raw;
    expect(home).toContain(`class="btn btn-outline" id="a-delete"`);
    expect(home).not.toContain("btn-danger");
  });
});


describe("plan days (BP-045)", () => {
  afterEach(() => vi.useRealTimers());
  const at = (iso: string) => vi.setSystemTime(new Date(iso));
  const todayOf = async (token: string) => (await call("GET", "/api/today", { token })).body;

  it("Done for today after saving a plan workout; the next day offers the next session; Train now saves it", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T09:00:00Z"), toFake: ["Date"] }); // Monday
    const { token } = await signup();
    expect((await todayOf(token)).status).toBe("today");
    expect((await finishToday(token)).status).toBe(201);
    expect(await todayOf(token)).toMatchObject({ status: "rest", due: 2, doneToday: true, dayIndex: 1 });
    expect((await finishToday(token)).status).toBe(201); // Train now from that screen
    expect((await todayOf(token)).stats.thisWeek).toBe(2);
    at("2026-12-22T09:00:00Z"); // Tuesday
    expect(await todayOf(token)).toMatchObject({ status: "rest", doneToday: false });
    at("2026-12-25T09:00:00Z"); // Friday: the third session is due
    expect(await todayOf(token)).toMatchObject({ status: "today", dayIndex: 2 });
  });

  it("counts the user's local day, not UTC", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T23:30:00Z"), toFake: ["Date"] });
    const { token } = await signup();
    await call("GET", "/api/today?tz=0", { token });
    await finishToday(token);
    at("2026-12-22T00:30:00Z"); // Tuesday in UTC, still Monday in New York (tz=300)
    expect((await call("GET", "/api/today?tz=300", { token })).body.doneToday).toBe(true);
    expect((await call("GET", "/api/today?tz=0", { token })).body.doneToday).toBe(false);
  });

  it("a Thursday sign-up starts with Day 1 today, not catch-up; later weeks still catch up", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-24T09:00:00Z"), toFake: ["Date"] }); // Thursday
    const { token } = await signup();
    expect(await todayOf(token)).toMatchObject({ status: "today", dayIndex: 0, weekday: 3 });
    at("2026-12-30T09:00:00Z"); // Wednesday of week 2: Monday's session was missed
    expect(await todayOf(token)).toMatchObject({ status: "catch-up", due: 0 });
  });

  it("This week says the weekday a session was really done on", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T09:00:00Z"), toFake: ["Date"] });
    const { token } = await signup();
    at("2026-12-24T09:00:00Z"); // Thursday: Monday's session is done late
    await finishToday(token);
    const { schedule } = await todayOf(token);
    expect(schedule[0]).toMatchObject({ weekday: 0, done: true, doneOn: 3 });
    expect(schedule[1]).toMatchObject({ done: false, doneOn: null });
  });
});
