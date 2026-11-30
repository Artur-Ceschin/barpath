// Fixed exercise library: three progression chains. The plan may only contain these exercises.

export type Chain = "pull" | "push" | "core";
export const CHAINS: Chain[] = ["pull", "push", "core"];
export const CHAIN_LABEL: Record<Chain, string> = { pull: "Pull", push: "Push", core: "Core" };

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
  description: string;
  cue: string;
  /** Needs a pull-up bar or rings. */
  needsBar?: boolean;
  /** Skill progression: Pro only. */
  skill?: boolean;
}

export const LIBRARY: Exercise[] = [
  // Pull
  { id: "australian-row", name: "Australian row", chain: "pull", step: 1, unit: "reps", base: 8, rest: 60, note: "feet on floor",
    description: "Horizontal pull under a low bar or sturdy table. Body straight, chest to the bar.",
    cue: "Squeeze glutes, body in one line. Pull the bar to your lower chest. Two seconds down." },
  { id: "negative-pullup", name: "Negative pull-up", chain: "pull", step: 2, unit: "reps", base: 5, rest: 90, note: "5s lower", needsBar: true,
    description: "Jump to the top, lower for five seconds. Builds the strength to pull.",
    cue: "Chin over the bar, then lower for a slow five count. Shoulders down, no drop at the bottom." },
  { id: "pullup", name: "Pull-up", chain: "pull", step: 3, unit: "reps", base: 5, rest: 120, note: "dead hang", needsBar: true,
    description: "Dead hang to chin over bar. The one everyone asks about.",
    cue: "Start from a dead hang. Pull your chest to the bar, elbows to your ribs. No kipping." },
  { id: "weighted-pullup", name: "Weighted pull-up", chain: "pull", step: 4, unit: "reps", base: 5, rest: 150, note: "add 5 lb", needsBar: true,
    description: "Add load in small steps once you own sets of eight.",
    cue: "Backpack or plate, same strict rep. Dead hang to chin over bar, every time." },
  { id: "muscle-up", name: "Muscle-up", chain: "pull", step: 5, unit: "reps", base: 3, rest: 180, note: "strict", needsBar: true, skill: true,
    description: "Pull, transition, press. The end of this chain.",
    cue: "Pull hard to your lower chest, lean over the bar, press to lockout." },
  // Push
  { id: "incline-pushup", name: "Incline push-up", chain: "push", step: 1, unit: "reps", base: 8, rest: 60, note: "hands on a bench",
    description: "Push-up with your hands raised. Lower the surface as you get stronger.",
    cue: "Hands under shoulders, body in one line. Chest to the edge, full lockout at the top." },
  { id: "pushup", name: "Push-up", chain: "push", step: 2, unit: "reps", base: 8, rest: 75, note: "full range",
    description: "Chest to a fist off the floor, arms locked at the top.",
    cue: "Elbows at 45 degrees, chest a fist off the floor. Brace like a plank the whole set." },
  { id: "diamond-pushup", name: "Diamond push-up", chain: "push", step: 3, unit: "reps", base: 6, rest: 90, note: "hands together",
    description: "Hands close together. More triceps, less margin for sloppy reps.",
    cue: "Thumbs and index fingers touch under your chest. Elbows stay tight to your ribs." },
  { id: "pike-pushup", name: "Pike push-up", chain: "push", step: 4, unit: "reps", base: 6, rest: 90, note: "hips high",
    description: "Hips high, pressing overhead. The bridge to handstand work.",
    cue: "Hips high, head travels in front of your hands. Lower the crown of your head to the floor." },
  { id: "wall-handstand", name: "Wall handstand", chain: "push", step: 5, unit: "s", base: 20, rest: 90, skill: true,
    description: "Chest to the wall, straight line from wrists to toes.",
    cue: "Walk your feet up, chest to the wall. Push the floor away, ribs in, legs squeezed." },
  // Core
  { id: "dead-bug", name: "Dead bug", chain: "core", step: 1, unit: "reps", base: 10, rest: 45, note: "slow",
    description: "Opposite arm and leg reach while your low back stays down.",
    cue: "Low back glued to the floor. Reach opposite arm and leg, exhale as you extend." },
  { id: "hollow-body-hold", name: "Hollow body hold", chain: "core", step: 2, unit: "s", base: 20, rest: 45,
    description: "The base shape of every bar skill.",
    cue: "Lower back pressed down, arms by your ears. Shorten the lever before you lose the shape." },
  { id: "hanging-knee-raise", name: "Hanging knee raise", chain: "core", step: 3, unit: "reps", base: 8, rest: 60, note: "no swing", needsBar: true,
    description: "Hang and curl your knees to your chest.",
    cue: "Dead hang, then curl your knees to your chest. Lower under control, no swinging." },
  { id: "tuck-front-lever", name: "Tuck front lever", chain: "core", step: 4, unit: "s", base: 10, rest: 90, needsBar: true, skill: true,
    description: "Straight arms, body level under the bar, knees tucked.",
    cue: "Straight arms, pull the bar toward your hips. Knees tucked, back flat and level." },
];

export const byId = new Map(LIBRARY.map((e) => [e.id, e]));

export const chainOf = (chain: Chain) => LIBRARY.filter((e) => e.chain === chain);

export const atStep = (chain: Chain, step: number) => chainOf(chain).find((e) => e.step === step)!;
