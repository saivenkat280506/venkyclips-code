// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, rigHaul, haulPose, haulToCard, haulBrow, HaulMode, toonHeight, rigS, bodyToCard, axeHead, drawAxe, handsOf, GAO_LOOK, GUO_LOOK, GUO_BARE, BOSS_LOOK, OFF_LOOK, SHEN_LOOK, workerLook } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, P, Dy, storyT, axeK, CHOPS, flowAt, sillAt, gapW, pieceY, landT, giantAt, doorAt, STACK_Z, PLUG_R, PIECE_LEN, GIANT_LEN, RIVER_Y, POND_Y, TRIPOD, CUT_MARKS, GIANT_HOME,
  T_SHAKES, T_TOO, T_NEVER, T_IDEA4, T_THREE4, T_LAUGH, T_TEASPOONS, T_LITTLE, T_GUO6, T_ANYWAY, T_SPLASH, T_ROLL0, T_HOLE, T_BIGGER, T_LOSES, T_JOB, T_BOSS, T_WHAT8, T_FIRST,
  T_NOW10, T_TRICKLE, T_CLOSED, T_WROTE, T_WOULD, T_DROWN, T_BURST, T_GAO3, T_CREWS, T_SECOND, T_DRY, T_SCHOLAR, T_HOLD0, F_FARM1, at as atSet } from "./story";
