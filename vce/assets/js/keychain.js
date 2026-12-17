// The home hero: a 3D keychain, after the "website you can play with" keychain reel and butter.video's hanging keys.
// A chrome carabiner with a screw gate, a double split ring, and six charms: a blue acrylic tag with the VCE mark,
// a key, a puffy pink star, a green V, a red acrylic dice and a cursor. Every part is modelled here in code.
// Each charm is its own pendulum: grab one and swing it, sweep the cursor through them, and they knock about.
// Scrolling down, the keychain comes apart and the pieces drift along beside the note under the hero.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.getElementById('kc');
const sceneEl = document.getElementById('kcScene');
const note = document.getElementById('note');
const home = document.getElementById('home');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  canvas.style.display = 'none';
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setClearColor(0xfafafa, 0); // see-through, so the keychain hangs in front of the VANCE wordmark
renderer.toneMapping = THREE.NeutralToneMapping; // keeps the charms' colours true
renderer.toneMappingExposure = 1;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
// A photo studio for the pieces to reflect, like Butter's keys: a dark room with a few bright softboxes and strip
// lights. Metal picks up crisp bright and dark bands from it, and glossy plastic gets sharp highlights.
function studio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: 0x4a4a4a, side: THREE.BackSide })));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0xb8b8b8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -11.5; s.add(floor);
  const light = (w, h, power, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  light(10, 4, 7, 0, 10, 3);     // big softbox overhead
  light(1.6, 12, 5, -10, 1, 4);  // tall strip on the left
  light(1.2, 10, 3.5, 10, 2, -1); // thinner strip on the right
  light(9, 1.4, 2.2, 0, -4, 10); // low bounce in front
  light(5, 5, 1.2, 3, 3, -11);   // soft fill behind
  light(9, 6, 2.4, -2, 2, 11);   // big soft panel behind the camera, so faces turned to you catch light
  light(14, 0.5, 0.05, 0, 0.5, 10.5); // a dark seam across it, so flat chrome still shows a band
  return pmrem.fromScene(s, 0.015).texture;
}
scene.environment = studio();
const key = new THREE.DirectionalLight(0xffffff, 1.3);
key.position.set(3, 6, 8);
scene.add(key, new THREE.AmbientLight(0xffffff, 0.75));

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 0, 16);
const viewH = 2 * 16 * Math.tan(THREE.MathUtils.degToRad(16)); // visible height at z = 0
let viewW = viewH;

/* ---------- Materials ---------- */
const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf1f2f4, metalness: 1, roughness: 0.06 });
const brushed = new THREE.MeshPhysicalMaterial({ color: 0xd9dbe0, metalness: 1, roughness: 0.3, anisotropy: 0.8 });
// Nickel for the key: brushed along its length, a touch warmer than the chrome
const nickel = new THREE.MeshPhysicalMaterial({ color: 0xd8d2c4, metalness: 1, roughness: 0.2, anisotropy: 0.9, anisotropyRotation: Math.PI / 2 });
const darkSteel = new THREE.MeshPhysicalMaterial({ color: 0x55565a, metalness: 1, roughness: 0.45 });
// The carabiner: glossy anodised orange, like Butter's
const anodised = new THREE.MeshPhysicalMaterial({ color: 0xff5a12, metalness: 0.6, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 });
const acrylicBlue = new THREE.MeshPhysicalMaterial({
  color: 0x3355ff, transmission: 0.9, thickness: 0.6, roughness: 0.1, ior: 1.49, clearcoat: 1, clearcoatRoughness: 0.04,
  attenuationColor: new THREE.Color(0x1736e8), attenuationDistance: 0.7, specularIntensity: 1, dispersion: 4,
});
const acrylicRed = new THREE.MeshPhysicalMaterial({
  color: 0xff2a36, transmission: 0.82, thickness: 0.5, roughness: 0.08, ior: 1.5, clearcoat: 1,
  attenuationColor: new THREE.Color(0xc4101c), attenuationDistance: 0.5, dispersion: 4,
});
const glossy = (color, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1 });
// The star: candy-pink metal flake, like Butter's magenta disc
const pinkMat = new THREE.MeshPhysicalMaterial({ color: 0xff4cc0, metalness: 0.3, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 });
const greenMat = glossy(0x52e01e, 0.22);
const orangeMat = glossy(0xffcc12, 0.18); // the cursor, now yellow so it doesn't match the carabiner
const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });

