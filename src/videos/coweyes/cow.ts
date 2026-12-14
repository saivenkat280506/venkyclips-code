// The hero animals of "Why He Painted Eyes on Cow Butts", built as real toon geometry (inked by the world ink pass) so they read
// at thumbnail size: Tswana / Nguni cattle (barrel body, separate rump ellipsoid that carries the painted marking, udder, legs with
// dark hooves, head with pale muzzle, sideways ears, curved horns, tail with a dark tuft) and a lion (tawny body, dark shaggy
// mane, round ears, cream muzzle, tufted tail). Local space: the animal faces +z, soles at y 0. Posed per frame by world.ts.
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const mtx = (x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const SPH = new THREE.SphereGeometry(1, 28, 18);

export type Mark = "none" | "eyes" | "eye1" | "cross";
type Coat = { base: string; patch: string | null; leg: string; n: number };
/** 0 red-brown with white patches (the hook cow), 1 black and white Nguni, 2 fawn, 3 cream with brown spots */
export const COATS: Coat[] = [
  { base: "#a04e28", patch: "#f2ead8", leg: "#8a4020", n: 5 },
  { base: "#2c2628", patch: "#f4f0e6", leg: "#2c2628", n: 9 },
  { base: "#c99a60", patch: "#f0dcb4", leg: "#b88a52", n: 4 },
  { base: "#eee4d0", patch: "#8a4a2a", leg: "#d8ccb6", n: 14 },
];

/** coat texture with soft-edged patches; the rump texture also carries the marking, centred on u 0.75 (the -z pole) */
const coatTex = (ci: number, mark: Mark | "body") => ctex(`cow_${ci}_${mark}`, 2048, 1024, (g, r) => {
  const c = COATS[ci];
  g.fillStyle = c.base; g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < 500; k++) { g.fillStyle = jit(r, c.base, 0.06, 4, 0.08); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 2048, r() * 1024, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  if (c.patch) for (let k = 0; k < c.n; k++) {
    let x = r() * 2048, y = 200 + r() * 600;
    if (mark !== "body" && Math.abs(x - 1536) < 380 && y > 260 && y < 760) x = (x + 900) % 2048; // keep the marking area clean
    g.fillStyle = c.patch; g.beginPath();
    const R = 70 + r() * 130;
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = R * (0.7 + 0.5 * r()); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    g.fill();
  }
  if (mark === "body") { const sh = g.createLinearGradient(0, 0, 0, 1024); sh.addColorStop(0, "rgba(255,240,220,.12)"); sh.addColorStop(0.5, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(30,10,10,.18)"); g.fillStyle = sh; g.fillRect(0, 0, 2048, 1024); return; }
  // ---- the marking (1 m on the rump ~ 700 px across, 680 px up) ----
  const cx = 1536, cy = 470;
  const eye = (x: number, flip: number) => {
    g.save(); g.translate(x, cy); g.scale(flip, 1);
    const w = 122, h = 80;
    g.beginPath(); g.moveTo(-w, 6); g.bezierCurveTo(-w * 0.55, -h * 1.25, w * 0.55, -h * 1.25, w, -4); g.bezierCurveTo(w * 0.5, h * 1.1, -w * 0.5, h * 1.1, -w, 6); g.closePath();
    g.fillStyle = "#fdfcf6"; g.fill(); g.lineWidth = 26; g.lineJoin = "round"; g.strokeStyle = "#0c0a0c"; g.stroke();
    g.save(); g.clip();
    g.beginPath(); g.arc(12, 4, 60, 0, 7); g.fillStyle = "#1a1416"; g.fill();
    g.beginPath(); g.arc(12, 4, 32, 0, 7); g.fillStyle = "#000"; g.fill();
    g.beginPath(); g.arc(-12, -26, 22, 0, 7); g.fillStyle = "#fff"; g.fill();
    g.restore();
    g.beginPath(); g.moveTo(-w * 1.02, -26); g.bezierCurveTo(-w * 0.5, -h * 1.75, w * 0.5, -h * 1.7, w * 1.05, -30); g.lineWidth = 24; g.lineCap = "round"; g.stroke(); // painted brow lid
    g.restore();
  };
  if (mark === "eyes" || mark === "eye1") eye(cx + 150, -1);
  if (mark === "eyes") eye(cx - 150, 1);
  if (mark === "cross") { g.lineCap = "round"; g.strokeStyle = "#141014"; g.lineWidth = 46; g.beginPath(); g.moveTo(cx - 130, cy - 120); g.lineTo(cx + 130, cy + 120); g.moveTo(cx + 130, cy - 120); g.lineTo(cx - 130, cy + 120); g.stroke(); }
});

export type CowParts = { root: THREE.Group; body: THREE.Group; legs: THREE.Group[]; rump: THREE.Mesh; tail: THREE.Group; head: THREE.Group; marks: Record<Mark, THREE.Material>; coat: number };

/** one cow (coat ci) */
export const makeCow = (ci: number): CowParts => {
  const c = COATS[ci];
  const M = {
    body: lamb({ map: coatTex(ci, "body") }), leg: lamb({ color: c.leg }), hoof: lamb({ color: "#2a2024" }), muzzle: lamb({ color: "#e8b4a8" }),
    nose: lamb({ color: "#4a2a2e" }), horn: lamb({ color: "#efe4c8" }), tip: lamb({ color: "#3a3030" }), udder: lamb({ color: "#f0b0a8" }),
    eye: lamb({ color: "#120c10" }), ear: lamb({ color: ci === 3 ? "#c08a6a" : c.base }), tuft: lamb({ color: "#2a2024" }),
  };
  const marks = Object.fromEntries((["none", "eyes", "eye1", "cross"] as Mark[]).map((m) => [m, lamb({ map: coatTex(ci, m) })])) as unknown as Record<Mark, THREE.Material>;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const b = new Batch();
  // barrel body: a capsule along z
  const cap = new THREE.CapsuleGeometry(0.42, 1.05, 8, 20); cap.rotateX(Math.PI / 2);
  b.add(cap, M.body, mtx(0, 1.02, 0.08, [1.0, 1.12, 1]));
  b.add(SPH, M.body, mtx(0, 1.12, 0.62, [0.4, 0.42, 0.42])); // shoulders / hump
  // neck to the head
  const neck = new THREE.CylinderGeometry(0.2, 0.3, 0.6, 14); b.add(neck, M.body, mtx(0, 1.12, 0.95, [1, 1, 1], 1.15, 0, 0));
  b.add(SPH, M.udder, mtx(0, 0.6, -0.42, [0.2, 0.15, 0.22]));
  for (const [x, z] of [[-0.07, -0.36], [0.07, -0.36], [-0.07, -0.5], [0.07, -0.5]]) b.add(new THREE.CylinderGeometry(0.025, 0.03, 0.12, 6), M.udder, mtx(x, 0.47, z));
  b.build(body);
  // rump: its own ellipsoid, the painted marking faces -z
  const rump = new THREE.Mesh(SPH, marks.none); rump.position.set(0, 1.04, -0.62); rump.scale.set(0.47, 0.5, 0.5); rump.castShadow = rump.receiveShadow = true; body.add(rump);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.18, 1.22); body.add(head);
  const hb = new Batch();
  hb.add(SPH, M.body, mtx(0, 0.02, 0.12, [0.21, 0.23, 0.36], 0.5));
  hb.add(SPH, M.muzzle, mtx(0, -0.15, 0.4, [0.18, 0.14, 0.14], 0.3));
  for (const s of [-1, 1]) {
    hb.add(SPH, M.nose, mtx(s * 0.07, -0.13, 0.52, [0.035, 0.03, 0.02]));
    hb.add(SPH, M.eye, mtx(s * 0.15, 0.1, 0.17, [0.045, 0.05, 0.045]));
    hb.add(SPH, M.ear, mtx(s * 0.32, 0.12, 0.0, [0.17, 0.05, 0.08], 0, 0, s * -0.35));
    const crv = new THREE.CatmullRomCurve3([V(s * 0.1, 0.18, 0.02), V(s * 0.3, 0.24, 0.0), V(s * 0.44, 0.38, 0.02), V(s * 0.46, 0.56, 0.06)]);
    hb.add(new THREE.TubeGeometry(crv, 12, 0.045, 8), M.horn);
    hb.add(SPH, M.tip, mtx(s * 0.46, 0.57, 0.06, [0.03, 0.05, 0.03]));
  }
  hb.build(head);
  // legs: pivot at the hip / shoulder, cylinder down to a dark hoof
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.25, 0.66], [0.25, 0.66], [-0.25, -0.64], [0.25, -0.64]]) {
    const L = new THREE.Group(); L.position.set(x, 0.92, z); body.add(L);
    const lb = new Batch(); lb.add(new THREE.CylinderGeometry(0.1, 0.075, 0.82, 10), M.leg, mtx(0, -0.43, 0)); lb.add(new THREE.CylinderGeometry(0.085, 0.095, 0.1, 10), M.hoof, mtx(0, -0.87, 0)); lb.build(L);
    legs.push(L);
  }
  // tail: from the top of the rump, hanging down the middle, a dark tuft
  const tail = new THREE.Group(); tail.position.set(0, 1.46, -1.04); body.add(tail);
  { const tb = new Batch(); const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -0.15, -0.08), V(0, -0.5, -0.06), V(0, -0.78, -0.02)]);
    tb.add(new THREE.TubeGeometry(crv, 10, 0.03, 6), M.leg); tb.add(SPH, M.tuft, mtx(0, -0.86, -0.02, [0.06, 0.13, 0.06])); tb.build(tail); }
  return { root, body, legs, rump, tail, head, marks, coat: ci };
};

