// Exercise animations: a side-view skeleton with fixed bone lengths, posed with forward kinematics
// (angles) and two-bone inverse kinematics (hand/foot targets), sampled into frames for SVG <animate>.
//
// Coordinates: viewBox 240 × h, y grows downward, angles in degrees (0 = right, 90 = down, -90 = up).
// Ground contact for hands and feet is y = 186 (the floor line is drawn at h - 8).

type Pt = [number, number];
/** A limb is either posed by angles (upper, lower) or reaches for a target; `pole` picks the elbow/knee side. */
type Limb = { deg: [number, number] } | { to: Pt; pole: Pt };
interface Pose {
  /** Root: give the hip or the shoulder; `torso` is the hip → shoulder angle. */
  hip?: Pt;
  sh?: Pt;
  torso: number;
  /** Head tilt relative to the torso line. */
  head?: number;
  arm: Limb;
  leg: Limb;
  /** Far-side limbs (drawn dimmer). Default: same as the near side. */
  arm2?: Limb;
  leg2?: Limb;
}
interface Anim {
  h?: number;
  floor?: boolean;
  props?: string;
  grip?: boolean;
  load?: boolean;
  /** Loop length in seconds. */
  dur: number;
  /** [time 0..1, pose]; the loop returns to the first pose at t = 1. */
  keys: [number, Pose][];
  /** Key shown when the viewer prefers reduced motion (default 1). */
  still?: number;
}

export const BONES = { torso: 46, neck: 14, upperArm: 26, forearm: 24, thigh: 40, shin: 40 };
const G = 186;
const FRAMES = 24;

// ------------------------------------------------------------------ math
const rad = (d: number) => (d * Math.PI) / 180;
const dir = (d: number): Pt => [Math.cos(rad(d)), Math.sin(rad(d))];
const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k];
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Two-bone IK: joint and end positions reaching from `root` toward `to`, bending toward `pole`. */
export function ik(root: Pt, to: Pt, pole: Pt, l1: number, l2: number): [Pt, Pt] {
  const d = Math.min(Math.max(dist(root, to), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = Math.atan2(to[1] - root[1], to[0] - root[0]);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const [j1, j2] = [base + a, base - a].map((t) => [root[0] + l1 * Math.cos(t), root[1] + l1 * Math.sin(t)] as Pt);
  const joint = dist(j1!, pole) < dist(j2!, pole) ? j1! : j2!;
  return [joint, [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)]];
}

function limb(root: Pt, spec: Limb, l1: number, l2: number): [Pt, Pt] {
  if ("deg" in spec) {
    const j = add(root, dir(spec.deg[0]), l1);
    return [j, add(j, dir(spec.deg[1]), l2)];
  }
  return ik(root, spec.to, spec.pole, l1, l2);
}

/** Joint positions for one pose: head, shoulder, elbow, hand, hip, knee, foot, elbow2, hand2, knee2, foot2. */
export function solve(p: Pose): Pt[] {
  const t = dir(p.torso);
  const hip = p.hip ?? add(p.sh!, t, -BONES.torso);
  const sh = p.sh ?? add(p.hip!, t, BONES.torso);
  const head = add(sh, dir(p.torso + (p.head ?? 0)), BONES.neck);
  const [elbow, hand] = limb(sh, p.arm, BONES.upperArm, BONES.forearm);
  const [knee, foot] = limb(hip, p.leg, BONES.thigh, BONES.shin);
  const [elbow2, hand2] = limb(sh, p.arm2 ?? p.arm, BONES.upperArm, BONES.forearm);
  const [knee2, foot2] = limb(hip, p.leg2 ?? p.leg, BONES.thigh, BONES.shin);
  return [head, sh, elbow, hand, hip, knee, foot, elbow2, hand2, knee2, foot2];
}

/** Linear blend of two poses with the same shape (numbers, points, limbs). */
function blend<T>(a: T, b: T, u: number): T {
  if (typeof a === "number") return (a + ((b as number) - a) * u) as T;
  if (Array.isArray(a)) return a.map((v, i) => blend(v, (b as unknown[])[i], u)) as T;
  if (a && typeof a === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(a)) out[k] = blend((a as never)[k], (b as never)[k], u);
    return out as T;
  }
  return a;
}

const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u);

/** Fills optional fields so every keyframe has the same shape and can be blended. */
const full = (p: Pose): Pose => ({ head: 0, arm2: p.arm, leg2: p.leg, ...p });