/* ---------- Geometry helpers ---------- */
// The centre line of a stadium (a long oval): w wide, h tall
function stadium(w, h, n = 120) {
  const r = w / 2, hs = h / 2 - r, pts = [];
  const per = n / 4;
  for (let i = 0; i < per; i++) { const a = (i / per) * Math.PI; pts.push(new THREE.Vector3(r * Math.cos(a), hs + r * Math.sin(a), 0)); }
  for (let i = 0; i < per; i++) pts.push(new THREE.Vector3(-r, hs - (i / per) * 2 * hs, 0));
  for (let i = 0; i < per; i++) { const a = Math.PI + (i / per) * Math.PI; pts.push(new THREE.Vector3(r * Math.cos(a), -hs + r * Math.sin(a), 0)); }
  for (let i = 0; i < per; i++) pts.push(new THREE.Vector3(r, -hs + (i / per) * 2 * hs, 0));
  return pts;
}
const tube = (pts, radius, closed, mat, seg = 220) =>
  new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), seg, radius, 20, closed), mat);
// A small oval chain link
function link(w = 0.24, h = 0.44, r = 0.035) { return tube(stadium(w, h, 48), r, true, chrome, 80); }
// A small jump ring
function jumpRing(R = 0.09, r = 0.021) { return new THREE.Mesh(new THREE.TorusGeometry(R, r, 14, 48), chrome); }
// A short chain of n links, with the charm hung from the last one
const PITCH = 0.2;
const chainLink = stadium(0.15, 0.29, 40);
function onChain(charm, n) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const l = tube(chainLink, 0.021, true, chrome, 60);
    l.position.y = -0.12 - i * PITCH;
    if (i % 2) l.rotation.y = Math.PI / 2;
    g.add(l);
  }
  charm.position.y = -n * PITCH + 0.02;
  g.add(charm);
  return g;
}
// A puffy extrusion of a flat shape, hung so (0, 0) is its top centre
function puffy(shape, depth, bevel, mat, seg = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: seg, curveSegments: 28 });
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -b.max.y, -(b.min.z + b.max.z) / 2);
  return new THREE.Mesh(g, mat);
}

/* ---------- The parts ---------- */
const CARA_W = 1.15, CARA_H = 2.9, CARA_R = 0.095;
function carabiner() {
  const g = new THREE.Group();
  const pts = stadium(CARA_W, CARA_H, 200);
  // The body runs all the way round except where the gate is, on the right side
  const hs = CARA_H / 2 - CARA_W / 2;
  const gTop = hs * 0.78, gBot = -hs * 0.62;
  const isGap = p => p.x > CARA_W / 2 - 1e-3 && p.y > gBot && p.y < gTop;
  let start = pts.findIndex((p, i) => isGap(pts[(i - 1 + pts.length) % pts.length]) && !isGap(p));
  const body = [];
  for (let i = 0; i < pts.length; i++) { const p = pts[(start + i) % pts.length]; if (!isGap(p)) body.push(p); }
  g.add(tube(body, CARA_R, false, anodised, 260));
  // End caps where the body meets the gate
  [body[0], body[body.length - 1]].forEach(p => { const s = new THREE.Mesh(new THREE.SphereGeometry(CARA_R, 20, 14), anodised); s.position.copy(p); g.add(s); });
  // The gate: a thinner bar, slightly proud of the body
  const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, gTop - gBot, 20), brushed);
  gate.position.set(CARA_W / 2 - 0.01, (gTop + gBot) / 2, 0.02);
  g.add(gate);
  // The knurled screw-lock sleeve at the bottom of the gate
  const prof = [];
  const L = 0.62;
  for (let i = 0; i <= 28; i++) prof.push(new THREE.Vector2(i === 0 || i === 28 ? 0.1 : (i % 2 ? 0.135 : 0.122), -L / 2 + (i / 28) * L));
  const sleeve = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), brushed);
  sleeve.position.set(CARA_W / 2 - 0.01, gBot + L / 2 - 0.04, 0.02);
  g.add(sleeve);
  // Hang it from the inside of its top bend
  g.position.y = -(hs + CARA_W / 2 - CARA_R);
  return g;
}

const RING_R = 0.56;
function splitRing() {
  const g = new THREE.Group();
  [-0.032, 0.032].forEach((z, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.042, 18, 120, Math.PI * 2 - (i ? 0.22 : 0)), chrome);
    t.position.z = z;
    t.rotation.z = i ? 1.2 : 0;
    g.add(t);
  });
  g.position.y = -RING_R; // hangs from its top
  return g;
}

