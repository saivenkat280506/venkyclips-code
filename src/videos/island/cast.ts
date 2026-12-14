// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer (rain, gulls, smoke, fire, feathers, footprints, candle).
// Faces change on key words (face()), with a head tilt and a 6-frame squash-stretch; never the same face two shots running.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, toonHeight, HERO_LOOK, NIC_LOOK, SAILOR_LOOK, MATE_LOOK, NIDEVER_LOOK, DITTMAN_LOOK, PADRE_LOOK, TOWNS_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, clamp01, P, PRINTS, LEDGE, TALLY, FIRE, Sh, Be, Hu, Mi, on, shipAt, boatAt, stormOf, groundH,
  T_WITHOUT, T_SCHOONER, T_PEOPLE, T_PANICKED, T_MAINLAND2, T_FORGOT, T_ME, T_SEAL, T_GREEN, T_FEATHERS, T_THREE, T_SPOTS, T_FOOT, T_TAKE, T_UNDERSTANDS, T_JUANA, T_DIES, T_ALONE10 } from "./story";
import { LIGHTS, LightName } from "./lights";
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
  /** card width multiple (crawl = 2: a 1200-unit-wide card) */
  wide?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
  /** a strip from (x,y,z) to seg, w = thickness (ropes, poles): camera-facing, aligned with the segment */
  seg?: V3 };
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
let LNAME: LightName = "day";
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
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.16, 0.18, 0.32], lamp: [0.22, 0.16, 0.24], storm: [0.2, 0.22, 0.34] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME !== "golden") {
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
/** 3D hand props posed by world.ts (the pouring jug): position, quaternion, scale */
export type Held = { kind?: "bucket" | "bucketTag"; pos: V3; q: [number, number, number, number]; s: number };
export type Stage = { places: Place[]; fx: FxPlace[]; held: Held[] };
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; roll?: number; yaw?: number;
  /** head tilt (rad), time of the last expression swap (s) for the squash + blink, crying */
  tilt?: number; swap?: number; cry?: boolean };
const W = (i: number, rig: Look, okey: string): Who => ({ i, o: MATH, okey, rig });
const HERO = W(1, HERO_LOOK, "hero"), KIN = W(2, NIC_LOOK, "nic"), KIN2 = W(9, NIC_LOOK, "nic2"), SAILOR = W(3, SAILOR_LOOK, "sailor"), MATE = W(4, MATE_LOOK, "mate"),
  NID = W(5, NIDEVER_LOOK, "nidever"), DITT = W(6, DITTMAN_LOOK, "dittman"), PADRE = W(7, PADRE_LOOK, "padre"), TOWN = W(8, TOWNS_LOOK, "towns");
/** an expression with the time it started (word time - lead), a head tilt */
type Face = { expr: Expr; tilt: number; swap?: number };
/** face(t, first, tilt, [word time, expr, tilt]...): changes land 2 f before the word */
const face = (t: number, first: Expr, tilt: number, ...ch: [number, Expr, number][]): Face => {
  let f: Face = { expr: first, tilt };
  for (const [w, e, r] of ch) if (t >= w - LEAD) f = { expr: e, tilt: r, swap: w - LEAD };
  return f;
};
/** 6-frame squash-stretch after a swap (+ tall, - squat) */
const SQUASH = [0.16, -0.12, 0.08, -0.05, 0.03, -0.01];
/** world right axis of a yaw billboard at p (the card faces the camera position) */
const cardRight = (cam: CamInfo, p: V3): V3 => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], l = Math.hypot(dx, dz) || 1; return [dz / l, 0, -dx / l]; };
/** card design offset [right, up] (design units) of a card at p -> world point */
const cardPt = (cam: CamInfo, p: V3, d: [number, number], sc = 1, mirror = false): V3 => {
  const r = cardRight(cam, p), k = SU * sc * (mirror ? -1 : 1);
  return [p[0] + r[0] * d[0] * k, p[1] + d[1] * SU * sc, p[2] + r[2] * d[0] * k];
};
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = lidAt(t, r.who.i, r.swap !== undefined ? [r.swap + LEAD] : []);
  const n = r.swap === undefined ? 99 : Math.round((t - r.swap) * FPS), squash = n >= 0 && n < 6 ? SQUASH[n] : 0;
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "joy" ? 0 : blink, facing: r.facing ?? 0,
    roll: r.tilt ?? 0, squash, tear: r.cry || r.expr === "teary" ? t : undefined };
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
  if (r.mirror) pl.mirror = true;
  if (r.roll) pl.roll = r.roll;
  if (r.yaw !== undefined) pl.yaw = r.yaw;
  out.places.push(pl);
  if (!r.noBlob) blob(out, x, y, z, r.scale ?? 1);
};

