// Fixed exercise library: progression chains plus ring variants. The plan may only contain these exercises.

export type Chain = "pull" | "push" | "dip" | "legs" | "biceps" | "triceps" | "core";
export const CHAINS: Chain[] = ["pull", "push", "dip", "legs", "biceps", "triceps", "core"];
export const CHAIN_LABEL: Record<Chain, string> = {
  pull: "Pull", push: "Push", dip: "Dips", legs: "Legs", biceps: "Biceps", triceps: "Triceps", core: "Core",
};

export interface Exercise {
  id: string;
  name: string;
  chain: Chain;
  /** 1-based position in the chain. */
  step: number;
  unit: "reps" | "s";
  /** Starting target per set (reps or seconds) when the user reaches this step. */
  base: number;
  /** Rest between sets, in seconds. */
  rest: number;
  /** Short qualifier shown next to sets × target, e.g. "5s lower". */
  note?: string;
  /** Tempo shown on the animation, e.g. "Jump up · 5s down". */
  tempo: string;
  description: string;
  cue: string;
  /** Needs a pull-up bar or rings. */
  needsBar?: boolean;
  /** Needs parallel bars (dip station) or rings. */
  needsDips?: boolean;
  /** Ring version swapped in when the user has rings (id of an entry with `variantOf`). */
  rings?: string;
  /** This entry is the ring version of another exercise; it takes that exercise's place in the chain. */
  variantOf?: string;
  /** Skill progression: Pro only. */
  skill?: boolean;
}