// The acrylic tag, on two chain links, with the VCE mark printed down its length
const MARK_AR = 2.45; // the mark file's width over height
const markTex = new THREE.TextureLoader().load('assets/brand/mark.png');
markTex.colorSpace = THREE.SRGBColorSpace;
markTex.anisotropy = 8;
function tagCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(); jr.rotation.y = Math.PI / 2; jr.position.y = -0.1; g.add(jr);
  const w = 0.92, h = 2.35, r = 0.42;
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2, -r);
  s.lineTo(w / 2, -h + r); s.quadraticCurveTo(w / 2, -h, w / 2 - r, -h); s.lineTo(-w / 2 + r, -h);
  s.quadraticCurveTo(-w / 2, -h, -w / 2, -h + r); s.lineTo(-w / 2, -r); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
  const hole = new THREE.Path(); hole.absarc(0, -0.24, 0.1, 0, Math.PI * 2, true); s.holes.push(hole);
  const body = puffy(s, 0.12, 0.06, acrylicBlue, 5);
  body.position.y = 0.04;
  g.add(body);
  // A chrome eyelet lining the hole
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.045, 14, 40), chrome);
  eyelet.scale.z = 1.6;
  eyelet.position.y = -0.2;
  g.add(eyelet);
  // The mark, white, on both faces
  const ar = MARK_AR;
  [1, -1].forEach(side => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.32 / ar), new THREE.MeshPhysicalMaterial({ map: markTex, transparent: true, roughness: 0.4, clearcoat: 0.5, depthWrite: false }));
    m.rotation.z = Math.PI / 2;
    if (side < 0) m.rotation.y = Math.PI;
    m.position.set(0, 0.04 - 1.38, side * 0.125);
    g.add(m);
  });
  return g;
}

function keyCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(0.1); jr.rotation.y = Math.PI / 2; jr.position.y = -0.16; g.add(jr);
  // The bow: a ring with a hole
  const bow = new THREE.Shape(); bow.absarc(0, -0.62, 0.4, 0, Math.PI * 2, false);
  const h = new THREE.Path(); h.absarc(0, -0.4, 0.11, 0, Math.PI * 2, true); bow.holes.push(h);
  const b = puffy(bow, 0.07, 0.03, nickel, 3); b.position.y = -0.07; g.add(b);
  // The blade, with its teeth along one edge
  const s = new THREE.Shape();
  const top = -0.95, bot = -2.35, hw = 0.12;
  s.moveTo(-hw, top); s.lineTo(hw + 0.06, top);
  const teeth = [[0.2, -1.55], [0.1, -1.62], [0.22, -1.72], [0.08, -1.82], [0.24, -1.92], [0.1, -2.02], [0.2, -2.1], [hw, -2.18]];
  s.lineTo(hw + 0.06, -1.5);
  teeth.forEach(([x, y]) => s.lineTo(x, y));
  s.lineTo(hw, bot + 0.1); s.lineTo(0, bot); s.lineTo(-hw, bot + 0.06); s.lineTo(-hw, top);
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), nickel);
  blade.geometry.translate(0, 0, -0.035);
  blade.position.y = 0.1;
  g.add(blade);
  // A shoulder between the bow and the blade
  const sh = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.14, 0.12, 3, 0.04), nickel);
  sh.position.y = -0.84; g.add(sh);
  // The keyway: a groove cut down each face of the blade
  [1, -1].forEach(side => { const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.012), darkSteel); k.position.set(-0.03, -1.52, side * 0.056); g.add(k); });
  return g;
}

function starCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(); jr.rotation.y = Math.PI / 2; jr.position.y = -0.1; g.add(jr);
  const s = new THREE.Shape();
  const R = 0.64, r = 0.34;
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rad = i % 2 ? r : R;
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  const m = puffy(s, 0.16, 0.16, pinkMat, 8);
  m.position.y = -0.15;
  g.add(m);
  return g;
}

function vCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(); jr.rotation.y = Math.PI / 2; jr.position.y = -0.1; g.add(jr);
  const s = new THREE.Shape();
  [[-0.62, 0], [-0.22, 0], [0, -0.68], [0.22, 0], [0.62, 0], [0.18, -1.22], [-0.18, -1.22]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const m = puffy(s, 0.18, 0.13, greenMat, 7);
  // Hung by the top of its left arm (the ring goes through a hole there), tilted the way its weight pulls it
  m.position.set(0.42, -0.06, 0);
  const arm = new THREE.Group();
  arm.rotation.z = -0.5;
  arm.add(m);
  g.add(arm);
  return g;
}

function diceCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(); jr.rotation.y = Math.PI / 2; jr.position.y = -0.1; g.add(jr);
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), chrome); eye.position.y = -0.24; g.add(eye);
  const S = 0.64;
  const box = new THREE.Mesh(new RoundedBoxGeometry(S, S, S, 5, 0.11), acrylicRed);
  box.position.y = -0.3 - S / 2;
  g.add(box);
  // Pips: a face's pips sit just inside its surface
  const pip = new THREE.SphereGeometry(0.06, 16, 10);
  const o = 0.17;
  const faces = [
    [[0, 0]], [[-o, -o], [o, o]], [[-o, -o], [0, 0], [o, o]],
    [[-o, -o], [-o, o], [o, -o], [o, o]], [[-o, -o], [-o, o], [0, 0], [o, -o], [o, o]], [[-o, -o], [-o, 0], [-o, o], [o, -o], [o, 0], [o, o]],
  ];
  const dirs = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  dirs.forEach((d, f) => {
    const n = new THREE.Vector3(...d);
    const u = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const v = new THREE.Vector3().crossVectors(n, u);
    faces[f].forEach(([a, b]) => {
      const p = new THREE.Mesh(pip, white);
      p.scale.set(1, 1, 1);
      p.position.copy(n.clone().multiplyScalar(S / 2 - 0.02)).addScaledVector(u, a).addScaledVector(v, b);
      box.add(p);
    });
  });
  box.rotation.set(0.35, 0.6, 0.2);
  return g;
}

