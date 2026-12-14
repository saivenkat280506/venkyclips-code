// Timeline of "The King's Most Wanted Job Was Wiping His Bottom" (Wikipedia, "Groom of the Stool"): Tudor England; the Groom of the
// King's Close Stool kept the close stool (a padded, velvet-covered box seat with a pot inside), brought the cloths, the basin, the
// ewer and the towel (worn on the shoulder), tracked the king's diet and bowel movements with the royal doctor, heard the king's
// secrets and became trusted, feared and powerful; under Henry VII he handled royal money; the post was ended by Edward VII in 1901.
// Taste: nothing is ever shown but the closed, velvet stool; the king sits fully robed behind a screen, head and shoulders only.
//   gallery  - the long gallery outside the PRIVY door: oak boards, tapestries, tall leaded windows; nobles shove for the job
//   hall     - the great hall: hammer-beam roof, tapestries, the throne on its dais, chandeliers, the herald's proclamation
//   privy    - the privy chamber: linenfold oak panels, the crimson velvet close stool, half-drawn curtains, the basin + ewer table
//   treasury - stone strongroom: coin chests, the abacus + the ledger desk, money bags, candles (Henry VII's money)
//   office   - 1901: Edwardian study, green damask, a mahogany desk, the ABOLISHED stamp; the old stool under a dust sheet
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
export type SetName = "gallery" | "hall" | "privy" | "treasury" | "office";
export const SET_AT: Record<SetName, V3> = { gallery: [0, 0, 0], hall: [400, 0, 0], privy: [0, 0, 400], treasury: [400, 0, 400], office: [800, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_FIGHT = wl(0, "fighting"), T_HELP = wl(0, "helping"), T_TOILET0 = wl(0, "toilet.");
export const T_ENGLAND = wl(1, "england."), T_GROOM1 = wl(1, "groom"), T_STOOL1 = wl(1, "stool.");
export const T_BOX = wl(2, "box,"), T_BRINGS = wl(2, "brings"), T_CLOTHS = wl(2, "cloths,"), T_BASIN = wl(2, "basin"), T_TOWEL = wl(2, "towel.");
export const T_TRACK = wl(3, "track"), T_EATS = wl(3, "eats,"), T_COMES = wl(3, "comes"), T_END = wl(3, "end.");
export const T_PEAKED = wl(4, "peaked..."), T_BATH = wl(4, "bathroom?");
export const T_SECRET5 = wl(5, "secret."), T_NOBODY = wl(5, "nobody"), T_CLOSER = wl(5, "closer"), T_MAN = wl(5, "man.");
export const T_TALKS = wl(6, "talks."), T_LISTENS = wl(6, "listens."), T_HEARS = wl(6, "hears"), T_SECRET6 = wl(6, "secret");
export const T_TRUSTED = wl(7, "trusted,"), T_FEARED = wl(7, "feared,"), T_POWERFUL = wl(7, "powerful.");
export const T_UNDER = wl(8, "under"), T_HENRY = wl(8, "henry"), T_GROOM8 = wl(8, "groom"), T_HELPS = wl(8, "helps"), T_MONEY = wl(8, "money.");
export const T_CENT = wl(9, "centuries,"), T_UNTIL = wl(9, "until"), T_ENDED = wl(9, "ended"), T_NINETEEN = wl(9, "nineteen"), T_ONE = wl(9, "one.");
export const T_WOULD = wl(10, "would"), T_POWER10 = wl(10, "power?"), T_FOLLOW = wl(10, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (add_hold.py HOLD_AFTER = 7: spliced between lines 7 and 8) */
export const T_HOLD0 = 24.716, T_HOLD1 = 25.716;
/** the herald's proclamation: unrolled on "powerful", readable through the hold, snapped shut as line 8 starts */
export const T_UNROLL = T_POWERFUL - 0.1, T_ROLLUP = T_HOLD1 - 0.04;
export const scrollOpen = (t: number) => (t < T_ROLLUP ? smooth(prog(t, T_UNROLL, T_UNROLL + 0.45)) : 1 - smooth(prog(t, T_ROLLUP, T_ROLLUP + 0.3)));

// ---------------- shots (several per line) ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
const CUTS: [number, SetName, Light][] = [
  [0, "gallery", "day"],                        // 1  hook: nobles shove at the PRIVY door, one waves the golden roll; the Groom with his basin
  [F(1.2), "gallery", "day"],                   // 2  close: the Groom's golden basin + towel + enormous ruff; a noble's hand grabbing
  [A[1], "hall", "day"],                        // 3  Tudor England: the great hall, the king on his throne, a trumpet
  [F(T_GROOM1) - 8, "privy", "lamp"],           // 4  the privy chamber: the Groom presents the velvet close stool
  [A[2], "privy", "lamp"],                      // 5  close: the royal toilet box (closed, velvet, gilt nails)
  [F(T_BRINGS) - 2, "privy", "lamp"],           // 6  the Groom: cloths, basin, towel
  [A[3], "privy", "lamp"],                      // 7  the king behind the screen eats; the Groom writes, the doctor reads
  [F(T_COMES) - 4, "privy", "lamp"],            // 8  the doctor's magnifier on the ledger
  [A[4], "gallery", "day"],                     // 9  the Groom alone at the window: "career peaked... in the bathroom?"
  [A[5], "gallery", "day"],                     // 10 the secret: nobles with ears to the PRIVY door
  [F(T_NOBODY) - 2, "privy", "lamp"],           // 11 nobody closer: the Groom at the king's ear
  [A[6], "privy", "lamp"],                      // 12 the king talks, the Groom listens
  [F(T_HEARS) - 2, "hall", "day"],              // 13 whispers from every corner of the hall fly into his ear
  [A[7], "hall", "day"],                        // 14 trusted, feared, powerful; the herald's PLEASE SUBSCRIBE proclamation + hold; rolled up; Henry VII
  [F(T_GROOM8) - 2, "treasury", "lamp"],        // 15 the treasury: ledger, abacus, coins
  [A[9], "gallery", "day"],                     // 16 centuries: the year board flips, the Groom's beard goes grey
  [F(T_UNTIL) - 2, "office", "golden"],         // 17 1901: the bearded king stamps ABOLISHED
  [A[10], "gallery", "day"],                    // 18 the question: back at the PRIVY door
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 15: 8, 16: 8, 17: 10 };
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
/** gallery: room x -3.5..3.5, z -5..10; the PRIVY door in the back wall */
export const GAL = { x0: -3.5, x1: 3.5, z0: -5, z1: 10, h: 4.4 }, DOOR = { x: 0.7, w: 1.3, h: 2.5 };
/** hall: room x -7..7, z -12..6; dais + throne at the back */
export const HALL = { x0: -7, x1: 7, z0: -12, z1: 6, h: 7.5 }, DAIS = 0.45, THRONE: V3 = [0, DAIS, -9.4];
/** privy: room x -2.6..2.6, z -2.4..2.8; the close stool against the back wall, the basin table to its right */
export const PRV = { x0: -2.6, x1: 2.6, z0: -2.4, z1: 2.8, h: 3.2 }, STOOL: V3 = [-0.25, 0, -1.75], STOOL_H = 0.52, BASIN_T: V3 = [1.45, 0, -1.7], TABLE_H = 0.82;
/** treasury: x -3..3, z -3..3; the ledger desk */
export const TRS = { x0: -3, x1: 3, z0: -3, z1: 3, h: 3.4 }, TDESK: V3 = [0.2, 0, -0.9], TDESK_H = 0.8;
/** office (1901): x -3..3, z -3..3; the desk */
export const OFF = { x0: -3, x1: 3, z0: -3, z1: 3, h: 3.4 }, ODESK: V3 = [0, 0, -0.8], ODESK_H = 0.78;
/** seated people sink by SIT */
export const SIT = 0.5;

// ---------------- story state: pure functions of time ----------------
/** the year shown on the gallery's year board (line 9: 1500 .. 1900 by "nineteen") */
export const yearAt = (t: number) => Math.round(1509 + (1901 - 1509) * smooth(prog(t, LINE_T[9] + 0.1, T_UNTIL + 0.1)));
/** the stamp press 0 up .. 1 on the paper (1901), landing on "ended" */
export const stampK = (t: number) => { const d = t - (T_ENDED + 0.02); return d < -0.35 ? 0.1 : d < 0 ? 0.1 + 0.9 * (1 - (-d / 0.35)) ** 3 : d < 0.25 ? 1 : 1 - 0.85 * smooth((d - 0.25) / 0.4); };
/** the ABOLISHED ink on the scroll (after the first stamp) */
export const stamped = (t: number) => t > T_ENDED + 0.02;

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
export const Ga = (x: number, y: number, z: number) => at("gallery", x, y, z);
export const Ha = (x: number, y: number, z: number) => at("hall", x, y, z);
export const Pr = (x: number, y: number, z: number) => at("privy", x, y, z);
export const Tr = (x: number, y: number, z: number) => at("treasury", x, y, z);
export const Of = (x: number, y: number, z: number) => at("office", x, y, z);
export const P = {
  // gallery hook: the Groom (front left), the golden-roll noble (centre), the alarmed Lord Chamberlain (right), the shovers at the door
  groomG: Ga(0.6, 0, -0.5), rollNoble: Ga(-0.05, 0, -2.2), chamb: Ga(-0.85, 0, -1.5),
  shove: [Ga(-1.45, 0, -3.7), Ga(-0.85, 0, -3.95), Ga(1.2, 0, -3.95), Ga(1.8, 0, -3.7), Ga(0.6, 0, -4.4)] as V3[],
  // privy
  king: Pr(STOOL[0], -0.08, STOOL[2] + 0.05), groomP: Pr(0.6, 0, -0.95), doctor: Pr(-0.72, 0, -0.62),
  // hall
  throneKing: Ha(THRONE[0], DAIS - SIT + 0.08, THRONE[2] + 0.2), herald: Ha(0.0, 0, -3.2), groomH: Ha(-1.2, 0, -2.4),
  // treasury
  groomT: Tr(TDESK[0] - 0.15, 0, TDESK[2] - 0.75), henry7: Tr(1.75, 0, -1.25),
  // office
  edward: Of(ODESK[0] + 0.05, 0, ODESK[2] - 0.75),
};
const eye = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.25, p[2]];
const T = (f: number) => f / FPS;

const S = SHOTS.map((s) => s.a);
const CAMS: Record<number, Key[]> = {
  // 1 hook: low-ish behind the Groom's shoulder, sliding right and pushing toward the shoving at the PRIVY door
  1: [{ f: 0, s: (f) => dolly(Ga(0.25 + 0.006 * f, 1.7, 2.9), Ga(0.0, 0.95, -3.0), pushK(f, 0, 0.0035), { fov: 50, roll: 0.03 }) }],
  // 2 close: the golden basin + the Groom's ruff + towel, a noble's hand reaching in
  2: [{ f: S[1], s: (f) => dolly(Ga(-0.1, 1.4, 1.25), Ga(0.62, 1.1, -0.5), pushK(f, S[1], 0.004, 0.008, 25), { fov: 44, roll: -0.04 }) }],
  // 3 the great hall: low and wide down the hall to the throne, rising
  3: [{ f: S[2], s: (f) => dolly(Ha(-0.9, 1.35 + 0.003 * (f - S[2]), -3.0), Ha(0.1, 1.3, -9.4), pushK(f, S[2], 0.003, 0.006, 25), { fov: 42, roll: -0.025 }) }],
  // 4 the privy chamber: the Groom beside the stool, presenting it, camera sliding left
  4: [{ f: S[3], s: (f) => dolly(Pr(0.9 - 0.008 * (f - S[3]), 1.4, 2.6), Pr(0.2, 1.0, -1.3), pushK(f, S[3], 0.003), { fov: 52, roll: 0.03 }) }],
  // 5 close, low: the velvet stool, gliding round it
  5: [{ f: S[4], s: (f) => { const u = (f - S[4]) / FPS; return dolly(Pr(STOOL[0] + 0.9 - 0.25 * u, 0.62, STOOL[2] + 1.55), Pr(STOOL[0], 0.38, STOOL[2]), pushK(f, S[4], 0.004, 0.007, 25), { fov: 40, roll: -0.04 }); } }],
  // 6 the Groom with his kit: cloths, basin, towel (medium, pushes on each word)
  6: [{ f: S[5], s: (f) => dolly(Pr(0.45, 1.4, 1.9), Pr(0.6, 1.2, -0.95), pushK(f, S[5], 0.003, 0.0055, 60), { fov: 42, roll: 0.03 }) }],
  // 7 the three-shot: king behind his screen, the doctor (left), the Groom writing (right)
  7: [{ f: S[6], s: (f) => dolly(Pr(-0.25 + 0.004 * (f - S[6]), 1.4, 2.7), Pr(-0.15, 1.1, -1.3), pushK(f, S[6], 0.0022), { fov: 60, roll: -0.025 }) }],
  // 8 the doctor's magnifier over the ledger
  8: [{ f: S[7], s: (f) => dolly(Pr(-0.3, 1.45, 1.45), off(eye(P.doctor), 0.12, -0.12, 0), pushK(f, S[7], 0.004, 0.008, 25), { fov: 42, roll: 0.04 }) }],
  // 9 the Groom alone at the gallery window, low close, deadpan
  9: [{ f: S[8], s: (f) => dolly(Ga(1.7, 1.1, 3.3), off(eye(Ga(2.6, 0, 5.6)), 0, -0.25, 0), pushK(f, S[8], 0.003, 0.0065, 30), { fov: 44, roll: -0.035 }) }, { f: F(T_BATH) - 6, dur: 14, s: (f) => dolly(Ga(1.95, 1.3, 3.7), off(eye(Ga(2.6, 0, 5.6)), 0, -0.2, 0), pushK(f, F(T_BATH) - 6, 0.003), { fov: 42, roll: 0.02 }) }],
  // 10 the door: nobles with ears to the wood, one at the keyhole
  10: [{ f: S[9], s: (f) => dolly(Ga(2.2 - 0.012 * (f - S[9]), 1.45, -0.4), Ga(0.4, 1.3, -4.6), pushK(f, S[9], 0.003), { fov: 46, roll: 0.03 }) }],
  // 11 nobody closer: the Groom at the king's ear, tight two-shot; a punch on "closer"
  11: [{ f: S[10], s: (f) => dolly(Pr(0.45, 1.35, 2.3), Pr(0.1, 1.05, -1.3), pushK(f, S[10], 0.002, 0.006, 30) * pushK(f, F(T_CLOSER) - 2, 0.0, 0.006, 25), { fov: 46, roll: -0.03 }) }],
  // 12 the reverse: the king talks (low, from the left), the Groom listens
  12: [{ f: S[11], s: (f) => dolly(Pr(-1.2 + 0.006 * (f - S[11]), 1.3, 1.6), Pr(0.15, 1.05, -1.3), pushK(f, S[11], 0.003), { fov: 48, roll: 0.035 }) },
       { f: F(T_LISTENS) - 8, dur: 26, s: (f) => dolly(Pr(-0.6, 1.35, 1.5), Pr(0.4, 1.1, -1.2), pushK(f, F(T_LISTENS) - 8, 0.003), { fov: 46, roll: 0.03 }) }],
  // 13 the hall: courtiers whisper from every side, the whispers fly into the Groom's ear
  13: [{ f: S[12], s: (f) => dolly(Ha(1.8 - 0.01 * (f - S[12]), 1.6, 2.6), Ha(-1.3, 1.6, -2.8), pushK(f, S[12], 0.0032), { fov: 48, roll: -0.03 }) }],
  // 14 trusted, feared, powerful: low heroic on the Groom, nobles back away; the herald steps in with the proclamation (hold: still),
  //    rolled up on "Under", glide up to Henry VII on the throne
  14: [{ f: S[13], s: (f) => dolly(Ha(-0.4, 0.75, 1.9), Ha(-0.7, 1.85, -3.0), pushK(f, S[13], 0.0035, 0.007, 25), { fov: 50, roll: 0.03 }) },
       { f: F(T_POWERFUL) - 2, dur: 16, s: () => ({ pos: Ha(0.55, 1.5, 0.9), look: Ha(0.5, 1.3, -3.4), fov: 56, roll: 0 }) },
       { f: F(T_HOLD1) + 4, dur: 30, s: (f) => dolly(Ha(0.3, 1.9, -1.6), Ha(0.0, 2.0, -9.6), pushK(f, F(T_HOLD1) + 4, 0.004), { fov: 42, roll: -0.03 }) }],
  // 15 the treasury: over the coin chests to the Groom at the ledger, Henry VII leaning in
  15: [{ f: S[14], s: (f) => dolly(Tr(1.6 - 0.008 * (f - S[14]), 1.45, 1.6), Tr(0.4, 1.15, -1.5), pushK(f, S[14], 0.0035, 0.006, 25), { fov: 46, roll: -0.03 }) }],
  // 16 centuries: the PRIVY door, the year board flipping, the Groom waiting (beard greying)
  16: [{ f: S[15], s: (f) => dolly(Ga(-0.4, 1.5, 2.2), Ga(0.3, 1.3, -4.4), pushK(f, S[15], 0.003), { fov: 52, roll: 0.03 }) }],
  // 17 1901: the bearded king brings the stamp down: ABOLISHED (a kick on the hit)
  17: [{ f: S[16], s: (f) => dolly(Of(0.9, 1.55, 1.6), Of(0.0, 1.05, -0.9), pushK(f, S[16], 0.003, 0.008, 25), { fov: 44, roll: -0.03 }) }],
  // 18 the question: back at the PRIVY door, slow push (loops to frame 1)
  18: [{ f: S[17], s: (f) => dolly(Ga(0.3 + 0.002 * (f - S[17]), 1.3, 3.3), Ga(0.1, 1.55, -3.0), pushK(f, S[17], 0.0007), { fov: 50, roll: -0.02 }) }],
};
function off(p: V3, dx: number, dy: number, dz: number): V3 { return [p[0] + dx, p[1] + dy, p[2] + dz]; }

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.5], [T_FIGHT, 0.3], [T_BOX, 0.3], [T_END, 0.35], [T_CLOSER, 0.3], [T_FEARED, 0.35], [T_ROLLUP + 0.25, 0.3], [T_ENDED + 0.03, 0.8], [T_MONEY, 0.3]];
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
const eyesOf = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.2, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 7, focus: () => eyesOf(P.rollNoble) },
  { f: S[1], cInf: 12, focus: () => Ga(0.6, 1.2, -0.5) },
  { f: S[2], cInf: 4 },
  { f: S[3], cInf: 8, focus: () => Pr(0.4, 1.0, -1.2) },
  { f: S[4], cInf: 11, focus: () => Pr(STOOL[0], 0.4, STOOL[2] + 0.2) },
  { f: S[5], cInf: 10, focus: () => eyesOf(P.groomP) },
  { f: S[6], cInf: 7, focus: () => Pr(-0.3, 1.2, -1.2) },
  { f: S[7], cInf: 12, focus: () => eyesOf(P.doctor) },
  { f: S[8], cInf: 12, focus: () => eyesOf(Ga(2.6, 0, 5.6)) },
  { f: S[9], cInf: 7, focus: () => Ga(0.5, 1.4, -4.2) },
  { f: S[10], cInf: 11, focus: () => Pr(0.2, 1.2, -1.4) },
  { f: S[11], cInf: 10, focus: () => Pr(0.2, 1.15, -1.3) },
  { f: S[12], cInf: 7, focus: () => eyesOf(P.groomH) },
  { f: S[13], cInf: 7, focus: () => Ha(-0.7, 1.6, -2.6) }, { f: F(T_POWERFUL) - 2, dur: 16, cInf: 6, focus: () => Ha(0.15, 1.5, -3.0) },
  { f: F(T_HOLD1) + 4, dur: 30, cInf: 6, focus: () => eyesOf(P.throneKing) },
  { f: S[14], cInf: 9, focus: () => eyesOf(P.groomT) },
  { f: S[15], cInf: 8, focus: () => Ga(0.0, 1.5, -3.0) },
  { f: S[16], cInf: 9, focus: () => eyesOf(P.edward) },
  { f: S[17], cInf: 6, focus: () => eyesOf(P.rollNoble) },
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
  { a: S[6], b: S[7], kind: "candle", pos: Pr(1.05, 0, 1.25), yaw: 0.3 },
  { a: S[12], b: S[13], kind: "pillar", pos: Ha(2.3, 0, 1.3) },
  { a: S[14], b: S[15], kind: "chest", pos: Tr(1.25, 0, 0.6), yaw: -0.4 },
];
