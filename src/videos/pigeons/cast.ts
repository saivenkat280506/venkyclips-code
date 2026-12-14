// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, fxBurst, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, toonHeight, SAILOR_LOOK, OFFICER_LOOK, QM_LOOK, crewLook } from "./rigcast";
import type { Look } from "./rig";
import { LINE_T } from "./timing";
import { FPS, SHOTS, V3, smooth, clamp01, P, at as atSet, LOFT, JIB, BEAM, PIN, TABLE, OLDH, NEWH, flockX, F_NORF9,
  T_FLOCK, T_NOT0, T_OWN, T_TRAIN, T_HOUSE4, T_GUNS, T_SEA5, T_RENT, T_BEST, T_RELEASED, T_HOME6, T_WHERE7, T_NORFOLK8, T_SETTLE, T_CRANES,
  T_GOOD, T_NOT10, T_FLOWN, T_FETCH, T_DARK, T_CATCH12, T_PLACE, T_NEVER13, T_CAT, T_WALKING, T_OLD, T_NEVER15, T_EXEC, T_SLEEPS, T_HOPE, T_CLEANED } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string; rig: Look };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : rigFront(p, who.rig, { bodyH: toonHeight(seed, who.o.build === "stout", fo.facing ?? 0) }, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- the cast by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; lift?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; shut?: boolean; roll?: number };
// the cast: the sailor (hero, yellow oilskin + giant white hat), the executive officer, the pigeon quartermaster, deck crew
const SAIL: Who = { i: 1, o: CHIEF, okey: "sailor", rig: SAILOR_LOOK }, OFF: Who = { i: 2, o: MATH, okey: "officer", rig: OFFICER_LOOK };
const QM: Who = { i: 3, o: CHIEF, okey: "qm", rig: QM_LOOK };
const CREW: Who[] = [0, 1, 2].map((v) => ({ i: 10 + v, o: crew(v), okey: `crew${v}`, rig: crewLook(v) }));
const L = LEAD;
/** reaction switch: a before the word, b after (0-3 f lead) */
const at = (t: number, w: number, a: Expr, b: Expr) => (t < w - L ? a : b);
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = r.shut ? 1 : lidAt(t, r.who.i, []);
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" && !r.shut ? 0 : blink, facing: r.facing ?? 0 };
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
  if (r.mirror) pl.mirror = true;
  if (r.roll) pl.roll = r.roll;
  out.places.push(pl);
  if (!r.noBlob) blob(out, x, y, z, r.scale ?? 1);
};
const add = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
/** a burst card (impact / pop) */
const burst = (out: Stage, t: number, t0: number, pos: V3, size: number) => {
  if (t < t0 || t >= t0 + 6 / FPS) return;
  const u = (t - t0) / (6 / FPS);
  out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: pos[0], y: pos[1], z: pos[2], w: size, h: size });
};

