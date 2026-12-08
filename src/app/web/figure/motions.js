// Exercise motions for the 3D figure, keyed by library id. Each one turns p (0 = start position,
// 1 = the other end) into joint positions; figure3d.js turns the bones to match. `stills` are the
// positions of the how-to steps, drawn at `still.aspect` (long bodies get landscape frames).
//
// Frame: x = forward, y = up, z = the body's left. Lengths in meters, measured from the model (D).
//
// Split by chain: rig.js (shared helpers), motions-upper.js, motions-core.js, motions-legs.js; ring versions below.
import { coreMotions } from "./motions-core.js";
import { legMotions } from "./motions-legs.js";
import { upperMotions } from "./motions-upper.js";
import { rig, V } from "./rig.js";

export { V };

export function buildMotions(D) {
  const r = rig(D);
  const upper = upperMotions(D, r);
  const { press } = upper;
  const m = { ...upper.motions, ...coreMotions(D, r, upper), ...legMotions(D, r) };

  // Ring versions: the same motion with the hands on gymnastic rings (strapped to an anchor 2.6 m up) instead of a
  // bar; `rings.y` is the grip height.
  const onRings = (base, y, extra = {}) => ({ ...base, bar: undefined, bars: undefined, rings: { y, top: 2.6 }, ...extra });
  const ringRow = onRings(m["australian-row"], m["australian-row"].bar.y);
  const ringCurl = onRings(m["bodyweight-curl"], m["bodyweight-curl"].bar.y);
  // Rings a hand off the floor: a push-up with the hands 14 cm up, gripping.
  const ringPushup = onRings(press({ handY: 0.14, handZ: 0.3, work: { main: ["chest", "triceps"], help: ["delts", "abs"] }, pole: (s) => V(-0.8, 0.5, 0.6 * s) }), 0.14, { hand: { curl: 0.9 } });
  // Thumbs turned out at the top: the hold that makes rings harder than bars.
  const ringSupport = onRings(m["support-hold"], 1.3, { hand: { curl: 0.9, thumbsOut: true } });
  const ringDip = onRings(m.dip, 1.3);
  const ringExtension = onRings(m["triceps-extension"], 0.45);

  return {
    ...m, "ring-row": ringRow, "ring-pushup": ringPushup, "ring-support-hold": ringSupport, "ring-dip": ringDip,
    "ring-curl": ringCurl, "ring-triceps-extension": ringExtension,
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
