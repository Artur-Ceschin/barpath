// Upper-body motions: push-ups, rows and curls under a low bar, pull-ups and chin-ups, triceps extensions and dips.
import { V, dir2, at, ik, solve } from "./rig.js";

export function upperMotions(D, r) {
  const { ARM, L, plank, finish, footDir, ankle, shoulderOnToes, shoulderY } = r;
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

  return {
    press, hang, pull,
    motions: {
      pushup, "incline-pushup": incline, "diamond-pushup": diamond,
      "australian-row": row, pullup, "chin-up": chinup, "negative-pullup": negative, "weighted-pullup": weighted,
      "bodyweight-curl": curl, "chin-up-hold": chinHold, "close-chin-up": closeChin,
      "bench-triceps-extension": benchExtension, "triceps-extension": barExtension,
      "bench-dip": benchDip, "support-hold": supportHold, "negative-dip": negativeDip, dip, "weighted-dip": weightedDip,
    },
  };
}
