// Timeline of "The Eggnog That Started a Riot at West Point" (West Point, Christmas Eve 1826; Wikipedia "Eggnog riot").
// Shots are cut on the voice (timing.ts); a line may hold several shots. Camera grammar from the planes / drydock shorts:
// smootherstep glides, hold creep (pushK), punch pushes on key words, flip-sign kicks on impacts, small rolls, DOF per beat.
//   hall  - the North Barracks room by lamplight: punch table + the giant eggnog bowl, fireplace, door to the dark corridor
//           (back wall), two windows on the right wall (one is smashed at 4 am), bunks, musket rack, garland, a wall clock
//   river - the Hudson at night: West Point bank (x < -30) with the stone barracks, the boat landing, cliffs and pines in snow;
//           the river (y 0); the far bank (x > 70) with the tavern and its jetty. Also the parade ground by day (line 7)
//   court - the court-martial room by day: long table with green cloth, three officers, the accused, the door (banner + Davis)
// Every story prop is a pure function of (shot, time) below: windowBroken, banner, boatPose, clockAt.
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
export type SetName = "hall" | "river" | "court";
export const SET_AT: Record<SetName, V3> = { hall: [0, 0, 0], river: [0, 0, 1400], court: [1400, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_WHISKEY0 = wl(0, "whiskey"), T_EGGNOG0 = wl(0, "eggnog.");
export const T_WEST = wl(1, "west"), T_ALCOHOL = wl(1, "alcohol"), T_BANNED = wl(1, "banned,"), T_PLAIN = wl(1, "plain.");
export const T_REFUSE = wl(2, "refuse."), T_GUARD = wl(2, "guard"), T_ROW = wl(2, "row"), T_RIVER = wl(2, "river.");
export const T_COME = wl(3, "come"), T_GALLONS = wl(3, "gallons"), T_WHISKEY3 = wl(3, "whiskey."), T_ANOTHER = wl(3, "another"), T_RUM = wl(3, "rum.");
export const T_IS4 = wl(4, "is"), T_EGGNOG4 = wl(4, "eggnog,"), T_ROCKET = wl(4, "rocket"), T_FUEL = wl(4, "fuel?");
export const T_XMAS = wl(5, "christmas"), T_NORTH = wl(5, "north"), T_PARTY5 = wl(5, "party"), T_QUIETLY = wl(5, "quietly.");
export const T_FOUR = wl(6, "four"), T_YELLING = wl(6, "yelling,"), T_SMASHING = wl(6, "smashing"), T_WINDOWS = wl(6, "windows,"), T_CHASING = wl(6, "chasing"), T_OFFICERS = wl(6, "officers.");
export const T_SEVENTY = wl(7, "seventy"), T_BLAMED = wl(7, "blamed."), T_TWENTY = wl(7, "twenty"), T_COURT = wl(7, "court-martial.");
export const T_AND8 = wl(8, "and"), T_NEVER = wl(8, "never"), T_CHARGED = wl(8, "charged:"), T_JEFF = wl(8, "jefferson"), T_DAVIS = wl(8, "davis,"), T_FUTURE = wl(8, "future"), T_PRES = wl(8, "president.");
export const T_LESSON = wl(9, "lesson"), T_NEVER9 = wl(9, "never"), T_EGG = wl(9, "egg");
export const T_WOULD = wl(10, "would"), T_PARTY10 = wl(10, "party?"), T_FOLLOW = wl(10, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (spliced into the voice between lines 7 and 8) */
export const T_HOLD0 = 26.38, T_HOLD1 = 27.38;
/** the window is hit just before "windows" */
export const T_HIT = T_WINDOWS + 0.04;

// ---------------- shots (several per line) ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** hook: close on the pour before "whiskey" */
export const F_HOOK_B = F(T_WHISKEY0) - 6;
/** line 7 -> the door angle for the hold (banner up), which runs on through line 8 (banner drops, Davis) */
export const F_HOLDCAM = F(T_COURT) + 6;
export const T_BANNER_UP = T_HOLD0 - 0.55, T_DROP = LINE_T[8] - 0.12;
const CUTS: [number, SetName, Light][] = [
  [0, "hall", "lamp"],                        // 1  hook: the pour, the lookout, the officer in the doorway
  [A[1], "river", "night"],                   // 2  West Point 1826 by night: barracks over the Hudson
  [F(T_ALCOHOL) - 4, "river", "night"],       // 3  an officer nails up NO SPIRITS
  [A[2], "hall", "lamp"],                     // 4  three cadets refuse the plain eggnog
  [F(T_GUARD) - 4, "river", "night"],         // 5  the guard waves them off; the boat crosses
  [A[3], "river", "night"],                   // 6  the tavern jetty: two gallons of whiskey
  [F(T_ANOTHER) - 3, "river", "night"],       // 7  another climbs in a window with rum
  [A[4], "hall", "lamp"],                     // 8  "Is this eggnog, or rocket fuel?"
  [A[5], "hall", "lamp"],                     // 9  the party starts quietly
  [A[6], "hall", "lamp"],                     // 10 four in the morning: yelling
  [F(T_SMASHING) - 3, "hall", "lamp"],        // 11 smashing windows
  [F(T_CHASING) - 3, "hall", "lamp"],         // 12 chasing officers
  [A[7], "river", "day"],                     // 13 seventy cadets blamed (parade in the snow)
  [F(T_TWENTY) - 3, "court", "day"],          // 14 twenty face a court-martial
  [F_HOLDCAM, "court", "day"],                // 15 PLEASE SUBSCRIBE banner at the door -> drops -> Jefferson Davis
  [A[9], "hall", "day"],                      // 16 lesson learned: the morning after
  [A[10], "hall", "lamp"],                    // 17 would you have joined the party?
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 13: 8, 16: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- geometry constants (set-local metres) ----------------
/** hall: table top, the bowl (centre on the table), the eggnog surface */
export const TABLE_Y = 0.84, BOWL_R = 0.56, BOWL_Y = TABLE_Y + 0.14, NOG_Y = TABLE_Y + 0.44;
export const HALL = { x0: -7, x1: 7, z0: -6, z1: 6, h: 3.9 };
export const DOOR_X = -3.6, FIRE_X = 2.9, WIN_Z = [-2.6, 1.6], WIN_Y0 = 1.0, WIN_Y1 = 2.5;
/** river: water y 0, banks at y BANK */
export const BANK = 1.2, WEST_X = -30, EAST_X = 70;
/** court: table, door on the right wall */
export const CT_TABLE_Y = 0.8, CT_DOOR_Z = 1.6, CT_X1 = 6;

// ---------------- story state: pure functions of (shot, time) ----------------
/** the hit window pane is broken from the hit on (and still broken the morning after) */
export const windowBroken = (id: number, t: number) => (id === 11 && t >= T_HIT) || id === 12 || id === 16;
/** the PLEASE SUBSCRIBE banner: raised (0..1) before the hold; dropped (seconds since let go) at line 8 */
export const banner = (t: number) => ({ up: smooth(prog(t, T_BANNER_UP, T_BANNER_UP + 0.4)), drop: Math.max(0, t - T_DROP) });
/** the rowboat (river-local): position, heading (yaw, bow toward +x = 0), oar phase */
export type BoatPose = { x: number; z: number; yaw: number; row: number; on: boolean };
export const boatPose = (id: number, t: number): BoatPose => {
  if (id === 5) { const t0 = SHOTS[4].a / FPS, u = t - t0; return { x: WEST_X + 6.5 + 1.6 * u + 0.25 * u * u, z: 1.6 + 0.4 * u, yaw: -0.12, row: u * 1.1, on: true }; }
  if (id === 6) return { x: 63.4, z: 12.4, yaw: Math.PI, row: 0, on: true };
  return { x: WEST_X + 4.2, z: 3.4, yaw: 0.6, row: 0, on: id === 2 || id === 3 };
};
/** the wall clock: hours as a float (party ~ 11 pm, riot 4:00) */
export const clockAt = (id: number, t: number) => (id >= 10 && id <= 12 ? 4 + (t - T_FOUR) / 600 : id === 16 ? 7.25 : 11 + (t - 16) / 400);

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
export const Hl = (x: number, y: number, z: number) => at("hall", x, y, z);
export const Rv = (x: number, y: number, z: number) => at("river", x, y, z);
export const Ct = (x: number, y: number, z: number) => at("court", x, y, z);
export const P = {
  // hall
  hero: Hl(0.8, 0, -0.32), look: Hl(-4.35, 0, -5.2), officerDoor: Hl(DOOR_X + 0.2, 0, -5.0),
  refuse: [Hl(-0.85, 0, -1.0), Hl(0.0, 0, -1.15), Hl(0.85, 0, -1.0)] as V3[],
  taster: Hl(-0.45, 0, 0.75), tasterB: Hl(0.75, 0, -1.0),
  party: [Hl(-1.4, 0, -1.0), Hl(1.35, 0, -0.85), Hl(-2.3, 0, 0.9), Hl(2.2, 0, 1.0), Hl(0.1, 0, -1.25)] as V3[],
  davisParty: Hl(-3.2, 0, -3.6),
  rioters: [Hl(-0.95, 0.86, 0.32), Hl(0.45, 0, -1.4), Hl(-0.1, 0, -2.5), Hl(-1.9, 0, -2.4)] as V3[],
  smasher: Hl(6.0, 0, -1.9),
  chased: Hl(-1.0, 0, 2.0),
  hungover: Hl(-0.3, 0, 1.3),
  // river (West Point bank, the landing, the far bank)
  noticeOff: Rv(-53.5, BANK, -16.8), guard: Rv(-27.2, 0.62, 0.0), keeper: Rv(64.6, 0.62, 11.0), climber: Rv(-54.35, BANK + 0.62, -25.2),
  parade: Rv(-44.6, BANK, -4.5),
  // court
  judges: [Ct(-1.25, 0.35, -2.95), Ct(0, 0.35, -3.05), Ct(1.25, 0.35, -2.95)] as V3[],
  accused: [Ct(-0.62, 0, 0.8), Ct(0.62, 0, 0.6)] as V3[],
  bannerMen: [Ct(CT_X1 - 0.75, 0, CT_DOOR_Z - 1.1), Ct(CT_X1 - 0.75, 0, CT_DOOR_Z + 1.1)] as V3[],
  davis: Ct(CT_X1 + 0.5, 0, CT_DOOR_Z),
};
const eye = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.3, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];

const S = SHOTS.map((s) => s.a);
const CAMS: Record<number, Key[]> = {
  // 1 hook: low across the punch table, the hero pours the jug into the giant bowl, the lookout hisses, the officer in the doorway;
  //   close on the pour before "whiskey"
  1: [{ f: 0, s: (f) => dolly(Hl(1.9 - 0.006 * f, 1.8, 3.2), Hl(-0.75, 1.1, -2.4), pushK(f, 0, 0.005), { fov: 44, roll: 0.035 }) },
      { f: F_HOOK_B, cut: true, s: (f) => dolly(Hl(0.6, 2.0, 2.3), Hl(0.3, 1.45, -0.5), pushK(f, F_HOOK_B, 0.004, 0.008, 25), { fov: 40, roll: -0.04 }) }],
  // 2 West Point by night: high over the Hudson toward the lit barracks and the cliffs, gliding in
  2: [{ f: S[1], s: (f) => dolly(Rv(8 - 0.05 * (f - S[1]), 16, 40), Rv(-58, 7, -16), pushK(f, S[1], 0.003), { fov: 46, roll: 0.03 }) }],
  // 3 NO SPIRITS: an officer nails the notice by the barracks door; punch on "plain"
  3: [{ f: S[2], s: (f) => dolly(Rv(-48.6, 2.9, -16.3), Rv(-55, 2.5, -17.35), pushK(f, S[2], 0.003, 0.008, 25), { fov: 42, roll: -0.03 }) }],
  // 4 three cadets refuse: low, close over the plain bowl
  4: [{ f: S[3], s: (f) => dolly(Hl(0.2, 2.25, 3.8), Hl(0.0, 1.25, -1.0), pushK(f, S[3], 0.0035, 0.007, 25), { fov: 44, roll: 0.03 }) }],
  // 5 the guard waves them off at the landing; on "row" the boat out on the dark river, oars splashing
  5: [{ f: S[4], s: (f) => dolly(Rv(-36, 2.7, 0.8), Rv(-20, 1.1, 0.8), pushK(f, S[4], 0.004), { fov: 40, roll: -0.03 }) },
      { f: F(T_ROW) - 4, cut: true, s: (f) => { const b = boatPose(5, f / FPS); return dolly(Rv(b.x + 6.5, 2.6, b.z - 7.0), Rv(b.x + 0.2, 0.7, b.z), pushK(f, F(T_ROW) - 4, 0.003), { fov: 42, roll: 0.04 }); } }],
  // 6 the tavern jetty: whiskey jugs handed down into the boat
  6: [{ f: S[5], s: (f) => dolly(Rv(56, 2.5, 14), Rv(75, 0.9, 9.3), pushK(f, S[5], 0.0035, 0.007, 30), { fov: 36, roll: 0.03 }) }],
  // 7 rum: a cadet climbs in at a lit barracks window
  7: [{ f: S[6], s: (f) => dolly(off(P.climber, 3.2, 0.4, 2.6), off(P.climber, -0.3, 1.25, -0.2), pushK(f, S[6], 0.004, 0.008, 25), { fov: 40, roll: -0.04 }) }],
  // 8 rocket fuel: close on the taster at the bowl, the fumes go up
  8: [{ f: S[7], s: (f) => dolly(Hl(-0.6, 1.85, 4.2), Hl(-0.1, 1.4, -0.2), pushK(f, S[7], 0.003, 0.008, 30), { fov: 40, roll: 0.03 }) }],
  // 9 the party starts quietly: high wide from the corner, the room full of grey coats, slow glide
  9: [{ f: S[8], s: (f) => dolly(Hl(5.6, 3.3, 5.0), Hl(-0.6, 0.9, -1.2), pushK(f, S[8], 0.0025), { fov: 52, roll: -0.03 }) }],
  // 10 four in the morning: low past the clock, a cadet yelling on the table
  10: [{ f: S[9], s: (f) => dolly(Hl(0.0, 2.0, 4.8), Hl(-0.7, 1.3, -2.0), pushK(f, S[9], 0.004, 0.009, 25), { fov: 50, roll: 0.05 }) }],
  // 11 smashing windows: on the right wall, glass flies
  11: [{ f: S[10], s: (f) => dolly(Hl(4.8, 1.9, 1.3), Hl(6.9, 1.4, -3.6), pushK(f, S[10], 0.004), { fov: 46, roll: -0.05 }) }],
  // 12 chasing officers: the officer in his nightcap runs at the lens, cadets after him
  12: [{ f: S[11], s: (f) => dolly(Hl(-0.9, 1.45, 6.2), Hl(-0.9, 1.3, 0.0), pushK(f, S[11], 0.005), { fov: 40, roll: 0.04 }) }],
  // 13 seventy cadets blamed: the long line on the parade ground in the snow, morning
  13: [{ f: S[12], s: (f) => dolly(Rv(-44.2, 2.4, 6.0), Rv(-47.6, 1.5, -14), pushK(f, S[12], 0.0035), { fov: 40, roll: 0.03 }) }],
  // 14 the court-martial: over the accused to the long table
  14: [{ f: S[13], s: (f) => dolly(Ct(0, 2.5, 5.4), Ct(0, 1.05, -2.4), pushK(f, S[13], 0.004, 0.007, 20), { fov: 44, roll: -0.03 }) }],
  // 15 the door: two cadets hold up PLEASE SUBSCRIBE; it drops and there stands Jefferson Davis; push in on his name
  15: [{ f: S[14], s: (f) => dolly(Ct(-1.6, 2.0, CT_DOOR_Z + 0.2), Ct(CT_X1, 1.6, CT_DOOR_Z), pushK(f, S[14], 0.0025), { fov: 44, roll: 0.02 }) },
       { f: F(T_JEFF) - 6, dur: 30, s: (f) => dolly(Ct(3.3, 1.9, CT_DOOR_Z + 0.9), eye(P.davis, 1.75), pushK(f, F(T_JEFF) - 6, 0.003, 0.006, 30), { fov: 38, roll: -0.03 }) }],
  // 16 lesson learned: the wrecked room the morning after, the ringleader holding his head
  16: [{ f: S[15], s: (f) => dolly(Hl(0.9, 1.75, 4.3), Hl(-0.2, 1.15, 0.0), pushK(f, S[15], 0.003, 0.007, 30), { fov: 42, roll: 0.03 }) }],
  // 17 would you have joined? the ringleader offers a mug over the bowl
  17: [{ f: S[16], s: (f) => dolly(Hl(0.9, 1.95, 3.2), Hl(0.55, 1.45, -0.3), pushK(f, S[16], 0.003), { fov: 40, roll: -0.02 }) }],
};

const KICKS: [number, number][] = [[T_HIT, 0.8], [T_REFUSE, 0.3], [T_FUEL, 0.5], [T_YELLING, 0.4], [T_DROP + 0.35, 0.35]];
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
const eyesOf = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.2, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: () => eyesOf(P.hero, 1.4) }, { f: F_HOOK_B, cInf: 11, focus: () => Hl(0.3, NOG_Y, 0) },
  { f: S[1], cInf: 4 },
  { f: S[2], cInf: 11, focus: () => eyesOf(P.noticeOff) },
  { f: S[3], cInf: 10, focus: () => eyesOf(P.refuse[1]) },
  { f: S[4], cInf: 8, focus: () => eyesOf(P.guard) }, { f: F(T_ROW) - 4, cInf: 7 },
  { f: S[5], cInf: 8, focus: () => Rv(63.4, 1.8, 12.4) },
  { f: S[6], cInf: 11, focus: () => eyesOf(P.climber) },
  { f: S[7], cInf: 12, focus: () => eyesOf(P.taster) },
  { f: S[8], cInf: 5 },
  { f: S[9], cInf: 8, focus: () => eyesOf(P.rioters[0], 2.4) },
  { f: S[10], cInf: 9, focus: () => eyesOf(P.smasher) },
  { f: S[11], cInf: 8 },
  { f: S[12], cInf: 3, focus: () => Rv(-46.5, 2.6, -6) },
  { f: S[13], cInf: 8, focus: () => eyesOf(P.judges[1]) },
  { f: S[14], cInf: 7 }, { f: F(T_JEFF) - 6, dur: 20, cInf: 12, focus: () => eyesOf(P.davis, 1.75) },
  { f: S[15], cInf: 10, focus: () => eyesOf(P.hungover) },
  { f: S[16], cInf: 11, focus: () => eyesOf(P.hero) },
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
  { a: S[1], b: S[2], kind: "pine", pos: Rv(2, 0, 30), s: 1.6 },
  { a: S[5], b: S[6], kind: "barrels", pos: Rv(EAST_X - 11.5, 0.62, 6.6), yaw: 0.4 },
  { a: S[8], b: S[9], kind: "mugs", pos: Hl(4.6, 0, 3.6), yaw: 0.3 },
  { a: S[12], b: S[13], kind: "pine", pos: Rv(-34.2, BANK, 2.2), s: 0.7 },
];

/** the boat's oars (boat-local: bow +x, rowlocks at x ROWLOCK_X, z +-0.72, y 0.55): sweep about y and lift about the oar axis
 *  from the row phase; the blade tip (river-local) for the splashes. A stroke: blade in the water for the first half */
export const ROWLOCK_X = [-0.4, 0.9], OAR_L = 2.9;
export const oarAngles = (row: number, i: number) => { const p = (row + i * 0.08) * Math.PI * 2; return { sweep: 0.55 * Math.sin(p), lift: 0.16 + 0.2 * Math.max(0, -Math.cos(p)) }; };
export const oarTip = (bp: BoatPose, i: number, side: 1 | -1): V3 => {
  const { sweep, lift } = oarAngles(bp.row, i), ax = Math.sin(sweep) * Math.cos(lift + 0.3), az = side * Math.cos(sweep) * Math.cos(lift + 0.3), ay = -Math.sin(lift + 0.3);
  const lx = ROWLOCK_X[i] + ax * OAR_L, lz = side * 0.72 + az * OAR_L, ly = 0.55 + ay * OAR_L, c = Math.cos(bp.yaw), s = Math.sin(bp.yaw);
  return [SET_AT.river[0] + bp.x + lx * c + lz * s, SET_AT.river[1] + Math.max(0, ly), SET_AT.river[2] + bp.z - lx * s + lz * c];
};
/** blade in the water: the first part of each stroke */
export const oarIn = (row: number, i: number) => { const p = ((row + i * 0.08) % 1 + 1) % 1; return { inW: p > 0.25 && p < 0.75, age: (p - 0.25) / 1.1 }; };
