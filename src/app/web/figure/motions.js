// Exercise motions for the 3D figure, keyed by library id. Each one turns p (0 = start position,
// 1 = the other end) into joint positions; figure3d.js turns the bones to match. `stills` are the
// positions of the how-to steps, drawn at `still.aspect` (long bodies get landscape frames).
//
// Frame: x = forward, y = up, z = the body's left. Lengths in meters, measured from the model (D).
import { Vector3 } from "three";

export const V = (x, y, z = 0) => new Vector3(x, y, z);
const dir2 = (x, y) => V(x, y).normalize();
const at = (p, z) => p.clone().setZ(z);

/** Two-bone IK: the elbow (or knee) between A and C, bent toward `pole`. */
function ik(A, C, a, b, pole) {
  const AC = C.clone().sub(A);
  const d = Math.min(AC.length(), a + b - 1e-4);
  const dir = AC.normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  const p = pole.clone().sub(A);
  p.sub(dir.clone().multiplyScalar(p.dot(dir))).normalize();
  return [A.clone().addScaledVector(dir, along).addScaledVector(p, h), A.clone().addScaledVector(dir, d)];
}

/** Smallest angle in [lo, hi] where fn(angle) crosses 0 (fn increasing). */
function solve(fn, lo, hi) {
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fn(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

export function buildMotions(D) {
  const ARM = D.upper + D.fore;
  const L = D.shin + D.thigh + D.torso;

  /** A straight body from the ankles, at angle th above the floor (push-up, row). */
  function plank(ankleC, th, chestUp) {
    const u = V(Math.cos(th), Math.sin(th));
    const up = V(-Math.sin(th), Math.cos(th));
    const kC = ankleC.clone().addScaledVector(u, D.shin);
    const hC = kC.clone().addScaledVector(u, D.thigh);
    return {
      u, f: chestUp ? up : up.clone().negate(), sC: hC.clone().addScaledVector(u, D.torso), pC: hC,
      hipL: at(hC, D.hip), hipR: at(hC, -D.hip), kL: at(kC, D.hip * 0.9), kR: at(kC, -D.hip * 0.9),
      aL: at(ankleC, D.hip * 0.85), aR: at(ankleC, -D.hip * 0.85),
    };
  }

  function finish(b, hands, pole, footDir) {
    b.sL = at(b.sC, D.sh); b.sR = at(b.sC, -D.sh);
    [b.eL, b.wL] = ik(b.sL, hands[0], D.upper, D.fore, b.sL.clone().add(pole(1)));
    [b.eR, b.wR] = ik(b.sR, hands[1], D.upper, D.fore, b.sR.clone().add(pole(-1)));
    b.tL = b.aL.clone().addScaledVector(footDir, D.foot); b.tR = b.aR.clone().addScaledVector(footDir, D.foot);
    return b;
  }

  // On the toes (push-ups, triceps extensions): the toes stay planted, the body pivots around them at angle th.
  const footDir = (th) => V(Math.sin(th), -Math.cos(th)).multiplyScalar(0.85).add(V(-Math.cos(th), -Math.sin(th)).multiplyScalar(0.5)).normalize();
  const ankle = (th) => { const fd = footDir(th); return V(-fd.x * D.foot, 0.025 - fd.y * D.foot); };
  const shoulderOnToes = (th) => ankle(th).add(V(Math.cos(th), Math.sin(th)).multiplyScalar(L));
  const shoulderY = (th) => shoulderOnToes(th).y;

  /** Push-ups. Hands at handY (the floor, or a bench edge drawn as a low bar), handZ apart.
   *  Top: arms almost straight; bottom: chest low. */
  function press({ handY = 0.04, handZ = 0.25, handBack = 0, bench = false, pole, ...rest }) {
    const reach = Math.sqrt((ARM * 0.985) ** 2 - (D.sh - handZ) ** 2); // hands closer or wider than the shoulders
    const top = solve((th) => shoulderY(th) - (handY + 0.005 + reach), 0, 1.4);
    const bottom = solve((th) => shoulderY(th) - (handY + 0.23), 0, 1.4);
    const handX = ankle(top).x + L * Math.cos(top) + 0.02 - handBack;
    return {
      hand: { curl: 0.08, dir: V(1, -0.15, 0) },
      target: V(1.15, 0.3, 0), view: V(1.7, 1.0, 2.3), wide: true, bar: bench ? { x: handX, y: handY - 0.04, half: 0.45 } : undefined,
      phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.35 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.35], still: { aspect: 1.5, zoom: 1.6 },
      ...rest,
      pose(p) {
        const th = top + (bottom - top) * p;
        const hands = [V(handX, handY, handZ), V(handX, handY, -handZ)];
        return finish(plank(ankle(th), th, false), hands, pole, footDir(th));
      },
    };
  }

  const pushup = press({ work: { main: ["chest", "triceps"], help: ["delts", "abs"] }, pole: (s) => V(-0.8, 0.5, 0.6 * s) });
  // Hands together under the chest, elbows brushing the ribs on the way down.
  const diamond = press({ handZ: 0.06, handBack: 0.06, work: { main: ["triceps", "chest"], help: ["delts", "abs"] }, pole: (s) => V(-1, 0.45, 0.15 * s) });
  // Hands on a bench edge 45 cm up: a steeper body, so less of it to press.
  const incline = press({ handY: 0.45, bench: true, work: { main: ["chest", "triceps"], help: ["delts", "abs"] }, pole: (s) => V(-0.8, 0.5, 0.6 * s),
    target: V(0.85, 0.5, 0), view: V(1.7, 0.9, 2.3), still: { aspect: 1.4, zoom: 1.5 } });

  /** Leaning back under a low bar, heels on the floor (Australian row, bodyweight curl). The bar sits where
   *  straight arms meet it at the bottom; at the top the shoulders are `gap` from it. */
  function lean({ gap = 0.21, half = 0.28, overhead = 0, pole = (s) => V(-1, -0.45, 0.4 * s), ...rest }) {
    const heel = V(0, 0.075);
    const S = (th) => heel.clone().add(V(Math.cos(th), Math.sin(th)).multiplyScalar(L));
    const bottom = 0.4;
    // `overhead` moves the bar toward the head, so the arms reach over it (curl).
    const bar = S(bottom).addScaledVector(V(-Math.sin(bottom), Math.cos(bottom)), Math.sqrt(0.52 ** 2 - overhead ** 2))
      .addScaledVector(V(Math.cos(bottom), Math.sin(bottom)), overhead);
    const closest = Math.atan2(bar.y - heel.y, bar.x - heel.x); // the body's nearest pass to the bar
    const top = solve((th) => gap - S(th).distanceTo(bar), bottom, closest);
    return {
      hand: { curl: 0.95 },
      target: V(0.85, 0.55, 0), view: V(1.6, 0.85, 2.0), wide: true, bar: { x: bar.x, y: bar.y, half: 0.62 },
      phases: [{ to: 1, dur: 1 }, { to: 1, dur: 0.5 }, { to: 0, dur: 2 }, { to: 0, dur: 0.4 }],
      stills: [0, 0.5, 1, 0.6], still: { aspect: 1.2, zoom: 1.3 },
      ...rest,
      pose(p) {
        const th = bottom + (top - bottom) * p;
        const hands = [V(bar.x, bar.y, half), V(bar.x, bar.y, -half)];
        const foot = V(-Math.sin(th), Math.cos(th)).multiplyScalar(0.92).add(V(Math.cos(th), Math.sin(th)).multiplyScalar(0.35)).normalize();
        return finish(plank(heel, th, true), hands, pole, foot);
      },
    };
  }

  const row = lean({ work: { main: ["lats", "upperBack"], help: ["biceps", "delts"] } });
  // Palms up, elbows high and still: only the elbows bend, the forehead comes to the bar.
  const curl = lean({ overhead: 0.28, gap: 0.36, half: 0.2, hand: { curl: 0.95, thumbsOut: true }, pole: (s) => V(0.3, 1, 0.25 * s),
    work: { main: ["biceps"], help: ["forearms", "abs"] }, phases: [{ to: 1, dur: 1 }, { to: 1, dur: 0.4 }, { to: 0, dur: 3 }, { to: 0, dur: 0.4 }] });

  /** Hanging from a bar 2.25 m up. half = hands from the middle; the body rises behind the bar so
   *  the face clears it and the chest finishes close to it. */
  function hang({ half = 0.36, pole = (s) => V(0.25, -0.6, 1 * s), hand = { curl: 0.95 }, ...rest }) {
    const bar = { x: 0, y: 2.25, half: 0.75 };
    const reach = Math.sqrt(ARM * ARM - (half - D.sh) ** 2 - 0.04 ** 2) * 0.985;
    const low = bar.y - reach, high = bar.y - 0.1;
    return {
      hand, target: V(0, 1.45, 0), view: V(2.3, 0.5, 2.5), bar,
      phases: [{ to: 1, dur: 1.1 }, { to: 1, dur: 0.45 }, { to: 0, dur: 3 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.7], still: { aspect: 168 / 331, zoom: 1.12 },
      ...rest,
      pose(p) {
        const e = p * p * (3 - 2 * p);
        const sC = V(-0.03 - 0.15 * e, low + (high - low) * p);
        const u = dir2(-0.06 - 0.12 * e, 1); // lean back more on the way up
        const pC = sC.clone().addScaledVector(u, -D.torso);
        const b = { u, f: V(1, 0), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        const kneeDir = dir2(0.1 + 0.12 * e, -1), shinDir = dir2(-0.18 - 0.1 * e, -1); // legs come slightly forward
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          b["k" + s] = b["hip" + s].clone().addScaledVector(kneeDir, D.thigh).setZ(z * D.hip * 0.9);
          b["a" + s] = b["k" + s].clone().addScaledVector(shinDir, D.shin).setZ(z * D.hip * 0.8);
        }
        const hands = [V(bar.x, bar.y, half), V(bar.x, bar.y, -half)];
        return finish(b, hands, pole, dir2(0.55, -0.85));
      },
    };
  }

  const pull = { main: ["lats", "biceps"], help: ["forearms", "upperBack"] };
  const pullup = hang({ work: pull });
  // Shoulder-width, palms toward you: thumbs point out and the elbows travel forward.
  const chinup = hang({ half: D.sh + 0.03, hand: { curl: 0.95, thumbsOut: true }, pole: (s) => V(1, -0.6, 0.35 * s),
    work: { main: ["biceps", "lats"], help: ["forearms", "upperBack"] } });
  // Jump to the top, then five seconds down; the stills start at the top.
  const negative = hang({ work: pull, phases: [{ to: 1, dur: 0.6 }, { to: 1, dur: 0.5 }, { to: 0, dur: 5 }, { to: 0, dur: 0.8 }], stills: [1, 0.66, 0.33, 0] });
  // Same strict rep; the load (backpack or plate) is not drawn.
  const weighted = hang({ work: { main: ["lats", "biceps"], help: ["forearms", "abs"] } });

  /** Dips on parallel bars (`bars`, 1.3 m up, along x): straight arms at the top; at the bottom the shoulders
   *  sit just below the elbows, the torso leans in and the elbows go back. Knees bent, feet together behind.
   *  `range` maps p onto the depth (0 = top, 1 = bottom). */
  function support({ range = [0, 1], ...rest }) {
    const bars = { x: 0, y: 1.3, z: D.sh + 0.07, length: 1.2 };
    const hand = (s) => V(bars.x, bars.y, s * bars.z);
    const pole = (s) => V(-1, 0.3, 0.15 * s);
    const top = V(0.02, bars.y + Math.sqrt((ARM * 0.985) ** 2 - (bars.z - D.sh) ** 2));
    const elbowOver = (y) => { const s = V(0.1, y, D.sh); return ik(s, hand(1), D.upper, D.fore, s.clone().add(pole(1)))[0].y - y; };
    const bottom = V(0.1, solve((y) => 0.03 - elbowOver(y), bars.y + 0.05, top.y)); // shoulders 3 cm under the elbows
    return {
      hand: { curl: 0.9, thumb: V(1, 0, 0) }, bars, target: V(0.05, 1.25, 0), view: V(2.3, 0.45, 2.5),
      phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.4], still: { aspect: 0.62, zoom: 1.15 },
      ...rest,
      pose(p) {
        const t = range[0] + (range[1] - range[0]) * p;
        const sC = top.clone().lerp(bottom, t);
        const u = dir2(0.1 + 0.32 * t, 1); // lean in on the way down
        const pC = sC.clone().addScaledVector(u, -D.torso);
        const b = { u, f: V(1, 0), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          b["k" + s] = b["hip" + s].clone().addScaledVector(dir2(0.25, -1), D.thigh).setZ(z * D.hip * 0.7);
          b["a" + s] = b["k" + s].clone().addScaledVector(dir2(-1, -0.3), D.shin).setZ(z * 0.05);
        }
        return finish(b, [hand(1), hand(-1)], pole, dir2(-0.7, -0.7));
      },
    };
  }

  // Arms. Chin-up hold: pull to the top and stay there.
  const chinHold = hang({ half: D.sh + 0.03, hand: { curl: 0.95, thumbsOut: true }, pole: (s) => V(1, -0.6, 0.35 * s),
    work: { main: ["biceps"], help: ["lats", "forearms"] },
    phases: [{ to: 1, dur: 1.1 }, { to: 1, dur: 3 }, { to: 0, dur: 1.5 }, { to: 0, dur: 0.6 }], stills: [0, 0.5, 1, 1] });
  // Hands touching, palms toward you; slow up, three seconds down.
  const closeChin = hang({ half: 0.05, hand: { curl: 0.95, thumbsOut: true }, pole: (s) => V(1, -0.5, 0.3 * s),
    work: { main: ["biceps"], help: ["lats", "forearms"] }, phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.4 }, { to: 0, dur: 3 }, { to: 0, dur: 0.6 }] });
  // Triceps extensions: a high push-up where only the elbows bend, pointing at the bench; the head goes past the
  // hands. On a bench (high, easier) or a low bar (more bodyweight).
  function extension(handY) {
    const reach = ARM * 0.985, tilt = 0.6; // straight arms 34 degrees ahead of vertical at the top
    const top = solve((th) => shoulderY(th) - reach * Math.cos(tilt) - handY, 0, 1.4);
    const grip = V(shoulderOnToes(top).x + reach * Math.sin(tilt), handY);
    const bottom = solve((th) => shoulderY(th) - (handY - 0.06), 0, top); // forehead under the bar
    return {
      hand: { curl: 0.9 }, bar: { x: grip.x, y: handY, half: 0.45 }, work: { main: ["triceps"], help: ["abs", "delts"] },
      target: V(0.85, 0.5, 0), view: V(1.7, 0.9, 2.3), wide: true,
      phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.4], still: { aspect: 1.4, zoom: 1.5 },
      pose(p) {
        const th = top + (bottom - top) * p;
        const hands = [V(grip.x, handY, 0.2), V(grip.x, handY, -0.2)];
        return finish(plank(ankle(th), th, false), hands, (s) => V(0.6, -1, 0.05 * s), footDir(th));
      },
    };
  }
  const benchExtension = extension(0.7);
  const barExtension = extension(0.45);

  const dipWork = { main: ["chest", "triceps"], help: ["delts", "abs"] };
  const dip = support({ work: dipWork });
  // Jump to the top, then five seconds down; the stills start at the top.
  const negativeDip = support({ work: dipWork, phases: [{ to: 0, dur: 0.6 }, { to: 0, dur: 0.5 }, { to: 1, dur: 5 }, { to: 1, dur: 0.8 }], stills: [0, 0.33, 0.66, 1] });
  // Same strict rep; the load (backpack or belt) is not drawn.
  const weightedDip = support({ work: dipWork });
  // A timed hold: land on slightly bent arms, press to locked elbows and stay there.
  const supportHold = support({ range: [0.3, 0], work: { main: ["triceps", "delts"], help: ["chest", "abs"] },
    phases: [{ to: 1, dur: 0.8 }, { to: 1, dur: 3 }, { to: 0, dur: 0.8 }, { to: 0, dur: 0.6 }], stills: [0, 0.6, 1, 1] });

  const benchDip = (() => {
    // Hands on a bench edge 45 cm up behind the hips, heels on the floor, back close to the bench.
    const handY = 0.45, handZ = 0.2;
    const hand = (s) => V(0, handY, s * handZ);
    const pole = (s) => V(-1, 0.1, 0.2 * s);
    const top = V(0.13, handY + Math.sqrt((ARM * 0.985) ** 2 - (handZ - D.sh) ** 2 - 0.13 ** 2));
    const elbowOver = (y) => { const s = V(0.16, y, D.sh); return ik(s, hand(1), D.upper, D.fore, s.clone().add(pole(1)))[0].y - y; };
    const bottom = V(0.16, solve((y) => -elbowOver(y), handY + 0.05, top.y)); // upper arms level
    const heel = V(0.8, 0.09);
    return {
      hand: { curl: 0.6, dir: dir2(0.8, -0.6) }, bar: { x: -0.02, y: handY - 0.04, half: 0.45 },
      work: { main: ["triceps"], help: ["chest", "delts"] },
      target: V(0.35, 0.6, 0), view: V(1.7, 0.8, 2.3), wide: true,
      phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.4], still: { aspect: 1.3, zoom: 1.4 },
      pose(p) {
        const sC = top.clone().lerp(bottom, p);
        const u = dir2(0.08 + 0.07 * p, 1);
        const pC = sC.clone().addScaledVector(u, -D.torso);
        const b = { u, f: V(1, 0), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          const hip = b["hip" + s];
          [b["k" + s], b["a" + s]] = ik(hip, at(heel, z * D.hip * 1.1), D.thigh, D.shin, hip.clone().add(V(0.3, 1, 0)));
        }
        return finish(b, [hand(1), hand(-1)], pole, dir2(0.55, 0.83)); // toes up, heels down
      },
    };
  })();

  // Core. Lying on the back (dead bug, hollow body): hips on the floor, head toward -x, chest up; hands free.
  function supine(pose) {
    return { hand: { curl: 0.3 }, free: true, target: V(0.05, 0.35, 0), view: V(1.2, 1.3, 2.4), wide: true,
      still: { aspect: 1.5, zoom: 1.5 }, pose };
  }
  const limb = (from, dir, len) => from.clone().addScaledVector(dir, len);
  const turnTo = (a, b, t) => a.clone().lerp(b, t).normalize();

  // Dead bug: arms up and legs in a tabletop; the left arm reaches overhead while the right leg straightens.
  const deadBug = {
    ...supine((p) => {
      const pC = V(0, 0.11), sC = V(-D.torso, 0.13);
      const b = { u: dir2(-1, 0.04), f: V(0, 1), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
      for (const [s, z, reach] of [["L", 1, 0], ["R", -1, p]]) {
        const thigh = turnTo(V(0, 1), V(1, 0.12), reach), shin = turnTo(V(1, 0), V(1, 0.12), reach);
        b["k" + s] = limb(b["hip" + s], thigh, D.thigh).setZ(z * D.hip);
        b["a" + s] = limb(b["k" + s], shin, D.shin).setZ(z * D.hip);
      }
      const arm = (s, t) => limb(at(sC, s * D.sh), turnTo(V(0, 1), V(-1, 0.12), t), ARM * 0.985);
      return finish(b, [arm(1, p), arm(-1, 0)], (s) => V(0.2, 0, s), turnTo(V(0.3, 1), V(1, 0.6), p));
    }),
    work: { main: ["abs"], help: ["delts"] },
    phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.5 }, { to: 0, dur: 2 }, { to: 0, dur: 0.6 }], stills: [0, 0.5, 1, 0.3],
  };

  // Hollow body: from flat, shoulders and straight legs lift off the floor, arms by the ears; low back stays down.
  const hollow = {
    ...supine((p) => {
      const pC = V(0, 0.11);
      const u = turnTo(V(-1, 0), V(-1, 0.3), p), sC = limb(pC, u, D.torso);
      const b = { u, f: V(0, 1), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
      const leg = turnTo(V(1, 0.02), V(1, 0.3), p);
      for (const [s, z] of [["L", 1], ["R", -1]]) {
        b["k" + s] = limb(b["hip" + s], leg, D.thigh).setZ(z * D.hip * 0.6);
        b["a" + s] = limb(b["k" + s], leg, D.shin).setZ(z * D.hip * 0.4);
      }
      const arm = (s) => limb(at(sC, s * D.sh), turnTo(V(-0.3, 1), V(-1, 0.35), p), ARM * 0.985);
      return finish(b, [arm(1), arm(-1)], (s) => V(0, 0, s), leg);
    }),
    work: { main: ["abs"], help: ["delts"] },
    phases: [{ to: 1, dur: 1.2 }, { to: 1, dur: 3 }, { to: 0, dur: 1.2 }, { to: 0, dur: 0.6 }], stills: [0, 0.5, 1, 1],
  };

  // Hanging knee raise: a dead hang where only the legs move, knees curling up to the chest.
  const hangBase = hang({ work: pull });
  const kneeRaise = {
    ...hangBase,
    work: { main: ["abs"], help: ["forearms", "lats"] },
    phases: [{ to: 1, dur: 1 }, { to: 1, dur: 0.4 }, { to: 0, dur: 2 }, { to: 0, dur: 0.6 }], stills: [0, 0.5, 1, 0.5],
    pose(p) {
      const b = hangBase.pose(0);
      const thigh = dir2(Math.sin(0.15 + 1.75 * p), -Math.cos(0.15 + 1.75 * p)), shin = dir2(0.2 * (1 - p) - 0.1, -1);
      for (const [s, z] of [["L", 1], ["R", -1]]) {
        b["k" + s] = limb(b["hip" + s], thigh, D.thigh).setZ(z * D.hip * 0.9);
        b["a" + s] = limb(b["k" + s], shin, D.shin).setZ(z * D.hip * 0.8);
        b["t" + s] = limb(b["a" + s], dir2(0.55, -0.85), D.foot);
      }
      return b;
    },
  };

  // Tuck front lever: from a dead hang, straight arms pull the body back until the back is level under the bar,
  // knees tucked to the chest. Face up.
  const tuckLever = (() => {
    const bar = { x: 0, y: 2.25, half: 0.75 }, half = 0.36;
    const reach = Math.sqrt(ARM * ARM - (half - D.sh) ** 2) * 0.985;
    return {
      hand: { curl: 0.95 }, bar, work: { main: ["lats", "abs"], help: ["upperBack", "forearms"] },
      target: V(0.15, 1.6, 0), view: V(1.5, 0.4, 2.8), wide: true,
      phases: [{ to: 1, dur: 1.5 }, { to: 1, dur: 3 }, { to: 0, dur: 1.5 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 1], still: { aspect: 1.1, zoom: 1.2 },
      pose(p) {
        const e = p * p * (3 - 2 * p);
        const armAngle = 0.05 + 0.4 * e; // shoulders swing toward the head side of the bar
        const sC = V(-reach * Math.sin(armAngle), bar.y - reach * Math.cos(armAngle));
        const u = dir2(-Math.sin(e * Math.PI / 2), Math.cos(e * Math.PI / 2)); // head up -> head pointing back (-x)
        const pC = limb(sC, u, -D.torso);
        const b = { u, f: dir2(Math.cos(e * Math.PI / 2), Math.sin(e * Math.PI / 2)), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        // Thighs fold onto the chest, shins tuck back over them.
        const thigh = turnTo(dir2(0.1, -1), turnTo(u, b.f, 0.3), e), shin = turnTo(dir2(-0.1, -1), turnTo(u.clone().negate(), b.f, 0.25), e);
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          b["k" + s] = limb(b["hip" + s], thigh, D.thigh).setZ(z * D.hip * 0.9);
          b["a" + s] = limb(b["k" + s], shin, D.shin).setZ(z * D.hip * 0.8);
        }
        return finish(b, [V(bar.x, bar.y, half), V(bar.x, bar.y, -half)], (s) => V(0.3, 0, s), shin);
      },
    };
  })();

  // Legs. Standing: feet on the floor at `ankles` (per side), the hip where the movement puts it, knees solved by IK
  // and bent toward `kneePole`; `feet` gives each foot's direction (flat, on the toes, or laces down on a bench).
  function standing({ pC, u, ankles, kneePole, feet, hands, armPole = (s) => V(0, -1, 0.3 * s) }) {
    const sC = pC.clone().addScaledVector(u, D.torso);
    const b = { u, f: V(1, 0), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
    for (const [s, i] of [["L", 0], ["R", 1]]) {
      const hip = b["hip" + s];
      [b["k" + s], b["a" + s]] = ik(hip, ankles[i], D.thigh, D.shin, hip.clone().add(kneePole(i ? -1 : 1)));
    }
    finish(b, hands(sC), armPole, V(1, 0));
    b.tL = b.aL.clone().addScaledVector(feet[0], D.foot); b.tR = b.aR.clone().addScaledVector(feet[1], D.foot);
    return b;
  }
  const LEG = (D.thigh + D.shin) * 0.98, flat = dir2(1, -0.45);
  const armsForward = (sC) => [1, -1].map((s) => at(sC, s * D.sh).add(V(ARM * 0.985, 0.03)));
  const armsDown = (sC) => [1, -1].map((s) => at(sC, s * D.sh * 1.15).add(V(0.04, -ARM * 0.985)));
  const legsView = { target: V(0.1, 0.8, 0), view: V(2.2, 0.55, 2.6), still: { aspect: 0.7, zoom: 1.15 } };
  const legWork = { main: ["quads"], help: ["hamstrings", "abs"] };
  const squatTempo = [{ to: 1, dur: 3 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }];

  /** Two-foot squat: hips go back and down below the knees, the torso leans in to balance. */
  function squatMotion({ lean = 0.75, hands = armsForward, ...rest }) {
    const ankles = [V(0, 0.09, 0.15), V(0, 0.09, -0.15)];
    return {
      hand: { curl: 0.2 }, free: true, work: legWork, ...legsView, phases: squatTempo, stills: [0, 0.5, 1, 0.4],
      ...rest,
      pose(p) {
        const pC = V(-0.22 * p, 0.09 + LEG - (LEG - 0.32) * p);
        return standing({ pC, u: dir2(0.08 + (lean - 0.08) * p, 1), ankles, kneePole: (s) => V(1, 0, 0.3 * s), feet: [flat, flat], hands });
      },
    };
  }
  const squat = squatMotion({ work: { main: ["quads"], help: ["hamstrings", "calves", "abs"] } });
  // Hands on a rail at chest height in front (door frame or post): the support lets the torso stay upright.
  const rail = { x: 0.45, y: 1.0, half: 0.25 };
  const assistedSquat = squatMotion({ lean: 0.4, free: false, bar: rail, hand: { curl: 0.9 },
    hands: () => [V(rail.x, rail.y, 0.17), V(rail.x, rail.y, -0.17)] });

  /** Split stance: left foot forward flat, right foot back on its toes (or laces down on a bench). The hips sink
   *  straight down until the back knee nearly touches the floor (or the front thigh is level). */
  function split({ front, back, backFoot, bottom, ...rest }) {
    const pose = (y) => standing({ pC: V(-0.01, y), u: dir2(0.06, 1), ankles: [front, back], hands: armsDown,
      kneePole: (s) => (s > 0 ? V(1, 0, 0.1) : V(0.3, -1, 0)), feet: [flat, backFoot] });
    const top = Math.min(front.y + Math.sqrt(LEG ** 2 - front.x ** 2), back.y + Math.sqrt(LEG ** 2 - back.x ** 2));
    const low = solve((y) => bottom(pose(y)), 0.3, top);
    return {
      hand: { curl: 0.3 }, free: true, ...legsView, phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.4], ...rest,
      pose: (p) => pose(top + (low - top) * p),
    };
  }
  const splitSquat = split({ front: V(0.42, 0.09, 0.1), back: V(-0.42, 0.13, -0.1), backFoot: dir2(0.6, -0.8),
    bottom: (b) => b.kR.y - 0.09, work: legWork }); // back knee 9 cm off the floor
  // Back foot laces down on a bench 45 cm up; down until the front thigh is level.
  const bulgarian = split({ front: V(0.38, 0.09, 0.1), back: V(-0.6, 0.5, -0.1), backFoot: dir2(-1, -0.25),
    bottom: (b) => b.hipL.y - b.kL.y, bar: { x: -0.62, y: 0.43, half: 0.3 }, work: legWork });

  // Pistol: all the way down on the left leg, the right leg held straight out in front, arms forward.
  const pistol = {
    hand: { curl: 0.2 }, free: true, work: { main: ["quads"], help: ["hamstrings", "abs", "calves"] }, ...legsView,
    phases: [{ to: 1, dur: 3 }, { to: 1, dur: 0.4 }, { to: 0, dur: 1.5 }, { to: 0, dur: 0.8 }], stills: [0, 0.5, 1, 0.4],
    pose(p) {
      const pC = V(-0.25 * p, 0.09 + LEG - (LEG - 0.24) * p);
      const freeLeg = dir2(0.25 + 0.75 * p, -1 + 1.15 * p);
      const b = standing({ pC, u: dir2(0.1 + 0.8 * p, 1), kneePole: (s) => V(1, 0, 0.2 * s), feet: [flat, flat], hands: armsForward,
        ankles: [V(0, 0.09, 0.08), at(pC, -D.hip).addScaledVector(freeLeg, LEG).setZ(-0.1)] });
      b.tR = b.aR.clone().addScaledVector(dir2(0.4, 1), D.foot); // toes up on the free leg
      return b;
    },
  };

  // Skills. Pike push-up: hips high, feet on their toes; the head travels down and forward to the floor in front of
  // the hands. Legs stay straight, so the hips are solved from the feet and the shoulders.
  const pike = (() => {
    const handX = 1.0, reach = ARM * 0.985, toes = V(0.215, 0.1), tilt = 0.6;
    const top = V(handX - reach * Math.sin(tilt), 0.04 + reach * Math.cos(tilt)), bottom = V(handX - 0.1, 0.38); // head just off the floor
    return {
      hand: { curl: 0.08, dir: V(1, -0.15, 0) }, work: { main: ["delts", "triceps"], help: ["chest", "abs"] },
      target: V(0.6, 0.45, 0), view: V(1.5, 0.9, 2.5), wide: true,
      phases: [{ to: 1, dur: 2 }, { to: 1, dur: 0.3 }, { to: 0, dur: 1 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.5, 1, 0.4], still: { aspect: 1.3, zoom: 1.4 },
      pose(p) {
        const sC = top.clone().lerp(bottom, p);
        const [pC] = ik(toes, sC, LEG, D.torso, V(0.3, 2, 0)); // hips up between the feet and the shoulders
        const u = sC.clone().sub(pC).normalize();
        const b = { u, f: dir2(-u.y, u.x).negate(), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          const hip = b["hip" + s];
          [b["k" + s], b["a" + s]] = ik(hip, at(toes, z * D.hip * 0.85), D.thigh, D.shin, hip.clone().add(V(0.5, -1, 0)));
        }
        return finish(b, [V(handX, 0.04, 0.25), V(handX, 0.04, -0.25)], (s) => V(-0.6, 0.6, 0.5 * s), dir2(0.6, -0.8));
      },
    };
  })();

  // Wall handstand: from a plank with the feet low on the wall, the hands walk in and the feet walk up until the
  // body is straight, chest to the wall. Shoulders stay over the hands.
  const wallHandstand = (() => {
    const reach = ARM * 0.985, toeOff = 0.14;
    return {
      hand: { curl: 0.08, dir: V(1, -0.15, 0) }, wall: { x: 0 }, work: { main: ["delts", "triceps"], help: ["abs", "upperBack"] },
      target: V(0.55, 0.9, 0), view: V(2.4, 0.6, 2.2), wide: true,
      phases: [{ to: 1, dur: 3 }, { to: 1, dur: 3 }, { to: 0, dur: 2 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.4, 0.8, 1], still: { aspect: 1, zoom: 1.2 },
      pose(p) {
        const th = 0.15 + (Math.PI / 2 - 0.27) * p; // body angle above horizontal, feet up the wall
        const handX = toeOff + L * Math.cos(th);
        const sC = V(handX, 0.04 + reach);
        const b = plank(sC.clone().add(V(-Math.cos(th), Math.sin(th)).multiplyScalar(L)), -th, false);
        return finish(b, [V(handX, 0.04, 0.22), V(handX, 0.04, -0.22)], (s) => V(0.3, 0.3, s), dir2(-0.75, 0.66));
      },
    };
  })();

  // Muscle-up: keyframes for the shoulders and the torso, hands fixed on the bar; the elbows point forward under the
  // bar and back once the chest is over it.
  const muscleUp = (() => {
    const bar = { x: 0, y: 2.25, half: 0.75 }, half = 0.3, reach = Math.sqrt(ARM * ARM - (half - D.sh) ** 2) * 0.985;
    const keys = [ // [p, shoulder x, shoulder y, lean (x of the up direction)]
      [0, -0.03, bar.y - reach, -0.06], // dead hang
      [0.35, -0.24, bar.y - 0.14, -0.4], // explosive pull, chest to the bar, leaning back
      [0.6, -0.08, bar.y + 0.04, 0.45], // chest over the bar, leaning forward; the bar stays at the belly
      [0.75, -0.04, bar.y + 0.16, 0.35], // bottom of the dip
      [1, 0.03, bar.y + reach, 0.12], // locked out above the bar
    ];
    const at01 = (p, i) => { // linear between the two keys around p
      let k = 1;
      while (k < keys.length - 1 && p > keys[k][0]) k++;
      const [a, b] = [keys[k - 1], keys[k]];
      return a[i] + (b[i] - a[i]) * ((p - a[0]) / (b[0] - a[0]));
    };
    return {
      hand: { curl: 0.95 }, bar, work: { main: ["lats", "triceps"], help: ["biceps", "chest", "abs"] },
      target: V(0, 1.95, 0), view: V(2.4, 0.4, 2.6),
      phases: [{ to: 1, dur: 1.4 }, { to: 1, dur: 0.5 }, { to: 0, dur: 2.2 }, { to: 0, dur: 0.6 }],
      stills: [0, 0.35, 0.6, 1], still: { aspect: 0.55, zoom: 1.05 },
      pose(p) {
        const sC = V(at01(p, 1), at01(p, 2)), u = dir2(at01(p, 3), 1);
        const pC = sC.clone().addScaledVector(u, -D.torso);
        const b = { u, f: V(1, 0), sC, pC, hipL: at(pC, D.hip), hipR: at(pC, -D.hip) };
        const down = u.clone().negate();
        for (const [s, z] of [["L", 1], ["R", -1]]) {
          b["k" + s] = b["hip" + s].clone().addScaledVector(turnTo(down, V(1, 0), 0.12), D.thigh).setZ(z * D.hip * 0.9);
          b["a" + s] = b["k" + s].clone().addScaledVector(turnTo(down, V(-1, 0), 0.15), D.shin).setZ(z * D.hip * 0.8);
        }
        const over = Math.min(1, Math.max(0, (p - 0.45) / 0.2)); // elbows swing from forward to back over the bar
        const pole = (s) => V(0.25, -0.6, 0.6 * s).lerp(V(-1, 0.3, 0.15 * s), over);
        return finish(b, [V(bar.x, bar.y, half), V(bar.x, bar.y, -half)], pole, dir2(0.55, -0.85));
      },
    };
  })();

  // Ring versions: the same motion with the hands on gymnastic rings (strapped to an anchor 2.6 m up) instead of a
  // bar; `rings.y` is the grip height.
  const onRings = (base, y, extra = {}) => ({ ...base, bar: undefined, bars: undefined, rings: { y, top: 2.6 }, ...extra });
  const ringRow = onRings(row, row.bar.y);
  const ringCurl = onRings(curl, curl.bar.y);
  // Rings a hand off the floor: a push-up with the hands 14 cm up, gripping.
  const ringPushup = onRings(press({ handY: 0.14, handZ: 0.3, work: { main: ["chest", "triceps"], help: ["delts", "abs"] }, pole: (s) => V(-0.8, 0.5, 0.6 * s) }), 0.14, { hand: { curl: 0.9 } });
  // Thumbs turned out at the top: the hold that makes rings harder than bars.
  const ringSupport = onRings(supportHold, 1.3, { hand: { curl: 0.9, thumbsOut: true } });
  const ringDip = onRings(dip, 1.3);
  const ringExtension = onRings(barExtension, 0.45);

  return {
    pushup, "australian-row": row, pullup, "chin-up": chinup, "negative-pullup": negative, "weighted-pullup": weighted,
    "incline-pushup": incline, "diamond-pushup": diamond,
    "bodyweight-curl": curl, "chin-up-hold": chinHold, "close-chin-up": closeChin,
    "bench-triceps-extension": benchExtension, "triceps-extension": barExtension,
    "dead-bug": deadBug, "hollow-body-hold": hollow, "hanging-knee-raise": kneeRaise, "tuck-front-lever": tuckLever,
    "assisted-squat": assistedSquat, squat, "split-squat": splitSquat, "bulgarian-split-squat": bulgarian, "pistol-squat": pistol,
    "muscle-up": muscleUp, "pike-pushup": pike, "wall-handstand": wallHandstand,
    "ring-row": ringRow, "ring-pushup": ringPushup, "ring-support-hold": ringSupport, "ring-dip": ringDip, "ring-curl": ringCurl,
    "ring-triceps-extension": ringExtension,
    "bench-dip": benchDip, "support-hold": supportHold, "negative-dip": negativeDip, dip, "weighted-dip": weightedDip,
  };
}

const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
/** Where the motion is (p) after t seconds, looping through its phases. */
export function phaseAt(m, t) {
  const total = m.phases.reduce((s, ph) => s + ph.dur, 0);
  let x = t % total, from = m.phases[m.phases.length - 1].to;
  for (const ph of m.phases) {
    if (x < ph.dur) return from + (ph.to - from) * ease(x / ph.dur);
    x -= ph.dur; from = ph.to;
  }
  return from;
}
