// Timeline of "The Pigeons That Quit the Navy": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0035 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   deck     - USS Langley flight deck at sea (y 0 = deck, ocean at -7): the pigeon house on the stern between two big guns
//   yard     - Norfolk Navy Yard: concrete quay, drydock with a hull in it, two tall gantry cranes (perch at the jib), water
//   chart    - the ship's chart room: the wall chart (pin = home, ship icon sails away)
//   street   - the cat gag: OLD house, NEW house, a moving van
//   quarters - inside the pigeon house, now the executive officer's bunk
import { LINE_T, VOICE_S, WORDS } from "./timing";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
export type SetName = "deck" | "yard" | "chart" | "street" | "quarters";
export const SET_AT: Record<SetName, V3> = { deck: [0, 0, 0], yard: [600, 0, 0], chart: [0, 0, 600], street: [600, 0, 600], quarters: [-600, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];
export { F };

// ---------------- story state: word times by script line (words repeat across lines) ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** time of the n-th `word` inside script line `line` */
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_FLOCK = wl(0, "flock"), T_NOT0 = wl(0, "not"), T_LANGLEY = wl(1, "langley"), T_AMERICA = wl(1, "america's"), T_OWN = wl(2, "own");
export const T_PIGEON2 = wl(2, "pigeon"), T_NORFOLK3 = wl(3, "norfolk"), T_TRAIN = wl(3, "train"), T_HOUSE4 = wl(4, "house"), T_GUNS = wl(4, "guns"), T_BETWEEN = wl(4, "between");
export const T_SEA5 = wl(5, "sea"), T_RENT = wl(5, "rent"), T_BEST = wl(5, "best"), T_TANGIER = wl(6, "tangier"), T_RELEASED = wl(6, "released"), T_HOME6 = wl(6, "home");
export const T_QUICK = wl(7, "quick"), T_WHERE7 = wl(7, "where"), T_NORFOLK8 = wl(8, "norfolk"), T_STRAIGHT = wl(8, "straight"), T_SETTLE = wl(9, "settle"), T_CRANES = wl(9, "cranes");
export const T_SIR = wl(10, "sir"), T_GOOD = wl(10, "good"), T_NOT10 = wl(10, "not"), T_QM = wl(11, "quartermaster"), T_FLOWN = wl(11, "flown"), T_FETCH = wl(11, "fetch");
export const T_DARK = wl(12, "dark"), T_CATCH12 = wl(12, "catch"), T_PLACE = wl(13, "place"), T_SHIP13 = wl(13, "ship"), T_NEVER13 = wl(13, "never");
export const T_CAT = wl(14, "cat"), T_WALKING = wl(14, "walking"), T_OLD = wl(14, "old"), T_NEVER15 = wl(15, "never"), T_SEA15 = wl(15, "sea");
export const T_STERN16 = wl(16, "stern"), T_EXEC = wl(16, "executive"), T_SLEEPS = wl(17, "sleeps"), T_PHOUSE = wl(17, "house"), T_HOPE = wl(17, "hope"), T_CLEANED = wl(17, "cleaned");

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 9: the flock over open sea, then over Norfolk from "Norfolk" */
export const F_NORF9 = F(T_NORFOLK8) - 6;
const SETS: SetName[] = ["deck", "deck", "deck", "yard", "deck", "deck", "deck", "deck", "deck", "yard",
  "deck", "yard", "yard", "chart", "street", "yard", "deck", "quarters"];
const GOLDEN = new Set([13, 18]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 8 ? (f: number) => (f < F_NORF9 ? "deck" : "yard") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 4: 8, 5: 8, 7: 10, 11: 8, 12: 8, 13: 10, 14: 8, 15: 8, 16: 8, 17: 8, 18: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- props: pure functions of (shot id, story time) ----------------
const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
/** the pigeon house sign: 0 = NO RENT, 1 = EXECUTIVE OFFICER */
export const signAt = (id: number, t: number) => (id === 17 ? prog(t, T_EXEC - 0.15, T_EXEC + 0.05) : id === 18 ? 1 : 0);
/** chart ship icon: 0 at the home pin .. 1 far out at sea */
export const chartShipAt = (t: number) => smooth(prog(t, LINE_T[13] + 0.3, T_NEVER13 + 1.2));
/** the biplane: world pose for the shot (or null) */
export const planeAt = (id: number, t: number): { set: SetName; p: V3; yaw: number; pitch: number; roll: number; prop: boolean } | null => {
  if (id === 2) return { set: "deck", p: [-1.5, 0, -24], yaw: Math.PI, pitch: 0, roll: 0, prop: t > T_AMERICA - 0.5 };
  if (id === 12) {
    if (t < T_FETCH - 0.3) { const u = prog(t, LINE_T[11] - 0.2, T_FETCH - 0.3); return { set: "yard", p: [-40 + 70 * u, 26 - 14 * u, 10 - 8 * u], yaw: Math.PI / 2, pitch: -0.12, roll: 0.15 * Math.sin(u * 6), prop: true }; }
    return { set: "yard", p: [10.5, 0, 1.0], yaw: Math.PI / 2 + 0.5, pitch: 0, roll: 0, prop: true };
  }
  return null;
};
/** the Langley under way off Norfolk (line 16): x along the water */
export const shipSailX = (t: number) => 10 - 40 * prog(t, LINE_T[15] - 0.3, LINE_T[16] + 0.2);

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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
void zoom; void rolled;

// ---------------- people + props (world, feet on the ground) ----------------
const De = (x: number, y: number, z: number) => at("deck", x, y, z), Ya = (x: number, y: number, z: number) => at("yard", x, y, z);
const Ch = (x: number, y: number, z: number) => at("chart", x, y, z), St = (x: number, y: number, z: number) => at("street", x, y, z), Qu = (x: number, y: number, z: number) => at("quarters", x, y, z);
/** pigeon house: centre of its front face (faces -z, toward the bow); the stern edge is z 9.5 */
export const LOFT = De(0, 0, 6.2);
/** crane jib perch (yard), height 20.4; the low cross beam of the near crane, height 6.2 */
export const JIB = Ya(-16, 20.4, 0), BEAM = Ya(-6, 6.25, 14), RAIL = Ya(4.0, 1.14, -12.8);
export const P = {
  // deck
  dSail0: De(-0.75, 0, 3.7), dOff0: De(0.72, 0, 3.4),
  dSail2: De(-0.6, 0, -6.2), dOff2: De(0.7, 0, -6.6), dCrew2: De(2.6, 0, -9.0),
  dSail4: De(-0.5, 0, 3.4),
  dSail6: De(7.0, 0, 3.6), dOff6: De(8.3, 0, 4.0),
  dSail7: De(-0.62, 0, 3.8), dOff7: De(0.62, 0, 4.0),
  dSail10: De(-1.05, 0, 3.6), dOff10: De(1.0, 0, 3.3),
  dOff16: De(-2.0, 0, 4.4), dSail16: De(1.6, 0, 3.9),
  // yard
  ySail3: Ya(3.0, 0, 8.0), yQM11: Ya(6.6, 0, 5.0), yQM12: Ya(-1.2, 0, 7.0),
  // chart, street, quarters
  cSail: Ch(-1.35, 0, -1.7), sSail: St(1.7, 0, 3.0), qOff: Qu(-0.2, 0.05, -0.55),
};
/** the chart: home pin, the NORFOLK label; the street: OLD door, NEW door */
export const CHART = Ch(0, 2.0, -2.45), PIN = Ch(-0.55, 2.2, -2.4), TABLE = Ch(0, 0.95, -0.8);
export const OLDH = St(-3.4, 0, -3.0), NEWH = St(3.4, 0, -3.0);

const eye = (p: V3, h = 1.6): V3 => [p[0], p[1] + h, p[2]];
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];

const CAMS: Record<number, Key[]> = {
  // 0 hook: the sailor flinging the whole flock out of the pigeon house, the officer aghast; macro on the burst at 1.2 s; then the flock gone
  1: [{ f: 0, s: (f) => dolly(De(0.0, 1.45, -2.6), De(0.0, 1.3, 5.0), pushK(f, 0, 0.0045), { fov: 52, roll: 0.03 }) },
      { f: F(1.2), cut: true, s: (f) => dolly(De(0.75, 1.45, 3.2), De(0.0, 1.55, 6.2), pushK(f, F(1.2), 0.004, 0.008, 22), { fov: 38, roll: -0.04 }) },
      { f: F(T_NOT0) - 4, cut: true, s: (f) => dolly(De(0.1, 1.5, -3.0), De(0.2, 2.3, 16), pushK(f, F(T_NOT0) - 4, 0.003), { fov: 50, roll: 0.03 }) }],
  // 1 1922, USS Langley: outside the hull, then glide down to a low heroic wide along the flight deck
  2: [{ f: A[1], s: (f) => dolly(De(48, 2.5, 4), De(8, -2.5, -26), pushK(f, A[1], 0.0025), { fov: 50, roll: 0.03 }) },
      { f: F(T_AMERICA) - 6, dur: 38, s: (f) => dolly(De(6.5, 1.0, -50), De(-1.0, 2.2, -18), pushK(f, F(T_AMERICA) - 6, 0.003), { fov: 52, roll: -0.03 }) }],
  // 2 messages by pigeon: sailor with a pigeon on his hat, the officer's notepad, baskets of birds
  3: [{ f: A[2], s: (f) => dolly(De(0.5, 1.6, -0.6), De(0.05, 1.65, -6.5), pushK(f, A[2], 0.003), { fov: 44, roll: -0.03 }) },
      { f: F(T_OWN) - 8, cut: true, s: (f) => dolly(De(-0.3, 1.95, -3.4), up(P.dSail2, 1.72), pushK(f, F(T_OWN) - 8, 0.003, 0.008, 25), { fov: 38, roll: 0.04 }) }],
  // 3 Norfolk: the ship in drydock, the cranes, the flock training around them; tilt up
  4: [{ f: A[3], s: (f) => dolly(Ya(0, 10, 38), Ya(-22, 0, 6), pushK(f, A[3], 0.0025), { fov: 52, roll: 0.03 }) },
      { f: F(T_TRAIN) - 14, dur: 32, s: (f) => dolly(Ya(2, 4, 30), Ya(-18, 10, 6), pushK(f, F(T_TRAIN) - 14, 0.003), { fov: 52, roll: -0.02 }) }],
  // 4 into the little house on the stern between the big guns: high, then swing to a gun barrel on "guns"
  5: [{ f: A[4], s: (f) => dolly(De(0.4, 3.6, -2.6), De(0.0, 1.3, 6.8), pushK(f, A[4], 0.003), { fov: 50, roll: 0.03 }) },
      { f: F(T_GUNS) - 10, cut: true, s: (f) => dolly(De(-9.5, 1.6, 15.5), De(-3.0, 1.9, 6.8), pushK(f, F(T_GUNS) - 10, 0.0025, 0.005, 25), { fov: 52, roll: -0.04 }) }],
  // 5 sea view, free meals, no rent: side of the house with the sea behind, punch onto the sign on "rent"
  6: [{ f: A[5], s: (f) => dolly(De(3.2, 1.45, 4.0), De(0.2, 1.5, 7.0), pushK(f, A[5], 0.0035), { fov: 40, roll: 0.03 }) },
      { f: F(T_RENT) - 8, cut: true, s: (f) => dolly(De(0.3, 2.0, 2.7), De(0.0, 2.15, 6.2), pushK(f, F(T_RENT) - 8, 0.003, 0.009, 28), { fov: 40, roll: -0.04 }) }],
  // 6 off Tangier Island: at the stern rail, the island on the horizon; the flock is released
  7: [{ f: A[6], s: (f) => dolly(De(5.6, 1.8, -3.8), De(10.0, 1.15, 14), pushK(f, A[6], 0.003), { fov: 46, roll: -0.03 }) },
      { f: F(T_RELEASED) - 8, dur: 30, s: (f) => dolly(De(6.2, 1.7, -5.4), De(12.4, 1.4, 16), pushK(f, F(T_RELEASED) - 8, 0.003), { fov: 50, roll: 0.03 }) }],
  // 7 quick question: low angle on the two looking up at an empty sky, a big "?" pops
  8: [{ f: A[7], s: (f) => dolly(De(0.2, 1.0, -2.6), De(0.0, 2.0, 5.5), pushK(f, A[7], 0.0035), { fov: 46, roll: 0.04 }) },
      { f: F(T_WHERE7) - 6, cut: true, s: (f) => dolly(De(0.0, 1.1, -2.2), De(0.0, 2.3, 5.0), pushK(f, F(T_WHERE7) - 6, 0.003, 0.006, 25), { fov: 50, roll: -0.03 }) }],
  // 8 not the ship: the flock over open sea (tracking), then over Norfolk heading for the cranes
  9: [{ f: A[8], s: (f) => { const x = flockX(f / FPS); return dolly(De(x + 7, 9, 118), De(x - 3, 9.6, 132), 1, { fov: 46, roll: 0.03 }); } },
      { f: F_NORF9, cut: true, s: (f) => dolly(Ya(14, 2.0, 30), Ya(-5, 12, -4), pushK(f, F_NORF9, 0.003), { fov: 52, roll: -0.03 }) }],
  // 9 they settle way up on the cranes: worm's eye up the crane, then the perch up top
  10: [{ f: A[9], s: (f) => dolly(Ya(1.5, 0.9, 6.5), Ya(-6.5, 18, -0.5), pushK(f, A[9], 0.003), { fov: 52, roll: 0.04 }) },
       { f: F(T_CRANES) - 10, cut: true, s: (f) => dolly(Ya(-13.5, 21.3, 5.0), up(JIB, 0.3), pushK(f, F(T_CRANES) - 10, 0.003, 0.008, 25), { fov: 40, roll: -0.03 }) }],
  // 10 "Sir, the birds have gone home." "Good. Where is home?" "Not here."
  11: [{ f: A[10], s: (f) => dolly(De(0.2, 1.6, -2.0), De(0.0, 1.6, 3.4), pushK(f, A[10], 0.003), { fov: 44, roll: 0.03 }) },
       { f: F(T_GOOD) - 6, cut: true, s: (f) => dolly(De(-0.2, 1.75, 0.6), eye(P.dOff10, 1.62), pushK(f, F(T_GOOD) - 6, 0.003), { fov: 38, roll: -0.03 }) },
       { f: F(T_NOT10) - 6, cut: true, s: (f) => dolly(De(0.2, 1.7, 0.9), eye(P.dSail10, 1.5), pushK(f, F(T_NOT10) - 6, 0.003, 0.009, 22), { fov: 36, roll: 0.04 }) }],
  // 11 the pigeon quartermaster flown down: the biplane over the yard, then him with his net
  12: [{ f: A[11], s: (f) => dolly(Ya(10, 1.4, 16), Ya(-8, 15, 4), pushK(f, A[11], 0.0025), { fov: 54, roll: -0.03 }) },
       { f: F(T_FETCH) - 10, cut: true, s: (f) => dolly(Ya(7.3, 1.7, 9.0), eye(P.yQM11, 1.5), pushK(f, F(T_FETCH) - 10, 0.003, 0.007, 25), { fov: 40, roll: 0.03 }) }],
  // 12 after dark: lantern under the crane, birds asleep up top; the net on "catch"
  13: [{ f: A[12], s: (f) => dolly(Ya(2.2, 1.3, 13.5), Ya(-3.2, 4.2, 3), pushK(f, A[12], 0.003), { fov: 52, roll: 0.03 }) },
       { f: F(T_CATCH12) - 8, cut: true, s: (f) => dolly(Ya(0.2, 1.55, 10.2), eye(P.yQM12, 1.35), pushK(f, F(T_CATCH12) - 8, 0.003, 0.008, 25), { fov: 40, roll: -0.04 }) }],
  // 13 homing logic: the chart, pin = home; the ship icon sails off and the pigeon points at the empty pin
  14: [{ f: A[13], s: (f) => dolly(Ch(1.4, 1.6, 2.6), Ch(0.0, 1.75, -2.2), pushK(f, A[13], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_SHIP13) - 10, dur: 30, s: (f) => dolly(Ch(0.1, 2.6, 1.6), Ch(-0.2, 2.9, -2.4), pushK(f, F(T_SHIP13) - 10, 0.0008), { fov: 44, roll: -0.03 }) }],
  // 14 moving house with a cat: the street, the cat trots back to the OLD house
  15: [{ f: A[14], s: (f) => dolly(St(0.6, 1.7, 15), St(0.0, 1.9, -2.5), pushK(f, A[14], 0.003), { fov: 50, roll: -0.03 }) },
       { f: F(T_OLD) - 10, cut: true, s: (f) => dolly(St(-1.4, 1.2, 3.4), up(OLDH, 0.9), pushK(f, F(T_OLD) - 10, 0.003, 0.008, 22), { fov: 40, roll: 0.04 }) }],
  // 15 never go to sea again: birds on the crane beam, the ship sails off without them
  16: [{ f: A[15], s: (f) => dolly(Ya(4.0, 2.4, -4.5), Ya(4.0, 0.6, -40), pushK(f, A[15], 0.002), { fov: 46, roll: 0.03 }) },
       { f: F(T_NEVER15) - 8, dur: 30, s: (f) => dolly(Ya(4.0, 2.0, -6.5), Ya(3.5, 0.8, -40), pushK(f, F(T_NEVER15) - 8, 0.002), { fov: 42, roll: -0.02 }) }],
  // 16 the little house becomes the executive officer's quarters: the officer moves in, the sign changes
  17: [{ f: A[16], s: (f) => dolly(De(-3.6, 1.5, 0.4), De(-0.4, 1.6, 6.2), pushK(f, A[16], 0.003), { fov: 46, roll: -0.03 }) },
       { f: F(T_EXEC) - 10, cut: true, s: (f) => dolly(De(-0.9, 2.0, 3.4), De(0.0, 2.25, 6.2), pushK(f, F(T_EXEC) - 10, 0.003, 0.008, 28), { fov: 38, roll: 0.03 }) }],
  // 17 the XO asleep in the pigeon house; "hope they cleaned it"
  18: [{ f: A[17], s: (f) => dolly(Qu(0.2, 1.45, 2.6), Qu(-0.1, 1.3, -0.6), pushK(f, A[17], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_HOPE) - 8, cut: true, s: (f) => dolly(Qu(-0.5, 1.45, 2.1), Qu(-0.2, 1.4, -0.55), pushK(f, F(T_HOPE) - 8, 0.003, 0.008, 25), { fov: 40, roll: -0.04 }) }],
};
/** line 9: the flock's x over open sea (they fly toward -x), the camera tracks it */
export const flockX = (t: number) => -40 * (t - LINE_T[8]);

// impact kicks: [time s, strength 0.5-0.8]
const KICKS: [number, number][] = [[T_FLOCK, 0.7], [T_OWN, 0.4], [T_GUNS, 0.6], [T_RENT, 0.6], [T_RELEASED, 0.5], [T_WHERE7, 0.6],
  [T_CRANES, 0.5], [T_NOT10, 0.6], [T_FETCH, 0.4], [T_CATCH12, 0.6], [T_OLD, 0.5], [T_EXEC, 0.6], [T_CLEANED, 0.6]];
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
const eyesOf = (p: V3, h = 1.6): V3 => [p[0], p[1] + h, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: () => eyesOf(P.dSail0) }, { f: F(1.2), cInf: 12, focus: () => up(LOFT, 1.5) }, { f: F(T_NOT0) - 4, cInf: 6, focus: () => eyesOf(P.dOff0) },
  { f: A[1], cInf: 5 }, { f: F(T_AMERICA) - 6, dur: 30, cInf: 6 },
  { f: A[2], cInf: 10, focus: () => eyesOf(P.dSail2) }, { f: F(T_OWN) - 8, cInf: 13 },
  { f: A[3], cInf: 5 }, { f: F(T_TRAIN) - 14, dur: 30, cInf: 6 },
  { f: A[4], cInf: 7, focus: () => up(LOFT, 1.0) }, { f: F(T_GUNS) - 10, cInf: 10 },
  { f: A[5], cInf: 11 }, { f: F(T_RENT) - 8, cInf: 13 },
  { f: A[6], cInf: 8, focus: () => eyesOf(P.dSail6) }, { f: F(T_RELEASED) - 8, dur: 30, cInf: 7, focus: () => eyesOf(P.dSail6) },
  { f: A[7], cInf: 9, focus: () => eyesOf(P.dSail7) }, { f: F(T_WHERE7) - 6, cInf: 8, focus: () => eyesOf(P.dSail7) },
  { f: A[8], cInf: 6 }, { f: F_NORF9, cInf: 5 },
  { f: A[9], cInf: 6 }, { f: F(T_CRANES) - 10, cInf: 12 },
  { f: A[10], cInf: 9, focus: () => eyesOf(P.dSail10) }, { f: F(T_GOOD) - 6, cInf: 13 }, { f: F(T_NOT10) - 6, cInf: 14 },
  { f: A[11], cInf: 6 }, { f: F(T_FETCH) - 10, cInf: 12 },
  { f: A[12], cInf: 8, focus: () => eyesOf(P.yQM12) }, { f: F(T_CATCH12) - 8, cInf: 12 },
  { f: A[13], cInf: 9 }, { f: F(T_SHIP13) - 10, dur: 30, cInf: 11 },
  { f: A[14], cInf: 7 }, { f: F(T_OLD) - 10, cInf: 12 },
  { f: A[15], cInf: 7, focus: () => RAIL }, { f: F(T_NEVER15) - 8, dur: 30, cInf: 8, focus: () => RAIL },
  { f: A[16], cInf: 9, focus: () => eyesOf(P.dOff16) }, { f: F(T_EXEC) - 10, cInf: 12 },
  { f: A[17], cInf: 10 }, { f: F(T_HOPE) - 8, cInf: 13 },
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
  { a: 0, b: F(1.2), kind: "basket", pos: De(-1.0, 0, 0.6), yaw: 0.4 },
  { a: A[2], b: F(T_OWN) - 8, kind: "basket", pos: De(1.45, 0, -3.2), yaw: -0.3 },
  { a: A[5], b: F(T_RENT) - 8, kind: "seed", pos: De(1.7, 0, 5.0), yaw: 0.2 },
  { a: A[6], b: A[7], kind: "basket", pos: De(6.9, 0, 0.6), yaw: 0.5 },
  { a: A[10], b: F(T_GOOD) - 6, kind: "rope", pos: De(-1.0, 0, -0.6), yaw: 0.3 },
  { a: A[12], b: F(T_CATCH12) - 8, kind: "bollard", pos: Ya(1.0, 0, 11.5), yaw: 0 },
  { a: A[14], b: F(T_OLD) - 10, kind: "boxes", pos: St(2.6, 0, 7.6), yaw: 0.3 },
  { a: A[16], b: F(T_EXEC) - 10, kind: "rope", pos: De(-2.4, 0, 1.6), yaw: -0.4 },
];
