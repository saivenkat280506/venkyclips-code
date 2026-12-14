// Timeline of "The Inspector Who Praised a Repair Nobody Made": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0035 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   factory - the 1904 motor works floor: a line of early motor cars on a track, each with a painted number plate
//   paint   - the paint shop at night: two cars on the paint track, paint pots, lamps, the REWIND board
//   bench   - the fitting bench: the short bolt in a bracket, the '2 NUTS' sign, the trade-magazine stand
//   class   - a small schoolroom: the teacher's desk and the NAME: SAM sheet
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
export type SetName = "factory" | "paint" | "bench" | "class";
export const SET_AT: Record<SetName, V3> = { factory: [0, 0, 0], paint: [400, 0, 0], bench: [0, 0, 400], class: [400, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];
export { F };

// ---------------- story state ----------------
export const T_WIPES = wordT("wipes"), T_NUMBER0 = wordT("number"), T_ROLL = wordT("roll"), T_PAINTED = wordT("painted"), T_INSPECTOR = wordT("inspector");
export const T_BAD = wordT("bad"), T_REPLACED = wordT("replaced"), T_PERSONALLY = wordT("personally"), T_EVENING = wordT("evening"), T_NOPART = wordT("no");
export const T_FIX1 = wordT("fix", 1), T_INSP1 = wordT("inspector", 1), T_MARCHES = wordT("marches"), T_NUMBER2 = wordT("number", 2);
export const T_LOOKS = wordT("looks"), T_TAPS = wordT("taps"), T_SQUINTS = wordT("squints"), T_BEST = wordT("best"), T_SEEN = wordT("seen");
export const T_WAIT = wordT("wait"), T_TOUCHED = wordT("touched"), T_REWIND = wordT("rewind"), T_WIPE = wordT("wipe"), T_GOOD = wordT("good");
export const T_OFF2 = wordT("off", 2), T_PAINT1 = wordT("paint", 1), T_SWAPPED = wordT("swapped"), T_SWITCH = wordT("switch"), T_TRACK = wordT("track");
export const T_SAME = wordT("same"), T_WITNESS = wordT("witness"), T_NUTS = wordT("nuts"), T_SHORT = wordT("short"), T_PIPE = wordT("pipe");
export const T_SPIN = wordT("spin"), T_SECOND = wordT("second"), T_TOP = wordT("top"), T_CHECKS = wordT("checks"), T_NUT2 = wordT("nut", 2);
export const T_TEACHER = wordT("teacher"), T_NAME1 = wordT("name", 1), T_MAGAZINE = wordT("magazine"), T_MAY = wordT("may");
export const T_CHECK1 = wordT("check", 1), T_NUMBER5 = wordT("number", 5);

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 16: the plate in the factory, then the nuts on the bench from "the nut" */
export const F_NUT16 = F(T_NUT2) - 8;
const SETS: SetName[] = ["paint", "factory", "factory", "factory", "factory", "factory", "factory", "factory", "factory", "factory",
  "paint", "paint", "paint", "paint", "bench", "bench", "factory", "class", "bench", "factory"];
const GOLDEN = new Set([1, 6, 7, 11, 12, 13, 14]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 16 ? (f: number) => (f < F_NUT16 ? "factory" : "bench") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 6: 8, 8: 10, 15: 10, 17: 8, 18: 8, 19: 8, 20: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the cars: pure functions of (shot id, story time) ----------------
/** factory line: car x (front = +x), plate numbers; the bad car is #12 (x 0) until the night swap, then it is the car at x 3 wearing 11 */
export const LINE_X = [-9, -6, -3, 0, 3, 6], LINE_NUM = ["15", "14", "13", "12", "11", "10"];
/** paint track: the bad car behind (x -1.5), the good car in front (x 1.5) */
export const PAINT_X = [-1.5, 1.5];
export type Plate = { txt: string; reveal: number };
const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
/** index (in LINE_X) of the car with the bent wheel in the factory on shot id */
export const lineBent = (id: number) => (id >= 8 ? 4 : 3);
/** the factory plate of car i: line 2 sees #13 painted on, everything else reads in order (that is the joke) */
export const linePlate = (id: number, t: number, i: number): Plate => ({ txt: LINE_NUM[i], reveal: id === 3 && i === 2 ? 0.25 + 0.75 * prog(t, T_PAINTED - 0.3, T_PAINTED + 1.2) : 1 });
/** the paint-shop pair: [bad car, good car] plates, positions (x, z) and the disguise */
export const paintState = (id: number, t: number) => {
  let bad: Plate = { txt: "12", reveal: 1 }, good: Plate = { txt: "11", reveal: 1 }, u = 0, disguise = 0;
  if (id === 1) bad = { txt: "12", reveal: 0.85 - 0.85 * prog(t, T_WIPES - 0.2, T_NUMBER0 + 0.3) };
  if (id === 12) { bad = { txt: "12", reveal: 1 - prog(t, T_WIPE - 0.1, T_WIPE + 0.9) }; good = { txt: "11", reveal: 1 - prog(t, T_OFF2 - 0.2, T_OFF2 + 0.7) }; }
  if (id === 13) { bad = { txt: "11", reveal: prog(t, T_PAINT1 - 0.1, T_SWAPPED) }; good = { txt: "12", reveal: prog(t, T_PAINT1 + 0.2, T_SWAPPED + 0.2) }; u = smooth(prog(t, T_SWITCH - 0.1, T_TRACK + 0.3)); }
  if (id === 14) { bad = { txt: "11", reveal: 1 }; good = { txt: "12", reveal: 1 }; u = 1; disguise = smooth(prog(t, T_WITNESS - 0.25, T_WITNESS + 0.1)); }
  // the switch: the bad car swings out behind (z -) and forward; the good car rolls back along the track
  const bx = PAINT_X[0] + (PAINT_X[1] - PAINT_X[0]) * u, bz = -2.0 * Math.sin(Math.PI * u), gx = PAINT_X[1] + (PAINT_X[0] - PAINT_X[1]) * u;
  return { bad, good, bad3: [bx, bz] as [number, number], good3: [gx, 0] as [number, number], disguise };
};
/** the bench: pipe (0 up and away .. 1 seated on the first nut) and second nut (0 .. 1) for lines 15-16 */
export const nutsAt = (id: number, t: number) => {
  if (id < 16) return { pipe: 0, nut2: 0, spin: 0 };
  if (id > 16) return { pipe: 1, nut2: 1, spin: 0 };
  const nut2 = easeOut(prog(t, T_SPIN - 0.1, T_SECOND + 0.4));
  return { pipe: easeOut(prog(t, T_PIPE - 0.3, T_PIPE + 0.4)), nut2, spin: nut2 < 1 ? t * 9 : 0 };
};
/** the tick on Sam's sheet, the REWIND board */
export const tickAt = (id: number, t: number) => (id === 18 ? prog(t, T_NAME1 - 0.05, T_NAME1 + 0.25) : 0);
export const rewindAt = (id: number, t: number) => (id === 11 ? prog(t, T_REWIND - 0.15, T_REWIND + 0.05) : 0);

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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
void zoom; void rolled;

// ---------------- people + props (world, feet on the ground) ----------------
const Fa = (x: number, y: number, z: number) => at("factory", x, y, z), Pa = (x: number, y: number, z: number) => at("paint", x, y, z);
const Be = (x: number, y: number, z: number) => at("bench", x, y, z), Cl = (x: number, y: number, z: number) => at("class", x, y, z);
/** the side plate of a car whose centre is (x, z): on the seat back, facing +z */
export const plateOf = (x: number, z = 0): [number, number, number] => [x - 0.72, 1.12, z + 0.57];
const PL12 = Fa(...plateOf(0)), PLB = Pa(...plateOf(PAINT_X[0])), PLG = Pa(...plateOf(PAINT_X[1]));
/** inspector walk on line 7: x along the line */
export const marchX = (t: number) => -7.5 + 6.0 * smooth((t - LINE_T[7] + 0.1) / (T_NUMBER2 - LINE_T[7] + 0.1));
export const P = {
  // paint shop
  pW0: Pa(PAINT_X[0] - 1.22, 0, 0.8), pW1: Pa(PAINT_X[0] + 0.25, 0, 1.25), pFore: Pa(PAINT_X[0] + 0.1, 0, -1.3),
  pW0b: Pa(PAINT_X[0] - 1.25, 0, 0.8), pW1b: Pa(PAINT_X[1] - 1.25, 0, 0.8),
  // factory
  fW2: Fa(-4.75, 0, 0.82), fInspEnd: Fa(7.4, 0, 1.5), fW0far: Fa(-7.2, 0, 1.6), fW1far: Fa(2.0, 0, -1.4),
  fInsp3: Fa(1.1, 0, 1.5), fFore3: Fa(-0.2, 0, 1.45),
  fFore5: Fa(-2.4, 0, 1.6), fW5a: Fa(-3.3, 0, 1.3), fW5b: Fa(-1.5, 0, 1.35), fW5c: Fa(-2.9, 0, 0.75),
  fInsp7: Fa(-1.55, 0, 1.0), fFore9: Fa(0.75, 0, 1.75), fW9a: Fa(1.35, 0, 2.05), fW9b: Fa(0.2, 0, 2.2),
  fFore20: Fa(1.0, 0, 1.9),
  // bench
  bInsp: Be(-0.85, 0, -1.25), bFore: Be(0.6, 0, -1.2), bW: Be(1.5, 0, -1.25), bForeMag: Be(3.15, 0, -0.85),
  // class
  cTeach: Cl(-0.55, 0, -1.15), cSam: Cl(0.45, 0, 0.85),
};
/** story props: the bolt (top of the bracket), the magazine, the sheet */
export const BOLT = Be(0.05, 0.98, -0.2);
export const MAG = Be(4.0, 1.42, -1.05);
export const SHEET = Cl(0.2, 1.18, -0.5);
export const REWIND = Pa(0.2, 2.55, -3.85);

const eye = (p: V3, h = 1.5): V3 => [p[0], p[1] + h - 0.08, p[2]];
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
void PLG;

const CAMS: Record<number, Key[]> = {
  // 0 hook: the painter already wiping #12 off the broken car (bent wheel), the foreman watching; macro on the plate by 1.2 s
  1: [{ f: 0, s: (f) => dolly(Pa(-1.3, 1.5, 4.1), Pa(-2.1, 1.05, 0.3), pushK(f, 0, 0.0045), { fov: 48, roll: 0.03 }) },
      { f: F(1.2), cut: true, s: (f) => dolly([PLB[0] + 0.35, 1.3, PLB[2] + 1.4], up(PLB, 0.02), pushK(f, F(1.2), 0.004, 0.007, 22), { fov: 36, roll: -0.04 }) },
      { f: F(2.25), cut: true, s: (f) => dolly(Pa(-2.6, 1.5, 3.4), Pa(-2.05, 1.25, 0.3), pushK(f, F(2.25), 0.004), { fov: 42, roll: 0.03 }) }],
  // 1 1904: low heroic wide down the line of cars, glide along as they "roll"
  2: [{ f: A[1], s: (f) => dolly(Fa(9.5, 0.9, 4.2), Fa(-2.0, 1.2, -0.4), pushK(f, A[1], 0.0025), { fov: 52, roll: 0.03 }) },
      { f: F(T_ROLL) - 10, dur: 40, s: (f) => dolly(Fa(5.0, 1.1, 5.2), Fa(-3.5, 1.1, -0.2), pushK(f, F(T_ROLL) - 10, 0.003), { fov: 50, roll: -0.02 }) }],
  // 2 the painted number (#13 brushed on), then the inspector waiting at the end of the line
  3: [{ f: A[2], s: (f) => dolly(Fa(-4.35, 1.4, 3.4), Fa(-4.3, 1.25, 0.4), pushK(f, A[2], 0.0035), { fov: 40, roll: -0.03 }) },
      { f: F(T_INSPECTOR) - 12, cut: true, s: (f) => dolly(Fa(5.2, 1.5, 5.0), eye(P.fInspEnd, 1.3), pushK(f, F(T_INSPECTOR) - 12, 0.003, 0.007, 25), { fov: 44, roll: 0.03 }) }],
  // 3 the bad part: inspector points at the bent wheel, foreman sweats
  4: [{ f: A[3], s: (f) => dolly(Fa(0.4, 1.4, 5.4), Fa(0.4, 1.15, 0.8), pushK(f, A[3], 0.003), { fov: 46, roll: 0.03 }) },
      { f: F(T_BAD) - 6, cut: true, s: (f) => dolly(Fa(-1.9, 0.95, 2.6), Fa(-0.85, 0.55, 0.62), pushK(f, F(T_BAD) - 6, 0.003, 0.007, 25), { fov: 40, roll: -0.04 }) },
      { f: F(T_REPLACED) - 14, cut: true, s: (f) => dolly(Fa(0.75, 1.5, 5.0), Fa(0.7, 1.35, 1.0), pushK(f, F(T_REPLACED) - 14, 0.0035), { fov: 44, roll: 0.02 }) }],
  // 4 "I will check this car again in the morning. Personally." inspector close-up, punch on "personally"
  5: [{ f: A[4], s: (f) => dolly(Fa(2.0, 1.55, 4.7), eye(P.fInsp3, 1.22), pushK(f, A[4], 0.003, 0.0, 25), { fov: 38, roll: -0.03 }) },
      { f: F(T_PERSONALLY) - 8, cut: true, s: (f) => dolly(Fa(1.75, 1.6, 4.5), eye(P.fInsp3, 1.3), pushK(f, F(T_PERSONALLY) - 8, 0.003, 0.009, 30), { fov: 36, roll: 0.04 }) }],
  // 5 evening, the crew around an empty parts crate
  6: [{ f: A[5], s: (f) => dolly(Fa(-2.1, 1.5, 6.4), Fa(-2.35, 1.3, 1.0), pushK(f, A[5], 0.003), { fov: 46, roll: 0.03 }) },
      { f: F(T_NOPART) - 8, dur: 30, s: (f) => dolly(Fa(-2.2, 1.15, 4.2), Fa(-2.35, 0.75, 2.4), pushK(f, F(T_NOPART) - 8, 0.003), { fov: 42, roll: -0.03 }) }],
  // 6 the huddle: the foreman's idea, punch on "inspector"
  7: [{ f: A[6], s: (f) => dolly(Fa(-2.2, 1.62, 4.6), eye(P.fFore5, 1.5), pushK(f, A[6], 0.003), { fov: 40, roll: -0.03 }) },
      { f: F(T_FIX1) - 8, cut: true, s: (f) => dolly(Fa(-2.55, 1.66, 3.5), eye(P.fFore5, 1.58), pushK(f, F(T_FIX1) - 8, 0.003, 0.008, 28), { fov: 36, roll: 0.04 }) }],
  // 7 next morning: the inspector marches down the line to #12
  8: [{ f: A[7], s: (f) => { const x = marchX(f / FPS); return dolly(Fa(x + 1.8, 1.4, 5.2), Fa(x + 0.7, 1.35, 0.9), 1, { fov: 44, roll: 0.02 }); } },
      { f: F(T_NUMBER2) - 6, dur: 22, s: (f) => dolly(Fa(-0.3, 1.4, 3.6), Fa(-1.0, 1.25, 0.7), pushK(f, F(T_NUMBER2) - 6, 0.003), { fov: 42, roll: -0.02 }) }],
  // 8 looks / taps / squints
  9: [{ f: A[8], s: (f) => dolly(Fa(0.8, 1.5, 3.8), Fa(-1.05, 1.35, 0.7), pushK(f, A[8], 0.003), { fov: 42, roll: 0.03 }) },
      { f: F(T_TAPS) - 4, cut: true, s: (f) => dolly(Fa(-0.2, 1.45, 3.7), Fa(-0.85, 1.12, 0.8), pushK(f, F(T_TAPS) - 4, 0.003), { fov: 38, roll: -0.04 }) },
      { f: F(T_SQUINTS) - 4, cut: true, s: (f) => dolly(Fa(-1.0, 1.68, 3.9), eye(P.fInsp7, 1.62), pushK(f, F(T_SQUINTS) - 4, 0.003, 0.009, 25), { fov: 34, roll: 0.04 }) }],
  // 9 "best replacement job I have ever seen": inspector + the crew holding their breath
  10: [{ f: A[9], s: (f) => dolly(Fa(2.4, 1.6, 4.9), Fa(-0.25, 1.3, 1.35), pushK(f, A[9], 0.003), { fov: 44, roll: -0.03 }) },
       { f: F(T_BEST) - 8, cut: true, s: (f) => dolly(Fa(-0.9, 1.5, 3.8), eye(P.fInsp7, 1.2), pushK(f, F(T_BEST) - 8, 0.003, 0.008, 28), { fov: 38, roll: 0.03 }) }],
  // 10 wait: the bent wheel is still bent; whip to the REWIND board
  11: [{ f: A[10], s: (f) => dolly(Pa(-1.3, 1.1, 2.9), Pa(-2.1, 0.75, 0.62), pushK(f, A[10], 0.004), { fov: 42, roll: 0.03 }) },
       { f: F(T_REWIND) - 8, cut: true, s: (f) => { const u = glide((f - F(T_REWIND) + 8) / 14); return dolly(Pa(0.2, 2.0, 1.7), up(REWIND, -0.25), pushK(f, F(T_REWIND) - 8, 0.004, 0.008, 25), { fov: 44, roll: -0.3 * (1 - u) + 0.03 }); } }],
  // 11 the painters wipe both numbers (wide), then the good car in front (close)
  12: [{ f: A[11], s: (f) => dolly(Pa(-0.6, 1.5, 6.6), Pa(-0.6, 1.2, 0.4), pushK(f, A[11], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_GOOD) - 8, cut: true, s: (f) => dolly([PLG[0] + 0.5, 1.35, PLG[2] + 1.85], up(PLG, 0.05), pushK(f, F(T_GOOD) - 8, 0.0035, 0.007, 25), { fov: 38, roll: -0.03 }) }],
  // 12 painted back on, swapped (close on the bad car), then the switch on the paint track (high wide)
  13: [{ f: A[12], s: (f) => dolly([PLB[0] + 0.3, 1.35, PLB[2] + 1.65], up(PLB, 0.03), pushK(f, A[12], 0.0035, 0.007, 25), { fov: 38, roll: 0.03 }) },
       { f: F(T_SWITCH) - 10, cut: true, s: (f) => dolly(Pa(0.0, 3.4, 7.0), Pa(0.0, 0.7, -0.4), pushK(f, F(T_SWITCH) - 10, 0.0025), { fov: 48, roll: -0.02 }) }],
  // 13 same car, new name: the bad car in disguise
  14: [{ f: A[13], s: (f) => dolly(Pa(5.0, 1.35, 2.6), Pa(2.4, 1.05, 0.1), pushK(f, A[13], 0.0035), { fov: 40, roll: 0.03 }) },
       { f: F(T_WITNESS) - 8, cut: true, s: (f) => dolly(Pa(4.3, 1.15, 0.6), Pa(2.9, 1.0, 0.0), pushK(f, F(T_WITNESS) - 8, 0.0035, 0.008, 28), { fov: 38, roll: -0.04 }) }],
  // 14 the bench: inspector at the 2 NUTS sign; the bolt is too short
  15: [{ f: A[14], s: (f) => dolly(Be(-0.1, 1.6, 3.2), Be(-0.2, 1.65, -1.2), pushK(f, A[14], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_SHORT) - 14, cut: true, s: (f) => dolly(Be(0.32, 1.06, 0.42), up(BOLT, 0.05), pushK(f, F(T_SHORT) - 14, 0.003, 0.007, 25), { fov: 36, roll: -0.04 }) }],
  // 15 pipe + second nut (macro), then the foreman's grin
  16: [{ f: A[15], s: (f) => dolly(Be(0.02, 1.4, 0.32), up(BOLT, 0.07), pushK(f, A[15], 0.003), { fov: 38, roll: 0.03 }) },
       { f: F(T_TOP) - 6, cut: true, s: (f) => dolly(Be(0.9, 1.55, 1.4), eye(P.bFore, 1.45), pushK(f, F(T_TOP) - 6, 0.004), { fov: 40, roll: -0.03 }) }],
  // 16 the number, not the car (factory, over his shoulder); the nut, not the bolt (bench)
  17: [{ f: A[16], s: (f) => dolly(Fa(-2.6, 1.75, 2.9), up(PL12, 0.1), pushK(f, A[16], 0.0035), { fov: 40, roll: -0.03 }) },
       { f: F_NUT16, cut: true, s: (f) => dolly(Be(-0.35, 1.3, 1.05), Be(-0.6, 1.45, -1.25), pushK(f, F_NUT16, 0.003, 0.007, 25), { fov: 40, roll: 0.03 }) }],
  // 17 the teacher who only checks the name
  18: [{ f: A[17], s: (f) => dolly(Cl(0.25, 1.5, 3.6), Cl(0.05, 1.35, -0.6), pushK(f, A[17], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_NAME1) - 14, cut: true, s: (f) => dolly(Cl(0.25, 1.3, 0.55), up(SHEET, 0.12), pushK(f, F(T_NAME1) - 14, 0.003, 0.007, 22), { fov: 38, roll: -0.03 }) }],
  // 18 the trade magazine, May 1904
  19: [{ f: A[18], s: (f) => dolly(Be(3.6, 1.55, 2.4), Be(3.65, 1.45, -1.0), pushK(f, A[18], 0.003), { fov: 44, roll: -0.03 }) },
       { f: F(T_MAY) - 10, cut: true, s: (f) => dolly(Be(4.05, 1.5, 0.15), MAG, pushK(f, F(T_MAY) - 10, 0.003, 0.007, 25), { fov: 38, roll: 0.03 }) }],
  // 19 good as new? check the number: push from the line onto plate #12
  20: [{ f: A[19], s: (f) => dolly(Fa(1.2, 1.5, 5.4), Fa(-0.3, 1.3, 0.8), pushK(f, A[19], 0.003), { fov: 46, roll: 0.02 }) },
       { f: F(T_CHECK1) - 10, dur: 30, s: (f) => dolly(Fa(-0.55, 1.2, 1.9), up(PL12, 0.0), pushK(f, F(T_CHECK1) - 10, 0.004), { fov: 36, roll: -0.02 }) }],
};

// impact kicks: [time s, strength 0.5-0.8]
const KICKS: [number, number][] = [[T_BAD, 0.5], [T_PERSONALLY, 0.5], [T_TAPS, 0.7], [T_SQUINTS, 0.4], [T_BEST, 0.5], [T_REWIND, 0.8],
  [T_SWAPPED, 0.5], [T_SWITCH, 0.4], [T_SHORT, 0.5], [T_PIPE, 0.5], [T_SECOND, 0.6], [T_NAME1, 0.6], [T_MAY, 0.4]];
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
  { f: 0, cInf: 9, focus: () => PLB },                          // hook: painter + plate sharp
  { f: F(1.2), cInf: 12 }, { f: F(2.25), cInf: 10, focus: () => PLB },
  { f: A[1], cInf: 5 }, { f: F(T_ROLL) - 10, dur: 30, cInf: 6 },
  { f: A[2], cInf: 11 }, { f: F(T_INSPECTOR) - 12, cInf: 11, focus: () => eyesOf(P.fInspEnd) },
  { f: A[3], cInf: 8, focus: () => eyesOf(P.fInsp3) }, { f: F(T_BAD) - 6, cInf: 12 }, { f: F(T_REPLACED) - 14, cInf: 9, focus: () => eyesOf(P.fInsp3) },
  { f: A[4], cInf: 13 }, { f: F(T_PERSONALLY) - 8, cInf: 14 },
  { f: A[5], cInf: 8, focus: () => eyesOf(P.fFore5) }, { f: F(T_NOPART) - 8, dur: 30, cInf: 11 },
  { f: A[6], cInf: 12 }, { f: F(T_FIX1) - 8, cInf: 13 },
  { f: A[7], cInf: 8, focus: () => eyesOf(P.fInsp7) }, { f: F(T_NUMBER2) - 6, cInf: 9 },
  { f: A[8], cInf: 10, focus: () => eyesOf(P.fInsp7) }, { f: F(T_TAPS) - 4, cInf: 12 }, { f: F(T_SQUINTS) - 4, cInf: 14 },
  { f: A[9], cInf: 8, focus: () => eyesOf(P.fInsp7) }, { f: F(T_BEST) - 8, cInf: 13 },
  { f: A[10], cInf: 11 }, { f: F(T_REWIND) - 8, cInf: 8 },
  { f: A[11], cInf: 7, focus: () => PLB }, { f: F(T_GOOD) - 8, cInf: 12 },
  { f: A[12], cInf: 12 }, { f: F(T_SWITCH) - 10, cInf: 5 },
  { f: A[13], cInf: 10 }, { f: F(T_WITNESS) - 8, cInf: 12 },
  { f: A[14], cInf: 9 }, { f: F(T_SHORT) - 14, cInf: 13 },
  { f: A[15], cInf: 13 }, { f: F(T_TOP) - 6, cInf: 12 },
  { f: A[16], cInf: 10 }, { f: F_NUT16, cInf: 11 },
  { f: A[17], cInf: 9 }, { f: F(T_NAME1) - 14, cInf: 12 },
  { f: A[18], cInf: 9, focus: () => MAG }, { f: F(T_MAY) - 10, cInf: 11 },
  { f: A[19], cInf: 8, focus: () => PL12 }, { f: F(T_CHECK1) - 10, dur: 30, cInf: 12 },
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
  { a: 0, b: F(1.2), kind: "pots", pos: Pa(0.55, 0, 2.3), yaw: 0.4 },
  { a: A[1], b: A[2], kind: "tyres", pos: Fa(8.6, 0, 2.2), yaw: 0.3 },
  { a: A[5], b: F(T_NOPART) - 8, kind: "crate", pos: Fa(-2.35, 0, 2.6), yaw: 0.15 },
  { a: F(T_NOPART) - 8, b: A[6], kind: "crate", pos: Fa(-2.35, 0, 2.6), yaw: 0.15 },
  { a: A[11], b: F(T_GOOD) - 8, kind: "pots", pos: Pa(-3.3, 0, 3.4), yaw: -0.3 },
  { a: A[14], b: F(T_SHORT) - 14, kind: "toolbox", pos: Be(1.0, 0.92, 0.05), yaw: 0.3 },
  { a: A[17], b: F(T_NAME1) - 14, kind: "books", pos: Cl(-1.0, 0.0, 1.9), yaw: 0.4 },
  { a: A[19], b: F(T_CHECK1) - 10, kind: "tyres", pos: Fa(2.2, 0, 3.0), yaw: -0.3 },
];
