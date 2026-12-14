// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade() (scene tint, bright
// floor, side gradient toward the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are
// unlit cards. Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
// Every effect is anchored to its source: dirt off a spade blade, sawdust at the saw's teeth, chips at the mallet's peg, drips off the
// hull's belly points falling to the floor / water, bubbles from the rotten seams and the diver's mouth, spray at the pump outlets
// and where the gate torrent lands, steam off the bath water, the drain swirl at the plug hole, sweat from foreheads.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, rigHaul, haulPose, haulToCard, haulBrow, HaulMode, toonHeight, rigS, bodyToCard, handsOf, digBlade, digK, HUANG_LOOK, MIN_LOOK, courtLook, workerLook, DIVER_LOOK, KID_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, P, Dk, at as atSet, storyT, digY, digPhase, pitLevel, boatPose, gateK, pumpOn, plankAt, bathLevel, plugOut, toyY,
  LAKE_Y, FLOOR_Y, SILL_Y, PIT_X, GATE_X, CHAN_Z, BEAM_TOP, MOOR_X, GROUND_Y, TUB_R,
  F_HOOK_B, F_HOOK_C, F_DIVER, T_SEND, T_DIVERS, T_HAMMERS, T_GOOD, T_LUCK, T_COURT, T_HUANG, T_IDEA, T_QUIET, T_DIG6, T_ROWS, T_HEAVY, T_OPEN8, T_POUR,
  T_FLOATS9, T_CLOSE, T_GATE, T_TURN, T_PUMP, T_SETTLES, T_HOLD0, T_CARP, T_HOLDS, T_TAKE, T_CATCH, T_PULLING, T_HAND, T_LET, T_OUT, T_FLOATS15, T_ROOF, T_GARAGE,
  T_GENIUS, T_FIX, T_NEVER, T_HOW, T_ROT, T_BIG0, T_AIR0, T_WITH4 } from "./story";
