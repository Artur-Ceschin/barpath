// How-to guides for the exercises that have a 3D figure (see web/figure/). Each step matches one of
// the figure's still positions, in order; the page renders the stills in the browser.

export interface Guide {
  /** Main muscles (orange on the figure), then helpers (peach). */
  muscles: [string, string];
  /** Tempo shown next to the muscles, e.g. "1s up · 3s down". */
  tempo: string;
  steps: { title: string; text: string }[];
  mistakes: string[];
}

const GUIDES: Record<string, Guide> = {
  pushup: {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "2s down · 1s up",
    steps: [
      { title: "Plank", text: "Hands under shoulders, body in one line from head to heels." },
      { title: "Lower", text: "Elbows back at 45 degrees. Two seconds on the way down." },
      { title: "Bottom", text: "Chest a fist off the floor. Hips stay in line." },
      { title: "Press", text: "Push the floor away until your arms lock out." },
    ],
    mistakes: [
      "Hips sagging. Squeeze glutes and brace like a plank.",
      "Elbows flared wide. Keep them at 45 degrees to save your shoulders.",
      "Short reps. Chest low, arms locked, every rep.",
    ],
  },
  "australian-row": {
    muscles: ["Lats, upper back", "Biceps, rear delts"],
    tempo: "1s up · 2s down",
    steps: [
      { title: "Hang", text: "Heels down, arms long, body straight under the bar." },
      { title: "Pull", text: "Squeeze your shoulder blades, then drive your elbows back." },
      { title: "Chest up", text: "Bar to your lower chest. Hold for a beat." },
      { title: "Lower", text: "Two seconds down until your arms are long again." },
    ],
    mistakes: [
      "Hips dropping. Your body moves as one straight board.",
      "Shrugging. Keep your shoulders away from your ears.",
      "Stopping short. Touch the bar with your chest, then all the way down.",
    ],
  },
  pullup: {
    muscles: ["Lats, biceps", "Grip, upper back"],
    tempo: "1s up · 3s down",
    steps: [
      { title: "Dead hang", text: "Hands just wider than shoulders. Arms long, shoulders down." },
      { title: "Pull", text: "Drive your elbows down to your ribs. Legs stay quiet." },
      { title: "Chin over", text: "Chin clears the bar, chest comes to it. Pause for a beat." },
      { title: "Lower slow", text: "Three seconds down, all the way to a dead hang." },
    ],
    mistakes: [
      "Half reps. Start every rep from straight arms.",
      "Kicking. If the legs swing, the set is over.",
      "Dropping fast. The 3-second lower builds the strength.",
    ],
  },
};

export const guideFor = (id: string): Guide | undefined => GUIDES[id];
