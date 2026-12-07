// How-to guides for the exercises that have a 3D figure (see web/figure/). Each step matches one of
// the figure's still positions, in order; the page renders the stills in the browser. A guide and a
// motion always come together (tests/figure3d.test.mjs).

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
  "chin-up": {
    muscles: ["Biceps, lats", "Grip, upper back"],
    tempo: "1s up · 3s down",
    steps: [
      { title: "Dead hang", text: "Hands shoulder-width, palms toward you. Arms long, shoulders down." },
      { title: "Pull", text: "Elbows drive down and forward. Legs stay still." },
      { title: "Chest up", text: "Chin over the bar, chest close to it. Pause for a beat." },
      { title: "Lower slow", text: "Three seconds down, all the way to straight arms." },
    ],
    mistakes: [
      "Half reps. Every rep starts from a dead hang.",
      "Craning the neck. Bring your chest up, not just your chin.",
      "Swinging. If your legs kick, the set is over.",
    ],
  },
  "negative-pullup": {
    muscles: ["Lats, biceps", "Grip, upper back"],
    tempo: "Jump up · 5s down",
    steps: [
      { title: "Jump up", text: "Jump or step to the top. Chin over the bar, elbows tight." },
      { title: "Lower", text: "Start the five count. Fight the drop the whole way." },
      { title: "Halfway", text: "Elbows at 90 degrees. Still slow, shoulders still down." },
      { title: "Dead hang", text: "Arms straight. Step down and reset for the next rep." },
    ],
    mistakes: [
      "Dropping at the bottom. The last third counts most.",
      "Counting fast. Five real seconds, every rep.",
      "Shrugging. Keep your shoulders away from your ears.",
    ],
  },
  "weighted-pullup": {
    muscles: ["Lats, biceps", "Grip, core"],
    tempo: "1s up · 3s down",
    steps: [
      { title: "Load and hang", text: "Backpack or plate on. Dead hang, shoulders down." },
      { title: "Pull", text: "Elbows to your ribs. The load stays still under you." },
      { title: "Chin over", text: "Chin clears the bar, same as without weight." },
      { title: "Lower slow", text: "Three seconds down to a full dead hang." },
    ],
    mistakes: [
      "Too much too soon. Add 5 lb only when every rep is strict.",
      "Shorter reps with the load. Same range or it doesn't count.",
      "A swinging load. Brace your core so the weight hangs still.",
    ],
  },
  "incline-pushup": {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "2s down · 1s up",
    steps: [
      { title: "Plank on the bench", text: "Hands on the edge, under your shoulders. Body in one line." },
      { title: "Lower", text: "Elbows back at 45 degrees. Two seconds down." },
      { title: "Bottom", text: "Chest to the edge. Hips stay in line." },
      { title: "Press", text: "Push the bench away until your arms lock out." },
    ],
    mistakes: [
      "Hips sagging. Squeeze glutes and brace like a plank.",
      "Stopping short. Chest to the edge on every rep.",
      "A wobbly bench. Push against something that won't slide.",
    ],
  },
  "diamond-pushup": {
    muscles: ["Triceps, chest", "Shoulders, core"],
    tempo: "2s down · 1s up",
    steps: [
      { title: "Diamond plank", text: "Thumbs and index fingers touch under your chest. Body in one line." },
      { title: "Lower", text: "Elbows stay tight and travel back along your ribs." },
      { title: "Bottom", text: "Chest to your hands. Hips stay in line." },
      { title: "Press", text: "Push through the palms until your arms lock out." },
    ],
    mistakes: [
      "Elbows flaring. Keep them brushing your sides.",
      "Hands under your face. They go under your chest.",
      "Hips piking up. Squeeze glutes, one straight line.",
    ],
  },
  "bodyweight-curl": {
    muscles: ["Biceps", "Forearms, core"],
    tempo: "Curl up · 3s down",
    steps: [
      { title: "Lean back", text: "Under a low bar, palms up, heels down. Body straight, arms long." },
      { title: "Curl", text: "Bend only at the elbows. They stay high and still." },
      { title: "Forehead to bar", text: "Bring your forehead to the bar. Squeeze for a beat." },
      { title: "Lower slow", text: "Three seconds back to straight arms." },
    ],
    mistakes: [
      "Rowing instead of curling. Elbows stay high, only the forearms move.",
      "Hips sagging. Squeeze glutes, one straight line.",
      "Dropping fast. Three seconds down builds the biceps.",
    ],
  },
  "chin-up-hold": {
    muscles: ["Biceps", "Lats, grip"],
    tempo: "Chin over · elbows tight",
    steps: [
      { title: "Grip", text: "Palms toward you, hands shoulder-width. Start from a hang or jump up." },
      { title: "Pull", text: "Drive your elbows down to your ribs." },
      { title: "Chin over", text: "Chin above the bar, elbows tight to your sides." },
      { title: "Hold", text: "Stay there and breathe. Lower slowly when the time is up." },
    ],
    mistakes: [
      "Chin sinking under the bar. If it drops, the hold is over.",
      "Elbows drifting out. Keep them tight to your ribs.",
      "Holding your breath. Breathe slow through the whole hold.",
    ],
  },
  "close-chin-up": {
    muscles: ["Biceps", "Lats, grip"],
    tempo: "Slow up · 3s down",
    steps: [
      { title: "Dead hang", text: "Hands touching, palms toward you. Arms long, shoulders down." },
      { title: "Pull slow", text: "Elbows drive down and forward. No kick." },
      { title: "Chest up", text: "Chin over the bar, chest close to your hands." },
      { title: "Lower slow", text: "Three seconds down to a full hang." },
    ],
    mistakes: [
      "Half reps. Every rep starts from straight arms.",
      "Hands drifting apart. Keep them touching.",
      "Swinging. If your legs kick, the set is over.",
    ],
  },
  "bench-triceps-extension": {
    muscles: ["Triceps", "Core, shoulders"],
    tempo: "Head down · press out",
    steps: [
      { title: "Set up", text: "Hands on the bench edge, arms straight and ahead of you. Body in one line." },
      { title: "Bend", text: "Only the elbows bend. They point down at the bench." },
      { title: "Head past", text: "Lower until your head passes your hands." },
      { title: "Press out", text: "Straighten your arms back to the start. Hips stay in line." },
    ],
    mistakes: [
      "Bending at the hips. Keep one straight line from head to heels.",
      "Elbows flaring. Point them at the bench.",
      "Short reps. Head past the hands, then lock out.",
    ],
  },
  "triceps-extension": {
    muscles: ["Triceps", "Core, shoulders"],
    tempo: "Elbows still · 2s down",
    steps: [
      { title: "Set up", text: "Hands on a low bar, arms straight and ahead. Body in one line." },
      { title: "Lower", text: "Only the elbows bend. Two seconds down." },
      { title: "Under the bar", text: "Forehead goes under the bar. Elbows point down." },
      { title: "Lock out", text: "Press back to straight arms." },
    ],
    mistakes: [
      "Turning it into a push-up. Upper arms stay still, only the elbows bend.",
      "Hips piking. Squeeze glutes, one straight line.",
      "Dropping fast. Two seconds down, every rep.",
    ],
  },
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
  "bench-dip": {
    muscles: ["Triceps", "Chest, shoulders"],
    tempo: "2s down · press up",
    steps: [
      { title: "Set up", text: "Hands on the bench edge behind you, fingers forward. Heels on the floor." },
      { title: "Lower", text: "Bend your elbows straight back. Two seconds down, back close to the bench." },
      { title: "Bottom", text: "Upper arms level with the floor. Shoulders stay down." },
      { title: "Press", text: "Push the bench away until your arms lock out." },
    ],
    mistakes: [
      "Shoulders rolling forward. Chest up, shoulders down and back.",
      "Elbows flaring out. Point them straight behind you.",
      "Going too deep. Stop when your upper arms are level.",
    ],
  },
  "support-hold": {
    muscles: ["Triceps, shoulders", "Chest, core"],
    tempo: "Arms locked · shoulders down",
    steps: [
      { title: "Jump up", text: "Hands on the bars, then jump or step up onto your hands." },
      { title: "Lock out", text: "Press until your elbows lock. Arms stay straight." },
      { title: "Shoulders down", text: "Push the bars away. Shoulders far from your ears." },
      { title: "Hold", text: "Legs together, body still. Breathe and count the seconds." },
    ],
    mistakes: [
      "Shrugging. Push the bars down so your neck stays long.",
      "Soft elbows. Lock them, the hold is on straight arms.",
      "Swinging legs. Squeeze them together and stay still.",
    ],
  },
  "negative-dip": {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "Jump up · 5s down",
    steps: [
      { title: "Jump up", text: "Jump to the top. Arms locked, shoulders down." },
      { title: "Lower", text: "Lean slightly forward and start the five count." },
      { title: "Halfway", text: "Elbows travel back, not out. Still slow." },
      { title: "Bottom", text: "Shoulders just below your elbows. Step down and reset." },
    ],
    mistakes: [
      "Dropping at the bottom. The last part counts most.",
      "Counting fast. Five real seconds, every rep.",
      "Going too deep. Stop when your shoulders pass your elbows.",
    ],
  },
  dip: {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "Lean in · 2s down · lock out",
    steps: [
      { title: "Lock out", text: "Arms straight on the bars, shoulders down, knees bent behind you." },
      { title: "Lean in", text: "Tip slightly forward. Elbows go back as you lower for two seconds." },
      { title: "Bottom", text: "Shoulders just below your elbows. No bounce." },
      { title: "Press", text: "Drive the bars down until your arms lock out." },
    ],
    mistakes: [
      "Half reps. Shoulders below the elbows, then full lockout.",
      "Elbows flaring. Keep them pointing back.",
      "Shrugging at the top. Push the bars away from your ears.",
    ],
  },
  "weighted-dip": {
    muscles: ["Chest, triceps", "Shoulders, core"],
    tempo: "Strict reps · full lockout",
    steps: [
      { title: "Load and lock", text: "Backpack or belt on. Arms locked on the bars, shoulders down." },
      { title: "Lean in", text: "Tip slightly forward, elbows back. Two seconds down." },
      { title: "Bottom", text: "Same depth as without weight. Shoulders below the elbows." },
      { title: "Press", text: "Drive to a full lockout. No bounce out of the bottom." },
    ],
    mistakes: [
      "Too much too soon. Add 5 lb only when every rep is strict.",
      "Shorter reps with the load. Same depth or it doesn't count.",
      "A swinging load. Brace your core so the weight hangs still.",
    ],
  },
};

export const guideFor = (id: string): Guide | undefined => GUIDES[id];
