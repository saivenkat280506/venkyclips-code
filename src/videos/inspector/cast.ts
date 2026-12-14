// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, fxBurst, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, toonHeight, INSP_LOOK, FORE_LOOK, workerLook, TEACH_LOOK, SAM_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { LINE_T } from "./timing";
import { FPS, SHOTS, V3, smooth, clamp01, P, at as atSet, marchX, PAINT_X, F_NUT16, T_BAD, T_REPLACED, T_PERSONALLY, T_FIX1, T_INSP1, T_TAPS, T_SQUINTS,
  T_BEST, T_SEEN, T_REWIND, T_OFF2, T_SWITCH, T_WITNESS, T_SHORT, T_PIPE, T_TOP, T_NAME1, T_TEACHER, T_MAGAZINE, T_CHECK1, T_EVENING, T_WIPE, T_LOOKS } from "./story";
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; lift?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean };
// the cast: the inspector (hero), the foreman, three painters / fitters, the teacher and Sam (rig Looks in rigcast.ts)
const INS: Who = { i: 1, o: MATH, okey: "insp", rig: INSP_LOOK }, FORE: Who = { i: 2, o: CHIEF, okey: "fore", rig: FORE_LOOK };
const W: Who[] = [0, 1, 2].map((v) => ({ i: 10 + v, o: crew(v), okey: `work${v}`, rig: workerLook(v) }));
const TEACH: Who = { i: 5, o: MATH, okey: "teach", rig: TEACH_LOOK }, SAM: Who = { i: 6, o: CHIEF, okey: "sam", rig: SAM_LOOK };
const L = LEAD;
/** reaction switch: a before the word, b after (0-3 f lead) */
const at = (t: number, w: number, a: Expr, b: Expr) => (t < w - L ? a : b);
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = lidAt(t, r.who.i, []);
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" ? 0 : blink, facing: r.facing ?? 0 };
  const sc = (r.scale ?? 1) * 1.12; // the rig cast stands ~1.8 m next to the 1.5 m cars
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, sc);
  if (r.mirror) pl.mirror = true;
  out.places.push(pl);
  if (!r.noBlob) blob(out, x, y, z, sc);
};
const add = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
/** a burst card (impact / pop) */
const burst = (out: Stage, t: number, t0: number, pos: V3, size: number) => {
  if (t < t0 || t >= t0 + 6 / FPS) return;
  const u = (t - t0) / (6 / FPS);
  out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: pos[0], y: pos[1], z: pos[2], w: size, h: size });
};

