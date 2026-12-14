// Timeline of "She Was Left Alone on an Island for 18 Years" (Wikipedia, "Juana Maria"; NPS Channel Islands): San Nicolas Island
// off California; Nov 1835 the schooner Peor es Nada came to remove the remaining Nicoleno; a strong storm, the crew sailed for the
// mainland and left one woman behind; she lived alone until 1853 on shellfish and seal fat, in a hut partly built of whale bones,
// in a skirt / dress of greenish cormorant feathers; 1853, George Nidever's party (his man Carl Dittman) found human footprints and
// drying seal blubber on the beach; taken to Santa Barbara, almost nobody could understand her language; baptized Juana Maria;
// died seven weeks later (shown only as a candle at sunset).
//   shore   - the storm rocks: her flat rock, kelp, sea lions on the rocks, sea cliffs, the schooner at sea
//   hut     - the dunes: the whale-bone hut (ribs arched, brush + sealskin cover), her fire, the tally bone
//   beach   - the sand beach: tide-pool rocks with abalone, sea lions, the hunters' rowboat, footprints, the drying rack
//   mission - Santa Barbara: the adobe mission (bell tower, arches, red tiles), the courtyard, the candle ledge, the sea at sunset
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
export type SetName = "shore" | "hut" | "beach" | "mission";
/** set origins; the sea is at world y 0 everywhere, so a set's y offset lifts its ground above the sea */
export const SET_AT: Record<SetName, V3> = { shore: [0, 0, 0], hut: [600, 5, 0], beach: [0, 0, 600], mission: [600, 3, 600] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_WITHOUT = wl(0, "without"), T_NOBODY = wl(0, "nobody"), T_YEARS0 = wl(0, "years.");
export const T_NICOLAS = wl(1, "nicolas"), T_CALIF = wl(1, "california,"), T_1835 = wl(1, "eighteen"), T_SCHOONER = wl(1, "schooner"), T_PEOPLE = wl(1, "people");
export const T_STORM = wl(2, "storm"), T_PANICKED = wl(2, "panicked"), T_MAINLAND2 = wl(2, "mainland."), T_SHE2 = wl(2, "she"), T_BEHIND = wl(2, "behind.");
export const T_WAIT = wl(3, "wait..."), T_FORGOT = wl(3, "forgot"), T_ME = wl(3, "me?");
export const T_ALONE4 = wl(4, "alone,"), T_SHELLFISH = wl(4, "shellfish"), T_SEAL = wl(4, "seal");
export const T_HUT = wl(5, "hut,"), T_WHALE = wl(5, "whale");
export const T_SEWS = wl(6, "sews"), T_GREEN = wl(6, "green"), T_FEATHERS = wl(6, "feathers.");
export const T_1853 = wl(7, "eighteen"), T_THREE = wl(7, "three,"), T_HUNTERS = wl(7, "hunter's"), T_SPOTS = wl(7, "spots"), T_BEACH7 = wl(7, "beach."), T_HUMAN = wl(7, "human"), T_FOOT = wl(7, "footprints.");
export const T_FIND = wl(8, "find"), T_TAKE = wl(8, "take"), T_BUT8 = wl(8, "but"), T_NOBODY8 = wl(8, "nobody"), T_UNDERSTANDS = wl(8, "understands"), T_LANGUAGE = wl(8, "language.");
export const T_BAPTIZED = wl(9, "baptized"), T_JUANA = wl(9, "juana"), T_DIES = wl(9, "dies"), T_SEVEN = wl(9, "seven"), T_LATER = wl(9, "later.");
export const T_SURVIVE = wl(10, "survive"), T_ALONE10 = wl(10, "alone?"), T_FOLLOW = wl(10, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (add_hold.py HOLD_AFTER = 7: spliced between lines 7 and 8, cut = 26.667 s) */
export const T_HOLD0 = 26.667, T_HOLD1 = 27.667;
/** the wave that washes the sand message away as line 8 starts */
export const T_WASH = T_HOLD1 + 0.02;
/** lightning strikes (s): the second hook beat, then the storm on line 2 */
export const BOLTS = [2.95, T_STORM + 0.02, 10.6];

// ---------------- shots ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number; sunAz?: number; sunEl?: number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
type Cut = [number, SetName, Light, number?, number?];
const CUTS: Cut[] = [
  [0, "shore", "storm"],                     // 1  hook: she stands on the storm rocks reaching out, the schooner sails away
  [F(1.2), "shore", "storm"],                // 2  close: her face + reaching hand, the ship small in the rain beyond
  [F(2.9) - 2, "shore", "storm"],            // 3  second beat: lightning over the schooner, low behind her
  [A[1], "shore", "day", 150, 35],                    // 4  San Nicolas Island, 1835: cliffs, kelp, sea lions on the rocks (from the sea)
  [F(T_SCHOONER) - 4, "beach", "day"],       // 5  the schooner at anchor, the ship's boat rowing her people out; she on the beach
  [A[2], "shore", "storm"],                  // 6  the storm hits: the schooner pitching, the crew panicking on deck
  [F(T_SHE2) - 3, "shore", "storm"],         // 7  she is left behind: high wide, her small on the rocks, the ship leaving
  [A[3], "shore", "storm"],                  // 8  "Wait... they forgot me?": quiet close, the empty sea
  [A[4], "beach", "day"],                    // 9  shellfish + seal fat: tide pools, abalone, sea lions
  [A[5], "hut", "golden", 150, 30],          // 10 the whale-bone hut, smoke from her fire
  [A[6], "hut", "lamp"],                     // 11 sewing the feather dress by the fire, feathers drifting
  [A[7], "hut", "night"],                    // 12 time passes: sun + moon cycles, the tally bone reaches 18
  [F(T_HUNTERS) - 4, "beach", "day"],        // 13 1853: the hunters' rowboat lands
  [F(T_HUMAN) - 4, "beach", "day"],          // 14 human footprints, Dittman crouching, the seal blubber drying
  [F(T_HOLD0), "beach", "day"],              // 15 PLEASE SUBSCRIBE in the wet sand by the footprints (hold), a wave washes it away
  [F(28.3), "hut", "day"],                   // 16 they find her: the hunters at the hut, she calm in the feather dress
  [F(T_BUT8) - 2, "mission", "golden", 150, 24], // 17 Santa Barbara mission: nobody understands her
  [A[9], "mission", "golden", 150, 24],      // 18 baptized Juana Maria
  [F(wl(9, "she")) - 3, "mission", "golden", 0, 5], // 19 the candle at sunset
  [A[10], "shore", "golden", 0, 6],          // 20 the question: her on the rocks at sunset (loops to frame 1)
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l, az, el], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t, sunAz: az, sunEl: el }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 10: 8, 11: 8, 12: 8, 19: 10, 20: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- terrain (set-local heights; the sea is world y 0 = local -SET_AT.y) ----------------
const hn = (x: number, z: number) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
/** smooth value noise */
export const vnoise = (x: number, z: number) => {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hn(xi, zi), b = hn(xi + 1, zi), c = hn(xi, zi + 1), d = hn(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const sst = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
/** ground height (set-local) of each set */
export const groundH = (s: SetName, x: number, z: number): number => {
  const n = vnoise(x * 0.15, z * 0.15) - 0.5, n2 = vnoise(x * 0.6 + 7, z * 0.6 - 3) - 0.5;
  if (s === "shore") {
    // sea floor offshore, a rocky shelf round the origin, sea cliffs behind (z > 8) and a headland reaching out on the left
    const shelf = -2.5 + 2.6 * sst(-9, -2, z) + 0.6 * n2;
    const cliff = 26 * sst(9, 16, z + 3 * n) + 4 * n;
    const head = 24 * sst(-24, -34, x + 4 * n) * sst(-75, -40, z) + 3 * n;
    const head2 = 18 * sst(30, 42, x + 4 * n) * sst(-60, -30, z) + 3 * n;
    return Math.max(shelf, cliff, head, head2, -3);
  }
  if (s === "beach") {
    // sand rising from the sea (z -8) to the dunes (z 14+); a rocky point on the right (x 7..14) with tide pools; cliffs far left
    const sand = 0.11 * (z + 8) - 0.3 + 0.12 * n;
    const dune = 2.4 * sst(12, 22, z) + 1.5 * n;
    const cliffL = 22 * sst(-26, -36, x + 5 * n) + 4 * n;
    return Math.max(sand + dune, cliffL - 3);
  }
  if (s === "hut") {
    // the dune plateau (local 0 = 5 m above the sea), rolling, falling to the sea toward -z beyond 20 m
    return 0.6 * n + 0.25 * n2 - 7 * sst(-16, -34, z) + 1.5 * sst(12, 40, z) * (0.5 + n);
  }
  // mission: a flat courtyard (local 0 = 3 m above the sea) sloping down to the shore toward -z beyond 25 m, hills behind
  return 0.15 * n - 4.5 * sst(14, 34, z) + 10 * sst(-30, -70, z) * (0.6 + n);
};
/** a world point standing on the ground of set s at local (x, z) */
export const on = (s: SetName, x: number, z: number, dy = 0): V3 => at(s, x, groundH(s, x, z) + dy, z);

// ---------------- rocks (set-local [x, z, radius, top y]) - flat tops where somebody stands ----------------
export const HERO_ROCK: [number, number, number, number] = [0, 0, 2.3, 1.35];
export const ROCKS: Record<SetName, [number, number, number, number][]> = {
  shore: [HERO_ROCK, [3.4, -1.2, 1.4, 0.9], [-3.2, 1.0, 1.7, 1.1], [6.5, -6.5, 2.2, 1.0], [-6, -7, 1.8, 0.7], [11, -13, 2.6, 1.2], [-12, -4, 2.4, 1.6], [2, -11, 1.3, 0.5], [16, -4, 2.0, 1.4]],
  beach: [[9, -2, 2.4, 1.0], [12, 1.5, 2.0, 1.6], [7.5, 2.5, 1.5, 1.1], [14, -5, 2.6, 0.9], [-8, -9, 1.6, 0.6]],
  hut: [[-5, 3, 0.9, 0.7], [6, -2, 0.7, 0.5]],
  mission: [],
};
/** top of a rock as a world point */
export const rockTopY = (s: SetName, i: number) => { const r = ROCKS[s][i]; return s === "hut" || s === "mission" ? groundH(s, r[0], r[1]) + r[3] : r[3]; };
export const rockTop = (s: SetName, i: number, dx = 0, dz = 0): V3 => { const r = ROCKS[s][i]; return at(s, r[0] + dx, rockTopY(s, i), r[1] + dz); };

// ---------------- the sea (world space, a pure function of time + storm strength) ----------------
/** storm strength per shot (0 calm .. 1 storm) */
export const stormOf = (id: number) => (id <= 3 || (id >= 6 && id <= 7) ? 1 : id === 8 ? 0.55 : id === 20 ? 0.12 : 0.18);
const WAVES: [number, number, number, number][] = [ // [dir x, dir z, wavelength m, amplitude per storm unit]
  [0.2, 1, 34, 1.15], [-0.45, 0.9, 19, 0.55], [0.7, 0.7, 11, 0.3], [-0.9, 0.4, 6.5, 0.14], [0.1, -1, 4.2, 0.07],
];
export const seaH = (x: number, z: number, t: number, storm: number) => {
  let h = 0;
  for (const [dx, dz, L, a] of WAVES) { const k = (2 * Math.PI) / L, c = Math.sqrt(9.8 / k), l = Math.hypot(dx, dz); h += a * (0.12 + storm) * Math.sin(k * ((dx * x + dz * z) / l) + k * c * t * 0.8); }
  return h * (0.22 + 0.78 * smooth((Math.hypot(x, z) - 7) / 30)); // the rock shelf breaks the swell: no wave swallows her or the lens
};

// ---------------- the schooner (world pose) ----------------
export type ShipPose = { pos: V3; yaw: number; pitch: number; roll: number; sails: number };
/** the Peor es Nada: storm shots sail away to the south-west (-z), line 1 at anchor off the beach */
export const shipAt = (id: number, t: number): ShipPose | null => {
  let x = 0, z = 0, yaw = 0, sails = 1;
  const S = SET_AT;
  if (id <= 3 || id === 7) { const u = t; x = S.shore[0] + 14 + 1.4 * u; z = S.shore[2] - 52 - 4.2 * u; yaw = -2.2; }
  else if (id === 6) { const u = t - 8.7; x = S.shore[0] + 8 + 0.8 * u; z = S.shore[2] - 30 - 1.5 * u; yaw = -2.5; }
  else if (id === 4) { x = S.shore[0] - 8; z = S.shore[2] - 21; yaw = 2.2; sails = 0.2; }
  else if (id === 5) { x = S.beach[0] - 3; z = S.beach[2] - 46; yaw = 2.6; sails = 0.2; }
  else return null;
  const st = stormOf(id), y = seaH(x, z, t, st) * 0.8 + 1.7 * st; // freeboard: the swell must not wash over the deck
  const dzp = seaH(x + Math.cos(yaw) * 6, z - Math.sin(yaw) * 6, t, st) - seaH(x - Math.cos(yaw) * 6, z + Math.sin(yaw) * 6, t, st);
  const dxr = seaH(x + Math.sin(yaw) * 2, z + Math.cos(yaw) * 2, t, st) - seaH(x - Math.sin(yaw) * 2, z - Math.cos(yaw) * 2, t, st);
  return { pos: [x, y, z], yaw, pitch: Math.atan2(dzp, 12) * 0.9, roll: Math.atan2(dxr, 4) * 0.6 + (st > 0.5 ? 0.12 : 0), sails };
};
/** the ship's boat in line 1 (rowing out to the schooner) and the hunters' rowboat (line 7, landing on the beach) */
export const boatAt = (id: number, t: number): { pos: V3; yaw: number; roll: number; pitch: number } | null => {
  if (id === 5) { const u = prog(t, 6.9, 8.9); const x = SET_AT.beach[0] + 0.2 - 3 * u, z = SET_AT.beach[2] - 9 - 16 * u; return { pos: [x, seaH(x, z, t, 0.18) - 0.05, z], yaw: 1.75, roll: 0.05 * Math.sin(t * 2.2), pitch: 0.04 * Math.sin(t * 1.7) }; }
  if (id === 13) { const u = smooth(prog(t, F(T_HUNTERS) / FPS - 0.2, 25.4)); const x = SET_AT.beach[0] + 2.5, z = SET_AT.beach[2] - 16 + 11.2 * u; const sea = seaH(x, z, t, 0.18) - 0.05, g = groundH("beach", x - SET_AT.beach[0], z - SET_AT.beach[2]) + 0.25; return { pos: [x, Math.max(sea, g) + 0.4, z], yaw: -Math.PI / 2, roll: 0.05 * Math.sin(t * 2.2) * (1 - u), pitch: 0.05 * Math.sin(t * 1.7) * (1 - u) + 0.08 * u }; }
  if (id === 14 || id === 15) { const x = SET_AT.beach[0] + 2.5, z = SET_AT.beach[2] - 4.8, g = groundH("beach", 2.5, -4.8) + 0.25; return { pos: [x, g, z], yaw: -Math.PI / 2, roll: 0, pitch: 0.08 }; }
  return null;
};

// ---------------- set props (set-local) ----------------
/** the hut: centre, radius, the doorway faces +z (toward the camera side); fire pit in front */
export const HUT: V3 = [0, 0, -1.5], HUT_R = 2.0, FIRE: V3 = [1.6, 0, 1.4];
/** the tally bone: a tall whale rib stuck in the sand left of the hut */
export const TALLY: V3 = [-3.4, 0, 0.6];
/** the drying rack with seal blubber (beach) */
export const RACK: V3 = [-3.2, 0, 3.0];
/** the sand message + footprints (beach, wet sand) */
export const MSG: V3 = [-0.6, 0, -3.2];
export const PRINTS: V3[] = Array.from({ length: 9 }, (_, i) => [-3.4 + i * 0.62, 0, -1.2 - i * 0.2 + (i % 2 ? 0.18 : -0.18)] as V3);
/** the mission: the church front faces +z... the courtyard is in front of it */
export const CHURCH: V3 = [0, 0, -6], LEDGE: V3 = [-2.2, 1.05, 3.0];

// ---------------- story state ----------------
/** tally marks on the bone: 1 .. 18 over line 7's first beat */
export const tallyAt = (t: number) => Math.max(1, Math.min(18, Math.floor(1 + 17 * smooth(prog(t, LINE_T[7] - 0.05, T_THREE + 0.1)))));
/** the wash: 0 dry message .. 1 washed away; the foam front runs up the beach */
export const washAt = (t: number) => clamp01((t - T_WASH) / 0.55);
/** how far the swash front has come up the beach (m, from the waterline) */
export const swashAt = (id: number, t: number) => {
  if (id === 15) { const u = (t - T_WASH + 0.25) / 1.2; return u < 0 ? 0.6 + 0.4 * Math.sin(t * 2) : u < 0.45 ? 4.4 * Math.sin((u / 0.45) * Math.PI / 2) : 4.4 - 3.6 * smooth((u - 0.45) / 0.55); }
  return 1.0 + 0.8 * Math.sin(t * 1.3);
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
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

/** a camera around a standing person at p: distance d, bearing az (0 = from +z), eye height eh and frame-centre height cy above the
 *  soles, the person at screen x (-1 left .. 1 right) */
const near = (p: V3, d: number, az: number, fov: number, x: number, cy: number, eh: number, k: number, roll = 0): Shot => {
  const a = az + Math.atan(x * 0.5625 * Math.tan((fov * Math.PI) / 360));
  const c = [p[0] + Math.sin(az) * d * k, p[1] + cy + (eh - cy) * k, p[2] + Math.cos(az) * d * k] as V3;
  return { pos: c, look: [c[0] - Math.sin(a) * d * k, p[1] + cy, c[2] - Math.cos(a) * d * k], fov, roll };
};

// ---------------- people + places ----------------
export const Sh = (x: number, y: number, z: number) => at("shore", x, y, z);
export const Hu = (x: number, y: number, z: number) => at("hut", x, y, z);
export const Be = (x: number, y: number, z: number) => at("beach", x, y, z);
export const Mi = (x: number, y: number, z: number) => at("mission", x, y, z);
export const P = {
  // the hero on her rock (shore), on the tide-pool rock (beach), at the hut
  heroRock: rockTop("shore", 0, 0.3, 0.2), heroPool: rockTop("beach", 2, -0.2, 0), heroHut: on("hut", 1.0, 0.9), heroSew: on("hut", 0.6, 1.0),
  heroBeach5: on("beach", -1.5, 1.5), heroFind: on("hut", 0.2, 1.2),
  nidever: on("hut", 2.1, 2.4), dittman: on("hut", -1.2, 2.6),
  dittBeach: on("beach", 0.4, -1.4), nidBoat: on("beach", 3.4, -3.4),
  heroMis: on("mission", -0.6, -1.0), priest: on("mission", 0.9, -1.4), towns: on("mission", 2.0, -0.6), priestB: on("mission", 0.5, -1.8), heroB: on("mission", -0.5, -1.4),
};
const T = (f: number) => f / FPS;

/** a wide/full camera: the whole person, soles at screen height `feet` (0 top .. 1 bottom), eye `eh` m above the frame centre */
const wide = (p: V3, d: number, az: number, fov: number, x: number, k = 1, roll = 0, feet = 0.66, eh = 0.4): Shot => {
  const H = 2 * d * Math.tan((fov * Math.PI) / 360), cy = (feet - 0.5) * H;
  return near(p, d, az, fov, x, cy, cy + eh, k, roll);
};
const S = SHOTS.map((s) => s.a);
const hr = P.heroRock;
const CAMS: Record<number, Key[]> = {
  // 1 hook: wide on her rock (left), the whole schooner sailing into the storm (right)
  1: [{ f: 0, s: (f) => wide(hr, 8.5, -0.42 - 0.0012 * f, 56, 0.4, pushK(f, 0, 0.003), 0.03, 0.66, 0.6) }],
  // 2 medium: knees-up, pleading, the ship small in the rain beyond
  2: [{ f: S[1], s: (f) => wide(hr, 5.6, 0.25, 44, -0.15, pushK(f, S[1], 0.003, 0.006, 25), -0.04, 0.8, 0.2) }],
  // 3 second beat: low and wide, lightning over the ship on the left
  3: [{ f: S[2], s: (f) => wide(hr, 9.5, -0.6 + 0.002 * (f - S[2]), 52, 0.4, pushK(f, S[2], 0.003), 0.05, 0.64, -1.0) }],
  // 4 San Nicolas Island from the sea: the cliffs, the rocks with sea lions, the anchored schooner on the right
  4: [{ f: S[3], s: (f) => dolly(Sh(-10 + 0.04 * (f - S[3]), 9, -66), Sh(2, 12, 6), pushK(f, S[3], 0.002), { fov: 54, roll: -0.02 }) }],
  // 5 the beach, wide: she watches the ship's boat row her people out to the schooner
  5: [{ f: S[4], s: (f) => wide(P.heroBeach5, 8, 0.3 + 0.001 * (f - S[4]), 50, -0.5, pushK(f, S[4], 0.002), 0.025, 0.66, 0.8) }],
  // 6 the crew panicking at the rail, the whole ship pitching
  6: [{ f: S[5], s: (f) => { const sp = shipAt(6, T(f))!.pos, a = -2.5 + 0.25, d = 11.5 * pushK(f, S[5], 0.002, 0.003, 25); return dolly([sp[0] + Math.sin(a) * d, sp[1] + 4.5, sp[2] + Math.cos(a) * d], [sp[0] + Math.sin(-2.5) * 2.2, sp[1] + 1.5, sp[2] + Math.cos(-2.5) * 2.2], 1, { fov: 46, roll: -0.05 }); } }],
  // 7 she is left behind: high and wide over the rocks, her small, the ship small in the rain
  7: [{ f: S[6], s: (f) => dolly(Sh(4.6 - 0.008 * (f - S[6]), 7.5, 11.5), Sh(-0.9, 0.7, -3), pushK(f, S[6], 0.0025), { fov: 50, roll: 0.03 }) }],
  // 8 CLOSE-UP 1/3 "Wait... they forgot me?": quiet close from the sea side
  8: [{ f: S[7], s: (f) => near(hr, 2.6, Math.PI - 0.5, 40, 0.18, 1.3, 1.5, pushK(f, S[7], 0.004)) }],
  // 9 tide pools, medium-wide: the abalone in her hand, rocks + sea lions
  9: [{ f: S[8], s: (f) => wide(P.heroPool, 7.5, 0.5 + 0.001 * (f - S[8]), 48, -0.25, pushK(f, S[8], 0.0025), -0.03, 0.68, 0.6) }],
  // 10 the hut: low across the dune scrub to the whale-bone hut, smoke going up, push on "whale"
  10: [{ f: S[9], s: (f) => dolly(Hu(6.5 - 0.012 * (f - S[9]), 1.6, 10.5), Hu(0.6, 1.5, -1.0), pushK(f, S[9], 0.002) * pushK(f, F(T_WHALE) - 6, 0, 0.004, 25), { fov: 50, roll: 0.02 }) }],
  // 11 medium: sewing by the fire, the hut behind
  11: [{ f: S[10], s: (f) => wide(P.heroSew, 5.2, 0.45 - 0.001 * (f - S[10]), 46, 0.1, pushK(f, S[10], 0.003), -0.03, 0.78, 0.3) }],
  // 12 time passes: wide, her beside the tally bone and the hut
  12: [{ f: S[11], s: (f) => wide(on("hut", -2.45, 1.0), 7.5, 0.2 + 0.001 * (f - S[11]), 50, 0.25, pushK(f, S[11], 0.003), 0.03, 0.66, 0.6) }],
  // 13 1853: the hunters' rowboat, tracked in, the beach ahead
  13: [{ f: S[12], s: (f) => { const b = boatAt(13, T(f))!.pos; return dolly([b[0] - 4.5, b[1] + 2.6, b[2] + 8.5], [b[0], b[1] + 0.1, b[2]], pushK(f, S[12], 0.002), { fov: 44, roll: -0.03 }); } }],
  // 14 CLOSE-UP 2/3 (on the discovery): the footprints big in the foreground, Dittman crouching at them
  14: [{ f: S[13], s: (f) => dolly(Be(-2.6 + 0.004 * (f - S[13]), 2.0, 0.6), Be(0.0, 0.6, -1.9), pushK(f, S[13], 0.003, 0.006, 25), { fov: 48, roll: 0.03 }) }],
  // 15 the sand message (the hold), nearly still, then the wave washes it away
  15: [{ f: S[14], s: (f) => dolly(Be(-0.6, 2.3, 0.6), Be(-0.6, -0.2, -2.7), pushK(f, S[14], 0.0012), { fov: 50 }) }],
  // 16 they find her: wide, the hut, the hunters either side
  16: [{ f: S[15], s: (f) => wide(on("hut", 0.3, 1.6), 8.5, 0.1 - 0.001 * (f - S[15]), 50, 0.0, pushK(f, S[15], 0.002), 0.02, 0.68, 0.7) }],
  // 17 the mission courtyard, medium-wide: she speaks, nobody understands
  17: [{ f: S[16], s: (f) => wide(on("mission", -0.2, -1.0), 6.5, 0.1, 50, -0.05, pushK(f, S[16], 0.003, 0.005, 25), -0.03, 0.72, 0.3) }],
  // 18 baptized: wide and low, the church front and the bell tower above them
  18: [{ f: S[17], s: (f) => dolly(Mi(1.6 + 0.006 * (f - S[17]), 1.6, 20.5), Mi(2.4, -0.6, 3), pushK(f, S[17], 0.0015), { fov: 62, roll: 0.02 }) }],
  // 19 the candle on the courtyard wall at sunset, the mourners behind it, the church beyond
  19: [{ f: S[18], s: (f) => dolly(Mi(-2.0 + 0.0015 * (f - S[18]), 2.6, 7.6), Mi(-2.2, 0.9, 1.0), pushK(f, S[18], 0.0025), { fov: 48, roll: 0.0 }) }],
  // 20 the question: wide on her rock at sunset (loops to frame 1)
  20: [{ f: S[19], s: (f) => wide(hr, 7.5, -0.15 + 0.001 * (f - S[19]), 48, -0.2, pushK(f, S[19], 0.0012), -0.02, 0.68, 0.5) }],
};

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.4], [BOLTS[0], 0.7], [BOLTS[1], 0.6], [BOLTS[2], 0.4], [T_PANICKED, 0.3], [T_WASH + 0.15, 0.45], [T_FOOT, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** storm shots: the camera rides the swell a little */
const bob = (id: number, t: number) => (stormOf(id) > 0.5 ? [0.08 * Math.sin(t * 1.7), 0.12 * Math.sin(t * 1.1 + 0.6)] : [0, 0]);
export const camAt = (id: number, f: number): Cam => {
  const c0 = run(CAMS[id], f), [bx, by] = bob(id, T(f));
  const c: Cam = { ...c0, pos: [c0.pos[0] + bx, c0.pos[1] + by, c0.pos[2]], roll: c0.roll + bx * 0.1 };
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
  { f: 0, cInf: 5, focus: () => up(hr, 1.5) },
  { f: S[1], cInf: 9, focus: () => up(hr, 1.6) },
  { f: S[2], cInf: 5, focus: () => up(hr, 1.4) },
  { f: S[3], cInf: 3 },
  { f: S[4], cInf: 5, focus: () => up(P.heroBeach5, 1.4) },
  { f: S[5], cInf: 4 },
  { f: S[6], cInf: 4 },
  { f: S[7], cInf: 11, focus: () => up(hr, 1.6) },
  { f: S[8], cInf: 7, focus: () => up(P.heroPool, 1.2) },
  { f: S[9], cInf: 5, focus: () => Hu(0.6, 1.2, 0) },
  { f: S[10], cInf: 10, focus: () => up(P.heroSew, 0.9) },
  { f: S[11], cInf: 7, focus: () => up(on("hut", -2.45, 1.0), 1.4) },
  { f: S[12], cInf: 5, focus: (f) => up(boatAt(13, f / FPS)!.pos, 0.8) },
  { f: S[13], cInf: 8, focus: () => Be(0.0, 0.7, -1.6) },
  { f: S[14], cInf: 6, focus: () => Be(-0.6, 0.0, -3.4) },
  { f: S[15], cInf: 7, focus: () => up(on("hut", 0.3, 2.0), 1.45) },
  { f: S[16], cInf: 8, focus: () => up(on("mission", -0.2, -0.2), 1.45) },
  { f: S[17], cInf: 6, focus: () => up(on("mission", 2.0, 14.5), 1.5) },
  { f: S[18], cInf: 5, focus: () => Mi(LEDGE[0], LEDGE[1] + 0.25, LEDGE[2]) },
  { f: S[19], cInf: 5, focus: () => up(hr, 1.5) },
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
  { a: S[9], b: S[10], kind: "scrub", pos: Hu(3.9, -0.3, 5.2), s: 0.55 },
  { a: S[12], b: S[13], kind: "kelp", pos: Be(-2.6, 0, 1.6), s: 1 },
  { a: S[16], b: S[17], kind: "agave", pos: Mi(2.6, 0, 2.6), s: 1 },
];
