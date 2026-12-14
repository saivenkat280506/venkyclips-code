// Timeline of "Why He Painted Eyes on Cow Butts" (Neil Jordan and team, northern Botswana, 14 herds over about four years:
// eyespot cows 0 of 683 killed, cross-marked 4 of 543, unmarked 15 of 835). One shot per script line (several lines have a second
// angle), cut 2 frames before the line's first word. Four places 400 m apart: the kraal (thorn-and-pole cattle pen with rondavels),
// the savanna (golden grass, tall grass bands, acacias: lion country), the field (open grazing, the herds), the camp (the
// researcher's tent, table and tally board). The answer (the lion thinks it has been seen and gives up) is only shown on line 14.
import { LINE_T, VOICE_S, WORDS } from "./timing";
import type { LightName } from "./lights";
import type { CowPose, LionPose, Mark } from "./cow";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS);
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);
export const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));

// ---------------- sets ----------------
export type SetName = "kraal" | "savanna" | "field" | "camp";
export const SET_AT: Record<SetName, V3> = { kraal: [0, 0, 0], savanna: [400, 0, 0], field: [0, 0, 400], camp: [400, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];
/** kraal: pen of poles + thorn branches, centre and radius */
export const PEN = { x: 0, z: -3, r: 12 };
/** savanna tall-grass zones (local x0, x1, z0, z1) */
export const TALL: [number, number, number, number][] = [[-60, 60, -40, -8], [24, 42, -18, -13.5], [-12, -2, -12, -10]];
/** camp: the tally board (centre of its face) and the PLEASE SUBSCRIBE sign */
export const BOARD = at("camp", 0, 1.95, -2), SIGN = at("camp", -1.45, 0, 1.0);

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_EYES0 = wl(0, "eyes"), T_COWS0 = wl(0, "cows.");
export const T_WRONG = wl(1, "wrong"), T_END = wl(1, "end!");
export const T_LAUGH2 = wl(2, "laughing"), T_EVERY = wl(2, "every"), T_NEVER = wl(2, "never"), T_BACK = wl(2, "back.");
export const T_LIONS = wl(3, "lions.");
export const T_NIGHT = wl(4, "night,"), T_BY = wl(4, "by"), T_ALONE = wl(4, "alone.");
export const T_FENCES = wl(5, "fences"), T_WHAT = wl(5, "what"), T_CAN = wl(5, "can?");
export const T_GRABS = wl(6, "grabs"), T_TWO = wl(6, "two"), T_GIANT = wl(6, "giant"), T_BOTTOM = wl(6, "bottom.");
export const T_EYESQ = wl(7, "eyes?"), T_LION7 = wl(7, "lion"), T_BREAKFAST = wl(7, "breakfast.");
export const T_FLIES = wl(8, "flies?"), T_NO8 = wl(8, "no.");
export const T_MARK = wl(9, "mark"), T_OWNS = wl(9, "owns"), T_ALSO = wl(9, "also");
export const T_FAIR = wl(10, "fair."), T_HERD10 = wl(10, "herd,"), T_EYES10 = wl(10, "eyes,"), T_CROSS10 = wl(10, "cross,"), T_NOTHING10 = wl(10, "nothing.");
export const T_HERDS = wl(11, "herds"), T_COUNTRY = wl(11, "country."), T_AND11 = wl(11, "and"), T_YEARS = wl(11, "years,"), T_COUNT = wl(11, "count.");
export const T_DISAPPEAR = wl(12, "disappearing."), T_FIFTEEN = wl(12, "fifteen"), T_FOUR = wl(12, "four"), T_DIE = wl(12, "die");
export const T_WITHEYES = wl(13, "eyes?"), T_NOT = wl(13, "not"), T_ONE = wl(13, "one.");
export const T_SURPRISE = wl(14, "surprise."), T_WHEN = wl(14, "when"), T_SEEN = wl(14, "seen,"), T_OFTEN = wl(14, "often"), T_GIVES = wl(14, "gives");
export const T_WOULD = wl(15, "would"), T_FIRST = wl(15, "first");
export const T_THATS = wl(16, "that's");
/** the 1 s silent PLEASE SUBSCRIBE hold (add_hold.py HOLD_AFTER = 11: cut at 34.125 between "count." and line 12) */
export const T_HOLD0 = 34.125, T_HOLD1 = 35.125;

// ---------------- shots ----------------
export type Light = LightName;
/** sunAz / sunEl: camera-relative sun (deg from the view axis toward screen right; 180 = from behind the lens), frozen per shot */
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number; sunAz?: number; sunEl?: number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
type Cut = [number, SetName, Light, number?, number?];
const CUTS: Cut[] = [
  [0, "kraal", "golden", 135, 30],              // 1  hook: the painted rump huge, the researcher painting, a farmer shocked behind
  [F(1.0), "kraal", "golden", 135, 30],         // 2  punch to the farmer's shocked face, then the cow swings its head round and the eyes fill the frame
  [A[1], "kraal", "golden", 150, 32],           // 3  "wrong end!": two farmers laughing, the cow behind
  [A[2], "savanna", "golden", 120, 24],         // 4  the herd walks out to graze
  [F(T_NEVER) - 2, "savanna", "golden", 130, 22], // 5  an empty patch, hoofprints into the tall grass
  [A[3], "savanna", "golden", 170, 38],         // 6  Lions.
  [A[4], "kraal", "night", 140, 34],            // 7  at night: the pen, cows asleep, a lantern
  [F(T_BY) - 2, "field", "golden", 120, 26],    // 8  by day: lone cows far apart
  [A[5], "savanna", "golden", 130, 26],         // 9  the fence ends, the herd walks on; the researcher thinks
  [A[6], "kraal", "golden", 150, 32],           // 10 he grabs a brush and paints two giant eyes
  [A[7], "kraal", "golden", 145, 30],           // 11 "A lion eats that for breakfast": farmer smug, researcher stern, the rump between
  [A[8], "kraal", "golden", 125, 30],           // 12 flies? no
  [A[9], "kraal", "golden", 150, 30],           // 13 the ear tag? also no
  [A[10], "field", "golden", 140, 28],          // 14 the fair test: eyes / cross / nothing, side by side
  [A[11], "savanna", "golden", 115, 20],        // 15 herds walk out into lion country
  [F(T_AND11) - 2, "camp", "golden", 140, 30],  // 16 four years: the researcher keeps count at the board
  [F(T_HOLD0) - 1, "camp", "golden", 140, 30],  // 17 the hold: PLEASE SUBSCRIBE sign, it falls
  [A[12], "field", "golden", 120, 24],          // 18 cows with nothing start disappearing
  [F(T_FIFTEEN) - 2, "camp", "golden", 150, 30], // 19 the board: 15 of 835, 4 of 543
  [A[13], "camp", "golden", 135, 30],           // 20 eyes: 0 of 683
  [A[14], "savanna", "golden", 170, 40],        // 21 the lion stalks the herd through the tall grass
  [F(T_WHEN) - 2, "savanna", "golden", 170, 45], // 22 the lion's view: two giant eyes staring back
  [F(T_SEEN) - 2, "savanna", "golden", 170, 42], // 23 the lion freezes, turns and gives up
  [A[15], "kraal", "golden", 145, 30],          // 24 the question
  [A[16], "kraal", "golden", 135, 30],          // 25 back to the hook (loops)
];
export const SHOTS: ShotDef[] = CUTS.map(([a, set, l, az, el], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => set, tau: (t: number) => t, sunAz: az, sunEl: el }));
export const SHOT_SET = CUTS.map((c) => c[1]);
/** crossfades at place / time changes (incoming shot id) */
export const XFADE: Record<number, number> = { 4: 8, 7: 10, 8: 10, 14: 8, 16: 8, 21: 10, 24: 8 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- people ----------------
const K = (x: number, y: number, z: number) => at("kraal", x, y, z), Sv = (x: number, y: number, z: number) => at("savanna", x, y, z),
  Fd = (x: number, y: number, z: number) => at("field", x, y, z), Cp = (x: number, y: number, z: number) => at("camp", x, y, z);
/** the hook cow stands at the kraal origin facing -z (rump toward +z: the cameras) */
export const HOOK_COW: V3 = K(0, 0, 0);
export const P = {
  heroHook: K(0.66, 0, 1.2), f1Hook: K(-0.62, 0, 0.2),
  f1Laugh: K(-1.55, 0, 2.6), f2Laugh: K(-0.55, 0, 3.3), heroLaugh: K(0.75, 0, 1.3),
  f3Walk: Sv(-4.0, 0, -0.6), f1Walk: Sv(3.2, 0, 0.4),
  f3Gap: Sv(5.3, 0, -3.6),
  f2Night: K(3.0, 0, 0.8),
  heroFence: Sv(2.7, 0, 4.4),
  heroPaint: K(-0.72, 0, 1.45),
  f2Joke: K(-0.78, 0, 2.05), heroJoke: K(0.82, 0, 2.0),
  heroFlies: K(0.72, 0, 1.15),
  f1Tag: K(-0.72, 0, -2.4), heroTag: K(0.78, 0, -2.7),
  heroTest: Fd(0.55, 0, -3.6), f3Test: Fd(-0.75, 0, -4.2),
  heroCount: Cp(1.75, 0, -0.3),
  heroSign: Cp(-0.15, 0, 1.6),
  heroBoard: Cp(1.55, 0, 0.9), f2Board: Cp(-1.7, 0, 0.6),
  heroWow: Cp(-1.3, 0, 0.7), f2Wow: Cp(-0.25, 0, 0.25),
  heroQ: K(0.95, 0, 2.2), f1Q: K(-0.85, 0, 1.9),
};

// ---------------- animals per shot ----------------
const tt = (t: number, id: number) => t - SHOTS[id - 1].a / FPS;
/** every cow in shot id at time t */
export const cowsAt = (id: number, t: number): (CowPose & { coat: number })[] => {
  const hook = (mark: Mark = "eyes"): CowPose & { coat: number } => ({ pos: HOOK_COW, yaw: Math.PI, mark, coat: 0, turn: id === 2 ? smooth(prog(t, 1.9, 2.5)) : 0, tailAside: id === 1 || id === 25 || (id === 2 && t < 1.9) ? 1 : 0 });
  const u = tt(t, id);
  switch (id) {
    case 1: case 2: case 25: return [hook(), { pos: K(-2.6, 0, -4.5), yaw: 2.4, mark: "none", coat: 1, graze: 0.8 }, { pos: K(2.8, 0, -6), yaw: -2.6, mark: "none", coat: 3, graze: 0.2 }];
    case 3: return [hook(), { pos: K(2.6, 0, -3.5), yaw: 2.6, mark: "none", coat: 2, graze: 0.7 }];
    case 4: { // the herd walks out left to right
      return Array.from({ length: 9 }, (_, i) => ({ pos: Sv(-12 + i * 3.1 + 1.1 * u, 0, -2.6 - (i % 3) * 1.3), yaw: Math.PI / 2, mark: "none" as Mark, coat: i % 4, walk: u * 4.2 + i }));
    }
    case 5: return [];
    case 6: return [];
    case 7: return [{ pos: K(-1.5, 0, -3), yaw: 0.6, mark: "none", coat: 1, graze: 0.4 }, { pos: K(1.6, 0, -4.5), yaw: -0.4, mark: "none", coat: 0, graze: 0.5 }, { pos: K(-3.5, 0, -6.5), yaw: 1.4, mark: "none", coat: 3, graze: 0.3 },
      { pos: K(3.6, 0, -8), yaw: -1.2, mark: "none", coat: 2, graze: 0.6 }, { pos: K(-0.4, 0, -8.5), yaw: 2.6, mark: "none", coat: 0, graze: 0.2 }];
    case 8: return [{ pos: Fd(-4.5, 0, -6), yaw: 1.1, mark: "none", coat: 0, graze: 1 }, { pos: Fd(4, 0, -14), yaw: -0.6, mark: "none", coat: 1, graze: 1 }, { pos: Fd(9, 0, -5), yaw: 2.2, mark: "none", coat: 2, graze: 0.9 }, { pos: Fd(-12, 0, -22), yaw: 0.4, mark: "none", coat: 3, graze: 1 }];
    case 9: return Array.from({ length: 6 }, (_, i) => ({ pos: Sv(4 + i * 2.6 + 0.9 * u, 0, -2.5 - (i % 2) * 1.6), yaw: Math.PI / 2 - 0.2, mark: "none" as Mark, coat: (i + 1) % 4, walk: u * 3.6 + i }));
    case 10: return [{ ...hook(t >= T_GIANT - 0.05 ? "eyes" : t >= T_TWO - 0.05 ? "eye1" : "none") }, { pos: K(-2.8, 0, -4.2), yaw: 2.2, mark: "none", coat: 2, graze: 0.6 }];
    case 11: case 12: return [hook()];
    case 13: return [hook()];
    case 14: { const m = (tw: number, mk: Mark): Mark => (t >= tw - 0.05 ? mk : "none");
      return [{ pos: Fd(-1.18, 0, 0), yaw: Math.PI, mark: m(T_EYES10, "eyes"), coat: 0 }, { pos: Fd(0, 0, 0.15), yaw: Math.PI, mark: m(T_CROSS10, "cross"), coat: 2 }, { pos: Fd(1.18, 0, 0), yaw: Math.PI, mark: "none", coat: 1 }]; }
    case 15: return Array.from({ length: 12 }, (_, i) => ({ pos: Sv(-6 + (i % 4) * 2.4 + (i % 2) * 0.6, 0, 2 - Math.floor(i / 4) * 2.6 - 1.0 * u), yaw: Math.PI, mark: (["eyes", "cross", "none"] as Mark[])[i % 3], coat: i % 4, walk: u * 3.4 + i }));
    case 18: { // the herd grazing; the plain cows vanish one by one (a dust puff, then hoofprints), the cross cows stay till "four"
      const herd: (CowPose & { coat: number; gone?: number })[] = Array.from({ length: 9 }, (_, i) => ({ pos: Fd(30 + (i % 3) * 2.6 - (Math.floor(i / 3) % 2) * 1.2, 0, -Math.floor(i / 3) * 2.8), yaw: Math.PI + 0.25 * Math.sin(i * 2.1), mark: (["eyes", "none", "cross"] as Mark[])[i % 3], coat: (i * 3) % 4, graze: 0.3 + 0.5 * ((i * 7) % 3) / 2 }));
      const gone = [T_DISAPPEAR - 0.6, T_DISAPPEAR - 0.1, T_DISAPPEAR + 0.35];
      let k = 0; return herd.filter((c) => { if (c.mark !== "none") return true; return t < gone[k++]; });
    }
    case 21: return [{ pos: Sv(32, 0, -3), yaw: 0, mark: "eyes", coat: 0, graze: 0.8 }, { pos: Sv(34.2, 0, -1.4), yaw: 0.3, mark: "eyes", coat: 1, graze: 0.5 }, { pos: Sv(29.6, 0, -1.0), yaw: -0.2, mark: "eyes", coat: 2, graze: 0.9 }];
    case 22: case 23: return [{ pos: Sv(32, 0, -3), yaw: 0, mark: "eyes", coat: 0, graze: id === 22 ? 0.8 : 0.8 }, { pos: Sv(34.2, 0, -1.4), yaw: 0.3, mark: "eyes", coat: 1, graze: 0.5 }];
    case 24: return [hook(), { pos: K(-2.8, 0, -4.2), yaw: 2.2, mark: "none", coat: 2, graze: 0.6 }];
    default: return [];
  }
};
/** the lion: line 3 (in the grass, looking out) and line 14 (stalks, meets the eyes, turns away) */
export const lionAt = (id: number, t: number): LionPose | null => {
  if (id === 6) { const u = tt(t, id); return { pos: Sv(-6.4, 0, -9.2 + 0.25 * u), yaw: 0.25, crouch: 0.5, headYaw: -0.15 }; }
  if (id === 21 || id === 22) { const z = -11.8 + 4.0 * prog(t, LINE_T[14], T_WHEN); return { pos: Sv(32, 0, z), yaw: 0, crouch: 0.85, walk: t < T_WHEN ? t * 3.4 : undefined }; }
  if (id === 23) {
    const turn = smooth(prog(t, T_GIVES - 0.45, T_GIVES + 0.35)), away = Math.max(0, t - (T_GIVES + 0.2));
    return { pos: Sv(32 - 0.3 * turn, 0, -7.8 - 1.5 * away), yaw: Math.PI * turn, crouch: 0.85 * (1 - turn) + 0.1, walk: turn > 0.05 ? t * 4 : undefined, headYaw: t < T_GIVES - 0.45 ? 0 : 0.3 * Math.sin(t * 3) * (1 - turn), look: 0 };
  }
  return null;
};
/** hoofprint trails (world): [from, to] in the shot id */
export const TRAILS: Record<number, [V3, V3][]> = {
  5: [[Sv(3.9, 0, -1.4), Sv(6.2, 0, -8.6)]],
  18: [[Fd(32.6, 0, 0), Fd(34.5, 0, -12)], [Fd(28.8, 0, -2.8), Fd(26, 0, -14)], [Fd(31.4, 0, -5.6), Fd(32, 0, -16)]],
};
/** flattened empty spots where a cow stood */
export const GAPS: Record<number, V3[]> = { 5: [Sv(3.7, 0, -1.2)], 18: [Fd(32.6, 0, 0), Fd(28.8, 0, -2.8), Fd(31.4, 0, -5.6)] };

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
/** hold creep (1.5x the planes rates) plus a punch over n frames from f0 */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0); rate *= 1.5; punch *= 1.5;
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** pull-back reveal: starts 28 % closer and eases out over n frames */
const reveal = (f: number, f0: number, n = 50) => 0.72 + 0.28 * smooth((f - f0) / n);
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S = SHOTS.map((s) => s.a);
/** hook beats: 0-27 the cover (headline on screen), 1.0 s punch to the farmer, 1.9 s the cow swings its head round, eyes fill the frame */
export const F_HEAD = F(1.9), COVER_END = 27, T_DAB = 0.62;
/** the hook framing (shots 1 and 25): low behind the cow, pushing in from frame 0 */
const hookCam = (f0: number) => (f: number) => dolly(K(0.07, 1.05, 4.55), K(0.07, 1.3, 0.5), pushK(f, f0, 0.0022), { fov: 46, roll: 0.015 });
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: hookCam(0) }],
  2: [{ f: S[1], s: (f) => dolly(K(-0.55, 1.62, 2.4), K(-0.92, 1.62, -0.1), pushK(f, S[1], 0.004, 0.009, 20), { fov: 38, roll: 0.04 }) },
      { f: F_HEAD, cut: true, s: (f) => dolly(K(-1.45, 1.15, 3.7), K(-0.32, 1.22, 0.3), pushK(f, F_HEAD, 0.004, 0.012, 30), { fov: 44, roll: -0.03 }) }],
  3: [{ f: S[2], s: (f) => dolly(K(-2.9, 1.55, 7.6), K(-0.8, 1.35, 2.2), pushK(f, S[2], 0.003, T_END > 0 ? 0 : 0), { fov: 44, roll: 0.03 }) },
      { f: F(T_WRONG) - 4, dur: 26, s: (f) => dolly(K(-2.6, 1.5, 6.6), K(-0.9, 1.4, 2.4), pushK(f, F(T_WRONG) - 4, 0.003, 0.006, 25), { fov: 42, roll: 0.03 }) }],
  4: [{ f: S[3], s: (f) => dolly(Sv(-1.5 + 0.02 * (f - S[3]), 2.2, 11.5), Sv(0.5 + 0.03 * (f - S[3]), 1.0, -2.6), pushK(f, S[3], 0.002) * reveal(f, S[3]), { fov: 48, roll: -0.02 }) }],
  5: [{ f: S[4], s: (f) => dolly(Sv(1.6, 1.9, 2.6), Sv(4.6, 0.4, -4.0), pushK(f, S[4], 0.003, 0.005, 25), { fov: 44, roll: 0.03 }) }],
  6: [{ f: S[5], s: (f) => dolly(Sv(-5.9, 1.1, -4.4), Sv(-6.3, 0.85, -9.2), pushK(f, S[5], 0.003, 0.009, 18), { fov: 40, roll: -0.04 }) }],
  7: [{ f: S[6], s: (f) => dolly(K(5.4, 2.4, 8.2), K(0.2, 0.9, -4.6), pushK(f, S[6], 0.0025) * reveal(f, S[6]), { fov: 48, roll: 0.02 }) }],
  8: [{ f: S[7], s: (f) => dolly(Fd(1.5, 4.5, 11), Fd(0, 0.4, -10), pushK(f, S[7], 0.0015) * reveal(f, S[7]), { fov: 50, roll: -0.02 }) }],
  9: [{ f: S[8], s: (f) => dolly(Sv(5.0, 1.55, 10.8), Sv(3.0, 1.2, 1.5), pushK(f, S[8], 0.0025, 0, 0), { fov: 46, roll: 0.03 }) },
      { f: F(T_WHAT) - 6, dur: 26, s: (f) => dolly(Sv(4.0, 1.6, 7.6), Sv(2.7, 1.55, 4.4), pushK(f, F(T_WHAT) - 6, 0.003), { fov: 40, roll: 0.02 }) }],
  10: [{ f: S[9], s: (f) => dolly(K(2.4, 1.5, 4.6), K(-0.2, 1.15, 0.7), pushK(f, S[9], 0.0025), { fov: 44, roll: -0.03 }) },
       { f: F(T_TWO) - 8, dur: 30, s: (f) => dolly(K(1.5, 1.4, 4.6), K(-0.6, 1.25, 0.9), pushK(f, F(T_TWO) - 8, 0.003, 0.006, 25), { fov: 40, roll: -0.03 }) }],
  11: [{ f: S[10], s: (f) => dolly(K(0.0, 1.45, 6.3), K(0.0, 1.35, 1.6), pushK(f, S[10], 0.003, 0, 0) * pushK(f, F(T_BREAKFAST) - 4, 0, 0.006, 25), { fov: 44, roll: 0.02 }) }],
  12: [{ f: S[11], s: (f) => dolly(K(1.1, 1.3, 4.6), K(0.35, 1.15, 0.9), pushK(f, S[11], 0.003, 0, 0) * pushK(f, F(T_NO8) - 4, 0, 0.007, 22), { fov: 42, roll: -0.03 }) }],
  13: [{ f: S[12], s: (f) => dolly(K(-0.2, 1.6, -7.6), K(0.05, 1.35, -1.7), pushK(f, S[12], 0.003, 0, 0) * pushK(f, F(T_ALSO) - 4, 0, 0.006, 22), { fov: 48, roll: 0.03 }) }],
  14: [{ f: S[13], s: (f) => dolly(Fd(0, 3.4, 8.2), Fd(0, 1.1, -1.4), pushK(f, S[13], 0.0025), { fov: 46, roll: 0 }) },
       { f: F(T_EYES10) - 10, dur: 30, s: (f) => dolly(Fd(0, 3.2, 7.2), Fd(0, 1.1, -1.4), pushK(f, F(T_EYES10) - 10, 0.0025), { fov: 46, roll: -0.02 }) }],
  15: [{ f: S[14], s: (f) => dolly(Sv(2 + 0.03 * (f - S[14]), 8.5, 16), Sv(-2, 0.5, -6), pushK(f, S[14], 0.0018) * reveal(f, S[14]), { fov: 48, roll: 0.02 }) }],
  16: [{ f: S[15], s: (f) => dolly(Cp(2.2, 1.6, 5.4), Cp(0.9, 1.55, -1.0), pushK(f, S[15], 0.003), { fov: 46, roll: -0.02 }) }],
  17: [{ f: S[16], s: (f) => dolly(Cp(-0.95, 1.4, 6.4), Cp(-0.85, 1.35, 0.9), pushK(f, S[16], 0.001), { fov: 48, roll: 0 }) }],
  18: [{ f: S[17], s: (f) => dolly(Fd(31.5, 2.6, 9.5), Fd(30.6, 0.9, -3), pushK(f, S[17], 0.003), { fov: 46, roll: 0.03 }) }],
  19: [{ f: S[18], s: (f) => dolly(Cp(0.15, 1.85, 4.9), Cp(0.0, 1.75, -2.0), pushK(f, S[18], 0.002, 0, 0) * pushK(f, F(T_FOUR) - 4, 0, 0.004, 25), { fov: 46, roll: -0.02 }) }],
  20: [{ f: S[19], s: (f) => dolly(Cp(-2.6, 1.25, 4.4), Cp(0.0, 1.95, -2.0), pushK(f, S[19], 0.002, 0, 0) * pushK(f, F(T_NOT) - 4, 0, 0.007, 25), { fov: 44, roll: 0.03 }) }],
  21: [{ f: S[20], s: (f) => dolly(Sv(31.0, 1.9, -16.2), Sv(32.1, 0.6, -6.0), pushK(f, S[20], 0.0035), { fov: 44, roll: -0.03 }) }],
  22: [{ f: S[21], s: (f) => dolly(Sv(32.6, 1.75, -10.0), Sv(32.0, 1.0, -3.2), pushK(f, S[21], 0.004, 0.01, 18), { fov: 40, roll: 0.02 }) }],
  23: [{ f: S[22], s: (f) => dolly(Sv(32.9, 1.0, -4.7), Sv(32.0, 0.8, -7.8), pushK(f, S[22], 0.003, 0.008, 20), { fov: 42, roll: -0.03 }) },
       { f: F(T_GIVES) - 10, dur: 30, s: (f) => dolly(Sv(35.0, 1.6, -2.6), Sv(31.8, 0.8, -9.5), pushK(f, F(T_GIVES) - 10, 0.0015), { fov: 46, roll: -0.02 }) }],
  24: [{ f: S[23], s: (f) => dolly(K(3.0, 1.55, 6.2), K(0.2, 1.4, 1.4), pushK(f, S[23], 0.003, 0, 0) * pushK(f, F(T_FIRST) - 4, 0, 0.005, 25), { fov: 44, roll: -0.02 }) }],
  25: [{ f: S[24], s: hookCam(S[24]) }],
};

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.5], [T_END, 0.4], [T_LIONS, 0.8], [T_NO8, 0.4], [T_ALSO, 0.4], [T_HOLD1 - 0.3, 0.5], [T_FIFTEEN, 0.5], [T_FOUR, 0.4], [T_NOT, 0.6], [T_SEEN, 0.6]];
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
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 2, focus: () => K(0.1, 1.2, 1.2) },
  { f: S[1], cInf: 9, focus: () => up(P.f1Hook, 1.62) },
  { f: F(1.9), cInf: 6, focus: () => K(0.1, 1.15, 1.1) },
  { f: S[2], cInf: 9, focus: () => up(P.f1Laugh, 1.55) },
  { f: S[3], cInf: 4 },
  { f: S[4], cInf: 6, focus: () => up(P.f3Gap, 1.5) },
  { f: S[5], cInf: 9, focus: () => Sv(-6.3, 0.95, -8.6) },
  { f: S[6], cInf: 4 },
  { f: S[7], cInf: 3 },
  { f: S[8], cInf: 6, focus: () => up(P.heroFence, 1.5) },
  { f: S[9], cInf: 8, focus: () => K(-0.3, 1.2, 1.2) },
  { f: S[10], cInf: 8, focus: () => up(P.f2Joke, 1.5) },
  { f: S[11], cInf: 9, focus: () => K(0.1, 1.1, 1.1) },
  { f: S[12], cInf: 9, focus: () => K(0.2, 1.3, -1.6) },
  { f: S[13], cInf: 5, focus: () => Fd(0, 1.1, 0.6) },
  { f: S[14], cInf: 3 },
  { f: S[15], cInf: 7, focus: () => up(P.heroCount, 1.5) },
  { f: S[16], cInf: 7, focus: () => up(SIGN, 1.3) },
  { f: S[17], cInf: 5, focus: () => Fd(30.6, 1, -2) },
  { f: S[18], cInf: 5, focus: () => BOARD },
  { f: S[19], cInf: 6, focus: () => BOARD },
  { f: S[20], cInf: 6, focus: () => Sv(32, 0.8, -9) },
  { f: S[21], cInf: 8, focus: () => Sv(32, 1.05, -3.5) },
  { f: S[22], cInf: 8, focus: () => Sv(32, 0.8, -7.8) },
  { f: S[23], cInf: 8, focus: () => up(P.heroQ, 1.5) },
  { f: S[24], cInf: 7, focus: () => K(0, 1.1, 1.1) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (sets.ts fg): visible while a <= f < b inside their own shot */
export type Fg = { a: number; b: number; kind: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: S[3], b: S[4], kind: "tallgrass", pos: Sv(-2.2, 0, 8.6), s: 1.1 },
  { a: S[8], b: S[9], kind: "bush", pos: Sv(6.6, 0, 7.4), s: 1 },
  { a: S[15], b: S[16], kind: "crate", pos: Cp(3.0, 0, 2.8), s: 1, yaw: 0.3 },
];
