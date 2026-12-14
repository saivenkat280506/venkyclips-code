// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer.
// Every effect is anchored to its source: dust squeezed out where the rollers meet the timbers, grease sparks at the jack screws,
// breath steam from every mouth outdoors (October cold), sweat on the jack men, the idea bulb over the architect, the thought bubble
// over the skeptic, the snail on its chalk line, the slack cables from the pole into the building.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, rigHaul, haulPose, haulToCard, haulBrow, HaulMode, toonHeight, rigS, bodyToCard, handsOf, ARCH_LOOK, FOREMAN_LOOK, workerLook, CHAIR_LOOK, SKEPTIC_LOOK, BOARD_LOOKS, OPERATOR_LOOKS, CLERK_LOOKS, COP_LOOK, crowdLook } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, prog, P, St, Bd, Cr, In, SIT, BW, BD, FL, BAYX, BAYZ, RAIL_Z, POLE, CHALK_Z, DESK, SWB, TABLE_Y, DAYS_T, bldPt, bldDir, bldAt, frontWin, sideWin, snailX, cornerX, bubble, rollerIn, dayAt,
  T_PEOPLE, T_WALKING, T_KNOCK, T_AGAIN, T_WHY, T_MOVE3, T_MOVE4, T_GIANT, T_SKATE, T_SLIDE, T_JACKS, T_EIGHTEEN, T_WATCH, T_SNAIL, T_WIN, T_HOLD0, T_TEAR, T_CABLES, T_FIVE8, T_TELL, T_STOPS, T_SIXTY, T_PLAN, T_WOULD } from "./story";