function poseAt(keys: [number, Pose][], t: number): Pose {
  const loop = [...keys, [1, keys[0]![1]] as [number, Pose]].map(([k, p]) => [k, full(p)] as [number, Pose]);
  for (let i = 0; i < loop.length - 1; i++) {
    const [t0, p0] = loop[i]!;
    const [t1, p1] = loop[i + 1]!;
    if (t >= t0 && t <= t1) return blend(p0, p1, t1 === t0 ? 0 : ease((t - t0) / (t1 - t0)));
  }
  return keys[0]![1];
}

// ------------------------------------------------------------------ poses
const BAR_HANG: Pose = { sh: [122, 79], torso: -91, arm: { to: [124, 30], pole: [150, 55] }, leg: { deg: [95, 108] }, leg2: { deg: [99, 113] } };
const BAR_TOP: Pose = { sh: [116, 33], torso: -96, arm: { to: [124, 30], pole: [146, 58] }, leg: { deg: [95, 108] }, leg2: { deg: [99, 113] } };
const pullup = (dur: number, load = false): Anim => ({
  h: 240, floor: false, props: "M56 30H184", grip: true, load, dur,
  keys: [[0, BAR_HANG], [0.35, BAR_TOP], [0.45, BAR_TOP]],
});

const PUSH_LEGS = { leg: { to: [59, G], pole: [90, 230] } as Limb };
const pushup = (elbowPole: Pt): Anim => ({
  dur: 3.4,
  keys: [
    [0, { sh: [176, 141], torso: -22, arm: { to: [180, G], pole: [200, 160] }, arm2: { to: [186, G], pole: [206, 160] }, ...PUSH_LEGS }],
    [0.58, { sh: [184, 170], torso: -8, arm: { to: [180, G], pole: elbowPole }, arm2: { to: [186, G], pole: elbowPole }, ...PUSH_LEGS }],
    [0.66, { sh: [184, 170], torso: -8, arm: { to: [180, G], pole: elbowPole }, arm2: { to: [186, G], pole: elbowPole }, ...PUSH_LEGS }],
  ],
});

const squatKeys = (stand: Pose, bottom: Pose): [number, Pose][] => [[0, stand], [0.42, bottom], [0.52, bottom]];


/** A gymnastic ring hanging from a strap: hand position (x, y) is the bottom of the ring. */
const RING = (x: number, y: number) => `M${x} 0V${y - 12}M${x - 6} ${y - 6}a6 6 0 1 0 12 0a6 6 0 1 0-12 0`;

// Dips: hands at (132, 90) on a dip station; legs bent behind.
const DIP_STATION = "M96 90H168M104 90V192M160 90V192";
const DIP_TOP: Pose = { sh: [128, 42], torso: -80, arm: { to: [132, 90], pole: [110, 66] }, leg: { deg: [94, 135] }, leg2: { deg: [98, 140] } };
const DIP_LOW: Pose = { sh: [142, 88], torso: -62, arm: { to: [132, 90], pole: [104, 58] }, leg: { deg: [100, 160] }, leg2: { deg: [104, 164] } };
const dipAnim = (props: string, load = false): Anim => ({
  floor: false, props, grip: true, load, dur: 3.6, keys: [[0, DIP_TOP], [0.5, DIP_LOW], [0.58, DIP_LOW]],
});
const holdAnim = (props: string, top: Pose, floor = false): Anim => ({
  floor, props, grip: true, dur: 3,
  keys: [[0, top], [0.5, { ...top, sh: [top.sh![0], top.sh![1] + 1.5] }]],
});

// Curls and triceps extensions: hands fixed on a low bar (or ring), body rigid, only the elbows bend.
const CURL_LOW: Pose = { sh: [148, 141], torso: -22, arm: { to: [150, 92], pole: [172, 122] }, leg: { to: [31, G], pole: [70, 210] } };
const CURL_TOP: Pose = { sh: [132, 120], torso: -32, arm: { to: [150, 92], pole: [176, 100] }, leg: { to: [31, G], pole: [70, 210] } };
const curlAnim = (props: string): Anim => ({ props, grip: true, dur: 3.6, keys: [[0, CURL_LOW], [0.3, CURL_TOP], [0.38, CURL_TOP]] });
const EXT_TOP: Pose = { sh: [123, 95], torso: -45, arm: { to: [166, 120], pole: [150, 80] }, leg: { to: [40, G], pole: [80, 230] } };
const EXT_LOW: Pose = { sh: [148, 130], torso: -45, arm: { to: [166, 120], pole: [172, 152] }, leg: { to: [40, G], pole: [80, 230] } };
const extAnim = (props: string): Anim => ({ props, grip: true, dur: 3.4, keys: [[0, EXT_TOP], [0.5, EXT_LOW], [0.58, EXT_LOW]] });

