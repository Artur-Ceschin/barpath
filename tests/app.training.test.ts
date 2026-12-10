// BP-034: gender, days a week and upper/lower focus (sign-up step 1 and 5, Account "Your training").
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_BASELINE, focusSets, rulePlan, startingLevels } from "../src/app/coach.js";
import { db } from "../src/core/db.js";
import type { Profile } from "../src/app/store.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

const baseline = { pullups: 3, pushups: 10, equipment: ["pullup-bar", "parallel-bars", "floor"], daysPerWeek: 3, minutes: 30, goal: "strength" };
const setsOf = (day: { items: { chain: string; sets: number }[] }, chain: string) => day.items.find((i) => i.chain === chain)!.sets;

describe("focus in the plan rules", () => {
  const levels = startingLevels(DEFAULT_BASELINE);

  it("50 / 50 is exactly the plan from before focus existed", () => {
    expect(rulePlan({ ...DEFAULT_BASELINE, focus: "balanced" }, levels, false)).toEqual(rulePlan(DEFAULT_BASELINE, levels, false));
  });

  it("upper drops legs to 2 sets and adds one to pull and push; lower does the opposite", () => {
    const [up] = rulePlan({ ...DEFAULT_BASELINE, focus: "upper" }, levels, false);
    const [low] = rulePlan({ ...DEFAULT_BASELINE, focus: "lower" }, levels, false);
    expect([setsOf(up!, "legs"), setsOf(up!, "pull"), setsOf(up!, "push"), setsOf(up!, "dip")]).toEqual([2, 4, 4, 3]);
    expect([setsOf(low!, "legs"), setsOf(low!, "pull"), setsOf(low!, "push"), setsOf(low!, "dip")]).toEqual([5, 2, 2, 2]);
  });

  it("never leaves 2-5 sets", () => {
    expect(focusSets("legs", 4, "lower")).toBe(5);
    expect(focusSets("pull", 2, "lower")).toBe(2);
    expect(focusSets("push", 5, "upper")).toBe(5);
  });
});

describe("sign-up answers", () => {
  it("saves focus and gender with the baseline, and counts sign-ups by gender", async () => {
    const { token } = await signup();
    expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, focus: "lower", gender: "female" } })).status).toBe(200);
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.training).toEqual({ daysPerWeek: 3, focus: "lower", gender: "female" });
    expect(setsOf(today.day, "legs")).toBe(5);
    const m = await call("GET", "/api/_metrics?days=1", { headers: { "x-admin-token": "test-admin" } });
    expect(m.body.days[0].events.unique_gender_female).toBe(1);
  });

  it("reads profiles saved before BP-034 as 50 / 50 and unspecified", async () => {
    const { token, user } = await signup();
    await call("PUT", "/api/baseline", { token, body: baseline });
    const p = await db().get<Profile>(`USER#${user.id}`, "BASELINE");
    expect(p?.baseline.focus).toBeUndefined();
    expect((await call("GET", "/api/today", { token })).body.training).toEqual({ daysPerWeek: 3, focus: "balanced", gender: "unspecified" });
  });

  it("rejects an unknown focus or gender", async () => {
    const { token } = await signup();
    expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, focus: "arms" } })).status).toBe(400);
    expect((await call("PUT", "/api/baseline", { token, body: { ...baseline, gender: "x" } })).status).toBe(400);
  });
});

describe("PUT /api/training (Account)", () => {
  it("requires a login", async () => {
    expect((await call("PUT", "/api/training", { body: { focus: "upper" } })).status).toBe(401);
  });

  it("changes days, focus and gender and keeps the levels", async () => {
    const { token } = await signup();
    await call("PUT", "/api/baseline", { token, body: baseline });
    const before = (await call("GET", "/api/today", { token })).body.chains;
    const r = await call("PUT", "/api/training", { token, body: { daysPerWeek: 4, focus: "upper", gender: "male" } });
    expect(r.status).toBe(200);
    expect(r.body.training).toEqual({ daysPerWeek: 4, focus: "upper", gender: "male" });
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.week.days).toBe(4); // nothing logged yet: this week is rebuilt
    expect(setsOf(today.day, "legs")).toBe(2);
    expect(today.chains).toEqual(before);
  });

  it("keeps this week's plan once a workout is logged; the change applies next week", async () => {
    const { token } = await signup();
    await call("PUT", "/api/baseline", { token, body: baseline });
    const today = (await call("GET", "/api/today", { token })).body;
    const sets = today.day.items.map((i: { sets: number; target: number }) => Array(i.sets).fill(i.target));
    await call("POST", "/api/workouts", { token, body: { day: today.dayIndex, sets, effort: "ok", durationSec: 1800 } });
    await call("PUT", "/api/training", { token, body: { daysPerWeek: 5 } });
    const after = (await call("GET", "/api/today", { token })).body;
    expect(after.week.days).toBe(3);
    expect(after.training.daysPerWeek).toBe(5);
  });

  it("keeps this week's plan when nothing changed, and counts only sign-ups by gender", async () => {
    const { token, user } = await signup();
    await call("PUT", "/api/baseline", { token, body: { ...baseline, gender: "female" } });
    await call("GET", "/api/today", { token });
    const weeks = async () => (await db().query(`USER#${user.id}`, { prefix: "WEEK#" })).length;
    expect(await weeks()).toBe(1);
    await call("PUT", "/api/training", { token, body: { gender: "female" } });
    await call("PUT", "/api/training", { token, body: {} });
    expect(await weeks()).toBe(1);
    await call("PUT", "/api/training", { token, body: { gender: "male" } });
    const m = await call("GET", "/api/_metrics?days=1", { headers: { "x-admin-token": "test-admin" } });
    expect(m.body.days[0].events.unique_gender_male).toBeUndefined();
    expect(m.body.days[0].events.unique_gender_female).toBe(1);
  });

  it("validates days (2-5), focus and gender", async () => {
    const { token } = await signup();
    for (const body of [{ daysPerWeek: 1 }, { daysPerWeek: 6 }, { daysPerWeek: 3.5 }, { focus: "core" }, { gender: "other" }])
      expect((await call("PUT", "/api/training", { token, body })).status).toBe(400);
  });

  it("only changes the signed-in user's profile", async () => {
    const a = await signup(), b = await signup();
    await call("PUT", "/api/training", { token: a.token, body: { focus: "lower" } });
    expect((await call("GET", "/api/today", { token: b.token })).body.training.focus).toBe("balanced");
  });
});