function cursorCharm() {
  const g = new THREE.Group();
  const jr = jumpRing(); jr.rotation.y = Math.PI / 2; jr.position.y = -0.1; g.add(jr);
  const s = new THREE.Shape();
  [[0, 0], [0, -1.05], [0.27, -0.8], [0.47, -1.2], [0.62, -1.13], [0.43, -0.74], [0.76, -0.74]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const m = puffy(s, 0.12, 0.08, orangeMat, 6);
  // Hung by its tip: the ring goes through a hole at the point, and it tilts the way its weight pulls it
  m.position.x = 0.38;
  const tip = new THREE.Group();
  tip.position.y = -0.15;
  tip.rotation.z = -0.25;
  tip.add(m);
  g.add(tip);
  return g;
}

/* ---------- Pendulums ---------- */
// One hanging part: swings about x and z, twists about y, springs back to rest, lags behind its pivot when that moves.
const G = 16;
class Pend {
  constructor(obj, len, rest = {}) {
    this.obj = obj;
    this.len = len;
    this.rest = { x: 0, y: 0, z: 0, ...rest };
    this.a = { ...this.rest };
    this.w = { x: 0, y: 0, z: 0 };
    this.drag = null;
    this.p = new THREE.Vector3(); this.pp = null; this.v = new THREE.Vector3(); this.pv = new THREE.Vector3();
  }
  step(dt, breeze) {
    // The pivot's acceleration, felt as a push the other way
    this.obj.getWorldPosition(this.p);
    let ax = 0, az = 0;
    if (this.pp) {
      const v = this.p.clone().sub(this.pp).divideScalar(dt);
      const acc = v.clone().sub(this.pv).divideScalar(dt);
      this.pv.copy(v);
      ax = THREE.MathUtils.clamp(acc.x, -60, 60);
      az = THREE.MathUtils.clamp(acc.z, -60, 60);
    }
    this.pp = this.p.clone();
    const k = G / this.len, c = this.drag ? 14 : 1.1;
    for (const axis of ['x', 'z']) {
      const goal = this.drag ? this.drag[axis] : this.rest[axis] + (axis === 'z' ? breeze : breeze * 0.4);
      const kk = this.drag ? 220 : k;
      let acc = -kk * (this.a[axis] - goal) - c * this.w[axis];
      acc += axis === 'z' ? (-ax / this.len) * 0.55 : (az / this.len) * 0.55;
      this.w[axis] += acc * dt;
      this.a[axis] = THREE.MathUtils.clamp(this.a[axis] + this.w[axis] * dt, -2.4, 2.4);
    }
    this.w.y += (-8 * (this.a.y - this.rest.y) - 0.9 * this.w.y + (this.w.z * 0.3)) * dt;
    this.a.y += this.w.y * dt;
    this.obj.rotation.set(this.a.x, this.a.y, this.a.z, 'YXZ');
  }
}

/* ---------- The rig: invisible pivots, which the visible pieces follow ---------- */
const rig = new THREE.Group();
scene.add(rig);
const anchor = new THREE.Group();
rig.add(anchor);
const swing = new THREE.Group(); // the carabiner hanging from the top edge
anchor.add(swing);
const caraGhost = new THREE.Group();
swing.add(caraGhost);
const ringPivot = new THREE.Group();
ringPivot.position.y = -(CARA_H - 2 * CARA_R) + 0.02;
swing.add(ringPivot);
const ringGhost = new THREE.Group();
ringPivot.add(ringGhost);
ringGhost.rotation.y = 0.62; // the ring turned to the camera at an angle, so it reads as a ring

const pends = [new Pend(swing, 2.6), new Pend(ringPivot, 0.9)];
pends[0].rest.z = 0.04;
const pieces = [];
function piece(name, build, ghost, pend, scatter) {
  const display = build();
  // The part's own offset (carabiner, ring) lives on the ghost; the display follows the ghost exactly
  const holder = new THREE.Group();
  holder.add(display);
  scene.add(holder);
  pieces.push({ name, holder, ghost, pend, scatter });
  holder.traverse(o => { if (o.isMesh) o.userData.piece = pieces.length - 1; });
}
piece('carabiner', carabiner, caraGhost, pends[0], { fx: -0.72, fy: 0.4, rz: 0.55, ry: 0.4, s: 0.95, z: 0.5 });
piece('ring', splitRing, ringGhost, pends[1], { fx: 0.6, fy: 0.5, rx: 1.0, rz: 0.2, s: 1.1, z: -0.5 });

// Charms hang from points along the bottom of the ring
// Each charm's rough shape, as a few spheres [x, y, radius] in its own frame, so charms can't pass through each other
const HULLS = {
  tag: [[0, -0.39, 0.44], [0, -0.94, 0.44], [0, -1.49, 0.44], [0, -1.99, 0.42]],
  key: [[0, -0.66, 0.4], [0.04, -1.2, 0.2], [0.06, -1.55, 0.2], [0.06, -1.9, 0.2]],
  star: [[0, -0.82, 0.58]],
  v: [[-0.17, -0.32, 0.34], [0.56, -0.72, 0.34], [-0.12, -1.09, 0.34]],
  dice: [[0, -0.62, 0.42]],
  cursor: [[0.1, -0.55, 0.32], [0.2, -0.95, 0.3]],
};
const CHARMS = [
  { name: 'tag', build: tagCharm, links: 6, a: -0.12, len: 2.0, rest: { z: -0.04, y: 0.2 }, scatter: { fx: 0.72, fy: 0.04, rz: -0.38, ry: -0.5, s: 1.0, z: 1 } },
  { name: 'key', build: keyCharm, links: 4, a: -1.25, len: 1.7, rest: { z: -0.72, y: -0.5 }, scatter: { fx: -0.64, fy: -0.42, rz: -1.0, ry: 0.3, s: 1.0, z: 0.4 } },
  { name: 'star', build: starCharm, links: 4, a: 0.5, len: 1.0, rest: { z: 0.42, y: 0.35 }, scatter: { fx: 0.74, fy: -0.5, rz: 0.3, ry: 0.5, s: 1.1, z: 1.5 } },
  { name: 'v', build: vCharm, links: 3, a: 1.2, len: 1.2, rest: { z: 0.85, y: -0.25 }, scatter: { fx: -0.76, fy: -0.02, rz: 0.2, ry: -0.4, s: 1.05, z: 1.2 } },
  { name: 'dice', build: diceCharm, links: 7, a: -0.42, len: 1.0, rest: { z: -0.34, y: 0.15 }, scatter: { fx: 0.54, fy: -0.6, rz: 0.4, ry: 0.9, s: 1.2, z: 2 } },
  { name: 'cursor', build: cursorCharm, links: 4, a: -0.85, len: 1.1, rest: { z: -0.5, y: 0.3, x: 0.25 }, scatter: { fx: -0.5, fy: -0.62, rz: -0.3, ry: 0.4, s: 1.1, z: 1.6 } },
];
CHARMS.forEach(c => {
  const pivot = new THREE.Group();
  // A point on the ring's bottom arc, in the ring's turned plane
  pivot.position.set(Math.sin(c.a) * RING_R, -RING_R - Math.cos(c.a) * RING_R, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ringGhost.rotation.y);
  ringPivot.add(pivot);
  const ghost = new THREE.Group();
  pivot.add(ghost);
  const p = new Pend(pivot, c.len + c.links * PITCH, c.rest);
  const drop = -c.links * PITCH + 0.02;
  p.hull = HULLS[c.name].map(([x, y, r]) => ({ local: new THREE.Vector3(x, y + drop, 0), r, at: new THREE.Vector3() }));
  pends.push(p);
  piece(c.name, () => onChain(c.build(), c.links), ghost, p, c.scatter);
});

/* ---------- Layout ---------- */
let rigScale = 1, narrow = false;
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  viewW = viewH * camera.aspect;
  narrow = camera.aspect < 0.85;
  // The keychain fills the top half of the screen, hanging from just above the top edge
  // Big, like a keychain held up to the screen: the tag reaches down into the VANCE wordmark
  rigScale = Math.min(viewH * (narrow ? 0.66 : 0.78) / 7.6, viewW * 0.8 / 3.6);
  rig.scale.setScalar(rigScale);
  anchor.position.x = narrow ? 0 : viewW * 0.07 / rigScale; // in the gap between the headline and the line
  anchor.position.y = (viewH / 2 + 0.55) / rigScale; // the top of the carabiner just past the top edge
  pends.forEach(p => { p.pp = null; p.pv.set(0, 0, 0); }); // a resize isn't a shove
}
new ResizeObserver(resize).observe(canvas);
resize();