// ---------------- effects (all anchored to their source) ----------------
const KK = "#241726";
const h3 = (i: number, s: number) => hh(i, s);
/** soft smoke puffs rising from src (camp fire) */
const smoke = (out: Stage, t: number, src: V3, n: number, size: number, rate = 1.6) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * rate / n + i / n + hh(i, 51) * 0.1) % 1, al = q(Math.min(1, ph * 6) * (1 - ph), 10);
    if (al <= 0) continue;
    const s = size * (0.35 + 1.4 * ph);
    out.fx.push({ key: `smoke|${al}`, cw: 128, ch: 128, soft: true, draw: (p) => { const g = p.g, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, `rgba(206,200,212,${0.8 * al})`); gr.addColorStop(0.6, `rgba(180,172,190,${0.45 * al})`); gr.addColorStop(1, "rgba(180,172,190,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
      x: src[0] + Math.sin(t * 1.3 + i * 2.1) * 0.12 * ph + 0.6 * ph * size, y: src[1] + ph * size * 6, z: src[2], w: s, h: s });
  }
};
/** foam puff (soft, cream), alpha al */
const puff = (out: Stage, p: V3, s: number, al: number, warm = false) => {
  const a = q(al, 8); if (a <= 0) return;
  out.fx.push({ key: `puff|${a}|${warm}`, cw: 128, ch: 128, soft: true, draw: (pp) => { const g = pp.g; for (const [dx, dy, r] of [[-22, 8, 34], [0, -6, 44], [24, 6, 32]]) { const gr = g.createRadialGradient(64 + dx, 64 + dy, 2, 64 + dx, 64 + dy, r); gr.addColorStop(0, warm ? `rgba(236,214,170,${a})` : `rgba(255,250,236,${a})`); gr.addColorStop(0.6, warm ? `rgba(220,196,150,${a * 0.6})` : `rgba(248,240,220,${a * 0.6})`); gr.addColorStop(1, "rgba(248,240,220,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } },
    x: p[0], y: p[1], z: p[2], w: s, h: s });
};
/** a sweat drop sliding off a brow (anchored to the forehead point, falling with gravity), 1.1 s loop */
const sweat = (out: Stage, t: number, brow: V3, seed: number) => {
  const ph = (t / 1.1 + hh(seed, 61)) % 1; if (ph > 0.75) return;
  const y = ph < 0.25 ? 0 : -0.5 * 9.8 * ((ph - 0.25) * 1.1) ** 2 * 0.25;
  out.fx.push({ key: "sweat", cw: 64, ch: 96, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(44, 36, 56, 52, 56, 66); g.bezierCurveTo(56, 86, 8, 86, 8, 66); g.bezierCurveTo(8, 52, 20, 36, 32, 6); g.closePath(); g.fillStyle = "#9edcff"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(24, 60, 6, 9, 0, 0, 7); g.fill(); },
    x: brow[0] + 0.02 * ph, y: brow[1] + y - 0.02, z: brow[2], w: 0.05 * Math.min(1, 0.5 + ph * 2), h: 0.075 * Math.min(1, 0.5 + ph * 2) });
};
/** a four-point twinkle */
const sparkle = (out: Stage, t: number, p: V3, seed: number, size = 0.07, period = 0.9) => {
  const ph = (t / period + hh(seed, 71)) % 1; if (ph > 0.6) return; const v = Math.sin((ph / 0.6) * Math.PI), q8 = q(v, 6); if (q8 <= 0) return;
  out.fx.push({ key: `spark|${q8}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(36, 28, 62, 32); g.quadraticCurveTo(36, 36, 32, 62); g.quadraticCurveTo(28, 36, 2, 32); g.quadraticCurveTo(28, 28, 32, 2); g.fillStyle = "#fffbe0"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#e8b23a"; g.stroke(); },
    x: p[0], y: p[1], z: p[2], w: size * q8, h: size * q8, rot: t * 2 + seed });
};
/** spray drops thrown up where falling water lands (pump outlets, the torrent) */
const spray = (out: Stage, t: number, src: V3, n: number, size: number, rate = 2.2) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * rate + i / n) % 1, vx = (hh(i, 51) - 0.5) * 2.2, vy = 1.0 + hh(i, 52) * 1.6, vz = (hh(i, 53) - 0.5) * 2.2, a = ph * 0.5;
    const y = src[1] + vy * a - 4.9 * a * a; if (y < src[1] - 0.05) continue;
    out.fx.push({ key: "spray", cw: 32, ch: 32, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(16, 16, 11, 13, 0, 0, 7); g.fillStyle = "#e8f6f6"; g.fill(); g.lineWidth = 4; g.strokeStyle = KK; g.stroke(); },
      x: src[0] + vx * a * size, y, z: src[2] + vz * a * size, w: 0.06 * size, h: 0.07 * size });
  }
  puff(out, [src[0], src[1] + 0.12 * size, src[2]], 0.7 * size, 0.55 + 0.15 * Math.sin(t * 9));
};
/** "?" bobbing over a puzzled head */
const qmarkAt = (out: Stage, t: number, p: V3, seed: number, size = 0.24) => out.fx.push({ key: "qmark", cw: 128, ch: 160, draw: (pp) => { const g = pp.g; g.font = "900 140px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.strokeStyle = KK; g.lineJoin = "round"; g.strokeText("?", 64, 84); g.fillStyle = "#f6d060"; g.fillText("?", 64, 84); },
  x: p[0], y: p[1] + 0.04 * Math.sin(t * 5 + seed), z: p[2], w: size, h: size * 1.25, rot: 0.15 * Math.sin(t * 3 + seed) });
// ---------------- story effects ----------------
const card = (out: Stage, key: string, p: V3, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, o: Partial<FxPlace> = {}, cw = 128, ch = 128) =>
  out.fx.push({ key, cw, ch, draw: (pp) => draw(pp.g), x: p[0], y: p[1], z: p[2], w, h, ...o });
/** slanting rain in a box in front of the lens (pure function of t) */
const rain = (out: Stage, t: number, cam: CamInfo, n: number) => {
  const f: V3 = [cam.right.z, 0, -cam.right.x], R = cam.right;
  for (let i = 0; i < n; i++) {
    const d = 3.6 + 10 * hh(i, 1), s = (hh(i, 2) - 0.5) * d * 0.9, ph = (t * (1.4 + hh(i, 3)) + hh(i, 4)) % 1;
    card(out, "rain", [cam.pos.x + f[0] * d + R.x * s, cam.pos.y + 3.2 - 6 * ph, cam.pos.z + f[2] * d + R.z * s], 0.05, 0.55,
      (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(220,232,250,0)"); gr.addColorStop(1, "rgba(220,232,250,.75)"); g.fillStyle = gr; g.fillRect(4, 0, 8, 128); }, { soft: true, rot: -0.28 }, 16, 128);
  }
};
const gull = (out: Stage, t: number, p: V3, seed: number, size: number) => {
  const up = Math.sin(t * 7 + seed * 2) > 0 ? 1 : 0;
  card(out, `gull${up}`, [p[0] + 1.6 * t * (seed % 2 ? 1 : -0.6), p[1] + 0.25 * Math.sin(t * 2 + seed), p[2]], size, size * 0.5, (g) => { const y = up ? 8 : 56; g.lineCap = g.lineJoin = "round";
    for (const [w, c] of [[18, KK], [9, "#f4f2ea"]] as [number, string][]) { g.beginPath(); g.moveTo(10, y); g.quadraticCurveTo(40, 12, 64, 40); g.quadraticCurveTo(88, 12, 118, y); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }, {}, 128, 64);
};
const flame = (out: Stage, t: number, p: V3, size: number, seed = 0) => {
  const k = Math.floor(t * 12 + seed) % 4;
  card(out, `glow`, [p[0], p[1] + size * 0.45, p[2] - 0.01], size * 3.4, size * 3.4, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,190,90,.55)"); gr.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { soft: true });
  card(out, `flame${k}`, [p[0], p[1] + size * 0.5, p[2]], size * 0.7, size, (g) => { const lean = [-8, 3, 9, -2][k];
    for (const [s, c] of [[1, "#ff8a24"], [0.62, "#ffc83a"], [0.34, "#fff2b0"]] as [number, string][]) { g.beginPath(); g.moveTo(64 + lean * s, 124 - 118 * s); g.bezierCurveTo(64 + 58 * s, 124 - 46 * s, 64 + 44 * s, 124, 64, 124); g.bezierCurveTo(64 - 44 * s, 124, 64 - 58 * s, 124 - 46 * s, 64 + lean * s, 124 - 118 * s); g.fillStyle = c; g.fill(); if (s === 1) { g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); } } });
};
const feather = (out: Stage, t: number, src: V3, i: number) => {
  const ph = (t * 0.45 + i / 6) % 1;
  card(out, "feather", [src[0] + (hh(i, 7) - 0.5) * 0.9 + 0.12 * Math.sin(t * 3 + i), src[1] + 0.45 - 1.0 * ph, src[2] + 0.1], 0.07, 0.14, (g) => { g.beginPath(); g.ellipse(64, 64, 28, 60, 0, 0, 7); g.fillStyle = "#35a878"; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke(); g.beginPath(); g.moveTo(64, 12); g.lineTo(64, 124); g.lineWidth = 5; g.strokeStyle = "#c8ffe4"; g.stroke(); }, { rot: Math.sin(t * 2.5 + i) * 1.1 });
};
/** bare human footprints pressed in the sand */
const prints = (out: Stage) => PRINTS.forEach((p, i) => card(out, `print${i % 2}`, on("beach", p[0], p[2], 0.04), 0.5, 0.72, (g) => { const m = i % 2 ? 1 : -1; g.translate(64, 64); g.scale(m, 1); g.fillStyle = "rgba(92,62,32,.92)"; g.strokeStyle = "rgba(255,240,205,.8)"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(-6, 48); g.bezierCurveTo(-24, 46, -20, 22, -14, 10); g.bezierCurveTo(-8, -4, -30, -12, -24, -26); g.bezierCurveTo(-18, -40, 22, -40, 24, -20); g.bezierCurveTo(26, -2, 10, 10, 12, 26); g.bezierCurveTo(14, 44, 8, 50, -6, 48); g.closePath(); g.fill(); g.stroke();
    for (let j = 0; j < 5; j++) { const r = [9, 7, 6.5, 6, 5.5][j]; g.beginPath(); g.ellipse(-20 + j * 10.5, -46 + Math.abs(j - 0.6) * 3.2, r, r * 1.2, 0, 0, 7); g.fill(); g.stroke(); } }, { flat: true, rot: -1.95 }));

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1, breathe = (i: number) => 0.035 * Math.sin(t * 2.3 + i);
  const p = (r: Role) => put(cam, t, out, r);
  const hero = (at: V3, f: Face, o: Partial<Role> = {}) => p({ who: HERO, at, k: wig(0.8), ...o, ...f, tilt: f.tilt + breathe(1) });
  const R = cam.right.toArray() as V3;
  if (stormOf(id) > 0.5) rain(out, t, cam, 46);
  /** foam bursting on the rocks */
  const surf = (c: V3, n: number, size: number) => { for (let i = 0; i < n; i++) { const ph = (t * 0.9 + hh(i, 31)) % 1; puff(out, [c[0] + (hh(i, 32) - 0.5) * 4, c[1] + 0.7 * Math.sin(ph * Math.PI), c[2] + (hh(i, 33) - 0.5) * 2], size * (0.5 + ph), 0.8 * Math.sin(ph * Math.PI)); } };
  /** a card standing on the schooner's deck: x along the hull, z to port */
  const onShip = (x: number, z: number): V3 => { const sp = shipAt(id, t)!; const v = new THREE.Vector3(x, 0.15, z).applyEuler(new THREE.Euler(sp.roll, sp.yaw, sp.pitch, "YXZ")); return [sp.pos[0] + v.x, sp.pos[1] + v.y, sp.pos[2] + v.z]; };
  /** a card riding in the rowboat: x along the hull */
  const inBoat = (x: number, dy: number): V3 /* sunk so the hull hides the legs */ => { const b = boatAt(id, t)!; return [b.pos[0] + Math.cos(b.yaw) * x, b.pos[1] + dy, b.pos[2] - Math.sin(b.yaw) * x]; };
  const hr = P.heroRock;
  // faces per shot, start > end. No face that ends a shot may start the next one (4, 15, 19 have no faces).
  //   1 scared>shock | 2 teary | 3 shout | 5 suspicious>scared (kin teary, scared) | 6 shout,anger > scared,determined
  //   7 shout | 8 suspicious>shock>teary | 9 determined>joy | 10 determined | 11 suspicious>joy>determined | 12 teary>determined
  //   13 suspicious,joy > shock,suspicious | 14 determined>shock | 16 scared,shock,suspicious > teary,joy,shock
  //   17 shout,suspicious,determined > teary,shock,suspicious | 18 determined,joy > determined | 20 determined
  switch (id) {
    case 1: // hook: on the rock in the storm, reaching after the ship
      hero(hr, face(t, "scared", -0.06, [T_WITHOUT, "shock", 0.09]), { pose: "reach", look: 0.9 });
      surf([hr[0] + 1, 0.4, hr[2] - 3.5], 7, 1.2);
      break;
    case 2: // close on her face
      hero(hr, face(t, "teary", -0.09), { pose: "plead", look: 0.45 });
      surf([hr[0], 0.3, hr[2] - 5], 5, 1.4);
      break;
    case 3: // lightning: she shouts after the ship
      hero(hr, face(t, "shout", 0.1), { pose: "cheer", look: -0.7, k: wig(1.6) });
      surf([hr[0], 0.4, hr[2] - 4], 7, 1.4);
      break;
    case 4: // San Nicolas Island from the sea
      for (let i = 0; i < 7; i++) gull(out, t - s.a / FPS, Sh(-9 + i * 3.6, 7 + (i % 3) * 2.2, -6 - (i % 2) * 5), i, 1.3);
      surf(Sh(2, 0.3, -8), 8, 1.8);
      break;
    case 5: { // the ship's boat takes her people away
      const h = P.heroBeach5;
      hero(h, face(t, "suspicious", -0.07, [T_PEOPLE, "scared", 0.08]), { pose: "plead", look: 0.8 });
      p({ who: KIN, at: inBoat(-0.8, -0.45), expr: "teary", look: -0.5, noBlob: true, tilt: -0.08 });
      p({ who: KIN2, at: inBoat(0.9, -0.45), expr: "scared", look: -0.7, noBlob: true, tilt: 0.06 });
      for (let i = 0; i < 3; i++) gull(out, t - s.a / FPS, Be(-9 + i * 4, 6 + i, -20), i, 1.2);
      void T_SCHOONER;
      break;
    }
    case 6: { // panic on deck
      p({ who: SAILOR, at: onShip(0.5, 2.2), ...face(t, "shout", 0.12, [T_PANICKED, "shock", -0.14], [T_MAINLAND2, "scared", 0.1]), pose: "cheer", k: wig(2.2), noBlob: true, scale: 1.2 });
      p({ who: MATE, at: onShip(-0.5, 2.2), ...face(t, "anger", -0.1, [T_PANICKED, "shout", 0.08], [T_MAINLAND2, "determined", -0.1]), pose: "point", k: wig(1.4), noBlob: true, scale: 1.2 });
      for (let i = 0; i < 6; i++) { const c = onShip(-9 + i * 3.6, 3.4), ph = (t * 1.1 + i * 0.37) % 1; puff(out, [c[0], c[1] - 0.4 + 1.6 * Math.sin(ph * Math.PI), c[2]], 2.0 + ph, 0.75 * Math.sin(ph * Math.PI)); }
      break;
    }
    case 7: // left behind: high and wide
      hero(hr, face(t, "shout", -0.1), { pose: "cheer", look: 0.6, k: wig(1.5) });
      surf([hr[0], 0.3, hr[2] - 3], 9, 1.6);
      break;
    case 8: // "Wait... they forgot me?"
      hero(hr, face(t, "suspicious", 0.11, [T_FORGOT, "shock", -0.08], [T_ME, "teary", 0.12]), { pose: "plead", look: 0.15 });
      surf([hr[0], 0.3, hr[2] + 3], 4, 1.0);
      break;
    case 9: // shellfish and seal fat
      hero(P.heroPool, face(t, "determined", -0.08, [T_SEAL, "joy", 0.12]), { pose: "shell", look: 0.35 });
      surf(Be(9, 0.2, -5), 6, 1.2);
      for (let i = 0; i < 3; i++) gull(out, t - s.a / FPS, Be(4 + i * 3, 4.6 + i * 0.6, -9), i + 3, 1.0);
      break;
    case 10: // the whale-bone hut
      hero(on("hut", 2.3, 2.6), face(t, "determined", 0.06), { pose: "hips", look: -0.5 });
      smoke(out, t, Hu(FIRE[0], groundH("hut", FIRE[0], FIRE[2]) + 0.4, FIRE[2]), 7, 0.55, 1.1);
      flame(out, t, Hu(FIRE[0], groundH("hut", FIRE[0], FIRE[2]) + 0.05, FIRE[2]), 0.6);
      break;
    case 11: { // sewing the feather dress by the fire
      const h = P.heroSew;
      hero(h, face(t, "suspicious", -0.1, [T_GREEN, "joy", 0.11], [T_FEATHERS, "determined", -0.05]), { pose: "sew", look: 0.1 });
      for (let i = 0; i < 6; i++) feather(out, t, [h[0], h[1] + 0.55, h[2] + 0.2], i);
      flame(out, t, [h[0] + 0.95, h[1] + 0.05, h[2] - 0.4], 0.5);
      break;
    }
    case 12: { // the years go by beside the tally bone
      const h = on("hut", -2.45, 1.0);
      hero(h, face(t, "teary", -0.11, [T_THREE - 0.5, "determined", 0.05]), { pose: "hips", look: -0.55 });
      smoke(out, t, Hu(FIRE[0], groundH("hut", FIRE[0], FIRE[2]) + 0.4, FIRE[2]), 6, 0.5);
      break;
    }
    case 13: { // 1853: the hunters row in
      p({ who: NID, at: inBoat(-0.75, -0.72), ...face(t, "suspicious", 0.08, [T_SPOTS, "shock", -0.1]), pose: "point", look: -0.5, noBlob: true });
      p({ who: DITT, at: inBoat(0.75, -0.72), ...face(t, "joy", -0.06, [T_SPOTS, "suspicious", 0.12]), pose: "oar", k: wig(1.2), look: -0.3, noBlob: true });
      surf([boatAt(id, t)!.pos[0], 0.1, boatAt(id, t)!.pos[2]], 5, 0.7);
      break;
    }
    case 14: { // human footprints
      prints(out);
      p({ who: DITT, at: on("beach", 0.5, -1.5, -0.35), ...face(t, "determined", -0.12, [T_FOOT, "shock", 0.12]), pose: "point", mirror: true, look: 0.4 });
      for (let i = 0; i < 3; i++) gull(out, t - s.a / FPS, Be(-2 + i * 4, 3 + i * 0.5, -12), i, 0.9);
      break;
    }
    case 15: prints(out); break; // the message in the sand
    case 16: // they find her
      hero(on("hut", 0.3, 2.0), face(t, "scared", -0.08, [T_TAKE, "teary", 0.1]), { look: -0.15 });
      p({ who: NID, at: on("hut", 1.2, 0.85), ...face(t, "shock", 0.09, [T_TAKE, "joy", -0.07]), look: -0.7 });
      p({ who: DITT, at: on("hut", -0.58, 0.85), ...face(t, "suspicious", -0.08, [T_TAKE, "shock", 0.1]), look: 0.7 });
      smoke(out, t, Hu(FIRE[0], groundH("hut", FIRE[0], FIRE[2]) + 0.4, FIRE[2]), 5, 0.45);
      break;
    case 17: { // the mission: nobody understands her
      const h = on("mission", -0.2, -0.2), pr = on("mission", 0.6, -1.5), tw = on("mission", -1.1, -1.9);
      hero(h, face(t, "shout", -0.07, [T_UNDERSTANDS, "teary", 0.1]), { pose: "speak", look: 0.5, k: wig(1.3) });
      p({ who: PADRE, at: pr, ...face(t, "suspicious", 0.12, [T_UNDERSTANDS, "shock", -0.08]), pose: "chin", look: -0.6 });
      p({ who: TOWN, at: tw, ...face(t, "determined", -0.1, [T_UNDERSTANDS, "suspicious", 0.1]), pose: "shrug", look: 0.6 });
      qmarkAt(out, t, [pr[0] + 0.25, pr[1] + 2.05, pr[2]], 3); qmarkAt(out, t, [tw[0] - 0.2, tw[1] + 2.05, tw[2]], 7);
      for (let i = 0; i < 3; i++) gull(out, t - s.a / FPS, Mi(-6 + i * 3, 7 + i, -9), i, 0.9);
      break;
    }
    case 18: { // baptized Juana Maria (quiet, dignified)
      const h = on("mission", 1.5, 14.6), pr = on("mission", 2.5, 14.4);
      hero(h, face(t, "determined", 0.05, [T_JUANA, "determined", -0.08]), { pose: "plead", look: 0.4 });
      p({ who: PADRE, at: pr, ...face(t, "joy", -0.08, [T_JUANA, "determined", 0.05]), pose: "bless", look: -0.6, k: wig(0.5) });
      for (let i = 0; i < 4; i++) sparkle(out, t + i * 0.25, [h[0] - 0.2 + i * 0.13, h[1] + 2.0 + 0.08 * (i % 2), h[2] + 0.1], 60 + i, 0.12);
      break;
    }
    case 19: { // the candle at sunset: it gutters and goes out after "later"
      const top = Mi(LEDGE[0], groundH("mission", LEDGE[0], LEDGE[2]) + LEDGE[1] + 0.37, LEDGE[2]);
      const k = 1 - 0.45 * clamp01((t - T_DIES) / 1.4);
      flame(out, t * 0.8, top, 0.17 * k);
      if (t > T_DIES) smoke(out, t, [top[0], top[1] + 0.15, top[2]], 4, 0.06, 0.7);
      // the mourners stand quietly behind the wall, heads bowed
      p({ who: PADRE, at: on("mission", LEDGE[0] - 0.9, LEDGE[2] - 1.3), expr: "teary", look: 0.3, tilt: -0.1 });
      p({ who: TOWN, at: on("mission", LEDGE[0] + 0.9, LEDGE[2] - 1.5), expr: "teary", look: -0.3, tilt: 0.08 });
      for (let i = 0; i < 3; i++) gull(out, t - s.a / FPS, Mi(-7 + i * 3, 6 + i * 0.6, -12), i, 1.0);
      break;
    }
    case 20: // the question, back on her rock (loops to the hook)
      hero(hr, face(t, "determined", -0.05, [T_ALONE10, "determined", 0.09]), { pose: "hips", look: 0.5 });
      surf([hr[0] + 1, 0.3, hr[2] - 4], 6, 1.1);
      for (let i = 0; i < 4; i++) gull(out, t - s.a / FPS, Sh(-4 + i * 3, 4 + i * 0.7, -18), i, 1.0);
      break;
  }
  void R; void TALLY; void spray;
  return out;
};
export { FPS };
