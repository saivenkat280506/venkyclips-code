// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer.
// Every effect is anchored to its source: the whiskey stream leaves the jug's mouth and lands on the nog (froth + droplets where it
// hits), nog drips off the ladle, breath steam from each mouth in the cold, splashes where the oar blades bite, smoke from the
// chimneys, glass shards from the pane the chair hits, fumes off the "rocket fuel", sweat off foreheads, snow falling round the lens.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, toonHeight, rigS, bodyToCard, handsOf, jugMouth, cadetLook, HERO_LOOK, DAVIS_LOOK, OFFICER_LOOK, OFFICER_NIGHT, judgeLook, KEEPER_LOOK } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, prog, P, Hl, Rv, boatPose, oarTip, oarIn, banner, ROWLOCK_X,
  F_HOOK_B, T_WHISKEY0, T_PLAIN, T_BANNED, T_REFUSE, T_ROW, T_GALLONS, T_RUM, T_ROCKET, T_FUEL, T_QUIETLY, T_YELLING, T_HIT, T_CHASING, T_BLAMED, T_TWENTY, T_DROP, T_JEFF, T_FUTURE, T_LESSON, T_EGG, T_WOULD, T_HOLD0,
  NOG_Y, BOWL_R, BANK, EAST_X, WIN_Z, WIN_Y0, CT_DOOR_Z } from "./story";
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
export type Held = { kind?: "jug" | "chair"; pos: V3; q: [number, number, number, number]; s: number };
export type Stage = { places: Place[]; fx: FxPlace[]; held: Held[] };
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; roll?: number };
const CAD: Who[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((v) => ({ i: 10 + v, o: MATH, okey: `cad${v}`, rig: cadetLook(v) }));
const HERO: Who = { i: 1, o: MATH, okey: "hero", rig: HERO_LOOK }, DAVIS: Who = { i: 2, o: MATH, okey: "davis", rig: DAVIS_LOOK };
const OFF: Who = { i: 3, o: MATH, okey: "officer", rig: OFFICER_LOOK }, OFFN: Who = { i: 4, o: MATH, okey: "offnight", rig: OFFICER_NIGHT };
const JUDGE: Who[] = [0, 1, 2].map((v) => ({ i: 5 + v, o: MATH, okey: `judge${v}`, rig: judgeLook(v) }));
const KEEPER: Who = { i: 30, o: crew(1), okey: "keeper", rig: KEEPER_LOOK };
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
const strip = (out: Stage, a: V3, b: V3, w: number, kind: "rope" | "pole" | "trickle" | "nog" = "rope") => {
  out.fx.push({ key: `strip|${kind}`, cw: 256, ch: 32, draw: (pp) => { const g = pp.g;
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
/** chimney smoke columns (river-local chimney tops) */
const CHIMNEYS: V3[] = [Rv(-66.5, BANK + 16.6, -36), Rv(-66.5, BANK + 16.6, -20), Rv(-66.5, BANK + 16.6, -4), Rv(EAST_X + 14.7, BANK + 10.7, 15.7)];

/** everyone with a face in shot `id` at time t. put() = a standing rig card + contact shadow; at(t, word, a, b) swaps 2 f early */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], held: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  const p = (r: Role) => put(cam, t, out, r);
  const f = Math.round(t * FPS);
  const fwd: V3 = [cam.right.z, 0, -cam.right.x];
  const ahead = (d: number, y: number): V3 => [cam.pos.x + fwd[0] * d, y, cam.pos.z + fwd[2] * d];
  const mouthOf = (who: Who, at0: V3, look = 0, sc = 1) => headPt(cam, who, at0, 62, look, sc);
  /** boat-local -> world */
  const bp = boatPose(id, t), B = (x: number, y: number, z: number): V3 => { const c = Math.cos(bp.yaw), sn = Math.sin(bp.yaw); return Rv(bp.x + x * c + z * sn, y, bp.z - x * sn + z * c); };
  const oarSplash = () => { for (const i of [0, 1]) for (const sd of [-1, 1] as (1 | -1)[]) { const o = oarIn(bp.row, i); const tip = oarTip(bp, i, sd); const w: V3 = [tip[0], 0.02, tip[2]];
    if (o.inW && o.age < 0.45) splash(out, w, o.age, 1.6, 0.45); if (o.inW) ring(out, w, clamp01(o.age * 2), 1.2); } };
  const river = s.set(f) === "river", night = s.light === "night";
  if (river && night) { snow(out, t, ahead(6, cam.pos.y), 5, 160, 0.1); for (const c of CHIMNEYS) fumes(out, t, c, 6, 1.4, false, 0.25); }
  switch (id) {
    case 1: { // the pour: a 3D jug in the hero's hand tipped over the bowl; whiskey from its mouth, froth where it lands
      const k = 0, R = handsOf("pour", k).R, hand = bodyPt(cam, HERO, P.hero, R, 1, true), c0 = Hl(0, 0, 0);
      p({ who: HERO, at: P.hero, expr: "grin", pose: "pour", k, look: 0.7, mirror: true });
      const d = new THREE.Vector3(c0[0] - hand[0], 0, c0[2] - hand[2]).normalize(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3().crossVectors(up, d).normalize();
      const tilt = 1.85 + 0.06 * Math.sin(t * 5), qq = new THREE.Quaternion().setFromAxisAngle(ax, tilt), JS = 1.5;
      const ctr = new THREE.Vector3(hand[0], hand[1] - 0.02, hand[2]).addScaledVector(d, 0.1);
      const mo = new THREE.Vector3(0, 0.19 * JS + 0.02, 0).applyQuaternion(qq).add(ctr), mouth: V3 = [mo.x, mo.y, mo.z];
      out.held.push({ pos: [ctr.x, ctr.y, ctr.z], q: [qq.x, qq.y, qq.z, qq.w], s: JS });
      const dx = mouth[0] - c0[0], dz = mouth[2] - c0[2], dl = Math.hypot(dx, dz), lim = BOWL_R - 0.12, kk = dl > lim ? lim / dl : 1;
      const land: V3 = [c0[0] + dx * kk, NOG_Y + 0.01, c0[2] + dz * kk];
      strip(out, mouth, land, 0.05, "nog");
      for (let i = 0; i < 4; i++) puff(out, [land[0] + (hh(i, 7) - 0.5) * 0.18, land[1] + 0.04 + 0.03 * Math.sin(t * 9 + i), land[2] + (hh(i, 8) - 0.5) * 0.18], 0.16 + 0.05 * Math.sin(t * 7 + i * 2), 0.9, true);
      splash(out, land, (t * 2.4) % 0.5, 0.55, 0.5); ring(out, land, (t * 1.6) % 1, 0.5);
      p({ who: CAD[0], at: P.look, expr: "shock", pose: "shush", look: 0.8 });
      p({ who: OFF, at: P.officerDoor, expr: "shock", pose: "lantern", look: 0.4 });
      sweat(out, t, headPt(cam, CAD[0], P.look, -40, 0.8), CAD[0].i);
      void T_WHISKEY0; break;
    }
    case 2: break; // West Point by night (no faces)
    case 3: { // the officer nails up the notice; a cadet reads it, crestfallen
      const hit = wig(1.7);
      p({ who: OFF, at: P.noticeOff, expr: at(t, T_PLAIN, "stern", "smile_closed"), pose: "hammer", k: hit, look: -0.7 });
      breath(out, t, mouthOf(OFF, P.noticeOff, -0.7), 3, [-0.6, 0, -0.3]);
      
      break;
    }
    case 4: { // three cadets refuse: arms crossed over the plain bowl; one pours the ladle back in disgust (drips)
      p({ who: CAD[1], at: P.refuse[0], expr: at(t, T_REFUSE, "pained", "stern"), pose: "ladle", k: wig(0.5), look: 0.5 });
      { const R = handsOf("ladle", wig(0.5)).R, cup = bodyPt(cam, CAD[1], P.refuse[0], [R[0] + 75, R[1] + 140]); drop(out, t, cup, NOG_Y, 3, 0.55); drop(out, t + 0.27, cup, NOG_Y, 4, 0.55); }
      p({ who: HERO, at: P.refuse[1], expr: "stern", pose: "arms", look: 0 });
      p({ who: CAD[2], at: P.refuse[2], expr: at(t, T_REFUSE, "neutral", "stern"), pose: "arms", look: -0.5 });
      break;
    }
    case 5: { // the guard waves them off with his lantern; then out on the river: two rowers, the ringleader at the stern pointing
      if (f < Math.round((T_ROW - 4 / FPS) * FPS)) { p({ who: CAD[5], at: P.guard, expr: "grin", pose: "lantern", look: 0.6 }); breath(out, t, mouthOf(CAD[5], P.guard, 0.6), 5, [0.5, 0, 0.3]); }
      for (const [i, x] of ROWLOCK_X.entries()) { const at0 = B(x - 0.35, -0.3, 0); p({ who: CAD[6 + i], at: at0, expr: "stern", pose: "bar", k: 0, look: i ? 0.8 : -0.8, noBlob: true }); breath(out, t + i, mouthOf(CAD[6 + i], at0), 11 + i, [-1, 0, 0]); }
      const hs = B(-1.75, 0.12, 0); p({ who: HERO, at: hs, expr: "grin", pose: "point", k: wig(0.3), look: 0.7, noBlob: true }); breath(out, t + 0.6, mouthOf(HERO, hs, 0.7), 13, [1, 0, 0]);
      oarSplash();
      { const w = B(-2.4, 0.02, 0); ring(out, w, (t * 0.8) % 1, 2.4); }
      void T_ROW; break;
    }
    case 6: { // the tavern jetty: the keeper hands down the jugs; the ringleader hoists one; the rower grins
      p({ who: KEEPER, at: P.keeper, expr: "grin", pose: "jug", k: wig(0.6), look: -0.4 }); breath(out, t, mouthOf(KEEPER, P.keeper, -0.4), 21, [-0.5, 0, 0]);
      const hb = B(0.0, 0.45, 0.0); p({ who: HERO, at: hb, expr: at(t, T_GALLONS, "grin", "laugh"), pose: "jug", k: wig(0.8), look: 0.5, noBlob: true }); breath(out, t + 0.8, mouthOf(HERO, hb, 0.5), 22, [0.4, 0, 0]);
      const rb = B(-1.3, -0.3, 0); p({ who: CAD[6], at: rb, expr: "smile", pose: "bar", look: 0.7, noBlob: true });
      ring(out, B(0, 0.02, 0), (t * 0.6) % 1, 4.2);
      break;
    }
    case 7: { // rum: a cadet on a barrel climbs in at the lit window, the jug under his arm
      p({ who: CAD[4], at: P.climber, expr: at(t, T_RUM, "nervous", "grin"), pose: "rum", look: 0.7 }); breath(out, t, mouthOf(CAD[4], P.climber, 0.7), 31, [-0.5, 0, 0]);
      sweat(out, t, headPt(cam, CAD[4], P.climber, -40, 0.7), CAD[4].i);
      break;
    }
    case 8: { // "Is this eggnog, or rocket fuel?": the taster sips from the ladle; on "rocket" green fumes off the ladle and out of his ears
      p({ who: CAD[2], at: P.taster, expr: at(t, T_ROCKET, "neutral", "shock"), pose: "sip", look: 0.3 });
      const cup = bodyPt(cam, CAD[2], P.taster, [handsOf("sip", 0).R[0] - 2, handsOf("sip", 0).R[1] - 80]);
      fumes(out, t, [cup[0], cup[1] + 0.03, cup[2]], 5, t > T_ROCKET - 0.1 ? 0.14 : 0.08, t > T_ROCKET - 0.1, 0.9);
      if (t > T_ROCKET) { sweat(out, t, headPt(cam, CAD[2], P.taster, -40, 0.3), CAD[2].i); sweat(out, t + 0.5, headPt(cam, CAD[2], P.taster, -30, -0.3), CAD[2].i + 7);
        for (const sd of [-1, 1]) fumes(out, t + sd, cardPt(cam, P.taster, [sd * 118 * sOf(CAD[2]), 470 * sOf(CAD[2])]), 4, 0.13, true, 1.6); }
      p({ who: HERO, at: P.tasterB, expr: at(t, T_FUEL, "grin", "laugh"), pose: "jug", k: wig(0.7), look: -0.6 });
      break;
    }
    case 9: { // the party starts quietly: mugs up, a shush, the ringleader ladles; tall Davis in the back corner
      p({ who: HERO, at: P.hero, expr: "smile", pose: "ladle", k: wig(0.6), look: 0.6, mirror: true });
      p({ who: CAD[0], at: P.party[0], expr: "smile_closed", pose: "mug", k: wig(0.4), look: 0.6 });
      p({ who: CAD[1], at: P.party[2], expr: at(t, T_QUIETLY, "smile", "nervous"), pose: t > T_QUIETLY - 0.3 ? "shush" : "mug", look: 0.6 });
      p({ who: CAD[3], at: P.party[3], expr: "smile", pose: "mug", k: wig(0.5), look: -0.6 });
      p({ who: CAD[4], at: P.party[4], expr: "grin", look: 0.4 });
      p({ who: DAVIS, at: P.davisParty, expr: "smile_closed", pose: "mug", look: 0.6, scale: 1.1 });
      break;
    }
    case 10: { // 4 am: yelling, a cadet on the table, mugs up and flying, the jug waved
      const right: V3 = [cam.right.x, 0, cam.right.z];
      p({ who: CAD[3], at: P.rioters[0], expr: "laugh", pose: "cheer", k: wig(1.6), look: 0.3, noBlob: true }); yell(out, t, mouthOf(CAD[3], P.rioters[0], 0.3), right, 1, 1);
      p({ who: HERO, at: P.rioters[1], expr: "laugh", pose: "jug", k: wig(1.4), look: -0.4 }); yell(out, t + 0.25, mouthOf(HERO, P.rioters[1], -0.4), right, 2, -1);
      p({ who: CAD[1], at: P.rioters[2], expr: at(t, T_YELLING, "grin", "laugh"), pose: "mug", k: wig(1.2), look: -0.6 });
      p({ who: CAD[5], at: P.rioters[3], expr: "grin", pose: "cheer", k: wig(1.3), look: 0.5 });
      { const hd = bodyPt(cam, CAD[5], P.rioters[3], handsOf("cheer", wig(1.3)).R); thrown(out, hd, [1.6, 2.4, 1.2], ((t - 19.3) % 1.1)); }
      sweat(out, t, headPt(cam, CAD[3], P.rioters[0], -40, 0.3), 41);
      break;
    }
    case 11: { // smashing windows: a 3D chair swung from over the head into the pane; shards fly; a cadet cheers
      const k = smooth(prog(t, T_HIT - 0.3, T_HIT)) - 0.2 * smooth(prog(t, T_HIT + 0.1, T_HIT + 0.6)), pane = Hl(7.1, WIN_Y0 + 0.75, WIN_Z[0] - 0.31);
      p({ who: CAD[4], at: P.smasher, expr: t < T_HIT ? "stern" : "laugh", pose: "chair", k, look: 0.8 });
      { const L0 = handsOf("chair", k), hd = bodyPt(cam, CAD[4], P.smasher, [(L0.L[0] + L0.R[0]) / 2, (L0.L[1] + L0.R[1]) / 2]);
        const d = new THREE.Vector3(pane[0] - hd[0], 0, pane[2] - hd[2]).normalize(), ax = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize();
        const a = -0.7 + 2.1 * k, qq = new THREE.Quaternion().setFromAxisAngle(ax, a), c = new THREE.Vector3(0, 0.6, 0).applyQuaternion(qq).add(new THREE.Vector3(...hd));
        out.held.push({ kind: "chair", pos: [c.x, c.y, c.z], q: [qq.x, qq.y, qq.z, qq.w], s: 1 }); }
      shards(out, pane, t - T_HIT, 0);
      p({ who: CAD[2], at: Hl(5.0, 0, -4.9), expr: t < T_HIT ? "grin" : "shock", pose: "cheer", k: wig(1.4), look: 0.7 });
      break;
    }
    case 12: { // chasing officers: the officer in his nightcap flees toward the lens, the ringleader and a cadet after him
      const u = t - SHOTS[11].a / FPS, run = (z0: number, v: number): V3 => Hl(-1.0 + 0.2 * Math.sin(u * 9), 0.05 * Math.abs(Math.sin(u * 12)), z0 + v * u);
      const of = run(0.6, 2.0); p({ who: OFFN, at: of, expr: "shock", pose: "cheer", k: wig(2.2), look: 0.3 }); sweat(out, t, headPt(cam, OFFN, of, -40, 0.3), 51); sweat(out, t + 0.4, headPt(cam, OFFN, of, -20, -0.3), 52);
      p({ who: HERO, at: Hl(-1.75, 0, -1.4 + 2.0 * u), expr: "laugh", pose: "ladle", k: wig(1.8), look: 0.4 });
      p({ who: CAD[1], at: Hl(0.0, 0, -1.8 + 1.9 * u), expr: "grin", pose: "cheer", k: wig(1.6), look: -0.4 });
      void T_CHASING; break;
    }
    case 13: { // seventy cadets in two long ranks in the snow, an officer pointing down the line (morning)
      for (let i = 0; i < 22; i++) for (const r2 of [0, 1]) { const at0 = Rv(-46.5 - r2 * 1.4, BANK, -1.5 - i * 1.25 - r2 * 0.6); const w = i === 1 && r2 === 0 ? HERO : CAD[(i * 2 + r2) % 12];
        p({ who: w, at: at0, expr: (i + r2) % 4 === 0 ? "nervous" : i % 3 ? "neutral" : "pained", look: 0.5 + 0.3 * hh(i, r2) }); }
      p({ who: OFF, at: P.parade, expr: at(t, T_BLAMED, "stern", "shock"), pose: "point", k: wig(0.4), look: -0.7, scale: 1.02 });
      breath(out, t, mouthOf(OFF, P.parade, -0.7), 61, [-0.6, 0, -0.2]);
      break;
    }
    case 14: { // the court-martial: three officers behind the long table, the accused before it (the ringleader sweating)
      P.judges.forEach((j, i) => p({ who: JUDGE[i], at: j, expr: "stern", pose: i === 1 ? "point" : i ? "hips" : undefined, k: wig(0.3), look: i === 1 ? 0.4 : (i - 1) * 0.5 }));
      P.accused.forEach((a, i) => { const w = i === 1 ? HERO : CAD[7]; p({ who: w, at: a, expr: i ? "pained" : "nervous", look: i ? -0.6 : 0.6 }); sweat(out, t + i * 0.5, headPt(cam, w, a, -40, i ? -0.6 : 0.6), 71 + i); });
      void T_TWENTY; break;
    }
    case 15: { // PLEASE SUBSCRIBE at the door; it drops (line 8) and there stands Jefferson Davis, never charged
      const bn = banner(t), up = bn.drop <= 0;
      P.bannerMen.forEach((m, j) => p({ who: CAD[8 + j], at: m, expr: up ? "grin" : "shock", pose: up && bn.up > 0.2 ? "banner" : undefined, look: up ? (j ? -0.5 : 0.5) : (j ? -0.9 : 0.9) }));
      if (t > T_DROP + 0.12) p({ who: DAVIS, at: P.davis, expr: at(t, T_FUTURE, "smile_closed", "smile"), pose: "hips", look: -0.3, scale: 1.1 });
      void T_JEFF; void T_HOLD0; void CT_DOOR_Z; break;
    }
    case 16: { // the morning after: the ringleader clutches his head; a cadet asleep on the floor
      p({ who: HERO, at: P.hungover, expr: at(t, T_EGG, "pained", "dazed"), pose: "head", k: wig(0.6), look: -0.3 });
      p({ who: CAD[5], at: Hl(-0.9, 0.25, 0.6), expr: "smile_closed", look: 0, roll: Math.PI / 2, noBlob: true });
      void T_LESSON; break;
    }
    case 17: { // would you have joined? the ringleader raises a frothy mug to you
      p({ who: HERO, at: Hl(0.6, 0, -0.85), expr: "grin", pose: "mug", k: wig(0.5), look: 0 });
      fumes(out, t, Hl(0.0, NOG_Y + 0.05, 0.0), 5, 0.22, false, 0.6);
      void T_WOULD; break;
    }
  }
  return out;
};
export { FPS };
void bodySide; void fxShadow; void fxContact; void LIGHTS; void spray; void smoke;
