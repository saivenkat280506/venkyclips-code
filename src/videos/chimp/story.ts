// Timeline of "He Raised a Chimp Next to His Own Baby" (Wikipedia, "Gua (chimpanzee)"): psychologist Winthrop Kellogg and his wife
// Luella, Orange Park, Florida, 1931; Gua (7.5 months) raised beside their son Donald (10 months) as brother and sister for nine
// months; Gua at first tested ahead in following simple commands and using a cup and spoon; Donald could form words, Gua could not;
// Donald reportedly began copying Gua's sounds; the experiment ended in March 1932. Jokes (the bitten mailman) are invented.
//   nursery  - two high chairs side by side, the feeding table, a crib, a rocking chair, nursery wallpaper
//   study    - the scientist's desk: notebook, stopwatch, the DAY 1..270 chart, a chalkboard, the calendar
//   porch    - the Florida house: white clapboard, a screened porch, palm trees, the lawn, the mailbox, a playpen
//   playroom - the test room: a low test table, the cup + spoon tray, alphabet blocks, flash cards
import { LINE_T, VOICE_S, WORDS } from "./timing";
import type { LightName } from "./lights";

export const FPS = 30;
// voice (with the 1 s hold) + 0.5 s tail
export const TOTAL = Math.ceil((VOICE_S + 0.5) * FPS);
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);
export const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));

