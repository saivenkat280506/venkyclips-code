// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer.
// Every effect is anchored to its source: sweat off the shoving nobles' brows, glints on the gold, ink dripping from the Groom's
// quill nib, crumbs off the king's drumstick, his speech bubble, whispers flying from courtiers' mouths into the Groom's ear,
// the herald's PLEASE SUBSCRIBE banner hanging from his staff, coins falling from the Groom's hand, dust off the 1901 stamp.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, rigHaul, haulPose, haulToCard, haulBrow, HaulMode, toonHeight, rigS, bodyToCard, handsOf, quillTip, stampFace, GROOM_LOOK, GROOM_OLD, KING_LOOK, HENRY7_LOOK, EDWARD_LOOK, DOCTOR_LOOK, HERALD_LOOK, CHAMB_LOOK, nobleLook, ladyLook } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, prog, P, Ga, Ha, Pr, Tr, Of, SIT, DAIS, STOOL, STOOL_H, TDESK, TDESK_H, ODESK, ODESK_H, scrollOpen, stampK,
  T_FIGHT, T_HELP, T_ENGLAND, T_GROOM1, T_BOX, T_CLOTHS, T_BASIN, T_TOWEL, T_EATS, T_COMES, T_END, T_PEAKED, T_BATH, T_SECRET5, T_CLOSER, T_TALKS, T_LISTENS, T_HEARS,
  T_TRUSTED, T_FEARED, T_POWERFUL, T_HOLD0, T_HOLD1, T_UNDER, T_HENRY, T_HELPS, T_MONEY, T_CENT, T_ENDED, T_WOULD } from "./story";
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
const GROOM = W(1, GROOM_LOOK, "groom"), GROOM2 = W(1, GROOM_OLD, "groomOld"), KING = W(2, KING_LOOK, "king"), HENRY = W(3, HENRY7_LOOK, "henry7"), EDWARD = W(4, EDWARD_LOOK, "edward");
const DOC = W(5, DOCTOR_LOOK, "doctor"), HERALD = W(6, HERALD_LOOK, "herald"), CHAMB = W(7, CHAMB_LOOK, "chamb");
const NOB = [0, 1, 2, 3, 4, 5].map((v) => W(10 + v, nobleLook(v), `n${v}`)), LADY = [0, 1].map((v) => W(20 + v, ladyLook(v), `l${v}`));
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


