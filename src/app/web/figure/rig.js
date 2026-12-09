// Shared rig for the 3D motions: vector helpers, two-bone IK, a bisection solver, and the body measures (D)
// turned into the building blocks every chain uses (a straight plank, finishing the arms, pivoting on the toes).
import { Vector3 } from "three";

export const V = (x, y, z = 0) => new Vector3(x, y, z);
export const dir2 = (x, y) => V(x, y).normalize();
export const at = (p, z) => p.clone().setZ(z);

/** Two-bone IK: the elbow (or knee) between A and C, bent toward `pole`. */
export function ik(A, C, a, b, pole) {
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
export function solve(fn, lo, hi) {
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fn(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

/** Lengths and pose builders that depend on the measured body D. */
export function rig(D) {
  const ARM = D.upper + D.fore;
  const L = D.shin + D.thigh + D.torso;
  const LEG = (D.thigh + D.shin) * 0.98; // a leg almost straight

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
  return { ARM, L, LEG, plank, finish, footDir, ankle, shoulderOnToes, shoulderY };
}
