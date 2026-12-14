// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer.
// Every effect is anchored to its source: mush dripping off the spoon, the flicked mush flying from Gua's spoon onto Kellogg's
// glasses, milk dripping from Gua's cup, sweat off brows, "?" over a puzzled head, "CUP!" from Donald's mouth, "OOH OOH" sound
// waves out of Donald's mouth, giggles beside the babies' mouths.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, rigHaul, haulPose, haulToCard, haulBrow, HaulMode, toonHeight, rigS, bodyToCard, handsOf, babyHand, lookBodyToCard, lookHeadToCard, BHIP, KELLOGG_LOOK, LUELLA_LOOK, GUA_LOOK, DONALD_LOOK, MAIL_LOOK, GUA_BARE, DONALD_BARE } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, prog, P, Nu, St, Po, Pl, SEAT, TRAY, HC, DESK_H, DECK, TABLE_H, BABY, BLK,
  T_CHIMP0, T_SON0, T_FLICK, T_SPLAT, T_FLORIDA, T_QUESTION, T_HUMAN2, T_MOVES, T_DONALD3, T_CLOTHES, T_FOOD, T_SISTER, T_HONEY, T_BIT, T_MAILMAN,
  T_WINNING, T_FOLLOWS, T_FASTER, T_CUP, T_SPOON, T_FIRST, T_HOLD0, T_HOLD1, T_KNOCK, T_WORDS, T_TALK, T_CANT, T_HAPPENS, T_COPYING, T_NOISES, T_STOP, T_WON, T_BABY10 } from "./story";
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
const KEL = W(1, KELLOGG_LOOK, "kellogg"), LU = W(2, LUELLA_LOOK, "luella"), GUA = W(3, GUA_LOOK, "gua"), DON = W(4, DONALD_LOOK, "donald"), MAIL = W(5, MAIL_LOOK, "mail");
const GUA0 = W(3, GUA_BARE, "guaBare"), DON0 = W(4, DONALD_BARE, "donBare");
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
const bodyPt = (cam: CamInfo, who: Who, p: V3, b: [number, number], scale = 1, mirror = false) => cardPt(cam, p, lookBodyToCard(who.rig, sOf(who), b), scale, mirror);
/** mouth / brow of a standing card (head centre at rig height 476; mouth 62 below, brow 40 above), shifted by the look */
const headPt = (cam: CamInfo, who: Who, p: V3, dy: number, look = 0, scale = 1, mirror = false) => cardPt(cam, p, lookHeadToCard(who.rig, sOf(who), dy, look), scale, mirror);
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


