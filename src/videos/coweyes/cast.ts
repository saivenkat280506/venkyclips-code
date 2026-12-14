// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer (rain, gulls, smoke, fire, feathers, footprints, candle).
// Faces change on key words (face()), with a head tilt and a 6-frame squash-stretch; never the same face two shots running.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, toonHeight, HERO_LOOK, F1_LOOK, F2_LOOK, F3_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, clamp01, P, HOOK_COW, TRAILS, GAPS, T_EYES0, T_WRONG, T_END, T_NEVER, T_BACK, T_NIGHT, T_ALONE, T_WHAT, T_CAN, T_GRABS, T_TWO, T_BOTTOM,
  T_EYESQ, T_BREAKFAST, T_FLIES, T_NO8, T_OWNS, T_ALSO, T_FAIR, T_EYES10, T_CROSS10, T_NOTHING10, T_YEARS, T_HOLD0, T_HOLD1, T_DISAPPEAR, T_FIFTEEN, T_FOUR, T_DIE, T_NOT, T_WOULD, T_FIRST, T_THATS, T_LAUGH2 } from "./story";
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
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.22, 0.36], night: [0.16, 0.18, 0.32], lamp: [0.22, 0.16, 0.24], storm: [0.2, 0.22, 0.34], dawn: [0.22, 0.2, 0.36] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME !== "golden" && LNAME !== "dawn") {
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
const HERO = W(1, HERO_LOOK, "hero"), F1 = W(2, F1_LOOK, "f1"), F2 = W(3, F2_LOOK, "f2"), F3 = W(4, F3_LOOK, "f3");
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
  const [x, y, z] = r.at, breath = 0.012 * (r.scale ?? 1) * Math.sin(t * 2.2 + r.who.i * 1.7), blink = lidAt(t, r.who.i, r.swap !== undefined ? [r.swap + LEAD] : []);
  const n = r.swap === undefined ? 99 : Math.round((t - r.swap) * FPS), squash = n >= 0 && n < 6 ? SQUASH[n] : 0;
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "joy" ? 0 : blink, facing: r.facing ?? 0,
    roll: r.tilt ?? 0, squash, tear: r.cry || r.expr === "teary" ? t : undefined };
  const pl = person(cam, r.who, x, y + breath, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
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
/** a bird in the sky (two-frame flap), drifting */
const bird = (out: Stage, t: number, p: V3, seed: number, size: number) => {
  const up = Math.sin(t * 7 + seed * 2) > 0 ? 1 : 0;
  card(out, `bird${up}`, [p[0] + 1.4 * t * (seed % 2 ? 1 : -0.6), p[1] + 0.25 * Math.sin(t * 2 + seed), p[2]], size, size * 0.5, (g) => { const y = up ? 10 : 54; g.lineCap = g.lineJoin = "round";
    g.beginPath(); g.moveTo(10, y); g.quadraticCurveTo(40, 14, 64, 40); g.quadraticCurveTo(88, 14, 118, y); g.lineWidth = 12; g.strokeStyle = "#3a2a3e"; g.stroke(); }, {}, 128, 64);
};
const flame = (out: Stage, t: number, p: V3, size: number, seed = 0) => {
  const k = Math.floor(t * 12 + seed) % 4;
  card(out, `glow`, [p[0], p[1] + size * 0.45, p[2] - 0.01], size * 3.4, size * 3.4, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,190,90,.55)"); gr.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }, { soft: true });
  card(out, `flame${k}`, [p[0], p[1] + size * 0.5, p[2]], size * 0.7, size, (g) => { const lean = [-8, 3, 9, -2][k];
    for (const [s, c] of [[1, "#ff8a24"], [0.62, "#ffc83a"], [0.34, "#fff2b0"]] as [number, string][]) { g.beginPath(); g.moveTo(64 + lean * s, 124 - 118 * s); g.bezierCurveTo(64 + 58 * s, 124 - 46 * s, 64 + 44 * s, 124, 64, 124); g.bezierCurveTo(64 - 44 * s, 124, 64 - 58 * s, 124 - 46 * s, 64 + lean * s, 124 - 118 * s); g.fillStyle = c; g.fill(); if (s === 1) { g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); } } });
};
/** clay oil lamps (diyas): cup + flame */
const diya = (out: Stage, t: number, p: V3, seed: number) => {
  card(out, "diya", [p[0], p[1] + 0.04, p[2]], 0.18, 0.09, (g) => { g.beginPath(); g.moveTo(8, 20); g.quadraticCurveTo(64, 70, 120, 20); g.lineTo(8, 20); g.fillStyle = "#a8582e"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); }, {}, 128, 64);
  flame(out, t, [p[0], p[1] + 0.07, p[2]], 0.09, seed);
};
/** floating light motes (warm, soft) drifting round a point */
const motes = (out: Stage, t: number, c: V3, n: number, r: number, seed = 0) => {
  for (let i = 0; i < n; i++) {
    const a = hh(i, 81 + seed) * 6.28 + t * 0.15 * (hh(i, 82) - 0.5), rr = r * Math.sqrt(hh(i, 83)), ph = (t * 0.12 + hh(i, 84)) % 1;
    const s = 0.03 + 0.05 * hh(i, 85), al = q(Math.sin(ph * Math.PI) * 0.9, 6); if (al <= 0) continue;
    out.fx.push({ key: `mote|${al}`, cw: 32, ch: 32, soft: true, draw: (pp) => { const g = pp.g, gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, `rgba(255,248,214,${al})`); gr.addColorStop(0.4, `rgba(255,226,160,${al * 0.6})`); gr.addColorStop(1, "rgba(255,210,140,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); },
      x: c[0] + Math.cos(a) * rr, y: c[1] + (ph - 0.5) * r * 0.9, z: c[2] + Math.sin(a) * rr, w: s, h: s });
  }
};
/** a pair of cloven hoofprints, flat on the ground */
const hoof = (out: Stage, p: V3, yaw: number) => out.fx.push({ key: "hoof", cw: 128, ch: 128, flat: true, rot: yaw, x: p[0], y: p[1] + 0.02, z: p[2], w: 0.42, h: 0.42,
  draw: (pp) => { const g = pp.g; g.fillStyle = "rgba(52,32,18,.95)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 18, 64, 15, 34, s * 0.15, 0, 7); g.fill(); } } });
/** an empty flattened spot where a cow stood */
const gap = (out: Stage, p: V3) => out.fx.push({ key: "gap", cw: 256, ch: 256, flat: true, soft: true, x: p[0], y: p[1] + 0.015, z: p[2], w: 2.2, h: 1.4,
  draw: (pp) => { const g = pp.g, gr = g.createRadialGradient(128, 128, 10, 128, 128, 124); gr.addColorStop(0, "rgba(128,92,52,.95)"); gr.addColorStop(0.7, "rgba(140,104,62,.75)"); gr.addColorStop(1, "rgba(160,126,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); } });
/** a buzzing fly */
const fly = (out: Stage, t: number, c: V3, i: number) => {
  const a = t * (5 + i) + i * 2, r = 0.18 + 0.08 * Math.sin(t * 3 + i);
  out.fx.push({ key: `fly${Math.floor(t * 30 + i) % 2}`, cw: 64, ch: 64, x: c[0] + Math.cos(a) * r, y: c[1] + 0.12 * Math.sin(a * 1.7), z: c[2] + Math.sin(a) * r * 0.6, w: 0.07, h: 0.07,
    draw: (pp) => { const g = pp.g, up = (Math.floor(t * 30 + i) % 2) === 0; g.fillStyle = "rgba(220,235,255,.85)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 14, up ? 20 : 30, 13, 8, s * 0.5, 0, 7); g.fill(); } g.fillStyle = "#151015"; g.beginPath(); g.ellipse(32, 36, 10, 12, 0, 0, 7); g.fill(); } });
};
/** a yellow ear tag */
const tag = (out: Stage, p: V3) => out.fx.push({ key: "tag", cw: 64, ch: 96, x: p[0], y: p[1], z: p[2], w: 0.1, h: 0.15,
  draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(20, 6); g.lineTo(44, 6); g.lineTo(56, 86); g.lineTo(8, 86); g.closePath(); g.fillStyle = "#f4cc20"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); g.fillStyle = KK; g.font = "900 26px Arial"; g.textAlign = "center"; g.fillText("27", 32, 62); } });
/** a red cross over a wrong guess */
const nope = (out: Stage, t: number, t0: number, p: V3, size: number) => { if (t < t0 - 0.05) return; const u = clamp01((t - t0 + 0.05) / 0.12), sc = size * (1.3 - 0.3 * u);
  out.fx.push({ key: "nope", cw: 256, ch: 256, x: p[0], y: p[1], z: p[2], w: sc, h: sc, draw: (pp) => { const g = pp.g; g.lineCap = "round"; for (const [w, c] of [[60, KK], [36, "#e8342a"]] as [number, string][]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 216); g.moveTo(216, 40); g.lineTo(40, 216); g.stroke(); } } }); };
/** dust puff where a cow vanishes */
const dust = (out: Stage, t: number, t0: number, p: V3) => { const u = (t - t0) / 0.6; if (u < 0 || u > 1) return; puff(out, [p[0], p[1] + 0.8 + 0.4 * u, p[2]], 1.6 + 1.2 * u, 0.8 * (1 - u), true); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1, breathe = (i: number) => 0.035 * Math.sin(t * 2.3 + i);
  const p = (r: Role) => put(cam, t, out, r);
  const hero = (at: V3, f: Face, o: Partial<Role> = {}) => p({ who: HERO, at, k: wig(0.8), ...o, ...f, tilt: f.tilt + breathe(1) });
  const T0 = s.a / FPS, tt = t - T0;
  const up = (q: V3, dy: number): V3 => [q[0], q[1] + dy, q[2]];
  const trails = () => { for (const [a, b] of TRAILS[id] ?? []) { const n = Math.floor(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.55), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
    for (let i = 1; i <= n; i++) { const u = i / n, sd = (i % 2 ? 0.14 : -0.14); hoof(out, [a[0] + (b[0] - a[0]) * u + Math.cos(yaw) * sd, 0, a[2] + (b[2] - a[2]) * u - Math.sin(yaw) * sd], -yaw); } }
    for (const g of GAPS[id] ?? []) gap(out, g); };
  // faces per shot, never the same face ending one shot and starting the next:
  //  1 hero determined, F1 shock | 2 hero smile_closed | 3 F1 laugh, F2 giggle, hero nervous>stern | 4 F3 determined | 5 F3 scared | 7 F2 calm
  //  9 hero suspicious>determined | 10 hero determined>joy | 11 F2 suspicious>laugh, hero stern | 12 hero nervous>stern | 13 F1 smile>shock, hero shrug
  //  14 hero determined>joy, F3 suspicious | 16 hero determined | 17 hero joy>shock | 19 hero teary, F2 scared | 20 hero shock>joy, F2 shock>joy
  //  24 hero smile_closed, F1 suspicious | 25 as 1
  switch (id) {
    case 1: case 2: case 25: {
      hero(P.heroHook, face(t, "determined", 0.05, ...(id === 1 ? [[T_EYES0, "smile_closed", -0.04]] as [number, Expr, number][] : [])), { pose: "paint", mirror: true, look: -0.8, k: wig(0.9) });
      if (!(id === 2 && t > 1.88)) p({ who: F1, at: P.f1Hook, ...face(t, id === 25 ? "suspicious" : "shock", -0.08, ...(id === 25 ? [[T_THATS + 0.3, "shock", 0.06]] as [number, Expr, number][] : [])), pose: "cheeks", look: 0.6, k: wig(1.2) });
      break;
    }
    case 3:
      p({ who: F1, at: P.f1Laugh, ...face(t, "grin", 0.05, [T_WRONG, "laugh", -0.08]), pose: "point", look: 0.5, k: wig(2) });
      p({ who: F2, at: P.f2Laugh, ...face(t, "smile", -0.05, [T_END, "laugh", 0.08]), pose: "belly", look: 0.3, k: wig(2.2) });
      hero(P.heroLaugh, face(t, "nervous", -0.06, [T_END, "stern", 0.04]), { pose: "paint", mirror: true, look: -0.6 });
      break;
    case 4:
      p({ who: F3, at: [P.f3Walk[0] + 1.1 * tt, 0, P.f3Walk[2]], ...face(t, "joy", 0.04, [T_LAUGH2, "determined", -0.05]), pose: "rod", look: 0.6, roll: 0.03 * Math.sin(tt * 7) });
      p({ who: F1, at: [P.f1Walk[0] + 1.1 * tt, 0, P.f1Walk[2]], ...face(t, "smile", -0.04, [T_LAUGH2 + 0.2, "determined", 0.05]), pose: "rod", look: 0.6, roll: 0.03 * Math.sin(tt * 7 + 1) });
      break;
    case 5: trails(); p({ who: F3, at: P.f3Gap, ...face(t, "nervous", 0.06, [T_BACK, "scared", -0.08]), pose: "cheeks", look: 0.4, k: wig(1) }); break;
    case 7: p({ who: F2, at: P.f2Night, ...face(t, "smile_closed", 0.04, [T_ALONE, "nervous", -0.05]), pose: "lantern", look: -0.5 }); flame(out, t, [P.f2Night[0] + 0.0, 0.05, P.f2Night[2] - 0.4], 0.35); void T_NIGHT; break;
    case 9: hero(P.heroFence, face(t, "suspicious", 0.06, [T_CAN, "determined", -0.06]), { pose: "chin", look: 0.5, k: wig(0.5) }); void T_WHAT; break;
    case 10: hero(P.heroPaint, face(t, "determined", -0.05, [T_BOTTOM, "joy", 0.07]), { pose: t < T_GRABS - 0.1 ? "hips" : "paint", look: 0.7, k: wig(1.4) }); void T_TWO; break;
    case 11:
      p({ who: F2, at: P.f2Joke, ...face(t, "suspicious", 0.06, [T_BREAKFAST, "laugh", -0.08]), pose: "point", look: 0.4, k: wig(2) });
      hero(P.heroJoke, face(t, "stern", -0.05, [T_BREAKFAST + 0.2, "determined", 0.05]), { pose: "paint", mirror: true, look: -0.5 });
      void T_EYESQ; break;
    case 12: {
      for (let i = 0; i < 5; i++) fly(out, t, [HOOK_COW[0] + 0.05 * (i - 2), 1.15 + 0.1 * (i % 3), HOOK_COW[2] + 1.25], i);
      hero(P.heroFlies, face(t, "nervous", 0.05, [T_NO8, "stern", -0.05]), { pose: t < T_NO8 ? "scratch" : "wag", mirror: true, look: -0.6, k: wig(1.6) });
      nope(out, t, T_NO8, [HOOK_COW[0] + 0.35, 1.75, HOOK_COW[2] + 1.0], 0.45); void T_FLIES; break; }
    case 13:
      tag(out, [HOOK_COW[0] + 0.34, 1.22, HOOK_COW[2] - 1.28]);
      p({ who: F1, at: P.f1Tag, ...face(t, "smile", 0.05, [T_ALSO, "shock", -0.06]), pose: "point", look: 0.6 });
      hero(P.heroTag, face(t, "suspicious", -0.05, [T_ALSO, "stern", 0.05]), { pose: "wag", mirror: true, look: -0.6, k: wig(1.6) });
      nope(out, t, T_ALSO, [HOOK_COW[0] + 0.2, 1.9, HOOK_COW[2] - 1.5], 0.5); void T_OWNS; break;
    case 14: break; // the side-by-side rumps alone (the cast stood hidden behind them)
    case 16: hero(P.heroCount, face(t, "determined", 0.05, [T_YEARS, "smile_closed", -0.04]), { pose: "notepad", mirror: true, look: -0.4, k: wig(0.9) }); break;
    case 17: hero(P.heroSign, face(t, "joy", 0.06, [T_HOLD1 - 0.4, "shock", -0.08]), { pose: "point", mirror: true, look: -0.7 }); void T_HOLD0; break;
    case 18: {
      trails();
      const gone = [T_DISAPPEAR - 0.6, T_DISAPPEAR - 0.1, T_DISAPPEAR + 0.35];
      for (let k = 0; k < 3; k++) dust(out, t, gone[k], (GAPS[18] ?? [])[k]);
      break; }
    case 19:
      hero(P.heroBoard, face(t, "nervous", 0.05, [T_FIFTEEN, "teary", -0.06]), { pose: "chalk", mirror: true, look: -0.6, k: wig(1) });
      p({ who: F2, at: P.f2Board, ...face(t, "stern", -0.05, [T_FOUR, "scared", 0.06]), pose: "hips", look: 0.6 });
      void T_DIE; break;
    case 20:
      hero(P.heroWow, face(t, "suspicious", 0.05, [T_NOT, "joy", -0.07]), { pose: t < T_NOT ? "chin" : "cheer", look: 0.7, k: wig(1.6) });
      p({ who: F2, at: P.f2Wow, ...face(t, "nervous", -0.05, [T_NOT + 0.15, "shock", 0.07]), pose: t < T_NOT ? "hips" : "cheeks", look: 0.5 });
      break;
    case 24:
      hero(P.heroQ, face(t, "smile_closed", 0.05, [T_FIRST, "smile", -0.05]), { pose: "paint", mirror: true, look: -0.3, k: wig(0.7) });
      p({ who: F1, at: P.f1Q, ...face(t, "suspicious", -0.06, [T_FIRST + 0.2, "grin", 0.05]), pose: "hips", look: 0.6 });
      void T_WOULD; break;
  }
  void sparkle; void qmarkAt; void spray; void smoke; void motes; void diya; void bird; void sweat; void up; void T_END; void T_NEVER; void T_CROSS10; void T_HOLD1;
  return out;
};
export { FPS };
