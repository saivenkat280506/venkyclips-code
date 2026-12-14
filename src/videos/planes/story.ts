// Timeline of "The Planes That Never Came Back": one shot per script line (voice/words.json via timing.ts), each
// cut 2 frames before its line's first word. Camera grammar from the bridge short: smootherstep glides of 18-40 f,
// every hold creeps in (pushK), punch pushes on key words, flip-sign kicks decaying over 7 f on impacts, 4-5 deg rolls,
// DOF per beat (cInf px at 1080), foreground props in about a third of the shots.
import { LINE_T, VOICE_S, wordT } from "./timing";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
export type SetName = "air" | "hangar" | "ops" | "dusk" | "class";
export const SET_AT: Record<SetName, V3> = { air: [0, 0, 0], hangar: [300, 0, 0], ops: [500, 0, 0], dusk: [-400, 0, 0], class: [800, 0, 0] };
const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 7: the taxiing bomber, then the board from "In go the red pins" */
export const F_PINS7 = F(wordT("in") - 0.15);
const SETS: SetName[] = ["air", "air", "air", "air", "air", "hangar", "ops", "air", "ops", "ops", "ops", "ops", "dusk", "class", "class", "air", "air", "air"];
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: i === 12 ? "golden" : "day",
  set: i === 7 ? (f: number) => (f < F_PINS7 ? "air" : "ops") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 6: 8, 13: 10, 14: 8, 16: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
export const T_MISSED = wordT("missed"), T_RING = wordT("ring"), T_LAUGH = wordT("laughing"), T_PROP = wordT("propeller");
export const T_HEAVY = wordT("heavy"), T_PLATES = wordT("plates"), T_WASTED = wordT("wasted.");
export const T_WALL = wordT("wall."), T_RED = wordT("red", 1), T_TAIL = wordT("tail"), T_PAPER = wordT("paper");
export const T_HUNDREDS = wordT("hundreds"), T_SMUG = wordT("smug."), T_LOOK = wordT("looks");
export const T_TWELVE = wordT("twelve"), T_LANTERN = wordT("lantern"), T_NINE = wordT("nine.");
export const T_CRACKED = wordT("cracked"), T_SNAPPED = wordT("snapped"), T_BIN = wordT("bin.");
export const T_ENGINES = wordT("engines."), T_CLEAN = wordT("clean"), T_THREE = wordT("three");
export const T_COUNT = wordT("counting."), T_CHALKS = wordT("chalks");

