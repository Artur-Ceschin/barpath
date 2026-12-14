// The 3D exercise figure, served as /_figure.js (three.js, the model and the marks texture in one
// bundle; see README.md). The page imports it on demand:
//   has(id)            → true when the exercise has a 3D motion
//   mount(box, id)     → plays the motion in `box` (drag to turn); returns stop()
//   stills(id, w)      → { aspect, urls }: the motion's key positions for the how-to steps, w px wide
//   thumb(id, i, size) → key position `i` as a square WebP cropped to the body (used by make_thumbs.mjs, not the page)
//
// The look is a drawing: a yellow mask-headed figure, flat cel shading in three tones, ink outlines
// and muscle lines, charcoal shorts, and the trained muscles filled in orange.
import {
  ACESFilmicToneMapping, BufferAttribute, Color, CylinderGeometry, DataTexture, DirectionalLight, Group,
  HemisphereLight, Matrix4, Mesh, MeshToonMaterial, NearestFilter, NoColorSpace, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShadowMaterial, SphereGeometry, TextureLoader,
  TorusGeometry, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import bodyGlb from "./body.glb";
import marksUrl from "./marks.png";
import { buildMotions, phaseAt, V } from "./motions.js";

const SKIN = 0xf0c53a, MAIN = 0xff7a1a, HELP = 0xffb27a;

// ---------------------------------------------------------------- model
// Quaternius "Universal Base Characters" Superhero_Male (CC0). Faces +z, its left is +x, 1.81 m.
const gltf = await new Promise((ok, fail) =>
  new GLTFLoader().parse(bodyGlb.buffer.slice(bodyGlb.byteOffset, bodyGlb.byteOffset + bodyGlb.byteLength), "", ok, fail));
const model = gltf.scene;
model.updateMatrixWorld(true);
const BONES = {}, REST = {}, restLocal = {};
model.traverse((o) => {
  if (!o.isBone) return;
  BONES[o.name] = o;
  REST[o.name] = { p: o.getWorldPosition(new Vector3()), q: o.getWorldQuaternion(new Quaternion()) };
  restLocal[o.name] = o.quaternion.clone();
});
const span = (a, b) => REST[a].p.distanceTo(REST[b].p);
const GRIP = 0.075; // wrist to the middle of the palm, where the bar sits
const HIP_MID = REST.thigh_l.p.clone().lerp(REST.thigh_r.p, 0.5), SH_MID = REST.upperarm_l.p.clone().lerp(REST.upperarm_r.p, 0.5);
const MOTIONS = buildMotions({
  shin: span("calf_l", "foot_l"), thigh: span("thigh_l", "calf_l"), upper: span("upperarm_l", "lowerarm_l"),
  fore: span("lowerarm_l", "hand_l") + GRIP, sh: REST.upperarm_l.p.x, hip: REST.thigh_l.p.x,
  foot: span("foot_l", "ball_leaf_l"), torso: HIP_MID.distanceTo(SH_MID),
});

// ---------------------------------------------------------------- scene
const renderer = new WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0); // the page's surface shows through
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFSoftShadowMap;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.domElement.className = "fig3d";

const scene = new Scene();
const camera = new PerspectiveCamera(38, 1, 0.05, 60);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, enablePan: false, enableZoom: false, maxPolarAngle: Math.PI * 0.495 });

scene.add(new HemisphereLight(0xf2f0ea, 0x121417, 0.45));
const key = new DirectionalLight(0xfff6ec, 2.4);
key.position.set(3, 6, 4);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 0.5, far: 20 });
key.shadow.radius = 4;
scene.add(key);
const rim = new DirectionalLight(0xdfe8d0, 0.6);
rim.position.set(-4, 3, -3);
scene.add(rim);

const effect = new OutlineEffect(renderer, { defaultThickness: 0.006, defaultColor: [0.05, 0.055, 0.065] });
const TONES = new DataTexture(new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1);
TONES.minFilter = TONES.magFilter = NearestFilter;
TONES.needsUpdate = true;
const toon = (color) => new MeshToonMaterial({ color, gradientMap: TONES });
const floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: 0x000000, opacity: 0.35 }));
floor.material.userData.outlineParameters = { visible: false };
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor, model);
model.traverse((o) => { if (o.isMesh) Object.assign(o, { castShadow: true, receiveShadow: true, frustumCulled: false }); });

