// How-to guides, legs: squats, split squats and the pistol.
import type { Guide } from "../guides.js";

export const LEGS: Record<string, Guide> = {
  "assisted-squat": {
    muscles: ["Quads, glutes", "Hamstrings, core"],
    tempo: "3s down · stand tall",
    steps: [
      { title: "Hold on", text: "Feet shoulder-width, hands lightly on a post or door frame." },
      { title: "Sit back", text: "Hips back and down, knees over toes. Three seconds down." },
      { title: "Deep", text: "Hips below knees, heels down, chest up." },
      { title: "Stand tall", text: "Drive up through the whole foot. Use the hands only to balance." },
    ],
    mistakes: [
      "Pulling on the post. Hands balance you, legs do the work.",
      "Heels lifting. Sit back until the whole foot stays down.",
      "Knees caving in. Push them out over your toes.",
    ],
  },
  squat: {
    muscles: ["Quads, glutes", "Hamstrings, calves"],
    tempo: "3s down · drive up",
    steps: [
      { title: "Stand", text: "Feet shoulder-width, toes slightly out, arms forward." },
      { title: "Sit back", text: "Hips back and down, knees track over the toes." },
      { title: "Bottom", text: "Hips below knees, heels down, chest up." },
      { title: "Drive up", text: "Push through the whole foot to standing." },
    ],
    mistakes: [
      "Half squats. Hips below the knees, every rep.",
      "Heels lifting. Weight stays on the whole foot.",
      "Knees caving in. Push them out over your toes.",
    ],
  },
  "split-squat": {
    muscles: ["Quads, glutes", "Hamstrings, core"],
    tempo: "Back knee down · drive up",
    steps: [
      { title: "Long stance", text: "One foot forward, the back foot on its toes. Torso tall." },
      { title: "Sink", text: "Lower straight down between your feet." },
      { title: "Knee down", text: "Back knee nearly touches the floor. Front shin near vertical." },
      { title: "Drive up", text: "Push through the front heel. Finish the set, then switch legs." },
    ],
    mistakes: [
      "A short stance. Step out long so the front knee stays over the ankle.",
      "Leaning forward. Keep the torso tall.",
      "Pushing off the back foot. The front leg does the work.",
    ],
  },
  "bulgarian-split-squat": {
    muscles: ["Quads, glutes", "Hamstrings, core"],
    tempo: "2s down · drive up",
    steps: [
      { title: "Set up", text: "Back foot laces down on a bench. Front foot a long step ahead." },
      { title: "Sink", text: "Lower straight down for two seconds." },
      { title: "Bottom", text: "Front thigh level, front shin near vertical." },
      { title: "Drive up", text: "Push through the front heel to standing. Switch legs after the set." },
    ],
    mistakes: [
      "Front foot too close. Move it out until the shin stays near vertical.",
      "Bouncing off the back leg. It only balances you.",
      "Knee caving in. Keep it over your toes.",
    ],
  },
  "pistol-squat": {
    muscles: ["Quads, glutes", "Hamstrings, core"],
    tempo: "Slow down · stand tall",
    steps: [
      { title: "One leg", text: "Stand on one leg, the other straight out in front, arms forward." },
      { title: "Sit down", text: "Lower slowly. Hips back, knee over the toes." },
      { title: "Bottom", text: "All the way down, heel flat, free leg off the floor." },
      { title: "Stand tall", text: "Drive up without a bounce. Switch legs after the set." },
    ],
    mistakes: [
      "Bouncing out of the bottom. Pause, then stand.",
      "Heel lifting. Keep the whole foot down.",
      "Free leg dropping. Hold it straight and off the floor.",
    ],
  },
};
