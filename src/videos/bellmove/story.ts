// Timeline of "They Moved a Building Without Dropping a Call" (Indiana Historical Society blog, "Instead of moving mountains,
// they moved a building"): Indianapolis, Indiana Bell Telephone Co.; the 1929 plan was to demolish and rebuild; the architects
// Vonnegut, Bohn & Mueller proposed turning the building 90 degrees and moving it 100 feet west; 14 Oct - 15 Nov 1930 (31 days);
// the 11,000-ton building rode on rollers and jacks watched by 18 men at 15 inches an hour; staff inside could not tell it was
// moving; armored cables spliced with slack kept 500+ long-distance circuits working; it ended within 1/64 inch of the plan.
// Brand safety: no real logos; the building's sign says TELEPHONE CO.
//   street - downtown Indianapolis, 1930: the 8-storey stone-clad TELEPHONE CO. building on its timber crib + rollers (pose from
//            the move day D, a pure function of time), the empty lot to the west with the rails and chalk marks, poles and the
//            black cables looping into the building, a site shack with the big calendar + a street clock, the crowd and the policeman
//   board  - the boardroom (1929): long table, wood panels, the chalkboard (DEMOLISH?), the architect's blueprint on the table
//   crib   - under the building: timber cribbing, steel rails, rows of rollers, screw jacks, work lamps, the 18 men
//   inside - the office floor: desks, typewriters, candlestick phones, the switchboard wall, windows onto the street sliding by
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
export type SetName = "street" | "board" | "crib" | "inside";
export const SET_AT: Record<SetName, V3> = { street: [0, 0, 0], board: [1400, 0, 0], crib: [0, 0, 1400], inside: [1400, 0, 1400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_BUILDING0 = wl(0, "building"), T_WALKING = wl(0, "walking"), T_PEOPLE = wl(0, "people"), T_INSIDE0 = wl(0, "inside.");
export const T_PHONE1 = wl(1, "phone"), T_BIGGER = wl(1, "bigger");
export const T_KNOCK = wl(2, "knock"), T_DOWN2 = wl(2, "down"), T_AGAIN = wl(2, "again.");
export const T_ARCH = wl(3, "architects"), T_WHY = wl(3, "why"), T_MOVE3 = wl(3, "move");
export const T_MOVE4 = wl(4, "move"), T_GIANT = wl(4, "giant"), T_SKATE = wl(4, "skateboard?");
export const T_SLIDE = wl(5, "slide"), T_ROLLERS = wl(5, "rollers"), T_JACKS = wl(5, "jacks"), T_EIGHTEEN = wl(5, "eighteen"), T_WATCH = wl(5, "watch");
export const T_INCH6 = wl(6, "inch"), T_TURNS = wl(6, "turns"), T_NINETY = wl(6, "ninety"), T_SLIDES = wl(6, "slides"), T_WEST = wl(6, "west.");
export const T_FIFTEEN = wl(7, "fifteen"), T_SNAIL = wl(7, "snail"), T_WIN = wl(7, "win"), T_RACE = wl(7, "race.");
export const T_PHONES8 = wl(8, "phones"), T_STOP8 = wl(8, "stop."), T_CABLES = wl(8, "cables"), T_FIVE8 = wl(8, "five"), T_OPEN = wl(8, "open.");
export const T_INSIDE9 = wl(9, "inside"), T_TELL = wl(9, "tell"), T_MOVING = wl(9, "moving.");
export const T_MONTH = wl(10, "month"), T_STOPS = wl(10, "stops"), T_SIXTY = wl(10, "sixty-fourth"), T_PLAN = wl(10, "plan.");
export const T_WOULD = wl(11, "would"), T_FOLLOW = wl(11, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (spliced into the voice between lines 7 and 8: add_hold.py HOLD_AFTER = 7) */
export const T_HOLD0 = 25.703, T_HOLD1 = 26.703;
/** the painted bedsheet banner hangs on the building's south wall through line 7 and the hold; a gust tears it off at the end
 *  of the hold and it tumbles to the street as line 8 starts */
export const T_TEAR = T_HOLD1 - 0.12;

// ---------------- shots (several per line) ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
const CUTS: [number, SetName, Light][] = [
  [0, "street", "day"],                        // 1  hook: the building lifted on its crib mid-street, the crowd + policeman, the architect
  [F(T_BUILDING0) - 2, "street", "day"],       // 2  close: rollers + screw jack, a worker on the lever, grease sparks + dust
  [F(T_PEOPLE) - 5, "street", "day"],          // 3  a window: the operator keeps plugging calls as the street slides past
  [A[1], "street", "day"],                     // 4  1930: the building on its old spot, TELEPHONE CO., poles and wires
  [A[2], "board", "day"],                      // 5  the boardroom: DEMOLISH? on the chalkboard
  [A[3], "board", "day"],                      // 6  the architect unrolls the blueprint: turn it 90, roll it 100 ft west
  [A[4], "board", "day"],                      // 7  the skeptic: the giant skateboard thought bubble
  [A[5], "crib", "lamp"],                      // 8  under the building: rollers slid in, jacks turned
  [F(T_EIGHTEEN) - 4, "crib", "lamp"],         // 9  down the crib: 18 men, each watching a roller line
  [A[6], "street", "day"],                     // 10 high time-lapse: it turns and slides, the calendar + clock spin
  [A[7], "street", "day"],                     // 11 low: the snail race on the chalk line; the PLEASE SUBSCRIBE banner + hold
  [A[8], "street", "day"],                     // 12 the banner tumbles; the slack cables looping into the building
  [F(T_FIVE8) - 4, "inside", "day"],           // 13 the switchboard: operators plugging long-distance lines
  [A[9], "inside", "day"],                     // 14 the office: steady desk, the street sliding past the window
  [A[10], "street", "golden"],                 // 15 a month later: the last inches, the calendar at NOV 15, it stops
  [F(T_SIXTY) - 4, "street", "golden"],        // 16 close: the brass marker, the ruler: 1/64 inch
  [A[11], "street", "golden"],                 // 17 the question: workers wave from the windows
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 5: 8, 8: 8, 10: 8, 13: 8, 15: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the building (street-local metres) ----------------
/** footprint half sizes (x along the front, z deep), crib height, storey height, floors */
export const BW = 11, BD = 8, CRIB = 1.8, STOREY = 3.3, NF = 8;
export const FL = (i: number) => CRIB + i * STOREY;
export const BH = FL(NF);
/** front bays (x) and side bays (z), window sill / head above each floor */
export const BAYX = [-9, -6, -3, 0, 3, 6, 9], BAYZ = [-6, -3, 0, 3, 6], SILL = 0.95, HEAD = 2.75;
/** start centre (front face on z = C0z + BD, facing +z onto the street); 100 ft = 30.48 m west (-x) */
export const C0: V3 = [0, 0, -15.5];
export const SLIDE = -30.48, TURN_DAYS = 14, DAYS = 31;
/** the move day D (0 = 14 Oct, 31 = 15 Nov) as a pure function of time t: the hook shows it mid-turn, lines 1-5 are before the
 *  move, line 6 is the time-lapse, then it creeps (time-lapse look) and stops on "stops" */
const DK: [number, number][] = [
  [0, 6.0], [4.79, 6.7], [4.8, 0], [19.5, 0.5], [19.9, 0.8], [T_WEST + 0.2, 23.0], [T_HOLD1, 24.0], [33.6, 26.0], [T_MONTH, 27.0],
  [T_STOPS + 0.05, DAYS], [99, DAYS],
];
export const dayAt = (t: number) => {
  for (let i = 1; i < DK.length; i++) if (t < DK[i][0]) { const [t0, d0] = DK[i - 1], [t1, d1] = DK[i]; return d0 + (d1 - d0) * clamp01((t - t0) / (t1 - t0)); }
  return DAYS;
};
/** pose from the day: turn first (days 0-14), then the slide west (14-31); eased at both ends */
export const poseOfDay = (D: number) => ({ yaw: (Math.PI / 2) * smooth(D / TURN_DAYS), dx: SLIDE * smooth((D - TURN_DAYS) / (DAYS - TURN_DAYS)) });
export const bldAt = (t: number) => { const p = poseOfDay(dayAt(t)); return { x: C0[0] + p.dx, z: C0[2], yaw: p.yaw }; };
/** building-local point -> street-local point at time t (three.js rotation.y: local +z turns toward +x) */
export const bldLocal = (t: number, l: V3): V3 => {
  const b = bldAt(t), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  return [b.x + l[0] * c + l[2] * s, l[1], b.z - l[0] * s + l[2] * c];
};
/** world point of a building-local point */
export const bldPt = (t: number, l: V3): V3 => { const p = bldLocal(t, l); return at("street", p[0], p[1], p[2]); };
/** world direction of a building-local direction */
export const bldDir = (t: number, d: V3): V3 => { const b = bldAt(t), c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c]; };
/** front window (bay b, floor i) centre, set back dep metres behind the facade */
export const frontWin = (b: number, i: number, dep = 0): V3 => [BAYX[b], FL(i) + (SILL + HEAD) / 2, BD - dep];
/** side (local -x) window */
export const sideWin = (b: number, i: number, dep = 0): V3 => [-BW + dep, FL(i) + (SILL + HEAD) / 2, BAYZ[b]];

/** street furniture (street-local): the telephone pole the cables come from, the site shack + calendar, the clock */
export const POLE: V3 = [21, 0, -5.2];
export const SHACK = { x: -45.5, z: -7.5, yaw: 0.5 };
/** the progress board by the pole (calendar + clock) for the time-lapse, facing the high camera */
export const CLOCK: V3 = [16.5, 0, -4.2];
/** the street: road z -5..9, south kerb at 9, south facades at SOUTH_F */
export const SOUTH_K = 9, SOUTH_F = 13;
/** the snail's chalk line along the south edge of the lot, the snail position (x) over time */
export const CHALK_Z = -3.65;
/** the snail starts level with the building's south-east corner at the start of line 7 and pulls ahead of it */
export const snailX = (t: number) => { const t7 = LINE_T[7] - 0.07; return bldLocal(t7, [-BW, 0, BD])[0] - 0.3 - 0.26 * Math.max(0, t - t7); };
/** the building's south-east corner x (street-local) at time t */
export const cornerX = (t: number) => bldLocal(t, [-BW, 0, BD])[0];

// ---------------- other set geometry (set-local) ----------------
/** board: table top height + length; chalkboard centre */
export const TABLE_Y = 0.78, TABLE = { x0: -2.2, x1: 2.2, z0: -0.7, z1: 0.7 }, CHALK = { x: -0.3, y: 1.75, z: -3.1 };
/** seated people sink by SIT */
export const SIT = 0.5;
/** crib: rails along x every RAIL_DZ; roller rows; lamps */
export const RAIL_Z = [-4.5, -1.5, 1.5, 4.5];
/** inside: the switchboard wall (z), the window wall (x), desks */
export const SWB = { z: -3.4, x0: -2.6, x1: 1.4, y: 1.25 }, WINX = 3.4;
export const DESK = { x: 1.6, z: 0.4, y: 0.76 };

// ---------------- story state: pure functions of time ----------------
/** banner: tear-off and fall (0 hanging .. 1 on the ground) */
export const bannerFall = (t: number) => clamp01((t - T_TEAR) / 1.3);
/** a roller pushed in under the crib on "slide" (0 out .. 1 in) */
export const rollerIn = (t: number) => smooth(prog(t, T_SLIDE - 0.2, T_ROLLERS + 0.3));
/** thought bubble pop (0..1) */
export const bubble = (t: number) => smooth(prog(t, T_MOVE4 + 0.1, T_MOVE4 + 0.45));
/** the blueprint unrolls on the table (line 3) */
export const unroll = (t: number) => smooth(prog(t, T_ARCH - 0.1, T_ARCH + 0.5));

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
export const St = (x: number, y: number, z: number) => at("street", x, y, z);
export const Bd = (x: number, y: number, z: number) => at("board", x, y, z);
export const Cr = (x: number, y: number, z: number) => at("crib", x, y, z);
export const In = (x: number, y: number, z: number) => at("inside", x, y, z);
/** the hook camera: low on the south side of the street, ~29 m from the building's nearest corner, looking up (faces of people
 *  5-9 m away land above the caption line) */
export const HOOK_POS: V3 = [-5.6, 0.75, 11.4], HOOK_LOOK: V3 = [-3.2, 2.1, -6.0];
const hookRel = (fw: number, rt: number): V3 => { const dx = HOOK_LOOK[0] - HOOK_POS[0], dz = HOOK_LOOK[2] - HOOK_POS[2], l = Math.hypot(dx, dz), fx = dx / l, fz = dz / l; return St(HOOK_POS[0] + fx * fw - fz * rt, 0, HOOK_POS[2] + fz * fw + fx * rt); };
export const P = {
  // hook street: the architect (left, looking up at his building), the policeman + the crowd (right), all 5-9 m from the lens
  arch: hookRel(4.0, -0.95), cop: hookRel(4.8, 1.0), crowd: [hookRel(6.4, 1.75), hookRel(7.4, 2.25), hookRel(6.0, -1.75), hookRel(8.6, 2.75), hookRel(8.2, -2.4), hookRel(9.4, 3.2)] as V3[],
  // 1930 street walkers
  walkers: [St(-14, 0, 5.2), St(-4, 0, -6.8), St(12, 0, 5.6)] as V3[],
  // boardroom
  chair: Bd(-1.6, -SIT, -1.15), skeptic: Bd(1.2, -SIT, 1.15), board: [Bd(-0.4, -SIT, -1.15), Bd(0.8, -SIT, -1.15)] as V3[], archB: Bd(2.75, 0, -0.4),
  // crib: the jack men, the roller pushers, 18 watchers (one per roller line)
  // inside: operators (seated at the switchboard), the clerk at the desk
  ops: [In(-1.9, -SIT, -2.55), In(-0.75, -SIT, -2.55), In(0.4, -SIT, -2.55)] as V3[], clerk: In(DESK.x - 0.1, -SIT, DESK.z - 0.75),
};
const eye = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.3, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
const T = (f: number) => f / FPS;

const S = SHOTS.map((s) => s.a);
const CAMS: Record<number, Key[]> = {
  // 1 hook: low on the south pavement, sliding right while it pushes in: the building mid-turn on its crib, the crowd gawking
  1: [{ f: 0, s: (f) => dolly([HOOK_POS[0] + 0.018 * f, HOOK_POS[1] + 0.002 * f, HOOK_POS[2]], HOOK_LOOK, pushK(f, 0, 0.0018), { fov: 60, roll: 0.025 }) }],
  // 2 close: down at the crib edge, a screw jack and the rollers, gliding along the front (building-local, so it rides along)
  2: [{ f: S[1], s: (f) => { const t = T(f), u = (f - S[1]) / FPS; return dolly(bldPt(t, [10.6 - 0.3 * u, 0.75, BD + 4.4]), bldPt(t, [5.6, 0.5, BD - 0.2]), pushK(f, S[1], 0.003, 0.007, 25), { fov: 50, roll: -0.04 }); } }],
  // 3 a window (front, bay 4, floor 1), riding with the building: the operator works on
  3: [{ f: S[2], s: (f) => { const t = T(f); return dolly(bldPt(t, [BAYX[4] + 1.6, FL(1) + 1.35, BD + 5.2]), bldPt(t, [BAYX[4] + 0.2, FL(1) + 0.95, BD - 0.55]), pushK(f, S[2], 0.004, 0.008, 25), { fov: 42, roll: 0.03 }); } }],
  // 4 1930: the street from the west kerb, the building square on its old spot, gliding toward it
  4: [{ f: S[3], s: (f) => dolly(St(-30 + 0.03 * (f - S[3]), 2.2, 11.5), St(2, 10.5, -12), pushK(f, S[3], 0.0025), { fov: 54, roll: -0.02 }) }],
  // 5 the boardroom: over the table to the chalkboard, the chairman taps DEMOLISH?
  5: [{ f: S[4], s: (f) => dolly(Bd(1.9, 1.85, 3.3), Bd(-0.6, 1.3, -1.8), pushK(f, S[4], 0.0035, 0.007, 25), { fov: 48, roll: 0.03 }) }],
  // 6 the architect at the end of the table with the blueprint; on "Why" close on him
  6: [{ f: S[5], s: (f) => dolly(Bd(-1.2, 1.9, 2.9), Bd(1.6, 1.0, -0.3), pushK(f, S[5], 0.003), { fov: 48, roll: -0.03 }) },
      { f: F(T_WHY) - 4, cut: true, s: (f) => dolly(Bd(0.9, 1.55, 2.0), off(eye(P.archB, 1.6), -0.05, -0.15, 0), pushK(f, F(T_WHY) - 4, 0.003, 0.008, 25), { fov: 40, roll: 0.04 }) }],
  // 7 the skeptic, low across the table, the thought bubble above him
  7: [{ f: S[6], s: (f) => dolly(Bd(-0.4, 1.05, 4.6), Bd(1.15, 1.05, 1.0), pushK(f, S[6], 0.003), { fov: 48, roll: 0.03 }) }],
  // 8 under the building: low along a rail, a roller slid in, the jack men
  8: [{ f: S[7], s: (f) => dolly(Cr(8.6 - 0.01 * (f - S[7]), 1.05, -0.4), Cr(1.0, 0.55, 0.9), pushK(f, S[7], 0.003, 0.007, 25), { fov: 48, roll: -0.03 }) }],
  // 9 down the long crib: eighteen men, each watching his roller line
  9: [{ f: S[8], s: (f) => dolly(Cr(9.5, 2.05, 0.3), Cr(-10, 0.8, 0.0), pushK(f, S[8], 0.003), { fov: 50, roll: 0.03 }) }],
  // 10 high over the lot from a rooftop: the time-lapse turn + slide, shadows, the calendar + clock
  10: [{ f: S[9], s: (f) => dolly(St(29, 12.5, 3.5), St(-6, 3, -14), pushK(f, S[9], 0.0016), { fov: 54, roll: 0.02 }) }],
  // 11 low on the pavement: the snail on the chalk line, the building's corner creeping, the banner on the wall above
  11: [{ f: S[10], s: (f) => { const x = snailX(T(f)); return dolly(St(x + 0.95, 0.2, -1.55), St(x - 0.6, 0.22, -4.7), pushK(f, S[10], 0.0025), { fov: 54, roll: -0.03 }); } },
       { f: F(T_RACE) - 2, dur: 20, s: (f) => { const b = bldLocal(T(f), [-BW, 0, 0]); return dolly(St(b[0] + 2.0, 1.2, 12.5), St(b[0], 3.4, b[2]), pushK(f, F(T_RACE) - 2, 0.003), { fov: 54, roll: 0.02 }); } }],
  // 12 from the east kerb along the slack cables to the building; the banner tumbles down
  12: [{ f: S[11], s: (f) => dolly(St(10, 1.6, 8.5), St(-13, 5.5, -5), pushK(f, S[11], 0.0028), { fov: 54, roll: 0.03 }) }],
  // 13 the switchboard: along the operators' row, lamps + cords
  13: [{ f: S[12], s: (f) => dolly(In(2.3, 1.55, 1.2), In(-0.9, 1.0, -3.0), pushK(f, S[12], 0.004, 0.007, 25), { fov: 46, roll: -0.03 }) }],
  // 14 the office: the clerk at the steady desk, the street sliding by in the window behind
  14: [{ f: S[13], s: (f) => dolly(In(-1.0, 1.45, 2.7), In(DESK.x + 0.8, 0.55, DESK.z - 1.1), pushK(f, S[13], 0.0035, 0.007, 25), { fov: 44, roll: 0.03 }) }],
  // 15 a month later: the lot at sunset, the last inches; it stops
  15: [{ f: S[14], s: (f) => dolly(St(-12, 0.5, 11.5), St(-30, 4.3, -9), pushK(f, S[14], 0.003), { fov: 54, roll: -0.02 }) }],
  // 16 close: the brass marker at the corner, the ruler, the foreman
  16: [{ f: S[15], s: (f) => { const c = bldPt(DAYS_T, [-BW, 0, BD]); return dolly([c[0] + 2.4, 0.85, c[2] + 3.3], [c[0] + 0.75, 0.68, c[2] + 0.1], pushK(f, S[15], 0.004, 0.008, 25), { fov: 40, roll: 0.04 }); } }],
  // 17 the question: low wide, the architect + foreman looking up, workers waving from the windows
  17: [{ f: S[16], s: (f) => dolly(St(-22, 0.8, 9.8), St(-30.5, 2.6, -4.5), pushK(f, S[16], 0.0015), { fov: 56, roll: -0.03 }) }],
};
/** a time after the move ended (for poses that must be the final one) */
export const DAYS_T = 99;

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.5], [T_KNOCK, 0.4], [T_WHY, 0.3], [T_SKATE, 0.35], [T_SLIDE + 0.25, 0.4], [T_JACKS, 0.3], [T_STOPS + 0.05, 0.6], [T_TEAR + 0.2, 0.3]];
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
  { f: 0, cInf: 5, focus: () => P.cop },
  { f: S[1], cInf: 10, focus: (f) => bldPt(T(f), [7.5, 0.6, BD + 0.8]) },
  { f: S[2], cInf: 10, focus: (f) => bldPt(T(f), [BAYX[4], FL(1) + 1.4, BD - 0.55]) },
  { f: S[3], cInf: 4 },
  { f: S[4], cInf: 9, focus: () => Bd(CHALK.x, CHALK.y - 0.2, CHALK.z) },
  { f: S[5], cInf: 8, focus: () => eyesOf(P.archB) }, { f: F(T_WHY) - 4, cInf: 12, focus: () => eyesOf(P.archB) },
  { f: S[6], cInf: 9, focus: () => eyesOf(P.skeptic, 1.6 + SIT) },
  { f: S[7], cInf: 10, focus: () => Cr(1.0, 0.6, 0.0) },
  { f: S[8], cInf: 6 },
  { f: S[9], cInf: 3 },
  { f: S[10], cInf: 9, focus: (f) => St(snailX(T(f)), 0.15, CHALK_Z) }, { f: F(T_RACE) - 2, dur: 20, cInf: 6, focus: (f) => { const b = bldLocal(T(f), [-BW, 4.4, 0]); return St(b[0], 4.4, b[2]); } },
  { f: S[11], cInf: 5 },
  { f: S[12], cInf: 10, focus: () => In(-0.75, 1.15, -2.6) },
  { f: S[13], cInf: 10, focus: () => In(DESK.x, 1.15, DESK.z - 0.75) },
  { f: S[14], cInf: 4 },
  { f: S[15], cInf: 12, focus: () => { const c = bldPt(DAYS_T, [-BW, 0, BD]); return [c[0] + 0.45, 0.42, c[2] + 0.45]; } },
  { f: S[16], cInf: 6, focus: () => St(-24.6, 1.4, 5.2) },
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
  { a: S[4], b: S[5], kind: "chair", pos: Bd(1.7, 0, 2.3), yaw: 0.5 },
  { a: S[12], b: S[13], kind: "plant", pos: In(1.9, 0, -0.6) },
];