const metal = toon(0x8c939c);
const bar = new Group();
const rail = new Mesh(new CylinderGeometry(0.018, 0.018, 1, 24), metal);
rail.rotation.x = Math.PI / 2;
const posts = [0, 1].map(() => new Mesh(new CylinderGeometry(0.025, 0.025, 1, 20), metal));
for (const m of [rail, ...posts]) m.castShadow = true;
bar.add(rail, ...posts);
scene.add(bar);
function placeBar(spec) {
  bar.visible = !!spec;
  if (!spec) return;
  rail.position.set(spec.x, spec.y, 0);
  rail.scale.set(1, spec.half * 2 + 0.1, 1);
  posts.forEach((m, i) => { m.position.set(spec.x, spec.y / 2, (i ? -1 : 1) * (spec.half + 0.05)); m.scale.set(1, spec.y, 1); });
}

// A wall behind the figure (wall handstand): a plane facing +x, toward the camera.
const wall = new Mesh(new PlaneGeometry(3, 3), toon(0x3a3f47));
wall.rotation.y = Math.PI / 2;
wall.position.set(0, 1.5, 0);
wall.receiveShadow = true;
scene.add(wall);

// Gymnastic rings: a wooden ring around each hand (the grip sits on its lower edge) on a strap up to `spec.top`,
// anchored wider than the hands so the straps pass outside the arms.
const ringParts = [0, 1].map(() => {
  const ring = new Mesh(new TorusGeometry(0.085, 0.013, 12, 40), toon(0xc9a66b));
  const strap = new Mesh(new CylinderGeometry(0.008, 0.008, 1, 8), toon(0x2a2e35));
  for (const m of [ring, strap]) { m.castShadow = true; scene.add(m); }
  return { ring, strap };
});
function placeRings(spec, b) {
  ringParts.forEach(({ ring, strap }, i) => {
    ring.visible = strap.visible = !!spec;
    if (!spec) return;
    const w = i ? b.wR : b.wL, from = new Vector3(w.x, w.y + 0.165, w.z), to = new Vector3(w.x, spec.top, w.z * 1.5);
    ring.position.set(w.x, w.y + 0.08, w.z);
    strap.position.copy(from).lerp(to, 0.5);
    strap.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
    strap.scale.set(1, from.distanceTo(to), 1);
  });
}

// Parallel dip bars: two rails running forward (x) at z = ±spec.z, a post under each end.
const dipBars = new Group();
const dipRails = [0, 1].map(() => new Mesh(new CylinderGeometry(0.02, 0.02, 1, 24), metal));
const dipPosts = [0, 1, 2, 3].map(() => new Mesh(new CylinderGeometry(0.025, 0.025, 1, 20), metal));
for (const m of [...dipRails, ...dipPosts]) m.castShadow = true;
for (const r of dipRails) r.rotation.z = Math.PI / 2;
dipBars.add(...dipRails, ...dipPosts);
scene.add(dipBars);
function placeBars(spec) {
  dipBars.visible = !!spec;
  if (!spec) return;
  dipRails.forEach((m, i) => { m.position.set(spec.x, spec.y, (i ? -1 : 1) * spec.z); m.scale.set(1, spec.length, 1); });
  dipPosts.forEach((m, i) => {
    m.position.set(spec.x + ((i & 1) ? 0.42 : -0.42) * spec.length, spec.y / 2, (i & 2 ? -1 : 1) * spec.z);
    m.scale.set(1, spec.y, 1);
  });
}

// ---------------------------------------------------------------- body surface
const body = model.getObjectByName("SuperHero_Male");
const geo = body.geometry, pos = geo.attributes.position;
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

// Each vertex gets a muscle region at rest (meters, model space); the shader fills the trained ones.
const REGION = Array.from({ length: pos.count }, (_, i) => {
  const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
  const armY = REST.upperarm_l.p.y, armZ = REST.upperarm_l.p.z;
  if (y > REST.neck_01.p.y + 0.01) return "head";
  if (x > 0.47 && x < 0.71) return "forearms";
  if (x > 0.19 && x < 0.3 && y > armY - 0.05) return "delts";
  if (x >= 0.3 && x <= 0.47) return z - armZ > 0.01 ? "biceps" : z - armZ < -0.012 ? "triceps" : null;
  if (x < 0.2 && y > 1.29 && y < 1.47 && z > 0.02) return "chest";
  if (x < 0.12 && y > 1.0 && y <= 1.29 && z > 0.03) return "abs";
  if (x < 0.17 && y > 1.32 && y < 1.53 && z < -0.07) return "upperBack";
  if (x > 0.07 && x < 0.2 && y > 1.08 && y <= 1.4 && z < -0.02) return "lats";
  return legRegion(x, y, z);
});