/** pins on the board at time t: wings first (line 7), tail (line 8), then the crowd (line 9) */
export const PIN_WING = 64, PIN_TAIL = 120, PIN_ALL = 430;
export const pinsAt = (t: number) => {
  if (t < F_PINS7 / FPS) return 0;
  if (t < LINE_T[8]) return Math.round(PIN_WING * smooth((t - F_PINS7 / FPS) / 0.9));
  if (t < LINE_T[9]) return Math.round(PIN_WING + (PIN_TAIL - PIN_WING) * smooth((t - T_TAIL) / 1.6));
  if (t < LINE_T[10]) return Math.round(PIN_TAIL + (PIN_ALL - PIN_TAIL) * clamp01((t - LINE_T[9] - 0.2) / (T_HUNDREDS + 0.5 - LINE_T[9] - 0.2)) ** 1.3);
  return PIN_ALL;
};
/** the paper tail turning red (line 8) */
export const tailRed = (t: number) => (t < LINE_T[8] ? 0 : smooth((t - (T_RED - 0.5)) / 0.6));
/** chalk rings on the hero bomber: per hole k of n -> pop scale and glow */
export const ringAt = (id: number, t: number, k: number, n: number) => {
  if (id === 2) { // line 1: rings pop in one after another around the holes
    const t0 = LINE_T[1] + 0.1 + (k / n) * 2.2, u = clamp01((t - t0) / 0.18);
    return { s: u <= 0 ? 0 : u < 1 ? 1.25 * Math.sin(u * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1, glow: Math.max(0, 1 - Math.abs(t - t0 - 0.12) / 0.3) * 0.8 };
  }
  if (id === 17) { // line 16: rings glow one by one
    const t0 = LINE_T[16] + 0.3 + (k / n) * 2.4;
    return { s: 1, glow: 0.15 + 0.85 * Math.max(0, 1 - Math.abs(t - t0) / 0.45) + 0.35 * smooth((t - t0) / 0.4) };
  }
  if (id === 18) return { s: 1, glow: 0.25 };
  return { s: 1, glow: 0 };
};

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// key positions (see world.ts / bomber.ts): hero bomber at the origin, nose +z; inner engine fronts ~(+-4.1, 3.2, 4.5),
// outer ~(+-8.2, 3.4, 3.8); wing underside ~2.2 m at x 6. The board in the ops room is centred at (0, 1.95, -3.86).
export const ENG_IN: V3 = [4.1, 3.21, 4.53], ENG_OUT: V3 = [8.2, 3.42, 3.79];
export const BOARD: V3 = at("ops", 0, 1.95, -3.86);
export const BOARD_W = 3.0, BOARD_H = 2.05;
/** plan (x, z) of the bomber -> point on the board (nose up) */
export const boardPt = (x: number, z: number, dz = 0.02): V3 => [BOARD[0] + (x / 34) * BOARD_W * 0.94, BOARD[1] + ((z + 0.9) / 24.5) * BOARD_H * 0.9, BOARD[2] + dz];
// people (world, feet on the ground)
export const P = {
  math0: [6.3, 0, 7.4] as V3, chief0: [4.5, 0, 8.6] as V3, crew0: [[3.2, 0, 7.2], [8.1, 0, 9.0], [2.1, 0, 9.6]] as V3[],
  chiefProp: [3.5, 0, 5.15] as V3, mathNote: [7.4, 0, 6.9] as V3,
  opsMath: at("ops", 1.55, 0, -3.25), opsChief: at("ops", -0.95, 0, -2.35), opsMathStare: at("ops", 0.9, 0, -1.2),
  hangarChief: at("hangar", -1.3, 0, -1.6), hangarMath: at("hangar", 1.6, 0, -1.2), hangarCrew: at("hangar", 0.25, 0, -2.6),
  duskChief: at("dusk", 0.6, 0, 0), ladder: [6.25, 0, 5.3] as V3,
};
export const PLANE2 = { park: [-34, 0, -8] as V3, yaw: 0.55 };
/** the taxiing bomber (line 7): from far left rolling toward the lens, stopping */
export const taxiAt = (t: number): { pos: V3; yaw: number } => {
  const u = smooth((t - LINE_T[7] + 0.4) / 2.6);
  return { pos: [-70 + 36 * u, 0, -60 + 52 * u], yaw: 0.6 };
};

const S0a = (f: number) => dolly([1.9, 0.5, 15.2], [6.8, 2.7, 3.4], pushK(f, 0, 0.0028), { fov: 52, roll: 0.03 });
const S0b = (f: number) => dolly([3.8, 0.7, 12.6], [6.9, 2.4, 5.2], pushK(f, 80, 0.003, 0.006, 30), { fov: 46, roll: -0.04 });
const S1a = (f: number) => dolly([5.6, 0.95, 1.6], [9.6, 2.55, -1.1], pushK(f, A[1], 0.0025), { fov: 56, roll: 0.05 });
const S2a = (f: number) => dolly([2.4, 1.1, 10.6], [3.9, 1.75, 5.1], pushK(f, A[2], 0.003, 0.006, 30), { fov: 46 });
const S3a = (f: number) => dolly([4.0, 1.55, 8.3], [3.62, 1.62, 5.15], pushK(f, A[3], 0.0035), { fov: 34, roll: 0.04 });
const S4a = (f: number) => dolly([7.9, 1.55, 9.6], [7.35, 1.4, 6.9], pushK(f, A[4], 0.003, 0.006, 30), { fov: 36, roll: -0.035 });
const S5a = (f: number) => dolly(at("hangar", 0.4, 1.5, 4.6), at("hangar", 0.1, 1.35, -1.8), pushK(f, A[5], 0.0025), { fov: 44 });
const S5b = (f: number) => dolly(at("hangar", 0.35, 1.35, 2.2), at("hangar", -0.2, 1.3, -2.2), pushK(f, F(T_HEAVY) - 10, 0.003, 0.007, 30), { fov: 46, roll: 0.04 });
const S6a = (f: number) => dolly(at("ops", 0.9, 1.55, 2.6), at("ops", 0.55, 1.7, -3.8), pushK(f, A[6], 0.003, 0.006, 25), { fov: 46 });
const S7a = (f: number) => dolly([-24, 1.3, 14], [-40, 2.4, -14], pushK(f, A[7], 0.0025), { fov: 40 });
const S7b = (f: number) => dolly(at("ops", 0.6, 1.7, 2.9), at("ops", 0.15, 1.85, -3.86), pushK(f, F_PINS7, 0.003, 0.006, 30), { fov: 50, roll: 0.03 });
const S8a = (f: number) => dolly(at("ops", -1.9, 1.6, 3.1), at("ops", -0.1, 1.7, -3.86), pushK(f, A[8], 0.0025), { fov: 50 });
const S8b = (f: number) => dolly(at("ops", 0.1, 1.45, -1.2), [BOARD[0], BOARD[1] - 0.62, BOARD[2]], pushK(f, F(T_PAPER) - 6, 0.003, 0.007, 30), { fov: 40, roll: -0.04 });
const S9a = (f: number) => dolly(at("ops", 0.35, 1.85, 0.7), at("ops", 0.05, 1.9, -3.86), 1 / pushK(f, A[9], 0.0045), { fov: 50 });
const S10a = (f: number) => dolly(at("ops", -0.35, 1.5, 1.4), at("ops", -0.75, 1.55, -2.6), pushK(f, A[10], 0.003, 0.006, 30), { fov: 40, roll: 0.04 });
const S11a = (f: number) => dolly(at("ops", 1.6, 1.62, 1.2), at("ops", 0.95, 1.55, -1.2), pushK(f, A[11], 0.0035), { fov: 34, roll: -0.03 });
const S11b = (f: number) => { const e = boardPt(6.15, 4.0); return dolly(at("ops", 1.0, 2.1, -1.2), [e[0], e[1], e[2]], pushK(f, F(T_LOOK) - 30, 0.004, 0.009, 40), { fov: 40 }); };
const S12a = (f: number) => dolly(at("dusk", 1.9, 1.45, 3.4), at("dusk", 0.2, 1.4, -0.4), pushK(f, A[12], 0.003), { fov: 42, roll: 0.03 });
const S12b = (f: number) => dolly(at("dusk", 1.6, 1.55, 2.4), at("dusk", 0.35, 1.45, -0.3), pushK(f, F(T_LANTERN) - 12, 0.003, 0.007, 30), { fov: 38, roll: -0.04 });
const S13a = (f: number) => dolly(at("class", 0.3, 1.32, 1.0), at("class", -0.05, 0.9, -0.45), pushK(f, A[13], 0.003, 0.006, 30), { fov: 42, roll: 0.03 });
const S14a = (f: number) => dolly(at("class", 1.9, 1.45, 1.9), at("class", 2.6, 0.45, -0.6), pushK(f, A[14], 0.003, 0.007, 30), { fov: 44, roll: 0.03 });
const S15a = (f: number) => dolly([PLANE2.park[0] + 4.6, 1.3, PLANE2.park[2] + 4.6], [PLANE2.park[0] - 0.4, 1.55, PLANE2.park[2] - 4.0], pushK(f, A[15], 0.0028), { fov: 44, roll: -0.03 });
const S16a = (f: number) => dolly([21, 1.4, 25], [1.5, 2.6, 0.5], pushK(f, A[16], 0.0022), { fov: 44 });
const S17a = (f: number) => dolly([3.0, 0.9, 12.6], [5.5, 2.5, 5.2], pushK(f, A[17], 0.0025), { fov: 46, roll: 0.03 });
const S17b = (f: number) => dolly([3.6, 1.6, 11.2], [5.5, 2.95, 5.1], pushK(f, F(T_ENGINES) - 12, 0.003, 0.008, 35), { fov: 42, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S0a }, { f: F(T_MISSED) - 34, dur: 30, s: S0b }],
  2: [{ f: A[1], s: S1a }],
  3: [{ f: A[2], s: S2a }],
  4: [{ f: A[3], s: S3a }],
  5: [{ f: A[4], s: S4a }],
  6: [{ f: A[5], s: S5a }, { f: F(T_HEAVY) - 10, cut: true, s: S5b }],
  7: [{ f: A[6], s: S6a }],
  8: [{ f: A[7], s: S7a }, { f: F_PINS7, cut: true, s: S7b }],
  9: [{ f: A[8], s: S8a }, { f: F(T_PAPER) - 6, cut: true, s: S8b }],
  10: [{ f: A[9], s: S9a }],
  11: [{ f: A[10], s: S10a }],
  12: [{ f: A[11], s: S11a }, { f: F(T_LOOK) - 30, dur: 34, s: S11b }],
  13: [{ f: A[12], s: S12a }, { f: F(T_LANTERN) - 12, cut: true, s: S12b }, { f: F(T_NINE) - 4, dur: 20, s: rolled(S12b, 0.03) }],
  14: [{ f: A[13], s: S13a }],
  15: [{ f: A[14], s: S14a }],
  16: [{ f: A[15], s: S15a }],
  17: [{ f: A[16], s: S16a }],
  18: [{ f: A[17], s: S17a }, { f: F(T_ENGINES) - 12, dur: 28, s: S17b }],
};

