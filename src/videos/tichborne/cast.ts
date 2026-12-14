// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, fxBurst, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, rigCrawl, toonHeight, rigS, bodyToCard, handsOf, torchTip, crawlLimb, CRAWL_LAND, CRAWL_SPAN, MABELLA_LOOK, ROGER_LOOK, servantLook, villagerLook, SQUIRE1796_LOOK, HEIR1830_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { LINE_T } from "./timing";
import { FPS, SHOTS, V3, smooth, clamp01, P, storyT, endPos, mabAt, hookRoger, gaitAt, stickAt, pathAt, crawlU, FIRE, DOOR, SIGN, GATE, TABLE, T_KNEES, T_DOWN7, T_NOT3, T_HOW12, T_STARES, T_DIES11, T_CRAWL8, T_GIGGLE, T_CURSE, T_STOP14, T_FLOUR, T_STOPS, T_START17, T_CASE, T_STOOD, T_WON, T_PULLS, T_STICK, T_NAP, T_CANT, T_WALK5, T_CIRCLED, T_NEVER13, T_MARCH, T_1796, T_1830, T_SICK, T_BREAD, T_OUT5, T_GATE as T_GATEW, T_CRAWLS, CHIMNEY } from "./story";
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; lift?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; tear?: number };
// the cast: Lady Mabella (violet, wimple), Sir Roger (heavy, red fur-trimmed cloak), servants, villagers, the later heirs
const MAB: Who = { i: 1, o: MATH, okey: "mab", rig: MABELLA_LOOK }, ROG: Who = { i: 2, o: CHIEF, okey: "roger", rig: ROGER_LOOK };
const SERV: Who[] = [0, 1, 2].map((v) => ({ i: 10 + v, o: crew(v), okey: `serv${v}`, rig: servantLook(v) }));
const VILL: Who[] = [0, 1, 2, 3, 4].map((v) => ({ i: 20 + v, o: crew(v), okey: `vill${v}`, rig: villagerLook(v) }));
const SQ: Who = { i: 30, o: MATH, okey: "sq1796", rig: SQUIRE1796_LOOK }, HEIR: Who = { i: 31, o: MATH, okey: "heir1830", rig: HEIR1830_LOOK };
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
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" ? 0 : blink, facing: r.facing ?? 0,
    ...(r.expr === "cry" ? { tear: Math.max(0, r.tear ?? t) } : {}) };
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
  if (r.mirror) pl.mirror = true;
  out.places.push(pl);
  if (!r.noBlob) blob(out, x, y, z, r.scale ?? 1);
};