/** Legs: front of the thigh = quads, back = hamstrings, back of the lower leg = calves (split by the leg's own axis
 *  between hip, knee and ankle). Glutes sit under the shorts, which always draw on top, so they get no region. */
function legRegion(x, y, z) {
  const hip = REST.thigh_l.p, knee = REST.calf_l.p, ankle = REST.foot_l.p;
  if (x > 0.3 || y > hip.y - 0.02) return null;
  if (y > knee.y + 0.03) return z > hip.z + (knee.z - hip.z) * ((hip.y - y) / (hip.y - knee.y)) ? "quads" : "hamstrings";
  if (y > ankle.y + 0.06 && y < knee.y - 0.04 && z < knee.z + (ankle.z - knee.z) * ((knee.y - y) / (knee.y - ankle.y))) return "calves";
  return null;
}
const tint = new BufferAttribute(new Float32Array(pos.count * 2), 2);
geo.setAttribute("tint", tint);
geo.setAttribute("face", new BufferAttribute(Float32Array.from(REGION, (r) => (r === "head" ? 1 : 0)), 1));
// The shorts mask is only trusted around the hips (lips and creases are grey in the texture too).
geo.setAttribute("hips", new BufferAttribute(Float32Array.from({ length: pos.count }, (_, i) =>
  (pos.getY(i) > 0.7 && pos.getY(i) < 1.12 && Math.abs(pos.getX(i)) < 0.25 ? 1 : 0)), 1));

// Plain shorts, like the drawings: press the sculpted crotch back to a smooth front and re-shade there.
{
  const nrm = geo.attributes.normal, before = Float32Array.from(nrm.array);
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
    if (y < 0.76 || y > 1.02 || z < 0) continue;
    const w = 1 - smooth(0.035, 0.085, x);
    const front = 0.08 - 0.3 * x * x; // one smooth front from the waistband down to where the legs split
    if (y >= 0.84) pos.setZ(i, z + w * (front - z));
    else if (z > front - 0.02) pos.setZ(i, z + w * (front - 0.02 - z));
  }
  geo.computeVertexNormals();
  for (let i = 0; i < pos.count; i++) { // only the touched area gets new normals; seams elsewhere keep theirs
    const x = Math.abs(pos.getX(i)), y = pos.getY(i);
    if (!(y > 0.72 && y < 1.06 && x < 0.12 && pos.getZ(i) > -0.02)) nrm.setXYZ(i, before[3 * i], before[3 * i + 1], before[3 * i + 2]);
  }
}

// A mask, not a face: drop the sculpted head and fit a smooth egg on the head bone.
{
  const idx = geo.index.array, keep = [], cut = (i) => pos.getY(i) > 1.585;
  for (let t = 0; t < idx.length; t += 3) if (!(cut(idx[t]) && cut(idx[t + 1]) && cut(idx[t + 2]))) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  geo.setIndex(keep);
  const g = new SphereGeometry(1, 48, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 - 0.28 * y * y : 1; p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } // narrower jaw
  g.computeVertexNormals();
  const head = new Mesh(g, toon(SKIN));
  head.position.set(0, 1.69, 0);
  head.scale.set(0.088, 0.116, 0.1);
  head.castShadow = true;
  scene.add(head);
  BONES.Head.attach(head);
}

// marks.png: R = ink where muscles meet, G = the shorts. Read through `map` so three.js wires the uv.
const marks = await new TextureLoader().loadAsync(marksUrl);
Object.assign(marks, { flipY: false, colorSpace: NoColorSpace });
body.material = new MeshToonMaterial({ color: SKIN, map: marks, gradientMap: TONES });
body.material.onBeforeCompile = (sh) => {
  sh.uniforms.uMain = { value: new Color(MAIN) };
  sh.uniforms.uHelp = { value: new Color(HELP) };
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec2 tint;\nattribute float face;\nattribute float hips;\nvarying vec2 vTint;\nvarying float vFace;\nvarying float vHips;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTint = tint;\nvFace = face;\nvHips = hips;");
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform vec3 uMain;\nuniform vec3 uHelp;\nvarying vec2 vTint;\nvarying float vFace;\nvarying float vHips;")
    .replace("#include <map_fragment>", [
      "vec4 marks = texture2D(map, vMapUv);",
      "float shorts = marks.g * step(0.5, vHips);",
      "float groove = marks.r * (1.0 - shorts) * (1.0 - vFace);",
      "diffuseColor.rgb = mix(diffuse, uMain, vTint.x);",
      "diffuseColor.rgb = mix(diffuseColor.rgb, uHelp, vTint.y * (1.0 - vTint.x));",
    ].join("\n"))
    .replace("#include <opaque_fragment>", [
      "outgoingLight = mix(outgoingLight, vec3(0.06, 0.065, 0.075), groove * 0.9);",
      "outgoingLight = mix(outgoingLight, vec3(0.075, 0.08, 0.092), shorts * 0.85);", // one flat fill, nothing under the fabric
      "#include <opaque_fragment>",
    ].join("\n"));
};

