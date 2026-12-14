// Timeline of "Why a Builder Bribed a Wife With Gold": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0045 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   site  - Brahma Heaven Temple building site, Hangzhou: the bare-timber pagoda (pagoda.ts), main hall, hills; the second
//           floor of the pagoda is the "inside" set (cameras ride the swaying storey, inPag())
//   yu    - Yu Hao's house: white wall with a moon gate (the bribe), courtyard, open workshop with the table model
//   lane  - the builder's lane at dusk: white walls, black tile copings, lanterns, the pagoda at the end
//   study - Shen Kuo's study: desk, scrolls, the shoebox / six-faces demo
import { LINE_T, VOICE_S, wordT } from "./timing";
import { onStorey, joistX } from "./pagodaMath";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
export type SetName = "site" | "yu" | "lane" | "study";
export const SET_AT: Record<SetName, V3> = { site: [0, 0, 0], yu: [400, 0, 0], lane: [0, 0, 400], study: [400, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- story state ----------------
export const T_BRIBING = wordT("bribing"), T_GOLD0 = wordT("gold"), T_WOBBLY = wordT("wobbly"), T_HANGZHOU = wordT("hangzhou");
export const T_RULER1 = wordT("ruler"), T_CLIMBING = wordT("climbing"), T_PAGODA = wordT("pagoda"), T_FLOORS = wordT("floors");
export const T_STEP = wordT("step"), T_SWAY = wordT("sway"), T_DANCE = wordT("dance"), T_THINKS = wordT("thinks"), T_FAST = wordT("fast");
export const T_TILES0 = wordT("tiles"), T_SIR = wordT("sir"), T_LIGHT = wordT("light"), T_UP = wordT("up", 1), T_BASKET = wordT("basket");
export const T_BASKET2 = wordT("basket", 1), T_CLIMBS = wordT("climbs"), T_WOBBLES = wordT("wobbles"), T_BEFORE = wordT("before");
export const T_HEAVIER = wordT("heavier"), T_ANGRIER = wordT("angrier"), T_BOSS = wordT("boss"), T_CURE = wordT("cure");
export const T_FAMOUS = wordT("famous"), T_CARPENTER = wordT("carpenter"), T_YU = wordT("yu"), T_RIVAL = wordT("rival");
export const T_SENDS = wordT("sends"), T_WIFE2 = wordT("wife", 2), T_HAIRPIN = wordT("hairpin"), T_QUESTION = wordT("question");
export const T_SMALL = wordT("small"), T_HEARS = wordT("hears"), T_LAUGHS = wordT("laughs"), T_EASY = wordT("easy");
export const T_BOARDS = wordT("boards"), T_NAIL = wordT("nail"), T_TIGHT = wordT("tight"), T_THATS2 = wordT("thats", 1);
export const T_GIANT = wordT("giant"), T_BEAMS = wordT("beams"), T_HAIRPIN2 = wordT("hairpin", 1), T_FLOORBOARDS = wordT("floorboards");
export const T_H0 = wordT("hammer", 0), T_H1 = wordT("hammer", 1), T_H2 = wordT("hammer", 2), T_STANDS = wordT("stands"), T_STILL = wordT("still");
export const T_CLOSED = wordT("closed"), T_BOX = wordT("box"), T_SHOEBOX = wordT("shoebox"), T_TWISTS = wordT("twists");
export const T_TAPE = wordT("tape"), T_FIGHTS = wordT("fights"), T_SIX = wordT("six"), T_HOLD = wordT("hold"), T_EVEN = wordT("even");
export const T_STOMPS = wordT("stomps"), T_SCHOLAR = wordT("scholar"), T_SHEN = wordT("shen"), T_WROTE = wordT("wrote");
export const T_WOULD = wordT("would"), T_PAY = wordT("pay"), T_FOLLOW = wordT("follow");

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 17: the six-faces box in the study, then the ruler stomping on the boarded floor from "even" */
export const F_STOMP = F(T_EVEN) - 4;
/** line 0: the bribe at the moon gate, then the wobbling tower itself on "wobbly" */
export const F_WOB0 = F(T_WOBBLY) - 8;
const SETS: SetName[] = ["yu", "site", "site", "site", "site", "site", "site", "site", "yu", "lane", "yu", "yu", "yu", "yu", "site", "site",
  "study", "study", "study", "site"];
const GOLDEN = new Set([10, 11, 12, 13, 14, 20]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 17 ? (f: number) => (f < F_STOMP ? "study" : "site") : i === 0 ? (f: number) => (f < F_WOB0 ? "yu" : "site") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 9: 8, 10: 10, 11: 8, 15: 10, 17: 10, 20: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the pagoda's state: pure functions of (shot id, story time) ----------------
const wob = (t: number, hz = 1.15) => Math.sin(2 * Math.PI * hz * t);
/** sway of the real pagoda (multiplied by world.ts for the far skyline copy). Builds up while someone walks on it,
 *  dies away on the three hammers, zero after "still" (even through the stomps). */
export const swayAt = (id: number, t: number) => {
  let a = 0;
  if (id === 1) a = 1.25;
  else if (id === 2) a = 0.35 + 0.75 * smooth((t - T_CLIMBING) / 1.2);
  else if (id === 3) a = 1.0 + 0.5 * Math.exp(-Math.max(0, t - T_STEP) * 2) * (t > T_STEP ? 1 : 0);
  else if (id === 4) a = 1.35;
  else if (id === 5) a = 0.55;
  else if (id === 6) a = 0.3;
  else if (id === 7) a = t < T_WOBBLES - 0.25 ? 0.35 : 1.45;
  else if (id === 8) a = 0.8;
  else if (id >= 9 && id <= 14) a = 0.9;
  else if (id === 15) {
    const s0 = t < T_H0 ? 1.3 : t < T_H1 ? 0.8 : t < T_H2 ? 0.45 : 0.45 * (1 - smooth((t - T_H2) / (T_STILL - T_H2)));
    a = s0;
  }
  // a small kick on each footfall of the climb / the step
  const step = id === 3 ? Math.exp(-Math.max(0, t - T_STEP) * 6) * (t > T_STEP ? 0.6 : 0) : 0;
  return a * wob(t) + step;
};
/** roof tiles laid (0..1): none before line 5, course after course during it, all on after; the hook (after the bribe) has them */
export const tilesAt = (id: number, t: number) => (id === 1 ? 1 : t < T_UP ? 0 : clamp01((t - T_UP + 0.15) / (LINE_T[6] - 0.45 - T_UP)));
/** floorboards on the real pagoda: one third per "hammer" */
export const boardsAt = (id: number, t: number) => {
  if (id === 1 || t < T_H0 - 0.1) return 0;
  return 0.36 * smooth((t - T_H0 + 0.08) / 0.22) + 0.36 * smooth((t - T_H1 + 0.08) / 0.22) + 0.28 * smooth((t - T_H2 + 0.08) / 0.22);
};
/** boards on Yu Hao's table model (line 12) */
export const modelBoardsAt = (id: number, t: number) => (id < 13 ? 0 : id > 13 ? 1 : smooth((t - T_BOARDS) / 1.1));
/** glowing "closed box" outlines on the storeys (line 15) */
export const boxGlowAt = (id: number, t: number) => (id === 16 ? smooth((t - T_CLOSED + 0.6) / 1.2) : 0);
/** the shoebox (line 16): shear wobble without the lid, the lid drops on "tape", a stiff push on "fights" */
export const shoebox = (id: number, t: number) => {
  if (id === 17) {
    const lid = smooth((t - T_TAPE + 0.1) / 0.35);
    const open = (1 - lid) * smooth((t - T_SHOEBOX - 0.2) / 0.5) * 0.42 * Math.sin(2 * Math.PI * 1.35 * (t - T_SHOEBOX));
    const push = lid * 0.05 * Math.exp(-Math.max(0, t - T_FIGHTS) * 5) * (t > T_FIGHTS - 0.05 ? 1 : 0);
    return { shear: open + push, lid, explode: 0, tape: smooth((t - T_TAPE - 0.25) / 0.3), push: t > T_FIGHTS - 0.1 && t < T_FIGHTS + 0.7 };
  }
  // line 17: the six faces fly apart on "six", numbered, snap back on "hold"
  const ex = smooth((t - T_SIX + 0.25) / 0.45) * (1 - smooth((t - T_HOLD - 0.1) / 0.35));
  return { shear: 0, lid: 1, explode: ex, tape: 1, push: false };
};
/** where the ruler is on the long ladder (u 0 = ground .. 1 = second floor) */
const climbU = (t: number, t0: number, t1: number) => 0.08 + 0.84 * smooth((t - t0) / (t1 - t0));

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** hold creep: exp(-rate * frames) distance factor, plus a punch of `punch` /f over n frames from f0 */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// ---------------- people + props (world, feet on the ground) ----------------
const S = (x: number, y: number, z: number) => at("site", x, y, z), Y = (x: number, y: number, z: number) => at("yu", x, y, z);
const L = (x: number, y: number, z: number) => at("lane", x, y, z), D = (x: number, y: number, z: number) => at("study", x, y, z);
/** a point on storey k of the real pagoda (site origin), carried by the sway of shot id at time t; roll = lean */
export const pagPt = (id: number, t: number, k: number, x: number, y: number, z: number) => { const o = onStorey(k, x, y, z, swayAt(id, t)); return { p: o.p as V3, roll: o.roll }; };
/** the ruler on the ladder (storey-0 local; the ladder runs from (1.9, -0.55, 4.9) to (1.9, 4.1, 3.15)) */
export const ladderPt = (id: number, t: number, t0: number, t1: number) => {
  const u = climbU(t, t0, t1);
  return pagPt(id, t, 0, 1.9, -0.55 + u * 4.65 - 0.05, 4.9 - 1.75 * u + 0.32);
};
export const CLIMB: Record<number, [number, number]> = { 2: [LINE_T[1] - 0.4, LINE_T[2] + 0.6], 7: [LINE_T[6] - 0.2, T_WOBBLES - 0.3] };
export const P = {
  // site, ground
  sBuilder: S(-1.7, 0, 6.7), sRuler: S(0.6, 0, 6.6), sBuilder2: S(-0.5, 0, 7.0), sW0: S(-5.2, 0, 6.2), sW1: S(4.6, 0, 6.8), sW2: S(-3.2, 0, 8.6),
  sEndB: S(-0.3, 0, 7.2), sEndW: S(-1.35, 0, 7.0), sEndR: S(1.05, 0, 6.8),
  // yu: the moon gate (hook / line 10), the workshop (lines 8, 11-13)
  yBW: Y(-0.3, 0, 1.0), yYW: Y(0.95, 0, 0.12), yB: Y(-0.68, 0, 3.2), yYH: Y(-0.55, 0, -5.45), yYW2: Y(0.95, 0, -4.2), yYH2: Y(-1.0, 0, -3.95),
  // lane
  lB: L(0.75, 0, -1.4), lW: L(-0.35, 0, -0.9),
  // study
  dShen: D(0.55, 0, -1.55),
};
// storey-1 local spots on the real pagoda
export const IN = { ruler: [-0.45, 0, 0.35] as V3, rulerFront: [0.55, 0, 2.0] as V3, builder: [1.55, 0, -0.95] as V3, stomp: [-0.35, 0, 0.1] as V3,
  w0: [-1.25, -0.62, -1.55] as V3, w1: [1.2, -0.62, -1.2] as V3 };
export const BOWL = (k = 0): V3 => [joistX(1, 5), 0.06 + k, 0.9];
/** the far pagoda copy (skyline) per set, and the table model in Yu Hao's workshop */
export const FAR: Partial<Record<SetName, { pos: V3; s: number }>> = { yu: { pos: Y(-1.6, 0, -26), s: 1.6 }, lane: { pos: L(0.6, 0, -78), s: 1 } };
export const MODEL = { pos: Y(0.75, 0.88, -4.75), s: 0.055 };
export const PIN = { hook: Y(0.14, 1.1, 1.2), hand: Y(0.14, 1.12, 1.15) };
export const DESKBOX = D(-0.3, 0.82, -0.75);

/** a camera inside the second storey of the real pagoda: pos / look in storey-1 local metres, carried by the sway */
const inPag = (id: number, pos: V3, look: V3, k: number | ((f: number) => number), rest: { fov: number; roll?: number }) => (f: number): Shot => {
  const t = f / FPS, s = dolly(pos, look, typeof k === "number" ? k : k(f));
  const a = pagPt(id, t, 1, ...s.pos), b = pagPt(id, t, 1, ...s.look);
  const dz = b.p[2] - a.p[2], dl = Math.hypot(b.p[0] - a.p[0], dz) || 1;
  return { pos: a.p, look: b.p, fov: rest.fov, roll: (rest.roll ?? 0) + a.roll * (-dz / dl) };
};
const eye = (p: V3, h = 1.5): V3 => [p[0], p[1] + h, p[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const farTop = (s: SetName, y = 7.5): V3 => { const p = FAR[s]!.pos; return [p[0], y, p[2]]; };

const CAMS: Record<number, Key[]> = {
  // 0 hook: the bribe at the moon gate already happening, the builder peeking from behind the water jar, the pagoda
  //   wobbling over the wall; hard cut to the hairpin, then up to the wobbling tower on "wobbly"
  1: [{ f: 0, s: (f) => dolly(Y(-0.15, 0.8, 5.9), Y(0.0, 1.45, 0.5), pushK(f, 0, 0.0045), { fov: 54, roll: 0.03 }) },
      { f: F(1.05), cut: true, s: (f) => dolly(Y(0.05, 1.28, 2.25), [PIN.hook[0] - 0.1, PIN.hook[1] + 0.12, PIN.hook[2]], pushK(f, F(1.05), 0.004, 0.007, 22), { fov: 36, roll: -0.04 }) },
      { f: F_WOB0, cut: true, s: (f) => dolly(S(5.0, 1.0, 16.0), S(0.2, 5.6, 0), pushK(f, F_WOB0, 0.004, 0.007, 25), { fov: 48, roll: 0.04 }) }],
  // 1 Hangzhou: low heroic wide of the temple site, glide in on the ruler climbing the ladder
  2: [{ f: A[1], s: (f) => dolly(S(7.5, 0.8, 17.5), S(0.2, 6.2, 0), pushK(f, A[1], 0.0025), { fov: 52, roll: 0.03 }) },
      { f: F(T_CLIMBING) - 14, dur: 36, s: (f) => dolly(S(5.6, 1.7, 11.2), S(1.6, 3.0, 4.2), pushK(f, F(T_CLIMBING) - 14, 0.003), { fov: 44, roll: -0.03 }) }],
  // 2 inside the second storey: looking down through the open joists, the ruler steps, the floor rocks
  3: [{ f: A[2], s: inPag(3, [2.0, 1.55, 2.35], [-0.5, 0.75, -0.3], (f) => pushK(f, A[2], 0.003), { fov: 52, roll: 0.03 }) },
      { f: F(T_STEP) - 8, cut: true, s: (f) => inPag(3, [1.7, 0.95, 2.45], [-0.45, 0.8, 0.3], pushK(f, F(T_STEP) - 8, 0.003, 0.007, 25), { fov: 50, roll: -0.04 })(f) }],
  // 3 "Is my tower supposed to dance?" ruler close-up, clinging
  4: [{ f: A[3], s: (f) => inPag(4, [-0.05, 1.62, 2.55], [-0.45, 1.0, 0.35], pushK(f, A[3], 0.0035, 0.007, 25), { fov: 38, roll: 0.04 })(f) }],
  // 4 the builder thinks fast (close), then over his shoulder up at the bare top on "tiles"
  5: [{ f: A[4], s: (f) => dolly(S(-0.85, 1.55, 9.6), eye(P.sBuilder, 1.05), pushK(f, A[4], 0.004), { fov: 38, roll: -0.03 }) },
      { f: F(T_TILES0) - 10, cut: true, s: (f) => dolly(S(-2.6, 1.05, 9.4), S(0.2, 9.6, 0), pushK(f, F(T_TILES0) - 10, 0.0025), { fov: 50, roll: 0.04 }) }],
  // 5 up go the tiles: side wide with the porters, then high on the scaffold as the courses go on
  6: [{ f: A[5], s: (f) => dolly(S(-10.5, 2.4, 12.5), S(0, 5.8, 0), pushK(f, A[5], 0.0025), { fov: 50, roll: -0.03 }) },
      { f: F(T_BASKET) - 6, cut: true, s: (f) => dolly(S(-6.2, 6.4, 7.6), S(-0.4, 7.6, 1.6), pushK(f, F(T_BASKET) - 6, 0.003), { fov: 46, roll: 0.035 }) }],
  // 6 the ruler climbs again (wide, tiled now), it wobbles exactly as before (inside, rolling)
  7: [{ f: A[6], s: (f) => dolly(S(8.5, 1.3, 15.5), S(0.6, 5.6, 0.5), pushK(f, A[6], 0.0028), { fov: 46, roll: 0.03 }) },
      { f: F(T_WOBBLES) - 6, cut: true, s: inPag(7, [-2.05, 1.3, 2.05], [0.35, 1.1, -0.2], (f) => pushK(f, F(T_WOBBLES) - 6, 0.003), { fov: 48, roll: -0.03 }) }],
  // 7 heavier tower, angrier boss: two-shot on the ground, punch to the boss
  8: [{ f: A[7], s: (f) => dolly(S(0.05, 1.6, 14.6), S(0.05, 1.7, 6.6), pushK(f, A[7], 0.003), { fov: 58, roll: -0.03 }) },
      { f: F(T_ANGRIER) - 10, cut: true, s: (f) => dolly(S(1.45, 1.6, 9.2), eye(P.sRuler, 1.05), pushK(f, F(T_ANGRIER) - 10, 0.003, 0.008, 28), { fov: 38, roll: 0.04 }) }],
  // 8 Yu Hao: the workshop reveal, push on "carpenter"
  9: [{ f: A[8], s: (f) => dolly(Y(1.7, 1.5, -0.6), Y(-0.45, 1.35, -5.3), pushK(f, A[8], 0.0025), { fov: 46, roll: 0.03 }) },
      { f: F(T_FAMOUS) - 10, dur: 32, s: (f) => dolly(Y(0.6, 1.55, -2.6), eye(P.yYH, 0.95), pushK(f, F(T_FAMOUS) - 10, 0.003, 0.006, 30), { fov: 40, roll: -0.03 }) }],
  // 9 the lane at dusk: the builder sends his wife, she walks off toward the pagoda
  10: [{ f: A[9], s: (f) => dolly(L(0.35, 1.5, 3.4), L(0.1, 1.55, -1.2), pushK(f, A[9], 0.003), { fov: 44, roll: -0.03 }) },
       { f: F(T_SENDS) - 8, cut: true, s: (f) => dolly(L(-1.0, 1.4, 1.9), L(-0.35, 1.9, -9), pushK(f, F(T_SENDS) - 8, 0.0025), { fov: 46, roll: 0.03 }) }],
  // 10 the hairpin goes across at the moon gate (side two-shot), macro on the pin, then Yu Hao's wife
  11: [{ f: A[10], s: (f) => dolly(Y(2.1, 1.45, 2.6), Y(-0.15, 1.4, 0.55), pushK(f, A[10], 0.003), { fov: 40, roll: 0.03 }) },
       { f: F(T_HAIRPIN) - 8, cut: true, s: (f) => dolly(Y(0.35, 1.35, 1.95), PIN.hand, pushK(f, F(T_HAIRPIN) - 8, 0.004, 0.008, 26), { fov: 34, roll: -0.04 }) },
       { f: F(T_QUESTION) - 12, cut: true, s: (f) => dolly(Y(-0.25, 1.6, 2.4), eye(P.yYW, 1.0), pushK(f, F(T_QUESTION) - 12, 0.004), { fov: 38, roll: 0.03 }) }],
  // 11 Yu Hao hears it and laughs (courtyard, over the bench)
  12: [{ f: A[11], s: (f) => dolly(Y(-1.6, 1.55, -1.5), Y(-0.25, 1.05, -5.2), pushK(f, A[11], 0.003), { fov: 42, roll: -0.03 }) },
       { f: F(T_EASY) - 12, cut: true, s: (f) => dolly(Y(-0.95, 1.6, -3.4), eye(P.yYH, 1.0), pushK(f, F(T_EASY) - 12, 0.003, 0.008, 26), { fov: 38, roll: 0.04 }) }],
  // 12 "Lay boards on every floor": macro on the table model, boards appear, taps on "nail"
  13: [{ f: A[12], s: (f) => dolly(Y(1.75, 1.25, -3.15), Y(0.72, 1.18, -4.75), pushK(f, A[12], 0.0035), { fov: 40, roll: 0.03 }) },
       { f: F(T_NAIL) - 8, cut: true, s: (f) => dolly(Y(0.35, 1.05, -3.6), Y(0.75, 1.12, -4.75), pushK(f, F(T_NAIL) - 8, 0.003, 0.007, 26), { fov: 38, roll: -0.04 }) }],
  // 13 "No giant beams": Yu Hao with one plain board; "A gold hairpin": his wife bites it (the silent gag)
  14: [{ f: A[13], s: (f) => dolly(Y(-0.05, 1.45, -0.6), Y(-0.05, 1.45, -4.3), pushK(f, A[13], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_HAIRPIN2) - 10, cut: true, s: (f) => dolly(Y(1.55, 1.62, -2.1), eye(P.yYW2, 1.02), pushK(f, F(T_HAIRPIN2) - 10, 0.0035, 0.007, 26), { fov: 36, roll: -0.04 }) }],
  // 14 hammer x3 inside (low, boards slam in), then outside: the tower stands perfectly still
  15: [{ f: A[14], s: inPag(15, [1.75, 0.55, 2.4], [-0.35, 0.35, -1.1], (f) => pushK(f, A[14], 0.003), { fov: 52, roll: 0.03 }) },
       { f: F(T_STANDS) - 8, cut: true, s: (f) => dolly(S(7.8, 1.2, 15.5), S(0.3, 6.0, 0.2), pushK(f, F(T_STANDS) - 8, 0.0025), { fov: 44, roll: 0 }) }],
  // 15 because: each floor is a closed box (glowing outlines, three-quarter high angle)
  16: [{ f: A[15], s: (f) => dolly(S(-11.5, 3.6, 16.5), S(0, 6.2, 0), pushK(f, A[15], 0.003), { fov: 50, roll: -0.03 }) }],
  // 16 the shoebox on Shen Kuo's desk: twists without the lid, the lid goes on, it fights back
  17: [{ f: A[16], s: (f) => dolly(D(0.4, 1.5, 0.95), [DESKBOX[0], DESKBOX[1] + 0.1, DESKBOX[2]], pushK(f, A[16], 0.003), { fov: 38, roll: 0.03 }) },
       { f: F(T_TAPE) - 8, cut: true, s: (f) => dolly(D(-1.15, 1.35, 0.55), [DESKBOX[0], DESKBOX[1] + 0.12, DESKBOX[2]], pushK(f, F(T_TAPE) - 8, 0.003, 0.007, 25), { fov: 36, roll: -0.03 }) }],
  // 17 six sides: the faces fly apart and snap together; then the ruler stomps on the boarded floor (tea stays flat)
  18: [{ f: A[17], s: (f) => dolly(D(0.75, 1.55, 0.95), [DESKBOX[0], DESKBOX[1] + 0.16, DESKBOX[2]], pushK(f, A[17], 0.0035), { fov: 40, roll: -0.03 }) },
       { f: F_STOMP, cut: true, s: inPag(18, [1.75, 0.5, 2.6], [-0.2, 0.85, 0.0], (f) => pushK(f, F_STOMP, 0.0035, 0.007, 25), { fov: 50, roll: 0.03 }) }],
  // 18 Shen Kuo writes it down
  19: [{ f: A[18], s: (f) => dolly(D(1.0, 1.45, 1.6), D(0.3, 0.85, -1.3), pushK(f, A[18], 0.0035, 0.006, 30), { fov: 44, roll: 0.03 }) }],
  // 19 the question: golden wide of the finished, boarded pagoda with the three of them; slow crane up
  20: [{ f: A[19], s: (f) => { const u = glide((f - A[19]) / 90); return dolly(lerp3(S(0.6, 1.2, 13.2), S(0.9, 1.9, 14.2), u), S(-0.1, 3.8, 0), 1, { fov: 52, roll: -0.02 }); } }],
};

// impact kicks: [time s, strength 0.5-0.8]
const KICKS: [number, number][] = [[T_WOBBLY, 0.6], [T_STEP, 0.6], [T_DANCE, 0.5], [T_WOBBLES, 0.7], [T_BOSS, 0.5], [T_LAUGHS, 0.4],
  [T_NAIL, 0.5], [T_TIGHT, 0.4], [T_H0, 0.7], [T_H1, 0.7], [T_H2, 0.8], [T_FIGHTS, 0.5], [T_STOMPS, 0.8]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
const T = (f: number) => f / FPS;
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const Ln = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * Ln * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyesOf = (p: V3, h = 1.55): V3 => [p[0], p[1] + h, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: () => eyesOf(P.yBW, 1.3) },           // hook: the hairpin + the two wives sharp, pagoda soft
  { f: F(1.05), cInf: 12 },                                      // hairpin macro (focus = look)
  { f: F_WOB0, cInf: 6 },                                        // the wobbling pagoda itself
  { f: A[1], cInf: 5 },                                          // site wide
  { f: F(T_CLIMBING) - 14, dur: 30, cInf: 9 },                   // ruler on the ladder
  { f: A[2], cInf: 9 }, { f: F(T_STEP) - 8, cInf: 11 },          // inside
  { f: A[3], cInf: 13 },                                         // ruler CU (look point = his face)
  { f: A[4], cInf: 13, focus: () => eyesOf(P.sBuilder) },        // builder CU
  { f: F(T_TILES0) - 10, cInf: 6 },                               // up at the bare top
  { f: A[5], cInf: 5 }, { f: F(T_BASKET) - 6, cInf: 8 },
  { f: A[6], cInf: 5 }, { f: F(T_WOBBLES) - 6, cInf: 9 },
  { f: A[7], cInf: 10 }, { f: F(T_ANGRIER) - 10, cInf: 13 },
  { f: A[8], cInf: 9 }, { f: F(T_FAMOUS) - 10, dur: 30, cInf: 12 },
  { f: A[9], cInf: 9, focus: () => eyesOf(P.lB) }, { f: F(T_SENDS) - 8, dur: 30, cInf: 7 },
  { f: A[10], cInf: 11, focus: () => eyesOf(P.yBW, 1.4) }, { f: F(T_HAIRPIN) - 8, cInf: 13 }, { f: F(T_QUESTION) - 12, cInf: 13 },
  { f: A[11], cInf: 11, focus: () => eyesOf(P.yYH) }, { f: F(T_EASY) - 12, cInf: 13 },
  { f: A[12], cInf: 12 }, { f: F(T_NAIL) - 8, cInf: 13 },
  { f: A[13], cInf: 10, focus: () => eyesOf(P.yYH2) }, { f: F(T_HAIRPIN2) - 10, cInf: 13 },
  { f: A[14], cInf: 10 }, { f: F(T_STANDS) - 8, cInf: 5 },
  { f: A[15], cInf: 5 },
  { f: A[16], cInf: 12 }, { f: F(T_TAPE) - 8, cInf: 12 },
  { f: A[17], cInf: 12 }, { f: F_STOMP, cInf: 9 },
  { f: A[18], cInf: 11, focus: () => eyesOf(P.dShen, 1.45) },
  { f: A[19], cInf: 5 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (built by sets.ts fg): visible while a <= f < b inside their own shot */
export type Fg = { a: number; b: number; kind: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: A[1], b: A[2], kind: "timber", pos: S(3.4, 0, 12.6), yaw: 0.5 },
  { a: A[5], b: F(T_BASKET) - 6, kind: "baskets", pos: S(-8.4, 0, 9.6), yaw: 0.3 },
  { a: A[7], b: F(T_ANGRIER) - 10, kind: "timber", pos: S(-2.4, 0, 9.4), yaw: -0.2, s: 0.8 },
  { a: A[9], b: A[10], kind: "jar", pos: L(1.55, 0, 1.6), s: 0.9 },
  { a: A[11], b: F(T_EASY) - 12, kind: "bamboo", pos: Y(-2.6, 0, -2.3) },
  { a: A[18], b: A[19], kind: "vase", pos: D(1.25, 0, 0.55), yaw: 0.3 },
  { a: A[19], b: TOTAL, kind: "baskets", pos: S(1.9, 0, 10.6), yaw: -0.4 },
];
void T_BRIBING; void T_GOLD0; void T_HANGZHOU; void T_PAGODA; void T_FLOORS; void T_SWAY; void T_THINKS; void T_FAST; void T_SIR; void T_LIGHT;
void T_BASKET2; void T_CLIMBS; void T_BEFORE; void T_HEAVIER; void T_CURE; void T_CARPENTER; void T_YU; void T_RIVAL; void T_WIFE2; void T_SMALL;
void T_HEARS; void T_THATS2; void T_GIANT; void T_BEAMS; void T_FLOORBOARDS; void T_BOX; void T_TWISTS; void T_SCHOLAR; void T_SHEN; void T_WROTE;
void T_WOULD; void T_PAY; void T_FOLLOW; void T_PAGODA; void T_STILL; void T_GOLD0; void BOWL;
