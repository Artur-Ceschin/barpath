// How-to guides, core and skills: dead bug, hollow body, hanging knee raise, tuck front lever, muscle-up, pike push-up,
// wall handstand.
import type { Guide } from "../guides.js";

export const CORE: Record<string, Guide> = {
  "dead-bug": {
    muscles: ["Abs", "Shoulders"],
    tempo: "Slow · exhale as you reach",
    steps: [
      { title: "Tabletop", text: "On your back, arms up, knees over hips and bent at 90 degrees." },
      { title: "Reach", text: "Exhale and reach one arm overhead and the opposite leg long." },
      { title: "Long and low", text: "Arm and leg hover just off the floor. Low back stays down." },
      { title: "Return", text: "Back to tabletop, then switch sides." },
    ],
    mistakes: [
      "Low back arching. Press it into the floor, shorten the reach if it lifts.",
      "Rushing. Slow is the exercise.",
      "Holding your breath. Exhale every time you reach.",
    ],
  },
  "hollow-body-hold": {
    muscles: ["Abs", "Shoulders"],
    tempo: "Low back down · hold",
    steps: [
      { title: "Lie flat", text: "On your back, arms overhead, legs together." },
      { title: "Lift", text: "Press your low back down, then lift shoulders and legs." },
      { title: "Hollow", text: "Arms by your ears, legs a hand off the floor. One curved shape." },
      { title: "Hold", text: "Breathe and hold. Bend your knees before the back lifts." },
    ],
    mistakes: [
      "Low back lifting. Shorten the lever: knees bent or arms forward.",
      "Chin jutting. Look at your toes.",
      "Holding your breath. Short breaths, keep the shape.",
    ],
  },
  "hanging-knee-raise": {
    muscles: ["Abs", "Grip, lats"],
    tempo: "No swing · lower slow",
    steps: [
      { title: "Dead hang", text: "Hands shoulder-width, arms long, legs still." },
      { title: "Curl", text: "Tilt your hips and drive your knees up." },
      { title: "Knees high", text: "Knees to your chest. Pause without swinging." },
      { title: "Lower slow", text: "Two seconds down to a still hang." },
    ],
    mistakes: [
      "Swinging. Stop at the bottom until your body is still.",
      "Lifting only the thighs. Curl your hips up too.",
      "Dropping the legs. Lower them slowly every rep.",
    ],
  },
  "tuck-front-lever": {
    muscles: ["Lats, abs", "Upper back, grip"],
    tempo: "Straight arms · back level",
    steps: [
      { title: "Dead hang", text: "Overhand grip, arms long, knees tucked." },
      { title: "Pull back", text: "Straight arms. Push the bar toward your hips." },
      { title: "Level", text: "Back flat and level under the bar, knees to your chest." },
      { title: "Hold", text: "Breathe and hold. Lower slowly when you lose the line." },
    ],
    mistakes: [
      "Bent arms. Lock the elbows, the lats do the work.",
      "Rounded back. Hips up until the back is flat.",
      "Hips sinking. End the hold when they drop.",
    ],
  },
  "muscle-up": {
    muscles: ["Lats, triceps", "Biceps, chest, core"],
    tempo: "Pull high · lean over · press",
    steps: [
      { title: "Dead hang", text: "Hands shoulder-width, a slight hollow. Legs together." },
      { title: "Pull high", text: "Explode up and pull the bar to your lower chest. Lean back a little." },
      { title: "Lean over", text: "Snap your chest over the bar. Elbows swing back." },
      { title: "Lock out", text: "Press down until your arms lock above the bar." },
    ],
    mistakes: [
      "Pulling to the chin. Pull the bar to your lower chest or you can't get over.",
      "One arm first. Both wrists turn over together.",
      "Kipping wildly. A small swing is fine, a flail isn't.",
    ],
  },
  "pike-pushup": {
    muscles: ["Shoulders, triceps", "Chest, core"],
    tempo: "2s down · 1s up",
    steps: [
      { title: "Pike", text: "Hands on the floor, hips high, legs straight. An upside-down V." },
      { title: "Lower", text: "Bend your elbows. Your head travels down and forward." },
      { title: "Head down", text: "Head just in front of your hands, forming a triangle." },
      { title: "Press", text: "Push back up until your arms lock." },
    ],
    mistakes: [
      "Hips dropping. Keep them high so the shoulders do the work.",
      "Head straight down. It goes in front of the hands.",
      "Elbows flaring. Point them back at 45 degrees.",
    ],
  },
  "wall-handstand": {
    muscles: ["Shoulders, triceps", "Core, upper back"],
    tempo: "Walk up · hold · walk down",
    steps: [
      { title: "Plank at the wall", text: "Feet against the wall, hands under your shoulders." },
      { title: "Walk up", text: "Walk your feet up the wall and your hands in." },
      { title: "Chest to wall", text: "Hands a hand-width from the wall. Body in one straight line." },
      { title: "Hold", text: "Push the floor away, ribs in, legs squeezed. Walk down slowly." },
    ],
    mistakes: [
      "Banana back. Ribs in and glutes tight for one line.",
      "Shrugged shoulders. Push the floor away.",
      "Hands too far from the wall. Walk them in until the chest touches.",
    ],
  },
};