// ---------------- sets ----------------
export type SetName = "nursery" | "study" | "porch" | "playroom";
export const SET_AT: Record<SetName, V3> = { nursery: [0, 0, 0], study: [400, 0, 0], porch: [0, 0, 400], playroom: [400, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_CHIMP0 = wl(0, "chimp"), T_SON0 = wl(0, "son.");
export const T_FLORIDA = wl(1, "florida,"), T_PSYCH = wl(1, "psychologist"), T_QUESTION = wl(1, "question.");
export const T_HUMAN2 = wl(2, "human,"), T_ONE2 = wl(2, "one?");
export const T_MOVES = wl(3, "moves"), T_DONALD3 = wl(3, "donald.");
export const T_CLOTHES = wl(4, "clothes."), T_SAME2 = wl(4, "same", 1), T_FOOD = wl(4, "food."), T_SISTER = wl(4, "sister.");
export const T_HONEY = wl(5, "honey,"), T_BIT = wl(5, "bit"), T_MAILMAN = wl(5, "mailman?");
export const T_WINNING = wl(6, "winning."), T_FOLLOWS = wl(6, "follows"), T_FASTER = wl(6, "faster,"), T_USES = wl(6, "uses"), T_CUP = wl(6, "cup"), T_SPOON = wl(6, "spoon"), T_FIRST = wl(6, "first.", 1);
export const T_TEST = wl(7, "test:"), T_WORDS = wl(7, "words."), T_DONALD7 = wl(7, "donald"), T_TALK = wl(7, "talk."), T_GUA7 = wl(7, "gua"), T_CANT = wl(7, "can't.");
export const T_HAPPENS = wl(8, "happens."), T_DONALD8 = wl(8, "donald"), T_COPYING = wl(8, "copying"), T_NOISES = wl(8, "noises.");
export const T_MONTHS = wl(9, "months,"), T_STOP = wl(9, "stop"), T_EXP = wl(9, "experiment.");
export const T_WON = wl(10, "won?"), T_BABY10 = wl(10, "baby?"), T_FOLLOW = wl(10, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (add_hold.py HOLD_AFTER = 6: spliced between lines 6 and 7, cut = 23.592 s) */
export const T_HOLD0 = 23.592, T_HOLD1 = 24.592;
/** the alphabet-block tower spelling PLEASE SUBSCRIBE: Gua swipes it as line 7 starts; 0 standing .. 1 knocked down (per block delay) */
export const T_KNOCK = T_HOLD1 + 0.02;
/** the food splat in the hook: Gua flicks her spoon at Kellogg's glasses */
export const T_FLICK = 3.05, T_SPLAT = 3.3;

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
const CUTS: [number, SetName, Light][] = [
  [0, "nursery", "day"],                       // 1  hook: Kellogg spoon-feeds two babies in matching high chairs, one is a chimp; Luella aghast
  [F(1.2), "nursery", "day"],                  // 2  close: Gua in her bonnet takes the spoon, mush flying
  [F(2.75), "nursery", "day"],                 // 3  second beat: Gua flicks mush onto Kellogg's huge glasses; Donald giggles
  [A[1], "porch", "day"],                      // 4  Florida, 1931: the clapboard house, palms, the KELLOGG mailbox
  [F(T_PSYCH) - 4, "study", "lamp"],           // 5  the study: Kellogg at his desk, notebook + stopwatch, the "?" pops on "question"
  [A[2], "study", "lamp"],                     // 6  the chalkboard: CHIMP + HOUSE = HUMAN?
  [A[3], "porch", "day"],                      // 7  Gua arrives with a tiny suitcase; Luella waves her in
  [F(T_DONALD3) - 10, "porch", "day"],         // 8  close: Gua meets Donald on the porch boards
  [A[4], "nursery", "day"],                    // 9  same clothes: both in white rompers + bonnets on the rug, Luella proud
  [F(T_SAME2) - 2, "nursery", "day"],          // 10 same food: the high chairs, identical bowls; push on "sister"
  [A[5], "porch", "day"],                      // 11 "Honey, which one of them bit the mailman?" bitten cap, bandaged hand, babies giggling
  [A[6], "porch", "day"],                      // 12 the lawn test: Kellogg's stopwatch, Gua toddles to him first
  [F(T_USES) - 3, "playroom", "day"],          // 13 the cup + spoon test: Gua drinks neatly, Donald wears his mush
  [F(T_FIRST) + 4, "playroom", "day"],         // 14 the block tower PLEASE SUBSCRIBE (hold), Gua swipes it down as line 7 starts
  [F(T_WORDS) - 2, "playroom", "day"],         // 15 the word test: Kellogg holds up CUP, Donald: "cup!"
  [F(T_GUA7) - 3, "playroom", "day"],          // 16 Gua with BALL: puzzled, scratching her bonnet
  [A[8], "study", "lamp"],                     // 17 something else: Luella bursts in, Kellogg drops his pen
  [F(T_DONALD8) - 2, "nursery", "day"],        // 18 Donald hoots with a chimp face, Gua looks puzzled
  [A[9], "study", "lamp"],                     // 19 nine months: the DAY chart reaches 270, Kellogg closes the notebook
  [A[10], "nursery", "day"],                   // 20 the question: both kids side by side in the high chairs (loops to frame 1)
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 19: 8 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- set geometry (set-local metres) ----------------
/** nursery: x -3..3, z -3..3; two high chairs side by side against the back wall (Gua left, Donald right) */
export const NUR = { x0: -3, x1: 3, z0: -3, z1: 3, h: 2.9 }, HC: V3[] = [[-0.42, 0, -1.0], [0.42, 0, -1.0]], SEAT = 0.6, TRAY = 0.78;
/** study: the desk, the chalkboard (back wall left), the DAY chart (back wall right) */
export const STU = { x0: -3, x1: 3, z0: -3, z1: 3, h: 2.9 }, DESK: V3 = [0.5, 0, -1.6], DESK_H = 0.78, BOARD: V3 = [-1.35, 1.55, -3], CHART: V3 = [1.75, 1.75, -3];
/** porch: the house front at z -2.6, the porch deck (y DECK) to z -0.7, steps at x 0, lawn beyond */
export const POR = { z0: -2.6, z1: -0.7, x0: -3.6, x1: 3.6 }, DECK = 0.42;
/** playroom: x -3..3, z -3..3; the low test table */
export const PLY = { x0: -3, x1: 3, z0: -3, z1: 3, h: 2.9 }, TABLE: V3 = [0, 0, -0.9], TABLE_H = 0.42;
/** the alphabet blocks: two rows on the table's front edge, block size BLK */
export const BLK = 0.15, ROW1 = "PLEASE", ROW2 = "SUBSCRIBE";
/** baby card scale (Role.scale) */
export const BABY = 0.48;

// ---------------- story state: pure functions of time ----------------
/** day counter on the study chart: 1 .. 270 over line 9 */
export const dayAt = (t: number) => (t < LINE_T[9] ? 214 : Math.round(214 + (270 - 214) * smooth(prog(t, LINE_T[9] + 0.1, T_STOP))));
/** block i (0..14, row 1 then row 2) knocked: 0 standing .. 1 landed */
export const knockK = (t: number, i: number) => clamp01((t - T_KNOCK - (i < 6 ? 0.06 + (5 - i) * 0.02 : (8 - (i - 6)) * 0.025)) / 0.5);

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

// ---------------- people + places (set-local -> world, feet on the floor) ----------------
export const Nu = (x: number, y: number, z: number) => at("nursery", x, y, z);
export const St = (x: number, y: number, z: number) => at("study", x, y, z);
export const Po = (x: number, y: number, z: number) => at("porch", x, y, z);
export const Pl = (x: number, y: number, z: number) => at("playroom", x, y, z);
export const P = {
  // nursery hook: Kellogg (left, feeding Gua), the high chairs, Luella (right)
  kelN: Nu(0.02, 0, -1.7), luN: Nu(0.85, 0, -1.8), guaHC: Nu(HC[0][0], 0, HC[0][2]), donHC: Nu(HC[1][0], 0, HC[1][2]),
  // study
  kelDesk: St(DESK[0] + 0.1, 0, DESK[2] - 0.65), kelBoard: St(BOARD[0] + 1.05, 0, -2.3),
  // porch
  luP: Po(-0.9, DECK, -1.4), kelP: Po(0.9, DECK, -1.6), mail: Po(1.0, 0, 0.6), pen: Po(-1.4, DECK, -1.3),
  // playroom
  kelT: Pl(1.0, 0, -1.7), guaT: Pl(-0.35, 0, -1.5), donT: Pl(0.35, 0, -1.5), guaBlk: Pl(-0.78, 0, -0.05),
};
const T = (f: number) => f / FPS;

const S = SHOTS.map((s) => s.a);
const CAMS: Record<number, Key[]> = {
  // 1 hook: front, a little high, sliding right and pushing in on the two high chairs
  1: [{ f: 0, s: (f) => dolly(Nu(-0.25 + 0.006 * f, 1.2, 2.6), Nu(0.0, 1.06, -1.0), pushK(f, 0, 0.0045), { fov: 50, roll: 0.025 }) }],
  // 2 close: Gua in her bonnet with the spoon at her mouth (by 1.5 s)
  2: [{ f: S[1], s: (f) => dolly(Nu(-0.05, 1.0, 0.55), Nu(-0.42, 0.92, -1.0), pushK(f, S[1], 0.004, 0.008, 25), { fov: 42, roll: -0.04 }) }],
  // 3 low from the right: Gua flicks the mush, it hits Kellogg's glasses; Donald giggles
  3: [{ f: S[2], s: (f) => dolly(Nu(-1.2 + 0.004 * (f - S[2]), 1.2, 1.3), Nu(-0.2, 1.1, -1.2), pushK(f, S[2], 0.003, 0.007, 25), { fov: 48, roll: 0.035 }) }],
  // 4 Florida 1931: low across the lawn to the house, rising
  4: [{ f: S[3], s: (f) => dolly(Po(-0.8 + 0.006 * (f - S[3]), 1.2, 3.4), Po(0.0, 1.3, -1.6), pushK(f, S[3], 0.0025), { fov: 52, roll: -0.02 }) }],
  // 5 the desk: over the stopwatch to Kellogg writing; push on "question"
  5: [{ f: S[4], s: (f) => dolly(St(DESK[0] - 0.6 + 0.004 * (f - S[4]), 1.45, DESK[2] + 2.6), St(DESK[0] + 0.1, 1.35, DESK[2] - 0.6), pushK(f, S[4], 0.003, 0.007, 30), { fov: 46, roll: 0.03 }) }],
  // 6 the chalkboard, Kellogg chalking the sum (camera slides left)
  6: [{ f: S[5], s: (f) => dolly(St(0.3 - 0.005 * (f - S[5]), 1.5, 1.2), St(-0.6, 1.4, -2.5), pushK(f, S[5], 0.003), { fov: 50, roll: -0.03 }) }],
  // 7 the porch steps: Gua arrives with her suitcase (camera on the lawn, low, pushing)
  7: [{ f: S[6], s: (f) => dolly(Po(1.0 - 0.006 * (f - S[6]), 0.95, 3.6), Po(0.0, 0.85, -0.6), pushK(f, S[6], 0.003), { fov: 48, roll: 0.03 }) }],
  // 8 close two-shot on the porch boards: Gua meets Donald
  8: [{ f: S[7], s: (f) => dolly(Po(0.2, 0.85, 0.7), Po(0.0, 0.72, -1.0), pushK(f, S[7], 0.004, 0.007, 25), { fov: 44, roll: -0.03 }) }],
  // 9 the rug: two identical babies, Luella holding up two identical bonnets... (front, sliding left)
  9: [{ f: S[8], s: (f) => dolly(Nu(1.2 - 0.006 * (f - S[8]), 0.95, 1.9), Nu(0.6, 0.78, -0.2), pushK(f, S[8], 0.003), { fov: 50, roll: 0.03 }) }],
  // 10 same food: low over the trays, identical bowls; push on "sister"
  10: [{ f: S[9], s: (f) => dolly(Nu(0.0, 0.95, 2.1), Nu(0.0, 0.8, -1.0), pushK(f, S[9], 0.003) * pushK(f, F(T_SISTER) - 4, 0, 0.006, 20), { fov: 50, roll: -0.025 }) }],
  // 11 the mailman at the steps: Luella asks, Kellogg sweats, the babies giggle in the playpen
  11: [{ f: S[10], s: (f) => dolly(Po(2.4 - 0.008 * (f - S[10]), 1.4, 2.6), Po(-0.1, 1.05, -0.9), pushK(f, S[10], 0.003), { fov: 52, roll: -0.03 }) }],
  // 12 the lawn race: low behind the babies toward Kellogg's stopwatch
  12: [{ f: S[11], s: (f) => dolly(Po(-1.0 + 0.008 * (f - S[11]), 0.9, 5.2), Po(-0.35, 0.75, 1.8), pushK(f, S[11], 0.003), { fov: 60, roll: 0.03 }) }],
  // 13 the cup + spoon test: over the table at the babies
  13: [{ f: S[12], s: (f) => dolly(Pl(0.4 - 0.005 * (f - S[12]), 0.95, 1.9), Pl(-0.05, 0.6, -1.0), pushK(f, S[12], 0.003, 0.006, 25), { fov: 46, roll: -0.03 }) }],
  // 14 the block tower PLEASE SUBSCRIBE: settles before the hold, nearly still through it, then the swipe (kick)
  14: [{ f: S[13], s: (f) => dolly(Pl(-0.12, 0.75, 2.6), Pl(-0.12, 0.45, -0.6), pushK(f, S[13], 0.0012), { fov: 64, roll: 0.0 }) }],
  // 15 the word test: Kellogg's CUP card + Donald
  15: [{ f: S[14], s: (f) => dolly(Pl(-0.9 + 0.006 * (f - S[14]), 1.15, 1.5), Pl(0.45, 1.0, -1.0), pushK(f, S[14], 0.003, 0.006, 25), { fov: 48, roll: 0.03 }) }],
  // 16 Gua puzzled at BALL: close, low
  16: [{ f: S[15], s: (f) => dolly(Pl(-0.75, 0.85, -0.2), Pl(-0.3, 0.72, -1.5), pushK(f, S[15], 0.004, 0.007, 20), { fov: 44, roll: -0.04 }) }],
  // 17 the study door: Luella rushes in, Kellogg turns
  17: [{ f: S[16], s: (f) => dolly(St(1.0 - 0.005 * (f - S[16]), 1.5, 2.6), St(0.15, 1.3, -1.4), pushK(f, S[16], 0.003), { fov: 54, roll: 0.03 }) }],
  // 18 Donald hoots: close on the high chairs from the right, "ooh ooh" waves
  18: [{ f: S[17], s: (f) => dolly(Nu(0.45, 0.95, 3.0), Nu(0.2, 0.78, -1.0), pushK(f, S[17], 0.004, 0.007, 25), { fov: 46, roll: 0.035 }) }],
  // 19 nine months: the chart, sliding to Kellogg closing the notebook
  19: [{ f: S[18], s: (f) => dolly(St(0.9 - 0.004 * (f - S[18]), 1.5, 1.6), St(0.9, 1.5, -2.4), pushK(f, S[18], 0.003), { fov: 54, roll: -0.03 }) }],
  // 20 the question: back at the high chairs (loops to frame 1), slow push
  20: [{ f: S[19], s: (f) => dolly(Nu(0.4 - 0.003 * (f - S[19]), 1.55, 2.9), Nu(0.15, 1.3, -1.0), pushK(f, S[19], 0.0015), { fov: 50, roll: -0.02 }) }],
};

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.5], [T_CHIMP0, 0.3], [T_SPLAT, 0.45], [T_QUESTION, 0.3], [T_BIT, 0.35], [T_KNOCK + 0.1, 0.6], [T_CANT, 0.3], [T_COPYING, 0.35], [T_STOP, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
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
export const DOF: Dof[] = [
  { f: 0, cInf: 6, focus: () => Nu(-0.2, 1.0, -1.0) },
  { f: S[1], cInf: 11, focus: () => Nu(-0.42, 1.0, -1.0) },
  { f: S[2], cInf: 8, focus: () => Nu(-0.5, 1.1, -0.9) },
  { f: S[3], cInf: 4 },
  { f: S[4], cInf: 8, focus: () => St(DESK[0] + 0.1, 1.3, DESK[2] - 0.6) },
  { f: S[5], cInf: 6, focus: () => St(-0.9, 1.4, -2.5) },
  { f: S[6], cInf: 6, focus: () => Po(-0.3, 0.8, -0.8) },
  { f: S[7], cInf: 10, focus: () => Po(0.0, 0.75, -1.0) },
  { f: S[8], cInf: 7, focus: () => Nu(0.6, 1.0, -0.3) },
  { f: S[9], cInf: 9, focus: () => Nu(0.0, 0.95, -1.0) },
  { f: S[10], cInf: 6, focus: () => Po(0.2, 1.2, -0.8) },
  { f: S[11], cInf: 6, focus: () => Po(0.3, 0.7, 1.4) },
  { f: S[12], cInf: 8, focus: () => Pl(0.0, 0.75, -0.4) },
  { f: S[13], cInf: 7, focus: () => Pl(0.0, 0.62, -0.62) },
  { f: S[14], cInf: 8, focus: () => Pl(0.45, 1.0, -1.0) },
  { f: S[15], cInf: 11, focus: () => Pl(-0.35, 0.75, -1.5) },
  { f: S[16], cInf: 7, focus: () => St(0.0, 1.35, -1.6) },
  { f: S[17], cInf: 10, focus: () => Nu(0.2, 1.0, -1.0) },
  { f: S[18], cInf: 7, focus: () => St(0.8, 1.4, -2.4) },
  { f: S[19], cInf: 6, focus: () => Nu(0.0, 1.0, -1.0) },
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
  { a: S[3], b: S[4], kind: "palm", pos: Po(-2.6, 0, 4.2), yaw: 0.3 },
  { a: S[11], b: S[12], kind: "palm", pos: Po(2.4, 0, 3.6), yaw: -0.5 },
];