import { LINE_T } from "./timing";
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
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.16, 0.18, 0.32], lamp: [0.22, 0.16, 0.24] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "night") {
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; roll?: number; yaw?: number };
const W = (i: number, rig: Look, okey: string): Who => ({ i, o: MATH, okey, rig });
const ARCH = W(1, ARCH_LOOK, "arch"), FORE = W(2, FOREMAN_LOOK, "foreman"), COP = W(3, COP_LOOK, "cop"), CHAIR = W(4, CHAIR_LOOK, "chair"), SKEP = W(5, SKEPTIC_LOOK, "skeptic");
const BOARD = BOARD_LOOKS.map((l, i) => W(6 + i, l, `board${i}`)), OPS = OPERATOR_LOOKS.map((l, i) => W(8 + i, l, `op${i}`)), CLERK = CLERK_LOOKS.map((l, i) => W(11 + i, l, `clerk${i}`));
const WORK = [0, 1, 2, 3, 4, 5].map((v) => W(14 + v, workerLook(v), `w${v}`)), CROWD = [0, 1, 2, 3, 4, 5].map((v) => W(20 + v, crowdLook(v), `c${v}`));
const L = LEAD;
/** reaction switch: a before the word, b after (0-3 f lead) */
const at = (t: number, w: number, a: Expr, b: Expr) => (t < w - L ? a : b);
/** world right axis of a yaw billboard at p (the card faces the camera position) */
const cardRight = (cam: CamInfo, p: V3): V3 => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], l = Math.hypot(dx, dz) || 1; return [dz / l, 0, -dx / l]; };
/** card design offset [right, up] (design units) of a card at p -> world point */
const cardPt = (cam: CamInfo, p: V3, d: [number, number], sc = 1, mirror = false): V3 => {
  const r = cardRight(cam, p), k = SU * sc * (mirror ? -1 : 1);
  return [p[0] + r[0] * d[0] * k, p[1] + d[1] * SU * sc, p[2] + r[2] * d[0] * k];
};
const sOf = (who: Who) => rigS(who.rig, toonHeight(seedOf(who.i), who.o.build === "stout", 0));
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = lidAt(t, r.who.i, []);
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" ? 0 : blink, facing: r.facing ?? 0 };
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
/** inked cartoon splash crown standing on the water at p: grows, peaks, droplets fall back; age in s, size in m */
const SPLASH_N = 10;
const drawSplash = (pp: Pen, v: number) => { // a few small inked droplets thrown up from the impact point
  const g = pp.g, u = v / SPLASH_N;
  for (let i = 0; i < 6; i++) { const a = -2.5 + i * 0.6, x = 128 + Math.cos(a) * 110 * u, y = 240 - Math.sin(-a) * 170 * u + 240 * u * u; if (y > 252) continue;
    g.beginPath(); g.ellipse(x, y, 10, 13, 0, 0, 7); g.fillStyle = "#f4ead2"; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); }
};
const splash = (out: Stage, p: V3, age: number, size: number, dur = 0.5) => {
  if (age < 0 || age > dur) return;
  const v = Math.min(SPLASH_N - 1, Math.floor((age / dur) * SPLASH_N)), sz = Math.min(1.6, size * 0.4);
  out.fx.push({ key: `splash|${v}`, cw: 256, ch: 256, draw: (pp) => drawSplash(pp, v), x: p[0], y: p[1] + sz * 0.48, z: p[2], w: sz, h: sz });
};
/** a strip between two world points (rope, pole) */
const strip = (out: Stage, a: V3, b: V3, w: number, kind: "rope" | "pole" | "trickle" | "nog" | "cable" | "cord" = "rope") => {
  out.fx.push({ key: `strip|${kind}`, cw: 256, ch: 32, draw: (pp) => { const g = pp.g;
    if (kind === "cable") { g.fillStyle = KK; g.fillRect(0, 1, 256, 30); g.fillStyle = "#2a2830"; g.fillRect(0, 6, 256, 20); g.fillStyle = "#6a6878"; g.fillRect(0, 9, 256, 4); for (let x = 0; x < 256; x += 20) { g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(x, 6, 4, 20); } return; }
    if (kind === "cord") { g.fillStyle = KK; g.fillRect(0, 4, 256, 24); g.fillStyle = "#8a4a2a"; g.fillRect(0, 10, 256, 12); return; }
    if (kind === "nog") { g.fillStyle = KK; g.fillRect(0, 3, 256, 26); g.fillStyle = "#d89a3a"; g.fillRect(0, 8, 256, 16); g.fillStyle = "#ffd890"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 10, 18, 5); return; }
    if (kind === "trickle") { g.fillStyle = "rgba(240,226,190,.95)"; g.fillRect(0, 6, 256, 20); g.fillStyle = "#c8a060"; for (let x = 0; x < 256; x += 24) g.fillRect(x, 12, 12, 6); return; }
    g.fillStyle = KK; g.fillRect(0, 2, 256, 28); g.fillStyle = kind === "rope" ? "#c4a46a" : "#a8a856"; g.fillRect(0, 8, 256, 16);
    if (kind === "rope") for (let x = -16; x < 256; x += 14) { g.strokeStyle = "rgba(90,64,30,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 12, 24); g.stroke(); }
    else for (let x = 40; x < 256; x += 70) { g.fillStyle = "#6a7030"; g.fillRect(x, 6, 5, 20); } },
    x: a[0], y: a[1], z: a[2], seg: b, w: 1, h: w, soft: kind === "trickle" });
};
/** a sweat drop sliding off a brow (anchored to the forehead point, falling with gravity), 1.1 s loop */
const sweat = (out: Stage, t: number, brow: V3, seed: number) => {
  const ph = (t / 1.1 + hh(seed, 61)) % 1; if (ph > 0.75) return;
  const y = ph < 0.25 ? 0 : -0.5 * 9.8 * ((ph - 0.25) * 1.1) ** 2 * 0.25;
  out.fx.push({ key: "sweat", cw: 64, ch: 96, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(44, 36, 56, 52, 56, 66); g.bezierCurveTo(56, 86, 8, 86, 8, 66); g.bezierCurveTo(8, 52, 20, 36, 32, 6); g.closePath(); g.fillStyle = "#9edcff"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(24, 60, 6, 9, 0, 0, 7); g.fill(); },
    x: brow[0] + 0.02 * ph, y: brow[1] + y - 0.02, z: brow[2], w: 0.05 * Math.min(1, 0.5 + ph * 2), h: 0.075 * Math.min(1, 0.5 + ph * 2) });
};
/** a flat ripple ring growing on a surface (u 0..1) */
const ring = (out: Stage, p: V3, u: number, size: number) => {
  const a = q(1 - u, 8); if (a <= 0) return;
  out.fx.push({ key: `ring|${a}`, cw: 128, ch: 128, flat: true, soft: true, draw: (pp) => { const g = pp.g; g.strokeStyle = `rgba(240,250,250,${a})`; g.lineWidth = 8; g.beginPath(); g.ellipse(64, 64, 54, 54, 0, 0, 7); g.stroke(); }, x: p[0], y: p[1], z: p[2], w: size * (0.3 + u), h: size * (0.3 + u) });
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
/** world point of a body-space point (hand, jug mouth) on a standing card at p */
const bodyPt = (cam: CamInfo, who: Who, p: V3, b: [number, number], scale = 1, mirror = false) => cardPt(cam, p, bodyToCard(sOf(who), b), scale, mirror);
/** mouth / brow of a standing card (head centre at rig height 476; mouth 62 below, brow 40 above), shifted by the look */
const headPt = (cam: CamInfo, who: Who, p: V3, dy: number, look = 0, scale = 1, mirror = false) => cardPt(cam, p, [look * 24 * sOf(who), (476 - dy) * sOf(who)], scale, mirror);
/** breath steam in the cold: a soft puff leaves the mouth every ~2.4 s, drifts forward-up, grows and fades */
const breath = (out: Stage, t: number, mouth: V3, seed: number, dir: V3 = [0, 0, 0]) => {
  for (let j = 0; j < 2; j++) {
    const ph = ((t + hh(seed, 5) * 2.4) / 2.4 + j * 0.5) % 1; if (ph > 0.55) continue;
    const u = ph / 0.55, al = q(Math.min(1, u * 5) * (1 - u) * 0.85, 10); if (al <= 0) continue;
    const s = 0.12 + 0.3 * u;
    out.fx.push({ key: `breath|${al}`, cw: 128, ch: 128, soft: true, draw: (pp) => { const g = pp.g, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, `rgba(240,246,255,${0.85 * al})`); gr.addColorStop(0.6, `rgba(220,232,250,${0.45 * al})`); gr.addColorStop(1, "rgba(220,232,250,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
      x: mouth[0] + dir[0] * 0.35 * u, y: mouth[1] + 0.12 * u, z: mouth[2] + dir[2] * 0.35 * u, w: s, h: s });
  }
};
/** snow falling in a box of half-size r round c (pure function of t) */
const snow = (out: Stage, t: number, c: V3, r: number, n: number, size = 0.06) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.18 + 0.08 * hh(i, 3)) + hh(i, 4)) % 1, x = c[0] + (hh(i, 1) - 0.5) * 2 * r + 0.25 * Math.sin(t * 0.9 + i), z = c[2] + (hh(i, 2) - 0.5) * 2 * r + 0.2 * Math.cos(t * 0.7 + i * 1.3);
    out.fx.push({ key: "flake", cw: 32, ch: 32, draw: (pp) => { const g = pp.g; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fillStyle = "#f6f8ff"; g.fill(); g.lineWidth = 3; g.strokeStyle = "rgba(60,70,110,.6)"; g.stroke(); },
      x, y: c[1] + r * 0.8 - ph * 2 * r * 0.8, z, w: size * (0.7 + 0.6 * hh(i, 6)), h: size * (0.7 + 0.6 * hh(i, 6)) });
  }
};
/** glass shards from the struck pane: ballistic, spinning, they come to rest on the floor */
const shards = (out: Stage, src: V3, age: number, y0: number) => {
  if (age < 0) return;
  for (let i = 0; i < 22; i++) {
    const vx = -1.2 - hh(i, 11) * 2.6 + (i % 3 === 0 ? 3.6 : 0), vy = 0.4 + hh(i, 12) * 2.4, vz = (hh(i, 13) - 0.5) * 3.0, a = Math.min(age, 2);
    let y = src[1] + vy * a - 4.9 * a * a; const landed = y < y0 + 0.01; if (landed) y = y0 + 0.01;
    const tl = landed ? (vy + Math.sqrt(vy * vy + 19.6 * (src[1] - y0))) / 9.8 : a;
    const sz = 0.1 + 0.12 * hh(i, 14);
    out.fx.push({ key: `shard|${i % 4}`, cw: 64, ch: 64, flat: landed, draw: (pp) => { const g = pp.g, v = i % 4; g.beginPath(); g.moveTo(10 + v * 4, 54); g.lineTo(32 + v * 3, 6); g.lineTo(56 - v * 2, 44 - v * 3); g.closePath(); g.fillStyle = ["#d8ecff", "#b8d8f8", "#eef6ff", "#a8cce8"][v]; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.moveTo(20 + v * 3, 40); g.lineTo(32, 18); g.stroke(); },
      x: src[0] + vx * tl, y, z: src[2] + vz * tl, w: sz, h: sz, rot: landed ? i : a * (9 + i) + i });
  }
};
/** fumes: soft rising puffs (warm or sickly green) from a source */
const fumes = (out: Stage, t: number, src: V3, n: number, size: number, green = false, rate = 0.9) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * rate + i / n) % 1, al = q(Math.min(1, ph * 5) * (1 - ph) * 0.8, 10); if (al <= 0) continue;
    const s = size * (0.4 + 1.2 * ph);
    out.fx.push({ key: `fume|${green}|${al}`, cw: 128, ch: 128, soft: true, draw: (pp) => { const g = pp.g, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); const c = green ? "196,236,150" : "250,236,200"; gr.addColorStop(0, `rgba(${c},${0.85 * al})`); gr.addColorStop(0.6, `rgba(${c},${0.45 * al})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
      x: src[0] + (hh(i, 21) - 0.5) * 0.3 * ph + 0.1 * Math.sin(t * 2 + i), y: src[1] + ph * size * 4, z: src[2] + (hh(i, 22) - 0.5) * 0.3 * ph, w: s, h: s });
  }
};
/** a liquid drop falling from src to y0 (ladle drips), a ring where it lands */
const drop = (out: Stage, t: number, src: V3, y0: number, seed: number, period = 0.6, col = "#f2deaa") => {
  const ph = (t / period + hh(seed, 41)) % 1, fall = Math.max(0, ph - 0.3) * period, y = src[1] - 0.5 * 9.8 * fall * fall;
  if (y > y0) out.fx.push({ key: `drop|${col}`, cw: 64, ch: 96, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(44, 36, 56, 52, 56, 66); g.bezierCurveTo(56, 86, 8, 86, 8, 66); g.bezierCurveTo(8, 52, 20, 36, 32, 6); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
    x: src[0], y, z: src[2], w: 0.04, h: 0.06 });
  else { const age = (y0 - y) / 5; if (age < 0.25) ring(out, [src[0], y0 + 0.01, src[2]], age / 0.25, 0.25); }
};
/** a yell: a jagged white burst with "!!" just beside a mouth, popping on a 0.5 s beat */
const yell = (out: Stage, t: number, mouth: V3, right: V3, seed: number, side = 1) => {
  const ph = (t * 2 + hh(seed, 3)) % 1; if (ph > 0.7) return; const sc = 0.26 * (0.8 + 0.4 * Math.min(1, ph * 6));
  out.fx.push({ key: "yell", cw: 128, ch: 128, draw: (pp) => { const g = pp.g; g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 40 : 60; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.8); } g.closePath(); g.fillStyle = "#fff6d8"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke();
    g.fillStyle = "#d8282e"; g.font = "900 56px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!!", 64, 66); },
    x: mouth[0] + right[0] * side * 0.32, y: mouth[1] + 0.12, z: mouth[2] + right[2] * side * 0.32, w: sc, h: sc, rot: side * 0.2 });
};
/** a thrown mug: tumbling along a ballistic arc from the hand, nog flying out of it */
const thrown = (out: Stage, src: V3, v: V3, age: number) => {
  if (age < 0 || age > 0.9) return; const x = src[0] + v[0] * age, y = src[1] + v[1] * age - 4.9 * age * age, z = src[2] + v[2] * age; if (y < 0.05) return;
  out.fx.push({ key: "mugFx", cw: 96, ch: 96, draw: (pp) => { const g = pp.g; g.fillStyle = "#c8ccd2"; g.fillRect(24, 26, 40, 50); g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(24, 26, 40, 50); g.beginPath(); g.arc(70, 50, 12, -1.4, 1.4); g.stroke(); g.fillStyle = "#fff6dc"; g.fillRect(27, 20, 34, 10); },
    x, y, z, w: 0.18, h: 0.18, rot: age * 9 });
  for (let i = 0; i < 4; i++) { const a2 = age - 0.04 * (i + 1); if (a2 < 0) continue; puff(out, [src[0] + v[0] * a2, src[1] + v[1] * a2 - 4.9 * a2 * a2, src[2] + v[2] * a2], 0.1, 0.8 - i * 0.18, true); }
};
/** "idea": a light bulb with rays popping over a head */
const drawBulb = (pp: Pen, v: number) => { const g = pp.g, s = 0.6 + 0.4 * v; g.save(); g.translate(128, 140); g.scale(s, s); g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 80, Math.sin(a) * 80 - 10); g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112 - 10); g.lineWidth = 12; g.strokeStyle = KK; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#ffe066"; g.stroke(); }
  g.beginPath(); g.arc(0, -16, 56, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(24, 44); g.lineTo(-24, 44); g.closePath(); g.fillStyle = "#fff4a0"; g.fill(); g.lineWidth = 9; g.strokeStyle = KK; g.stroke();
  g.fillStyle = "#9aa0a8"; g.fillRect(-24, 44, 48, 30); g.strokeRect(-24, 44, 48, 30); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(-22, -36, 10, 18, 0.5, 0, 7); g.fill(); g.restore(); };
/** a four-point twinkle */
const sparkle = (out: Stage, t: number, p: V3, seed: number, size = 0.07, period = 0.9) => {
  const ph = (t / period + hh(seed, 71)) % 1; if (ph > 0.6) return; const v = Math.sin((ph / 0.6) * Math.PI), q8 = q(v, 6); if (q8 <= 0) return;
  out.fx.push({ key: `spark|${q8}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(36, 28, 62, 32); g.quadraticCurveTo(36, 36, 32, 62); g.quadraticCurveTo(28, 36, 2, 32); g.quadraticCurveTo(28, 28, 32, 2); g.fillStyle = "#fffbe0"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#e8b23a"; g.stroke(); },
    x: p[0], y: p[1], z: p[2], w: size * q8, h: size * q8, rot: t * 2 + seed });
};
/** warm steam curling up off hot food (bucket tops, the fryer) */
const steam = (out: Stage, t: number, src: V3, n = 4, size = 0.1, rate = 0.7) => fumes(out, t, src, n, size, false, rate);

