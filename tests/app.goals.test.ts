import { beforeEach, describe, expect, it } from "vitest";
import { setPlan } from "../src/core/auth.js";
import { call, resetDb, signup } from "./helpers.js";

beforeEach(resetDb);

const setGoals = (token: string, active: string[]) => call("PUT", "/api/goals", { token, body: { active } });

describe("goals", () => {
  it("require a login", async () => {
    expect((await call("GET", "/api/goals")).status).toBe(401);
    expect((await call("PUT", "/api/goals", { body: { active: [] } })).status).toBe(401);
  });

  it("list every goal with the ladder up to it", async () => {
    const { token } = await signup();
    const r = await call("GET", "/api/goals", { token });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ active: [], limit: 1 });
    const pullup = r.body.goals.find((g: { id: string }) => g.id === "first-pullup");
    expect(pullup).toMatchObject({ chainLabel: "Pull", of: 4, reached: false, skill: false, needs: null });
    expect(pullup.toGo).toBe(4 - pullup.step);
    expect(pullup.ladder).toHaveLength(4);
    expect(pullup.ladder[3]).toEqual({ name: "Pull-up · 1 strict rep", state: "goal" });
    expect(pullup.ladder[pullup.step - 1].state).toBe("current");
    expect(r.body.goals.find((g: { id: string }) => g.id === "first-muscle-up").skill).toBe(true);
  });

  it("set a goal, shown on Today and kept per user", async () => {
    const { token } = await signup();
    const r = await setGoals(token, ["first-pullup"]);
    expect(r.status).toBe(200);
    expect(r.body.active).toEqual(["first-pullup"]);
    const today = (await call("GET", "/api/today", { token })).body;
    expect(today.goal).toMatchObject({ id: "first-pullup", name: "First pull-up", of: 4, reached: false });

    const other = await signup();
    expect((await call("GET", "/api/goals", { token: other.token })).body.active).toEqual([]);
    expect((await call("GET", "/api/today", { token: other.token })).body.goal).toBeNull();
  });

  it("Free: one goal and no skills (402); Pro: up to three with skills", async () => {
    const { token, user } = await signup();
    expect((await setGoals(token, ["first-pullup", "first-dip"])).status).toBe(402);
    expect((await setGoals(token, ["first-muscle-up"])).status).toBe(402);
    await setPlan(user.id, "pro");
    const r = await setGoals(token, ["first-pullup", "first-muscle-up", "pistol-squat"]);
    expect(r.status).toBe(200);
    expect(r.body.limit).toBe(3);
    expect((await setGoals(token, ["first-pullup", "first-dip", "hollow-30", "pistol-squat"])).status).toBe(400);
  });

  it("reject unknown, repeated and out-of-reach goals", async () => {
    const { token } = await signup();
    expect((await setGoals(token, ["fly"])).status).toBe(400);
    expect((await setGoals(token, ["first-dip", "first-dip"])).status).toBe(400);
    await call("PUT", "/api/equipment", { token, body: { equipment: ["floor"] } });
    expect((await setGoals(token, ["first-pullup"])).status).toBe(400);
    const goals = (await call("GET", "/api/goals", { token })).body.goals;
    expect(goals.find((g: { id: string }) => g.id === "first-pullup").needs).toBe("Needs a pull-up bar or rings.");
  });

  it("is reached by a logged set on the goal's link", async () => {
    const { token } = await signup();
    await setGoals(token, ["ten-pushups"]);
    const routine = { name: "Push-ups", items: [{ exerciseId: "pushup", sets: 2, target: 10 }] };
    const id = (await call("POST", "/api/routines", { token, body: routine })).body.routine.id;
    await call("POST", `/api/routines/${id}/workouts`, { token, body: { sets: [[10, 8]], effort: "ok" } });
    const goal = (await call("GET", "/api/goals", { token })).body.goals.find((g: { id: string }) => g.id === "ten-pushups");
    expect(goal).toMatchObject({ reached: true, toGo: 0, current: null });
    expect(goal.ladder.every((l: { state: string }) => l.state === "done")).toBe(true);
    expect((await call("GET", "/api/today", { token })).body.goal.reached).toBe(true);
  });
});