// ---------------------------------------------------------------- posing
// Every bone is turned so its rest frame lines up with a target frame: a direction (toward the next
// joint) plus a reference that fixes the twist.
const Q = () => new Quaternion();
function basis(dir, ref) {
  const x = dir.clone().normalize();
  const y = ref.clone().addScaledVector(x, -ref.dot(x)).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y));
}
/** The rotation that carries (dir0, ref0) onto (dir1, ref1). */
const turn = (dir0, ref0, dir1, ref1) => Q().setFromRotationMatrix(basis(dir1, ref1).multiply(basis(dir0, ref0).transpose()));
const perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d) / d.lengthSq());
const F0 = V(0, 0, 1), U0 = SH_MID.clone().sub(HIP_MID).normalize();
const restDir = (a, b) => REST[b].p.clone().sub(REST[a].p).normalize();
const topQ = BONES.root.parent.getWorldQuaternion(Q());
const FINGERS = ["index", "middle", "ring", "pinky"];
const TORSO = ["root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", "clavicle_l", "clavicle_r"];

/** World rotations (as deltas on the rest pose) for every bone the motion drives. */
function deltas(b, hand) {
  const d = {}, torso = turn(U0, F0, b.u, b.f);
  for (const n of TORSO) d[n] = torso;
  // Our frame (x front, y up, z = left) mirrors the model's, so its left limbs follow our z < 0 joints.
  for (const [s, S, side] of [["l", "R", 1], ["r", "L", -1]]) {
    const sh = b["s" + S], el = b["e" + S], wr = b["w" + S], hip = b["hip" + S], kn = b["k" + S], an = b["a" + S], toe = b["t" + S];
    const upper = el.clone().sub(sh), fore = wr.clone().sub(el);
    const crease = perp(fore, upper).add(perp(b.f, upper).multiplyScalar(0.15)); // straight arms fall back to the chest side
    d["upperarm_" + s] = turn(restDir("upperarm_" + s, "lowerarm_" + s), F0, upper, crease);
    // Overhand grips turn the thumbs toward the midline; underhand (chin-up) turns them out; dip bars
    // (neutral grip) point them forward (`hand.thumb`).
    const thumbIn = hand.thumb ? hand.thumb.clone() : V(0, 0, -Math.sign(sh.z) * (hand.thumbsOut ? -1 : 1));
    d["lowerarm_" + s] = turn(restDir("lowerarm_" + s, "hand_" + s), F0, fore, perp(thumbIn, fore).add(perp(b.f, fore).multiplyScalar(0.05)));
    const handDir = hand.dir ? hand.dir.clone() : fore;
    d["hand_" + s] = turn(restDir("hand_" + s, "middle_01_" + s), F0, handDir, perp(thumbIn, handDir).add(perp(b.f, handDir).multiplyScalar(0.05)));
    const thumbAxis = V(0, 0, 1).applyQuaternion(d["hand_" + s]).normalize(); // fingers curl toward the palm
    for (let j = 1; j <= 3; j++) {
      const curl = Q().setFromAxisAngle(thumbAxis, -side * hand.curl * j);
      for (const f of FINGERS) d[`${f}_0${j}_${s}`] = curl.clone().multiply(d["hand_" + s]);
    }
    const thigh = kn.clone().sub(hip), shin = an.clone().sub(kn), foot = toe.clone().sub(an);
    const kneecap = perp(shin, thigh).negate().add(perp(b.f, thigh).multiplyScalar(0.2));
    d["thigh_" + s] = turn(restDir("thigh_" + s, "calf_" + s), F0, thigh, kneecap);
    d["calf_" + s] = turn(restDir("calf_" + s, "foot_" + s), restDir("foot_" + s, "ball_leaf_" + s), shin, foot);
    d["foot_" + s] = turn(restDir("foot_" + s, "ball_leaf_" + s), restDir("foot_" + s, "calf_" + s), foot, shin.clone().negate());
  }
  return d;
}