// ---------------- bellmove effects ----------------
/** grease sparks squeaking out of a jack screw: a few hot orange dots on short ballistic arcs, 0.5 s loops */
const sparks = (out: Stage, t: number, src: V3, seed: number, n = 5, size = 0.05) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * 1.8 + hh(seed + i, 81) + i / n) % 1, a = ph * 0.45, vx = (hh(seed + i, 82) - 0.5) * 2.4, vy = 0.6 + hh(seed + i, 83) * 1.4, vz = (hh(seed + i, 84) - 0.5) * 2.4;
    const y = src[1] + vy * a - 4.9 * a * a; if (y < 0.02) continue; const al = q(1 - ph, 4); if (al <= 0) continue;
    out.fx.push({ key: `spark2|${al}`, cw: 32, ch: 32, draw: (pp) => { const g = pp.g; g.beginPath(); g.arc(16, 16, 11, 0, 7); g.fillStyle = al > 0.5 ? "#fff2a0" : "#ff9a3a"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#c8481a"; g.stroke(); },
      x: src[0] + vx * a, y, z: src[2] + vz * a, w: size * (0.6 + 0.4 * al), h: size * (0.6 + 0.4 * al) });
  }
};
/** dust squeezed out where a roller meets the timber: low warm puffs drifting off, pure function of t */
const dust = (out: Stage, t: number, src: V3, seed: number, size = 0.35) => {
  for (let j = 0; j < 3; j++) { const ph = (t * 0.9 + hh(seed, 91) + j / 3) % 1; puff(out, [src[0] + (hh(seed + j, 92) - 0.5) * 0.6 + 0.3 * ph, src[1] + 0.15 * ph, src[2] + 0.4 * ph], size * (0.5 + ph), Math.min(1, ph * 5) * (1 - ph) * 0.8, true); }
};
/** a sagging armored cable between a and b (parabola, low point lo m above the lower end), n strips */
const cable = (out: Stage, a: V3, b: V3, lo: number, w = 0.12, n = 12) => {
  const ymin = Math.min(a[1], b[1]) - lo; let prev = a;
  for (let i = 1; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, lin = a[1] + (b[1] - a[1]) * u, sag = 4 * u * (1 - u) * (Math.max(a[1], b[1]) - ymin) * (1 - Math.abs(a[1] - b[1]) / (Math.max(a[1], b[1]) - ymin + 0.01) * 0.3);
    const p: V3 = [x, lin - sag, z]; strip(out, prev, p, w, "cable"); prev = p; }
};
/** the snail: shell spiral + a stretching body, crawl phase c (0..1, 6 states) */
const drawSnail = (pp: Pen, c: number) => {
  const g = pp.g, st = 1 + 0.12 * Math.sin(c * Math.PI * 2); g.lineJoin = g.lineCap = "round";
  g.save(); g.translate(20, 0);
  g.beginPath(); g.moveTo(30, 150); g.bezierCurveTo(60, 120, 150 * st, 112, 230 * st, 120); g.bezierCurveTo(262 * st, 110, 262 * st, 150, 240 * st, 158); g.lineTo(40, 162); g.closePath(); g.fillStyle = "#b8a070"; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke();
  for (const [dx, dy] of [[0, 0], [22, 6]]) { g.beginPath(); g.moveTo(222 * st + dx * 0.3, 120); g.lineTo(240 * st + dx, 70 + dy); g.lineWidth = 7; g.stroke(); g.beginPath(); g.arc(240 * st + dx, 66 + dy, 9, 0, 7); g.fillStyle = "#241726"; g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(243 * st + dx, 63 + dy, 3, 0, 7); g.fill(); }
  g.beginPath(); g.arc(110, 92, 64, 0, 7); g.fillStyle = "#c86a3a"; g.fill(); g.lineWidth = 9; g.strokeStyle = KK; g.stroke();
  g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const r = 58 - a * 4; g.lineTo(110 + Math.cos(a) * r, 92 + Math.sin(a) * r); } g.lineWidth = 7; g.stroke();
  g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.ellipse(84, 60, 18, 10, -0.6, 0, 7); g.fill();
  // a tiny racing number on the shell
  g.fillStyle = "#fbf6e8"; g.beginPath(); g.arc(110, 92, 22, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = KK; g.font = "900 28px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", 110, 94);
  g.restore();
};
/** the skeptic's thought bubble: the building riding a GIANT skateboard, speed lines; w = wheel spin state (0..3) */
const drawBubble = (pp: Pen, w: number) => {
  const g = pp.g; g.lineJoin = g.lineCap = "round";
  g.beginPath(); const C = [[256, 230, 230], [120, 200, 120], [400, 190, 120], [170, 330, 110], [350, 330, 110], [256, 110, 130]]; for (const [x, y, r] of C) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
  g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 0; g.save(); g.lineWidth = 12; g.strokeStyle = KK; for (const [x, y, r] of C) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.restore();
  g.beginPath(); for (const [x, y, r] of C) { g.moveTo(x + r - 6, y); g.arc(x, y, r - 6, 0, 7); } g.fillStyle = "#fbf8ee"; g.fill();
  // speed lines
  g.strokeStyle = "#8aa0c8"; g.lineWidth = 8; for (const [y, l] of [[150, 60], [200, 90], [250, 70], [300, 50]]) { g.beginPath(); g.moveTo(70, y); g.lineTo(70 + l, y); g.stroke(); }
  // the building (8 floors) leaning back with speed
  g.save(); g.translate(270, 330); g.rotate(-0.08);
  g.fillStyle = "#e8dcc0"; g.fillRect(-80, -230, 160, 220); g.lineWidth = 9; g.strokeStyle = KK; g.strokeRect(-80, -230, 160, 220);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 3 ? "#3a4058" : "#ffd27a"; g.fillRect(-66 + j * 36, -220 + i * 26, 22, 16); }
  g.fillStyle = "#1e2a44"; g.fillRect(-74, -40, 148, 14);
  // the skateboard deck + wheels
  g.beginPath(); g.moveTo(-130, 0); g.quadraticCurveTo(-150, -24, -120, -14); g.lineTo(120, -14); g.quadraticCurveTo(150, -24, 132, 0); g.lineTo(120, 10); g.lineTo(-120, 10); g.closePath(); g.fillStyle = "#ff5a4a"; g.fill(); g.lineWidth = 9; g.stroke();
  for (const x of [-90, 90]) { g.beginPath(); g.arc(x, 30, 20, 0, 7); g.fillStyle = "#ffd84a"; g.fill(); g.lineWidth = 8; g.stroke(); g.beginPath(); const a = w * Math.PI / 2; g.moveTo(x + Math.cos(a) * 14, 30 + Math.sin(a) * 14); g.lineTo(x - Math.cos(a) * 14, 30 - Math.sin(a) * 14); g.lineWidth = 5; g.stroke(); }
  g.restore();
};
/** the 1/64 inch callout: a white tag with two arrows */
const drawCallout = (pp: Pen) => {
  const g = pp.g; g.lineJoin = g.lineCap = "round";
  g.fillStyle = "#fbf6e8"; g.beginPath(); g.roundRect(20, 20, 472, 160, 30); g.fill(); g.lineWidth = 12; g.strokeStyle = KK; g.stroke();
  g.font = "900 96px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeText("1/64 in", 256, 102); g.fillStyle = "#c8282e"; g.fillText("1/64 in", 256, 102);
  g.beginPath(); g.moveTo(200, 180); g.lineTo(256, 250); g.lineTo(312, 180); g.fillStyle = "#fbf6e8"; g.fill(); g.lineWidth = 10; g.stroke();
};
/** a hauler card (side view) at p working toward dir (drydock) */
const hauler = (cam: CamInfo, t: number, out: Stage, who: Who, p: V3, dir: V3, mode: HaulMode, k: number, strain = true) => {
  const mirror = dir[0] * cam.right.x + dir[2] * cam.right.z < 0;
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1, p[2])), [w, h, kk] = tier(d), seed = seedOf(who.i), kq = Math.round(k * 24) / 24;
  const blink = lidAt(t, who.i, []) >= 0.5;
  out.places.push({ key: `H|${who.okey}|${mode}|${kq}|${blink}|${strain}|${mirror}`, x: p[0], y: p[1], z: p[2], mirror, size: [w, h, kk],
    draw: (pp) => rigHaul(pp, who.rig, { bodyH: toonHeight(seed, false, 0) }, { mode, k: kq, strain, blink }) });
  blob(out, p[0], p[1], p[2], 1.25);
  const s = sOf(who), hp = haulPose(mode, kq), hand = cardPt(cam, p, haulToCard(s, hp.hand), 1, mirror);
  if (strain && d < 14) sweat(out, t, cardPt(cam, p, haulBrow(s, mode, kq), 1, mirror), who.i);
  return { hand, mirror, s, kq };
};

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const f = Math.round(t * FPS);
  const mouthOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, 62, look, sc);
  const outdoors = s.set(f) === "street";
  const b = bldAt(t);
  /** someone standing outdoors: card + breath in the cold */
  const pb = (r: Role, i: number) => { p(r); if (outdoors) breath(out, t + i * 0.41, mouthOf(r.who, r.at, r.look ?? 0, r.scale ?? 1), 200 + i, [0.4 * Math.sign(r.look ?? 0.5), 0, 0]); };
  /** office staff in the building's windows: front (side = 0) or local -x side (side = 1); yaw locked to the wall */
  const win = (who: Who, side: 0 | 1, bay: number, fl: number, expr: Expr, pose: Pose | undefined, look: number, k = 0) => {
    const l = side ? sideWin(bay, fl, 0.55) : frontWin(bay, fl, 0.55), at0 = bldPt(t, [l[0], FL(fl), l[2]]);
    p({ who, at: at0, expr, pose, look, k, noBlob: true, yaw: b.yaw - (side ? Math.PI / 2 : 0) });
  };
  /** the front jack men (local jack x), pushing their levers toward the jack */
  const jackMan = (i: number, lx: number, lz = BD + 0.75, ox = 1.05) => { const at0 = bldPt(t, [lx + ox, 0, lz + 0.35]); const d = bldDir(t, [-1, 0, 0]); return hauler(cam, t, out, WORK[i % 6], at0, d, "push", (t * 0.9 + i * 0.37) % 1); };
  /** dust at the front rollers, sparks at the front jacks */
  const crib = (n: number) => { for (let i = 0; i < n; i++) dust(out, t, bldPt(t, [-BW + 1.3 + i * (2 * BW - 2.6) / Math.max(1, n - 1), 0.12, BD + 0.1]), 300 + i, 0.4);
    for (const [i, x] of [-7.5, -2.5, 2.5, 7.5].entries()) sparks(out, t, bldPt(t, [x, 0.75, BD + 0.3]), 400 + i * 9, 4, 0.06); };
  /** the armored cables from the pole's crossarm into the building's front wall, looping with slack */
  const cables = (n = 4) => { for (let i = 0; i < n; i++) { const a = St(POLE[0] - 0.9 + i * 0.6, 9.75 + (i % 2) * 0.8, POLE[2]), e = bldPt(t, [-9.6 + i * 0.5, FL(2) + 0.3 + (i % 2) * 0.4, BD + 0.05]); cable(out, a, e, 4.6 + i * 0.7, 0.13); } };
  const L = (i: number) => LINE_T[i];
  switch (id) {
    case 1: { // the hook: the building mid-turn on its crib in the street; the crowd and the policeman gawk; the architect checks the plan
      pb({ who: ARCH, at: P.arch, expr: "smile_closed", pose: "roll", look: -0.85, k: wig(0.4) }, 0);
      pb({ who: COP, at: P.cop, expr: "shock", pose: "head", look: -0.8, k: wig(0.6) }, 1);
      P.crowd.forEach((c, i) => pb({ who: CROWD[i], at: c, expr: i % 2 ? "shock" : "nervous", pose: i === 0 ? "point" : i === 3 ? "chin" : undefined, look: -0.75 - 0.1 * (i % 2), k: wig(0.5) }, 2 + i));
      win(OPS[0], 0, 0, 1, "smile", "phone", 0.6); win(CLERK[0], 0, 1, 1, "neutral", "type", 0.3, wig(1)); win(CLERK[1], 0, 0, 2, "smile_closed", "phone", -0.5); win(OPS[1], 0, 2, 2, "smile", "reach", 0.5, wig(0.6));
      win(CLERK[2], 1, 4, 1, "neutral", "type", 0.4, wig(1.1)); win(OPS[2], 1, 3, 1, "smile", "phone", -0.4); win(CLERK[0], 1, 4, 2, "smile", "phone", 0.5);
      [-7.5, -2.5, 2.5].forEach((x, i) => jackMan(i, x)); crib(7); cables(4);
      break;
    }
    case 2: { // close: the jack, the lever pushed round, rollers grinding; sparks + dust
      jackMan(0, 7.5); jackMan(1, 2.5); crib(9);
      for (let i = 0; i < 4; i++) dust(out, t + i * 0.2, bldPt(t, [4.8 + i * 1.4, 0.1, BD - 0.4]), 330 + i, 0.3);
      break;
    }
    case 3: { // a window: the operator keeps working; staff in the next windows
      win(OPS[0], 0, 4, 1, at(t, T_PEOPLE + 0.4, "smile", "grin"), "phone", 0.55); win(CLERK[0], 0, 3, 1, "neutral", "type", 0.3, wig(1)); win(CLERK[1], 0, 5, 1, "smile_closed", "type", -0.4, wig(1.2));
      win(OPS[1], 0, 4, 2, "smile", "reach", 0.5, wig(0.6));
      cables(4);
      break;
    }
    case 4: { // 1930: the street before the move: people walking, the policeman on his beat
      P.walkers.forEach((w0, i) => { const at0: V3 = [w0[0] + (i === 1 ? -1 : 1) * 1.0 * (t - L(1)), 0, w0[2] + (i === 1 ? 0 : 4.6)]; pb({ who: CROWD[i + 1], at: at0, expr: "neutral", look: i === 1 ? -0.8 : 0.8 }, 10 + i); });
      pb({ who: COP, at: St(-16, 0, 9.8), expr: "smile_closed", pose: "hips", look: 0.7 }, 14);
      win(OPS[0], 0, 4, 1, "smile", "phone", 0.6); win(CLERK[0], 0, 2, 1, "neutral", "type", 0.3, wig(1)); win(OPS[1], 0, 5, 3, "smile", "reach", 0.5, wig(0.6));
      cables(4);
      break;
    }
    case 5: { // the boardroom: the chairman taps DEMOLISH?, the board nods
      p({ who: CHAIR, at: Bd(-1.85, 0, -2.45), expr: at(t, T_KNOCK, "stern", "grin"), pose: t > T_KNOCK - 0.1 && t < T_AGAIN + 0.4 ? "fist" : "point", look: -0.6, k: wig(0.8) });
      p({ who: BOARD[1], at: Bd(1.45, -SIT, -1.15), expr: "smile_closed", look: -0.6, noBlob: true });
      break;
    }
    case 6: { // the architect: the blueprint unrolls, the model turns; on "Why" the idea bulb
      p({ who: ARCH, at: P.archB, expr: at(t, T_WHY, "smile_closed", "grin"), pose: t > T_WHY - 0.1 ? "point" : "blueprint", look: -0.55, k: wig(0.5) });
      BOARD.forEach((w, i) => p({ who: w, at: P.board[i], expr: at(t, T_MOVE3, "neutral", "shock"), look: 0.75, noBlob: true }));
      if (t > T_WHY - 0.3) { const v = Math.min(1, (t - T_WHY + 0.3) / 0.15), hd = headPt(cam, ARCH, P.archB, -300, 0); out.fx.push({ key: `bulb|${q(v, 4)}`, cw: 256, ch: 256, draw: (pp) => drawBulb(pp, q(v, 4)), x: hd[0] + 0.32 * cam.right.x, y: hd[1] - 0.1, z: hd[2] + 0.32 * cam.right.z, w: 0.34, h: 0.34 }); }
      break;
    }
    case 7: { // the skeptic: "a giant skateboard?" - the thought bubble pops over him
      p({ who: SKEP, at: P.skeptic, expr: at(t, T_GIANT, "stern", "laugh"), pose: t > T_SKATE - 0.2 ? "shrug" : "chin", look: 0.6, k: wig(0.9), noBlob: true });
      p({ who: BOARD[1], at: P.board[1], expr: at(t, T_SKATE, "neutral", "laugh"), look: 0.6, noBlob: true, k: wig(1) });
      const v = bubble(t);
      if (v > 0.02) { const hd = headPt(cam, SKEP, P.skeptic, -160, 0), sz = 1.25 * (0.3 + 0.7 * v);
        out.fx.push({ key: `bubble|${Math.floor(t * 12) % 4}`, cw: 512, ch: 448, draw: (pp) => drawBubble(pp, Math.floor(t * 12) % 4), x: hd[0] - 0.55 * cam.right.x, y: hd[1] + 0.72 * v, z: hd[2] - 0.55 * cam.right.z, w: sz, h: sz * 0.875 });
        for (const [k, r] of [[0.25, 0.07], [0.5, 0.11]] as [number, number][]) out.fx.push({ key: "tbub", cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
          x: hd[0] - 0.1 * cam.right.x * k * 4, y: hd[1] + 0.15 + k * 0.5 * v, z: hd[2] - 0.1 * cam.right.z * k * 4, w: r * v * 1.4, h: r * v * 1.4 }); }
      break;
    }
    case 8: { // under the building: a roller slid in from the aisle by one man, two on the jack levers, the foreman counting
      const k = rollerIn(t), rz = RAIL_Z[2] - 1.3 * (1 - k);
      hauler(cam, t, out, WORK[3], Cr(-1.6, 0, rz - 0.95), [0, 0, 1], "push", k < 0.99 ? wig(1.2) : 0.2);
      for (const [i, z] of [RAIL_Z[1], RAIL_Z[2]].entries()) { hauler(cam, t, out, WORK[i], Cr(4.05, 0, z + (i ? 0.85 : -0.85)), [0, 0, i ? -1 : 1], "push", (t * 0.9 + i * 0.5) % 1); sparks(out, t, Cr(3.7, 0.67, z), 500 + i, 5, 0.05); }
      p({ who: FORE, at: Cr(-4.4, 0, -0.1), expr: at(t, T_JACKS, "neutral", "stern"), pose: "notepad", look: 0.6, k: wig(0.7) });
      for (let i = 0; i < 6; i++) dust(out, t + i * 0.3, Cr(-6 + i * 2.2, 0.15, RAIL_Z[2] - 0.35), 520 + i, 0.3);
      if (k > 0 && k < 1) dust(out, t, Cr(-1.6, 0.15, rz + 0.3), 540, 0.4);
      break;
    }
    case 9: { // eighteen men, each watching his roller line, down the whole crib (three aisles, six deep)
      const aisles = [-3.0, 0.0, 3.0];
      for (let i = 0; i < 18; i++) { const a = i % 3, c = Math.floor(i / 3), x = 4.0 - c * 3.4 - a * 1.1, z = aisles[a] + (a === 1 ? (c % 2 ? 0.55 : -0.55) : 0);
        const lk = z < 0 ? -0.7 : 0.7; p({ who: WORK[i % 6], at: Cr(x, 0, z), expr: i % 3 ? "stern" : "nervous", pose: i % 4 === 1 ? "chin" : i % 4 === 3 ? "notepad" : "hips", look: lk, k: wig(0.6 + i * 0.03) });
        if (x > -8) dust(out, t + i * 0.13, Cr(x - 0.4, 0.15, z + (z < 0 ? -1.4 : 1.4)), 560 + i, 0.28); }
      break;
    }
    case 10: { // the time-lapse from above: crowd behind the barricades, jack men, the cables stretching
      for (let i = 0; i < 14; i++) p({ who: CROWD[i % 6], at: St(-34 + i * 3.4, 0, 10.0 + (i % 2) * 0.9), expr: "shock", look: -0.6, scale: 1 });
      p({ who: COP, at: St(-6, 0, 3.6), expr: "stern", pose: "hips", look: -0.5 });
      [7.5, 2.5, -2.5, -7.5].forEach((x, i) => jackMan(i, x)); cables(4);
      break;
    }
    case 11: { // the snail race on the chalk line; in the hold, the banner on the wall; two workers who hung it
      const x = snailX(t), c = Math.floor(t * 6) % 6;
      out.fx.push({ key: `snail|${c}`, cw: 320, ch: 200, draw: (pp) => drawSnail(pp, c / 6), x, y: 0.12, z: CHALK_Z + 0.02, w: 0.42, h: 0.26 });
      out.fx.push({ key: "slime", cw: 64, ch: 16, flat: true, soft: true, draw: (pp) => { const g = pp.g; g.fillStyle = "rgba(220,240,255,.55)"; g.fillRect(0, 4, 64, 8); }, x: (x + snailX(L(7) - 0.07)) / 2 + 0.1, y: 0.018, z: CHALK_Z + 0.02, w: Math.max(0.05, snailX(L(7) - 0.07) - x), h: 0.05 });
      for (let i = 0; i < 4; i++) dust(out, t + i * 0.25, St(cornerX(t) - 0.6 - i * 2.0, 0.1, -4.3), 600 + i, 0.3);
      const bx0 = bldPt(t, [-BW, 0, 0]);
      pb({ who: WORK[4], at: [bx0[0] + 3.6, 0, -2.2], expr: at(t, T_HOLD0, "grin", "smile"), pose: "point", look: -0.5, k: wig(0.4) }, 30);
      pb({ who: WORK[5], at: [bx0[0] - 3.4, 0, -2.6], expr: at(t, T_TEAR, "grin", "shock"), pose: t > T_TEAR ? "head" : "cheer", look: 0.5, k: wig(0.8) }, 31);
      void T_SNAIL; void T_WIN;
      break;
    }
    case 12: { // the cables loop with slack from the pole into the building; the banner tumbles down
      cables(5);
      const bx0 = bldPt(t, [-BW, 0, 0]);
      pb({ who: WORK[4], at: [bx0[0] + 3.6, 0, -2.2], expr: "shock", pose: "head", look: -0.5, k: wig(0.4) }, 30);
      pb({ who: WORK[5], at: [bx0[0] - 3.4, 0, -2.6], expr: "pained", pose: "shrug", look: 0.5, k: wig(0.8) }, 31);
      pb({ who: FORE, at: St(POLE[0] - 2.6, 0, POLE[2] + 1.6), expr: "stern", pose: "notepad", look: -0.6, k: wig(0.6) }, 32);
      crib(5); void T_CABLES;
      break;
    }
    case 13: { // the switchboard: three operators plugging long-distance calls, cords swinging up to the jack field
      OPS.forEach((w, i) => { const at0 = P.ops[i], k = wig(0.7 + i * 0.13); p({ who: w, at: at0, expr: i === 1 ? at(t, T_FIVE8, "smile", "grin") : "smile", pose: i === 1 ? "phone" : "reach", look: i === 0 ? 0.7 : -0.6, k, noBlob: true });
        for (let c = 0; c < 3; c++) { const x0 = at0[0] - 0.35 + c * 0.3, sw = 0.05 * Math.sin(t * 3 + c + i), tgt = In(x0 - SWB.z * 0 - 1400 + 1400 + 0.1 * c + sw, SWB.y + 0.1 + 0.18 * ((c + i) % 3), SWB.z - 0.27);
          strip(out, In(x0 - 1400 + 1400, 0.84, SWB.z + 0.18), tgt, 0.025, "cord"); } });
      break;
    }
    case 14: { // the office: the clerk types at a steady desk; the street slides by in the window behind him
      p({ who: CLERK[0], at: P.clerk, expr: at(t, T_TELL, "neutral", "smile_closed"), pose: "type", look: 0.3, k: wig(1.1), noBlob: true });
      p({ who: CLERK[1], at: In(-1.6, -SIT, 0.65), expr: "smile", pose: "phone", look: 0.6, noBlob: true });
      steam(out, t, In(DESK.x + 0.45, DESK.y + 0.1, DESK.z + 0.15), 3, 0.05);
      break;
    }
    case 15: { // a month later at sunset: the last inches, it stops; the crowd cheers
      const done = t > T_STOPS;
      pb({ who: ARCH, at: St(-16.2, 0, 4.4), expr: done ? "grin" : "nervous", pose: done ? "roll" : "blueprint", look: -0.8, k: wig(0.5) }, 40);
      pb({ who: FORE, at: St(-20.5, 0, 3.2), expr: done ? "grin" : "stern", pose: done ? "cheer" : "notepad", look: -0.7, k: wig(0.9) }, 41);
      for (let i = 0; i < 5; i++) pb({ who: CROWD[i], at: St(-22.5 - i * 1.7, 0, 1.6 - i * 0.3 + (i % 2) * 0.6), expr: done ? "grin" : "nervous", pose: done ? "cheer" : undefined, look: -0.6, k: wig(0.8 + i * 0.1) }, 42 + i);
      if (!done) crib(6);
      break;
    }
    case 16: { // close: the corner at the brass marker; the foreman's ruler: 1/64 inch
      const c = bldPt(DAYS_T, [-BW, 0, BD]);
      p({ who: FORE, at: [c[0] + 1.0, -0.5, c[2] - 0.2], expr: at(t, T_SIXTY + 0.3, "stern", "grin"), pose: "point", look: -0.7, k: wig(0.5), noBlob: true });
      breath(out, t, mouthOf(FORE, [c[0] + 1.0, -0.5, c[2] - 0.2], -0.7), 70, [-0.4, 0, 0]);
      if (t > T_SIXTY - 0.1) { const v = smooth(prog(t, T_SIXTY - 0.1, T_SIXTY + 0.2)); out.fx.push({ key: "callout", cw: 512, ch: 256, draw: drawCallout, x: c[0] + 0.7, y: 0.62 + 0.06 * v, z: c[2] + 0.5, w: 0.56 * v, h: 0.28 * v }); }
      void T_PLAN;
      break;
    }
    case 17: { // the question: the architect + foreman look up at the finished move; staff wave from the windows
      pb({ who: ARCH, at: St(-24.6, 0, 5.2), expr: "grin", pose: "roll", look: -0.8, k: wig(0.4) }, 50);
      pb({ who: FORE, at: St(-27.0, 0, 4.0), expr: "smile", pose: "hips", look: -0.7 }, 51);
      win(OPS[0], 1, 3, 0, "grin", "cheer", 0.3, wig(0.9)); win(CLERK[0], 1, 2, 0, "smile", "cheer", 0.2, wig(1.0)); win(OPS[1], 1, 1, 0, "grin", "cheer", -0.3, wig(0.8)); win(CLERK[2], 1, 4, 0, "smile", "phone", 0.3);
      cables(4); void T_WOULD;
      break;
    }
  }
  void T_WALKING; void T_EIGHTEEN; void T_WATCH; void T_SLIDE; void T_MOVE4; void dayAt; void TABLE_Y; void BAYX; void BAYZ; void Bd; void handsOf; void bodyToCard; void clamp01;
  return out;
};
export { FPS };
void bodySide; void fxShadow; void fxContact; void LIGHTS; void spray; void smoke; void splash; void ring; void drop; void yell; void thrown; void shards; void puff; void rigS; void rigFront;
