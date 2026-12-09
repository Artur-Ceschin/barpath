// Leg motions: squats, split squats and the pistol, standing on the floor.
import { V, dir2, at, ik, solve } from "./rig.js";

export function legMotions(D, r) {
  const { ARM, LEG, finish } = r;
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
  const flat = dir2(1, -0.45);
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

  return {
    "assisted-squat": assistedSquat, squat, "split-squat": splitSquat, "bulgarian-split-squat": bulgarian, "pistol-squat": pistol,
  };
}