function pose(m, p) {
  const b = m.pose(p), d = deltas(b, m.hand), world = new Map();
  placeRings(m.rings, b);
  model.traverse((o) => {
    if (!o.isBone) return;
    const parentQ = world.get(o.parent) ?? topQ;
    const q = d[o.name] ? d[o.name].clone().multiply(REST[o.name].q) : parentQ.clone().multiply(restLocal[o.name]);
    world.set(o, q);
    o.quaternion.copy(parentQ.clone().invert().multiply(q));
  });
  model.updateMatrixWorld(true);
  const hipMid = BONES.thigh_l.getWorldPosition(V(0, 0)).add(BONES.thigh_r.getWorldPosition(V(0, 0))).multiplyScalar(0.5);
  model.position.add(b.pC.clone().sub(hipMid));
}

function setUp(m, aspect, zoom = 1) {
  for (const [i, r] of REGION.entries()) tint.setXY(i, m.work.main.includes(r) ? 1 : 0, m.work.help.includes(r) ? 1 : 0);
  tint.needsUpdate = true;
  placeBar(m.bar);
  placeBars(m.bars);
  wall.visible = !!m.wall;
  if (m.wall) wall.position.x = m.wall.x;
  camera.aspect = aspect;
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  // Narrow boxes need the camera further back; long bodies (push-up, row) more so.
  camera.position.copy(m.target).add(m.view.clone().multiplyScalar(Math.max(1, (0.95 / aspect) ** (m.wide ? 1.3 : 0.5))));
  controls.target.copy(m.target);
  controls.update();
}

// ---------------------------------------------------------------- API
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = null; // the playing figure: { stop, fit }

export const has = (id) => id in MOTIONS;

export function mount(box, id) {
  current?.stop();
  const m = MOTIONS[id];
  const fit = () => {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    renderer.setSize(w, h);
    setUp(m, w / h);
  };
  box.append(renderer.domElement);
  fit();
  const watch = new ResizeObserver(fit);
  watch.observe(box);
  let t = 0, last = performance.now();
  const frame = (now) => {
    t += Math.min(0.05, (now - last) / 1000);
    last = now;
    pose(m, still() ? m.stills[2] : phaseAt(m, t)); // reduced motion: hold the far end of the rep
    controls.update();
    effect.render(scene, camera);
  };
  renderer.setAnimationLoop(frame);
  const self = {
    fit,
    stop() {
      if (current !== self) return;
      renderer.setAnimationLoop(null);
      watch.disconnect();
      renderer.domElement.remove();
      current = null;
    },
  };
  current = self;
  return self.stop;
}

export function stills(id, w) {
  const m = MOTIONS[id], { aspect, zoom } = m.still;
  renderer.setSize(w, Math.round(w / aspect), false);
  setUp(m, aspect, zoom);
  const urls = m.stills.map((p) => {
    pose(m, p);
    effect.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  });
  current?.fit(); // a playing figure gets its size, muscles and camera back
  return { aspect, urls };
}

export function thumb(id, i, size) {
  const m = MOTIONS[id], R = 1000; // render large with room around the body, then crop and scale down
  renderer.setPixelRatio(1);
  renderer.setSize(R, R, false);
  setUp(m, 1, 0.7);
  floor.visible = false; // a cropped shadow reads as dirt at this size
  pose(m, m.stills[i]);
  effect.render(scene, camera);
  const xs = [], ys = [];
  const add = (v) => { v.project(camera); xs.push((v.x + 1) / 2 * R); ys.push((1 - v.y) / 2 * R); };
  model.traverse((o) => { if (o.isBone) add(o.getWorldPosition(new Vector3())); });
  BONES.Head.traverse((o) => { // the head reaches well past its bone
    if (!o.isMesh) return;
    const c = o.getWorldPosition(new Vector3());
    for (const axis of ["x", "y", "z"]) for (const d of [-0.12, 0.12]) { const v = c.clone(); v[axis] += d; add(v); }
  });
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const side = Math.max(x1 - x0, y1 - y0) + 60;
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const g = out.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(renderer.domElement, (x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side, 0, 0, size, size);
  return out.toDataURL("image/webp", 0.75);
}