export type CowPose = { pos: [number, number, number]; yaw: number; mark: Mark; walk?: number; graze?: number; swish?: number; lie?: number; turn?: number; tailAside?: number };
/** pose one cow: walk = gait phase (radians, undefined = standing), graze 0..1 head down, swish = tail swing phase */
export const poseCow = (c: CowParts, p: CowPose, t: number) => {
  c.root.visible = true; c.root.position.set(...p.pos); c.root.rotation.set(0, p.yaw, 0);
  c.rump.material = c.marks[p.mark];
  const w = p.walk;
  c.legs.forEach((L, i) => { const ph = (i === 0 || i === 3 ? 0 : Math.PI); L.rotation.x = w === undefined ? 0 : 0.32 * Math.sin(w + ph); });
  c.body.position.y = w === undefined ? 0 : 0.02 * Math.abs(Math.sin(w));
  const gz = p.graze ?? 0;
  const tn = p.turn ?? 0; c.head.rotation.set(0.15 + 0.9 * gz - 0.2 * tn, 0.15 * Math.sin(t * 0.7 + p.pos[0]) * (1 - tn) + 1.9 * tn, 0.25 * tn);
  c.head.position.x = 0.62 * tn;
  c.head.position.y = 1.18 - 0.55 * gz + 0.2 * (p.turn ?? 0); c.head.position.z = 1.22 + 0.05 * gz - 0.5 * (p.turn ?? 0);
  const ta = p.tailAside ?? 0; // swung over to one hip, clear of the painted eyes
  c.tail.position.set(-0.5 * ta, 1.46 - 0.12 * ta, -1.04 + 0.32 * ta);
  c.tail.rotation.set(0.05, 0, 0.18 * Math.sin((p.swish ?? t * 1.3 + p.pos[2])) * (1 - ta) - 0.35 * ta);
};