/* ---------- Scroll: the pieces come apart and drift with you ---------- */
let t = 0;
let scrolled = 0; // screens scrolled into the scene
function scrollProgress() {
  scrolled = Math.max(0, -sceneEl.getBoundingClientRect().top / innerHeight);
  return Math.min(1, scrolled / 0.9);
}
// Each piece's own drift while the note holds still: how far it travels per screen scrolled (in screen heights)
// and which way it turns, so they move at different speeds, like things at different depths
const DRIFT = [[-0.34, 0.7], [0.42, -0.9], [-0.22, 1.1], [0.3, -0.6], [-0.4, 0.8], [0.26, -1.2], [0.36, 0.9], [-0.3, -0.7]];
const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/* ---------- Pointer: grab a piece and swing it, or sweep through them ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const pointer = { x: 0, y: 0, vx: 0, vy: 0, inside: false };
const meshes = [];
pieces.forEach(p => p.holder.traverse(o => { if (o.isMesh) meshes.push(o); }));
let grab = null;
function setNdc(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  return r;
}
function hit(e) {
  setNdc(e);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(meshes, false)[0];
  return h ? pieces[h.object.userData.piece] : null;
}
function worldAt(e, z) {
  setNdc(e);
  ray.setFromCamera(ndc, camera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -z);
  return ray.ray.intersectPlane(plane, new THREE.Vector3());
}
sceneEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('a, button')) return;
  const p = hit(e);
  if (!p) return;
  e.preventDefault();
  if (t > 0.35) { // apart: a tap sends the piece spinning
    p.spinV = (p.spinV || 0) + 6;
    return;
  }
  grab = p;
  sceneEl.setPointerCapture(e.pointerId);
  sceneEl.classList.add('kc-grabbing');
  moveGrab(e);
});
function moveGrab(e) {
  const pend = grab.pend;
  const pivot = new THREE.Vector3();
  pend.obj.getWorldPosition(pivot);
  const pt = worldAt(e, pivot.z);
  if (!pt) return;
  // The direction from the pivot to the pointer, in the pivot's parent frame
  const d = pt.sub(pivot);
  const q = new THREE.Quaternion();
  pend.obj.parent.getWorldQuaternion(q);
  d.applyQuaternion(q.invert());
  pend.drag = { x: Math.atan2(-d.z, -d.y) * 0.3, z: THREE.MathUtils.clamp(Math.atan2(d.x, -d.y), -2.2, 2.2) };
}
addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  pointer.vx = (x - pointer.x) * r.width; pointer.vy = (y - pointer.y) * r.height;
  pointer.x = x; pointer.y = y;
  if (grab) { moveGrab(e); return; }
  if (t < 0.35 && e.pointerType === 'mouse' && document.body.classList.contains('at-home')) {
    const over = hit(e);
    sceneEl.classList.toggle('kc-over', !!over);
    // Sweeping through the keychain knocks the pieces near the pointer
    const wp = worldAt(e, 0);
    if (wp) pieces.forEach(p => {
      const c = new THREE.Vector3(); p.holder.getWorldPosition(c);
      c.y -= p.pend.len * rigScale * 0.5;
      const dist = Math.hypot(c.x - wp.x, c.y - wp.y);
      if (dist < 1.1) { const f = (1 - dist / 1.1) * 0.05; p.pend.w.z += THREE.MathUtils.clamp(pointer.vx, -40, 40) * f; p.pend.w.x -= THREE.MathUtils.clamp(pointer.vy, -40, 40) * f * 0.3; }
    });
  } else sceneEl.classList.remove('kc-over');
});
const release = () => {
  if (!grab) return;
  grab.pend.drag = null;
  grab = null;
  sceneEl.classList.remove('kc-grabbing');
};
sceneEl.addEventListener('pointerup', release);
sceneEl.addEventListener('pointercancel', release);

/* ---------- Charms knock into each other instead of passing through ---------- */
// Works in the ring's frame (rig units). Where two charms' spheres overlap, each is turned about its pivot just
// enough to part them, and any speed they had towards each other is bounced back a little.
const charmPends = pends.filter(p => p.hull);
const ringInv = new THREE.Matrix4(), toRing = new THREE.Matrix4();
const _n = new THREE.Vector3(), _r = new THREE.Vector3(), _w = new THREE.Vector3(), _v = new THREE.Vector3(), _vj = new THREE.Vector3();
function hullsToRing() {
  ringInv.copy(ringPivot.matrixWorld).invert();
  charmPends.forEach(p => {
    const ghost = pieces.find(x => x.pend === p).ghost;
    toRing.multiplyMatrices(ringInv, ghost.matrixWorld);
    p.hull.forEach(h => h.at.copy(h.local).applyMatrix4(toRing));
  });
}
// The bob velocity of a point on pendulum p from its angular speed
function pointVel(p, at, out) {
  _r.copy(at).sub(p.obj.position);
  _w.set(p.w.x, 0, p.w.z);
  return out.crossVectors(_w, _r);
}
// Turn pendulum p so its point `at` moves by d (small), and its speed by dv
function nudge(p, at, d, dv) {
  _r.copy(at).sub(p.obj.position);
  const rr = Math.max(0.2, _r.lengthSq());
  _w.crossVectors(_r, d).divideScalar(rr);
  p.a.x += _w.x; p.a.z += _w.z; // swing only: twisting them on every knock makes them spin
  if (dv) { _w.crossVectors(_r, dv).divideScalar(rr); p.w.x += _w.x; p.w.z += _w.z; }
}
function collide() {
  hullsToRing();
  let any = false;
  for (let i = 0; i < charmPends.length; i++) for (let j = i + 1; j < charmPends.length; j++) {
    const A = charmPends[i], B = charmPends[j];
    // A charm being dragged is heavy: the others get out of its way
    const ma = A.drag ? 0.1 : 1, mb = B.drag ? 0.1 : 1, sum = ma + mb;
    for (const ha of A.hull) for (const hb of B.hull) {
      // Depth counts for less: two charms that look overlapping from the front bump even if one is a bit behind
      _n.copy(ha.at).sub(hb.at);
      _n.z *= 0.1;
      const dist = _n.length(), gap = ha.r + hb.r - dist;
      if (gap <= 0) continue;
      any = true;
      if (dist < 1e-4) _n.set(1, 0, 0); else _n.divideScalar(dist);
      // How fast they're closing along the line between them
      const closing = pointVel(A, ha.at, _v).dot(_n) - pointVel(B, hb.at, _vj).dot(_n);
      const bounce = closing < 0 ? -closing * 1.3 : 0;
      nudge(A, ha.at, _v.copy(_n).multiplyScalar(gap * ma / sum), _vj.copy(_n).multiplyScalar(bounce * ma / sum));
      nudge(B, hb.at, _v.copy(_n).multiplyScalar(-gap * mb / sum), _vj.copy(_n).multiplyScalar(-bounce * mb / sum));
    }
  }
  return any;
}