// ---------------- effects (all anchored to their source) ----------------
const KK = "#241726";
/** one flame tongue in a 256 x 384 canvas, base at (128, 372); v = flicker variant 0..11 */
const drawFlame = (p: Pen, v: number, cool = false) => {
  const g = p.g, a = (v / 12) * Math.PI * 2, sw = 14 * Math.sin(a), sw2 = 10 * Math.sin(a * 2 + 1);
  g.lineJoin = g.lineCap = "round";
  const tongue = (w: number, h: number, dx: number, col: string, ink: number) => {
    g.beginPath(); g.moveTo(128 - w, 372);
    g.bezierCurveTo(128 - w * 1.25, 372 - h * 0.45, 128 - w * 0.3 + sw2, 372 - h * 0.7, 128 + dx + sw, 372 - h);
    g.bezierCurveTo(128 + w * 0.4 + sw2, 372 - h * 0.62, 128 + w * 1.25, 372 - h * 0.4, 128 + w, 372);
    g.quadraticCurveTo(128, 386, 128 - w, 372); g.closePath();
    g.fillStyle = col; g.fill(); if (ink) { g.lineWidth = ink; g.strokeStyle = KK; g.stroke(); }
  };
  tongue(92, 330 + 20 * Math.sin(a * 3), -10, cool ? "#e0602a" : "#ff6a1e", 12);
  tongue(66, 250 + 16 * Math.cos(a * 2), 8, "#ffae2a", 0);
  tongue(40, 160 + 14 * Math.sin(a * 4), -4, "#ffe68a", 0);
  tongue(18, 78, 0, "#fffbe8", 0);
};
/** flame standing on a world point (base), height h metres; the card is centred so its base sits on the point */
const flame = (out: Stage, t: number, base: V3, h: number, seed = 0) => {
  if (h <= 0.005) return;
  const v = Math.floor(t * 14 + seed * 5) % 12, w = h * (256 / 384) * (0.95 + 0.08 * Math.sin(t * 23 + seed));
  out.fx.push({ key: `flame|${v}`, cw: 256, ch: 384, draw: (p) => drawFlame(p, v), x: base[0], y: base[1] + h * 0.5 - h * (12 / 384), z: base[2], w, h });
};
/** sparks lifting off a source point: each lives .7 s, drifts up and sideways, fades */
const sparks = (out: Stage, t: number, src: V3, n: number, spread: number, rise: number, seed = 0) => {
  for (let i = 0; i < n; i++) {
    const life = 0.7, ph = (t / life + hh(i, 41 + seed)) % 1, born = hh(Math.floor(t / life + hh(i, 41 + seed)) * 13 + i, 42 + seed);
    const x = src[0] + (born - 0.5) * spread * 2 * ph, y = src[1] + rise * ph * (0.6 + born * 0.6), z = src[2] + (hh(i, 43 + seed) - 0.5) * spread * ph;
    const sz = 0.03 * (1 - ph) + 0.008;
    out.fx.push({ key: "spark", cw: 64, ch: 64, draw: (p) => { const g = p.g; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fillStyle = "#fff2a0"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#ff8a2a"; g.stroke(); }, x, y, z, w: sz, h: sz });
  }
};
/** soft grey-violet smoke puffs rising from src since age 0 (a wisp: n puffs, each grows and fades) */
const smoke = (out: Stage, t: number, src: V3, n: number, size: number, rate = 1.6, fadeIn = 1) => {
  for (let i = 0; i < n; i++) {
    const ph = (t * rate / n + i / n + hh(i, 51) * 0.1) % 1, al = q(Math.min(1, ph * 6) * (1 - ph) * fadeIn, 10);
    if (al <= 0) continue;
    const s = size * (0.35 + 1.4 * ph);
    out.fx.push({ key: `smoke|${al}`, cw: 128, ch: 128, soft: true, draw: (p) => { const g = p.g, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, `rgba(196,186,206,${0.8 * al})`); gr.addColorStop(0.6, `rgba(170,160,184,${0.45 * al})`); gr.addColorStop(1, "rgba(170,160,184,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
      x: src[0] + Math.sin(t * 1.3 + i * 2.1) * 0.12 * ph + 0.25 * ph * size, y: src[1] + ph * size * 6, z: src[2], w: s, h: s });
  }
};
/** dust kicked up where a hand / knee lands (ground point), age in s */
const dust = (out: Stage, p: V3, age: number, size = 0.22) => {
  if (age < 0 || age > 0.5) return;
  const u = age / 0.5, al = q((1 - u) * 0.9, 8);
  out.fx.push({ key: `dust|${al}`, cw: 128, ch: 128, soft: true, draw: (pp) => { const g = pp.g; for (const [dx, r] of [[-26, 30], [0, 40], [28, 28]]) { const gr = g.createRadialGradient(64 + dx, 84, 2, 64 + dx, 84, r); gr.addColorStop(0, `rgba(214,192,150,${al})`); gr.addColorStop(1, "rgba(214,192,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } },
    x: p[0], y: p[1] + size * (0.25 + 0.3 * u), z: p[2], w: size * (0.8 + 0.9 * u), h: size * (0.8 + 0.9 * u) });
};

/** Roger with the burning stick: the stick is drawn in his body card (length = stickAt len); the flame, sparks and the dying smoke
 *  are fx cards placed at the stick's true tip (torchTip in body space -> card design -> world) */
const torchRole = (cam: CamInfo, t: number, out: Stage, r: Role, st: { len: number; flame: number; smoke: number }) => {
  put(cam, t, out, { ...r, pose: "torch", k: st.len });
  const { R } = handsOf("torch", st.len), s = sOf(r.who), tip = cardPt(cam, r.at, bodyToCard(s, torchTip(R, Math.round(st.len * 60) / 60)), r.scale ?? 1, !!r.mirror);
  flame(out, t, [tip[0], tip[1] - 0.04, tip[2]], 0.78 * st.flame, 1);
  if (st.flame > 0.1) sparks(out, t, [tip[0], tip[1] + 0.15, tip[2]], 4, 0.12, 0.6);
  if (st.smoke >= 0) smoke(out, st.smoke, tip, 5, 0.14, 1.2, clamp01(1 - st.smoke / 4));
  return tip;
};
/** Mabella crawling at world point p along dir at gait phase k: a double-wide side-view card, mirrored by travel direction;
 *  an elongated contact shadow; dust where each hand / knee touched down (same gait function the drawing uses) */
const crawler = (cam: CamInfo, t: number, out: Stage, p: V3, dir: V3, k: number, expr: Expr, moving = true) => {
  const mirror = dir[0] * cam.right.x + dir[2] * cam.right.z < 0;
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.5, p[2])), [w, h, kk] = tier(d);
  const light = light2D(cam, mirror), blink = lidAt(t, MAB.i, []), seed = seedOf(MAB.i);
  const fo: FrontOpts & { gait: number } = { expr, blink, light, seed, gait: Math.round(k * 24) / 24, ...(expr === "cry" ? { tear: Math.round(t * 30) / 30 } : {}) };
  out.places.push({ key: `C|${fkey(fo)}|${mirror}`, x: p[0], y: p[1], z: p[2], mirror, wide: 2, size: [w * 2, h, kk],
    draw: (pp) => rigCrawl(pp, MABELLA_LOOK, { bodyH: toonHeight(seed, false, 0) }, fo) });
  const rot = Math.atan2(-dir[0], -dir[2]), s = sOf(MAB), mid = cardPt(cam, p, [((CRAWL_SPAN[0] + CRAWL_SPAN[1]) / 2) * s, 0], 1, mirror);
  out.fx.push({ key: `blob|contact|${hexOf(CONTACT[LNAME], 1)}`, cw: 128, ch: 128, draw: (pp) => fxContact(pp, hexOf(CONTACT[LNAME], 1)), x: mid[0], y: p[1] + 0.022, z: mid[2], w: 0.5, h: (CRAWL_SPAN[1] - CRAWL_SPAN[0]) * s * SU * 1.15, flat: true, rot });
  if (!moving) return;
  for (let a = 0; a < 4; a++) { // last touchdown of limb a
    const off = [0, 0.5, 0.5, 0][a], kl = Math.floor(k + off - CRAWL_LAND[a]) + CRAWL_LAND[a] - off, age = (k - kl) / 1.3;
    const x = crawlLimb(kl, a).x * s;
    dust(out, cardPt(cam, p, [x, 0], 1, mirror), age, a < 2 ? 0.2 : 0.26);
  }
};
/** the hearth fire (hall): three tongues on the logs, sparks, low = embers only (1796) */
const hearth = (out: Stage, t: number, low = false) => {
  if (low) { flame(out, t, [FIRE[0] + 0.1, FIRE[1], FIRE[2]], 0.18, 3); return; }
  flame(out, t, [FIRE[0] - 0.3, FIRE[1], FIRE[2] + 0.02], 0.6, 0); flame(out, t, [FIRE[0] + 0.05, FIRE[1], FIRE[2]], 0.85, 4); flame(out, t, [FIRE[0] + 0.38, FIRE[1], FIRE[2] + 0.03], 0.55, 8);
  sparks(out, t, [FIRE[0], FIRE[1] + 0.6, FIRE[2]], 6, 0.3, 1.1, 5);
};
/** a painted card fixed in the world (calendar page, year plaque): flat on a wall when yaw is given */
const board = (out: Stage, key: string, pos: V3, w: number, h: number, lines: [string, number, string][], bg: string, pop = 1) => {
  out.fx.push({ key: `board|${key}`, cw: 512, ch: Math.round((512 * h) / w), draw: (p) => {
    const g = p.g, H = Math.round((512 * h) / w); g.fillStyle = bg; g.fillRect(8, 8, 496, H - 16); g.lineWidth = 14; g.strokeStyle = KK; g.strokeRect(8, 8, 496, H - 16);
    g.textAlign = "center"; g.textBaseline = "middle"; let y = 0; const tot = lines.reduce((a, l) => a + l[1], 0); y = (H - tot) / 2;
    for (const [s, z, c] of lines) { g.font = `900 ${z * 0.92}px Georgia, serif`; g.fillStyle = c; g.fillText(s, 256, y + z / 2, 470); y += z; } },
    x: pos[0], y: pos[1], z: pos[2], w: w * pop, h: h * pop });
};
/** the trodden track behind her (multiply ground decal over the field, revealed up to crawl progress u); bright = the aerial gold line */
const TR = { x0: -13, x1: 23, z0: -27, z1: 19 };
const trail = (out: Stage, u: number, bright = false) => {
  const uq = Math.round(u * 80) / 80; if (uq <= 0) return;
  const W = 720, H = Math.round((720 * (TR.z1 - TR.z0)) / (TR.x1 - TR.x0));
  out.fx.push({ key: `trail${bright ? "B" : ""}|${uq}`, cw: W, ch: H, flat: true, soft: true, draw: (p) => {
    const g = p.g;
    g.lineCap = g.lineJoin = "round"; g.beginPath();
    for (let i = 0; i <= 200 * uq; i++) { const [x, z] = pathAt(i / 200), px = ((x - TR.x0) / (TR.x1 - TR.x0)) * W, py = ((z - TR.z0) / (TR.z1 - TR.z0)) * H; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    if (bright) { g.lineWidth = 18; g.strokeStyle = "rgba(255,226,120,.95)"; g.setLineDash([26, 16]); g.stroke(); }
    else { g.lineWidth = 14; g.strokeStyle = "rgba(150,120,70,.32)"; g.stroke(); g.lineWidth = 5; g.strokeStyle = "rgba(120,92,50,.35)"; g.stroke(); } },
    x: (TR.x0 + TR.x1) / 2, y: bright ? 0.06 : 0.015, z: (TR.z0 + TR.z1) / 2, w: TR.x1 - TR.x0, h: TR.z1 - TR.z0 });
};

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const field = s.set(Math.round(t * FPS)) === "field";
  if (field) smoke(out, t, CHIMNEY, 6, 0.9, 0.5); // chimney smoke: from the manor chimney pot
  const st = stickAt(t), T = storyT(id, t);
  switch (id) {
    case 1: { // hook: Mabella crawling past the oak in tears, Roger with the half-burnt stick in the foreground
      const m = mabAt(T), sk = stickAt(T);
      trail(out, crawlU(T));
      crawler(cam, t, out, m.p, m.dir, gaitAt(T), "cry");
      torchRole(cam, t, out, { who: ROG, at: hookRoger(T), expr: "smile_closed", look: 1 }, sk);
      break;
    }
    case 2: // Hampshire, then Mabella by the fire, very sick, in tears
      if (field) break;
      p({ who: MAB, at: P.hMab, expr: "cry", look: 0.4, tear: t - T_SICK + 1.2 });
      hearth(out, t);
      break;
    case 3: // bread for the poor
      p({ who: MAB, at: P.hMab, expr: at(t, T_BREAD, "pained", "smile"), pose: "plead", look: 0.5 });
      hearth(out, t);
      break;
    case 4: // Roger does not like sharing
      p({ who: ROG, at: P.hRoger, expr: at(t, T_NOT3, "neutral", "stern"), pose: "hips", look: -0.6 });
      p({ who: MAB, at: P.hMab, expr: "pained", pose: "plead", look: 0.6 });
      hearth(out, t);
      break;
    case 5: { // he pulls a burning stick from the fire
      hearth(out, t);
      torchRole(cam, t, out, { who: ROG, at: P.hRogerFire, expr: at(t, T_STICK, "stern", "smile_closed"), look: -0.4 }, { len: 1, flame: t < T_PULLS ? 0.6 : 1, smoke: -1 });
      break;
    }
    case 6: // "all the land you can walk around": Roger on the steps with the stick, Mabella below
      torchRole(cam, t, out, { who: ROG, at: P.rogerSteps, expr: at(t, T_WALK5, "stern", "smile_closed"), look: 0.6 }, { len: 1, flame: 1, smoke: -1 });
      p({ who: MAB, at: P.mabSteps, expr: at(t, T_OUT5, "nervous", "pained"), look: -0.8 });
      break;
    case 7: // servants giggle
      p({ who: SERV[0], at: P.serv0, expr: at(t, T_GIGGLE, "smile", "laugh"), pose: "belly", k: wig(1.2), look: -0.5 });
      p({ who: SERV[1], at: P.serv1, expr: at(t, T_CANT, "grin", "laugh"), pose: "giggle", k: wig(1.0), look: -0.8 });
      p({ who: SERV[2], at: P.serv2, expr: at(t, T_NAP, "grin", "laugh"), pose: "belly", k: wig(1.4), look: -1 });
      break;
    case 8: { // Mabella says nothing (tears), then down on her hands and knees
      const down = t > T_KNEES - L;
      if (!down) p({ who: MAB, at: P.mabGate, expr: at(t, T_DOWN7 + 0.3, "cry", "stern"), look: 0.3 });
      else crawler(cam, t, out, P.mabGate, [1, 0, 0.3], 0.1, "stern", false);
      break;
    }
    case 9: case 10: case 11: { // the crawl: past the oak, round the stream, back to the gate; the flame shortening at the gate
      const m = mabAt(t);
      trail(out, m.u);
      crawler(cam, t, out, m.p, m.dir, gaitAt(t), m.u > 0.9 ? "smile_closed" : "stern");
      if (id === 10) torchRole(cam, t, out, { who: ROG, at: P.rogerGate, expr: "smile_closed", look: 1 }, st);
      if (id === 11 && t > T_GATEW - 0.6) torchRole(cam, t, out, { who: ROG, at: P.rogerGate, expr: "nervous", look: 1 }, st);
      break;
    }
    case 12: { // the flame dies; the loop seen from above
      const m = mabAt(t);
      trail(out, 1, t > T_CIRCLED - 0.3); if (t > T_CIRCLED - 0.3) trail(out, 1);
      crawler(cam, t, out, m.p, m.dir, gaitAt(Math.min(t, T_DIES11)), "smile_closed", t < T_DIES11);
      torchRole(cam, t, out, { who: ROG, at: P.rogerGate, expr: at(t, T_DIES11, "nervous", "shock"), look: 1 }, st);
      break;
    }
    case 13: // Sir Roger stares at the ground, stunned
      trail(out, 1);
      torchRole(cam, t, out, { who: ROG, at: P.rogerGate, expr: at(t, T_STARES, "nervous", at(t, T_HOW12, "dazed", "shock")), look: 0.2 }, st);
      break;
    case 14: { // he said walk around: Mabella resting at the gate on her hands and knees, smug; Roger behind
      const m = mabAt(t);
      trail(out, 1);
      crawler(cam, t, out, m.p, m.dir, 0.1, at(t, T_NEVER13, "smile", "smile_closed"), false);
      break;
    }
    case 15: // the curse, by firelight
      p({ who: MAB, at: P.hMab15, expr: at(t, T_STOP14, "stern", "stern"), pose: t > T_CURSE - 0.2 ? "wag" : "plead", k: wig(1.0), look: 0.6 });
      p({ who: ROG, at: P.hRoger15, expr: at(t, T_CURSE, "stern", "shock"), pose: "shrug", k: wig(0.7), look: -0.6 });
      hearth(out, t);
      break;
    case 16: { // 25 March: flour to the poor
      board(out, "march", [DOOR[0] + 1.1, 1.9, DOOR[2] + 0.3], 0.7, 0.86, [["MARCH", 64, "#c0353a"], ["25", 170, KK]], "#f6efdc", t > T_MARCH - 0.2 ? 1 + 0.15 * Math.max(0, 1 - (t - T_MARCH) * 4) : 0.001);
      p({ who: SERV[0], at: P.yServ, expr: "smile", pose: "scoop", k: wig(0.8), look: 1 });
      p({ who: VILL[0], at: P.vill[0], expr: at(t, T_FLOUR, "smile", "grin"), pose: "sack", look: -1 });
      p({ who: VILL[3], at: P.vill[1], expr: "grin", pose: "sack", look: -1, scale: 0.8 });
      sparks(out, t, [P.yServ[0] + 0.45, 1.55, P.yServ[2] + 0.05], 5, 0.12, 0.25, 9); // flour puffs off the scoop
      break;
    }
    case 17: // 1796: stops it; the empty table, the fire nearly out
      board(out, "1796", [TABLE[0], 2.6, -5.85 + 0], 1.1, 0.55, [["1796", 150, "#c0353a"]], "#efe2c4");
      p({ who: SQ, at: P.hSquire, expr: at(t, T_STOPS, "smile_closed", "stern"), pose: t > T_STOPS - 0.2 ? "wag" : "hips", k: wig(1.1), look: -0.6 });
      hearth(out, t, true);
      break;
    case 18: // the 1830s: quietly start again, just in case
      board(out, "1830s", [DOOR[0], 3.2, DOOR[2] + 0.32], 1.3, 0.55, [["1830s", 150, "#2f6a4a"]], "#f3e8cc");
      p({ who: HEIR, at: P.yHeir, expr: at(t, T_CASE, "smile", "nervous"), pose: "sack", look: 1 });
      p({ who: VILL[1], at: P.vill[2], expr: at(t, T_START17, "neutral", "grin"), pose: "plead", look: -1 });
      p({ who: VILL[2], at: P.vill[3], expr: "smile", look: -1 });
      break;
    case 19: { // THE CRAWLS: she crawls past her sign, grinning
      trail(out, 1);
      const pos = endPos(t);
      crawler(cam, t, out, pos, [1, 0, 0], (t - T_CRAWLS) * 1.2, at(t, T_STOOD, "smile_closed", "grin"));
      void T_WON;
      break;
    }
  }
  void SIGN; void GATE; void T_1796; void T_1830; void T_CRAWL8; void T_START17; void T_FLOUR; void smooth; void T_CIRCLED; void T_SICK;
  return out;
};
export { FPS };
