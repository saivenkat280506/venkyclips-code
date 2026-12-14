// Timeline of "He Hired Mice to Run His Factory": one shot per script line (voice/words.json via timing.ts), each cut 2 frames
// before its line's first word. Camera grammar (planes / pagoda): smootherstep glides 18-40 f, every hold creeps in
// (pushK 0.0025-0.0045 /f), punch pushes on key words, flip-sign kicks on impacts, 3-5 deg rolls, DOF per beat.
//   shop    - Hatton's workshop, the two mouse mills on the table (hook, lines 1, 3b, 4, 7-10)
//   street  - Dunfermline street with Hatton's shop window and the abbey tower (lines 2, 5, 6, 13a)
//   weaver  - a weaver's shop with an empty bobbin rack (line 3a)
//   church  - the huge empty church; the dream rows of mouse mills on line 11 (lines 10b-12)
//   cottage - Hatton's cottage at dusk, whale jawbones over the door (lines 13b-15)
// THE 1 s SUBSCRIBE HOLD: voice/voice.wav has 1.0 s of silence spliced in at HOLD_A (between line 9 "year." and line 10
// "So"); words.json / lines.json after it were shifted +1.0 s. The raw files are in voice/raw_before_hold/ and the splice
// script is voice/add_hold.py. Re-running tools/voice.py drops the hold: run add_hold.py again afterwards (or use
// --words-only on the spliced wav). HOLD_A / HOLD_B drive the board, the caption blank and the audio gate.
import { LINE_T, VOICE_S, wordT } from "./timing";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);

/** the silent subscribe hold (s): exactly 1.0 s, voice + SFX silent, music bed stays */
export const HOLD_A = 30.25, HOLD_B = 31.25;
export const TABLE_Y = 0.82;