import { BELLY, ROT, HALF_L, bottomY, hullZ } from "./boat";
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean };
const HUANG: Who = { i: 1, o: MATH, okey: "huang", rig: HUANG_LOOK }, MIN: Who = { i: 2, o: MATH, okey: "min", rig: MIN_LOOK };
const CT: Who[] = [0, 1, 2, 3].map((v) => ({ i: 3 + v, o: MATH, okey: `ct${v}`, rig: courtLook(v) }));
const WK: Who[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => ({ i: 10 + v, o: crew(v), okey: `wk${v}`, rig: workerLook(v) }));
const DIVER: Who = { i: 30, o: crew(1), okey: "diver", rig: DIVER_LOOK }, KID: Who = { i: 31, o: crew(2), okey: "kid", rig: KID_LOOK };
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
const strip = (out: Stage, a: V3, b: V3, w: number, kind: "rope" | "pole" | "trickle" = "rope") => {
  out.fx.push({ key: `strip|${kind}`, cw: 256, ch: 32, draw: (pp) => { const g = pp.g;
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
const dirTo = (a: V3, b: V3): V3 => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, 0, dz / l]; };
/** hauler: a side-view card leaning on a rope / pushing / digging, facing dir; ropes from the hands to `to`; sweat on the brow */
const hauler = (cam: CamInfo, t: number, out: Stage, who: Who, p: V3, dir: V3, mode: HaulMode, k: number, to?: V3, strain = true) => {
  const mirror = dir[0] * cam.right.x + dir[2] * cam.right.z < 0;
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1, p[2])), [w, h, kk] = tier(d), seed = seedOf(who.i), kq = Math.round(k * 24) / 24;
  const blink = lidAt(t, who.i, []) >= 0.5;
  out.places.push({ key: `H|${who.okey}|${mode}|${kq}|${blink}|${strain}|${mirror}`, x: p[0], y: p[1], z: p[2], mirror, size: [w, h, kk],
    draw: (pp) => rigHaul(pp, who.rig, { bodyH: toonHeight(seed, false, 0) }, { mode, k: kq, strain, blink }) });
  blob(out, p[0], p[1], p[2], 1.25);
  const s = sOf(who), hp = haulPose(mode, kq), hand = cardPt(cam, p, haulToCard(s, hp.hand), 1, mirror);
  if (to) strip(out, hand, to, mode === "push" ? 0.07 : 0.05, mode === "push" ? "pole" : "rope");
  if (strain && d < 14) sweat(out, t, cardPt(cam, p, haulBrow(s, mode, kq), 1, mirror), who.i);
  return { hand, mirror, s, kq };
};
/** a digger with a spade on the earth at p: earth thrown off the blade on the lift (ballistic, lands back on the fill) */
const digger = (cam: CamInfo, t: number, out: Stage, who: Who, p: V3, dir: V3, i: number) => {
  const k = digPhase(t, i), h = hauler(cam, t, out, who, p, dir, "dig", k, undefined, true);
  const bl = cardPt(cam, p, haulToCard(h.s, digBlade(h.kq)), 1, h.mirror);
  const u = ((k % 1) + 1) % 1, throwAge = (u - 0.86) * (1 / 0.9); // earth leaves the blade near the top of the lift
  if (throwAge > 0) clods(out, [bl[0], bl[1] + 0.1, bl[2]], throwAge, [dir[0], 0, dir[2]], p[1]);
  void digK;
};
/** earth clods thrown along dir from src, falling back to the ground height y0 */
const clods = (out: Stage, src: V3, age: number, dir: V3, y0: number) => {
  if (age < 0 || age > 0.8) return;
  for (let i = 0; i < 6; i++) {
    const vx = 1.2 + hh(i, 81) * 1.6, vy = 1.6 + hh(i, 82) * 1.4, vz = (hh(i, 83) - 0.5) * 0.8, a = age;
    const y = src[1] + vy * a - 4.9 * a * a; if (y < y0) continue;
    out.fx.push({ key: `clod|${i % 3}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(32, 32, 22 - (i % 3) * 4, 16, 0.4, 0, 7); g.fillStyle = ["#8a6a40", "#a07a4a", "#6e5434"][i % 3]; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
      x: src[0] + dir[0] * vx * a + vz * a * dir[2], y, z: src[2] + dir[2] * vx * a + vz * a * dir[0], w: 0.14, h: 0.14, rot: a * 5 + i });
  }
};
/** wood chips flying off a mallet strike (ballistic from the struck peg) */
const chips = (out: Stage, src: V3, age: number, right: V3, y0: number) => {
  if (age < 0 || age > 0.6) return;
  for (let i = 0; i < 7; i++) {
    const vx = (hh(i, 71) - 0.5) * 3.0, vy = 1.4 + hh(i, 72) * 2.0, a = age, y = src[1] + vy * a - 4.9 * a * a; if (y < y0) continue;
    out.fx.push({ key: `chip|${i % 3}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g, v = i % 3; g.beginPath(); g.moveTo(8, 30 + v * 4); g.lineTo(52, 14); g.lineTo(56, 34); g.lineTo(14, 52 - v * 4); g.closePath(); g.fillStyle = ["#e8d49a", "#d9bf72", "#f2e2b0"][v]; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
      x: src[0] + right[0] * vx * a, y, z: src[2] + right[2] * vx * a, w: 0.06, h: 0.06, rot: a * (8 + i) + i });
  }
};
/** sawdust: a fine stream from the saw teeth, drifting down to the floor */
const sawdust = (out: Stage, t: number, src: V3, y0: number) => {
  for (let i = 0; i < 9; i++) {
    const ph = (t * 1.6 + i / 9) % 1, y = src[1] - ph * (src[1] - y0), x = src[0] + (hh(i, 91) - 0.5) * 0.12 * ph + 0.05 * Math.sin(t * 3 + i), z = src[2] + (hh(i, 92) - 0.5) * 0.12 * ph;
    out.fx.push({ key: "sawdust", cw: 32, ch: 32, draw: (pp) => { const g = pp.g; g.fillStyle = "#f2dca4"; g.beginPath(); g.arc(16, 16, 12, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = "rgba(36,23,38,.6)"; g.stroke(); }, x, y, z, w: 0.035, h: 0.035 });
  }
  out.fx.push({ key: "sawpile", cw: 128, ch: 64, flat: true, soft: true, draw: (pp) => { const g = pp.g; g.fillStyle = "rgba(240,214,160,.95)"; g.beginPath(); g.ellipse(64, 32, 60, 28, 0, 0, 7); g.fill(); }, x: src[0], y: y0 + 0.02, z: src[2], w: 0.5, h: 0.3 });
};
/** a water drop falling from a belly point to the surface below (floor or water), a tiny splash ring where it lands */
const drip = (out: Stage, t: number, src: V3, y0: number, seed: number, period = 0.9) => {
  const ph = (t / period + hh(seed, 41)) % 1, hang = 0.35;
  const fall = Math.max(0, ph - hang) * period, y = src[1] - 0.5 * 9.8 * fall * fall;
  const drop = (x: number, yy: number, z: number, s: number) => out.fx.push({ key: "drip", cw: 64, ch: 96, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(44, 36, 56, 52, 56, 66); g.bezierCurveTo(56, 86, 8, 86, 8, 66); g.bezierCurveTo(8, 52, 20, 36, 32, 6); g.closePath(); g.fillStyle = "#bfe6f2"; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(24, 60, 6, 9, 0, 0, 7); g.fill(); },
    x, y: yy, z, w: 0.045 * s, h: 0.068 * s });
  if (y > y0) drop(src[0], ph < hang ? src[1] - 0.03 * (ph / hang) : y, src[2], ph < hang ? 0.5 + ph / hang * 0.5 : 1);
  else { const age = (y0 - y) / 6; if (age < 0.25) ring(out, [src[0], y0 + 0.01, src[2]], age / 0.25, 0.3); }
};
/** a flat ripple ring growing on a surface (u 0..1) */
const ring = (out: Stage, p: V3, u: number, size: number) => {
  const a = q(1 - u, 8); if (a <= 0) return;
  out.fx.push({ key: `ring|${a}`, cw: 128, ch: 128, flat: true, soft: true, draw: (pp) => { const g = pp.g; g.strokeStyle = `rgba(240,250,250,${a})`; g.lineWidth = 8; g.beginPath(); g.ellipse(64, 64, 54, 54, 0, 0, 7); g.stroke(); }, x: p[0], y: p[1], z: p[2], w: size * (0.3 + u), h: size * (0.3 + u) });
};
/** bubbles rising from src toward the surface y1 (underwater), wobbling */
const bubbles = (out: Stage, t: number, src: V3, y1: number, n: number, rate = 0.8, spread = 0.2) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * rate + i / n + hh(i, 31) * 0.3) % 1, y = src[1] + ph * (y1 - src[1]); if (y > y1 - 0.05) continue;
    const s = 0.05 + 0.07 * hh(i, 32) + 0.04 * ph;
    out.fx.push({ key: "bubble", cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fillStyle = "rgba(220,250,250,.35)"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#eafcff"; g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(22, 22, 7, 5, -0.6, 0, 7); g.fill(); },
      x: src[0] + (hh(i, 33) - 0.5) * spread + 0.06 * Math.sin(t * 5 + i * 2), y, z: src[2] + (hh(i, 34) - 0.5) * spread, w: s, h: s });
  }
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
/** steam wisps rising off the bath water */
const steam = (out: Stage, t: number, c: V3, r0: number) => {
  for (let i = 0; i < 6; i++) { const ph = (t * 0.35 + i / 6) % 1, a = (i / 6) * Math.PI * 2 + 0.5, al = q(Math.min(1, ph * 4) * (1 - ph) * 0.8, 10); if (al <= 0) continue;
    out.fx.push({ key: `steam|${al}`, cw: 128, ch: 128, soft: true, draw: (pp) => { const g = pp.g, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, `rgba(255,255,255,${0.7 * al})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
      x: c[0] + Math.cos(a) * r0 * 0.6 + 0.05 * Math.sin(t + i), y: c[1] + ph * 0.7, z: c[2] + Math.sin(a) * r0 * 0.5, w: 0.25 + ph * 0.3, h: 0.25 + ph * 0.3 }); }
};
/** the drain swirl at the plug hole: a flat spiral spinning on the surface above the hole */
const swirl = (out: Stage, t: number, c: V3, s: number) => {
  const k = Math.round((t * 6) % 8);
  out.fx.push({ key: `swirl|${k}`, cw: 128, ch: 128, flat: true, soft: true, rot: 0, draw: (pp) => { const g = pp.g; g.translate(64, 64); g.rotate(-k * Math.PI / 4); g.strokeStyle = "rgba(244,252,255,.9)"; g.lineWidth = 6; g.lineCap = "round";
    for (let a0 = 0; a0 < 3; a0++) { g.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, a = a0 * 2.1 + u * 4.5, rr = 56 * (1 - u * 0.85); if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
    g.fillStyle = "rgba(40,60,70,.8)"; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); }, x: c[0], y: c[1], z: c[2], w: s, h: s });
};
/** a bold up-arrow (line 13: what holds the boat up), length L m standing at p, colour by what pushes */
const arrow = (out: Stage, p: V3, L: number, al: number, col: string) => {
  const a = q(al, 8); if (a <= 0 || L < 0.1) return;
  out.fx.push({ key: `arrow|${col}|${a}`, cw: 96, ch: 256, soft: true, draw: (pp) => { const g = pp.g; g.globalAlpha = a; g.beginPath(); g.moveTo(48, 6); g.lineTo(88, 70); g.lineTo(62, 70); g.lineTo(62, 250); g.lineTo(34, 250); g.lineTo(34, 70); g.lineTo(8, 70); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke(); },
    x: p[0], y: p[1] + L / 2, z: p[2], w: L * 0.38, h: L });
};
/** a sinking hammer (the diver loses it) */
const sinkHammer = (out: Stage, p: V3, age: number, floor: number) => {
  if (age < 0) return; const y = Math.max(floor + 0.1, p[1] - 0.6 * age - 0.4 * age * age);
  out.fx.push({ key: "hammerFx", cw: 128, ch: 128, draw: (pp) => { const g = pp.g; g.lineCap = "round"; g.strokeStyle = KK; g.lineWidth = 16; g.beginPath(); g.moveTo(30, 110); g.lineTo(80, 30); g.stroke(); g.strokeStyle = "#a8763e"; g.lineWidth = 8; g.stroke();
    g.save(); g.translate(82, 28); g.rotate(-1.0); g.fillStyle = "#6a7078"; g.fillRect(-34, -14, 68, 28); g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(-34, -14, 68, 28); g.restore(); },
    x: p[0] + 0.1 * age, y, z: p[2], w: 0.45, h: 0.45, rot: Math.min(2.4, age * 1.8) });
};
/** fish drifting past (underwater) */
const fish = (out: Stage, t: number, c: V3, i: number) => {
  const x = c[0] + ((t * (0.6 + 0.3 * hh(i, 61)) + hh(i, 62) * 20) % 20) - 10, y = c[1] + 0.2 * Math.sin(t * 1.5 + i), z = c[2];
  out.fx.push({ key: `fish|${i % 2}`, cw: 128, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(56, 32, 40, 16, 0, 0, 7); g.moveTo(96, 32); g.lineTo(122, 14); g.lineTo(122, 50); g.closePath(); g.fillStyle = i % 2 ? "#d8a040" : "#8a9a8a"; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); g.fillStyle = KK; g.beginPath(); g.arc(30, 28, 4, 0, 7); g.fill(); },
    x, y, z, w: 0.36, h: 0.18, rot: 0 });
};

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const f = Math.round(t * FPS), setName = s.set(f);
  const right: V3 = [cam.right.x, cam.right.y, cam.right.z];
  const bp = boatPose(id, t), lvl = pitLevel(id, t);
  /** boat-local -> set-local dock point (boat yaw is 0 everywhere; rolls are tiny) */
  const B = (x: number, y: number, z: number): V3 => Dk(bp.x + x, bp.y + y, bp.z + z);
  /** drips off the belly while it hangs above the floor / water */
  const bellyDrips = (n: number, below: number) => { for (let i = 0; i < Math.min(n, BELLY.length); i++) { const [x, y, z] = BELLY[i]; const w = B(x, y, z); if (w[1] > below + 0.2) drip(out, t, w, below, i, 0.7 + hh(i, 7) * 0.6); } };
  switch (id) {
    case 1: { // hook: diggers on the half-dug pit, the minister shocked, Huang directing with his rod; the boat waits on the lake
      if (f < F_HOOK_C) {
        const y = digY(1, t) ?? FLOOR_Y;
        P.diggers.forEach((d, i) => digger(cam, t, out, WK[i], [d[0], y, d[2]], i % 2 ? [1, 0, 0.2] : [-1, 0, -0.3], i));
        p({ who: HUANG, at: P.huangHook, expr: "smile_closed", pose: "rod", look: -0.85, k: 0 });
        p({ who: MIN, at: P.bossHook, expr: "shock", pose: "point", k: wig(0.5), look: -0.6 });
        p({ who: WK[5], at: Dk(17.5, GROUND_Y, 7.4), expr: "stern", pose: "basket", look: 0.5 });
        p({ who: WK[6], at: Dk(1.5, GROUND_Y, 7.3), expr: "neutral", pose: "basket", look: -0.4 });
        p({ who: WK[7], at: Dk(-12, GROUND_Y, -7.3), expr: "smile", pose: "basket", look: 0.4 });
        if (f >= F_HOOK_B) { hauler(cam, t, out, WK[8], Dk(MOOR_X + 24, GROUND_Y - 1.0 + 0.75, -6.6), [-1, 0, 0], "pull", wig(0.8), undefined, false); }
      } else { // flash-forward under the belly: the boat sits on its beams, two carpenters walk under it
        P.carpWalk.forEach((c, i) => p({ who: WK[2 + i], at: [c[0] + (i ? -1 : 1) * 0.6 * (t - 3), c[1], c[2]], expr: i ? "grin" : "smile", pose: i ? "mallet" : undefined, k: wig(1.2), look: i ? 0.4 : -0.5 }));
        bellyDrips(16, FLOOR_Y);
      }
      void T_BIG0; void T_AIR0; void F_HOOK_B;
      break;
    }
    case 2: break; // the fleet on the lake (no faces)
    case 3: { // under the lake: bubbles out of the rotten seams, a fish or two, weed
      for (const [side, x0, x1, a0, a1] of ROT) { const x = (x0 + x1) / 2, y = side ? (a0 + a1) / 2 : bottomY(x); const z = side ? side * (hullZ(x, y).z + 0.05) : (a0 + a1) / 2;
        bubbles(out, t, atSet("under", x, y - 1.6, z), -0.05, 4, 0.55, 0.3); }
      for (let i = 0; i < 4; i++) fish(out, t, atSet("under", -2 + i * 3, -4.2 - i * 0.4, -3 - i * 1.6), i);
      void T_ROT; break;
    }
    case 4: { // the carpenter in his skiff tapping the hull at the waterline: "how?"
      const tap = t < T_NEVER ? (t * 1.4) % 1 : 0;
      p({ who: WK[1], at: [P.skiff[0], P.skiff[1] + 0.25, P.skiff[2]], expr: at(t, T_FIX, "neutral", at(t, T_NEVER, "nervous", "shock")), pose: t < T_NEVER ? "mallet" : "point", k: tap < 0.5 ? tap * 2 : 2 - tap * 2, look: 0.7, noBlob: true });
      if (t < T_NEVER) { const hit = Math.floor(t * 1.4) / 1.4 + 0.5 / 1.4; if (t - hit > 0 && t - hit < 0.3) ring(out, Dk(P.skiff[0] - 0.5, LAKE_Y + 0.02, P.skiff[2] + 2.4), (t - hit) / 0.3, 0.8); }
      ring(out, Dk(P.skiff[0], LAKE_Y + 0.01, P.skiff[2]), (t * 0.5) % 1, 3.4);
      void T_HOW; break;
    }
    case 5: { // the court argues; the red official shouts "Send divers!"; then the diver gag under the lake
      if (setName === "court") {
        p({ who: CT[0], at: P.courtRed, expr: at(t, T_SEND, "stern", "shock"), pose: t > T_SEND - 0.1 ? "point" : "tablet", k: wig(0.6), look: 0.5 });
        p({ who: CT[1], at: P.courtBlue, expr: at(t, T_SEND, "laugh", "stern"), pose: "tablet", look: -0.6 });
        p({ who: CT[2], at: P.courtGreen, expr: "stern", pose: "fist", k: wig(1.4), look: 0.4 });
        p({ who: CT[3], at: P.courtPurple, expr: "nervous", pose: "tablet", look: -0.4 });
        for (const x of [-5.5, 5.5]) smoke(out, t, atSet("court", x, 1.75, -3.2), 6, 0.4, 0.5);
      } else {
        const lost = t > T_GOOD, up = Math.max(0, t - T_LUCK - 0.1), dv: V3 = [P.diver[0], P.diver[1] + 2.6 * up * up, P.diver[2]];
        p({ who: DIVER, at: dv, expr: at(t, T_GOOD, at(t, T_HAMMERS, "neutral", "nervous"), "shock"), pose: lost ? "cord" : "hammer", k: lost ? 1 : wig(0.7), look: 0.5, noBlob: true });
        bubbles(out, t, [dv[0] + 0.05, dv[1] + 1.55, dv[2] + 0.1], -0.05, 7, 1.1, 0.08);
        sinkHammer(out, [dv[0] + 0.45, P.diver[1] + 1.35, P.diver[2] + 0.1], t - T_GOOD, -6.5);
        for (let i = 0; i < 3; i++) fish(out, t, atSet("under", -3 + i * 2, -4.6 + i * 0.6, -6 - i), i + 2);
      }
      void T_COURT; void T_DIVERS; void F_DIVER; void T_WITH4; break;
    }
    case 6: // Huang, the quiet one; the court still arguing behind him
      p({ who: HUANG, at: P.courtHuang, expr: at(t, T_IDEA, at(t, T_QUIET, "neutral", "smile_closed"), "smile"), pose: t > T_IDEA - 0.15 ? "signal" : "chin", k: wig(1.0), look: at(t, T_IDEA, "neutral", "neutral") === "neutral" && t < T_HUANG ? -0.7 : 0.6 });
      p({ who: CT[0], at: P.courtRed, expr: "shock", pose: "point", k: wig(0.5), look: 0.5 });
      p({ who: CT[1], at: P.courtBlue, expr: "stern", pose: "fist", k: wig(1.3), look: -0.6 });
      p({ who: CT[2], at: P.courtGreen, expr: "laugh", pose: "tablet", look: 0.4 });
      break;
    case 7: { // the dig, time-lapse: diggers on the dropping earth, carriers on the rim, Huang marking out with his rod
      const y = digY(7, t);
      if (y !== null) for (let i = 0; i < 8; i++) { const x = -18 + i * 5.2, z = (i % 3 - 1) * 3.4; digger(cam, t, out, WK[i % 10], Dk(x, y, z), i % 2 ? [1, 0, 0.3] : [-1, 0, -0.2], i); }
      p({ who: HUANG, at: P.huangRim, expr: "smile", pose: t > T_DIG6 + 0.4 ? "rod" : "point", k: wig(0.4), look: -0.6 });
      p({ who: WK[8], at: Dk(16, GROUND_Y, 7.2), expr: "stern", pose: "basket", look: 0.3 }); p({ who: WK[9], at: Dk(-6, GROUND_Y, 7.4), expr: "neutral", pose: "basket", look: -0.3 });
      break;
    }
    case 8: { // posts and beams: the peg is driven home (chips), a beam is sawn on trestles (sawdust), Huang checks
      const ks = (t * 1.3) % 1, strike = ks < 0.75 ? 0 : (ks - 0.75) / 0.25;
      p({ who: WK[3], at: P.carpPeg, expr: "stern", pose: "mallet", k: strike, look: 0.6 });
      const hitT = Math.floor(t * 1.3) / 1.3 + 0.99 / 1.3 - 1 / 1.3; chips(out, Dk(0.25, BEAM_TOP - 0.32, -1.66), t - hitT, right, FLOOR_Y);
      p({ who: WK[4], at: P.carpSaw, expr: "stern", pose: "saw", k: wig(1.6), look: 0.3 });
      { const sv = 0.3 * Math.sin(wig(1.6) * 6.2832); sawdust(out, t, Dk(P.carpSaw[0] + 0.62 + sv * 0.1, FLOOR_Y + 0.62, P.carpSaw[2] + 0.05), FLOOR_Y); }
      p({ who: HUANG, at: P.huangPosts, expr: at(t, T_HEAVY, "neutral", "smile"), pose: "rod", look: 0.7 });
      void T_ROWS; break;
    }
    case 9: { // open the gate: two men heave the windlass, Huang signals; the lake pours in (spray where it lands)
      P.windlass.forEach((w, i) => hauler(cam, t, out, WK[i], w, [0, 0, 1], "pull", wig(0.9) + i * 0.4, Dk(GATE_X, GROUND_Y + 0.85, -CHAN_Z - 1.8 + (i ? 1.0 : -1.0)), true));
      p({ who: HUANG, at: P.huangGate, expr: at(t, T_POUR, "stern", "grin"), pose: t < T_POUR ? "signal" : "hips", k: wig(1.2), look: -0.4 });
      const head = LAKE_Y - lvl; if (gateK(9, t) > 0.05 && head > 0.3) for (let i = 0; i < 4; i++) spray(out, t + i * 0.13, Dk(-PIT_X + 1.6 + 0.3 * i, lvl + 0.05, (i - 1.5) * 2.0), 5, 1.6 * Math.min(1, head / 2));
      void T_OPEN8; break;
    }
    case 10: { // the boat is towed in by men on both rims, walking ahead of the bow; close the gate (the planks drop with a splash)
      const bow = B(HALF_L - 1.5, 2.9, 0);
      [-1, 1].forEach((side) => [0, 1].forEach((i) => { const x = Math.min(bow[0] + 7 + i * 3.2, 19), pos = Dk(x, GROUND_Y, side * (7.0 + 0.1 * i));
        hauler(cam, t, out, WK[i + (side > 0 ? 0 : 2)], pos, [1, 0, -side * 0.15], "pull", wig(0.9) + i * 0.3 + side, i ? undefined : [bow[0], bow[1], bow[2] + side * 1.2], true); }));
      if (t > T_CLOSE) { const a = t - T_GATE; if (a > 0 && a < 0.6) for (let i = 0; i < 5; i++) spray(out, t, Dk(GATE_X + 0.3, LAKE_Y + 0.05, (i - 2) * 1.6), 4, 1.3); }
      p({ who: HUANG, at: Dk(-20.5, GROUND_Y, -6.6), expr: at(t, T_CLOSE, "smile", "stern"), pose: t > T_CLOSE - 0.2 ? "signal" : "hips", k: wig(1.2), look: -0.6 });
      void T_FLOATS9; break;
    }
    case 11: case 12: { // pumps (crews treading on both stations), water spilling at each outlet; the settle; the PLEASE SUBSCRIBE plank
      const on = pumpOn(id, t), wet = lvl > FLOOR_Y + 0.25;
      const bobK = (i: number) => (on > 0.05 ? 0.035 * Math.abs(Math.sin(t * 5.2 + i * 1.7)) : 0);
      PUMPS.forEach((pm, j) => pm.crew.forEach((c, i) => { const who = WK[(j * 2 + i) % 10]; const pc: V3 = Dk(c[0], c[1] + bobK(i + j * 2), c[2]);
        p({ who, at: pc, expr: on > 0.3 ? (i ? "stern" : "grin") : "neutral", pose: "bar", look: -0.2 + 0.4 * i, scale: 1 });
        if (on > 0.3) sweat(out, t, [pc[0] - 0.03, pc[1] + 1.78, pc[2]], who.i); }));
      if (on > 0.05 && wet) for (const pm of PUMPS) { spray(out, t, Dk(pm.chute[0], pm.chute[1] + 0.12, pm.chute[2]), 5, 0.9 * on); for (let i = 0; i < 3; i++) drip(out, t + i * 0.2, Dk(pm.outlet[0], pm.outlet[1] - 0.05, pm.outlet[2] + (i - 1) * 0.1), pm.outlet[1] - 0.6, 90 + i, 0.4); }
      if (id === 11) p({ who: HUANG, at: Dk(-7.5, GROUND_Y, -7.1), expr: at(t, T_PUMP, "smile", "grin"), pose: t > T_PUMP ? "point" : "hips", k: wig(0.6), look: 0.6 });
      if (id === 12) {
        // the hull drips as it comes out of the water; once it sits, the belly drips onto the falling water / floor
        if (bp.y + 0.3 > lvl) bellyDrips(18, Math.max(lvl, FLOOR_Y));
        for (const x of [-12, -6, 0, 6, 12]) { const w = B(x, 1.0, (hullZ(x, 1.0).z + 0.02)); if (w[1] > lvl + 0.15) drip(out, t, w, lvl, 200 + x, 0.6); }
        const pk = plankAt(t), up = pk.up > 0.01 && pk.drop < 0.2;
        P.plankMen.forEach((m, j) => p({ who: WK[6 + j], at: m, expr: up ? "grin" : pk.drop > 0 ? "shock" : "smile", pose: up ? "banner" : undefined, look: j ? -0.5 : 0.5 }));
        void T_SETTLES; void T_HOLD0;
      }
      void T_TURN; break;
    }
    case 13: { // hanging in the air: carpenters walk underneath (one carries the new plank), one fits a plank, one saws; drips
      const walk = (t - T_CARP + 0.6);
      p({ who: WK[2], at: Dk(-6 + Math.max(0, walk) * 0.9, FLOOR_Y, -0.5), expr: "smile", pose: "basket", look: 0.6 });
      p({ who: WK[3], at: Dk(6 - Math.max(0, walk) * 0.8, FLOOR_Y, 0.4), expr: "grin", look: -0.6 });
      const ks = (t * 1.3) % 1, strike = ks < 0.75 ? 0 : (ks - 0.75) / 0.25;
      p({ who: WK[4], at: Dk(0.0, FLOOR_Y, 2.4), expr: "stern", pose: "mallet", k: strike, look: -0.4 });
      { const hitT = Math.floor(t * 1.3) / 1.3; chips(out, B(0.0, 0.3, 2.55), t - hitT, right, FLOOR_Y); }
      p({ who: WK[5], at: Dk(-3.8, FLOOR_Y, -3.2), expr: "stern", pose: "saw", k: wig(1.6), look: 0.3 });
      sawdust(out, t, Dk(-3.8 + 0.62, FLOOR_Y + 0.62, -3.15), FLOOR_Y);
      bellyDrips(22, FLOOR_Y);
      break;
    }
    case 14: { // why: up-arrows (blue = the water) under the hull while it floats; as the water goes the beams take over (orange)
      const fl = lvl - BEAM_TOP - 1.6, wa = clamp01(fl / 0.4 + 0.2), ba = clamp01(-fl / 0.2);
      for (const x of [-9, -3, 3, 9]) { arrow(out, B(x, -1.15, 0), 1.0, wa, "#5ac8f0"); }
      for (const x of [-9, -3, 3, 9]) arrow(out, Dk(x, BEAM_TOP - 1.0, 0.2), 0.9, ba * (t > T_CATCH - 0.2 ? 1 : 0.6), "#ff8a2a");
      p({ who: HUANG, at: Dk(19.5, GROUND_Y, -7.4), expr: at(t, T_CATCH, "smile", "grin"), pose: t > T_TAKE ? "point" : "hips", k: wig(0.5), look: -0.7 });
      if (bp.y + 0.3 > lvl) bellyDrips(10, Math.max(lvl, FLOOR_Y));
      void T_HOLDS; break;
    }
    case 15: { // the bath: the child yanks the plug cord; the drain swirls at the hole; steam off the water
      const u = plugOut(t), lv = bathLevel(t), base = atSet("bath", 0, 0, -0.15);
      p({ who: KID, at: P.kid, expr: at(t, T_PULLING, "smile", at(t, T_HAND, "grin", "laugh")), pose: "cord", k: u, look: 0.2, scale: 0.82 });
      const sk = 0.82 * sOf(KID), hd = cardPt(cam, P.kid, bodyToCard(sk, handsOf("cord", u).R), 1);
      const plug: V3 = [base[0], base[1] + 0.07 + u * Math.max(0, lv - 0.04) + u * 0.35, base[2]];
      strip(out, [hd[0], hd[1] - 0.03, hd[2]], plug, 0.018, "rope");
      if (u > 0.5 && lv > 0.07) swirl(out, t, [base[0], base[1] + lv + 0.012, base[2]], 0.3 + 0.2 * (1 - lv / 0.5));
      if (lv > 0.08) steam(out, t, [base[0], base[1] + lv, base[2]], TUB_R);
      void toyY; void T_TOY_; break;
    }
    case 16: { // the lake back in and out it floats: Huang cheers on the channel rim, men haul it out from the embankment
      p({ who: HUANG, at: Dk(-24.5, GROUND_Y, -5.9), expr: at(t, T_OUT, "smile", "grin"), pose: t > T_FLOATS15 - 0.3 ? "cheer" : "hips", k: wig(1.3), look: 0.5 });
      const bow = B(HALF_L - 1, 2.8, 0);
      [Dk(-36, GROUND_Y - 1.0 + 0.75, -6.6), Dk(-39.5, GROUND_Y - 1.0 + 0.75, -6.6)].forEach((h, i) => hauler(cam, t, out, WK[i], h, [-1, 0, 0], "pull", wig(0.9) + i * 0.4, i ? undefined : [bow[0] - 2 * 0, bow[1], bow[2] - 0.8], true));
      if (gateK(16, t) > 0.05 && LAKE_Y - lvl > 0.3) for (let i = 0; i < 4; i++) spray(out, t + i * 0.13, Dk(-PIT_X + 1.6, lvl + 0.05, (i - 1.5) * 2.0), 5, 1.4);
      void T_LET; break;
    }
    case 17: { // the garage: workers cheer as the roof goes on
      p({ who: HUANG, at: Dk(26, GROUND_Y, -8.4), expr: at(t, T_GARAGE, "smile", "grin"), pose: t > T_GARAGE - 0.2 ? "cheer" : "rod", k: wig(1.3), look: -0.7 });
      p({ who: WK[1], at: Dk(28.5, GROUND_Y, -10.6), expr: "grin", pose: "cheer", k: wig(1.1), look: -0.5 }); p({ who: WK[3], at: Dk(23.6, GROUND_Y, -10.8), expr: "laugh", pose: "basket", look: -0.4 });
      void T_ROOF; break;
    }
    case 18: // ending: Huang at the rim under his roof, the boat behind
      p({ who: HUANG, at: P.huangEnd, expr: at(t, T_GENIUS + 1.0, "smile_closed", "smile"), pose: "hips", look: 0.7 });
      p({ who: WK[2], at: Dk(-10.5, GROUND_Y, -7.6), expr: "grin", pose: "basket", look: 0.4 });
      break;
  }
  void T_TAKE; void SILL_Y; void T_SETTLES; void T_CARP;
  return out;
};
const T_TOY_ = 0;
/** pump outlets / crews (set by world.ts once the pumps are built, in set-local coordinates) */
export const PUMPS: { crew: V3[]; outlet: V3; chute: V3 }[] = [];
export { FPS };
void bodySide; void fxShadow; void fxContact; void smooth; void LIGHTS;
