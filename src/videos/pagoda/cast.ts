// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodySide, fxShadow, fxContact, fxBurst, Outfit, Expr, FrontOpts, SideOpts, MATH, CHIEF, crew, Pose } from "./toon";
import { rigFront, toonHeight, BUILDER_LOOK, RULER_LOOK, BWIFE_LOOK, ywifeLook, YUHAO_LOOK, SHEN_LOOK, workerLook } from "./rigcast";
import type { Look } from "./rig";
import { LINE_T } from "./timing";
import { FPS, SHOTS, V3, smooth, clamp01, P, IN, pagPt, ladderPt, CLIMB, F_STOMP, F_WOB0, T_GOLD0, T_PAGODA, T_STEP, T_DANCE, T_FAST, T_TILES0, T_UP, T_WOBBLES,
  T_ANGRIER, T_BOSS, T_CARPENTER, T_SENDS, T_RIVAL, T_HAIRPIN, T_QUESTION, T_LAUGHS, T_EASY, T_BOARDS, T_NAIL, T_GIANT, T_HAIRPIN2, T_H0, T_H1, T_H2,
  T_STILL, T_STANDS, T_STOMPS, T_WROTE, T_CLOSED, T_PAY, F } from "./story";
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; lift?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; roll?: number };
// the pagoda cast (rig Looks in rigcast.ts); o = toon outfit, only used for side views (never here)
const BUILDER: Who = { i: 1, o: MATH, okey: "builder", rig: BUILDER_LOOK }, RULER: Who = { i: 2, o: CHIEF, okey: "ruler", rig: RULER_LOOK };
const BWIFE: Who = { i: 3, o: MATH, okey: "bwife", rig: BWIFE_LOOK }, YUHAO: Who = { i: 5, o: MATH, okey: "yuhao", rig: YUHAO_LOOK };
const SHEN: Who = { i: 6, o: MATH, okey: "shen", rig: SHEN_LOOK };
const ywife = (pin: boolean, bite = false): Who => ({ i: 4, o: MATH, okey: `ywife|${pin ? 1 : 0}|${bite ? 1 : 0}`, rig: ywifeLook(pin, bite) });
const WORKER: Who[] = [0, 1, 2].map((v) => ({ i: 10 + v, o: crew(v), okey: `worker${v}`, rig: workerLook(v) }));
const L = LEAD;
/** reaction switch: a before the word, b after (0-3 f lead) */
const at = (t: number, w: number, a: Expr, b: Expr) => (t < w - L ? a : b);
const put = (cam: CamInfo, t: number, out: Stage, r: Role) => {
  const [x, y, z] = r.at, blink = lidAt(t, r.who.i, []);
  const fo: FrontOpts = { mode: "stand", expr: r.expr, pose: r.pose, k: r.k ?? 0, look: r.look ?? 0, blink: r.expr === "laugh" ? 0 : blink, facing: r.facing ?? 0 };
  const pl = person(cam, r.who, x, y, z, { side: false, mirror: false }, fo, {} as SideOpts, r.scale ?? 1);
  if (r.mirror) pl.mirror = true;
  if (r.roll) pl.roll = r.roll;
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
  /** someone standing on the second floor of the swaying pagoda (storey-1 local spot) */
  const onFloor = (who: Who, sp: V3, r: Omit<Role, "who" | "at">) => { const o = pagPt(id, t, 1, sp[0], sp[1], sp[2]); put(cam, t, out, { ...r, who, at: o.p, roll: o.roll, noBlob: sp[1] < 0 || r.noBlob }); };
  /** hammer phase so the down-stroke lands on each "hammer" */
  const hamK = (t0: number) => 0.5 + 0.5 * clamp01((t - t0 + 0.35) / 0.35);
  switch (id) {
    case 1: { // hook: the bribe at the moon gate, the builder peeking from behind the jar; then the ruler clinging to the wobbling tower
      if (t >= F_WOB0 / FPS) { onFloor(RULER, IN.rulerFront, { expr: "shock", pose: "grip", k: wig(1.6), look: 0.3 }); put(cam, t, out, { who: WORKER[0], at: [-2.2, 0, 6.2], expr: "shock", look: 0.5 }); break; }
      put(cam, t, out, { who: BWIFE, at: P.yBW, expr: "smile_closed", pose: "offerE", k: wig(0.6), look: 0.6 });
      put(cam, t, out, { who: ywife(false), at: P.yYW, expr: at(t, T_GOLD0, "shock", "grin"), pose: "reach", k: wig(0.4), look: -0.6, mirror: true });
      put(cam, t, out, { who: BUILDER, at: P.yB, expr: "nervous", look: 0.8, noBlob: true });
      break;
    }
    case 2: { // Hangzhou: the ruler climbs the ladder, the builder steadies it, workers
      const c = ladderPt(2, t, ...CLIMB[2]);
      put(cam, t, out, { who: RULER, at: c.p, roll: c.roll, expr: at(t, T_PAGODA, "smile_closed", "nervous"), pose: "grip", k: wig(1.1), look: 0.3, noBlob: true });
      put(cam, t, out, { who: BUILDER, at: [3.1, 0, 6.3], expr: "nervous", pose: "reach", k: wig(0.8), look: -0.5 });
      put(cam, t, out, { who: WORKER[0], at: P.sW0, expr: "neutral", pose: "hammer", k: wig(0.9) });
      put(cam, t, out, { who: WORKER[1], at: P.sW1, expr: "neutral", pose: "plank", look: -0.4 });
      break;
    }
    case 3: { // inside: every step makes it sway
      onFloor(RULER, IN.ruler, { expr: at(t, T_STEP, "stern", "shock"), pose: "grip", k: wig(1.3), look: 0.4 });
      onFloor(BUILDER, IN.builder, { expr: "nervous", pose: "think", look: -0.6 });
      break;
    }
    case 4: onFloor(RULER, IN.ruler, { expr: at(t, T_DANCE, "shock", "stern"), pose: t < T_DANCE ? "grip" : "point", k: t < T_DANCE ? wig(1.6) : smooth((t - T_DANCE) / 0.4), look: 0.5 }); break;
    case 5: { // the builder thinks fast, then points up at the bare top
      put(cam, t, out, { who: BUILDER, at: P.sBuilder, expr: t < T_FAST ? "nervous" : t < T_TILES0 ? "neutral" : "smile", pose: t < T_TILES0 - 0.1 ? "think" : "point", k: smooth((t - T_TILES0) / 0.4), look: 0.3 });
      put(cam, t, out, { who: RULER, at: P.sRuler, expr: "stern", look: -0.6, mirror: true });
      break;
    }
    case 6: { // tiles go up, basket after basket: three porters walk to the pagoda
      for (let i = 0; i < 3; i++) {
        const u = ((t - T_UP + 0.6) * 0.32 + i * 0.33) % 1, x = -9.5 + 6.5 * u, z = 7.6 - 2.0 * u + i * 0.5;
        put(cam, t, out, { who: WORKER[i], at: [x, 0.03 * Math.abs(Math.sin(t * 7 + i)), z], expr: i === 1 ? "pained" : "neutral", pose: "pole", k: wig(0.9), look: 0.6 });
      }
      put(cam, t, out, { who: BUILDER, at: [-1.4, 0, 8.6], expr: "grin", pose: "point", k: 0.3, look: -0.3, mirror: true });
      break;
    }
    case 7: { // the ruler climbs again ... it wobbles exactly as before (inside)
      if (Math.round(t * FPS) < F(T_WOBBLES) - 6) { const c = ladderPt(7, t, ...CLIMB[7]); put(cam, t, out, { who: RULER, at: c.p, roll: c.roll, expr: "smile_closed", pose: "grip", k: wig(1), look: 0.3, noBlob: true });
        put(cam, t, out, { who: BUILDER, at: [2.55, 0, 6.6], expr: "smile", pose: "reach", k: wig(0.8), look: -0.5 }); }
      else { onFloor(RULER, IN.ruler, { expr: "shock", pose: "grip", k: wig(1.8), look: 0.6 }); onFloor(BUILDER, IN.builder, { expr: "nervous", pose: "grip", k: wig(1.4), look: -0.6 }); }
      break;
    }
    case 8: { // heavier tower, angrier boss
      put(cam, t, out, { who: RULER, at: P.sRuler, expr: at(t, T_ANGRIER, "stern", "shock"), pose: "point", k: smooth((t - T_BOSS + 0.6) / 0.4), look: -0.6, mirror: true });
      put(cam, t, out, { who: BUILDER, at: P.sBuilder2, expr: "nervous", pose: "shrug", k: wig(0.7), look: 0.5 });
      put(cam, t, out, { who: WORKER[2], at: [-3.6, 0, 3.6], expr: "nervous", pose: "pole", k: 0.2, look: 0.4 });
      break;
    }
    case 9: { // Yu Hao planing at his bench
      put(cam, t, out, { who: YUHAO, at: P.yYH, expr: at(t, T_CARPENTER, "neutral", "smile_closed"), pose: "reach", k: wig(1.2), look: 0.2, noBlob: true });
      put(cam, t, out, { who: ywife(false), at: [2.9, 0, -3.4] as V3, expr: "smile", look: -0.6, scale: 1 });
      break;
    }
    case 10: { // the lane: the builder hands his wife the pin, she sets off toward the pagoda
      const go = smooth((t - T_SENDS - 0.4) / 2.4), w: V3 = [P.lW[0] + 0.2 * go, 0.025 * Math.abs(Math.sin(t * 8)) * (go > 0 && go < 1 ? 1 : 0), P.lW[2] - 7.5 * go];
      put(cam, t, out, { who: BUILDER, at: P.lB, expr: at(t, T_RIVAL, "nervous", "smile_closed"), pose: t < T_SENDS ? "pinup" : "point", k: 0.4, look: -0.6, mirror: true });
      put(cam, t, out, { who: BWIFE, at: w, expr: "smile_closed", pose: t < T_SENDS ? "hips" : "pinup", k: wig(0.6), look: 0.4 });
      break;
    }
    case 11: { // at the moon gate: the hairpin across, Yu Hao's wife melts
      put(cam, t, out, { who: BWIFE, at: P.yBW, expr: "smile_closed", pose: t > T_HAIRPIN - 0.3 ? "offerE" : "offer", k: wig(0.6), look: 0.6 });
      put(cam, t, out, { who: ywife(false), at: P.yYW, expr: at(t, T_HAIRPIN, "neutral", "grin"), pose: t > T_HAIRPIN ? "reach" : undefined, k: wig(0.4), look: -0.6, mirror: true });
      put(cam, t, out, { who: BUILDER, at: P.yB, expr: at(t, T_QUESTION, "nervous", "smile_closed"), look: 0.8, noBlob: true });
      break;
    }
    case 12: { // Yu Hao hears it and laughs
      put(cam, t, out, { who: YUHAO, at: P.yYH, expr: at(t, T_LAUGHS, "neutral", "laugh"), pose: t > T_LAUGHS ? "belly" : "hips", k: wig(2.2), look: 0.4, noBlob: true });
      put(cam, t, out, { who: ywife(true), at: P.yYW2, expr: at(t, T_EASY, "smile_closed", "grin"), pose: "pinup", k: 0.3, look: -0.6, mirror: true });
      break;
    }
    case 13: { // boards on every floor of the model, nail them down
      put(cam, t, out, { who: YUHAO, at: P.yYH, expr: at(t, T_BOARDS, "smile_closed", "smile"), pose: t < T_NAIL ? "point" : "hammer", k: t < T_NAIL ? 0.5 : wig(2.4), look: 0.6, noBlob: true });
      break;
    }
    case 14: { // no giant beams: one plain board; his wife bites the gold pin (silent gag)
      const bite = t > T_HAIRPIN2 - 0.25;
      put(cam, t, out, { who: YUHAO, at: P.yYH2, expr: at(t, T_GIANT, "smile_closed", "grin"), pose: t < T_GIANT ? "plank" : "shrug", k: wig(0.7), look: 0.4 });
      put(cam, t, out, { who: ywife(!bite, bite), at: P.yYW2, expr: bite ? "grin" : "smile_closed", pose: bite ? "hips" : "pinup", k: 0.3, look: -0.5, mirror: true });
      break;
    }
    case 15: { // hammer x3 inside (workers kneel, legs below the floor), then the still tower outside
      if (t < T_STANDS - 0.27) {
        onFloor(WORKER[0], IN.w0, { expr: "stern", pose: "hammer", k: t < T_H1 ? hamK(T_H0) : t < T_H2 ? hamK(T_H1) : hamK(T_H2), look: 0.3 });
        onFloor(WORKER[1], IN.w1, { expr: "stern", pose: "hammer", k: t < T_H1 ? hamK(T_H0) : t < T_H2 ? hamK(T_H1) : hamK(T_H2), look: -0.3, mirror: true });
        onFloor(RULER, IN.ruler, { expr: at(t, T_STILL, "nervous", "smile"), pose: "grip", k: wig(0.8), look: 0.4 });
      } else {
        onFloor(RULER, IN.rulerFront, { expr: "smile", pose: "hips", look: 0.3 });
        put(cam, t, out, { who: BUILDER, at: P.sBuilder, expr: "grin", pose: "hips", look: 0.3 });
      }
      break;
    }
    case 16: { // the closed boxes
      onFloor(RULER, IN.rulerFront, { expr: "smile_closed", pose: "hips", look: 0.3 });
      put(cam, t, out, { who: BUILDER, at: P.sBuilder, expr: at(t, T_CLOSED, "smile", "grin"), pose: "point", k: 0.5, look: 0.3 });
      break;
    }
    case 18: { // even when the ruler stomps: he jumps twice, the tea stays flat
      if (t >= F_STOMP / FPS) {
        const j1 = Math.max(0, Math.sin(Math.PI * clamp01((t - T_STOMPS + 0.75) / 0.3))), j2 = Math.max(0, Math.sin(Math.PI * clamp01((t - T_STOMPS + 0.28) / 0.28)));
        const sp: V3 = [IN.stomp[0], 0.05 + 0.32 * Math.max(j1, j2), IN.stomp[2]];
        onFloor(RULER, sp, { expr: t < T_STOMPS + 0.4 ? "stern" : "nervous", pose: "hips", look: 0.6, noBlob: false });
        onFloor(BUILDER, IN.builder, { expr: "smile_closed", pose: "hips", look: -0.5 });
      }
      break;
    }
    case 19: put(cam, t, out, { who: SHEN, at: P.dShen, expr: at(t, T_WROTE, "neutral", "smile_closed"), pose: "brush", k: wig(1.6), look: 0.3, noBlob: true }); break;
    case 20: { // the question: the three of them under the finished tower
      put(cam, t, out, { who: BUILDER, at: P.sEndB, expr: at(t, T_PAY, "grin", "smile"), pose: "hips", look: 0.2 });
      put(cam, t, out, { who: BWIFE, at: P.sEndW, expr: "smile_closed", pose: "hips", look: 0.5 });
      put(cam, t, out, { who: RULER, at: P.sEndR, expr: "smile_closed", pose: "belly", k: wig(1), look: -0.4, mirror: true });
      break;
    }
    default: break;
  }
  void F; void T_HAIRPIN; void T_UP;
  void add; void burst;
  return out;
};
export { FPS };
