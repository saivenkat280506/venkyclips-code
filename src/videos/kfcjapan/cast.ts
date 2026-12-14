// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing. Characters are yaw-only billboards shaded by cardShade(); standing ones get a
// soft multiply contact blob. Effects are unlit cards on the NOINK layer.
// Every effect is anchored to its source: steam off the fryer oil and off every open bucket, breath from each mouth in the cold,
// snow falling round the lens outdoors, the idea bulb over Okawara's hat, sparkles on the cake's strawberries, sweat on the doubter.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, MATH, crew, Pose, bodySide } from "./toon";
import { rigFront, toonHeight, rigS, bodyToCard, handsOf, OKAWARA_LOOK, MUM_LOOK, MUM_HOME, KID_LOOK, KID_HOME, DAD_LOOK, DAD_HOME, GRAN_LOOK, EXPAT_LOOKS, DOUBTER_LOOK, TV70_LOOKS, walkerLook, BOSS_LOOKS, EXEC_LOOK, CUSTOMER_LOOK, queueLook } from "./rigcast";
import type { Look } from "./rig";
import { FPS, SHOTS, V3, smooth, clamp01, prog, P, St, Sh, Hm, Q, QX, QZ, MUM_BUCKET, FRY, KOT_Y, TV, banner, bossOut, T_MONTHS, T_TURKEY, T_HE, T_IDEA, T_BARREL, T_DINNER, T_BUCKET4, T_KENTUCKY, T_LINES, T_ROLL, T_HAND, T_FIVE, T_FAMILY, T_TRADITION, T_WHATS, T_HOLD0 } from "./story";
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
type Role = { who: Who; at: V3; expr: Expr; pose?: Pose; k?: number; look?: number; noBlob?: boolean; scale?: number; facing?: -1 | 0 | 1; mirror?: boolean; roll?: number };
const W = (i: number, rig: Look, okey: string): Who => ({ i, o: MATH, okey, rig });
const OK = W(1, OKAWARA_LOOK, "okawara"), MUM = W(2, MUM_LOOK, "mum"), MUMH = W(2, MUM_HOME, "mumHome"), KID = W(3, KID_LOOK, "kid"), KIDH = W(3, KID_HOME, "kidHome");
const DAD = W(4, DAD_LOOK, "dad"), DADH = W(4, DAD_HOME, "dadHome"), GRAN = W(5, GRAN_LOOK, "gran"), DOUBT = W(6, DOUBTER_LOOK, "doubter");
const EXPAT = EXPAT_LOOKS.map((l, i) => W(7 + i, l, `expat${i}`)), TV70 = TV70_LOOKS.map((l, i) => W(9 + i, l, `tv70_${i}`));
const WALK = [0, 1, 2].map((v) => W(12 + v, walkerLook(v), `walk${v}`)), BOSS = BOSS_LOOKS.map((l, i) => W(15 + i, l, `boss${i}`));
const EXEC = W(17, EXEC_LOOK, "exec"), CUST = W(18, CUSTOMER_LOOK, "customer"), QUEUE = [0, 1, 2, 3, 4, 5, 6].map((v) => W(20 + v, queueLook(v), `q${v}`));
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
/** the shop's statue: a big friendly white chicken in a little Santa hat and a green scarf (generic mascot, no likeness) */
const drawMascotStatue = (pp: Pen) => {
  const g = pp.g; g.lineJoin = g.lineCap = "round";
  const P2 = (d: string, f: string | null, w = 10, col = KK) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(p); } };
  P2("M262 920L250 972M338 920L350 972", null, 16); P2("M262 920L250 972M338 920L350 972", null, 7, "#f2a51e");
  P2("M214 972h70l-34 -14zM316 972h70l-36 -14z", "#f2a51e", 7);
  P2("M440 700Q520 640 520 560Q490 600 470 600Q500 540 480 500Q450 580 420 620Z", "#fbf6ec", 9);                  // tail feathers
  P2("M300 600C420 600 470 700 462 790C452 890 390 940 300 940C210 940 146 890 138 790C130 700 180 600 300 600Z", "#fbf6ec");
  P2("M146 690Q60 720 70 800Q120 790 170 760Z", "#ece4d4", 8);                                                        // wing up (waving)
  // the little striped bucket held by the other wing
  g.save(); g.translate(398, 800); for (let i = -2; i < 3; i++) { g.fillStyle = (i + 2) % 2 ? "#fbf4e6" : "#d4242a"; g.fillRect(i * 22 - 11, -50, 22, 100); }
  g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(-55, -50, 110, 100); for (const [dx, r] of [[-26, 22], [0, 28], [26, 22]]) { g.beginPath(); g.arc(dx, -52, r, Math.PI, 0); g.fillStyle = "#e8a040"; g.fill(); g.stroke(); } g.restore();
  P2("M420 770Q470 800 440 860Q400 850 380 820Z", "#ece4d4", 8);
  P2("M300 450C385 450 412 505 412 560C412 625 370 655 300 655C230 655 188 625 188 560C188 505 215 450 300 450Z", "#fbf6ec");
  P2("M250 446Q262 404 282 430Q296 392 316 428Q340 398 348 448Z", "#e0262a", 7);                                   // comb
  P2("M280 560L372 580L282 602Z", "#f2a51e", 9);                                                                     // big beak
  P2("M300 600Q286 650 306 664Q324 648 314 600Z", "#e0262a", 7);                                                     // wattle
  g.fillStyle = KK; g.beginPath(); g.arc(258, 536, 13, 0, 7); g.arc(334, 536, 13, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(253, 530, 5, 0, 7); g.arc(329, 530, 5, 0, 7); g.fill();
  P2("M196 500Q214 400 300 390Q376 392 398 436Q408 456 396 472Q382 440 350 434Q358 460 360 486Q290 470 196 500Z", "#e0262a", 9); // small Santa hat, tipped
  P2("M190 504Q296 474 392 496L390 520Q296 496 194 528Z", "#fbf6ec", 8); g.beginPath(); g.arc(398, 476, 18, 0, 7); g.fillStyle = "#fbf6ec"; g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke();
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
  /** a 3D bucket at a pose's hands (hug: between both hands, otherwise the right hand), pushed toward the lens off the card */
  const bucket = (who: Who, at0: V3, pose: Pose, k = 0, o: { left?: boolean; tag?: boolean; fwdM?: number; dy?: number; s?: number; sc?: number; mirror?: boolean; tilt?: number } = {}) => {
    const h = handsOf(pose, k), mid: [number, number] = pose === "hug" ? [(h.L[0] + h.R[0]) / 2, (h.L[1] + h.R[1]) / 2] : o.left ? h.L : h.R;
    const hp = bodyPt(cam, who, at0, mid, o.sc ?? 1, !!o.mirror), dx = cam.pos.x - hp[0], dz = cam.pos.z - hp[2], dl = Math.hypot(dx, dz) || 1, fm = o.fwdM ?? 0.16;
    const pos: V3 = [hp[0] + (dx / dl) * fm, hp[1] + (o.dy ?? 0), hp[2] + (dz / dl) * fm];
    const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.tilt ?? 0, Math.atan2(dx, dz) - 0.25, 0, "YXZ"));
    out.held.push({ kind: o.tag ? "bucketTag" : "bucket", pos, q: [qq.x, qq.y, qq.z, qq.w], s: o.s ?? 1 });
    return pos;
  };
  const outdoors = s.set(f) === "street";
  if (outdoors) snow(out, t, ahead(8, cam.pos.y), 4.5, 150, 0.07);
  /** the queue: people from i0 to i1 (skipping the family slots), faces turned away from the lens */
  const queue = (i0: number, i1: number, skip: number[] = [9, 10]) => {
    for (let i = i0; i <= i1; i++) { if (skip.includes(i)) continue; const at0 = Q(i), w = QUEUE[i % QUEUE.length], lk = i % 2 ? 0.8 : 0.65;
      p({ who: w, at: at0, expr: i % 3 ? "neutral" : "smile_closed", look: lk, pose: i % 5 === 2 ? "hug" : undefined });
      if (i % 5 === 2) bucket(w, at0, "hug", 0, { fwdM: 0.14 });
      breath(out, t + i * 0.37, mouthOf(w, at0, lk), 100 + i, [0.6, 0, 0]); }
  };
  switch (id) {
    case 1: case 2: case 15: { // the family in the queue: mum hugs the reserved bucket (not looking at us), the kid peeks into it, dad checks the time
      const mk = id === 15 ? at(t, T_WHATS, "smile_closed", "grin") : "smile_closed";
      p({ who: MUM, at: P.mum, expr: mk, pose: "hug", look: 0.75 });
      const bp = bucket(MUM, P.mum, "hug", 0, { tag: true, fwdM: 0.2 });
      steam(out, t, [bp[0], bp[1] + 0.2, bp[2]], 4, 0.09);
      if (id === 1) p({ who: KID, at: P.kid, expr: at(t, T_MONTHS, "smile", "grin"), pose: "cheer", k: wig(0.9), look: 0.7, scale: 0.72, noBlob: true });
      if (id === 1) p({ who: DAD, at: P.dad, expr: "smile", pose: "chin", look: 0.6 });
      breath(out, t, mouthOf(MUM, P.mum, 0.75), 1, [0.7, 0, 0]); if (id === 1) breath(out, t + 0.9, mouthOf(DAD, P.dad, 0.6), 2, [0.6, 0, 0]);
      if (id === 1) breath(out, t + 1.4, mouthOf(KID, P.kid, -0.7, 0.72), 3, [-0.5, 0, 0]);
      if (id === 1) queue(0, 7, []); if (id === 15) queue(6, 22, [7, 8, 9, 10, 11, 12]);
      break;
    }
    case 3: queue(0, 46, []); { const bp = bucket(MUM, P.mum, "hug", 0, { tag: true }); void bp; p({ who: MUM, at: P.mum, expr: "smile_closed", pose: "hug", look: 0.75 }); } break;
    case 4: { // 1970 at dusk: a few passers-by, nobody queues; the shop is just a shop
      P.walkers.forEach((w, i) => { const at0: V3 = [w[0] + (i === 1 ? -1 : 1) * 0.9 * (t - 3.6), 0, w[2]]; p({ who: WALK[i], at: at0, expr: "neutral", look: i === 1 ? -0.8 : 0.8 }); breath(out, t + i, mouthOf(WALK[i], at0, i === 1 ? -0.8 : 0.8), 20 + i, [0.5, 0, 0]); });
      p({ who: OK, at: St(1.6, 0, -6.6), expr: "neutral", pose: "hips", look: -0.5, scale: 1.0 });
      break;
    }
    case 5: { // the empty TURKEY bay: one peers in, the other shrugs with an empty basket
      p({ who: EXPAT[0], at: P.expats[0], expr: at(t, T_TURKEY, "nervous", "shock"), pose: "chin", look: -0.85 });
      p({ who: EXPAT[1], at: P.expats[1], expr: at(t, T_TURKEY, "neutral", "pained"), pose: t > T_TURKEY - 0.2 ? "shrug" : "basket", k: wig(0.8), look: -0.6 });
      sweat(out, t, headPt(cam, EXPAT[0], P.expats[0], -40, -0.85), 31);
      break;
    }
    case 6: { // Okawara at his shop, the Santa-hat chicken statue beside him; on "He" the idea bulb pops over his hat
      const lk = f < Math.round((T_HE - 0.13) * FPS) ? -0.45 : 0.35;
      p({ who: OK, at: P.okawara, expr: at(t, T_IDEA, "neutral", "grin"), pose: t > T_IDEA - 0.1 ? "point" : "hips", k: wig(0.4), look: lk });
      out.places.push({ key: "mascot", draw: drawMascotStatue, x: P.mascot[0], y: 0.39, z: P.mascot[2], size: [960, 1600, 1.6] });
      breath(out, t, mouthOf(OK, P.okawara, lk), 41, [0.4, 0, 0.3]);
      if (t > T_IDEA - 0.35) { const v = Math.min(1, (t - T_IDEA + 0.35) / 0.15), hd = headPt(cam, OK, P.okawara, -300, 0); out.fx.push({ key: `bulb|${q(v, 4)}`, cw: 256, ch: 256, draw: (pp) => drawBulb(pp, q(v, 4)), x: hd[0] - 0.36 * cam.right.x, y: hd[1] - 0.12, z: hd[2] - 0.36 * cam.right.z, w: 0.3, h: 0.3 }); }
      break;
    }
    case 7: { // the barrel held up high by the fryer; steam off the oil and the bucket
      const up = smooth(prog(t, T_BARREL - 0.4, T_BARREL));
      p({ who: OK, at: P.okShop, expr: at(t, T_BARREL, "smile", "grin"), pose: "barrel", look: 0.3 });
      const bp = bucket(OK, P.okShop, "barrel", 0, { left: true, dy: 0.12 + 0.05 * up, fwdM: 0.22, s: 1.15 });
      steam(out, t, [bp[0], bp[1] + 0.25, bp[2]], 5, 0.12); steam(out, t + 0.3, Sh(FRY.x, FRY.y + 0.1, FRY.z), 6, 0.2, 0.5);
      sparkle(out, t, [bp[0] + 0.2, bp[1] + 0.1, bp[2]], 3, 0.1); sparkle(out, t + 0.4, [bp[0] - 0.22, bp[1] + 0.25, bp[2]], 4, 0.08);
      break;
    }
    case 8: { // "Christmas dinner... from a bucket?": the doubter eyes the bucket Okawara offers over the counter
      p({ who: DOUBT, at: P.doubter, expr: at(t, T_BUCKET4, "stern", "shock"), pose: t > T_DINNER ? "chin" : "hips", look: -0.5 });
      p({ who: OK, at: P.okBehind, expr: "grin", pose: "offer", look: 0.6 });
      const bp = bucket(OK, P.okBehind, "offer", 0, { dy: 0.05, fwdM: 0.05 });
      steam(out, t, [bp[0], bp[1] + 0.2, bp[2]], 4, 0.09);
      if (t > T_BUCKET4) sweat(out, t, headPt(cam, DOUBT, P.doubter, -40, -0.5), 61);
      steam(out, t + 0.5, Sh(FRY.x, FRY.y + 0.1, FRY.z), 5, 0.2, 0.5);
      break;
    }
    case 9: { // the 1974 family round the kotatsu, watching the ad (faces toward the TV)
      const tvAt = Hm(TV.x, 0, TV.z);
      P.tv70.forEach((at0, i) => p({ who: TV70[i], at: i === 2 ? [at0[0], at0[1] + 0.22, at0[2]] as V3 : at0, expr: i === 2 ? at(t, T_KENTUCKY, "smile", "grin") : "smile", look: 0.9 * Math.sign(tvAt[0] - at0[0] + 0.01), noBlob: true, scale: i === 2 ? 0.8 : 1 }));
      steam(out, t, Hm(0, KOT_Y + 0.2, 0), 3, 0.07);
      break;
    }
    case 10: break; // the screen
    case 11: { // today: the two-hour line; the banner over the shop front; it rolls up and two bosses in suits come out with buckets
      queue(0, 40, []);
      const u = bossOut(t);
      if (u > 0) BOSS.forEach((w, i) => { const e = P.bosses[i], at0: V3 = [e[0] + (1.6 - e[0]) * (1 - u), 0, e[2] + (-8.5 - e[2]) * (1 - u)];
        p({ who: w, at: at0, expr: u < 1 ? "smile" : "grin", pose: i ? "hug" : "offer", look: i ? -0.4 : 0.6, mirror: !i }); bucket(w, at0, i ? "hug" : "offer", 0, { fwdM: i ? 0.14 : 0.08, mirror: !i });
        breath(out, t + i, mouthOf(w, at0, i ? -0.4 : -0.6), 90 + i, [-0.5, 0, 0]); });
      void T_LINES; void T_HOLD0; void banner; break;
    }
    case 12: { // close: a boss in a suit holds a hot bucket out to the head of the queue (to us)
      p({ who: BOSS[0], at: P.bosses[0], expr: at(t, T_HAND, "smile", "grin"), pose: "offer", look: 0.5, mirror: true });
      const bp = bucket(BOSS[0], P.bosses[0], "offer", 0, { fwdM: 0.2, dy: -0.02, mirror: true });
      steam(out, t, [bp[0], bp[1] + 0.2, bp[2]], 5, 0.1); breath(out, t + 0.7, mouthOf(BOSS[0], P.bosses[0], -0.5), 72, [-0.6, 0, 0]);
      void CUST; break;
    }
    case 13: { // the exec points at the pie; on "five" the slice pops
      p({ who: EXEC, at: P.exec, expr: at(t, T_FIVE, "neutral", "grin"), pose: t > T_FIVE - 0.3 ? "point" : "hips", k: wig(0.5), look: 0.7 });
      break;
    }
    case 14: { // the family dinner round the kotatsu: bucket, cake, the kid with a drumstick, gran smiling
      const who = [MUMH, GRAN, DADH, KIDH];
      P.dinner.forEach((at0, i) => p({ who: who[i], at: at0, expr: i === 3 ? at(t, T_FAMILY, "smile", "laugh") : i === 1 ? "smile_closed" : "smile", pose: i === 3 || i === 2 ? "drum" : undefined, k: wig(0.7),
        look: i === 0 ? 0.6 : i === 2 ? -0.6 : i === 3 ? -0.4 : 0.3, noBlob: true, scale: i === 3 ? 0.8 : 1 }));
      steam(out, t, Hm(-0.22, KOT_Y + 0.42, -0.05), 5, 0.1);
      for (let k = 0; k < 5; k++) sparkle(out, t + k * 0.23, Hm(0.3 + Math.cos(k * 1.3) * 0.13, KOT_Y + 0.25 + 0.04 * (k % 2), 0.12 + Math.sin(k * 1.3) * 0.13), 80 + k, 0.08);
      void T_TRADITION; break;
    }
  }
  return out;
};
export { FPS };
void bodySide; void fxShadow; void fxContact; void LIGHTS; void spray; void smoke; void splash; void ring; void strip; void drop; void yell; void thrown; void shards; void puff; void clamp01;
void St; void QX; void QZ; void MUM_BUCKET; void T_IDEA;
