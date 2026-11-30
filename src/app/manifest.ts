import type { AppManifest } from "../core/contract.js";

export const manifest: AppManifest = {
  activationEvent: "workout_completed",
  smoke: [
    { name: "landing renders", method: "GET", path: "/", expectStatus: 200, expectBodyIncludes: "<html" },
    { name: "today requires auth", method: "GET", path: "/api/today", expectStatus: 401 },
    {
      name: "save baseline",
      method: "PUT",
      path: "/api/baseline",
      auth: "user",
      body: { pullups: 3, pushups: 10, equipment: ["pullup-bar"], daysPerWeek: 3, minutes: 30, goal: "strength" },
      expectStatus: 200,
      expectBodyIncludes: "Negative pull-up",
    },
    // Smoke users get the rule-based plan, so this never calls Bedrock.
    { name: "today's plan", method: "GET", path: "/api/today", auth: "user", expectStatus: 200, expectBodyIncludes: "\"day\"" },
  ],
};
