// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, fxBurst, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, toonHeight, COOK_LOOK, kingLook, courtLook } from "./rigcast";
import type { Look } from "./rig";
import { LINE_T } from "./timing";
import { FPS, SHOTS, V3, smooth, clamp01, P, crownSlip, singed, seatedAt, chairAt, T_KITCHEN, T_KING1, T_STATUE, T_NOSE, T_SHEET, T_FOLDS, T_LAUGHS, T_SLIPS, T_DRAGS,
  T_GRINS, T_STOPS, T_BOILING, T_WITCH, T_GRABS, T_WHOOSH, T_EXCUSE, T_HAPPY, T_HOTTER, T_TASTES, T_SECONDS, T_CHARGES, T_WOULD, T_REACHES, T_BLACK, T_BURNS, T_PAPER0, T_FILLS, T_SITS } from "./story";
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
const COOK: Who = { i: 1, o: MATH, okey: "cook", rig: COOK_LOOK };
/** the king's look changes with the story (crown slip, singed brows): the state is part of the cache key */
const kingAt = (t: number): Who => { const sl = Math.round(crownSlip(t) * 6) / 6, sg = singed(t); return { i: 2, o: CHIEF, okey: `king|${sl}|${sg ? 1 : 0}`, rig: kingLook(sl, sg) }; };
const CROWD: Who[] = [0, 1, 2, 3, 4].map((v) => ({ i: 10 + v, o: crew(v), okey: `court${v}`, rig: courtLook(v) }));
const L = LEAD;
/** reaction switch: a before the word, b after (0-3 f lead) */
const at = (t: number, w: number, a: Expr, b: Expr) => (t < w - L ? a : b);
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = lidAt(t, r.who.i, []);
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" ? 0 : blink, facing: r.facing ?? 0 };
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
  if (r.mirror) pl.mirror = true;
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

