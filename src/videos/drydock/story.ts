// Timeline of "The Boat That Sat on Beams in the Air": one shot per script line (voice/words.json via timing.ts), each cut 2 frames
// before its line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0045 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   dock  - Jinming Lake (Kaifeng, Song China ~1070s) and the dry dock dug beside it. Lake surface y 0 west of the stone embankment
//           (x < -30); land at y +1. The pit: x -22..22, z -6..6, floor -4.6, timber-lined walls, stone stair down the south wall,
//           a gate channel (x -30..-22, |z| < 4.5, sill -2.0) with a sluice of stop planks at x -26. Nine rows of posts with heavy
//           crossbeams (pad tops -2.1) down the middle. Two treadle chain-pump stations (two stages each) on the north wall.
//           The dragon boat (boat.ts, 34 m hull, ~38 m with head and tail, draft 1.6) moors on the lake at x -62.
//   court - the palace hall where the officials argue (Huang stands apart)
//   under - under the lake: the rotten belly of a dragon boat from below (and the diver gag)
//   bath  - a home bath room: a wooden tub, a toy dragon boat, a child, your hand
// Every story prop is a pure function of (shot, time) below: digY, postsK, gateK, pitLevel, boatPose, repairK, roofK, pumpOn.
import { LINE_T, VOICE_S, WORDS } from "./timing";

export const FPS = 30;
// voice + 0.5 s tail: 1798 frames = 59.93 s (the cap is 60.0 s)
export const TOTAL = Math.ceil((VOICE_S + 0.5) * FPS);
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);
const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));