/* ---------- Loop ---------- */
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
const SQ = new THREE.Quaternion(), SE = new THREE.Euler(), SP = new THREE.Vector3();
let last = performance.now(), time = 0, flung = 0;
// Which way each piece flies off: up, and out towards its own side
const FLING = [[-0.5, 1.6], [0.6, 1.9], [0.7, 1.4], [-0.6, 1.5], [0.5, 2.1], [-0.7, 1.7], [0.6, 1.3], [-0.5, 2.0]];
function frame(now) {
  requestAnimationFrame(frame);
  // Keeps going a screen past the scene, so the note's slow exit below is finished smoothly
  const visible = document.body.classList.contains('at-home') && sceneEl.getBoundingClientRect().bottom > -innerHeight;
  if (!visible) { last = now; pends.forEach(p => { p.pp = null; }); return; }
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  time += dt;
  t = ease(scrollProgress());
  // Leaving: from just before the note starts to scroll away, the pieces fling off faster than it, speeding up
  // as they go. They follow a smoothed copy of the scroll, so they carry on a moment after you stop.
  const end = sceneEl.offsetHeight / innerHeight - 1;
  const goal = Math.max(0, scrolled - (end - 0.3));
  flung += (goal - flung) * (1 - Math.exp(-dt * 5));
  // The note leaves with some resistance: it moves at about half the scroll speed while the pieces fly off
  if (!reduced) {
    const out = Math.max(0, scrolled - end) * innerHeight;
    note.style.transform = out ? `translateY(${Math.min(out * 0.48, innerHeight * 0.42).toFixed(1)}px)` : '';
  }
  // Physics in small steps, so fast swings stay steady
  const breeze = reduced ? 0 : Math.sin(time * 0.9) * 0.05 + Math.sin(time * 2.3) * 0.02;
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    pends.forEach(p => p.step(dt / steps, breeze));
    rig.updateMatrixWorld(true);
    // A couple of passes, so a charm pushed into a third one gets sorted out too
    for (let k = 0; k < 2 && collide(); k++) {
      charmPends.forEach(p => p.obj.rotation.set(p.a.x, p.a.y, p.a.z, 'YXZ'));
      rig.updateMatrixWorld(true);
    }
  }
  // Each piece: where the keychain puts it, eased towards its own spot beside the note as you scroll
  const px = (pointer.x - 0.5) * 2, py = (pointer.y - 0.5) * 2;
  pieces.forEach((p, i) => {
    p.ghost.matrixWorld.decompose(P, Q, S);
    const s = p.scatter;
    const lay = narrow
      // Phones: the pieces peek out from behind the note's sides, clear of the top and bottom edges
      ? { fx: [-0.78, 0.8, 0.82, -0.8, 0.78, -0.82, 0.8, -0.78][i], fy: [0.62, 0.66, 0.1, 0.18, -0.36, -0.3, -0.66, -0.62][i] }
      : s;
    p.spin = (p.spin || 0) + (p.spinV || 0) * dt;
    p.spinV = (p.spinV || 0) * Math.pow(0.4, dt);
    const hold = Math.max(0, scrolled - 0.6); // drifting starts as the pieces settle round the note
    const [dy, dr] = DRIFT[i % DRIFT.length];
    const [fx, fy] = FLING[i % FLING.length];
    const f = flung * flung * 3 + flung * 0.8; // accelerating: slow to start, then gone
    SP.set(lay.fx * viewW / 2 + px * 0.12 * (1 + s.z * 0.2) + f * fx * viewW * 0.35,
      lay.fy * viewH / 2 - py * 0.1 + Math.sin(time * 0.8 + i * 1.7) * 0.09 + hold * dy * 0.55 * viewH * (narrow ? 0.6 : 1) + f * fy * viewH * 0.5, s.z);
    SE.set((s.rx || 0) + Math.sin(time * 0.5 + i) * 0.12 + hold * dr * 0.5 + f * dr * 2, (s.ry || 0) + time * 0.22 * (i % 2 ? 1 : -1) + p.spin + hold * dr * 1.4 + f * dr * 3, (s.rz || 0) + hold * dr * 0.4 + f * dr * 1.5);
    SQ.setFromEuler(SE);
    p.holder.position.lerpVectors(P, SP, t);
    p.holder.quaternion.slerpQuaternions(Q, SQ, t);
    p.holder.scale.copy(S).multiplyScalar(1 + t * ((s.s || 1) * (narrow ? 0.75 : 1) - 1));
  });
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