const ANIMS: Record<string, Anim> = {
  // ---- pull
  "australian-row": { ...ANIMS_ROW(), props: "M92 92H226M212 92V192" },
  "negative-pullup": { ...pullup(7), keys: [[0, BAR_HANG], [0.08, BAR_TOP], [0.18, BAR_TOP], [0.9, BAR_HANG]] },
  "chin-up": pullup(3.2),
  "pullup": pullup(3.2),
  "weighted-pullup": pullup(3.6, true),
  "muscle-up": {
    h: 280, floor: false, props: "M56 76H184", grip: true, dur: 4.4, still: 3,
    keys: [
      [0, { sh: [122, 125], torso: -91, arm: { to: [124, 76], pole: [150, 100] }, leg: { deg: [95, 108] }, leg2: { deg: [99, 113] } }],
      [0.3, { sh: [118, 84], torso: -100, arm: { to: [124, 76], pole: [146, 104] }, leg: { deg: [102, 118] }, leg2: { deg: [106, 122] } }],
      [0.45, { sh: [136, 70], torso: -60, arm: { to: [124, 76], pole: [100, 110] }, leg: { deg: [110, 120] }, leg2: { deg: [114, 124] } }],
      [0.62, { sh: [124, 30], torso: -95, arm: { to: [124, 76], pole: [100, 52] }, leg: { deg: [95, 98] }, leg2: { deg: [99, 102] } }],
      [0.74, { sh: [124, 30], torso: -95, arm: { to: [124, 76], pole: [100, 52] }, leg: { deg: [95, 98] }, leg2: { deg: [99, 102] } }],
    ],
  },
  // ---- push
  "incline-pushup": {
    props: "M150 140H214M156 140V192M208 140V192", grip: true, dur: 3.4,
    keys: [
      [0, { sh: [166, 90], torso: -49.5, arm: { to: [172, 136], pole: [194, 110] }, leg: { to: [84, G], pole: [120, 230] } }],
      [0.58, { sh: [186, 116], torso: -34.5, arm: { to: [172, 136], pole: [160, 104] }, leg: { to: [84, G], pole: [120, 230] } }],
      [0.66, { sh: [186, 116], torso: -34.5, arm: { to: [172, 136], pole: [160, 104] }, leg: { to: [84, G], pole: [120, 230] } }],
    ],
  },
  "pushup": pushup([160, 158]),
  "diamond-pushup": { ...pushup([170, 150]), dur: 3.6 },
  "pike-pushup": {
    dur: 3.4,
    keys: [
      [0, { hip: [106, 110], torso: 42, arm: { to: [154, G], pole: [176, 150] }, leg: { to: [78, G], pole: [60, 140] } }],
      [0.58, { hip: [112, 114], torso: 64, arm: { to: [154, G], pole: [130, 150] }, leg: { to: [78, G], pole: [60, 140] } }],
      [0.66, { hip: [112, 114], torso: 64, arm: { to: [154, G], pole: [130, 150] }, leg: { to: [78, G], pole: [60, 140] } }],
    ],
  },
  "wall-handstand": {
    props: "M214 0V192", dur: 3,
    keys: [
      [0, { sh: [186, 138], torso: 90, arm: { to: [186, G], pole: [160, 160] }, leg: { deg: [-89, -89] }, leg2: { deg: [-91, -89] } }],
      [0.5, { sh: [186, 138], torso: 92, arm: { to: [186, G], pole: [160, 160] }, leg: { deg: [-90, -90] }, leg2: { deg: [-92, -90] } }],
    ],
  },
  // ---- dips
  "bench-dip": {
    props: "M60 130H120M66 130V192M114 130V192", grip: true, dur: 3.4,
    keys: [
      [0, { sh: [114, 82], torso: -90, arm: { to: [112, 130], pole: [96, 106] }, leg: { to: [166, G], pole: [150, 110] } }],
      [0.5, { sh: [118, 112], torso: -88, arm: { to: [112, 130], pole: [84, 100] }, leg: { to: [166, G], pole: [150, 120] } }],
      [0.58, { sh: [118, 112], torso: -88, arm: { to: [112, 130], pole: [84, 100] }, leg: { to: [166, G], pole: [150, 120] } }],
    ],
  },
  "support-hold": holdAnim(DIP_STATION, DIP_TOP),
  "negative-dip": { ...dipAnim(DIP_STATION), dur: 7, keys: [[0, DIP_LOW], [0.08, DIP_TOP], [0.18, DIP_TOP], [0.9, DIP_LOW]] },
  "dip": dipAnim(DIP_STATION),
  "weighted-dip": dipAnim(DIP_STATION, true),
  "ring-support-hold": holdAnim(RING(132, 90), DIP_TOP),
  "ring-dip": dipAnim(RING(132, 90)),
  // ---- biceps and triceps
  "bodyweight-curl": curlAnim("M92 92H226M212 92V192"),
  "ring-curl": curlAnim(RING(150, 92)),
  "chin-up-hold": { ...holdAnim("M56 30H184", BAR_TOP), h: 240 },
  "close-chin-up": { ...pullup(3.8) },
  "bench-triceps-extension": {
    props: "M150 140H214M156 140V192M208 140V192", grip: true, dur: 3.4,
    keys: [
      [0, { sh: [166, 90], torso: -49.5, arm: { to: [172, 136], pole: [194, 110] }, leg: { to: [84, G], pole: [120, 230] } }],
      [0.5, { sh: [182, 126], torso: -36, arm: { to: [172, 136], pole: [196, 150] }, leg: { to: [84, G], pole: [120, 230] } }],
      [0.58, { sh: [182, 126], torso: -36, arm: { to: [172, 136], pole: [196, 150] }, leg: { to: [84, G], pole: [120, 230] } }],
    ],
  },
  "triceps-extension": extAnim("M150 120H226M212 120V192"),
  "ring-triceps-extension": extAnim(RING(166, 120)),
  // ---- ring versions of floor/bar moves
  "ring-row": { ...ANIMS_ROW(), props: RING(150, 92) },
  "ring-pushup": ringPushup(),
  // ---- legs
  "assisted-squat": {
    props: "M172 60V192", grip: true, dur: 3.6,
    keys: squatKeys(
      { hip: [134, 106], torso: -90, arm: { to: [166, 96], pole: [150, 140] }, leg: { to: [136, G], pole: [176, 146] }, leg2: { to: [144, G], pole: [186, 146] } },
      { hip: [106, 150], torso: -62, arm: { to: [166, 96], pole: [150, 140] }, leg: { to: [136, G], pole: [176, 146] }, leg2: { to: [144, G], pole: [186, 146] } },
    ),
  },
  "squat": {
    dur: 3.6,
    keys: squatKeys(
      { hip: [120, 106], torso: -90, arm: { deg: [95, 92] }, leg: { to: [122, G], pole: [160, 146] }, leg2: { to: [130, G], pole: [170, 146] } },
      { hip: [92, 150], torso: -55, arm: { deg: [-5, 0] }, leg: { to: [122, G], pole: [160, 146] }, leg2: { to: [130, G], pole: [170, 146] } },
    ),
  },
  "split-squat": {
    dur: 3.4,
    keys: [
      [0, { hip: [124, 114], torso: -88, arm: { deg: [96, 90] }, leg: { to: [160, G], pole: [200, 140] }, leg2: { to: [88, G], pole: [110, 210] } }],
      [0.45, { hip: [122, 148], torso: -88, arm: { deg: [96, 90] }, leg: { to: [160, G], pole: [200, 140] }, leg2: { to: [88, G], pole: [110, 210] } }],
      [0.55, { hip: [122, 148], torso: -88, arm: { deg: [96, 90] }, leg: { to: [160, G], pole: [200, 140] }, leg2: { to: [88, G], pole: [110, 210] } }],
    ],
  },
  "bulgarian-split-squat": {
    props: "M30 150H82M36 150V192M76 150V192", dur: 3.6,
    keys: [
      [0, { hip: [132, 112], torso: -86, arm: { deg: [96, 90] }, leg: { to: [164, G], pole: [204, 140] }, leg2: { to: [70, 144], pole: [100, 210] } }],
      [0.45, { hip: [128, 150], torso: -80, arm: { deg: [96, 90] }, leg: { to: [164, G], pole: [204, 140] }, leg2: { to: [70, 144], pole: [100, 210] } }],
      [0.55, { hip: [128, 150], torso: -80, arm: { deg: [96, 90] }, leg: { to: [164, G], pole: [204, 140] }, leg2: { to: [70, 144], pole: [100, 210] } }],
    ],
  },
  "pistol-squat": {
    dur: 4.2,
    keys: squatKeys(
      { hip: [122, 106], torso: -90, arm: { deg: [5, 5] }, leg: { to: [122, G], pole: [170, 146] }, leg2: { deg: [75, 80] } },
      { hip: [108, 166], torso: -50, arm: { deg: [-8, -8] }, leg: { to: [122, G], pole: [170, 146] }, leg2: { deg: [2, 2] } },
    ),
  },
  // ---- core
  "dead-bug": {
    dur: 6,
    keys: [
      [0, { sh: [154, 180], torso: 0, head: -10, arm: { deg: [-90, -90] }, leg: { deg: [270, 180] } }],
      [0.25, { sh: [154, 180], torso: 0, head: -10, arm: { deg: [-15, -10] }, arm2: { deg: [-90, -90] }, leg: { deg: [184, 184] }, leg2: { deg: [270, 180] } }],
      [0.5, { sh: [154, 180], torso: 0, head: -10, arm: { deg: [-90, -90] }, arm2: { deg: [-90, -90] }, leg: { deg: [270, 180] }, leg2: { deg: [270, 180] } }],
      [0.75, { sh: [154, 180], torso: 0, head: -10, arm: { deg: [-90, -90] }, arm2: { deg: [-15, -10] }, leg: { deg: [270, 180] }, leg2: { deg: [184, 184] } }],
    ],
  },
  "hollow-body-hold": {
    dur: 3.2,
    keys: [
      [0, { hip: [110, 180], torso: -12, head: -10, arm: { deg: [-10, -8] }, leg: { deg: [192, 190] } }],
      [0.5, { hip: [110, 180], torso: -14, head: -10, arm: { deg: [-12, -10] }, leg: { deg: [194, 192] } }],
    ],
  },
  "hanging-knee-raise": {
    h: 240, floor: false, props: "M56 30H184", grip: true, dur: 3,
    keys: [
      [0, BAR_HANG],
      [0.35, { ...BAR_HANG, sh: [121, 79], torso: -88, leg: { deg: [-25, 75] }, leg2: { deg: [-22, 78] } }],
      [0.45, { ...BAR_HANG, sh: [121, 79], torso: -88, leg: { deg: [-25, 75] }, leg2: { deg: [-22, 78] } }],
    ],
  },
  "tuck-front-lever": {
    floor: false, props: "M56 40H184", grip: true, dur: 3,
    keys: [
      [0, { sh: [118, 88], torso: 180, arm: { to: [120, 40], pole: [140, 64] }, leg: { deg: [215, 10] }, leg2: { deg: [211, 14] } }],
      [0.5, { sh: [118, 90], torso: 180, arm: { to: [120, 40], pole: [140, 64] }, leg: { deg: [214, 12] }, leg2: { deg: [210, 16] } }],
    ],
  },
};