/** everyone with a face in shot `id` at time t.
 *  TODO(story): one case per shot, like src/videos/planes/cast.ts. put() = a standing rig card + contact shadow;
 *  expr: neutral smile smile_closed grin laugh shock nervous stern ...; pose: point hold belly chalk ...;
 *  k = pose phase 0..1 (wig(speed) loops it); reaction swaps via at(t, wordTime, before, after) land 2 f early. */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const K = kingAt(t), lift = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
  const crowdYard = (ex: Expr = "neutral", ex2: Expr = "neutral") => {
    put(cam, t, out, { who: CROWD[0], at: P.yCourt0, expr: ex, k: wig(0.5) });
    put(cam, t, out, { who: CROWD[2], at: P.yGuard0, expr: ex2, mirror: true });
    put(cam, t, out, { who: CROWD[3], at: P.yGuard1, expr: "stern" });
    put(cam, t, out, { who: CROWD[1], at: P.yCourt1, expr: ex, k: wig(0.4) });
  };
  const cookStir = (ex: Expr = "nervous", look = -0.5) => put(cam, t, out, { who: COOK, at: P.yCook, expr: ex, pose: "stir", k: wig(0.8), look, noBlob: true });
  /** the king in his chair (lowered behind the solid skirt) or standing by the fire */
  const kingYard = (ex: Expr, pose?: Pose, k = 0) => {
    if (seatedAt(t)) { const cp = chairAt(t); put(cam, t, out, { who: K, at: [cp[0], -0.38, cp[2] - 0.05], expr: ex, pose, k, noBlob: true, look: 0.4 }); }
    else put(cam, t, out, { who: K, at: P.yKing, expr: ex, pose, k, look: 0.4 });
  };
  switch (id) {
    case 1: { // hook: cook worried-but-focused stirring, king pointing and laughing
      cookStir(at(t, T_PAPER0, "stern", "nervous"), -0.6);
      put(cam, t, out, { who: K, at: [-0.95, 0, -0.75], expr: "laugh", pose: "point", k: wig(1.6), look: 0.6 });
      break;
    }
    case 2: { // kitchen: the king looms in the door with the kitchen key
      put(cam, t, out, { who: K, at: P.kKing, expr: at(t, T_KING1, "stern", "grin"), pose: "key", k: wig(1.2), look: -0.5 });
      put(cam, t, out, { who: COOK, at: P.kCook, expr: at(t, T_KITCHEN, "nervous", "shock"), look: 0.5 });
      break;
    }
    case 3: { // square: the king proud under his nose
      put(cam, t, out, { who: K, at: P.sKing, expr: at(t, T_NOSE, "smile_closed", "grin"), pose: "point", k: smooth((t - T_STATUE) / 0.5), look: 0.4 });
      put(cam, t, out, { who: CROWD[4], at: P.sCourt, expr: "nervous" });
      put(cam, t, out, { who: CROWD[2], at: P.sGuard, expr: "stern", mirror: true });
      break;
    }
    case 4: { // kitchen: sheet -> fold -> fill
      put(cam, t, out, { who: COOK, at: P.kCookT, expr: t < T_FOLDS ? "neutral" : "smile_closed", pose: t < T_FOLDS - 0.2 ? "sheet" : t < T_FILLS ? "reach" : "hold", k: wig(0.8), look: 0 });
      void T_SHEET;
      break;
    }
    case 5: { // "Paper? On fire?" the king laughs, the crown slips
      cookStir("stern", -0.4);
      put(cam, t, out, { who: K, at: P.yKing, expr: at(t, T_LAUGHS, "shock", "laugh"), pose: t < T_LAUGHS ? "point" : "belly", k: wig(2.2), look: 0.4 });
      crowdYard(at(t, T_LAUGHS, "neutral", "laugh"), "grin");
      void T_SLIPS;
      break;
    }
    case 6: { // the chair
      cookStir("neutral", -0.3);
      if (!seatedAt(t)) { const cp = chairAt(t); put(cam, t, out, { who: K, at: [cp[0] - 0.55, 0, cp[2] + 0.2], expr: "grin", pose: "reach", k: wig(1), look: 0.5 }); }
      else kingYard("smile_closed");
      crowdYard("neutral", "stern");
      void T_DRAGS;
      break;
    }
    case 7: cookStir("stern", -0.5); kingYard(at(t, T_SITS, "grin", "nervous")); break;
    case 8: cookStir("neutral", -0.5); break;
    case 9: cookStir("nervous", -0.6); kingYard("grin"); break;
    case 10: { cookStir(at(t, T_STOPS, "nervous", "smile_closed"), -0.6); kingYard(at(t, T_REACHES, "grin", t < T_STOPS ? "grin" : "shock")); void T_GRINS; void T_BLACK; break; }
    case 11: cookStir(at(t, T_BOILING, "neutral", "smile"), -0.6); kingYard(at(t, T_BOILING, "nervous", "shock")); break;
    case 12: { // "Witchcraft!" grabs an empty paper pot and holds it over the fire
      cookStir(at(t, T_GRABS, "neutral", "nervous"), -0.7);
      const u = smooth((t - T_GRABS) / 0.8), from = chairAt(t), p: V3 = [from[0] + (P.yKingHold[0] - from[0]) * u, 0, from[2] + (P.yKingHold[2] - from[2]) * u];
      put(cam, t, out, { who: K, at: p, expr: at(t, T_WITCH, "shock", "stern"), pose: t > T_GRABS ? "potup" : "point", k: wig(1), look: 0.5 });
      crowdYard("nervous", "nervous");
      break;
    }
    case 13: { // whoosh; eyebrows gone
      cookStir(at(t, T_WHOOSH, "nervous", "shock"), -0.8);
      put(cam, t, out, { who: K, at: P.yKingHold, expr: t < T_WHOOSH ? "stern" : t < T_WHOOSH + 0.5 ? "shock" : "dazed", pose: t < T_WHOOSH ? "potup" : "lift", k: wig(1), look: 0.3 });
      crowdYard(at(t, T_WHOOSH, "neutral", "shock"), "shock");
      break;
    }
    case 14: { // the cook asks the narrator
      put(cam, t, out, { who: COOK, at: P.yCook, expr: at(t, T_HAPPY, "smile", "grin"), pose: "ask", k: wig(0.7), look: 0, noBlob: true });
      put(cam, t, out, { who: K, at: P.yKingHold, expr: "dazed", look: 0.6 });
      void T_EXCUSE;
      break;
    }
    case 15: put(cam, t, out, { who: COOK, at: P.kCookB, expr: at(t, T_HOTTER, "smile", "grin"), pose: "point", k: smooth((t - T_HOTTER) / 0.5), mirror: true, look: -0.5 }); break;
    case 16: cookStir("smile_closed", -0.5); break;
    case 17: break;
    case 18: { // banquet: tastes, seconds, charges one nose
      put(cam, t, out, { who: K, at: [P.hKing[0], -0.16, P.hKing[2]], expr: t < T_TASTES ? "neutral" : t < T_CHARGES ? "smile_closed" : "shock", pose: t > T_TASTES && t < T_CHARGES ? "spoon" : t > T_CHARGES ? "belly" : undefined, k: wig(1.3), noBlob: true, look: 0.4 });
      put(cam, t, out, { who: COOK, at: P.hCook, expr: at(t, T_CHARGES, "smile", "grin"), pose: t > T_CHARGES ? "point" : "hips", k: smooth((t - T_CHARGES) / 0.4), mirror: t > T_CHARGES, look: -0.5 });
      put(cam, t, out, { who: CROWD[1], at: P.hCourt, expr: at(t, T_SECONDS, "neutral", "grin") });
      break;
    }
    case 19: { // the question
      put(cam, t, out, { who: COOK, at: P.sCook, expr: "smile_closed", pose: "hips", look: -0.4 });
      put(cam, t, out, { who: K, at: P.sKing2, expr: "nervous", look: 0.3 });
      void T_WOULD;
      break;
    }
    default: { // follow: dusk courtyard
      cookStir("smile", -0.5);
      put(cam, t, out, { who: K, at: P.yKing, expr: "smile_closed", pose: "belly", k: wig(1) });
      crowdYard("smile", "neutral");
      break;
    }
  }
  void burst; void T_BURNS; void lift; void clamp01;
  void add;
  return out;
};
export { FPS };