import { Water } from "./water";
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
const GAO: Who = { i: 1, o: MATH, okey: "gao", rig: GAO_LOOK }, GUO: Who = { i: 2, o: CHIEF, okey: "guo", rig: GUO_LOOK }, GUOB: Who = { i: 2, o: CHIEF, okey: "guoB", rig: GUO_BARE };
const BOSS: Who = { i: 3, o: MATH, okey: "boss", rig: BOSS_LOOK }, SHEN: Who = { i: 4, o: MATH, okey: "shen", rig: SHEN_LOOK };
const OFF: Who[] = [0, 1].map((v) => ({ i: 5 + v, o: MATH, okey: `off${v}`, rig: OFF_LOOK(v) }));
const WK: Who[] = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => ({ i: 10 + v, o: crew(v), okey: `wk${v}`, rig: workerLook(v) }));
const FARMER: Who = { i: 30, o: crew(1), okey: "farmer", rig: { c: "#5a6a8a", kind: "jacket", hat: "wrap", hatCol: "#c8b890", sash: "#2a2a30", trim: "#e2dccb", skin: "#e6b07c" } };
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
/** Gao's axe as its own camera-facing card just in front of his rig card (it reaches well past the 600 x 1000 card) */
const axeFx = (out: Stage, cam: CamInfo, at: V3, gs: number, k: number) => {
  const { L, R } = handsOf("chop", Math.round(k * 60) / 60), dx = R[0] - L[0], dy = R[1] - L[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const sd = -uy > 0 ? 1 : -1, bs = -sd, head = l + 30 + 240, len = head + 130, half = len / 2 + 10;
  const S: [number, number] = [L[0] - ux * 30, L[1] - uy * 30], C: [number, number] = [S[0] + ux * len / 2, S[1] + uy * len / 2];
  const c = cardPt(cam, at, bodyToCard(gs, C)), toCam = [cam.pos.x - c[0], cam.pos.y - c[1], cam.pos.z - c[2]], tl = Math.hypot(...toCam) || 1;
  const key = `axe|${bs}|${Math.round(len / 4)}`, q = 512 / (2 * half);
  out.fx.push({ key, cw: 512, ch: 512, draw: (pp) => drawAxe(pp.g as CanvasRenderingContext2D, len, head, bs, q, 256 - (len / 2) * q, 256),
    x: c[0] + (toCam[0] / tl) * 0.08, y: c[1] + (toCam[1] / tl) * 0.08, z: c[2] + (toCam[2] / tl) * 0.08, w: 2 * half * gs * SU, h: 2 * half * gs * SU, rot: Math.atan2(-uy, ux) });
};
/** wood chips flying off the axe head at a hit (ballistic from the bite point) */
const chips = (out: Stage, src: V3, age: number, right: V3) => {
  if (age < 0 || age > 0.7) return;
  for (let i = 0; i < 9; i++) {
    const vx = (h3(i, 71) - 0.3) * 4.2, vy = 2.2 + h3(i, 72) * 3.4, vz = (h3(i, 73) - 0.5) * 2;
    const x = src[0] + right[0] * vx * age + vz * 0.3 * age, y = src[1] + vy * age - 4.9 * age * age, z = src[2] + right[2] * vx * age + vz * age;
    const v = i % 3;
    out.fx.push({ key: `chip|${v}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.moveTo(8, 30 + v * 4); g.lineTo(52, 14); g.lineTo(56, 34); g.lineTo(14, 52 - v * 4); g.closePath(); g.fillStyle = ["#d9bf72", "#b48a56", "#e8d49a"][v]; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
      x, y, z, w: 0.09, h: 0.09, rot: age * (8 + i) + i });
  }
};
/** mud clods + spray where the gap lips fall in */
const clods = (out: Stage, src: V3, age: number) => {
  if (age < 0 || age > 1.1) return;
  for (let i = 0; i < 12; i++) {
    const vx = (h3(i, 81) - 0.5) * 3, vy = 1 + h3(i, 82) * 3, vz = (h3(i, 83) - 0.2) * 3, a = age;
    const y = src[1] + vy * a - 4.9 * a * a; if (y < POND_Y - 0.3) continue;
    out.fx.push({ key: `clod|${i % 3}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(32, 32, 22 - (i % 3) * 4, 16, 0.4, 0, 7); g.fillStyle = ["#8a6a40", "#a07a4a", "#6e5434"][i % 3]; g.fill(); g.lineWidth = 6; g.strokeStyle = KK; g.stroke(); },
      x: src[0] + vx * a, y, z: src[2] + vz * a, w: 0.35, h: 0.35, rot: a * 5 + i });
  }
};
/** the torrent's foam: puffs along the overfall at the stack and a boil where the jet slams into the flood, scaled by the flow */
const torrentFx = (out: Stage, id: number, t: number) => {
  const T = storyT(id, t), flow = flowAt(id, T), s = sillAt(id, T), gw = gapW(id, T);
  if (flow <= 0.005) return;
  { const z = STACK_Z + 4.3, hw = Water.half(z, gw, flow); // one foam band where the sheet hits the pool
    out.fx.push({ key: "foamband", cw: 512, ch: 64, soft: true, flat: true, draw: (pp) => { const g = pp.g; g.fillStyle = "rgba(246,238,216,.9)"; g.beginPath(); g.moveTo(0, 32);
      for (let x = 0; x <= 512; x += 32) g.quadraticCurveTo(x + 16, 4, x + 32, 20); for (let x = 512; x >= 0; x -= 32) g.quadraticCurveTo(x - 16, 60, x - 32, 44); g.fill(); },
      x: 0, y: POND_Y + 0.08, z: z + 0.6, w: hw * 2.1, h: 1.2 + 1.6 * Math.min(1, flow) }); }
  if (flow < 0.3) for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.6 * Water.half(STACK_Z, gw, flow), z0 = STACK_Z + 0.9; // trickle threads down the stack face
    strip(out, Dy(x, s + 0.05, z0 - 0.2), Dy(x + 0.05, POND_Y + 0.05, z0 + 2.2), 0.12 + flow * 0.6, "trickle"); }
};
/** splashes along a piece (or the giant) as it breaks the water: n crowns spread over its length */
const lineSplash = (out: Stage, cx: number, z: number, y: number, len: number, age: number, n: number, size: number) => {
  for (let i = 0; i < n; i++) splash(out, Dy(cx - len / 2 + (len * (i + 0.5)) / n, y, z + (h3(i, 97) - 0.5) * 1.2), age - h3(i, 98) * 0.12, size * (0.8 + 0.4 * h3(i, 99)));
};
/** hauler: a side-view card leaning on a rope / pushing, facing dir; ropes from the hands to `to`; sweat on the brow */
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
  return hand;
};
const dirTo = (a: V3, b: V3): V3 => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, 0, dz / l]; };
/** the futou hat knocked off Guo's head (drawn), flying from his head point */
const flyHat = (out: Stage, head: V3, age: number) => {
  if (age < 0 || age > 1.6) return;
  const x = head[0] + 1.4 * age, y = head[1] + 1.6 * age - 4.9 * age * age * 0.6, z = head[2] + 0.4 * age; if (y < head[1] - 1.7) return;
  out.fx.push({ key: "futou", cw: 256, ch: 128, draw: (pp) => { const g = pp.g; g.lineJoin = "round"; g.fillStyle = "#1c1a22"; g.strokeStyle = KK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(10, 60); g.lineTo(80, 56); g.lineTo(80, 70); g.lineTo(10, 72); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(246, 60); g.lineTo(176, 56); g.lineTo(176, 70); g.lineTo(246, 72); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(76, 110); g.quadraticCurveTo(70, 40, 128, 34); g.quadraticCurveTo(186, 40, 180, 110); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = "#f3c545"; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 96); g.quadraticCurveTo(128, 84, 176, 96); g.stroke(); },
    x, y, z, w: 0.6, h: 0.3, rot: age * 7 });
};
/** rain streaks in a box (storm), wind blowing toward +z through the doorway */
const rain = (out: Stage, t: number, c: V3, sx: number, sy: number, n: number) => {
  for (let i = 0; i < n; i++) { const ph = (t * 2.2 + h3(i, 101)) % 1, x = c[0] + (h3(i, 102) - 0.5) * sx, y = c[1] + sy * (1 - ph), z = c[2] + (h3(i, 103) - 0.5) * 2 + ph * 1.2;
    out.fx.push({ key: "rain", cw: 32, ch: 128, soft: true, draw: (pp) => { const g = pp.g; g.strokeStyle = "rgba(220,230,255,.75)"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(20, 6); g.lineTo(12, 122); g.stroke(); }, x, y, z, w: 0.03, h: 0.4, rot: -0.35 }); }
};
/** leaves / straw blown in through the door crack (source = the crack line, gust strength ~ the crack width) */
const leaves = (out: Stage, t: number, crack: V3, open: number) => {
  const n = Math.round(10 * Math.min(1, open * 2.2));
  for (let i = 0; i < n; i++) { const ph = (t * 1.1 + h3(i, 111)) % 1, x = crack[0] + (h3(i, 112) - 0.5) * 0.4 * open + ph * 0.6, y = crack[1] + (h3(i, 113) - 0.5) * 1.6 + Math.sin(ph * 6 + i) * 0.1, z = crack[2] + ph * 3.4;
    const v = i % 3; out.fx.push({ key: `leaf|${v}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(32, 32, 24, 11, 0.5, 0, 7); g.fillStyle = ["#7aa040", "#c8a040", "#a8c058"][v]; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); g.beginPath(); g.moveTo(12, 44); g.lineTo(52, 20); g.stroke(); },
      x, y, z, w: 0.12, h: 0.12, rot: ph * 9 + i }); }
};

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const setName = s.set(Math.round(t * FPS));
  const right: V3 = [cam.right.x, cam.right.y, cam.right.z];
  if (setName === "dyke") { torrentFx(out, id, t); smoke(out, t, Dy(-36.5, -4.5 + 0.6, 19.5), 6, 0.5, 0.7); }
  const L3 = landT(id);
  /** ropes from a tripod head down to a hanging piece's end (while it hangs or falls) */
  const pieceRopes = (i: number) => { const y = pieceY(id, i, storyT(id, t)); if (y === null) return; const land = L3[i];
    for (const sx of [-1, 1]) { const tp = TRIPOD[sx < 0 ? 0 : 1], end = Dy(sx * 7, y + PLUG_R * 0.9, STACK_Z);
      if (t < land - (i === 2 ? 0 : 0.5)) strip(out, [tp[0], tp[1] - 0.3, tp[2]], end, 0.06); } };
  switch (id) {
    case 1: { // hook: Gao on the giant plug, axe up; Guo below, shocked, pointing; the axe bites twice (chips at the head)
      const k = axeK(t), gs = sOf(GAO);
      p({ who: GAO, at: P.gaoHook, expr: t < CHOPS[0] + 0.1 ? "stern" : "smile_closed", pose: "chop", k, look: 0.7, mirror: false });
      p({ who: GUO, at: P.guoHook, expr: "shock", pose: "point", k: wig(0.5), look: 0.6 });
      for (const h of CHOPS) chips(out, cardPt(cam, P.gaoHook, bodyToCard(gs, axeHead(1)), 1, false), t - h, right);
      sweat(out, t, cardPt(cam, P.gaoHook, [50 * gs, 500 * gs]), 1);
      axeFx(out, cam, P.gaoHook, gs, k);
      hauler(cam, t, out, WK[0], Dy(-30, 0, 4.4), [-1, 0, 0], "pull", wig(0.8), Dy(-33.5, 1.2, 1.6), false);
      break;
    }
    case 2: { // the aerial: no faces; then the hamlet: a farmer on his roof waving for help
      if (setName === "farm") { p({ who: FARMER, at: atSet("farm", 5.4, -0.9 + 2.8 + 0.75, -11.6), expr: "shock", pose: "cheer", k: wig(1.6), look: 0.3, noBlob: true, scale: 1 });
        for (let i = 0; i < 0; i++) { const a = i * 1.05; puff(out, atSet("farm", -5.5 + Math.cos(a) * 3.4, -0.25, -9 + Math.sin(a) * 2.4), 0.9, 0.5 * Math.abs(Math.sin(t * 2 + i))); } }
      void T_DROWN; void T_BURST; void F_FARM1;
      break;
    }
    case 3: { // crews tie the giant plug: three haulers heave the bands tight, one ties on top; Gao watching, doubtful
      P.haul2.forEach((h, i) => hauler(cam, t, out, WK[1 + i], h, [0, 0, -1], "pull", wig(0.9) + i * 0.3, Dy(h[0] - 0.4, 2.0, 0.9)));
      p({ who: WK[4], at: P.tie2, expr: "stern", pose: "reach", k: wig(1.2), look: -0.5 });
      break;
    }
    case 4: { // Gao shakes his head by the breach; "never reach the bottom" looking down
      const shake = t > T_SHAKES - 0.1 && t < T_TOO ? 0.7 * Math.sin((t - T_SHAKES) * 2 * Math.PI * 1.7) : t >= T_NEVER ? -0.9 : -0.8;
      p({ who: GAO, at: P.gao3, expr: at(t, T_TOO, at(t, T_GAO3, "neutral", "stern"), "stern"), pose: t > T_TOO ? "point" : undefined, k: 0.5, look: shake });
      break;
    }
    case 5: // his idea: Gao at the giant plug, pointing at the thirds (red marks pop on "three")
      p({ who: GAO, at: P.gao4, expr: at(t, T_THREE4, "smile", "grin"), pose: t > T_IDEA4 ? "point" : undefined, k: wig(0.6), look: -0.7, mirror: true });
      hauler(cam, t, out, WK[2], Dy(-31, 0, 4.6), [-1, 0, 0], "pull", wig(0.7), Dy(-34, 1.0, 1.4), false);
      break;
    case 6: // the officials laugh; the red-robed one waves a spoon at "teaspoons"
      p({ who: GUO, at: P.pavGuo, expr: at(t, T_LAUGH, "smile", "laugh"), pose: "belly", k: wig(1.3), look: 0.4 });
      p({ who: OFF[1], at: P.pavOff1, expr: at(t, T_LAUGH, "grin", "laugh"), pose: "belly", k: wig(1.1), look: 0.2 });
      p({ who: OFF[0], at: P.pavOff2, expr: at(t, T_LITTLE, "grin", "laugh"), pose: t > T_TEASPOONS - 0.6 ? "spoon" : "belly", k: wig(1.5), look: -0.4 });
      break;
    case 7: { // Guo points; the pushers lever the giant plug off the crest with poles; it rolls into the river: splashes along its length
      p({ who: GUO, at: P.guo6, expr: at(t, T_ANYWAY, "stern", "smile_closed"), pose: "point", k: wig(0.4), look: 0.6 });
      const g = giantAt(t);
      P.push6.forEach((h, i) => { const tgt: V3 = Dy(h[0] + 0.3, g.p[1] + 0.3, g.p[2] + 0.9); if (t < T_ROLL0 + 0.35) hauler(cam, t, out, WK[i + 2], h, [0, 0, -1], "push", wig(1.1) + i * 0.3, tgt); else p({ who: WK[i + 2], at: h, expr: i === 1 ? "shock" : "neutral", look: -0.3, scale: 1 }); });
      lineSplash(out, g.p[0], -12.5, RIVER_Y, GIANT_LEN * 0.9, t - T_SPLASH, 9, 4.2);
      void T_GUO6; break;
    }
    case 8: { // carried off like a twig; then the hole tears wider: both lips slump in, clods and spray
      const g = giantAt(t);
      for (const sx of [-1, 1]) { clods(out, Dy(sx * 6.6, -0.5, 0.5), t - T_HOLE - 0.1); splash(out, Dy(sx * 6.4, POND_Y, 4.5), t - T_BIGGER, 2); }
      break;
    }
    case 9: { // Guo loses his job (his hat flies off); the boss asks
      const sacked = t > T_JOB - L, gh = Pv8(P.pavGuo8);
      p({ who: sacked ? GUOB : GUO, at: P.pavGuo8, expr: at(t, T_LOSES, "nervous", at(t, T_JOB, "shock", "pained")), look: 0.5 });
      flyHat(out, gh, t - T_JOB);
      p({ who: BOSS, at: P.pavBoss, expr: at(t, T_WHAT8, at(t, T_LOSES, "stern", "stern"), "neutral"), pose: t < T_BOSS ? "point" : "chin", k: 0.4, look: -0.5 });
      break;
    }
    case 10: case 11: case 12: { // the three pieces: ropes from the tripods, splashes where each breaks the water, the haulers
      for (let i = 0; i < 3; i++) {
        pieceRopes(i);
        const L0 = L3[i], fall = (id as number) === 14 ? 0.4 : 0.5, wy = Water.surf(STACK_Z, sillAt(id, storyT(id, L0 - fall * 0.3)), flowAt(id, L0 - 0.3));
        if (i < 2) lineSplash(out, 0, STACK_Z, wy, PIECE_LEN * 0.75, t - (L0 - fall * 0.25), 6, i ? 3.0 : 4.0);
        else if ((id as number) !== 14) clods(out, Dy(0, -0.8, STACK_Z + 0.8), t - L0);
      }
      if ((id as number) === 14) break;
      const hold = (i: number) => (pieceY(id, i, t) !== null && t < L3[i] - (i === 2 ? 0 : 0.5));
      const act = id === 10 ? 0 : id === 11 ? 1 : 2;
      if (id !== 12 || t < T_CLOSED - 1.2) {
        P.lowerW.forEach((h, j) => hauler(cam, t, out, WK[j], h, [1, 0, 0], hold(act) ? "lower" : "pull", wig(0.7) + j * 0.4, hold(act) ? [TRIPOD[0][0] - 0.2, TRIPOD[0][1] - 0.6, TRIPOD[0][2]] : undefined, hold(act)));
        P.lowerE.forEach((h, j) => hauler(cam, t, out, WK[2 + j], h, [-1, 0, 0], hold(act) ? "lower" : "pull", wig(0.8) + j * 0.3, hold(act) ? [TRIPOD[1][0] + 0.2, TRIPOD[1][1] - 0.6, TRIPOD[1][2]] : undefined, hold(act)));
      }
      if (id === 10) p({ who: GAO, at: P.gaoSig, expr: at(t, T_FIRST, "stern", at(t, L3[0] + 0.4, "stern", "smile")), pose: t < L3[0] ? "signal" : "hips", k: wig(1.2), look: 0.6 });
      if (id === 11) { // the PLEASE SUBSCRIBE banner (world.ts) is held up by two workers on the east shoulder
        p({ who: GAO, at: P.gaoSig, expr: at(t, T_NOW10, "stern", "smile_closed"), pose: t < L3[1] ? "signal" : "hips", k: wig(1.2), look: 0.6 });
        const up = t > T_HOLD0 - 0.6 && t < T_HOLD0 + 1.0;
        P.ban.forEach((b, j) => p({ who: WK[5 + j], at: b, expr: up ? "grin" : "smile", pose: up ? "banner" : undefined, look: j ? -0.4 : 0.4 }));
      }
      if (id === 12) {
        if (t > T_CLOSED - 1.2) { p({ who: GAO, at: P.gaoTop, expr: at(t, T_CLOSED, "smile", "grin"), pose: t > T_CLOSED ? "cheer" : "hips", k: wig(1.4), look: 0.3 });
          P.cheer.forEach((c, j) => p({ who: WK[1 + j * 2], at: c, expr: "grin", pose: "cheer", k: wig(1.3) + j * 0.5, look: j ? -0.6 : 0.6 })); }
        else p({ who: GAO, at: P.gaoSig, expr: at(t, T_DRY, "stern", "smile"), pose: "signal", k: wig(1.2), look: 0.6 });
        P.ban.forEach((b, j) => { if (t < T_CLOSED - 1.2) p({ who: WK[5 + j], at: b, expr: "shock", look: j ? -0.8 : 0.8 }); });
      }
      void T_SECOND; void T_TRICKLE;
      break;
    }
    case 13: case 14: // the why: Gao chalks the cross-section on the study board (drawn live in world.ts)
      p({ who: GAO, at: atSet("study", -1.45, 0, -2.2), expr: id === 13 ? "stern" : "smile", pose: "chalk", k: wig(1.3), look: 0.9 }); // at the board's left edge, chalk hand reaching onto it (off frame in line 13's tight shot)
      break;
    case 15: { // the storm door, shut a crack at a time: Gao leaning into it; rain outside, leaves through the crack
      const a = doorAt(t), ang = a * 1.25, hx = -0.78, hz = -1.5, ex = hx + Math.cos(ang) * 1.52, ez = hz + Math.sin(ang) * 1.52;
      const sp = atSet("storm", hx + Math.cos(ang) * 1.05 + Math.sin(ang) * 0.95, 0, hz + Math.sin(ang) * 1.05 + 0.75 + 0.2 * (1 - a));
      hauler(cam, t, out, GAO, sp, dirTo(sp, atSet("storm", hx + Math.cos(ang) * 1.0, 0, hz + Math.sin(ang) * 1.0)), "push", wig(1.0));
      rain(out, t, atSet("storm", 0, 0, -3.5), 6, 4, 40);
      leaves(out, t, atSet("storm", ex + 0.05, 1.1, Math.max(hz, ez - 0.1)), a);
      break;
    }
    case 16: // Shen Kuo writes the worker's name
      p({ who: SHEN, at: P.shen, expr: at(t, T_WROTE, "neutral", "smile_closed"), pose: t > T_SCHOLAR + 0.3 ? "brush" : "chin", k: wig(1.4), look: 0.4 });
      break;
    case 17: // ending: Gao on the closed breach at sunset
      p({ who: GAO, at: P.gaoEnd, expr: at(t, T_WOULD + 1.2, "smile_closed", "smile"), pose: "hips", look: -0.9 });
      hauler(cam, t, out, WK[3], Dy(-17.5, 0, 1.0), [1, 0, 0], "pull", 0.2, undefined, false);
      break;
  }
  void T_CREWS; void T_BIGGER; void T_BOSS; void clamp01; void smooth; void GIANT_HOME; void CUT_MARKS; void bodySide; void fxShadow; void fxContact; void T_HOLE;
  return out;
};
/** Guo's head point in the pavilion (for the flying hat) */
const Pv8 = (p: V3): V3 => [p[0], p[1] + 1.95, p[2]];
export { FPS };