// ---------------- the lion ----------------
export type LionParts = { root: THREE.Group; body: THREE.Group; legs: THREE.Group[]; head: THREE.Group; tail: THREE.Group; pupils: THREE.Group };
export const makeLion = (): LionParts => {
  const M = { fur: lamb({ color: "#e0a24e" }), belly: lamb({ color: "#f4d49a" }), mane: lamb({ color: "#9a4a1c" }), mane2: lamb({ color: "#b8621e" }), mane3: lamb({ color: "#7a3614" }),
    nose: lamb({ color: "#4a2420" }), mouth: lamb({ color: "#3a1a16" }), white: lamb({ color: "#fbf6ea" }), iris: lamb({ color: "#e8a020" }), pupil: lamb({ color: "#14100c" }),
    brow: lamb({ color: "#5a2a12" }), tuft: lamb({ color: "#5a2812" }), ear: lamb({ color: "#d08a40" }), earIn: lamb({ color: "#f0c890" }) };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const b = new Batch();
  const cap = new THREE.CapsuleGeometry(0.3, 1.0, 8, 18); cap.rotateX(Math.PI / 2); b.add(cap, M.fur, mtx(0, 0.78, 0, [1, 1.05, 1]));
  b.add(SPH, M.fur, mtx(0, 0.86, 0.5, [0.34, 0.38, 0.4]));
  b.add(SPH, M.belly, mtx(0, 0.6, 0.05, [0.24, 0.16, 0.55]));
  b.build(body);
  const head = new THREE.Group(); head.position.set(0, 1.0, 0.92); body.add(head);
  const hb = new Batch();
  // mane: a big rounded ball plus two rings of round, layered tufts framing the face (no spikes)
  hb.add(SPH, M.mane3, mtx(0, -0.02, -0.16, [0.5, 0.52, 0.38]));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; hb.add(SPH, i % 2 ? M.mane : M.mane2, mtx(Math.cos(a) * 0.4, Math.sin(a) * 0.4 - 0.03, -0.06, [0.17, 0.17, 0.14])); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; hb.add(SPH, i % 2 ? M.mane2 : M.mane, mtx(Math.cos(a) * 0.3, Math.sin(a) * 0.3 - 0.03, 0.02, [0.13, 0.13, 0.11])); }
  // face
  hb.add(SPH, M.fur, mtx(0, 0.02, 0.1, [0.25, 0.27, 0.23]));
  hb.add(SPH, M.belly, mtx(0, -0.1, 0.27, [0.15, 0.1, 0.11]));
  hb.add(SPH, M.belly, mtx(0, -0.18, 0.22, [0.09, 0.05, 0.07]));
  { const ng = new THREE.ConeGeometry(0.06, 0.05, 3); ng.rotateX(Math.PI / 2); ng.rotateZ(Math.PI); hb.add(ng, M.nose, mtx(0, -0.04, 0.36, [1, 1, 1])); }
  hb.add(new THREE.BoxGeometry(0.012, 0.06, 0.012), M.mouth, mtx(0, -0.1, 0.375));
  for (const s of [-1, 1]) {
    hb.add(new THREE.BoxGeometry(0.06, 0.012, 0.012), M.mouth, mtx(s * 0.03, -0.135, 0.365, [1, 1, 1], 0, 0, s * -0.4));
    hb.add(SPH, M.ear, mtx(s * 0.2, 0.25, 0.04, [0.08, 0.08, 0.04])); hb.add(SPH, M.earIn, mtx(s * 0.2, 0.25, 0.075, [0.045, 0.045, 0.02]));
    hb.add(SPH, M.white, mtx(s * 0.1, 0.08, 0.28, [0.06, 0.055, 0.035]));
    hb.add(SPH, M.iris, mtx(s * 0.1, 0.08, 0.305, [0.04, 0.042, 0.02]));
    hb.add(new THREE.BoxGeometry(0.1, 0.022, 0.02), M.brow, mtx(s * 0.1, 0.155, 0.3, [1, 1, 1], 0, 0, s * 0.25));
  }
  hb.build(head);
  const pupils = new THREE.Group(); head.add(pupils);
  { const pb = new Batch(); for (const s of [-1, 1]) pb.add(SPH, M.pupil, mtx(s * 0.1, 0.08, 0.322, [0.02, 0.028, 0.012])); pb.build(pupils); }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.2, 0.55], [0.2, 0.55], [-0.2, -0.5], [0.2, -0.5]]) {
    const L = new THREE.Group(); L.position.set(x, 0.7, z); body.add(L);
    const lb = new Batch(); lb.add(new THREE.CylinderGeometry(0.1, 0.08, 0.68, 10), M.fur, mtx(0, -0.34, 0)); lb.add(SPH, M.belly, mtx(0, -0.68, 0.04, [0.1, 0.05, 0.13])); lb.build(L);
    legs.push(L);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.85, -0.75); body.add(tail);
  { const tb = new Batch(); const crv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -0.1, -0.3), V(0, 0.05, -0.65), V(0, 0.25, -0.85)]);
    tb.add(new THREE.TubeGeometry(crv, 12, 0.035, 6), M.fur); tb.add(SPH, M.tuft, mtx(0, 0.3, -0.9, [0.07, 0.09, 0.07])); tb.build(tail); }
  return { root, body, legs, head, tail, pupils };
};
export type LionPose = { pos: [number, number, number]; yaw: number; crouch?: number; walk?: number; headYaw?: number; look?: number };
/** crouch 0..1 (belly toward the grass, head low), walk = gait phase, headYaw turns the head (rad), look shifts the pupils */
export const poseLion = (l: LionParts, p: LionPose, t: number) => {
  l.root.visible = true; l.root.position.set(...p.pos); l.root.rotation.set(0, p.yaw, 0);
  const c = p.crouch ?? 0, w = p.walk;
  l.body.position.y = -0.28 * c + (w === undefined ? 0 : 0.02 * Math.abs(Math.sin(w)));
  l.legs.forEach((L, i) => { const ph = (i === 0 || i === 3 ? 0 : Math.PI); L.rotation.x = w === undefined ? 0 : 0.35 * Math.sin(w + ph); L.scale.y = 1 - 0.38 * c; });
  l.head.rotation.set(0.1 * c, p.headYaw ?? 0, 0); l.head.position.y = 1.0 - 0.06 * c;
  l.pupils.position.x = 0.02 * (p.look ?? 0);
  l.tail.rotation.set(0, 0.3 * Math.sin(t * 1.6), 0);
};
