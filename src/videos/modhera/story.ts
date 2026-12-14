// Timeline of "The Indian Temple Built to Catch a Sunrise" (Sun Temple, Modhera, Gujarat, built about 1026-27 under King Bhima I of
// the Chaulukya dynasty; on the equinoxes the rising sun shines through the hall onto the sanctum image). One temple world laid out
// like the Blender reference (edit phase/modhera/blender/build.py, Blender x = east -> three x, Blender y -> three -z, Blender z -> y):
//   sanctum (gudha) x -13 .. 1.5 with the golden Surya at x -10.6, door to the east; porch; pillared hall x 5 .. 17; torana x 20.5;
//   stepped tank (kund) x 24 .. 52, z -16 .. 16, seven terraces of small shrines, water 6.3 m down. The sun rises in the east (+x).
import { LINE_T, VOICE_S, WORDS } from "./timing";
import type { LightName } from "./lights";

export const FPS = 30;
// voice (with the 1 s hold) + 0.8 s tail
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS);
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);
export const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));

// ---------------- sets ----------------
export type SetName = "temple";
export const SET_AT: Record<SetName, V3> = { temple: [0, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- temple layout (three.js metres) ----------------
export const KX0 = 24, KX1 = 52, KZ = 16, KLEV = 7, KIN = 1.45, KSTEP = 1.0, WATER_Y = -(KLEV - 1) * KSTEP - 0.3;
export const HALL_X0 = 5, HALL_X1 = 17, HALL_Y = 1.6, GUD_X0 = -13, GUD_X1 = 1.5, GUD_Y = 1.8, TORANA_X = 20.5;
/** the golden Sun god on his pedestal (feet), deep in the sanctum, facing the door (east) */
export const SURYA: V3 = [-10.6, GUD_Y, 0];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_CATCH = wl(0, "catch"), T_SUNRISE0 = wl(0, "sunrise.");
export const T_MODHERA = wl(1, "modhera,"), T_KING1 = wl(1, "king"), T_BHIMA = wl(1, "bhima");
export const T_BUILDERS = wl(2, "builders"), T_SUNGOD = wl(2, "sun"), T_HIMSELF = wl(2, "himself.");
export const T_FINGER = wl(3, "finger"), T_OFF = wl(3, "off,"), T_KING3 = wl(3, "king"), T_DARK = wl(3, "dark");
export const T_LINE = wl(4, "line"), T_EAST = wl(4, "east.");
export const T_TANK = wl(5, "tank,"), T_SHRINES5 = wl(5, "shrines.");
export const T_HALL6 = wl(6, "hall"), T_PILLARS = wl(6, "pillars.");
export const T_DEEP = wl(7, "deep"), T_SHRINE7 = wl(7, "shrine.");
export const T_EQUINOX = wl(8, "equinox,"), T_RISES = wl(8, "rises"), T_LINE8 = wl(8, "line.");
export const T_RAYS = wl(9, "rays"), T_WATER = wl(9, "water,"), T_HALL9 = wl(9, "hall,"), T_LIGHT9 = wl(9, "light"), T_SHRINE9 = wl(9, "shrine.");
export const T_NOBODY = wl(10, "nobody"), T_BUT10 = wl(10, "but"), T_APPOINT = wl(10, "appointment.");
export const T_WOULD = wl(11, "would"), T_DAWN = wl(11, "dawn"), T_FOLLOW = wl(11, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (add_hold.py HOLD_AFTER = 7, between "...the shrine." and "On the equinox") */
export const T_HOLD0 = 21.46, T_HOLD1 = 22.46;

// ---------------- shots ----------------
export type Light = LightName;
/** sunEl / sunAz: WORLD sun (deg above the horizon, deg from east toward +z); the sun keeps its place across cuts */
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number; sunAz?: number; sunEl?: number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
type Cut = [number, Light, number, number?];
const CUTS: Cut[] = [
  [0, "dawn", 5, 9],                       // 1  hook (thumb_1): the builder, shocked, at the tank rim; the sun just up behind him over the water
  [F(1.3), "dawn", 4],                     // 2  close: the beam lands on the golden Sun god in the sanctum
  [A[1], "golden", 16, -30],               // 3  Modhera, 1000 years ago: King Bhima under his parasol before the temple, builders bow
  [A[2], "dawn", 6],                       // 4  inside the sanctum: the builder points at the Sun god
  [A[3], "golden", 12, -26],               // 5  "One finger off...": the builder sighting along the cord, sweating; the king watching
  [A[4], "golden", 14, -26],               // 6  the cord and stakes along the axis, straight toward the east, high
  [A[5], "golden", 20, -36],               // 7  the giant stepped tank with its small shrines, high and wide
  [A[6], "golden", 16, -40],               // 8  the hall of carved pillars, garlands, the builder proud
  [A[7], "dawn", 6],                       // 9  deep inside: the shrine, lamps, the priest at prayer; the PLEASE SUBSCRIBE hold
  [A[8], "dawn", 0, 0],                    // 10 equinox: the sun rises right in line, seen through the torana from the hall
  [A[9], "dawn", 3],                       // 11 the rays cross the water, slip through the hall (high side view)
  [F(T_LIGHT9) - 3, "dawn", 3],            // 12 ...and light up the shrine
  [A[10], "dawn", 5],                      // 13 today: visitors at the fence, the beam still goes in
  [A[11], "dawn", 4, 11],                  // 14 the question: builder + king at the tank at sunrise (loops to frame 1)
];
export const SHOTS: ShotDef[] = CUTS.map(([a, l, el, az], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => "temple", tau: (t: number) => t, sunEl: el, sunAz: az ?? 4 }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 13: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the sun (world) ----------------
/** sun elevation (deg) of shot id at time t: line 8 rises from just below the horizon into the axis */
export const sunElAt = (id: number, t: number) => (id === 10 ? -1.2 + 5.2 * smooth(prog(t, LINE_T[8] - 0.1, T_LINE8 + 0.3)) : SHOTS[id - 1].sunEl ?? 8);
export const sunDirAt = (id: number, t: number): V3 => {
  const el = (Math.max(sunElAt(id, t), 1.2) * Math.PI) / 180, az = ((SHOTS[id - 1].sunAz ?? 4) * Math.PI) / 180;
  return [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
};
/** the sun beam: how far west (x) the light has reached along the axis (52 = still on the far tank rim .. -11 = on the Sun god);
 *  0 strength before sunrise */
export const beamAt = (id: number, t: number): { x: number; k: number } => {
  if (id === 1 || id === 2 || id === 12 || id === 13 || id === 14) return { x: -11.2, k: id === 13 ? 0.75 : 1 };
  if (id === 10) return { x: 52 - 30 * smooth(prog(t, T_RISES, LINE_T[9])), k: smooth(prog(t, T_RISES - 0.4, T_RISES + 0.6)) };
  if (id === 11) { // keyed to the words: the far rim on "rays", across the water by "water,", through the hall by "hall,", the shrine on "light"
    const K: [number, number][] = [[LINE_T[9], 60], [T_RAYS, 54], [T_WATER + 0.24, 24], [T_HALL9 + 0.2, 4.5], [T_LIGHT9 + 0.1, -11.2]];
    let x = K[0][1]; for (let i = 1; i < K.length; i++) if (t >= K[i - 1][0]) x = K[i - 1][1] + (K[i][1] - K[i - 1][1]) * smooth(prog(t, K[i - 1][0], K[i][0]));
    return { x, k: 1 }; }
  return { x: 60, k: 0 };
};

// ---------------- people + places ----------------
const T = (f: number) => f / FPS;
/** a point beside a subject as seen by a camera on bearing az (0 = camera on +z, PI/2 = camera on +x): dx metres to screen
 *  right, dz metres toward the camera (9:16 is narrow: two people fit side by side only about 1.1 m apart at knees-up) */
const rel = (b: V3, az: number, dx: number, dz = 0): V3 => [b[0] + Math.cos(az) * dx + Math.sin(az) * dz, b[1], b[2] - Math.sin(az) * dx + Math.cos(az) * dz];
const EA = Math.PI / 2;
/** shot subjects (bases) and bearings, shared with CAMS */
export const BASE = {
  fore: at("temple", 26.4, 0, 10.2), foreAz: 0.62,
  cord: at("temple", 24.6, 0, -0.4), cordAz: EA + 0.18,
  hold: at("temple", -3.2, GUD_Y, 0.4), holdAz: -EA - 0.2,
  tour: at("temple", 29.2, 0, 18.6), tourAz: 0.55,
  q: at("temple", 22.8, 0, 0.3), qAz: -EA - 0.22,
};
export const P = {
  heroRim: at("temple", 22.9, 0, 0.9),          // hook: on the paving just west of the tank rim
  kingFore: rel(BASE.fore, BASE.foreAz, 0.05, -0.5), b1Fore: rel(BASE.fore, BASE.foreAz, -0.6, -0.1), b2Fore: rel(BASE.fore, BASE.foreAz, -0.4, -2.4), heroFore: rel(BASE.fore, BASE.foreAz, 0.52, 0.2),
  heroSan: at("temple", -4.6, GUD_Y, -1.2), b1San: at("temple", -7.2, GUD_Y, 0.9),
  heroCord: rel(BASE.cord, BASE.cordAz, -0.34, 0.2), kingCord: rel(BASE.cord, BASE.cordAz, 0.45, -0.5),
  heroEast: at("temple", 57.6, 0, 1.4), b1East: at("temple", 55.2, 0, -1.6),
  heroTank: at("temple", 50.2, 0, 21.0),
  heroHall: at("temple", 19.2, 0, 4.2),
  priest: at("temple", -6.6, GUD_Y, 1.4), heroHold: rel(BASE.hold, BASE.holdAz, -0.55, 0.4), board: rel(BASE.hold, BASE.holdAz, 0.42, -1.3),
  heroEq: at("temple", 14.4, HALL_Y, -0.6), kingEq: at("temple", 14.6, HALL_Y, 0.62),
  heroLit: at("temple", -4.6, GUD_Y, -0.72), kingLit: at("temple", -4.4, GUD_Y, 0.74),
  tour0: rel(BASE.tour, BASE.tourAz, -0.62, -0.3), tour1: BASE.tour, tour2: rel(BASE.tour, BASE.tourAz, 0.62, -0.5),
  heroQ: rel(BASE.q, BASE.qAz, -0.46, 0.1), kingQ: rel(BASE.q, BASE.qAz, 0.48, -0.4),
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
/** hold creep: exp(-rate * frames) distance factor, plus a punch of `punch` /f over n frames from f0 */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0); rate *= 1.5; punch *= 1.5; // stronger pushes (zoom pass)
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** pull-back reveal: starts ~28 % closer and eases out to the framed distance over `n` frames from the shot start */
const reveal = (f: number, f0: number, n = 50) => 0.72 + 0.28 * smooth((f - f0) / n);
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a camera around a standing person at p: distance d, bearing az (0 = from +z, PI/2 = from +x), frame-centre height cy and eye
 *  height eh above the soles, the person at screen x (-1 left .. 1 right) */
const near = (p: V3, d: number, az: number, fov: number, x: number, cy: number, eh: number, k: number, roll = 0): Shot => {
  const a = az + Math.atan(x * 0.5625 * Math.tan((fov * Math.PI) / 360));
  const c = [p[0] + Math.sin(az) * d * k, p[1] + cy + (eh - cy) * k, p[2] + Math.cos(az) * d * k] as V3;
  return { pos: c, look: [c[0] - Math.sin(a) * d * k, p[1] + cy, c[2] - Math.cos(a) * d * k], fov, roll };
};
/** knees-up / full framing: soles at screen height `feet` (0 top .. 1 bottom; > 1 = below the frame), eye `eh` m above the frame centre */
const wide = (p: V3, d: number, az: number, fov: number, x: number, k = 1, roll = 0, feet = 0.66, eh = 0.4): Shot => {
  const H = 2 * d * Math.tan((fov * Math.PI) / 360), cy = (feet - 0.5) * H;
  return near(p, d, az, fov, x, cy, cy + eh, k, roll);
};
/** knees-up framing by frame height: H m of the subject's plane fill the frame height, `bottom` m above the soles at the frame's
 *  bottom edge (so a 2.05 m figure's head top sits at (H + bottom - 2.05) / H from the top) */
const kn = (p: V3, H: number, bottom: number, az: number, fov: number, x: number, k = 1, roll = 0, eh = 0.1): Shot =>
  wide(p, H / (2 * Math.tan((fov * Math.PI) / 360)), az, fov, x, k, roll, 1 + bottom / H, eh);
const S = SHOTS.map((s) => s.a);
const W = (x: number, y: number, z: number) => at("temple", x, y, z);
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const E = Math.PI / 2; // bearing: camera east of the subject
const CAMS: Record<number, Key[]> = {
  // 1 hook (thumb_1): the builder knees-up, west of the tank, the camera west of him looking east into the sunrise; slow push out
  1: [{ f: 0, s: (f) => kn(P.heroRim, 3.0 * (1 + 0.003 * f), -0.55, -E + 0.02, 40, -0.3, 1, 0.02, 0.25) }],
  // 2 close on the golden Sun god as the beam hits it (from inside the door)
  2: [{ f: S[1], s: (f) => dolly(W(-4.2, 3.6, 1.6), W(-10.6, 4.0, 0), pushK(f, S[1], 0.004, 0.008, 30), { fov: 38, roll: -0.03 }) }],
  // 3 King Bhima before the temple: knees-up group, the spire and hall behind; push on "King"
  3: [{ f: S[2], s: (f) => kn(BASE.fore, 4.6, -0.95, BASE.foreAz, 42, 0.0, pushK(f, S[2], 0.0015) * pushK(f, F(T_KING1) - 4, 0, 0.003, 26), 0.02) }],
  // 4 the sanctum: the builder points at the Sun god, B1 bows; camera inside near the door
  4: [{ f: S[3], s: (f) => dolly(W(-0.6, 3.3, -3.4), W(-8.2, 2.6, 0.3), pushK(f, S[3], 0.002) * pushK(f, F(T_SUNGOD) - 4, 0, 0.007, 28), { fov: 50, roll: 0.03 }) }],
  // 5 "One finger off": the builder sighting along the cord (left), the king (right); from the east over the tank rim side
  5: [{ f: S[4], s: (f) => kn(BASE.cord, 3.7, -0.8, BASE.cordAz, 42, 0.0, pushK(f, S[4], 0.0025, 0.006, 30), -0.03) },
      { f: F(T_DARK) - 6, dur: 20, s: (f) => kn(BASE.cord, 3.2, -0.6, BASE.cordAz - 0.05, 40, 0.05, pushK(f, F(T_DARK) - 6, 0.002), 0.03) }],
  // 6 the cord and stakes straight toward the east: high over the builder's shoulder down the axis to the temple
  6: [{ f: S[5], s: (f) => kn(P.heroEast, 3.6 * pushK(f, S[5], 0.0015), -0.3, E - 0.3, 44, 0.12, 1, -0.02, 0.9) }],
  // 7 the stepped tank: high and wide over a corner; the builder small-medium at the rim presenting it
  7: [{ f: S[6], s: (f) => dolly(W(57.5 - 0.02 * (f - S[6]), 12.5, 31), W(38, -4, 2), pushK(f, S[6], 0.0018) * reveal(f, S[6]), { fov: 50, roll: 0.02 }) }],
  // 8 the hall of carved pillars (garlands), the builder proud in front; low, pushing in
  8: [{ f: S[7], s: (f) => kn(P.heroHall, 4.2, -0.8, 0.93, 46, 0.32, pushK(f, S[7], 0.003) * pushK(f, F(T_PILLARS) - 6, 0, 0.005, 25), -0.03, 0.2) }],
  // 9 deep inside: the shrine, the priest at prayer; the hold: the builder with the PLEASE SUBSCRIBE board
  9: [{ f: S[8], s: (f) => dolly(W(0.2, 3.0, 3.0), W(-9.0, 2.9, -0.6), pushK(f, S[8], 0.0025), { fov: 50, roll: 0.02 }) },
      { f: F(T_HOLD0) - 2, cut: true, s: (f) => kn(BASE.hold, 3.8, -0.6, BASE.holdAz, 46, 0.0, pushK(f, F(T_HOLD0), 0.0012), 0) }],
  // 10 equinox: in the hall looking east through the torana; the sun rises right in line between the builder and the king
  10: [{ f: S[9], s: (f) => ({ pos: W(7.0 + 0.008 * (f - S[9]), HALL_Y + 1.25, 0.0), look: W(40, HALL_Y + 0.6, 0), fov: 40 - 5 * smooth((f - F(T_RISES) + 4) / 40) }) }],
  // 11 the beam: high side view from the south-east, water -> hall -> shrine
  11: [{ f: S[10], s: (f) => dolly(W(74 - 0.03 * (f - S[10]), 30, 13), W(12, -2, -1), pushK(f, S[10], 0.0012) * reveal(f, S[10]), { fov: 48, roll: 0.0 }) }],
  // 12 ...and light up the shrine: the beam on the Sun god, the builder and the king amazed at either side
  12: [{ f: S[11], s: (f) => dolly(W(2.6, 3.1, -0.3), W(-9.0, 2.3, 0.1), pushK(f, S[11], 0.002, 0.004, 25), { fov: 46, roll: -0.02 }) }],
  // 13 today: visitors at the fence, the temple beyond; glide on "But" toward the beam going in
  13: [{ f: S[12], s: (f) => kn(BASE.tour, 4.4, -0.8, BASE.tourAz, 46, 0.0, pushK(f, S[12], 0.002) * reveal(f, S[12]), 0.02) },
       { f: F(T_BUT10) - 4, dur: 30, s: (f) => dolly(W(34, 6.5, 24), W(8, 2.5, 0), pushK(f, F(T_BUT10) - 4, 0.0025), { fov: 44, roll: 0 }) }],
  // 14 the question: builder + king at the tank rim at sunrise (the hook angle again)
  14: [{ f: S[13], s: (f) => kn(BASE.q, 3.9, -0.9, BASE.qAz, 42, 0.0, pushK(f, S[13], 0.0008), -0.02) }],
};

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.4], [T_OFF, 0.45], [T_DARK, 0.5], [T_HOLD1 - 0.05, 0.4], [T_SHRINE9, 0.35]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const a = kickAt(T(f));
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
  { f: 0, cInf: 8, focus: () => up(P.heroRim, 1.5) },
  { f: S[1], cInf: 6, focus: () => up(SURYA, 1.6) },
  { f: S[2], cInf: 6, focus: () => up(P.kingFore, 1.5) },
  { f: S[3], cInf: 5, focus: () => up(P.heroSan, 1.5) },
  { f: S[4], cInf: 8, focus: () => up(P.heroCord, 1.5) },
  { f: S[5], cInf: 3 },
  { f: S[6], cInf: 3 },
  { f: S[7], cInf: 5, focus: () => up(P.heroHall, 1.5) },
  { f: S[8], cInf: 5, focus: () => up(P.priest, 1.4) },
  { f: F(T_HOLD0) - 2, cInf: 6, focus: () => up(P.heroHold, 1.5) },
  { f: S[9], cInf: 5, focus: () => up(P.heroEq, 1.5) },
  { f: S[10], cInf: 2 },
  { f: S[11], cInf: 2, focus: () => up(P.heroLit, 1.4) },
  { f: S[12], cInf: 5, focus: () => up(P.tour1, 1.4) },
  { f: S[13], cInf: 7, focus: () => up(P.heroQ, 1.5) },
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
  { a: S[2], b: S[3], kind: "marigold", pos: W(30.2, 0, 15.6), s: 1 },
  { a: S[7], b: S[8], kind: "palm", pos: W(25.0, 0, 12.6), s: 0.9 },
  { a: S[12], b: S[13], kind: "marigold", pos: W(33.4, 0, 22.4), s: 1.1 },
];