// ---------------- sets (far apart in one world) ----------------
export type SetName = "shop" | "street" | "weaver" | "church" | "cottage";
export const SET_AT: Record<SetName, V3> = { shop: [0, 0, 0], street: [400, 0, 400], weaver: [-400, 0, 0], church: [400, 0, 0], cottage: [0, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- story state ----------------
export const T_MICE = wordT("mice"), T_MOUSE1 = wordT("mouse"), T_NO0 = wordT("no"), T_TWO = wordT("two"), T_DUNF = wordT("dunfermline");
export const T_WEAVERS = wordT("weavers"), T_MILL = wordT("mill"), T_TREAD = wordT("treadmill"), T_RUNS = wordT("runs", 1), T_WHEEL = wordT("wheel");
export const T_THREAD2 = wordT("thread", 1), T_WINDS = wordT("winds"), T_LETTER = wordT("letter"), T_HUNDRED2 = wordT("hundred", 1), T_DAY = wordT("day");
export const T_SUNDAYS = wordT("sundays"), T_SCOT2 = wordT("scotland", 1), T_SCAND = wordT("scandalous"), T_TEN = wordT("ten"), T_MILES = wordT("miles");
export const T_TIRED = wordT("tired"), T_FRIDGE = wordT("fridge"), T_PAY = wordT("pay"), T_HALFP = wordT("halfpenny"), T_OATMEAL = wordT("oatmeal");
export const T_FIVE = wordT("five"), T_SUMS = wordT("sums"), T_SIX = wordT("six"), T_SHILL = wordT("shillings"), T_BIGGER = wordT("bigger");
export const T_HUGE = wordT("huge"), T_CHURCH = wordT("church"), T_SPECT = wordT("spectators"), T_TEN2 = wordT("ten", 1), T_RICHEST = wordT("richest");
export const T_OKAY = wordT("okay"), T_NO1 = wordT("no", 1), T_MADE = wordT("made"), T_NEVER = wordT("never"), T_STIR = wordT("stir");
export const T_ODD = wordT("odd"), T_WHALE = wordT("whale"), T_DOOR = wordT("door"), T_WOULD = wordT("would"), T_FOLLOW = wordT("follow");

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** mid-shot place switches: line 3 weaver -> the mill being built; line 10 board swat -> church; line 13 street -> cottage */
export const F_MILL3 = F(T_MILL) - 6, F_CHURCH10 = F(T_HUGE) - 8, F_WHALE13 = F(T_WHALE) - 8;
/** the board: rises at F_BOARD (cut to it), swatted away from SWAT0 over 16 f */
export const F_BOARD = F(HOLD_A) - 6, F_SWAT = A[10] + 3;
const SETS: SetName[] = ["shop", "shop", "street", "weaver", "shop", "street", "street", "shop", "shop", "shop", "shop", "church", "church", "street", "cottage", "cottage"];
const GOLDEN = new Set([14, 15, 16]);
const SPLIT: Record<number, (f: number) => SetName> = {
  4: (f) => (f < F_MILL3 ? "weaver" : "shop"), 11: (f) => (f < F_CHURCH10 ? "shop" : "church"), 14: (f) => (f < F_WHALE13 ? "street" : "cottage"),
};
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: SPLIT[i + 1] ?? (() => s), tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 6: 8, 8: 8 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the mills' state ----------------
/** wheel angle: the mouse runs from frame 0 (faster on line 7, the "ten and a half miles" line) */
export const wheelAngle = (id: number, t: number) => -(id === 8 ? 4.2 : 2.6) * t;
/** thread on the spool 0..1 */
export const spoolFill = (id: number, t: number) => (id === 5 ? 0.15 + 0.75 * smooth((t - T_THREAD2 + 0.3) / 1.6) : 0.25 + 0.03 * t / 10);
/** the second mouse appears on "two" */
export const twoMice = (id: number, t: number) => id > 2 || (id === 2 && t >= T_TWO - 0.07);
/** the church fills with mills on line 11 only ("Ten thousand"), empties on "no" */
export const dreamOn = (id: number, t: number) => id === 12 || (id === 13 && t < T_NO1 - 0.07);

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
const W = (x: number, y: number, z: number) => at("shop", x, y, z), S = (x: number, y: number, z: number) => at("street", x, y, z);
const V_ = (x: number, y: number, z: number) => at("weaver", x, y, z), C = (x: number, y: number, z: number) => at("church", x, y, z);
const H = (x: number, y: number, z: number) => at("cottage", x, y, z);
export const MILL_A = W(0, TABLE_Y, 0.15), MILL_B = W(0.55, TABLE_Y, -0.1);
/** wheel centre of mill A (mill.ts WHEEL_Y = 0.19) */
export const WHEEL_A: V3 = [MILL_A[0], MILL_A[1] + 0.19, MILL_A[2]];
export const BOARD_AT = W(0.3, TABLE_Y, 0.24);
export const COIN_AT = W(-0.38, TABLE_Y + 0.002, 0.3);
export const P = {
  // shop
  wHat: W(-0.38, 0, -0.85), wCust: W(0.65, 0, -1.65), wHat2: W(-0.55, 0, -0.75), wHatR: W(0.25, 0, -0.75),
  // street
  sHat: S(-3.6, 0, 1.6), sCust: S(-2.2, 0, 2.4), sMin: S(1.4, 0, -1.5), sT0: S(2.6, 0, -4.5), sT1: S(-0.8, 0, -7), sT2: S(3.6, 0, -9), sT3: S(-2.6, 0, -3.2),
  // weaver
  vWeaver: V_(0, 0, 0.55), vHat: V_(2.2, 0, -1.6),
  // church
  cHat: C(0, 0, 3.4), cSp: [C(-6.6, 0, 3.3), C(-7.6, 0, 3.1), C(7.0, 0, 3.3), C(6.2, 0, -5.8), C(-6.8, 0, -5.6), C(7.8, 0, -6), C(-7.2, 0, -14.6), C(6.8, 0, -14.6)] as V3[],
  // cottage
  hHat: H(0.15, 0, -0.9), hCust: H(-2.4, 0, 0.6), hT0: H(2.6, 0, 0.9), hT1: H(-3.5, 0, 1.0),
};
const eye = (p: V3, h = 1.55): V3 => [p[0], p[1] + h, p[2]];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const WA = WHEEL_A;

const CAMS: Record<number, Key[]> = {
  // 0 hook: table height, the mouse wheel huge in front, Hatton leaning in with the spoon, the shocked customer behind;
  //   creeping in, hard cut to the wheel close-up at 1.15 s
  1: [{ f: 0, s: (f) => dolly(W(0.05, 0.9, 0.9), W(0.12, 1.25, -0.7), pushK(f, 0, 0.004), { fov: 50, roll: 0.035 }) },
      { f: F(1.15), cut: true, s: (f) => dolly(W(0.07, 0.98, 0.52), [WA[0], WA[1] - 0.07, WA[2]], pushK(f, F(1.15), 0.004, 0.008, 20), { fov: 40, roll: -0.04 }) }],
  // 1 "You've hired a mouse?" customer CU over the mill; "No." Hatton CU; "two" -> both mills, second mouse pops in
  2: [{ f: A[1], s: (f) => dolly(W(0.45, 1.5, 0.9), eye(P.wCust, 1.5), pushK(f, A[1], 0.004, 0.008, 25), { fov: 36, roll: 0.03 }) },
      { f: F(T_NO0) - 6, cut: true, s: (f) => dolly(W(-0.1, 1.42, 0.85), eye(P.wHat, 1.45), pushK(f, F(T_NO0) - 6, 0.004), { fov: 38, roll: -0.03 }) },
      { f: F(T_TWO) - 8, cut: true, s: (f) => dolly(W(0.28, 1.25, 1.9), W(0.28, 1.0, -0.05), pushK(f, F(T_TWO) - 8, 0.004, 0.008, 22), { fov: 40, roll: 0.04 }) }],
  // 2 Dunfermline: low wide of the street, the abbey tower at the end, glide toward Hatton at his shop window
  3: [{ f: A[2], s: (f) => dolly(S(1.6, 0.9, 9.5), S(-0.6, 3.6, -20), pushK(f, A[2], 0.0025), { fov: 52, roll: -0.03 }) },
      { f: F(T_DUNF) + 20, dur: 40, s: (f) => dolly(S(-1.2, 1.5, 6.2), eye(P.sHat, 1.3), pushK(f, F(T_DUNF) + 20, 0.003), { fov: 44, roll: 0.03 }) }],
  // 3 weaver at the loom, empty bobbin rack; on "mill": Hatton's new mill on the bench (low macro)
  4: [{ f: A[3], s: (f) => dolly(V_(1.2, 1.4, 3.2), V_(0, 1.3, -0.4), pushK(f, A[3], 0.003), { fov: 46, roll: 0.03 }) },
      { f: F_MILL3, cut: true, s: (f) => dolly(W(-0.35, 0.95, 0.75), [WA[0], WA[1] + 0.02, WA[2]], pushK(f, F_MILL3, 0.0035, 0.007, 25), { fov: 44, roll: -0.04 }) }],
  // 4 the mouse runs (side macro), the wheel turns (front), the thread winds itself up (spool macro)
  5: [{ f: A[4], s: (f) => dolly(W(0.02, 0.97, 0.42), [WA[0] + 0.01, WA[1] - 0.06, WA[2]], pushK(f, A[4], 0.004), { fov: 38, roll: 0.03 }) },
      { f: F(T_WHEEL) - 6, cut: true, s: (f) => dolly(W(0.32, 1.05, 0.6), [WA[0], WA[1], WA[2]], pushK(f, F(T_WHEEL) - 6, 0.004, 0.007, 20), { fov: 44, roll: -0.04 }) },
      { f: F(T_THREAD2) - 6, cut: true, s: (f) => dolly(W(-0.12, 1.02, 0.42), [WA[0], WA[1], WA[2] + 0.1], pushK(f, F(T_THREAD2) - 6, 0.004, 0.008, 25), { fov: 36, roll: 0.03 }) }],
  // 5 a letter in the newspapers: the customer reads it in the street; "hundred" -> the THREADS 100+ board by Hatton's window
  6: [{ f: A[5], s: (f) => dolly(S(-0.4, 1.55, 4.8), eye(P.sCust, 1.35), pushK(f, A[5], 0.0035), { fov: 40, roll: 0.03 }) },
      { f: F(T_HUNDRED2) - 8, cut: true, s: (f) => dolly(S(-2.2, 1.8, 0.2), S(-4.95, 2.25, -1.2), pushK(f, F(T_HUNDRED2) - 8, 0.003, 0.007, 25), { fov: 44, roll: -0.04 }) }],
  // 6 Sundays included: the minister outside, abbey behind; punch on "Scandalous"
  7: [{ f: A[6], s: (f) => dolly(S(2.8, 1.0, 4.0), S(0.6, 2.6, -16), pushK(f, A[6], 0.003), { fov: 48, roll: -0.03 }) },
      { f: F(T_SCAND) - 8, cut: true, s: (f) => dolly(S(2.2, 1.6, 1.2), eye(P.sMin, 1.45), pushK(f, F(T_SCAND) - 8, 0.004, 0.009, 28), { fov: 36, roll: 0.04 }) }],
  // 7 ten and a half miles: the miles board over the racing wheel (high), then the tired mouse macro on "tired"
  8: [{ f: A[7], s: (f) => dolly(W(-0.5, 1.6, 1.6), W(0.05, 1.45, -1.4), pushK(f, A[7], 0.003), { fov: 48, roll: 0.03 }) },
      { f: F(T_TIRED) - 8, cut: true, s: (f) => dolly(W(-0.05, 0.97, 0.52), [WA[0] + 0.01, WA[1] - 0.06, WA[2]], pushK(f, F(T_TIRED) - 8, 0.004, 0.008, 25), { fov: 36, roll: -0.04 }) }],
  // 8 Pay? a halfpenny on the table (macro), then Hatton with the oatmeal spoon (low, looking up)
  9: [{ f: A[8], s: (f) => dolly(W(-0.3, 0.9, 0.62), COIN_AT, pushK(f, A[8], 0.004, 0.008, 22), { fov: 38, roll: 0.03 }) },
      { f: F(T_OATMEAL) - 8, cut: true, s: (f) => dolly(W(-0.85, 1.05, 1.0), add3(eye(P.wHat2, 1.4), [0.2, 0, 0]), pushK(f, F(T_OATMEAL) - 8, 0.0035), { fov: 52, roll: -0.03 }) }],
  // 9 the letter's sums: the slate "6 shillings a year" + Hatton; then the board rises in front of the mill (the hold)
  10: [{ f: A[9], s: (f) => dolly(W(-0.2, 1.55, 1.3), W(-1.0, 1.75, -2.2), pushK(f, A[9], 0.003, 0.007, 30), { fov: 46, roll: 0.03 }) },
       { f: F_BOARD, cut: true, s: (f) => dolly(W(0.29, 1.02, 0.9), [BOARD_AT[0] + 0.01, BOARD_AT[1] + 0.17, BOARD_AT[2]], pushK(f, F_BOARD, 0.0015), { fov: 44, roll: 0 }) }],
  // 10 swat! the board flies off (same frame), then the huge empty church on "huge"
  11: [{ f: A[10], s: (f) => dolly(W(0.29, 1.02, 0.9), [BOARD_AT[0] + 0.01, BOARD_AT[1] + 0.17, BOARD_AT[2]], pushK(f, F_BOARD, 0.0015), { fov: 44, roll: 0 }) },
       { f: F(T_BIGGER) - 14, dur: 26, s: (f) => dolly(W(0.5, 1.5, 1.5), eye(P.wHatR, 1.45), pushK(f, F(T_BIGGER) - 14, 0.004), { fov: 44, roll: -0.03 }) },
       { f: F_CHURCH10, cut: true, s: (f) => dolly(C(0.8, 1.1, 9.5), C(0, 6, -30), pushK(f, F_CHURCH10, 0.003), { fov: 54, roll: 0.03 }) }],
  // 11 ten thousand mouse mills: high wide over the rows, then Hatton CU on "richest"
  12: [{ f: A[11], s: (f) => dolly(C(-2.5, 5.0, 8.0), C(0.5, 0.6, -14), pushK(f, A[11], 0.003), { fov: 54, roll: -0.04 }) },
       { f: F(T_RICHEST) - 8, cut: true, s: (f) => dolly(C(0.6, 1.5, 6.0), eye(P.cHat, 1.5), pushK(f, F(T_RICHEST) - 8, 0.004, 0.008, 25), { fov: 38, roll: 0.04 }) }],
  // 12 "Okay, no." the dream drops: same wide, the church empty, Hatton alone; push on "never"
  13: [{ f: A[12], s: (f) => dolly(C(-2.5, 5.0, 8.0), C(0.5, 0.6, -14), pushK(f, A[12], 0.002), { fov: 54, roll: 0.03 }) },
       { f: F(T_NEVER) - 10, cut: true, s: (f) => dolly(C(1.0, 1.4, 7.4), eye(P.cHat, 1.4), pushK(f, F(T_NEVER) - 10, 0.0035), { fov: 40, roll: -0.03 }) }],
  // 13 the mills caused a stir (crowd at the window, golden), then the cottage: whale jawbones over his door
  14: [{ f: A[13], s: (f) => dolly(S(0.8, 1.5, 5.6), S(-3.4, 1.6, 0.2), pushK(f, A[13], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F_WHALE13, cut: true, s: (f) => dolly(H(0.6, 0.7, 7.5), H(0, 2.6, -1.4), pushK(f, F_WHALE13, 0.003, 0.007, 30), { fov: 50, roll: -0.03 }) }],
  // 14 Would you hire a mouse? Hatton under the bones, a mouse on his hat brim
  15: [{ f: A[14], s: (f) => dolly(H(0.5, 1.6, 3.4), eye(P.hHat, 1.45), pushK(f, A[14], 0.0035), { fov: 40, roll: 0.03 }) }],
  // 15 follow: slow crane back and up, the whole arch
  16: [{ f: A[15], s: (f) => { const u = glide((f - A[15]) / 80); return dolly(lerp3(H(0.4, 1.4, 4.4), H(0.6, 2.0, 8.2), u), H(0, 2.4, -1.4), 1, { fov: 48, roll: -0.02 }); } }],
};

// impact kicks: [time s, strength 0.5-0.8]
const KICKS: [number, number][] = [[T_TWO, 0.6], [T_SCAND, 0.6], [F_SWAT / FPS + 0.05, 0.7], [T_TEN2, 0.6], [T_NO1, 0.7], [T_WHALE, 0.5]];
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
  { f: 0, cInf: 7, focus: () => WA },                              // hook: the wheel sharp, Hatton + customer soft but readable
  { f: F(1.15), cInf: 10 },                                         // wheel macro
  { f: A[1], cInf: 12 }, { f: F(T_NO0) - 6, cInf: 12 }, { f: F(T_TWO) - 8, cInf: 8, focus: () => W(0.28, 1.0, -0.05) },
  { f: A[2], cInf: 5 }, { f: F(T_DUNF) + 20, dur: 30, cInf: 10 },
  { f: A[3], cInf: 9, focus: () => eyesOf(P.vWeaver, 1.4) }, { f: F_MILL3, cInf: 10 },
  { f: A[4], cInf: 10 }, { f: F(T_WHEEL) - 6, cInf: 9 }, { f: F(T_THREAD2) - 6, cInf: 11 },
  { f: A[5], cInf: 12 }, { f: F(T_HUNDRED2) - 8, cInf: 7 },
  { f: A[6], cInf: 5 }, { f: F(T_SCAND) - 8, cInf: 13 },
  { f: A[7], cInf: 7 }, { f: F(T_TIRED) - 8, cInf: 11 },
  { f: A[8], cInf: 12 }, { f: F(T_OATMEAL) - 8, cInf: 11 },
  { f: A[9], cInf: 8 }, { f: F_BOARD, cInf: 9 },
  { f: A[10], cInf: 9 }, { f: F(T_BIGGER) - 14, dur: 26, cInf: 12 }, { f: F_CHURCH10, cInf: 5 },
  { f: A[11], cInf: 5 }, { f: F(T_RICHEST) - 8, cInf: 13 },
  { f: A[12], cInf: 5 }, { f: F(T_NEVER) - 10, cInf: 12 },
  { f: A[13], cInf: 10, focus: () => eyesOf(P.sHat, 1.4) }, { f: F_WHALE13, cInf: 6 },
  { f: A[14], cInf: 12 },
  { f: A[15], cInf: 7 },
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
  { a: 0, b: F(1.15), kind: "bobbin", pos: W(0.36, TABLE_Y + 0.065, 0.55), yaw: 0.4 },
  { a: A[2], b: F(T_DUNF) + 20, kind: "barrel", pos: S(3.2, 0, 6.0) },
  { a: A[7], b: F(T_TIRED) - 8, kind: "bobbin", pos: W(-0.25, TABLE_Y + 0.065, 0.75), yaw: -0.3, s: 1.4 },
  { a: A[13], b: F_WHALE13, kind: "barrel", pos: S(-0.6, 0, 3.6), s: 0.9 },
];
void T_MICE; void T_MOUSE1; void T_WEAVERS; void T_TREAD; void T_RUNS; void T_WINDS; void T_LETTER; void T_DAY; void T_SUNDAYS; void T_SCOT2;
void T_TEN; void T_MILES; void T_FRIDGE; void T_PAY; void T_HALFP; void T_FIVE; void T_SUMS; void T_SIX; void T_SHILL; void T_CHURCH; void T_SPECT;
void T_OKAY; void T_MADE; void T_STIR; void T_ODD; void T_DOOR; void T_WOULD; void T_FOLLOW; void P;