function ANIMS_ROW(): Anim {
  return {
    props: "", grip: true, dur: 3.2,
    keys: [
      [0, { sh: [148, 141], torso: -22, arm: { to: [150, 92], pole: [170, 120] }, leg: { to: [31, G], pole: [70, 210] } }],
      [0.25, { sh: [134, 114], torso: -36, arm: { to: [150, 92], pole: [120, 118] }, leg: { to: [31, G], pole: [70, 210] } }],
      [0.35, { sh: [134, 114], torso: -36, arm: { to: [150, 92], pole: [120, 118] }, leg: { to: [31, G], pole: [70, 210] } }],
    ],
  };
}

/** Push-up with hands on low rings (a hand off the floor). */
function ringPushup(): Anim {
  const legs = { leg: { to: [59, G], pole: [90, 230] } as Limb };
  const top: Pose = { sh: [176, 131], torso: -28, arm: { to: [182, 176], pole: [202, 150] }, ...legs };
  const low: Pose = { sh: [184, 160], torso: -14, arm: { to: [182, 176], pole: [160, 150] }, ...legs };
  return { props: RING(182, 176), grip: true, dur: 3.6, keys: [[0, top], [0.58, low], [0.66, low]] };
}

export interface Figure {
  h: number;
  floor: boolean;
  props: string | null;
  grip: boolean;
  load: boolean;
  dur: number;
  /** Frame index to show still (reduced motion). */
  still: number;
  /** FRAMES + 1 frames (last = first), each 22 numbers: 11 joints × [x, y], rounded to 0.1. */
  frames: number[][];
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function figureFor(id: string): Figure | null {
  const a = ANIMS[id];
  if (!a) return null;
  const frames: number[][] = [];
  for (let i = 0; i <= FRAMES; i++) frames.push(solve(poseAt(a.keys, i / FRAMES)).flat().map(r1));
  const stillKey = a.keys[a.still ?? 1] ?? a.keys[0]!;
  return {
    h: a.h ?? 200, floor: a.floor ?? true, props: a.props ?? null, grip: !!a.grip, load: !!a.load, dur: a.dur,
    still: Math.round(stillKey[0] * FRAMES), frames,
  };
}

export const ANIMATED = Object.keys(ANIMS);