// impact kicks: plates on the scale, the paper tail, "nine", "snapped", "engines"
const KICKS: [number, number][] = [[T_HEAVY, 0.8], [T_PLATES, 0.5], [T_RED, 0.5], [T_NINE, 0.6], [T_SNAPPED, 0.7], [T_ENGINES, 0.8]];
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
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyesOf = (p: V3, h = 1.55): V3 => [p[0], p[1] + h, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: () => eyesOf(P.math0) },        // hook: the group sharp, hangar soft
  { f: A[1], cInf: 10 },                                     // wing underside (focus = look)
  { f: A[2], cInf: 11, focus: () => eyesOf(P.chiefProp) },  // chief + prop
  { f: A[3], cInf: 14, focus: () => eyesOf(P.chiefProp) },  // CU chief
  { f: A[4], cInf: 14, focus: () => eyesOf(P.mathNote, 1.45) }, // CU mathematician
  { f: A[5], cInf: 11 },                                     // hangar scale
  { f: A[6], cInf: 10 },                                     // ops wide
  { f: A[7], cInf: 6 },                                     // taxi wide
  { f: F_PINS7, cInf: 10, focus: () => BOARD },                                  // board
  { f: A[8], cInf: 10, focus: () => BOARD },
  { f: A[9], cInf: 8, focus: () => BOARD },                                     // crowded board, pull back
  { f: A[10], cInf: 12, focus: () => eyesOf(P.opsChief) },  // smug chief
  { f: A[11], cInf: 13, focus: () => eyesOf(P.opsMathStare) },
  { f: F(T_LOOK) - 30, dur: 34, cInf: 9 },                  // push to the empty engines (focus = look)
  { f: A[12], cInf: 10, focus: () => eyesOf(P.duskChief) }, // dusk runway
  { f: A[13], cInf: 12 },                                   // desk phones
  { f: A[14], cInf: 12 },                                   // bin
  { f: A[15], cInf: 11 },                                    // chief chalking plane 2
  { f: A[16], cInf: 5 },                                    // wide bomber
  { f: A[17], cInf: 12, focus: () => [5.6, 2.8, 5.3] },       // ladder at the engine
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (built by world.ts): visible while a <= f < b inside their own shot */
export type Fg = { a: number; b: number; kind: "chock" | "drum" | "crate" | "lamp" | "toolbox" | "mug"; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 0, b: A[1], kind: "chock", pos: [3.0, 0, 10.3], s: 1, yaw: 0.4 },
  { a: A[2], b: A[3], kind: "toolbox", pos: [3.25, 0, 8.6], s: 1, yaw: -0.3 },
  { a: A[5], b: A[6], kind: "crate", pos: at("hangar", 1.6, 0, 2.6), s: 1, yaw: 0.2 },
  { a: A[10], b: A[11], kind: "lamp", pos: at("ops", 0.55, 0, 0.2), s: 1 },
  { a: A[15], b: A[16], kind: "drum", pos: [PLANE2.park[0] + 4.6, 0, PLANE2.park[2] + 2.6], s: 1 },
];