// ---------------- pigeons (ink-drawn unlit cards) ----------------
type Bird = "f0" | "f1" | "f2" | "f3" | "perch" | "peck" | "sleep" | "point";
const KK = "#241726";
/** a side-view pigeon facing right in a 256 x 256 canvas: blue-grey body, green-violet neck, orange eye, two wing bars */
const drawBird = (p: Pen, st: Bird, flip: boolean) => {
  const g = p.g; g.save(); if (flip) { g.translate(256, 0); g.scale(-1, 1); }
  g.lineJoin = g.lineCap = "round"; g.strokeStyle = KK; g.lineWidth = 7;
  const fill = (path: () => void, c: string | CanvasGradient) => { g.beginPath(); path(); g.fillStyle = c; g.fill(); g.stroke(); };
  const fly = st[0] === "f", sleep = st === "sleep", peck = st === "peck";
  const hx = peck ? 196 : 186, hy = peck ? 130 : sleep ? 108 : 92;
  if (!fly) { g.lineWidth = 6; for (const x of [118, 140]) { g.beginPath(); g.moveTo(x, 182); g.lineTo(x + 4, 212); g.strokeStyle = "#e0707a"; g.lineWidth = 9; g.stroke(); g.strokeStyle = KK; g.lineWidth = 3; g.stroke(); } g.lineWidth = 7; }
  // far wing (flying, behind the body)
  const wa = fly ? [-1.1, -0.35, 0.45, -0.2][Number(st[1])] : 0;
  if (fly) fill(() => { g.moveTo(140, 130); g.lineTo(140 + 110 * Math.sin(wa + 0.2) * 0.5 - 20, 130 + 120 * Math.sin(wa) - 10); g.lineTo(178, 128); }, "#6c7590");
  fill(() => { g.moveTo(70, 140); g.lineTo(14, fly ? 140 : 168); g.lineTo(22, fly ? 112 : 186); g.lineTo(84, 160); }, "#5f6880"); // tail
  fill(() => g.ellipse(124, 146, 72, 44, fly ? 0 : -0.12, 0, 7), "#97a1b8"); // body
  const ng = g.createLinearGradient(hx - 30, hy, hx, hy + 60); ng.addColorStop(0, "#5fae8a"); ng.addColorStop(1, "#8a6aae");
  fill(() => { g.moveTo(150, 150); g.quadraticCurveTo(hx - 34, hy + 10, hx - 6, hy + 4); g.lineTo(hx + 12, hy + 26); g.quadraticCurveTo(184, 150, 166, 168); }, ng);
  fill(() => g.arc(hx, hy, 27, 0, 7), "#8f99b2"); // head
  fill(() => { g.moveTo(hx + 22, hy - 2); g.lineTo(hx + 50, hy + 6); g.lineTo(hx + 22, hy + 12); }, "#e8b070"); // beak
  g.beginPath(); g.ellipse(hx + 24, hy - 2, 7, 4, 0, 0, 7); g.fillStyle = "#fbf6ea"; g.fill();
  if (sleep) { g.beginPath(); g.moveTo(hx - 2, hy - 4); g.quadraticCurveTo(hx + 8, hy + 4, hx + 16, hy - 4); g.lineWidth = 5; g.stroke(); }
  else { g.lineWidth = 5; fill(() => g.arc(hx + 6, hy - 6, 9, 0, 7), "#f08a2c"); g.beginPath(); g.arc(hx + 8, hy - 6, 4, 0, 7); g.fillStyle = KK; g.fill(); }
  g.lineWidth = 7;
  // near wing
  if (fly) fill(() => { g.moveTo(100, 132); g.quadraticCurveTo(110 + 60 * Math.cos(wa), 132 + 130 * Math.sin(wa), 60 + 40 * Math.cos(wa), 130 + 150 * Math.sin(wa)); g.quadraticCurveTo(110, 140 + 40 * Math.sin(wa), 160, 136); }, "#7c86a0");
  else if (st === "point") fill(() => { g.moveTo(110, 130); g.quadraticCurveTo(180, 100, 240, 60); g.lineTo(236, 84); g.quadraticCurveTo(180, 130, 140, 150); }, "#7c86a0");
  else { fill(() => { g.moveTo(80, 130); g.quadraticCurveTo(130, 110, 172, 138); g.quadraticCurveTo(140, 178, 70, 160); }, "#7c86a0"); g.beginPath(); g.moveTo(104, 136); g.lineTo(118, 160); g.moveTo(124, 132); g.lineTo(138, 158); g.lineWidth = 8; g.stroke(); }
  g.restore();
};
/** world-sized pigeon card at pos; dir = travel direction (sets facing on screen); size grows gently with distance so far flocks read */
const bird = (out: Stage, cam: CamInfo, pos: V3, st: Bird, dir: V3 = [1, 0, 0], size = 0.42, rot = 0) => {
  const d = cam.pos.distanceTo(tmp.set(pos[0], pos[1], pos[2]));
  const s = size * Math.max(1, Math.pow(d / 10, 0.55));
  const flip = dir[0] * cam.right.x + dir[2] * cam.right.z < 0;
  const cw = d < 4 ? 512 : 256;
  out.fx.push({ key: `pg|${st}|${flip}`, cw, ch: cw, draw: (p) => { p.g.save(); p.g.scale(cw / 256, cw / 256); drawBird(p, st, flip); p.g.restore(); }, x: pos[0], y: pos[1] + s * 0.4, z: pos[2], w: s, h: s, rot });
};
const flapOf = (t: number, i: number): Bird => (["f0", "f1", "f2", "f3"] as Bird[])[Math.floor((t * 9 + hh(i, 4) * 4) % 4)];
/** a flock leaving `from` at t0 along dir (m/s), spreading out; n birds */
const flock = (out: Stage, cam: CamInfo, t: number, t0: number, from: V3, vel: V3, n: number, spread = 0.5, size = 0.42) => {
  for (let i = 0; i < n; i++) {
    const u = t - t0 - hh(i, 1) * 0.45;
    if (u < 0) continue;
    const a = hh(i, 2) - 0.5, b = hh(i, 3) - 0.5, c = hh(i, 5) - 0.5, e = 1 + 0.25 * u;
    const pos: V3 = [from[0] + vel[0] * u + (a * spread * 2 + c) * u * e, from[1] + vel[1] * u + b * spread * u * 2 + 0.15 * Math.sin(t * 7 + i), from[2] + vel[2] * u + (c * spread * 2 + a) * u * e];
    bird(out, cam, pos, flapOf(t, i), vel, size, 0.25 * Math.sin(t * 3 + i));
  }
};
/** birds circling a centre (training) */
const circle = (out: Stage, cam: CamInfo, t: number, c: V3, r: number, n: number, size = 0.5) => {
  for (let i = 0; i < n; i++) {
    const a = t * 0.9 + (i / n) * 6.28 + hh(i, 7) * 0.4, rr = r + hh(i, 8) * 3;
    bird(out, cam, [c[0] + Math.cos(a) * rr, c[1] + hh(i, 9) * 3 + Math.sin(t * 2 + i), c[2] + Math.sin(a) * rr], flapOf(t, i), [-Math.sin(a), 0, Math.cos(a)], size, -0.3);
  }
};
/** a row of perched birds from a to b; a few peck / bob */
const perch = (out: Stage, cam: CamInfo, t: number, a: V3, b: V3, n: number, st: Bird = "perch", size = 0.42) => {
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0.5, pk = st === "perch" && (t * 1.3 + hh(i, 6)) % 2 < 0.35 ? "peck" : st;
    bird(out, cam, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + 0.01 * i], pk as Bird, [hh(i, 11) < 0.5 ? 1 : -1, 0, 0], size);
  }
};
/** a bird landing from `from` onto `to` between t0 and t1, then perched */
const lander = (out: Stage, cam: CamInfo, t: number, i: number, from: V3, to: V3, t0: number, t1: number, size = 0.42) => {
  if (t < t0) return;
  const u = smooth((t - t0) / (t1 - t0));
  const pos: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + Math.sin(u * Math.PI) * 1.2, from[2] + (to[2] - from[2]) * u];
  bird(out, cam, pos, u < 1 ? flapOf(t, i) : (t * 1.3 + hh(i, 6)) % 2 < 0.35 ? "peck" : "perch", [to[0] - from[0], 0, to[2] - from[2]], size);
};
/** the big question mark, the Zs, the cat */
const qmark = (out: Stage, t: number, t0: number, pos: V3, size: number) => {
  if (t < t0) return;
  const u = clamp01((t - t0) / 0.25), s = size * (u < 1 ? 0.3 + 0.9 * u : 1 + 0.04 * Math.sin(t * 8));
  out.fx.push({ key: "qmark", cw: 512, ch: 512, draw: (p) => { const g = p.g; g.font = "900 470px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 30; g.strokeStyle = KK; g.strokeText("?", 256, 270); g.fillStyle = "#f3c545"; g.fillText("?", 256, 270); },
    x: pos[0], y: pos[1], z: pos[2], w: s, h: s, rot: 0.12 * Math.sin(t * 5) });
};
const zzz = (out: Stage, t: number, pos: V3) => {
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.5 + i / 3) % 1;
    out.fx.push({ key: "zz", cw: 256, ch: 256, draw: (p) => { const g = p.g; g.font = "900 200px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.strokeStyle = KK; g.strokeText("Z", 128, 136); g.fillStyle = "#fbf6ea"; g.fillText("Z", 128, 136); },
      x: pos[0] + u * 0.5, y: pos[1] + u * 0.7, z: pos[2], w: 0.12 + 0.14 * u, h: 0.12 + 0.14 * u, rot: 0.3 });
  }
};
const cat = (out: Stage, cam: CamInfo, pos: V3, dir: number, k: number) => {
  const flip = dir * cam.right.x < 0, ph = Math.floor(k * 4) % 2;
  out.fx.push({ key: `cat|${flip}|${ph}`, cw: 384, ch: 256, draw: (p) => {
    const g = p.g; g.save(); if (flip) { g.translate(384, 0); g.scale(-1, 1); } g.lineJoin = g.lineCap = "round"; g.strokeStyle = KK; g.lineWidth = 9;
    for (const [x, o] of [[110, ph ? 14 : -14], [150, ph ? -14 : 14], [240, ph ? 14 : -14], [270, ph ? -14 : 14]]) { g.beginPath(); g.moveTo(x, 160); g.lineTo(x + o, 228); g.lineWidth = 24; g.strokeStyle = KK; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#f0943a"; g.stroke(); }
    g.lineWidth = 9; g.strokeStyle = KK;
    g.beginPath(); g.moveTo(90, 130); g.quadraticCurveTo(20, 120, 40, 40); g.lineWidth = 26; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#f0943a"; g.stroke(); g.strokeStyle = KK; g.lineWidth = 9;
    g.beginPath(); g.ellipse(190, 150, 110, 52, 0, 0, 7); g.fillStyle = "#f0943a"; g.fill(); g.stroke();
    for (const x of [150, 190, 230]) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x - 8, 136); g.lineWidth = 8; g.strokeStyle = "#c0641e"; g.stroke(); }
    g.strokeStyle = KK; g.lineWidth = 9;
    g.beginPath(); g.moveTo(268, 60); g.lineTo(282, 20); g.lineTo(300, 56); g.lineTo(326, 22); g.lineTo(336, 66); g.closePath(); g.fillStyle = "#f0943a"; g.fill(); g.stroke();
    g.beginPath(); g.arc(305, 96, 50, 0, 7); g.fill(); g.stroke();
    g.fillStyle = KK; g.beginPath(); g.ellipse(322, 90, 7, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(296, 90, 6, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#e0707a"; g.beginPath(); g.arc(342, 106, 6, 0, 7); g.fill(); g.restore();
  }, x: pos[0], y: pos[1] + 0.22, z: pos[2], w: 0.75, h: 0.5 });
};

const De = (x: number, y: number, z: number): V3 => atSet("deck", x, y, z), Ya = (x: number, y: number, z: number): V3 => atSet("yard", x, y, z);
const St = (x: number, y: number, z: number): V3 => atSet("street", x, y, z), Qu = (x: number, y: number, z: number): V3 => atSet("quarters", x, y, z);
/** the loft ledges (front face z 6.2): two rows of three holes */
const LEDGE = (row: number, i: number): V3 => add(LOFT, [-0.83 + i * 0.83, row ? 0.89 : 1.64, -0.12]);
/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const T0 = (i: number) => LINE_T[i];
  switch (id) {
    case 1: { // hook: the whole flock bursting out of the pigeon house, the sailor flinging his arms, the officer aghast
      p({ who: SAIL, at: P.dSail0, expr: "grin", pose: "fling", k: wig(1.4), look: 1 });
      p({ who: OFF, at: P.dOff0, expr: t < T_NOT0 ? "shock" : "pained", pose: t < T_NOT0 ? "shrug" : "hips", k: wig(1.2), look: -1 });
      flock(out, cam, t, -0.6, add(LOFT, [0, 1.4, 0.1]), [0.6, 2.4, -1.8], 30, 0.9, 0.62);
      flock(out, cam, t, -0.2, add(LOFT, [0, 1.6, 0.4]), [1.5, 3.0, 4.0], 18, 0.6, 0.6);
      burst(out, t, T_FLOCK - 0.05, add(LOFT, [0.3, 1.5, -0.4]), 0.7);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) flock(out, cam, t, 0.85 + 0.12 * (i + r), add(LEDGE(r, i), [0, 0.1, 0]), [0.8 * (i - 1), 1.4, -2.2], 4, 0.4, 0.45);
      break;
    }
    case 2: break; // the ship
    case 3: // pigeon post: a pigeon on the giant hat, the officer's notepad, crew with baskets
      p({ who: SAIL, at: P.dSail2, expr: at(t, T_OWN, "smile_closed", "grin"), pose: "hips", look: 0.6 });
      p({ who: OFF, at: P.dOff2, expr: "stern", pose: "notepad", k: wig(0.6), look: -1 });
      p({ who: CREW[0], at: P.dCrew2, expr: "smile", pose: "hold", k: 0.3, look: -1 });
      bird(out, cam, add(P.dSail2, [0.02, 2.08, 0.05]), (t * 1.2) % 2 < 0.4 ? "peck" : "perch", [1, 0, 0], 0.5);
      break;
    case 4: // Norfolk: the flock training round the cranes; the sailor waving them on
      circle(out, cam, t, Ya(-15, 11, 12), 7, 24, 1.4);
      p({ who: SAIL, at: P.ySail3, expr: at(t, T_TRAIN, "smile", "grin"), pose: "point", k: smooth((t - T_TRAIN + 0.4) / 0.4), look: -1 });
      break;
    case 5: // moving in: birds flying into the house between the guns
      if (t < T_GUNS - 0.4) p({ who: SAIL, at: P.dSail4, expr: "smile", pose: "case", look: 1 });
      for (let i = 0; i < 6; i++) lander(out, cam, t, i, De(-6 + i * 2.5, 5 + hh(i, 2) * 2, 18 + i), LEDGE(i % 2, (i * 2) % 3), T0(4) - 0.3 + i * 0.35, T0(4) + 1.1 + i * 0.35);
      void T_HOUSE4;
      break;
    case 6: // sea view, free meals, no rent
      perch(out, cam, t, LEDGE(0, 0), LEDGE(0, 2), 3); perch(out, cam, t, LEDGE(1, 0), LEDGE(1, 2), 3);
      perch(out, cam, t, De(0.75, 0.16, 5.35), De(1.05, 0.16, 5.6), 2, "peck");
      void T_SEA5; void T_RENT; void T_BEST;
      break;
    case 7: { // off Tangier Island: released from the basket
      p({ who: SAIL, at: P.dSail6, expr: at(t, T_RELEASED, "smile_closed", "grin"), pose: t > T_RELEASED - 0.2 ? "fling" : "hold", k: wig(1.3), look: 1 });
      p({ who: OFF, at: P.dOff6, expr: at(t, T_HOME6, "stern", "smile_closed"), pose: "notepad", k: wig(0.6), look: -1 });
      flock(out, cam, t, T_RELEASED - 0.1, De(4.2, 0.9, 6.6), [1.8, 2.6, 4.5], 20, 0.7, 0.42);
      break;
    }
    case 8: // where do you think they went? empty sky, giant "?"
      p({ who: SAIL, at: P.dSail7, expr: at(t, T_WHERE7, "neutral", "nervous"), pose: "shrug", k: wig(0.8), look: 1 });
      p({ who: OFF, at: P.dOff7, expr: "dazed", pose: "think", look: -1 });
      qmark(out, t, T_WHERE7 - 0.1, De(0.0, 3.6, 6.5), 1.6);
      break;
    case 9: { // over the sea, then Norfolk
      if (t < F_NORF9 / FPS) {
        for (let i = 0; i < 16; i++) { const x = flockX(t) - 2 + hh(i, 1) * 6, y = 8.5 + hh(i, 2) * 3 + 0.2 * Math.sin(t * 6 + i), z = 128 + hh(i, 3) * 6; bird(out, cam, De(x, y, z), flapOf(t, i), [-1, 0, 0], 0.5); }
      } else flock(out, cam, t, T_NORFOLK8 - 0.4, Ya(-2, 9, -40), [-0.5, 1.2, 9], 18, 0.35, 1.0);
      break;
    }
    case 10: // settle in way up on the cranes
      for (let i = 0; i < 9; i++) lander(out, cam, t, i, Ya(-4 + i * 1.2, 26, 10 + i), [JIB[0] - 4.5 + i * 1.1, JIB[1], JIB[2] - 0.7], T_SETTLE - 0.4 + i * 0.12, T_SETTLE + 0.6 + i * 0.12, 0.8);
      void T_CRANES;
      break;
    case 11: // "Sir, the birds have gone home." "Good. Where is home?" "Not here."
      p({ who: SAIL, at: P.dSail10, expr: t < T_GOOD ? "nervous" : at(t, T_NOT10, "neutral", "pained"), pose: t < T_GOOD - 0.1 ? "point" : "shrug", k: t < T_GOOD ? 0.6 : wig(0.8), look: 1 });
      p({ who: OFF, at: P.dOff10, expr: at(t, T_GOOD, "stern", at(t, T_NOT10 + 0.15, "smile_closed", "shock")), pose: "hips", look: -1 });
      break;
    case 12: // quartermaster flown in with his net
      if (t > T_FETCH - 0.4) p({ who: QM, at: P.yQM11, expr: at(t, T_FETCH, "stern", "grin"), pose: "net", look: -1 });
      void T_FLOWN;
      break;
    case 13: // after dark: lantern, then the net
      p({ who: QM, at: P.yQM12, expr: at(t, T_CATCH12, "stern", "grin"), pose: t < T_CATCH12 - 0.3 ? "lantern" : "net", look: -1 });
      perch(out, cam, t, Ya(-7.8, 6.14, 2.25), Ya(-4.2, 6.14, 2.25), 6, "sleep", 0.6);
      void T_DARK;
      break;
    case 14: // the chart: a pigeon on the chart table points at the pin; the sailor scratches his head
      void T_NEVER13;
      bird(out, cam, add(PIN, [0.95, 0.25, 0.2]), t > T_PLACE - 0.3 ? "point" : "perch", [-1, 0, 0], 0.9, t > T_PLACE - 0.3 ? 0.75 : 0); void TABLE;
      void PIN;
      break;
    case 15: { // the cat walks back to the old house
      const u = smooth((t - T_CAT + 0.2) / (T_OLD + 0.4 - T_CAT));
      cat(out, cam, St(2.6 - 6.0 * u, 0, -0.6), -1, t * 2);
      p({ who: SAIL, at: P.sSail, expr: at(t, T_WALKING, "smile", "pained"), pose: "case", look: -1 });
      void OLDH; void T_OLD;
      break;
    }
    case 16: // birds stay on the crane beam; the ship leaves
      perch(out, cam, t, Ya(2.3, 1.14, -12.8), Ya(5.7, 1.14, -12.8), 5, "perch", 0.5);
      void BEAM; void T_NEVER15;
      break;
    case 17: // the XO moves into the pigeon house
      p({ who: OFF, at: add(P.dOff16, [smooth((t - T0(16)) / 2.2) * 1.0, 0, 0.5 * smooth((t - T0(16)) / 2.2)]), expr: at(t, T_EXEC, "neutral", "smile_closed"), pose: "case", look: 1 });
      p({ who: SAIL, at: P.dSail16, expr: at(t, T_EXEC, "neutral", "grin"), pose: "hips", look: -1 });
      break;
    case 18: { // asleep in the pigeon house; "hope they cleaned it"
      const awake = t > T_CLEANED - 0.1;
      p({ who: OFF, at: P.qOff, expr: awake ? "shock" : "smile_closed", shut: !awake, noBlob: true });
      if (!awake) zzz(out, t, Qu(0.15, 2.0, -0.45));
      bird(out, cam, Qu(-0.18, 1.93, -0.48), t > T_HOPE ? "peck" : "sleep", [-1, 0, 0], 0.4);
      perch(out, cam, t, Qu(-1.6, 1.47, -1.1), Qu(1.4, 1.47, -1.1), 4, "sleep", 0.36);
      void T_SLEEPS;
      break;
    }
  }
  void CREW; void clamp01; void T_SEA5; void QM;
  return out;
};
export { FPS };