// ---------------- chimp effects ----------------
const ping = (out: Stage, t: number, w: number, p: V3, seed: number, size = 0.16) => { const a = t - w + 0.05; if (a < 0 || a > 0.6) return; for (let i = 0; i < 3; i++) sparkle(out, a * 0.9 + i * 0.13, [p[0] + (hh(seed + i, 3) - 0.5) * 0.3, p[1] + (hh(seed + i, 4) - 0.3) * 0.25, p[2]], seed + i, size, 0.6); };
/** a dollop of yellow mush (inked blob with a shine) */
const drawMush = (pp: Pen) => { const g = pp.g; g.beginPath(); g.moveTo(20, 70); g.bezierCurveTo(6, 40, 30, 10, 60, 18); g.bezierCurveTo(90, 4, 122, 30, 108, 62); g.bezierCurveTo(124, 90, 90, 118, 64, 104); g.bezierCurveTo(38, 120, 6, 100, 20, 70); g.closePath(); g.fillStyle = "#ecc858"; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#fff6c8"; g.beginPath(); g.ellipse(48, 44, 14, 9, -0.5, 0, 7); g.fill(); };
const mush = (out: Stage, p: V3, s: number, rot = 0) => out.fx.push({ key: "mush", cw: 128, ch: 128, draw: drawMush, x: p[0], y: p[1], z: p[2], w: s, h: s, rot });
/** flicked mush: from src to dst along an arc (u 0..1), small flecks trailing */
const mushFly = (out: Stage, src: V3, dst: V3, u: number) => {
  if (u <= 0 || u >= 1) return;
  const P2 = (v: number): V3 => [src[0] + (dst[0] - src[0]) * v, src[1] + (dst[1] - src[1]) * v + 0.25 * Math.sin(v * Math.PI), src[2] + (dst[2] - src[2]) * v];
  mush(out, P2(u), 0.09, u * 8); for (let i = 1; i < 3; i++) { const v = u - i * 0.1; if (v > 0) mush(out, P2(v), 0.04, v * 5); }
};
/** "?" bobbing over a puzzled head */
const qmark = (out: Stage, t: number, p: V3, seed: number, size = 0.16) => { const b = 0.03 * Math.sin(t * 5 + seed);
  out.fx.push({ key: "qmark", cw: 128, ch: 160, draw: (pp) => { const g = pp.g; g.font = "900 140px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.strokeStyle = KK; g.lineJoin = "round"; g.strokeText("?", 64, 84); g.fillStyle = "#f6d060"; g.fillText("?", 64, 84); },
    x: p[0], y: p[1] + b, z: p[2], w: size, h: size * 1.25, rot: 0.15 * Math.sin(t * 3 + seed) }); };
/** a speech bubble with a word, tail toward the mouth side (side -1: tail on the left) */
const bubble = (out: Stage, p: V3, text: string, size: number, col = "#c8282e", side = -1) => out.fx.push({ key: `bub|${text}|${side}`, cw: 384, ch: 256, draw: (pp) => { const g = pp.g; g.lineJoin = g.lineCap = "round";
  const tx = side < 0 ? 70 : 314; g.beginPath(); g.ellipse(192, 110, 170, 92, 0, 0, 7); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 12; g.strokeStyle = KK; g.stroke();
  g.beginPath(); g.moveTo(tx + (side < 0 ? 40 : -40), 180); g.lineTo(tx - side * -10, 248); g.lineTo(tx + (side < 0 ? 100 : -100), 192); g.closePath(); g.fillStyle = "#fbf8ee"; g.fill(); g.stroke(); g.beginPath(); g.ellipse(192, 110, 158, 82, 0, 0.3, 2.8); g.fillStyle = "#fbf8ee"; g.fill();
  g.font = "900 104px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeText(text, 192, 112, 300); g.fillStyle = col; g.fillText(text, 192, 112, 300); },
  x: p[0], y: p[1], z: p[2], w: size, h: size * 0.667 });
/** "OOH OOH" sound waves: arcs travelling out of the mouth to one side, the word popping on a 0.4 s beat */
const ooh = (out: Stage, t: number, mouth: V3, right: V3, side: number, seed: number) => {
  for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1, d = 0.05 + 0.3 * u, s = 0.08 + 0.2 * u;
    out.fx.push({ key: `wave|${side}`, cw: 96, ch: 160, draw: (pp) => { const g = pp.g; g.lineCap = "round"; g.beginPath(); g.arc(side > 0 ? 10 : 86, 80, 70, side > 0 ? -0.9 : Math.PI - 0.9, side > 0 ? 0.9 : Math.PI + 0.9); g.lineWidth = 20; g.strokeStyle = KK; g.stroke(); g.lineWidth = 10; g.strokeStyle = "#ffe066"; g.stroke(); },
      x: mouth[0] + right[0] * side * d, y: mouth[1], z: mouth[2] + right[2] * side * d, w: s * 0.6, h: s }); }
  const ph = (t * 2.5 + hh(seed, 2)) % 1; if (ph > 0.75) return; const sc = 0.2 * (0.85 + 0.3 * Math.min(1, ph * 5));
  out.fx.push({ key: "oohWord", cw: 256, ch: 128, draw: (pp) => { const g = pp.g; g.font = "900 88px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = KK; g.strokeText("OOH!", 128, 66); g.fillStyle = "#ffe066"; g.fillText("OOH!", 128, 66); },
    x: mouth[0] + right[0] * side * 0.32, y: mouth[1] + 0.16, z: mouth[2] + right[2] * side * 0.32, w: sc * 2, h: sc, rot: side * 0.12 });
};
/** a baby's giggle: little "hee" beside the mouth */
const hee = (out: Stage, t: number, mouth: V3, right: V3, side: number, seed: number) => { const ph = (t * 1.8 + hh(seed, 5)) % 1; if (ph > 0.6) return;
  out.fx.push({ key: "hee", cw: 192, ch: 96, draw: (pp) => { const g = pp.g; g.font = "900 64px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = KK; g.strokeText("hee!", 96, 50); g.fillStyle = "#f4a0c0"; g.fillText("hee!", 96, 50); },
    x: mouth[0] + right[0] * side * (0.16 + 0.1 * ph), y: mouth[1] + 0.06 + 0.12 * ph, z: mouth[2] + right[2] * side * (0.16 + 0.1 * ph), w: 0.16, h: 0.08, rot: side * 0.2 }); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const R = cam.right.toArray() as V3;
  const mouthOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, 62, look, sc);
  const browOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, -42, look, sc);
  const topOf = (who: Who, at0: V3, sc = 1) => headPt(cam, who, at0, -200, 0, sc);
  const hand = (who: Who, at0: V3, pose: Pose, k = 0, side: "L" | "R" = "R", sc = 1) => bodyPt(cam, who, at0, who.rig.baby ? babyHand(handsOf(pose, k)[side]) : handsOf(pose, k)[side], sc);
  /** a baby sitting with its hips on a seat at height y */
  const seat = (who: Who, b: V3, y: number): V3 => [b[0], b[1] + y - BHIP * sOf(who) * SU * BABY, b[2]];
  const baby = (r: Omit<Role, "scale">) => p({ ...r, scale: BABY });
  const B = BABY;
  switch (id) {
    case 1: case 2: case 3: case 20: { // the hook (and its loop): Kellogg spoon-feeds Gua; Donald feeds himself; Luella aghast
      const end = id === 20, g = seat(GUA, P.guaHC, SEAT), d = seat(DON, P.donHC, SEAT);
      const flick = id === 3 && t > T_FLICK - 0.15, hit = id === 3 && t > T_SPLAT;
      const kE = end ? "grin" : hit ? "shock" : "smile", kPose: Pose = end ? "hips" : hit ? "shrug" : "feed";
      if (id !== 2) p({ who: KEL, at: P.kelN, expr: kE, pose: kPose, look: end ? 0.4 : 0.85, k: wig(0.8), mirror: true });
      baby({ who: GUA, at: g, expr: end ? at(t, T_WON, "smile_closed", "grin") : flick ? "laugh" : t % 1.6 < 0.8 ? "shock" : "grin", pose: end ? "clap" : flick || id === 2 ? "bspoon" : "arms", look: end ? 0.3 : id === 3 ? -0.5 : -0.4, k: wig(1.2), noBlob: true });
      if (id !== 3) baby({ who: DON, at: d, expr: end ? at(t, T_BABY10, "smile", "laugh") : "grin", pose: end ? "clap" : "bspoon", look: end ? -0.3 : -0.3, k: wig(1.1), noBlob: true });
      if (id === 1 || end) p({ who: LU, at: P.luN, expr: end ? "smile" : at(t, T_CHIMP0, "nervous", "shock"), pose: end ? "hips" : "head", look: -0.7, k: wig(0.9) });
      // the spoon: mush on it, drips falling to the tray
      if (!end && !hit) { const sp = bodyPt(cam, KEL, P.kelN, [198, 134], 1, true); drop(out, t, sp, TRAY + 0.02, 11, 0.55, "#ecc858"); }
      if (id !== 3) { const ds = hand(DON, d, "bspoon", 0, "R", B); splash(out, [ds[0], ds[1] + 0.06, ds[2]], (t % 0.9) - 0.1, 0.35, 0.45); }
      if (id === 3) { const gs = hand(GUA, g, "bspoon", 0, "R", B), eye = headPt(cam, KEL, P.kelN, 0, 0.85, 1, true);
        mushFly(out, [gs[0], gs[1] + 0.12, gs[2]], [eye[0], eye[1], eye[2] + 0.02], prog(t, T_FLICK, T_SPLAT));
        if (hit) { mush(out, [eye[0], eye[1] + 0.01, eye[2] + 0.03], 0.11, 0.3); drop(out, t, [eye[0], eye[1] - 0.05, eye[2] + 0.03], 0.2, 13, 0.7, "#ecc858"); sweat(out, t, headPt(cam, KEL, P.kelN, -42, 0.85, 1, true), 14); }
        if (hit) hee(out, t, mouthOf(GUA, g, -0.5, B), R, -1, 15); }
      if (id === 1) sweat(out, t, browOf(LU, P.luN, -0.7), 16);
      break;
    }
    case 4: { // Florida, 1931: the house, Luella on the porch, Kellogg with his notebook
      p({ who: LU, at: Po(-0.55, DECK, -1.6), expr: "smile", pose: "cheer", look: 0.3, k: wig(0.7) });
      p({ who: KEL, at: Po(0.9, DECK, -1.7), expr: "smile_closed", pose: "ledger", look: -0.4, k: wig(0.8) });
      for (let i = 0; i < 3; i++) sparkle(out, t + i * 0.3, Po(-2.1 + i * 2.1, 2.0, -2.5), 40 + i, 0.18);
      break;
    }
    case 5: { // the desk: Kellogg writes; the "?" pops on "question"
      const kp = P.kelDesk;
      p({ who: KEL, at: kp, expr: at(t, T_QUESTION, "neutral", "neutral"), pose: t < T_QUESTION - 0.1 ? "ledger" : "chin", look: -0.3, k: wig(0.9) });
      if (t > T_QUESTION - 0.05) qmark(out, t, topOf(KEL, kp), 50, 0.3 * Math.min(1, (t - T_QUESTION + 0.05) * 5));
      sparkle(out, t, St(0.95, DESK_H + 0.05, -1.45), 51, 0.08);
      break;
    }
    case 6: { // the chalkboard sum, Kellogg taps the "?"
      const kp = P.kelBoard;
      p({ who: KEL, at: kp, expr: at(t, T_HUMAN2, "smile", "neutral"), pose: "chalk", look: -0.75, k: wig(0.8), mirror: true });
      const c = bodyPt(cam, KEL, kp, handsOf("chalk", wig(0.8)).R, 1, true); puff(out, [c[0], c[1] + 0.05, c[2] + 0.05], 0.08, 0.5 + 0.3 * Math.sin(t * 9));
      break;
    }
    case 7: { // Gua arrives with her tiny suitcase; Luella waves her in; Donald waits on the porch
      const gx = 0.1 + 0.15 * smooth(prog(t, s.a / FPS, T_DONALD3)), gz = 1.0 - 0.6 * smooth(prog(t, s.a / FPS, T_DONALD3));
      baby({ who: GUA0, at: Po(gx, 0, gz), expr: "grin", pose: "case", look: 0.2, k: wig(1.0) });
      p({ who: LU, at: Po(-0.75, DECK, -1.25), expr: at(t, T_MOVES, "smile", "grin"), pose: "cheer", look: 0.4, k: wig(0.8) });
      baby({ who: DON0, at: Po(0.35, DECK, -1.0), expr: "smile", pose: "clap", look: -0.4, k: wig(1.2) });
      break;
    }
    case 8: { // close: Gua meets Donald on the porch boards
      const g = Po(-0.24, DECK, -1.0), d = Po(0.24, DECK, -1.0);
      baby({ who: GUA0, at: g, expr: "grin", pose: "case", look: 0.6, k: wig(1.0) });
      baby({ who: DON0, at: d, expr: at(t, T_DONALD3, "shock", "laugh"), pose: "clap", look: -0.6, k: wig(1.4) });
      if (t > T_DONALD3) { hee(out, t, mouthOf(DON0, d, -0.6, B), R, 1, 80); sparkle(out, t, [(g[0] + d[0]) / 2, 1.25, g[2]], 81, 0.12); }
      break;
    }
    case 9: { // same clothes: two identical babies on the rug, Luella proud behind them
      const g = Nu(0.32, 0, 0.05), d = Nu(0.88, 0, 0.05);
      baby({ who: GUA, at: g, expr: "grin", pose: "clap", look: 0.3, k: wig(1.0) });
      baby({ who: DON, at: d, expr: "grin", pose: "clap", look: -0.3, k: wig(1.1) });
      p({ who: LU, at: Nu(0.6, 0, -0.75), expr: at(t, T_CLOTHES, "smile", "grin"), pose: "hips", look: 0.1, k: wig(0.7) });
      ping(out, t, T_CLOTHES, topOf(GUA, g, B), 90, 0.14); ping(out, t, T_CLOTHES + 0.1, topOf(DON, d, B), 93, 0.14);
      break;
    }
    case 10: { // same food: identical bowls, two spoons going; the push on "sister"
      const g = seat(GUA, P.guaHC, SEAT), d = seat(DON, P.donHC, SEAT);
      baby({ who: GUA, at: g, expr: at(t, T_SISTER, "smile", "grin"), pose: "spoon", look: 0.4, k: wig(1.2), noBlob: true });
      baby({ who: DON, at: d, expr: at(t, T_SISTER, "smile", "grin"), pose: "spoon", look: -0.4, k: wig(1.3), noBlob: true });
      for (const [w, b, sd] of [[GUA, g, 100], [DON, d, 101]] as [Who, V3, number][]) { const h = hand(w, b, "spoon", 0, "R", B); splash(out, [h[0], h[1] + 0.06, h[2]], ((t + sd * 0.3) % 1.0) - 0.2, 0.3, 0.45); }
      ping(out, t, T_FOOD, Nu(0.0, TRAY + 0.12, -0.7), 102, 0.12);
      break;
    }
    case 11: { // "Honey, which one of them bit the mailman?": the mailman's bitten cap + bandaged hand; babies giggle in the playpen
      p({ who: MAIL, at: P.mail, expr: at(t, T_BIT, "nervous", "pained"), pose: "letter", look: -0.75, k: wig(0.6) });
      p({ who: LU, at: Po(0.0, DECK, -1.45), expr: "smile", pose: "point", look: 0.9, k: wig(0.6), mirror: false });
      const g = Po(-1.6, DECK, -1.3), d = Po(-1.2, DECK, -1.3);
      baby({ who: GUA0, at: g, expr: "laugh", pose: "clap", look: 0.5, k: wig(1.3) }); baby({ who: DON0, at: d, expr: "laugh", pose: "clap", look: 0.4, k: wig(1.5) });
      hee(out, t, mouthOf(GUA0, g, 0.5, B), R, -1, 110); hee(out, t + 0.3, mouthOf(DON0, d, 0.4, B), R, 1, 111);
      sweat(out, t, browOf(MAIL, P.mail, -0.75), 112);
      break;
    }
    case 12: { // the lawn test: "come here!" Gua toddles to the stopwatch first, Donald sits down
      const u = prog(t, s.a / FPS, T_FASTER + 0.4);
      const g = Po(-0.55 + 0.75 * smooth(u), 0, 2.6 - 0.25 * u), d = Po(-0.5 + 0.3 * smooth(Math.min(1, u * 1.6)), 0, 1.9);
      p({ who: KEL, at: Po(0.55, 0, 1.6), expr: at(t, T_WINNING, "smile", "grin"), pose: "watch", look: -0.6, k: wig(1.0) });
      baby({ who: GUA0, at: [g[0], g[1] + 0.02 * Math.abs(Math.sin(t * 9)), g[2]], expr: "grin", pose: "cheer", look: 0.5, k: wig(1.4), roll: 0.08 * Math.sin(t * 9) });
      baby({ who: DON0, at: d, expr: at(t, T_FOLLOWS, "smile", "dazed"), pose: "arms", look: 0.2, k: wig(0.8) });
      if (t > T_WINNING) sparkle(out, t, topOf(GUA0, g, B), 120, 0.14);
      break;
    }
    case 13: { // the cup + spoon test: Gua drinks neatly (milk drips off the cup), Donald wears his mush; Kellogg times it
      const g = seat(GUA, P.guaT, 0.29), d = seat(DON, P.donT, 0.29);
      baby({ who: GUA, at: g, expr: at(t, T_SPOON, "smile_closed", "grin"), pose: "cup", look: 0.2, k: wig(0.8), noBlob: true });
      baby({ who: DON, at: d, expr: at(t, T_CUP, "smile", "dazed"), pose: "spoon", look: -0.2, k: wig(1.1), noBlob: true });
      const cp = hand(GUA, g, "cup", wig(0.8), "R", B); drop(out, t, [cp[0] + 0.04, cp[1] - 0.02, cp[2] + 0.02], TABLE_H + 0.01, 130, 0.7, "#fbfbf6");
      mush(out, topOf(DON, d, B), 0.12, 0.2); drop(out, t, browOf(DON, d, -0.2, B), TABLE_H, 131, 0.9, "#ecc858");
      if (t > T_FIRST - 0.1) ping(out, t, T_FIRST, topOf(GUA, g, B), 132, 0.12);
      break;
    }
    case 14: { // the PLEASE SUBSCRIBE blocks (the hold), Gua swipes them down as line 7 starts; Donald claps at the table
      const g = P.guaBlk, d = seat(DON, P.donT, 0.29), sw = t > T_KNOCK - 0.12;
      baby({ who: GUA, at: g, expr: t < T_HOLD0 ? "smile" : sw ? "laugh" : "smile_closed", pose: sw ? "point" : "hips", look: 0.6, k: wig(0.8) });
      baby({ who: DON, at: d, expr: sw ? "laugh" : "grin", pose: "clap", look: -0.3, k: t > T_HOLD0 && t < T_HOLD1 ? 0.25 : wig(1.2), noBlob: true });
      if (t > T_KNOCK && t < T_KNOCK + 0.6) for (let i = 0; i < 4; i++) puff(out, Pl(-0.3 + i * 0.25, 0.06, -0.05), 0.12 + 0.2 * (t - T_KNOCK), 0.7 * (1 - (t - T_KNOCK) / 0.6), true);
      if (sw) hee(out, t, mouthOf(DON, d, -0.3, B), R, 1, 140);
      void BLK;
      break;
    }
    case 15: { // the word test: Kellogg holds up CUP; Donald says it
      const d = seat(DON, P.donT, 0.29), g = seat(GUA, P.guaT, 0.29);
      p({ who: KEL, at: P.kelT, expr: at(t, T_TALK, "smile", "grin"), pose: "card", look: -0.6, k: 0.2 });
      baby({ who: DON, at: d, expr: at(t, T_TALK - 0.2, "smile", "laugh"), pose: "arms", look: 0.3, k: wig(1.0), noBlob: true });
      baby({ who: GUA, at: g, expr: "neutral", pose: "arms", look: 0.4, k: wig(0.9), noBlob: true });
      if (t > T_TALK - 0.2) { const m = mouthOf(DON, d, 0.3, B); bubble(out, [m[0] + R[0] * 0.18, m[1] + 0.22, m[2] + R[2] * 0.18], "CUP!", 0.34 * Math.min(1, (t - T_TALK + 0.2) * 6), "#c8282e", -1); }
      break;
    }
    case 16: { // Gua at the word test: puzzled, scratching her bonnet
      const g = seat(GUA, P.guaT, 0.29);
      baby({ who: GUA, at: g, expr: at(t, T_CANT, "neutral", "dazed"), pose: "scratch", look: 0.3, k: wig(1.2), noBlob: true });
      qmark(out, t, [topOf(GUA, g, B)[0] + R[0] * 0.12, topOf(GUA, g, B)[1] + 0.06, topOf(GUA, g, B)[2] + R[2] * 0.12], 160, 0.16);
      if (t > T_CANT) qmark(out, t + 0.5, [topOf(GUA, g, B)[0] - R[0] * 0.14, topOf(GUA, g, B)[1] + 0.02, topOf(GUA, g, B)[2] - R[2] * 0.14], 161, 0.12);
      break;
    }
    case 17: { // something else: Luella bursts in from the door, Kellogg turns from his desk, pen dropping
      const lp = St(-0.1, 0, -0.7);
      p({ who: LU, at: lp, expr: at(t, T_HAPPENS, "nervous", "shock"), pose: "point", look: 0.6, k: wig(0.7) });
      p({ who: KEL, at: St(0.6, 0, -2.25), expr: at(t, T_HAPPENS, "neutral", "shock"), pose: t < T_HAPPENS ? "ledger" : "shrug", look: -0.6, k: wig(0.8) });
      sweat(out, t, browOf(LU, lp, 0.6), 170);
      break;
    }
    case 18: { // Donald hoots with a chimp face; Gua looks puzzled
      const g = seat(GUA, P.guaHC, SEAT), d = seat(DON, P.donHC, SEAT);
      baby({ who: DON, at: d, expr: t < T_COPYING - 0.1 ? "smile" : "shock", pose: t < T_COPYING - 0.1 ? "arms" : "head", look: 0.2, k: wig(2.0), noBlob: true });
      baby({ who: GUA, at: g, expr: at(t, T_COPYING, "smile", "dazed"), pose: "arms", look: 0.7, k: wig(0.9), noBlob: true });
      if (t > T_COPYING - 0.1) ooh(out, t, mouthOf(DON, d, 0.2, B), R, -1, 180);
      if (t > T_NOISES - 0.2) qmark(out, t, topOf(GUA, g, B), 181, 0.15);
      break;
    }
    case 19: { // nine months: Kellogg closes the notebook under the full chart; Luella at his side
      p({ who: KEL, at: St(0.55, 0, -2.25), expr: at(t, T_STOP, "smile_closed", "smile"), pose: t < T_STOP ? "ledger" : "hips", look: 0.5, k: wig(0.8) });
      if (t > T_STOP) ping(out, t, T_STOP, St(1.75, 2.1, -2.95), 190, 0.2);
      break;
    }
  }
  void T_SON0; void T_FLORIDA; void T_HONEY; void T_MAILMAN; void T_WORDS; void T_NOISES; void HC; void clamp01; void T_HOLD1; void T_FOOD; void Nu; void T_HAPPENS;
  return out;
};
export { FPS };
void bodySide; void fxShadow; void fxContact; void LIGHTS; void spray; void smoke; void ring; void yell; void thrown; void shards; void rigS; void rigFront; void bodyToCard; void rigHaul; void haulPose; void haulToCard; void haulBrow; void toonHeight; void crew;
