// How-to guides, ring versions of the upper-body exercises.
import type { Guide } from "../guides.js";

export const RINGS: Record<string, Guide> = {
  "ring-row": {
    muscles: ["Lats, upper back", "Biceps, rear delts"],
    tempo: "Pull fast · 2s down",
    steps: [
      { title: "Hang", text: "Rings at chest height, heels down, body straight." },
      { title: "Pull", text: "Squeeze your shoulder blades and drive the elbows back." },
      { title: "Rings to ribs", text: "Rings to your ribs, thumbs turning out." },
      { title: "Lower", text: "Two seconds down to straight arms." },
    ],
    mistakes: [
      "Hips dropping. Move as one straight board.",
      "Rings drifting wide. Keep them close to your body.",
      "Stopping short. Rings all the way to the ribs.",
    ],
  },
  "ring-pushup": {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "2s down · turn out at top",
    steps: [
      { title: "Plank on rings", text: "Rings a hand off the floor, under your shoulders. Arms locked." },
      { title: "Lower", text: "Two seconds down, rings close to your body." },
      { title: "Bottom", text: "Chest between the rings. Keep them from drifting." },
      { title: "Press and turn", text: "Push up and turn the rings out at the top." },
    ],
    mistakes: [
      "Rings sliding apart. Squeeze them toward each other.",
      "Hips sagging. Brace like a plank.",
      "Skipping the turn-out. Rotate the rings at every lockout.",
    ],
  },
  "ring-support-hold": {
    muscles: ["Triceps, shoulders", "Chest, core"],
    tempo: "Rings in · turn out",
    steps: [
      { title: "Jump up", text: "Rings at hip height. Jump up onto straight arms." },
      { title: "Lock out", text: "Elbows locked, rings pressed into your sides." },
      { title: "Turn out", text: "Rotate the rings so the thumbs point out." },
      { title: "Hold", text: "Shoulders down, body still. Breathe and count." },
    ],
    mistakes: [
      "Rings drifting away. Press them into your sides.",
      "Shrugging. Push the rings down, neck long.",
      "Bent elbows. Lock them before you count.",
    ],
  },
  "ring-dip": {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "Rings in · 2s down · turn out",
    steps: [
      { title: "Lock out", text: "Arms straight on the rings, rings close to your body." },
      { title: "Lower", text: "Lean slightly forward, two seconds down, rings in." },
      { title: "Bottom", text: "Shoulders just below the elbows. Stay steady." },
      { title: "Press and turn", text: "Press to lockout and turn the rings out." },
    ],
    mistakes: [
      "Rings flaring out at the bottom. Keep them by your ribs.",
      "Half reps. Shoulders below the elbows every rep.",
      "Rushing. Control beats speed on rings.",
    ],
  },
  "ring-curl": {
    muscles: ["Biceps", "Forearms, core"],
    tempo: "Curl up · 3s down",
    steps: [
      { title: "Lean back", text: "Rings at chest height, palms up, heels down. Arms long." },
      { title: "Curl", text: "Bend only at the elbows. They stay high." },
      { title: "Rings to forehead", text: "Bring the rings to your forehead. Squeeze." },
      { title: "Lower slow", text: "Three seconds back to straight arms." },
    ],
    mistakes: [
      "Rowing instead of curling. Elbows stay high.",
      "Hips sagging. One straight line.",
      "Dropping fast. Three seconds down.",
    ],
  },
  "ring-triceps-extension": {
    muscles: ["Triceps", "Core, shoulders"],
    tempo: "Elbows still · 2s down",
    steps: [
      { title: "Set up", text: "Hands on low rings, arms straight and ahead. Body in one line." },
      { title: "Lower", text: "Only the elbows bend. Two seconds down." },
      { title: "Head past", text: "Forehead goes past the rings. Elbows point down." },
      { title: "Lock out", text: "Press back to straight arms." },
    ],
    mistakes: [
      "Elbows wandering. Upper arms stay still.",
      "Hips piking. Squeeze glutes, one line.",
      "Rings swinging. Slow reps keep them still.",
    ],
  },
};
