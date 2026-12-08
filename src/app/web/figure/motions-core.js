// Core and skill motions: dead bug, hollow body, hanging knee raise, tuck front lever, muscle-up, pike push-up and
// wall handstand. `hang` and `pull` come from the upper-body motions.
import { V, dir2, at, ik } from "./rig.js";

export function coreMotions(D, r, { hang, pull }) {
  const { ARM, L, LEG, plank, finish } = r;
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

  return {
    "dead-bug": deadBug, "hollow-body-hold": hollow, "hanging-knee-raise": kneeRaise, "tuck-front-lever": tuckLever,
    "muscle-up": muscleUp, "pike-pushup": pike, "wall-handstand": wallHandstand,
  };
}