const Pa = (x: number, z: number): V3 => atSet("paint", x, 0, z), Fa = (x: number, z: number): V3 => atSet("factory", x, 0, z);
/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  switch (id) {
    case 1: // hook: wiping #12 off the broken car; nobody smiles
      p({ who: W[0], at: P.pW0, expr: "stern", pose: "rag", k: wig(1.7), look: 1 });
      p({ who: W[1], at: P.pW1, expr: "nervous", pose: "hold", k: 0.3, look: -1 });
      p({ who: FORE, at: P.pFore, expr: "nervous", look: -0.6 });
      break;
    case 2:
      p({ who: W[1], at: P.fW1far, expr: "neutral", pose: "reach", k: wig(0.8) });
      p({ who: W[0], at: P.fW0far, expr: "smile", pose: "rag", k: wig(1.2), look: 1 });
      p({ who: INS, at: P.fInspEnd, expr: "stern", pose: "notepad", k: wig(0.5) });
      break;
    case 3:
      p({ who: W[2], at: P.fW2, expr: "smile_closed", pose: "brush", k: wig(1.4), look: 1 });
      p({ who: INS, at: P.fInspEnd, expr: "stern", pose: "notepad", k: wig(0.6), look: -0.5 });
      break;
    case 4:
      p({ who: INS, at: P.fInsp3, expr: at(t, T_BAD, "neutral", "stern"), pose: "point", k: smooth((t - T_BAD + 0.4) / 0.4), mirror: true, look: -1 });
      p({ who: FORE, at: P.fFore3, expr: at(t, T_REPLACED, "nervous", "shock"), look: 1 });
      break;
    case 5:
      p({ who: INS, at: P.fInsp3, expr: at(t, T_PERSONALLY, "stern", "smile_closed"), pose: "notepad", k: wig(0.6), look: -0.3 });
      p({ who: FORE, at: P.fFore3, expr: "nervous", look: 1 });
      break;
    case 6:
      p({ who: FORE, at: P.fFore5, expr: at(t, T_EVENING, "neutral", "nervous"), pose: "hips" });
      p({ who: W[0], at: P.fW5a, expr: "dazed", pose: "shrug", k: wig(0.5), look: 0.5 });
      p({ who: W[1], at: P.fW5b, expr: "nervous", look: -0.6 });
      p({ who: W[2], at: P.fW5c, expr: "pained", look: 0.2 });
      break;
    case 7:
      p({ who: FORE, at: P.fFore5, expr: at(t, T_FIX1, "nervous", "grin"), pose: t < T_FIX1 - 0.1 ? "think" : "point", k: smooth((t - T_FIX1) / 0.4) });
      p({ who: W[0], at: P.fW5a, expr: at(t, T_INSP1, "nervous", "shock"), look: 1 });
      p({ who: W[1], at: P.fW5b, expr: at(t, T_INSP1, "neutral", "laugh"), look: -1, k: wig(1) });
      break;
    case 8:
      p({ who: INS, at: Fa(marchX(t), 1.0), expr: "stern", pose: "notepad", k: wig(0.8), lift: 0 });
      p({ who: FORE, at: P.fFore9, expr: "nervous", look: -1 });
      break;
    case 9:
      p({ who: INS, at: P.fInsp7, expr: t < T_SQUINTS - 0.1 ? at(t, T_LOOKS, "neutral", "stern") : "stern", pose: t > T_TAPS - 0.2 && t < T_SQUINTS ? "tap" : "notepad",
        k: t > T_TAPS - 0.2 && t < T_SQUINTS ? (t - T_TAPS + 0.2) * 1.2 : wig(0.6), look: 1 });
      p({ who: FORE, at: P.fFore9, expr: "nervous", look: -1 });
      break;
    case 10:
      p({ who: INS, at: P.fInsp7, expr: at(t, T_BEST, "neutral", "grin"), pose: "point", k: smooth((t - T_BEST + 0.3) / 0.4), look: 0.4 });
      p({ who: FORE, at: P.fFore9, expr: at(t, T_SEEN, "nervous", "smile_closed"), look: -1 });
      p({ who: W[0], at: P.fW9a, expr: at(t, T_SEEN, "nervous", "grin"), look: -1 });

      break;
    case 11:
      if (t < T_REWIND - 0.3) p({ who: FORE, at: Pa(PAINT_X[0] - 1.9, 0.9), expr: "whistle", look: 1, k: wig(1) });
      break;
    case 12:
      p({ who: W[0], at: P.pW0b, expr: "stern", pose: "rag", k: t > T_WIPE - 0.2 ? wig(1.8) : 0.2, look: 1 });
      p({ who: W[1], at: P.pW1b, expr: "stern", pose: "rag", k: t > T_OFF2 - 0.3 ? wig(1.8) : 0.2, look: 1 });
      p({ who: FORE, at: Pa(0.0, -1.6), expr: "nervous", look: -0.5 });
      break;
    case 13: {
      const done = t > T_SWITCH - 0.15;
      p({ who: W[0], at: done ? Pa(-3.6, 1.4) : P.pW0b, expr: done ? "grin" : "smile_closed", pose: done ? "hips" : "brush", k: wig(1.5), look: 1 });
      p({ who: W[1], at: done ? Pa(3.6, 1.5) : P.pW1b, expr: done ? "grin" : "smile_closed", pose: done ? "hips" : "brush", k: wig(1.3), look: done ? -1 : 1 });
      break;
    }
    case 14:
      p({ who: W[0], at: Pa(1.2, 1.55), expr: at(t, T_WITNESS, "smile_closed", "laugh"), pose: "belly", k: wig(1.2), look: 1 });
      p({ who: FORE, at: Pa(2.2, -1.5), expr: "smile_closed", pose: "hips", look: 1 });
      break;
    case 15:
      if (t > T_SHORT - 0.5) break; // the macro on the bolt: no faces behind it
      p({ who: INS, at: P.bInsp, expr: "stern", pose: "point", k: 0.5 });
      p({ who: FORE, at: P.bFore, expr: "nervous", look: -1 });
      break;
    case 16:
      p({ who: FORE, at: P.bFore, expr: at(t, T_TOP, "smile_closed", "grin"), pose: "hips", look: -0.5 });
      p({ who: W[2], at: P.bW, expr: at(t, T_PIPE, "neutral", "grin"), look: -1 });
      break;
    case 17:
      if (t < F_NUT16 / FPS) p({ who: INS, at: P.fInsp7, expr: "stern", pose: "notepad", k: wig(0.8), look: 1 });
      else { p({ who: INS, at: P.bInsp, expr: "stern", pose: "notepad", k: wig(0.8), look: 0.6 }); p({ who: FORE, at: P.bFore, expr: "smile_closed", look: -1 }); }
      break;
    case 18:
      p({ who: TEACH, at: P.cTeach, expr: at(t, T_NAME1, "neutral", "smile_closed"), pose: "chalk", k: smooth((t - T_TEACHER) / 1.2), look: 1 });
      p({ who: SAM, at: P.cSam, expr: at(t, T_NAME1, "nervous", "grin"), look: -1, scale: 0.8 });
      break;
    case 19:
      p({ who: FORE, at: P.bForeMag, expr: at(t, T_MAGAZINE, "smile", "grin"), pose: "point", k: smooth((t - T_MAGAZINE) / 0.5), look: 1 });
      break;
    case 20:
      p({ who: INS, at: P.fInsp7, expr: at(t, T_CHECK1, "stern", "smile_closed"), pose: "notepad", k: wig(0.6), look: 1 });
      p({ who: FORE, at: P.fFore20, expr: "whistle", look: -1 });
      break;
  }
  void add; void burst; void clamp01; void T_REWIND;
  return out;
};
export { FPS };