// ---------------- groom effects ----------------
/** a noble shoving side-on (hauler card, no face to camera) at p toward dir */
const hauler = (cam: CamInfo, t: number, out: Stage, who: Who, p: V3, dir: V3, mode: HaulMode, k: number, strain = true) => {
  const mirror = dir[0] * cam.right.x + dir[2] * cam.right.z < 0;
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1, p[2])), [w, h, kk] = tier(d), seed = seedOf(who.i), kq = Math.round(k * 24) / 24;
  const blink = lidAt(t, who.i, []) >= 0.5;
  out.places.push({ key: `H|${who.okey}|${mode}|${kq}|${blink}|${strain}|${mirror}`, x: p[0], y: p[1], z: p[2], mirror, size: [w, h, kk],
    draw: (pp) => rigHaul(pp, who.rig, { bodyH: toonHeight(seed, false, 0) }, { mode, k: kq, strain, blink }) });
  blob(out, p[0], p[1], p[2], 1.25);
  const s = sOf(who), hp = haulPose(mode, kq), hand = cardPt(cam, p, haulToCard(s, hp.hand), 1, mirror);
  if (strain && d < 9) sweat(out, t, cardPt(cam, p, haulBrow(s, mode, kq), 1, mirror), who.i);
  return { hand, mirror, s, kq };
};
/** a coin falling from the hand to y0, spinning; clinks into a little sparkle where it lands (period s) */
const coinFall = (out: Stage, t: number, src: V3, y0: number, seed: number, period = 0.7) => {
  const ph = (t / period + hh(seed, 41)) % 1, a = ph * period * 0.9, y = src[1] - 4.9 * a * a, x = src[0] + (hh(seed, 42) - 0.5) * 0.08 * ph, z = src[2] + (hh(seed, 43) - 0.5) * 0.08 * ph;
  if (y > y0) { const v = Math.floor(t * 18 + seed) % 4; out.fx.push({ key: `coin|${v}`, cw: 64, ch: 64, draw: (pp) => { const g = pp.g; g.beginPath(); g.ellipse(32, 32, [26, 18, 6, 18][v], 26, 0, 0, 7); g.fillStyle = "#f0c040"; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#fff6c0"; g.beginPath(); g.arc(26, 24, 5, 0, 7); g.fill(); }, x, y, z, w: 0.07, h: 0.07 }); }
  else sparkle(out, t, [x, y0 + 0.04, z], seed, 0.1, period);
};
/** a speech / whisper bubble card at p (kind: icons over the king's head, or "psst") */
const drawSpeech = (pp: Pen, v: number) => { const g = pp.g; g.lineJoin = g.lineCap = "round";
  g.beginPath(); g.ellipse(256, 150, 230, 130, 0, 0, 7); g.moveTo(120, 250); g.lineTo(70, 320); g.lineTo(180, 268); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 12; g.strokeStyle = KK; g.beginPath(); g.ellipse(256, 150, 230, 130, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(122, 262); g.lineTo(70, 320); g.lineTo(176, 272); g.stroke();
  // a crown, a sealed letter, a little sword, a "?!" (secrets of state), bobbing with v
  const b = (i: number) => 6 * Math.sin(v * 1.6 + i);
  g.save(); g.translate(130, 150 + b(0)); g.fillStyle = "#f0c040"; g.beginPath(); g.moveTo(-40, 30); g.lineTo(-44, -20); g.lineTo(-20, 0); g.lineTo(0, -34); g.lineTo(20, 0); g.lineTo(44, -20); g.lineTo(40, 30); g.closePath(); g.fill(); g.lineWidth = 7; g.stroke(); g.restore();
  g.save(); g.translate(250, 150 + b(1)); g.fillStyle = "#f2e2bc"; g.fillRect(-46, -30, 92, 60); g.lineWidth = 7; g.strokeRect(-46, -30, 92, 60); g.beginPath(); g.moveTo(-46, -30); g.lineTo(0, 6); g.lineTo(46, -30); g.stroke(); g.fillStyle = "#c8282e"; g.beginPath(); g.arc(0, 8, 14, 0, 7); g.fill(); g.stroke(); g.restore();
  g.save(); g.translate(370, 150 + b(2)); g.font = "900 96px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeText("?!", 0, 6); g.fillStyle = "#c8282e"; g.fillText("?!", 0, 6); g.restore();
};
const drawPsst = (pp: Pen) => { const g = pp.g; g.beginPath(); g.ellipse(96, 56, 88, 46, 0, 0, 7); g.fillStyle = "#fbf8ee"; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke(); g.font = "900 44px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#5a3a7a"; g.fillText("psst", 96, 58); };
/** whispers: "psst" bubbles flying along an arc from a mouth to the Groom's ear (pure function of t) */
const whisper = (out: Stage, t: number, from: V3, to: V3, seed: number, n = 2) => {
  for (let i = 0; i < n; i++) { const u = (t * 0.7 + hh(seed, 7) + i / n) % 1; const s = 0.22 * (1 - 0.5 * u);
    out.fx.push({ key: "psst", cw: 192, ch: 112, draw: drawPsst, x: from[0] + (to[0] - from[0]) * u, y: from[1] + (to[1] - from[1]) * u + 0.35 * Math.sin(u * Math.PI), z: from[2] + (to[2] - from[2]) * u, w: s, h: s * 0.58, rot: 0.15 * Math.sin(u * 9) }); }
};
/** the herald's proclamation banner: parchment hanging from the staff's crossbar, open fraction u (0..1), tiny flutter state */
const PROC_H = 1.25, PROC_W = 1.0;
const drawProc = (pp: Pen, u: number, fl: number) => {
  const g = pp.g, H = 704, h = Math.max(40, Math.round(H * u)); g.lineJoin = g.lineCap = "round";
  g.save(); g.beginPath(); g.rect(0, 0, 512, h); g.clip();
  g.fillStyle = "#f4e4bc"; g.fillRect(22, 30, 468, H); for (let k = 0; k < 24; k++) { g.fillStyle = "rgba(170,120,60,.12)"; g.beginPath(); g.arc(40 + ((k * 97) % 430), 60 + ((k * 211) % 620), 18 + (k % 5) * 8, 0, 7); g.fill(); }
  g.lineWidth = 10; g.strokeStyle = "#8a1a22"; g.strokeRect(44, 52, 424, H - 100);
  const T = (s: string, y: number, sz: number, fill: string) => { g.font = `900 ${sz}px Georgia, 'Times New Roman', serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = sz / 7; g.strokeStyle = "#241726"; g.strokeText(s, 256, y, 420); g.fillStyle = fill; g.fillText(s, 256, y, 420); };
  T("HEAR YE!", 110, 50, "#241726");
  T("PLEASE", 240, 118, "#1e3a8a"); T("SUBSCRIBE", 390, 92, "#c8282e");
  g.fillStyle = "#c8282e"; g.beginPath(); g.arc(256, 540, 54, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = "#241726"; g.stroke(); g.fillStyle = "#f0c040"; g.beginPath(); g.moveTo(226, 556); g.lineTo(222, 520); g.lineTo(240, 534); g.lineTo(256, 510); g.lineTo(272, 534); g.lineTo(290, 520); g.lineTo(286, 556); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
  g.restore();
  // the bottom roller sits at the open edge, the top bar on its staff hooks
  const yb = Math.min(H - 20, h - 18 + fl * 2); g.fillStyle = "#8a5a32"; g.fillRect(10, yb - 16, 492, 32); g.lineWidth = 7; g.strokeStyle = "#241726"; g.strokeRect(10, yb - 16, 492, 32);
  for (const x of [10, 502]) { g.beginPath(); g.arc(x, yb, 18, 0, 7); g.fillStyle = "#e8b030"; g.fill(); g.stroke(); }
  g.fillStyle = "#5a3418"; g.fillRect(0, 4, 512, 30); g.strokeRect(0, 4, 512, 30);
};
/** a quick sparkle burst on a prop when its word lands (age s) */
const ping = (out: Stage, t: number, w: number, p: V3, seed: number, size = 0.16) => { const a = t - w + 0.05; if (a < 0 || a > 0.6) return; for (let i = 0; i < 3; i++) sparkle(out, a * 0.9 + i * 0.13, [p[0] + (hh(seed + i, 3) - 0.5) * 0.3, p[1] + (hh(seed + i, 4) - 0.3) * 0.25, p[2]], seed + i, size, 0.6); };
/** warm dust puffs blown out from the stamp's face on impact (age s) */
const stampDust = (out: Stage, age: number, p: V3) => { if (age < 0 || age > 0.8) return; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = 0.08 + 0.3 * Math.min(1, age / 0.5); puff(out, [p[0] + Math.cos(a) * r, p[1] + 0.03 + 0.12 * age, p[2] + Math.sin(a) * r * 0.5], 0.12 + 0.2 * age, (1 - age / 0.8) * 0.9, true); } };
/** crumbs flicked off the drumstick */
const crumbs = (out: Stage, t: number, src: V3, seed: number) => { for (let i = 0; i < 3; i++) { const ph = (t * 1.4 + i / 3 + hh(seed, i)) % 1, a = ph * 0.5, y = src[1] + 0.6 * a - 4.9 * a * a; if (y < 0.3) continue;
  out.fx.push({ key: "crumb", cw: 32, ch: 32, draw: (pp) => { const g = pp.g; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.fillStyle = "#c8843a"; g.fill(); g.lineWidth = 4; g.strokeStyle = KK; g.stroke(); }, x: src[0] + (hh(seed + i, 5) - 0.3) * 0.5 * a, y, z: src[2] + 0.1 * a, w: 0.03, h: 0.03 }); } };

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const mouthOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, 62, look, sc);
  const browOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, -42, look, sc);
  const earOf = (who: Who, at0: V3, side = 1) => headPt(cam, who, at0, 0, side * 4.6);
  const hand = (who: Who, at0: V3, pose: Pose, k = 0, side: "L" | "R" = "R") => bodyPt(cam, who, at0, handsOf(pose, k)[side]);
  /** the shoving crowd at the PRIVY door: side-on nobles leaning into each other, sweating */
  const shove = (n = 5, yells = false) => { for (let i = 0; i < n; i++) { const at0 = P.shove[i], dir: V3 = [at0[0] < 0.3 ? 1 : -1, 0, 0.2]; const hh2 = hauler(cam, t, out, NOB[(i + 2) % 6], at0, dir, "push", (t * 1.3 + i * 0.29) % 1); if (yells && i < 4) yell(out, t + i * 0.3, [hh2.hand[0], hh2.hand[1] + 0.75, hh2.hand[2]], cam.right.toArray() as V3, 300 + i, at0[0] < 0.3 ? -1 : 1); } };
  const sit = (at0: V3): V3 => [at0[0], at0[1], at0[2]];
  switch (id) {
    case 1: case 18: { // the hook (and its loop): nobles shove at the PRIVY door; one waves the golden roll; the Lord Chamberlain is aghast
      const end = id === 18;
      p({ who: GROOM, at: P.groomG, expr: end ? at(t, T_WOULD + 0.3, "smile_closed", "grin") : at(t, T_HELP, "smile_closed", "stern"), pose: "basin", look: end ? -0.3 : -0.85, k: wig(0.6) });
      p({ who: NOB[1], at: P.rollNoble, expr: "grin", pose: "goldroll", look: -0.5, k: wig(1.4), mirror: true });
      p({ who: CHAMB, at: P.chamb, expr: "shock", pose: "head", look: 0.7, k: wig(0.9) });
      shove(5, true);
      sweat(out, t, browOf(CHAMB, P.chamb, 0.7), 70);
      const roll = bodyPt(cam, NOB[1], P.rollNoble, handsOf("goldroll", wig(1.4)).R, 1, true); sparkle(out, t, [roll[0], roll[1] + 0.08, roll[2]], 71, 0.12); sparkle(out, t + 0.4, [roll[0] + 0.1, roll[1] - 0.05, roll[2]], 72, 0.09);
      const bs = hand(GROOM, P.groomG, "basin", wig(0.6)); sparkle(out, t + 0.2, [bs[0] + 0.12, bs[1] + 0.02, bs[2]], 73, 0.1);
      break;
    }
    case 2: { // close: the Groom's golden basin, ruff and towel; the shoving behind him
      p({ who: GROOM, at: P.groomG, expr: at(t, T_HELP, "smile_closed", "stern"), pose: "basin", look: -0.8, k: wig(0.6) });
      shove(5);
      const bs = hand(GROOM, P.groomG, "basin", wig(0.6)); sparkle(out, t, [bs[0] + 0.18, bs[1] + 0.03, bs[2]], 80, 0.09); sparkle(out, t + 0.35, [bs[0] - 0.12, bs[1] - 0.05, bs[2]], 81, 0.07);
      break;
    }
    case 3: { // the great hall: the king on his throne, a herald's fanfare, nobles bowing down the runner
      p({ who: KING, at: P.throneKing, expr: at(t, T_ENGLAND, "smile_closed", "grin"), pose: "hips", look: 0.1, noBlob: true });
      p({ who: HERALD, at: Ha(0.8, DAIS, -8.9), expr: "smile", pose: "trumpet", look: -0.4 });
      for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1; hauler(cam, t, out, NOB[i], Ha(sd * 1.45, 0, -7.7 + Math.floor(i / 2) * 1.0), [0, 0, -1], "push", 0.25 + 0.05 * Math.sin(t * 2 + i), false); }
      break;
    }
    case 4: { // the privy chamber: the Groom presents the velvet close stool
      p({ who: GROOM, at: P.groomP, expr: at(t, T_GROOM1, "smile", "grin"), pose: "offer", look: -0.6, k: wig(0.7) });
      ping(out, t, T_GROOM1, Pr(STOOL[0], STOOL_H + 0.15, STOOL[2] + 0.3), 90, 0.18);
      break;
    }
    case 5: { // close: the royal toilet box; glints run along the gilt nails
      for (let i = 0; i < 4; i++) sparkle(out, t + i * 0.3, Pr(STOOL[0] - 0.3 + i * 0.2, STOOL_H - 0.02, STOOL[2] + 0.27), 100 + i, 0.06);
      ping(out, t, T_BOX, Pr(STOOL[0], STOOL_H + 0.12, STOOL[2] + 0.2), 105, 0.14);
      break;
    }
    case 6: { // the Groom's kit: cloths, then the basin, then a proud pat of the towel
      const pose: Pose = t < T_BASIN - 0.1 ? "linen" : t < T_TOWEL - 0.1 ? "basin" : "hips";
      p({ who: GROOM, at: P.groomP, expr: t < T_TOWEL - 0.1 ? "smile" : "grin", pose, look: 0.2, k: wig(0.7) });
      const c = hand(GROOM, P.groomP, pose, wig(0.7));
      ping(out, t, T_CLOTHS, [c[0], c[1] + 0.1, c[2]], 110); ping(out, t, T_BASIN, [c[0], c[1] + 0.05, c[2]], 113);
      ping(out, t, T_TOWEL, bodyPt(cam, GROOM, P.groomP, [-80, 200]), 116, 0.2);
      break;
    }
    case 7: { // the king (behind his screen) eats; the doctor reads; the Groom writes it all down
      const kp = sit(P.king);
      p({ who: KING, at: kp, expr: at(t, T_EATS, "smile", "grin"), pose: "drumstick", look: 0.35, k: wig(1.6), noBlob: true });
      p({ who: DOC, at: P.doctor, expr: "neutral", pose: "magnify", look: 0.6, k: wig(0.5) });
      p({ who: GROOM, at: P.groomP, expr: "stern", pose: "ledger", look: -0.3, k: wig(0.9) });
      crumbs(out, t, hand(KING, kp, "drumstick", wig(1.6)), 120);
      const q0 = bodyPt(cam, GROOM, P.groomP, quillTip(handsOf("ledger", wig(0.9)).R)); drop(out, t, q0, 0.01, 121, 0.9, "#1a1a2a");
      break;
    }
    case 8: { // the doctor's magnifier over the ledger: "what comes out the other end"
      p({ who: DOC, at: P.doctor, expr: at(t, T_END, "neutral", "shock"), pose: "magnify", look: 0.4, k: wig(0.5) });
      if (t > T_END - 0.1) sweat(out, t, browOf(DOC, P.doctor, 0.4), 130);
      break;
    }
    case 9: { // the Groom alone at the gallery window: "So my career peaked... in the bathroom?"
      const g0 = Ga(2.6, 0, 5.6);
      p({ who: GROOM, at: g0, expr: t < T_PEAKED - 0.05 ? "neutral" : t < T_BATH - 0.05 ? "dazed" : "pained", pose: t < T_BATH - 0.05 ? "hips" : "shrug", look: t < T_BATH - 0.05 ? 0.6 : 0, k: wig(0.6) });
      for (let i = 0; i < 4; i++) { const ph = (t * 0.12 + i * 0.25) % 1; puff(out, Ga(3.0 - ph * 0.6, 2.4 - ph * 0.8 + 0.2 * Math.sin(t + i), 5.0 + i * 0.3), 0.05, 0.55, true); }
      break;
    }
    case 10: { // the secret: nobles with their ears to the PRIVY door; the Groom walks past them with the basin
      for (let i = 0; i < 3; i++) hauler(cam, t, out, NOB[i * 2], Ga(-0.1 + i * 0.6, 0, -4.55), [0, 0, -1], "push", 0.1 + 0.04 * Math.sin(t * 3 + i), i === 1);
      const gx = 1.45 - 0.3 * (t - SHOTS[9].a / FPS);
      p({ who: GROOM, at: Ga(gx, 0, -3.5), expr: at(t, T_SECRET5, "smile_closed", "smile"), pose: "basin", look: -0.7, k: wig(0.6) });
      break;
    }
    case 11: { // nobody closer: the Groom right at the king's shoulder
      const kp = sit(P.king), gp = Pr(STOOL[0] + 0.62, 0, STOOL[2] + 0.75);
      p({ who: KING, at: kp, expr: at(t, T_CLOSER, "smile", "grin"), pose: "hips", look: 0.5, noBlob: true });
      p({ who: GROOM, at: gp, expr: "smile_closed", pose: "ear", look: -0.8, k: wig(0.6) });
      break;
    }
    case 12: { // the king talks (speech bubble full of secrets), the Groom listens
      const kp = sit(P.king), gp = Pr(STOOL[0] + 0.62, 0, STOOL[2] + 0.75);
      p({ who: KING, at: kp, expr: t < T_LISTENS - 0.2 ? "smile" : "grin", pose: t < T_LISTENS - 0.2 ? "point" : "hips", look: 0.6, k: wig(0.8), noBlob: true });
      p({ who: GROOM, at: gp, expr: at(t, T_LISTENS, "neutral", "smile_closed"), pose: "ear", look: -0.8, k: wig(0.6) });
      if (t > T_TALKS - 0.3) { const v = smooth(prog(t, T_TALKS - 0.3, T_TALKS)), hd = headPt(cam, KING, kp, -250, 0), sz = 0.75 * (0.3 + 0.7 * v);
        out.fx.push({ key: `speech|${Math.floor(t * 8) % 8}`, cw: 512, ch: 330, draw: (pp) => drawSpeech(pp, Math.floor(t * 8) % 8), x: hd[0] + 0.5 * cam.right.x, y: hd[1] + 0.1, z: hd[2] + 0.5 * cam.right.z, w: sz, h: sz * 0.645 }); }
      break;
    }
    case 13: { // whispers from every side of the hall fly into the Groom's ear
      const gp = P.groomH, ear = earOf(GROOM, gp, -1);
      p({ who: GROOM, at: gp, expr: at(t, T_SECRET5 + 99, "smile_closed", "smile_closed"), pose: "ear", look: 0.0, k: wig(0.5) });
      const a = Ha(-3.0, 0, -4.2), b = Ha(0.4, 0, -4.6);
      p({ who: LADY[0], at: a, expr: "smile", pose: "shush", look: 0.6, k: wig(0.7) }); p({ who: NOB[3], at: b, expr: "nervous", pose: "shush", look: -0.6, k: wig(0.8) });
      whisper(out, t, mouthOf(LADY[0], a, 0.6), ear, 140); whisper(out, t + 0.3, mouthOf(NOB[3], b, -0.6), ear, 141);
      for (let i = 0; i < 3; i++) hauler(cam, t, out, NOB[(i + 4) % 6], Ha(-4.5 + i * 2.6, 0, -7.0), [i % 2 ? 1 : -1, 0, 0], "push", 0.2 + 0.05 * Math.sin(t * 2 + i), false);
      void T_HEARS;
      break;
    }
    case 14: { // trusted, feared, powerful: nobles back off sweating; the herald's PLEASE SUBSCRIBE proclamation (hold); rolled up on "Under"; Henry VII
      const gp = P.groomH, f2 = Math.round(t * FPS);
      if (t < T_POWERFUL + 0.2) {
        p({ who: GROOM, at: gp, expr: t < T_FEARED - 0.05 ? "smile_closed" : "stern", pose: t < T_FEARED - 0.05 ? "basin" : "hips", look: 0.2, k: wig(0.6) });
        const n1 = Ha(0.35 + 0.4 * smooth(prog(t, T_FEARED - 0.1, T_FEARED + 0.4)), 0, -2.0), n2 = Ha(-2.6 - 0.4 * smooth(prog(t, T_FEARED - 0.1, T_FEARED + 0.4)), 0, -3.4);
        p({ who: NOB[0], at: n1, expr: at(t, T_FEARED, "nervous", "shock"), pose: "plead", look: -0.7 }); p({ who: NOB[5], at: n2, expr: at(t, T_FEARED, "nervous", "shock"), pose: "head", look: 0.6, k: wig(0.8) });
        if (t > T_TRUSTED) { sweat(out, t, browOf(NOB[0], n1, -0.7), 150); sweat(out, t + 0.4, browOf(NOB[5], n2, 0.6), 151); }
      }
      // the herald with his staff + banner (visible from "powerful" on): unrolled before the hold, rolled up as line 8 starts
      const hp = P.herald, u = scrollOpen(t);
      if (t < T_HOLD1 + 0.5) p({ who: HERALD, at: hp, expr: t < T_HOLD1 ? "grin" : "smile", pose: "scroll", look: 0.3, k: wig(0.4) });
      const top = bodyPt(cam, HERALD, hp, [150, -268]);
      if (u > 0.01) { const uq = Math.round(u * 12) / 12, fl = Math.floor(t * 6) % 2, r = cardRightOf(cam, hp);
        out.fx.push({ key: `proc|${uq}|${fl}`, cw: 512, ch: Math.max(40, Math.round(704 * uq)), draw: (pp) => drawProc(pp, uq, fl),
          x: top[0] + r[0] * (PROC_W / 2 - 0.04) + 0.02 * cam.right.x, y: top[1] - (PROC_H * uq) / 2 + 0.05, z: top[2] + r[2] * (PROC_W / 2 - 0.04) + 0.02, w: PROC_W, h: Math.max(0.07, PROC_H * uq) }); }
      // Henry VII on the throne (the glide after the hold), the Groom with his ledger at his side
      if (t > T_HOLD1 - 0.2) {
        p({ who: HENRY, at: P.throneKing, expr: at(t, T_HENRY, "smile_closed", "grin"), pose: "point", look: -0.4, k: wig(0.5), noBlob: true });
        p({ who: GROOM, at: Ha(-1.15, DAIS, -8.6), expr: "smile_closed", pose: "ledger", look: 0.6, k: wig(0.8) });
      }
      void T_HOLD0; void T_UNDER; void f2;
      break;
    }
    case 15: { // the treasury: the Groom drops coins into the stacks, Henry VII leans in; the abacus, the ledger
      const gp = P.groomT;
      p({ who: GROOM, at: gp, expr: at(t, T_MONEY, "smile", "grin"), pose: "coins", look: 0.3, k: wig(0.7) });
      p({ who: HENRY, at: P.henry7, expr: at(t, T_HELPS, "smile_closed", "grin"), pose: "hips", look: -0.7, k: wig(0.5) });
      const c = hand(GROOM, gp, "coins", wig(0.7)); for (let i = 0; i < 3; i++) coinFall(out, t + i * 0.23, [c[0], c[1] - 0.05, c[2]], TDESK_H + 0.04, 160 + i);
      sparkle(out, t, Tr(TDESK[0] - 0.5, TDESK_H + 0.15, TDESK[2] - 0.25), 165, 0.1);
      break;
    }
    case 16: { // centuries: the Groom waits by the PRIVY door while the year board flips; his beard grows long and white
      const old = t > T_CENT + 0.3, gp = Ga(1.45, 0, -3.6);
      p({ who: old ? GROOM2 : GROOM, at: gp, expr: old ? "dazed" : "neutral", pose: "basin", look: -0.5, k: wig(0.4) });
      for (let i = 0; i < 3; i++) { const ph = (t * 0.2 + i / 3) % 1; puff(out, Ga(-0.2 + i * 0.7, 2.6 - ph * 1.6, -4.4), 0.06, 0.5, true); }
      break;
    }
    case 17: { // 1901: the bearded king brings the stamp down: ABOLISHED (dust out from under it)
      const ep = P.edward, k = stampK(t);
      p({ who: EDWARD, at: ep, expr: at(t, T_ENDED, "stern", "grin"), pose: "stamp", look: 0.1, k });
      const face = bodyPt(cam, EDWARD, ep, stampFace(handsOf("stamp", k).R));
      stampDust(out, t - T_ENDED, [face[0], ODESK_H + 0.02, face[2]]);
      break;
    }
  }
  void T_FIGHT; void T_COMES; void T_HOLD0; void T_HOLD1; void SIT; void ODESK; void clamp01; void T_HELPS;
  return out;
};
/** world right axis of a yaw billboard at p */
function cardRightOf(cam: CamInfo, p: V3): V3 { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], l = Math.hypot(dx, dz) || 1; return [dz / l, 0, -dx / l]; }
export { FPS };
void bodySide; void fxShadow; void fxContact; void LIGHTS; void spray; void smoke; void splash; void ring; void yell; void thrown; void shards; void rigS; void rigFront; void handsOf; void bodyToCard; void GROOM2;
