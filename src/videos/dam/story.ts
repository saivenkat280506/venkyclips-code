// Timeline of "The Worker Who Cut a Dam Into Three": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0045 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   dyke  - the Yellow River breach, Song China ~1040: the wide muddy river (flowing +x) north of an earthen dyke (crest y 0, z -5..6),
//           the breach (gap |x| < GW, floor y -6) with the torrent pouring south onto the flooded fields (y -4.5), the giant plug on the
//           crest west of the gap, bamboo tripods on both shoulders, worker camp, brushwood stacks, stone baskets, rope coils
//   farm  - a drowned hamlet: thatched mud-wall farmhouses and rice paddies under moving flood water
//   pav   - the magistrate's pavilion on high ground above the river (officials laugh, Guo is sacked)
//   storm - a farmhouse doorway in a storm (the door comparison)
//   study - Shen Kuo's study (he writes the worker's name)
// Scale: 1 pace (bu) ~ 1.5 m. Giant plug 60 paces = 90 m, each piece 20 paces = 30 m, all 2 m thick.
import { LINE_T, VOICE_S, WORDS } from "./timing";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
export type SetName = "dyke" | "farm" | "pav" | "storm" | "study";
export const SET_AT: Record<SetName, V3> = { dyke: [0, 0, 0], farm: [900, 0, 0], pav: [0, 0, 900], storm: [900, 0, 900], study: [-900, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times by script line ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_DROWN = wl(0, "drowning"), T_WORKER0 = wl(0, "worker"), T_CUT0 = wl(0, "cut"), T_THREE0 = wl(0, "three.");
export const T_YELLOW = wl(1, "yellow"), T_BURST = wl(1, "burst");
export const T_CREWS = wl(2, "crews"), T_GIANT2 = wl(2, "giant"), T_SIXTY = wl(2, "sixty"), T_LONG2 = wl(2, "long.");
export const T_GAO3 = wl(3, "gao"), T_SHAKES = wl(3, "shakes"), T_TOO = wl(3, "too"), T_NEVER = wl(3, "never"), T_BOTTOM = wl(3, "bottom.");
export const T_IDEA4 = wl(4, "idea?"), T_CUT4 = wl(4, "cut"), T_THREE4 = wl(4, "three"), T_SINK4 = wl(4, "sink"), T_ONE4 = wl(4, "one");
export const T_LAUGH = wl(5, "laugh."), T_LITTLE = wl(5, "little"), T_TEASPOONS = wl(5, "teaspoons?");
export const T_GUO6 = wl(6, "guo"), T_SINKS = wl(6, "sinks"), T_ANYWAY = wl(6, "anyway.");
export const T_CARRIES = wl(7, "carries"), T_TWIG = wl(7, "twig."), T_HOLE = wl(7, "hole"), T_BIGGER = wl(7, "bigger.");
export const T_LOSES = wl(8, "loses"), T_JOB = wl(8, "job."), T_BOSS = wl(8, "boss"), T_WHAT8 = wl(8, "what"), T_IDEA8 = wl(8, "idea");
export const T_FIRST = wl(9, "first"), T_DOWN9 = wl(9, "down."), T_POURS = wl(9, "pours,"), T_HALF = wl(9, "half");
export const T_SECOND = wl(10, "second"), T_DROPS = wl(10, "drops"), T_NOW10 = wl(10, "now"), T_TRICKLE = wl(10, "trickle.");
export const T_THIRD = wl(11, "third"), T_IN11 = wl(11, "in"), T_DRY = wl(11, "dry"), T_CLOSED = wl(11, "closed.");
export const T_WHY = wl(12, "why?"), T_WHOLE = wl(12, "whole"), T_FLOATS = wl(12, "floats.");
export const T_EACH = wl(13, "each"), T_FIGHTS13 = wl(13, "fights"), T_LAST = wl(13, "last"), T_THROUGH = wl(13, "through.");
export const T_SHUT = wl(14, "shutting"), T_DOOR = wl(14, "door"), T_STORM = wl(14, "storm,"), T_CRACK = wl(14, "crack"), T_TIME = wl(14, "time.");
export const T_SCHOLAR = wl(15, "scholar,"), T_SHEN = wl(15, "shen"), T_WROTE = wl(15, "wrote"), T_NAME = wl(15, "name.");
export const T_WOULD = wl(16, "would"), T_HIM = wl(16, "him?"), T_FOLLOW = wl(16, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (spliced into the voice between lines 10 and 11) */
export const T_HOLD0 = 39.97, T_HOLD1 = 40.97;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 1: the aerial of the breach, then the drowned hamlet from "burst" */
export const F_FARM1 = F(T_BURST) - 8;
const SETS: SetName[] = ["dyke", "dyke", "dyke", "dyke", "dyke", "pav", "dyke", "dyke", "pav", "dyke", "dyke", "dyke", "study", "study", "storm", "study", "dyke"];
const GOLDEN = new Set([15, 17]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 1 ? (f: number) => (f < F_FARM1 ? "dyke" : "farm") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 6: 8, 7: 8, 9: 8, 10: 10, 13: 10, 15: 10, 16: 10, 17: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the dyke: geometry constants (dyke-set local metres) ----------------
export const RIVER_Y = -1.6, GAP_FLOOR = -6, FIELD_Y = -4.5, POND_Y = -4.2;
export const CREST_Z0 = -5, CREST_Z1 = 6;
export const PLUG_R = 1.0, GIANT_LEN = 90, PIECE_LEN = 18;
/** stack line of the three pieces across the gap (z), and each piece's resting centre height */
export const STACK_Z = -3;
export const PIECE_Y = [GAP_FLOOR + PLUG_R, GAP_FLOOR + 3 * PLUG_R, GAP_FLOOR + 5 * PLUG_R];
/** the giant plug on the crest, west of the gap: centre and the two red cut marks (thirds) */
export const GIANT_HOME: V3 = [-53.5, PLUG_R, 0.5];
export const CUT_MARKS = [-38.5, -68.5];
/** hook only (flash-forward): a red mark right under Gao's axe, near the breach end of the giant */
export const HOOK_MARK = -13.0;

// ---------------- story state: pure functions of (shot, time) ----------------
const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
/** landing times of the three pieces as seen in shot id (line 13 replays them fast) */
export const landT = (id: number): [number, number, number] => (id === 14 ? [T_EACH + 0.25, T_FIGHTS13 + 0.1, T_THROUGH - 0.1] : [T_DOWN9 + 0.05, T_DROPS + 0.2, T_IN11 + 0.35]);
/** story time seen in shot id (line 12 replays the giant plug's float in slow motion) */
export const storyT = (id: number, t: number) => (id === 13 ? T_ANYWAY + 0.1 + (t - A[12] / FPS) * 0.62 : t);
/** height of piece i's centre at story time t (shot id): hanging on the ropes above, then dropped (fast) or lowered (piece 3) */
export const pieceY = (id: number, i: number, t: number): number | null => {
  const L = landT(id)[i], top = 2.4 + i * 0.6, Y = PIECE_Y[i];
  const shown = id === 14 ? t > L - 0.7 : id >= 10 && id !== 13 && (i === 0 || (i === 1 && id >= 11) || (i === 2 && id >= 12));
  if (!shown) return null;
  if (i === 2 && id !== 14) { // lowered gently on the ropes onto almost dry ground
    const u = prog(t, L - 1.3, L); return top + (Y - top) * smooth(u);
  }
  const fall = id === 14 ? 0.4 : 0.5, u = prog(t, L - fall, L);
  return top + (Y - top) * u * u;
};
/** sill height of the stack across the gap at story time t (the top of the highest landed piece) */
export const sillAt = (id: number, t: number) => {
  if (id === 13 || id < 10) return GAP_FLOOR;
  const L = landT(id);
  let s = GAP_FLOOR;
  for (let i = 0; i < 3; i++) s += 2 * PLUG_R * smooth(prog(t, L[i] - 0.05, L[i] + 0.55));
  return s;
};
/** gap half width: 10 m, torn to 12.5 m on "bigger" */
export const gapW = (id: number, t: number) => 6 + 1.5 * (id < 8 || id === 13 ? 0 : id > 8 ? 1 : smooth(prog(t, T_HOLE, T_BIGGER + 0.35)));
/** flow through the gap 0..1.25: head over the sill vs the full head, scaled by the gap width */
export const flowAt = (id: number, t: number) => {
  const head = Math.max(0, RIVER_Y - sillAt(id, t)) / (RIVER_Y - GAP_FLOOR);
  return head * (gapW(id, t) / 6);
};
/** cumulative water travel (m) for texture scroll: integral of the jet speed over the shot's frames (pure: sums from the shot start) */
export const jetSpeed = (flow: number) => (flow <= 0 ? 0 : 2.2 + 6.5 * Math.sqrt(flow));
export const travel = (id: number, f: number) => {
  const s = SHOTS[id - 1]; let d = 40;
  for (let k = s.a - 6; k < f; k++) d += jetSpeed(flowAt(id, storyT(id, k / FPS))) / FPS;
  return d;
};
/** the giant plug: world pose at story time t. phase: crest -> rolled off into the river (at "anyway") -> carried off downstream spinning */
export const T_ROLL0 = T_SINKS + 0.1, T_SPLASH = T_ANYWAY + 0.05, T_DRIFT = T_CARRIES - 0.25;
export const giantAt = (t: number): { p: V3; yaw: number; roll: number; pitch: number; wet: number } => {
  const [hx, hy, hz] = GIANT_HOME;
  if (t < T_ROLL0) return { p: [hx, hy, hz], yaw: 0, roll: 0, pitch: 0, wet: 0 };
  const zW = -13.5, yW = RIVER_Y + 0.25;
  if (t < T_SPLASH) { // roll over the river-side shoulder and down the slope
    const u = prog(t, T_ROLL0, T_SPLASH), w = u * u;
    const z = hz + (zW - hz) * w, y = z > CREST_Z0 ? hy : hy + (yW - hy) * clamp01((CREST_Z0 - z) / (CREST_Z0 - zW));
    return { p: [hx, y, z], yaw: 0, roll: (hz - z) / PLUG_R, pitch: 0, wet: 0 };
  }
  const roll0 = (hz - zW) / PLUG_R, dt = t - T_SPLASH, bob = 0.12 * Math.sin(dt * 2.6);
  const ds = Math.max(0, t - T_DRIFT), v = Math.min(7, 2.2 * ds), dx = ds < 7 / 2.2 ? 1.1 * ds * ds : 1.1 * (7 / 2.2) ** 2 + 7 * (ds - 7 / 2.2);
  const settle = smooth(dt / 0.5), sink = (1 - settle) * -0.9;
  const pull = -2.5 * Math.exp(-(((hx + dx) / 30) ** 2)); // the breach tugs it toward the gap as it passes
  void v;
  return { p: [hx + dx, yW + sink + bob, zW - pull], yaw: 0.06 * ds * ds * (ds < 4 ? 1 : 4 / ds) + 0.08 * Math.sin(dt * 1.3), roll: roll0 + 0.2 * Math.sin(dt * 1.7), pitch: 0.05 * Math.sin(dt * 2.1), wet: 1 };
};
/** the hook's axe: k 0 = raised high, 1 = struck; hits at these story times */
export const CHOPS = [1.2, T_THREE0 + 0.02];
export const axeK = (t: number) => {
  let prev = -1;
  for (const h of CHOPS) {
    if (t < h) {
      if (t > h - 0.2) return ((t - (h - 0.2)) / 0.2) ** 2;              // swing down
      const up = prev < 0 ? 0 : clamp01(1 - (t - prev - 0.15) / 0.5);       // lift back up after the last hit
      return prev < 0 ? -0.15 * smooth(t / 1.0) : up;                      // frame 1: wind-up (k < 0 = even higher)
    }
    prev = h;
  }
  return clamp01(1 - (t - prev - 0.25) / 0.5);
};
/** the PLEASE SUBSCRIBE banner: 0 down, 1 fully up; blown off its poles at the end of the hold */
export const BANNER_UP0 = T_HOLD0 - 0.45, BANNER_GUST = T_HOLD1 - 0.12;
export const bannerAt = (t: number) => ({ up: smooth(prog(t, BANNER_UP0, BANNER_UP0 + 0.3)), fly: Math.max(0, t - BANNER_GUST) });
/** the storm door: open fraction, closing a crack at a time on the words */
export const doorAt = (t: number) => {
  const steps: [number, number][] = [[T_SHUT, 0.72], [T_DOOR, 0.52], [T_STORM, 0.34], [T_CRACK, 0.16], [T_TIME, 0.0]];
  let a = 0.95;
  for (const [ts, v] of steps) { const u = smooth(prog(t, ts - 0.05, ts + 0.22)); a = a + (v - a) * u; }
  return a;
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

// ---------------- people + places (world, feet on the ground) ----------------
export const Dy = (x: number, y: number, z: number) => at("dyke", x, y, z);
const Fa = (x: number, y: number, z: number) => at("farm", x, y, z), Pv = (x: number, y: number, z: number) => at("pav", x, y, z);
const St = (x: number, y: number, z: number) => at("storm", x, y, z), Sd = (x: number, y: number, z: number) => at("study", x, y, z);
/** pavilion floor height (local) */
export const PAV_Y = 0.9;
/** tripod heads over the two gap shoulders (the pieces hang from these) */
export const TRIPOD = [Dy(-9.5, 6.2, STACK_Z), Dy(9.5, 6.2, STACK_Z)];
export const P = {
  gaoHook: Dy(-14, 2 * PLUG_R, 0.55), guoHook: Dy(-12.6, 0, 2.5),
  haul2: [Dy(-31.5, 0, 4.0), Dy(-34.6, 0, 4.1), Dy(-37.7, 0, 3.9)] as V3[], tie2: Dy(-41.5, 2 * PLUG_R, 0.5),
  gao3: Dy(-14.2, 0, 3.4),
  gao4: Dy(-39.2, 0, 3.1),
  pavGuo: Pv(-1.1, PAV_Y, -0.4), pavOff1: Pv(0.5, PAV_Y, -0.9), pavOff2: Pv(1.9, PAV_Y, -0.3),
  guo6: Dy(-66.5, 0, 4.4), push6: [Dy(-54, 0, 2.9), Dy(-58.5, 0, 3.0), Dy(-62.5, 0, 2.9)] as V3[],
  pavBoss: Pv(1.0, PAV_Y, -0.6), pavGuo8: Pv(-0.9, PAV_Y, 0.1),
  gaoSig: Dy(-17.2, 0, 4.2), lowerW: [Dy(-19.5, 0, 2.0), Dy(-22.5, 0, 2.2)] as V3[], lowerE: [Dy(19.5, 0, 2.0), Dy(22.5, 0, 2.2)] as V3[],
  ban: [Dy(13.6, 0, 3.2), Dy(18.4, 0, 3.2)] as V3[],
  gaoTop: Dy(2.5, 0, STACK_Z + 0.2), cheer: [Dy(-15.5, 0, 1.2), Dy(16.5, 0, 1.0)] as V3[],
  stormMan: St(0.35, 0, -0.55),
  shen: Sd(0.0, 0, -0.1),
  gaoEnd: Dy(-1.0, 0, STACK_Z + 0.2),
};
/** camera look point for a face close-up: aims ~.35 m under the given height so the face sits in the upper half (above the caption) */
const eye = (p: V3, h = 1.55): V3 => [p[0], p[1] + h - 0.35, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];

const CAMS: Record<number, Key[]> = {
  // 0 hook: low behind the shouting official, Gao on top of the giant plug with the axe up, the breach roaring behind him;
  //   the axe bites (close on the bundle, 1.3 s), then the second bite on "three" from high behind (the three red marks + breach)
  1: [{ f: 0, s: (f) => dolly(Dy(-19 - 0.012 * f, 5, -1 + 0.02 * f), Dy(-2.8, -1.0, 4.2), pushK(f, 0, 0.0045), { fov: 50, roll: 0.035 }) },
      { f: F(1.3), cut: true, s: (f) => dolly(Dy(-48.6, 2.75, 3.6), Dy(-44.6, 2.2, 0.7), pushK(f, F(1.3), 0.004, 0.008, 25), { fov: 40, roll: -0.04 }) },
      { f: F(T_THREE0) - 9, cut: true, s: (f) => dolly(Dy(-70, 7.5, 12), Dy(-36, 0.5, -1.5), pushK(f, F(T_THREE0) - 9, 0.004), { fov: 48, roll: 0.03 }) }],
  // 1 Northern China: high aerial of the river and the breach pouring onto the fields; then the drowned hamlet
  2: [{ f: A[1], s: (f) => dolly(Dy(-60, 46, 78), Dy(8, -4, -6), pushK(f, A[1], 0.003), { fov: 50, roll: 0.03 }) },
      { f: F_FARM1, cut: true, s: (f) => dolly(Fa(-3.5, 1.4, 1.5), Fa(4.2, 2.2, -11), pushK(f, F_FARM1, 0.0035), { fov: 46, roll: -0.03 }) }],
  // 2 crews tie the giant plug: low along the crest past the haulers; on "sixty paces long" rise and look down its whole length
  3: [{ f: A[2], s: (f) => dolly(Dy(-26.5, 1.3, 8.2), Dy(-35.5, 1.35, 2.2), pushK(f, A[2], 0.0035), { fov: 46, roll: 0.03 }) },
      { f: F(T_SIXTY) - 8, dur: 36, s: (f) => dolly(Dy(-8.5, 6.5, 7.0), Dy(-62, 0.4, 0.2), pushK(f, F(T_SIXTY) - 8, 0.003), { fov: 42, roll: -0.03 }) }],
  // 3 Gao shakes his head by the breach (close); "never reach the bottom": down into the torrent
  4: [{ f: A[3], s: (f) => dolly(off(P.gao3, -2.6, 1.55, 2.7), eye(P.gao3, 1.65), pushK(f, A[3], 0.003, 0.007, 30), { fov: 38, roll: -0.03 }) },
      { f: F(T_NEVER) - 8, cut: true, s: (f) => dolly(Dy(-14, 6, 10), Dy(0, -3.5, 1), pushK(f, F(T_NEVER) - 8, 0.004), { fov: 46, roll: 0.04 }) }],
  // 4 his idea: Gao at the plug, red marks pop at the thirds; "sink them one after another": over the breach from the river
  5: [{ f: A[4], s: (f) => dolly(off(P.gao4, 3.2, 1.55, 3.6), off(P.gao4, -2.0, 1.45, -1.2), pushK(f, A[4], 0.003, 0.0065, 30), { fov: 42, roll: 0.03 }) },
      { f: F(T_SINK4) - 8, cut: true, s: (f) => dolly(Dy(-9, -1.2, 33), Dy(0, -2.2, -3), pushK(f, F(T_SINK4) - 8, 0.0035), { fov: 44, roll: -0.03 }) }],
  // 5 the officials laugh in the pavilion; punch on the one with the spoon at "teaspoons"
  6: [{ f: A[5], s: (f) => dolly(Pv(0.6, 2.25, 5.4), Pv(0.4, 2.0, -0.5), pushK(f, A[5], 0.003), { fov: 44, roll: -0.03 }) },
      { f: F(T_TEASPOONS) - 9, cut: true, s: (f) => dolly(off(P.pavOff2, 0.6, 1.55, 2.6), eye(P.pavOff2, 1.6), pushK(f, F(T_TEASPOONS) - 9, 0.003, 0.008, 22), { fov: 37, roll: 0.04 }) }],
  // 6 Guo sinks it anyway: Guo points (close, the plug behind), then from the river at water level as it rolls in
  7: [{ f: A[6], s: (f) => dolly(off(P.guo6, 2.8, 1.5, 2.6), eye(P.guo6, 1.75), pushK(f, A[6], 0.003, 0.007, 28), { fov: 38, roll: 0.03 }) },
      { f: F(T_SINKS) - 6, cut: true, s: (f) => dolly(Dy(-30, RIVER_Y + 2.6, -33), Dy(-50, -0.4, -9), pushK(f, F(T_SINKS) - 6, 0.0035), { fov: 50, roll: -0.03 }) }],
  // 7 the river carries it off like a twig (high, following); the hole tears wider
  8: [{ f: A[7], s: (f) => { const g = giantAt(f / FPS).p; return dolly(Dy(g[0] - 22, 13, -46), Dy(g[0] + 6, RIVER_Y, g[2] + 1), pushK(f, A[7], 0.002), { fov: 46, roll: 0.03 }); } },
      { f: F(T_HOLE) - 8, cut: true, s: (f) => dolly(Dy(4, -1.4, 37), Dy(0, -2.2, -3), pushK(f, F(T_HOLE) - 8, 0.004, 0.008, 22), { fov: 48, roll: -0.04 }) }],
  // 8 Guo loses his job (hat flies); his boss asks (close)
  9: [{ f: A[8], s: (f) => dolly(Pv(0.1, 1.8 + PAV_Y, 7.4), Pv(0.05, 1.45 + PAV_Y, -0.3), pushK(f, A[8], 0.002), { fov: 46, roll: 0.03 }) },
      { f: F(T_BOSS) - 8, cut: true, s: (f) => dolly(off(P.pavBoss, -0.8, 1.6, 2.6), eye(P.pavBoss, 1.6), pushK(f, F(T_BOSS) - 8, 0.003, 0.007, 30), { fov: 37, roll: -0.04 }) }],
  // 9 Gao's first piece: low from the flooded side looking up into the breach as it drops; then down onto the half-strength pour
  10: [{ f: A[9], s: (f) => dolly(Dy(-2.5, -1.4, 37), Dy(0, -2.2, -3), pushK(f, A[9], 0.003), { fov: 48, roll: 0.03 }) },
       { f: F(T_POURS) - 8, cut: true, s: (f) => dolly(Dy(9 - 0.03 * (f - F(T_POURS)), 1.2, 38), Dy(0, -2.6, -3), pushK(f, F(T_POURS) - 8, 0.003, 0.006, 25), { fov: 38, roll: -0.03 }) }],
  // 10 the second piece drops in (from upstream, high); the trickle + the PLEASE SUBSCRIBE banner across the gap
  11: [{ f: A[10], s: (f) => dolly(Dy(13 - 0.03 * (f - A[10]), 6.5, 24), Dy(-1, -2.6, -3), pushK(f, A[10], 0.0035), { fov: 44, roll: 0.03 }) },
       { f: F(T_NOW10) - 6, cut: true, s: (f) => dolly(Dy(9.5, -0.4, 15.5), Dy(15.8, 1.7, 2.6), pushK(f, F(T_NOW10) - 6, 0.0028), { fov: 46, roll: -0.03 }) }],
  // 11 the third piece is lowered onto almost dry ground (low from the field side); hole closed: Gao on top, the crews cheer
  12: [{ f: A[11], s: (f) => dolly(Dy(-5.5, -3.3, 21), Dy(2, 0.6, -2.5), pushK(f, A[11], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_CLOSED) - 9, cut: true, s: (f) => dolly(off(P.gaoTop, 1.8, 1.5, 3.2), eye(P.gaoTop, 1.6), pushK(f, F(T_CLOSED) - 9, 0.003, 0.008, 25), { fov: 38, roll: 0.04 }) }],
  // 12 why: the giant plug again (slow), the whole river shoving its long side, at water level; it rides up and floats
  13: [{ f: A[12], s: (f) => dolly(Sd(0.45 + 0.002 * (f - A[12]), 1.6, 1.5), Sd(-0.72, 1.38, -2.4), pushK(f, A[12], 0.0012), { fov: 50, roll: -0.03 }) }],
  // 13 each short piece: close on the board as the three pieces are chalked in
  14: [{ f: A[13], s: (f) => dolly(Sd(1.9, 1.75, -0.5), Sd(-0.2, 1.5, -2.55), pushK(f, A[13], 0.0035), { fov: 42, roll: 0.03 }) }], // over Gao's shoulder from the right, tighter on the board
  // 14 a door in a storm, shut a crack at a time (inside, looking at the door)
  15: [{ f: A[14], s: (f) => dolly(St(1.6, 1.45, 3.4), St(0.1, 1.3, -1.2), pushK(f, A[14], 0.0035, 0.007, 30), { fov: 44, roll: -0.03 }) }],
  // 15 Shen Kuo writes the worker's name
  16: [{ f: A[15], s: (f) => dolly(Sd(-1.5, 1.55, 1.9), Sd(0.25, 1.2, -0.75), pushK(f, A[15], 0.003), { fov: 42, roll: 0.03 }) },
       { f: F(T_WROTE) - 6, cut: true, s: (f) => dolly(Sd(0.95, 1.5, 0.05), Sd(0.35, 0.86, -0.8), pushK(f, F(T_WROTE) - 6, 0.004, 0.007, 30), { fov: 38, roll: -0.04 }) }],
  // 16 ending, golden: Gao on the closed breach at sunset, low and rising; the question hangs above
  17: [{ f: A[16], s: (f) => dolly(Dy(-1.6, 0.6, 1.6), Dy(-0.9, 1.5, STACK_Z), pushK(f, A[16], 0.0025), { fov: 46, roll: 0.02 }) }],
};

const KICKS: [number, number][] = [[CHOPS[0], 0.5], [CHOPS[1], 0.8], [T_SPLASH, 0.8], [T_BIGGER, 0.7], [T_JOB, 0.5], [landT(10)[0], 0.8], [landT(11)[1], 0.7], [T_CLOSED, 0.5], [T_TIME, 0.5]];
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
  { f: 0, cInf: 9, focus: () => eyesOf(P.gaoHook, 1.6) }, { f: F(1.3), cInf: 12 }, { f: F(T_THREE0) - 9, cInf: 6 },
  { f: A[1], cInf: 4 }, { f: F_FARM1, cInf: 7 },
  { f: A[2], cInf: 9 }, { f: F(T_SIXTY) - 8, dur: 30, cInf: 6 },
  { f: A[3], cInf: 13 }, { f: F(T_NEVER) - 8, cInf: 4 },
  { f: A[4], cInf: 11, focus: () => eyesOf(P.gao4, 1.6) }, { f: F(T_SINK4) - 8, cInf: 4 },
  { f: A[5], cInf: 10 }, { f: F(T_TEASPOONS) - 9, cInf: 13 },
  { f: A[6], cInf: 13 }, { f: F(T_SINKS) - 6, cInf: 7 },
  { f: A[7], cInf: 5 }, { f: F(T_HOLE) - 8, cInf: 4 },
  { f: A[8], cInf: 11 }, { f: F(T_BOSS) - 8, cInf: 13 },
  { f: A[9], cInf: 4 }, { f: F(T_POURS) - 8, cInf: 4 },
  { f: A[10], cInf: 3 }, { f: F(T_NOW10) - 6, cInf: 8, focus: () => Dy(16, 2.0, 3.2) },
  { f: A[11], cInf: 7 }, { f: F(T_CLOSED) - 9, cInf: 13 },
  { f: A[12], cInf: 8 }, { f: F(T_FLOATS) - 10, cInf: 11 },
  { f: A[13], cInf: 4 }, { f: A[14], cInf: 11 },
  { f: A[15], cInf: 11, focus: () => eyesOf(P.shen, 1.45) }, { f: F(T_WROTE) - 6, cInf: 13 },
  { f: A[16], cInf: 7, focus: () => eyesOf(P.gaoEnd, 1.6) },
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
  { a: 0, b: F(1.3), kind: "rope", pos: Dy(-55.6, 0, 4.6), yaw: 0.4 },
  { a: A[15], b: F(T_WROTE) - 6, kind: "books", pos: Sd(-0.95, 0.84, 0.75), yaw: 0.2 },
];