// ---------------- sets (far apart in one world) ----------------
export type SetName = "dock" | "court" | "under" | "bath";
export const SET_AT: Record<SetName, V3> = { dock: [0, 0, 0], court: [0, 0, 1200], under: [1200, 0, 0], bath: [1200, 0, 1200] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times by script line ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_DIG0 = wl(0, "digging"), T_BIG0 = wl(0, "big"), T_SHIP0 = wl(0, "ship,"), T_SIT0 = wl(0, "sit"), T_AIR0 = wl(0, "air.");
export const T_CHINA = wl(1, "china,"), T_EMP1 = wl(1, "emperor"), T_DRAGON1 = wl(1, "dragon");
export const T_BOTTOMS = wl(2, "bottoms"), T_ROT = wl(2, "rot"), T_UNDER2 = wl(2, "under");
export const T_HOW = wl(3, "how"), T_FIX = wl(3, "fix"), T_NEVER = wl(3, "never"), T_LAKE3 = wl(3, "lake?");
export const T_COURT = wl(4, "court"), T_SEND = wl(4, "send"), T_DIVERS = wl(4, "divers!"), T_WITH4 = wl(4, "with"), T_HAMMERS = wl(4, "hammers?"),
  T_UNDERW = wl(4, "under"), T_GOOD = wl(4, "good"), T_LUCK = wl(4, "luck.");
export const T_THEN5 = wl(5, "then"), T_HUANG = wl(5, "huang"), T_QUIET = wl(5, "quiet"), T_IDEA = wl(5, "idea.");
export const T_DIG6 = wl(6, "dig"), T_PIT6 = wl(6, "pit"), T_LAKE6 = wl(6, "lake,"), T_WHOLE6 = wl(6, "whole");
export const T_BOTTOM7 = wl(7, "bottom,"), T_ROWS = wl(7, "rows"), T_POSTS = wl(7, "posts,"), T_HEAVY = wl(7, "heavy"), T_BEAMS7 = wl(7, "beams"), T_TOP7 = wl(7, "top.");
export const T_OPEN8 = wl(8, "open"), T_PIT8 = wl(8, "pit,"), T_POUR = wl(8, "pour"), T_IN8 = wl(8, "in.");
export const T_FLOATS9 = wl(9, "floats"), T_ABOVE = wl(9, "above"), T_BEAMS9 = wl(9, "beams."), T_CLOSE = wl(9, "close"), T_GATE = wl(9, "gate.");
export const T_TURN = wl(10, "turn"), T_WHEELS = wl(10, "wheels,"), T_PUMP = wl(10, "pump"), T_DRY10 = wl(10, "dry.");
export const T_SINKS = wl(11, "sinks"), T_SETTLES = wl(11, "settles"), T_GENTLY = wl(11, "gently"), T_BEAMS11 = wl(11, "beams.");
export const T_HANG = wl(12, "hanging"), T_BELLY = wl(12, "belly"), T_DRY12 = wl(12, "dry."), T_CARP = wl(12, "carpenters"), T_UNDERN = wl(12, "underneath.");
export const T_WHY = wl(13, "why"), T_HOLDS = wl(13, "holds"), T_TAKE = wl(13, "take"), T_AWAY13 = wl(13, "away,"), T_BEAMS13 = wl(13, "beams"), T_CATCH = wl(13, "catch");
export const T_LIKE = wl(14, "like"), T_PULLING = wl(14, "pulling"), T_PLUG = wl(14, "plug"), T_BATH = wl(14, "bath,"), T_HAND = wl(14, "hand"), T_TOY = wl(14, "toy");
export const T_LET = wl(15, "let"), T_BACK = wl(15, "back"), T_OUT = wl(15, "out"), T_FLOATS15 = wl(15, "floats.");
export const T_ROOF = wl(16, "roof"), T_PIT16 = wl(16, "pit."), T_OWN = wl(16, "own"), T_GARAGE = wl(16, "garage.");
export const T_GENIUS = wl(17, "genius,"), T_BATHTUB = wl(17, "bathtub?"), T_FOLLOW = wl(17, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (spliced into the voice between lines 11 and 12) */
export const T_HOLD0 = 37.67, T_HOLD1 = 38.67;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** hook: wide on the dig -> close on the dragon head (1.24 s) -> flash-forward under the belly of the boat sitting on its beams */
export const F_HOOK_B = F(T_BIG0) - 2, F_HOOK_C = F(T_SIT0) - 8;
/** line 4: the court argues, then the diver gag under the lake from "With hammers?" */
export const F_DIVER = F(T_WITH4) - 4;
/** line 11: the hold angle (the PLEASE SUBSCRIBE plank on the rim) */
export const F_HOLDCAM = F(T_HOLD0) - 9;
const SETS: SetName[] = ["dock", "dock", "under", "dock", "court", "court", "dock", "dock", "dock", "dock", "dock", "dock", "dock", "dock", "bath", "dock", "dock", "dock"];
const GOLDEN = new Set([17, 18]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 4 ? (f: number) => (f < F_DIVER ? "court" : "under") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 10, 7: 10, 15: 10, 16: 10, 17: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the dock: geometry constants (dock-set local metres) ----------------
export const LAKE_Y = 0, GROUND_Y = 1.0, FLOOR_Y = -4.6, SILL_Y = -2.0;
export const PIT_X = 22, PIT_Z = 6, SHORE_X = -30, GATE_X = -26, CHAN_Z = 4.5;
/** boat: keel bottom at local y 0, waterline at DRAFT; the keel pads on the crossbeams are at BEAM_TOP */
export const DRAFT = 1.6, BEAM_TOP = -2.1, BEAM_H = 0.4, PAD_H = 0.12;
/** crossbeam rows (x) and the two post lines (z) */
export const ROWS = [-12, -9, -6, -3, 0, 3, 6, 9, 12];
export const POST_Z = 1.5;
/** where the boat waits on the lake (keel x centre), and where it sits in the dock */
export const MOOR_X = -50, DOCK_X = 0;

// ---------------- story state: pure functions of (shot, time) ----------------
/** story time seen in shot id: the hook's flash-forward shows line 12's state; line 13 replays float -> drain -> caught */
export const storyT = (id: number, t: number) => (id === 1 && t >= F_HOOK_C / FPS ? T_CARP + 0.4 : t);
/** top of the earth still to dig inside the pit (null = fully dug). Hook: half dug; line 6: dug out as a time-lapse */
export const digY = (id: number, t: number): number | null => {
  if (id === 1) return t >= F_HOOK_C / FPS ? null : -3.45;
  if (id < 7 && id !== 1) return GROUND_Y - 0.15;
  if (id === 7) { const u = prog(t, T_DIG6 + 0.2, T_WHOLE6 + 0.3); return u >= 1 ? null : GROUND_Y - 0.15 + (FLOOR_Y - GROUND_Y + 0.15) * smooth(u); }
  return null;
};
/** posts + beams built: 0 none .. 1 posts up (rows appear one after another) .. 2 beams on top (dropped in on "beams") */
export const postsK = (id: number, t: number) => {
  if (id === 1) return t >= F_HOOK_C / FPS ? 2 : 0;
  if (id < 8) return 0;
  if (id === 8) return prog(t, T_ROWS - 0.3, T_POSTS + 0.3) + prog(t, T_HEAVY - 0.1, T_TOP7);
  return 2;
};
/** sluice gate: 0 shut (stop planks down) .. 1 open (planks hauled up) */
export const gateK = (id: number, t: number) => {
  if (id < 9) return 0;
  if (id === 9) return smooth(prog(t, T_OPEN8 - 0.05, T_PIT8 + 0.15));
  if (id === 10) return 1 - smooth(prog(t, T_CLOSE - 0.1, T_GATE + 0.12));
  if (id === 16) return smooth(prog(t, T_LET - 0.15, T_BACK));
  return 0;
};
/** water level in the pit (world y). Dry = FLOOR_Y. The boat lands on the beams when the level passes BEAM_TOP + DRAFT = -0.5 */
export const LAND_LEVEL = BEAM_TOP + DRAFT;
export const pitLevel = (id: number, t: number): number => {
  const T = storyT(id, t);
  if (id < 9 || (id === 1)) return id === 1 && T > 30 ? FLOOR_Y : FLOOR_Y;
  if (id === 9) { const u = prog(t, T_PIT8, A[9] / FPS + 0.15); return FLOOR_Y + (LAKE_Y - FLOOR_Y) * (1 - (1 - u) ** 1.6); }
  if (id === 10) return LAKE_Y;
  if (id === 11) return LAKE_Y - 0.22 * smooth(prog(t, T_TURN, A[11] / FPS));
  if (id === 12) { // sinks: lands on "settles", then drains to the floor by the end of the hold
    if (t < T_SETTLES) return -0.22 + (LAND_LEVEL + 0.22) * smooth(prog(t, T_SINKS - 0.3, T_SETTLES)) ** 0.9;
    return LAND_LEVEL + (FLOOR_Y + 0.05 - LAND_LEVEL) * smooth(prog(t, T_SETTLES, T_HOLD0 + 0.6));
  }
  if (id === 13) return FLOOR_Y + 0.04;
  if (id === 14) { // replay: full and floating ("water holds a boat up"), drained on "take the water away", caught on "beams catch it"
    const d = smooth(prog(t, T_TAKE - 0.1, T_CATCH + 0.05));
    return d <= 0 ? LAKE_Y - 0.1 * Math.sin(t * 2) * 0 : LAKE_Y + (FLOOR_Y + 0.6 - LAKE_Y) * d;
  }
  if (id === 15) return FLOOR_Y + 0.04;
  if (id === 16) { const u = prog(t, T_LET + 0.1, T_OUT + 0.2); return FLOOR_Y + 0.04 + (LAKE_Y - FLOOR_Y - 0.04) * smooth(u); }
  return LAKE_Y; // the garage: the boat floats in its covered pit
};
/** pumps running (pallets moving) and how much water they lift (0 when the intake is dry) */
export const pumpOn = (id: number, t: number) => {
  if (id === 11) return smooth(prog(t, T_TURN - 0.25, T_TURN + 0.4));
  if (id === 12) return 1 - smooth(prog(t, T_HOLD0 - 0.4, T_HOLD0 + 0.3)) * 0.85;
  return 0;
};
/** cumulative pump travel (m of chain) for the pallet positions: integral of the speed over the shot's frames */
export const PUMP_V = 0.9;
export const pumpTravel = (id: number, f: number) => {
  const s = SHOTS[id - 1]; let d = 0;
  for (let k = s.a; k < f; k++) d += (PUMP_V * pumpOn(id, k / FPS)) / FPS;
  return d;
};
/** fraction of the rotten patches replaced with new planks */
export const repairK = (id: number, t: number) => {
  if (id === 13) return 0.15 + 0.5 * prog(t, T_HANG, A[13] / FPS);
  if (id === 1 && t >= F_HOOK_C / FPS) return 0.3;
  return id >= 14 ? 1 : 0;
};
/** the garage roof: 0 none .. 1 built (columns rise, then the beams and the roof drop on) */
export const roofK = (id: number, t: number) => (id === 17 ? prog(t, A[16] / FPS + 0.1, T_PIT16 + 0.1) : id === 18 ? 1 : 0);

/** the boat (keel centre, world dock-local): x along the pit, keel bottom y, yaw (bow toward +x = 0), small roll/pitch */
export type BoatPose = { x: number; y: number; z: number; yaw: number; roll: number; pitch: number; inPit: boolean };
const bob = (t: number, k: number) => k * Math.sin(t * 1.3);
export const boatPose = (id: number, t: number): BoatPose => {
  const T = storyT(id, t), lvl = pitLevel(id, t);
  const onLake = (x: number): BoatPose => ({ x, y: LAKE_Y - DRAFT + bob(t, 0.04), z: 0, yaw: 0, roll: 0.012 * Math.sin(t * 0.9), pitch: 0.006 * Math.sin(t * 1.1), inPit: false });
  const inPit = (x: number, level: number): BoatPose => {
    const fl = level - DRAFT, y = Math.max(BEAM_TOP, fl), afloat = fl > BEAM_TOP + 0.02;
    return { x, y: y + (afloat ? bob(t, 0.025) : 0), z: 0, yaw: 0, roll: afloat ? 0.01 * Math.sin(t * 0.9) : 0, pitch: 0, inPit: true };
  };
  if (id === 1) return T > 30 ? inPit(DOCK_X, FLOOR_Y) : onLake(MOOR_X);
  if (id <= 9) return onLake(MOOR_X);
  if (id === 10) { const u = smooth(prog(t, A[9] / FPS - 0.2, T_CLOSE - 0.2)); return inPit(MOOR_X + (DOCK_X - MOOR_X) * (1 - (1 - u) ** 1.3), LAKE_Y); }
  if (id === 16) { const lift = inPit(DOCK_X, lvl), u = prog(t, T_OUT - 0.2, A[16] / FPS + 0.4); return { ...lift, x: DOCK_X - 20 * u * u }; }
  if (id === 17) return inPit(DOCK_X, LAKE_Y);
  return inPit(DOCK_X, lvl);
};

/** hook digging: spade phase per digger (0..1 loop: push in, lever, throw) */
export const digPhase = (t: number, i: number) => (t * 0.9 + i * 0.37) % 1;
/** the PLEASE SUBSCRIBE plank on the south rim: up (0..1) for the hold, then let go and it slides into the pit */
export const PLANK_UP0 = T_HOLD0 - 0.45, PLANK_DROP = T_HOLD1 - 0.12;
export const plankAt = (t: number) => ({ up: smooth(prog(t, PLANK_UP0, PLANK_UP0 + 0.35)), drop: Math.max(0, t - PLANK_DROP) });
/** the bath: water level above the tub floor (m); the toy boat rests on the hand once the water is too low to float it */
export const TUB_R = 0.62, TUB_H = 0.62, TUB_FULL = 0.48, HAND_Y = 0.2, TOY_DRAFT = 0.035;
export const bathLevel = (t: number) => TUB_FULL - (TUB_FULL - 0.06) * smooth(prog(t, T_PULLING + 0.35, T_TOY + 0.6)) ** 0.85;
export const plugOut = (t: number) => smooth(prog(t, T_PULLING + 0.05, T_PULLING + 0.35));
export const toyY = (t: number) => Math.max(HAND_Y, bathLevel(t) - TOY_DRAFT);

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

// ---------------- people + places (world, feet on the ground) ----------------
export const Dk = (x: number, y: number, z: number) => at("dock", x, y, z);
const Ct = (x: number, y: number, z: number) => at("court", x, y, z), Un = (x: number, y: number, z: number) => at("under", x, y, z), Ba = (x: number, y: number, z: number) => at("bath", x, y, z);
export const G = GROUND_Y, FL = FLOOR_Y;
export const P = {
  // hook: Huang on the east rim directing, the minister reacting; diggers on the half-dug fill
  huangHook: Dk(8.6, -3.45, -2.35), bossHook: Dk(7.4, -3.45, -3.55),
  diggers: [Dk(5.5, 0, -3.6), Dk(3.5, 0, 1.8), Dk(-2.5, 0, -1.2), Dk(-8, 0, 2.6), Dk(13, 0, 2.2)] as V3[],
  // line 3: the carpenter in a skiff beside the moored boat
  skiff: Dk(MOOR_X + 3, LAKE_Y, -5.6),
  // court
  courtRed: Ct(-1.6, 0.3, -1.0), courtBlue: Ct(1.5, 0.3, -1.4), courtGreen: Ct(-3.4, 0.3, -2.4), courtPurple: Ct(3.2, 0.3, -2.6), courtHuang: Ct(4.6, 0.3, 1.2),
  diver: Un(-3.5, -3.6, -4.4),
  // line 6 / 7 / 8+
  huangRim: Dk(6, G, -7.4), huangPosts: Dk(-4, FL, -4.8), huangGate: Dk(-20.5, G, -6.9),
  carpPeg: Dk(0.0, FL, -2.3), carpSaw: Dk(-4.6, FL, -3.6), carpWalk: [Dk(-5, FL, -0.4), Dk(3, FL, 0.6)] as V3[],
  windlass: [Dk(-27.8, G, -5.6), Dk(-24.2, G, -5.6)] as V3[],
  towN: [Dk(-12, G, 7.0), Dk(-15.5, G, 7.1)] as V3[], towS: [Dk(-12.5, G, -7.0), Dk(-16, G, -7.1)] as V3[],
  plankMen: [Dk(-2.5, G, -6.85), Dk(0.9, G, -6.85)] as V3[],
  huangEnd: Dk(-6.5, G, -7.2),
  // bath
  kid: Ba(0.15, 0, -0.95),
};
/** camera look point for a face close-up: aims ~.35 m under the given height so the face sits in the upper half (above the caption) */
const eye = (p: V3, h = 1.55): V3 => [p[0], p[1] + h - 0.35, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];

const CAMS: Record<number, Key[]> = {
  // 0 hook: from behind the minister on the east rim, over the half-dug pit full of diggers to the dragon boat waiting on the lake;
  //   close on the dragon head (1.2 s); flash-forward low under the belly of the boat sitting on its beams on "sit on air"
  1: [{ f: 0, s: (f) => dolly(Dk(18.0 - 0.004 * f, -1.9, -3.6), Dk(-20, -3.4, -1.0), pushK(f, 0, 0.0015), { fov: 34, roll: 0.035 }) },
      { f: F_HOOK_B, cut: true, s: (f) => dolly(Dk(MOOR_X + 14, 2.0, -12), Dk(MOOR_X + 19.2, 5.6, 0), pushK(f, F_HOOK_B, 0.004, 0.008, 25), { fov: 40, roll: -0.04 }) },
      { f: F_HOOK_C, cut: true, s: (f) => dolly(Dk(20.8 - 0.02 * (f - F_HOOK_C), FL + 1.2, -3.7), Dk(-6, BEAM_TOP - 0.2, 1.2), pushK(f, F_HOOK_C, 0.003), { fov: 60, roll: 0.03 }) }],
  // 1 China, 950 years ago: high glide over Jinming Lake, the fleet and the water palace; push on "dragon boats"
  2: [{ f: A[1], s: (f) => dolly(Dk(-10, 26, -70 + 0.05 * (f - A[1])), Dk(-95, 1, -6), pushK(f, A[1], 0.003), { fov: 48, roll: 0.03 }) },
      { f: F(T_DRAGON1) - 10, dur: 34, s: (f) => dolly(Dk(-38, 8, -36), Dk(MOOR_X + 6, 2.5, 0), pushK(f, F(T_DRAGON1) - 10, 0.003, 0.006, 30), { fov: 44, roll: -0.02 }) }],
  // 2 under the lake: gliding along the rotten belly; push to the worst patch on "rot"
  3: [{ f: A[2], s: (f) => dolly(Un(-9 + 0.03 * (f - A[2]), -5.6, -9.5), Un(-1.8, -1.2, -1.0), pushK(f, A[2], 0.003, 0.007, 30), { fov: 50, roll: -0.04 }) }],
  // 3 how do you fix it: the carpenter in his skiff tapping at the waterline; tilt down the hull into the lake on "never leaves"
  4: [{ f: A[3], s: (f) => dolly(off(P.skiff, 2.6, 1.6, -3.4), off(P.skiff, -0.3, 1.0, 0.4), pushK(f, A[3], 0.003), { fov: 40, roll: 0.03 }) },
      { f: F(T_NEVER) - 8, dur: 30, s: (f) => dolly(off(P.skiff, 3.6, 1.0, -4.2), off(P.skiff, -1.4, -0.2, 2.4), pushK(f, F(T_NEVER) - 8, 0.003), { fov: 42, roll: -0.03 }) }],
  // 4 the court argues (wide over the officials), "Send divers!" (close on the red official); then under the lake the diver gag
  5: [{ f: A[4], s: (f) => dolly(Ct(0.4, 2.2, 6.6), Ct(0.2, 1.6, -1.6), pushK(f, A[4], 0.003), { fov: 46, roll: 0.03 }) },
      { f: F(T_SEND) - 6, cut: true, s: (f) => dolly(off(P.courtRed, 0.9, 1.62, 2.6), eye(P.courtRed, 1.65), pushK(f, F(T_SEND) - 6, 0.003, 0.008, 22), { fov: 38, roll: -0.04 }) },
      { f: F_DIVER, cut: true, s: (f) => dolly(off(P.diver, 1.2, 0.7, 4.6), off(P.diver, -0.2, 1.0, 0), pushK(f, F_DIVER, 0.003, 0.007, 30), { fov: 44, roll: 0.04 }) }],
  // 5 Huang, the quiet one: close, the arguing court soft behind him
  6: [{ f: A[5], s: (f) => dolly(off(P.courtHuang, -1.6, 1.55, 2.4), eye(P.courtHuang, 1.7), pushK(f, A[5], 0.0035, 0.007, 30), { fov: 38, roll: -0.03 }) }],
  // 6 dig a huge pit beside the lake: high and wide, the pit dug out as a time-lapse next to the boat on the lake
  7: [{ f: A[6], s: (f) => dolly(Dk(30, 22, -30), Dk(-14, -2, 0), pushK(f, A[6], 0.0028), { fov: 50, roll: 0.03 }) },
      { f: F(T_WHOLE6) - 10, dur: 30, s: (f) => dolly(Dk(24, 30, -36), Dk(-22, -2, 0), pushK(f, F(T_WHOLE6) - 10, 0.003), { fov: 52, roll: 0.02 }) }],
  // 7 posts and beams: low inside the pit along the rows; punch on a post-beam joint on "beams across"
  8: [{ f: A[7], s: (f) => dolly(Dk(-17, FL + 1.0, -4.6), Dk(4, FL + 1.6, 0.5), pushK(f, A[7], 0.003), { fov: 46, roll: 0.03 }) },
      { f: F(T_HEAVY) - 8, cut: true, s: (f) => dolly(Dk(-1.6, FL + 1.5, -4.4), Dk(0.0, BEAM_TOP - 0.3, -POST_Z), pushK(f, F(T_HEAVY) - 8, 0.003, 0.007, 28), { fov: 40, roll: -0.04 }) }],
  // 8 open the gate: from the east rim of the channel, the planks hauled up, the lake pours in
  9: [{ f: A[8], s: (f) => dolly(Dk(-13, 4.2, -10), Dk(-24, -1.4, 0.5), pushK(f, A[8], 0.0035, 0.007, 30), { fov: 46, roll: -0.03 }) }],
  // 9 the boat floats in (high over the pit, haulers on both rims); "Close the gate": the planks drop in
  10: [{ f: A[9], s: (f) => dolly(Dk(6, 20, -22), Dk(-22, -1, 0), pushK(f, A[9], 0.0025), { fov: 50, roll: 0.03 }) },
       { f: F(T_CLOSE) - 6, cut: true, s: (f) => dolly(Dk(-19.5, 2.6, -8.4), Dk(-26.5, 0.4, 0), pushK(f, F(T_CLOSE) - 6, 0.003, 0.008, 22), { fov: 42, roll: -0.04 }) }],
  // 10 the treadle pumps: across the pit at the pump crew; then close on the outlet spilling into the flume
  11: [{ f: A[10], s: (f) => dolly(Dk(-21, 3.4, 13.5), Dk(-8, 1.3, 6.8), pushK(f, A[10], 0.003), { fov: 44, roll: 0.03 }) },
       { f: F(T_PUMP) - 6, cut: true, s: (f) => dolly(Dk(-15.5, 2.8, 11.8), Dk(-11.3, 1.2, 6.6), pushK(f, F(T_PUMP) - 6, 0.0035, 0.007, 25), { fov: 40, roll: -0.03 }) }],
  // 11 the water sinks and the boat settles: low along the beams from the east end; the hold: two carpenters on the south rim
  //    lift a new plank painted PLEASE SUBSCRIBE, then let it slide down into the pit
  12: [{ f: A[11], s: (f) => dolly(Dk(20.5, 6.2, -9.6), Dk(2, -2.3, 0.5), pushK(f, A[11], 0.0025), { fov: 46, roll: 0.03 }) },
       { f: F_HOLDCAM, cut: true, s: (f) => dolly(Dk(-0.8, 3.0, -17.5), Dk(-0.8, 2.5, -6.7), pushK(f, F_HOLDCAM, 0.003), { fov: 40, roll: -0.03 }) }],
  // 12 hanging in the air: under the belly, the carpenters walk beneath, drips, sawdust
  13: [{ f: A[12], s: (f) => dolly(Dk(20.8 - 0.012 * (f - A[12]), FL + 1.2, -3.7), Dk(-6, BEAM_TOP - 0.2, 1.2), pushK(f, A[12], 0.002), { fov: 60, roll: -0.03 }) },
       { f: F(T_CARP) - 6, dur: 40, s: (f) => dolly(Dk(15.5, FL + 0.9, -5.4), Dk(-4, BEAM_TOP + 0.1, 2.2), pushK(f, F(T_CARP) - 6, 0.003), { fov: 54, roll: 0.02 }) }],
  // 13 why: end-on at mid height (the bow and its dragon head to camera), the replay float -> drain -> caught
  14: [{ f: A[13], s: (f) => dolly(Dk(31, G + 10.5, -4.2), Dk(4, BEAM_TOP + 0.5, 0.3), pushK(f, A[13], 0.0015), { fov: 54, roll: -0.03 }) },
       { f: F(T_TAKE) - 8, dur: 36, s: (f) => dolly(Dk(31, G + 10.5, -4.2), Dk(4, BEAM_TOP - 0.5, 0.3), pushK(f, F(T_TAKE) - 8, 0.0015, 0.003, 30), { fov: 54, roll: 0.02 }) }],
  // 14 the bath: over the tub, your hand under the toy boat, the child pulls the plug
  15: [{ f: A[14], s: (f) => dolly(Ba(0.1, 1.55, 1.75), Ba(0, 0.6, -0.4), pushK(f, A[14], 0.003, 0.006, 30), { fov: 44, roll: -0.03 }) },
       { f: F(T_HAND) - 8, dur: 30, s: (f) => dolly(Ba(-0.5, 1.55, 0.62), Ba(0.0, 0.2, 0.06), pushK(f, F(T_HAND) - 8, 0.003), { fov: 40, roll: 0.03 }) }],
  // 15 the lake back in: low on the gate channel looking into the pit; the boat lifts and floats out toward the camera
  16: [{ f: A[15], s: (f) => dolly(Dk(-41, 8.5, 9.0), Dk(-10, -0.5, 0), pushK(f, A[15], 0.0025), { fov: 46, roll: 0.03 }) }],
  // 16 a roof over the pit: golden, high and rising as it is built; punch on "garage"
  17: [{ f: A[16], s: (f) => dolly(Dk(36, 9 + 0.02 * (f - A[16]), -30), Dk(0, 1.5, 0), pushK(f, A[16], 0.0022, 0.006, 30), { fov: 48, roll: -0.03 }) }],
  // 17 ending: Huang at the rim under his garage roof, the boat behind; the question hangs above
  18: [{ f: A[17], s: (f) => dolly(off(P.huangEnd, 3.2, 1.2, -4.0), off(P.huangEnd, -1.0, 1.6, 2.0), pushK(f, A[17], 0.0025), { fov: 46, roll: 0.02 }) }],
};

const KICKS: [number, number][] = [[T_DIVERS, 0.4], [T_GATE, 0.8], [T_SETTLES + 0.55, 0.35], [T_CATCH, 0.6], [T_GARAGE, 0.4]];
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
const eyesOf = (p: V3, h = 1.55): V3 => [p[0], p[1] + h - 0.2, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: () => eyesOf(P.huangHook, 1.6) }, { f: F_HOOK_B, cInf: 9 }, { f: F_HOOK_C, cInf: 3 },
  { f: A[1], cInf: 4 },
  { f: A[2], cInf: 7 },
  { f: A[3], cInf: 11, focus: () => eyesOf(P.skiff, 1.2) }, { f: F(T_NEVER) - 8, cInf: 7 },
  { f: A[4], cInf: 9 }, { f: F(T_SEND) - 6, cInf: 13 }, { f: F_DIVER, cInf: 9 },
  { f: A[5], cInf: 13, focus: () => eyesOf(P.courtHuang, 1.7) },
  { f: A[6], cInf: 4 },
  { f: A[7], cInf: 7 }, { f: F(T_HEAVY) - 8, cInf: 11 },
  { f: A[8], cInf: 6 },
  { f: A[9], cInf: 4 }, { f: F(T_CLOSE) - 6, cInf: 8 },
  { f: A[10], cInf: 7 }, { f: F(T_PUMP) - 6, cInf: 10 },
  { f: A[11], cInf: 6 }, { f: F_HOLDCAM, cInf: 6 },
  { f: A[12], cInf: 3 }, { f: F(T_CARP) - 6, cInf: 3 },
  { f: A[13], cInf: 4, focus: () => eyesOf(Dk(19.5, G, -7.4), 1.7) },
  { f: A[14], cInf: 11 },
  { f: A[15], cInf: 5 },
  { f: A[16], cInf: 4 },
  { f: A[17], cInf: 8, focus: () => eyesOf(P.huangEnd, 1.7) },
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
  { a: 0, b: F_HOOK_B, kind: "baskets", pos: Dk(22.6, G, -10.6), yaw: 0.4 },
  { a: A[7], b: F(T_HEAVY) - 8, kind: "timber", pos: Dk(-14.5, FL, -5.3), yaw: 0.0 },
  { a: A[10], b: F(T_PUMP) - 6, kind: "buckets", pos: Dk(-7.2, G, -6.9), yaw: -0.2 },
  { a: A[16], b: TOTAL, kind: "tiles", pos: Dk(27, G, -21), yaw: 0.6, s: 1.6 },
];