export const LIBRARY: Exercise[] = [
  // Pull
  { id: "australian-row", name: "Australian row", chain: "pull", step: 1, rings: "ring-row", unit: "reps", base: 8, rest: 60, note: "feet on floor", tempo: "Pull fast · 2s down",
    description: "Horizontal pull under a low bar or sturdy table. Body straight, chest to the bar.",
    cue: "Squeeze glutes, body in one line. Pull the bar to your lower chest. Two seconds down." },
  { id: "negative-pullup", name: "Negative pull-up", chain: "pull", step: 2, unit: "reps", base: 5, rest: 90, note: "5s lower", tempo: "Jump up · 5s down", needsBar: true,
    description: "Jump to the top, lower for five seconds. Builds the strength to pull.",
    cue: "Chin over the bar, then lower for a slow five count. Shoulders down, no drop at the bottom." },
  { id: "chin-up", name: "Chin-up", chain: "pull", step: 3, unit: "reps", base: 4, rest: 120, note: "palms toward you", tempo: "Dead hang · chin over", needsBar: true,
    description: "Palms facing you. More biceps than a pull-up, so it usually comes first.",
    cue: "Hands shoulder-width, palms toward you. Pull your chest to the bar, lower all the way." },
  { id: "pullup", name: "Pull-up", chain: "pull", step: 4, unit: "reps", base: 5, rest: 120, note: "dead hang", tempo: "Dead hang · chest to bar", needsBar: true,
    description: "Dead hang to chin over bar. The one everyone asks about.",
    cue: "Start from a dead hang. Pull your chest to the bar, elbows to your ribs. No kipping." },
  { id: "weighted-pullup", name: "Weighted pull-up", chain: "pull", step: 5, unit: "reps", base: 5, rest: 150, note: "add 5 lb", tempo: "Strict reps · full hang", needsBar: true,
    description: "Add load in small steps once you own sets of eight.",
    cue: "Backpack or plate, same strict rep. Dead hang to chin over bar, every time." },
  { id: "muscle-up", name: "Muscle-up", chain: "pull", step: 6, unit: "reps", base: 3, rest: 180, note: "strict", tempo: "Pull high · lean over · press", needsBar: true, skill: true,
    description: "Pull, transition, press. The end of this chain.",
    cue: "Pull hard to your lower chest, lean over the bar, press to lockout." },
  // Push
  { id: "incline-pushup", name: "Incline push-up", chain: "push", step: 1, unit: "reps", base: 8, rest: 60, note: "hands on a bench", tempo: "2s down · press up",
    description: "Push-up with your hands raised. Lower the surface as you get stronger.",
    cue: "Hands under shoulders, body in one line. Chest to the edge, full lockout at the top." },
  { id: "pushup", name: "Push-up", chain: "push", step: 2, rings: "ring-pushup", unit: "reps", base: 8, rest: 75, note: "full range", tempo: "2s down · press up",
    description: "Chest to a fist off the floor, arms locked at the top.",
    cue: "Elbows at 45 degrees, chest a fist off the floor. Brace like a plank the whole set." },
  { id: "diamond-pushup", name: "Diamond push-up", chain: "push", step: 3, unit: "reps", base: 6, rest: 90, note: "hands together", tempo: "Elbows tight · 2s down",
    description: "Hands close together. More triceps, less margin for sloppy reps.",
    cue: "Thumbs and index fingers touch under your chest. Elbows stay tight to your ribs." },
  { id: "pike-pushup", name: "Pike push-up", chain: "push", step: 4, unit: "reps", base: 6, rest: 90, note: "hips high", tempo: "Hips high · head forward",
    description: "Hips high, pressing overhead. The bridge to handstand work.",
    cue: "Hips high, head travels in front of your hands. Lower the crown of your head to the floor." },
  { id: "wall-handstand", name: "Wall handstand", chain: "push", step: 5, unit: "s", base: 20, rest: 90, tempo: "Push tall · ribs in", skill: true,
    description: "Chest to the wall, straight line from wrists to toes.",
    cue: "Walk your feet up, chest to the wall. Push the floor away, ribs in, legs squeezed." },
  // Dips (chest and triceps)
  { id: "bench-dip", name: "Bench dip", chain: "dip", step: 1, unit: "reps", base: 10, rest: 60, note: "hands on a bench", tempo: "2s down · press up",
    description: "Hands on a bench behind you, feet on the floor. The first step to real dips.",
    cue: "Shoulders down and back. Lower until your upper arms are level, then press to straight arms." },
  { id: "support-hold", name: "Support hold", chain: "dip", step: 2, unit: "s", base: 20, rest: 60, tempo: "Arms locked · shoulders down", needsDips: true, rings: "ring-support-hold",
    description: "Hold yourself on straight arms at the top of a dip.",
    cue: "Lock your elbows, push the bars away, shoulders far from your ears. Legs together." },
  { id: "negative-dip", name: "Negative dip", chain: "dip", step: 3, unit: "reps", base: 5, rest: 90, note: "5s lower", tempo: "Jump up · 5s down", needsDips: true,
    description: "Start at the top, lower for five seconds. Builds the strength to press out of the bottom.",
    cue: "Lean slightly forward, lower for a slow five count until your shoulders are just below your elbows." },
  { id: "dip", name: "Dip", chain: "dip", step: 4, unit: "reps", base: 6, rest: 120, note: "full range", tempo: "Lean in · 2s down · lock out", needsDips: true, rings: "ring-dip",
    description: "Full dip on parallel bars. Chest, shoulders and triceps in one move.",
    cue: "Slight forward lean, elbows back. Shoulders just below elbows, then press to locked arms." },
  { id: "weighted-dip", name: "Weighted dip", chain: "dip", step: 5, unit: "reps", base: 5, rest: 150, note: "add 5 lb", tempo: "Strict reps · full lockout", needsDips: true,
    description: "Add load in small steps once you own sets of ten.",
    cue: "Backpack or belt, same strict rep. Full depth, full lockout, no bounce." },
  // Legs
  { id: "assisted-squat", name: "Assisted squat", chain: "legs", step: 1, unit: "reps", base: 10, rest: 60, note: "hold a post", tempo: "3s down · stand tall",
    description: "Squat while holding a door frame or post. Lets you sit deep with good form.",
    cue: "Feet shoulder-width, hold the post lightly. Sit back and down, knees over toes, chest up." },
  { id: "squat", name: "Squat", chain: "legs", step: 2, unit: "reps", base: 12, rest: 60, note: "hips below knees", tempo: "3s down · drive up",
    description: "Bodyweight squat to full depth. The base of every leg day.",
    cue: "Arms forward, chest up. Hips below knees, heels down. Drive up through the whole foot." },
  { id: "split-squat", name: "Split squat", chain: "legs", step: 3, unit: "reps", base: 8, rest: 75, note: "each leg", tempo: "Back knee down · drive up",
    description: "Long stance, one leg at a time. Fixes the strong side doing all the work.",
    cue: "Long stance, torso tall. Lower until the back knee nearly touches. Push through the front heel." },
  { id: "bulgarian-split-squat", name: "Bulgarian split squat", chain: "legs", step: 4, unit: "reps", base: 8, rest: 90, note: "back foot on a bench", tempo: "2s down · drive up",
    description: "Rear foot raised on a bench. Hardest leg work you can do without weights.",
    cue: "Back foot laces down on the bench. Front shin stays near vertical. Sink straight down." },
  { id: "pistol-squat", name: "Pistol squat", chain: "legs", step: 5, unit: "reps", base: 3, rest: 120, note: "each leg", tempo: "Slow down · stand tall", skill: true,
    description: "Full squat on one leg, the other held straight in front.",
    cue: "Free leg straight out, arms forward. Sit all the way down on one leg, stand without a bounce." },
  // Biceps
  { id: "bodyweight-curl", name: "Bodyweight curl", chain: "biceps", step: 1, unit: "reps", base: 8, rest: 60, note: "under a low bar", tempo: "Curl up · 3s down", rings: "ring-curl",
    description: "Lean back under a low bar, palms up, and curl your head to your hands.",
    cue: "Body straight, elbows stay high and still. Curl your forehead to the bar, three seconds down." },
  { id: "chin-up-hold", name: "Chin-up hold", chain: "biceps", step: 2, unit: "s", base: 15, rest: 60, tempo: "Chin over · elbows tight", needsBar: true,
    description: "Hold the top of a chin-up. Pure biceps under tension.",
    cue: "Palms toward you, chin over the bar, elbows tight to your ribs. Breathe and hold." },
  { id: "close-chin-up", name: "Close-grip chin-up", chain: "biceps", step: 3, unit: "reps", base: 5, rest: 90, note: "hands together", tempo: "Slow up · 3s down", needsBar: true,
    description: "Hands touching, palms toward you. The hardest bodyweight biceps work.",
    cue: "Hands together, pull your chest up slowly, three seconds down to a full hang." },
  // Triceps
  { id: "bench-triceps-extension", name: "Bench triceps extension", chain: "triceps", step: 1, unit: "reps", base: 8, rest: 60, note: "hands on a bench", tempo: "Head down · press out",
    description: "Forearms on a bench, body straight. Bend at the elbows only, then press back out.",
    cue: "Body in one line, elbows point at the bench. Lower your head past your hands, press to straight arms." },
  { id: "triceps-extension", name: "Triceps extension", chain: "triceps", step: 2, unit: "reps", base: 8, rest: 75, note: "low bar", tempo: "Elbows still · 2s down", rings: "ring-triceps-extension",
    description: "Same move on a lower bar. More bodyweight, more triceps.",
    cue: "Only the elbows move. Lower your forehead under the bar, then lock your arms." },
  // Core
  { id: "dead-bug", name: "Dead bug", chain: "core", step: 1, unit: "reps", base: 10, rest: 45, note: "slow", tempo: "Slow · exhale as you reach",
    description: "Opposite arm and leg reach while your low back stays down.",
    cue: "Low back glued to the floor. Reach opposite arm and leg, exhale as you extend." },
  { id: "hollow-body-hold", name: "Hollow body hold", chain: "core", step: 2, unit: "s", base: 20, rest: 45, tempo: "Low back down · hold",
    description: "The base shape of every bar skill.",
    cue: "Lower back pressed down, arms by your ears. Shorten the lever before you lose the shape." },
  { id: "hanging-knee-raise", name: "Hanging knee raise", chain: "core", step: 3, unit: "reps", base: 8, rest: 60, note: "no swing", tempo: "No swing · lower slow", needsBar: true,
    description: "Hang and curl your knees to your chest.",
    cue: "Dead hang, then curl your knees to your chest. Lower under control, no swinging." },
  { id: "tuck-front-lever", name: "Tuck front lever", chain: "core", step: 4, unit: "s", base: 10, rest: 90, tempo: "Straight arms · back level", needsBar: true, skill: true,
    description: "Straight arms, body level under the bar, knees tucked.",
    cue: "Straight arms, pull the bar toward your hips. Knees tucked, back flat and level." },
  // Ring versions: they replace the base exercise when the user has rings.
  { id: "ring-row", variantOf: "australian-row", name: "Ring row", chain: "pull", step: 1, unit: "reps", base: 8, rest: 60, note: "feet on floor", tempo: "Pull fast · 2s down", needsBar: true,
    description: "Row on rings. The free hands let your wrists turn, and you choose the angle.",
    cue: "Body straight, rings at chest height. Pull the rings to your ribs, thumbs turning out." },
  { id: "ring-pushup", variantOf: "pushup", name: "Ring push-up", chain: "push", step: 2, unit: "reps", base: 6, rest: 90, note: "rings low", tempo: "2s down · turn out at top", needsBar: true,
    description: "Push-up with hands on low rings. The rings shake, your chest and core fix it.",
    cue: "Rings a hand off the floor. Keep them close to your body, turn them out as you lock out." },
  { id: "ring-support-hold", variantOf: "support-hold", name: "Ring support hold", chain: "dip", step: 2, unit: "s", base: 15, rest: 60, tempo: "Rings in · turn out", needsBar: true,
    description: "Support hold on rings. Much harder than bars: the rings want to drift apart.",
    cue: "Rings pressed into your sides, arms locked, thumbs turned out. Stay still." },
  { id: "ring-dip", variantOf: "dip", name: "Ring dip", chain: "dip", step: 4, unit: "reps", base: 4, rest: 120, note: "full range", tempo: "Rings in · 2s down · turn out", needsBar: true,
    description: "Dip on rings. Unstable at the bottom, so every rep counts more.",
    cue: "Rings close to your body the whole way. Shoulders below elbows, press up and turn the rings out." },
  { id: "ring-curl", variantOf: "bodyweight-curl", name: "Ring curl", chain: "biceps", step: 1, unit: "reps", base: 8, rest: 60, note: "rings at chest height", tempo: "Curl up · 3s down", needsBar: true,
    description: "Curl on rings. The rings let your wrists turn, so it's kind to your elbows.",
    cue: "Lean back, palms up. Curl the rings to your temples with elbows high. Three seconds down." },
  { id: "ring-triceps-extension", variantOf: "triceps-extension", name: "Ring triceps extension", chain: "triceps", step: 2, unit: "reps", base: 8, rest: 75, tempo: "Elbows still · 2s down", needsBar: true,
    description: "Triceps extension on rings. Steeper lean, harder rep.",
    cue: "Arms straight in front, lean in. Bend only the elbows until the rings pass your head, press back." },
];

export const byId = new Map(LIBRARY.map((e) => [e.id, e]));

/** The chain's links in order (ring versions are not links of their own). */
export const chainOf = (chain: Chain) => LIBRARY.filter((e) => e.chain === chain && !e.variantOf);

export const atStep = (chain: Chain, step: number) => chainOf(chain).find((e) => e.step === step)!;

/** The exercise a user actually does at a link: the ring version when they have rings and one exists. */
export const forEquipment = (e: Exercise, rings: boolean) => (rings && e.rings ? byId.get(e.rings)! : e);

export const skillOf = (chain: Chain) => chainOf(chain).find((e) => e.skill);
