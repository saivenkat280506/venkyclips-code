// Timeline of "The Woman Who Crawled Around a Field": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0035 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
//   field - the Tichborne estate (y 0): the stone manor with steps and the yard (z < -26), the gate in the hedge (z -26), the field,
//           the big oak, the stream with its banks, the crawl path (CRAWL) that loops gate -> oak -> stream -> gate; THE CRAWLS sign
//   hall  - inside the manor: the big hearth (fire), the long table (bread / empty in 1796), tapestry, window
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
export type SetName = "field" | "hall";
export const SET_AT: Record<SetName, V3> = { field: [0, 0, 0], hall: [600, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];
export { F };

// ---------------- word times by script line ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_CRAWLED = wl(0, "crawled"), T_LADY1 = wl(1, "lady"), T_SICK = wl(1, "sick"), T_BREAD = wl(2, "bread"), T_POOR2 = wl(2, "poor");
export const T_ROGER3 = wl(3, "roger"), T_NOT3 = wl(3, "not"), T_PULLS = wl(4, "pulls"), T_STICK = wl(4, "stick"), T_FIRE4 = wl(4, "fire");
export const T_WALK5 = wl(5, "walk"), T_OUT5 = wl(5, "out"), T_GIGGLE = wl(6, "giggle"), T_CANT = wl(6, "can't"), T_IS6 = wl(6, "is"), T_NAP = wl(6, "nap");
export const T_DOWN7 = wl(7, "down"), T_KNEES = wl(7, "knees"), T_CRAWL8 = wl(8, "crawl"), T_SHORTER = wl(9, "shorter"), T_KEEPS = wl(9, "keeps");
export const T_OAK = wl(10, "oak"), T_STREAM = wl(10, "stream"), T_GATE = wl(10, "gate"), T_DIES11 = wl(11, "dies"), T_CIRCLED = wl(11, "circled"), T_ACRES = wl(11, "acres");
export const T_STARES = wl(12, "stares"), T_HOW12 = wl(12, "how"), T_WALK13 = wl(13, "walk"), T_NEVER13 = wl(13, "never"), T_WHAT13 = wl(13, "what");
export const T_CURSE = wl(14, "curse"), T_STOP14 = wl(14, "stop"), T_DIES14 = wl(14, "dies"), T_MARCH = wl(15, "march"), T_FLOUR = wl(15, "flour");
export const T_1796 = wl(16, "six"), T_STOPS = wl(16, "stops"), T_1830 = wl(17, "thirties"), T_START17 = wl(17, "start"), T_CASE = wl(17, "case");
export const T_CRAWLS = wl(18, "crawls"), T_STOOD = wl(18, "stood"), T_WON = wl(18, "won");

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
/** line 2: the estate wide, then inside to Mabella by the fire from "Lady" */
export const F_IN2 = F(T_LADY1) - 6;
const SETS: SetName[] = ["field", "field", "hall", "hall", "hall", "field", "field", "field", "field", "field", "field", "field", "field", "field",
  "hall", "field", "hall", "field", "field"];
const GOLDEN = new Set([15, 18]);
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: GOLDEN.has(i + 1) ? "golden" : "day",
  set: i === 1 ? (f: number) => (f < F_IN2 ? "field" : "hall") : () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 6: 10, 15: 10, 16: 10, 17: 10, 18: 10, 19: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state: pure functions of story time ----------------
const prog = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
/** the crawl path (field set, y 0): gate -> past the oak -> round the stream bend -> back to the gate. Closed Catmull-Rom loop. */
const PATH: [number, number][] = [[3.6, -23.2], [8.5, -15], [13.2, -6.5], [17.0, 3.5], [16.0, 12.2], [10.5, 14.8], [4.5, 16.2], [-3.5, 15.6], [-8.0, 6.5], [-7.0, -9], [-1.5, -19.5]];
export const pathAt = (u: number): [number, number] => {
  const n = PATH.length, x = (((u % 1) + 1) % 1) * n, i = Math.floor(x), w = x - i;
  const p = (k: number) => PATH[(i + k + n) % n];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * w + (2 * a - 5 * b + 4 * c - d) * w * w + (-a + 3 * b - 3 * c + d) * w * w * w);
  return [cr(p(-1)[0], p(0)[0], p(1)[0], p(2)[0]), cr(p(-1)[1], p(0)[1], p(1)[1], p(2)[1])];
};
/** crawl progress round the loop (0 at the gate .. 1 back at the gate), keyed to the words: oak ~ .27, stream ~ .55, gate = 1 */
export const crawlU = (t: number) => {
  const K: [number, number][] = [[T_CRAWL8 - 0.6, 0], [T_OAK, 0.25], [T_STREAM, 0.52], [T_GATE, 0.97], [T_DIES11, 1]];
  if (t <= K[0][0]) return 0;
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * ((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return 1;
};
/** narrative time of the hook (line 1 shows the crawl already happening: Mabella near the oak, the stick half burnt) */
export const T_HOOK = (T_OAK + T_STREAM) / 2 - 1.6;
export const storyT = (id: number, t: number) => (id === 1 ? T_HOOK + t * 0.9 : t);
/** Mabella on the path at story time t: world position + travel direction */
export const mabAt = (t: number): { p: V3; dir: V3; u: number } => {
  const u = crawlU(t), [x, z] = pathAt(u), [x2, z2] = pathAt(u + 0.004), L = Math.hypot(x2 - x, z2 - z) || 1;
  return { p: at("field", x, 0, z), dir: [(x2 - x) / L, 0, (z2 - z) / L], u };
};
/** crawl gait phase (cycles): about 1.3 steps a second while crawling */
export const gaitAt = (t: number) => (t - T_CRAWL8) * 1.3;
/** the burning stick: len = fraction left (1 new), flame size, alive, smoke age (s since it died) */
export const stickAt = (t: number) => {
  const burn = prog(t, T_CRAWL8 - 0.8, T_DIES11 - 0.05), len = 1 - 0.82 * burn ** 1.1;
  const alive = t < T_DIES11 - 0.05;
  const flame = alive ? (0.32 + 0.68 * (1 - burn)) * (t > T_DIES11 - 0.45 ? clamp01((T_DIES11 - 0.05 - t) / 0.4) * 0.8 + 0.2 : 1) : 0;
  return { len, flame, alive, smoke: alive ? -1 : t - (T_DIES11 - 0.05) };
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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
void zoom; void rolled;

// ---------------- people + places (world, feet on the ground) ----------------
const Fi = (x: number, y: number, z: number) => at("field", x, y, z), Ha = (x: number, y: number, z: number) => at("hall", x, y, z);
/** field landmarks: manor front door (face z -36), top step y .51, the gate gap centre, the oak, the stream bend, the sign */
export const CHIMNEY = Fi(-15.5, 11.6, -40.2);
export const DOOR = Fi(-10, 0, -36), GATE = Fi(3.6, 0, -26), OAK = Fi(18.5, 0, -1.5), BEND = Fi(9, 0, 17.5), SIGN = Fi(-1.8, 0, -22.2);
/** hall: hearth fire centre, table centre (top y .8) */
export const FIRE = Ha(-2, 0.25, -5.35), TABLE = Ha(2.4, 0.8, -2.6);
export const P = {
  rogerHook: Fi(1.3, 0, -21.6),
  rogerSteps: Fi(-10.6, 0.51, -35.5), mabSteps: Fi(-8.4, 0, -32.6),
  serv0: Fi(5.4, 0, -24.4), serv1: Fi(6.9, 0, -23.6), serv2: Fi(8.5, 0, -24.5),
  mabGate: Fi(2.8, 0, -24.0), rogerGate: Fi(0.6, 0, -25.0),
  hMab: Ha(-0.4, 0, -3.8), hRoger: Ha(1.0, 0, -3.3), hRogerFire: Ha(0.1, 0, -4.5), hMab15: Ha(-0.9, 0, -2.6), hRoger15: Ha(0.8, 0, -2.2),
  hSquire: Ha(3.4, 0, -3.9),
  yRoger: Fi(-8.6, 0.51, -35.5), yServ: Fi(-9.6, 0, -33.0), yHeir: Fi(-9.4, 0, -33.2),
  vill: [Fi(-8.3, 0, -31.2), Fi(-10.8, 0, -30.9), Fi(-12.8, 0, -30.6), Fi(-14.2, 0, -31.4), Fi(-3.8, 0, -31.5)] as V3[],
  mabEnd: Fi(-1.6, 0, -21.5),
};
/** camera look point for a face close-up: aims ~.35 m under the given height so the face sits in the upper half (above the caption) */
const eye = (p: V3, h = 1.55): V3 => [p[0], p[1] + h - 0.35, p[2]];
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
/** a camera that follows Mabella on the path: offset (side metres to her right/left, height, back metres), look ahead */
const follow = (side: number, h: number, back: number, lookH = 0.45, ahead = 0.6, tf = (f: number) => f / FPS) => (f: number): Shot => {
  const m = mabAt(tf(f)), d = m.dir, r: V3 = [-d[2], 0, d[0]];
  return { pos: [m.p[0] + r[0] * side - d[0] * back, h, m.p[2] + r[2] * side - d[2] * back], look: [m.p[0] + d[0] * ahead, lookH, m.p[2] + d[2] * ahead] };
};
/** Mabella's head while crawling (the side-view card puts it ~.38 m ahead of her centre, .65 m up; knees at the centre, shoes .74 m behind) */
export const mabHead = (t: number): V3 => { const m = mabAt(t); return [m.p[0] + m.dir[0] * 0.38, 0.65, m.p[2] + m.dir[2] * 0.38]; };
/** hook: camera low beside her path (side 4.3 m), Roger trailing behind her with the stick; the look point is Roger's chest */
export const hookRoger = (t: number): V3 => { const m = mabAt(t), d = m.dir; return [m.p[0] - d[2] * -2.2 - d[0] * 1.3, 0, m.p[2] + d[0] * -2.2 - d[2] * 1.3]; };
/** line 19: Mabella crawling past her sign (x along the gate path), head point */
export const endPos = (t: number): V3 => { const u = smooth((t - T_CRAWLS + 1.2) / 3.0); return [P.mabEnd[0] - 2.4 + 3.6 * u, 0, P.mabEnd[2]]; };
const endHead = (t: number): V3 => { const p = endPos(t); return [p[0] + 0.38, 0.65, p[2]]; };
const fol = (s: (f: number) => Shot, rest: Partial<Cam>) => (f: number): Shot => ({ ...s(f), ...rest });
const hookT = (f: number) => storyT(1, f / FPS);

const CAMS: Record<number, Key[]> = {
  // 0 hook: Roger's burning stick huge in the foreground, Mabella crawling past behind; macro on her crying face at 1.3 s; then high wide of the field
  1: [{ f: 0, s: (f) => { const m = mabAt(hookT(f)), d = m.dir, R = hookRoger(hookT(f)); const h = mabHead(hookT(f)); return dolly([m.p[0] - d[2] * 5.6 + d[0] * 1.0, 0.5, m.p[2] + d[0] * 5.6 + d[2] * 1.0], [(R[0] + h[0]) / 2, 0.95, (R[2] + h[2]) / 2], pushK(f, 0, 0.0045), { fov: 46, roll: 0.03 }); } },
      { f: F(1.3), cut: true, s: (f) => { const h = mabHead(hookT(f)), d = mabAt(hookT(f)).dir; return dolly([h[0] - d[2] * 3.5 + d[0] * 0.3, 0.6, h[2] + d[0] * 3.5 + d[2] * 0.3], [h[0] - d[0] * 0.05, 0.3, h[2] - d[2] * 0.05], pushK(f, F(1.3), 0.004, 0.008, 25), { fov: 36, roll: -0.04 }); } },
      { f: F(2.68) - 4, cut: true, s: (f) => { const m = mabAt(hookT(f)); return dolly(off(m.p, -7, 8.5, -9), off(m.p, 1.5, -0.6, 2.5), pushK(f, F(2.68) - 4, 0.004), { fov: 48, roll: 0.03 }); } }],
  // 1 Hampshire: low wide of the estate (manor, gate, oak), then inside: Mabella by the fire, crying
  2: [{ f: A[1], s: (f) => dolly(Fi(14, 1.1, -5), Fi(-7, 4.5, -37), pushK(f, A[1], 0.003), { fov: 52, roll: 0.03 }) },
      { f: F_IN2, cut: true, s: (f) => dolly(off(P.hMab, 0.9, 1.55, 2.6), eye(P.hMab, 1.5), pushK(f, F_IN2, 0.003, 0.007, 30), { fov: 36, roll: -0.03 }) }],
  // 2 bread for the poor: over the loaves on the table to Mabella pleading
  3: [{ f: A[2], s: (f) => dolly(Ha(1.6, 1.25, 0.2), off(P.hMab, 0.4, 1.1, 0), pushK(f, A[2], 0.0035), { fov: 44, roll: 0.03 }) },
      { f: F(T_POOR2) - 8, dur: 28, s: (f) => dolly(Ha(0.8, 1.4, -0.6), off(P.hMab, 0, 1.15, 0), pushK(f, F(T_POOR2) - 8, 0.003), { fov: 40, roll: -0.02 }) }],
  // 3 Sir Roger, does not like sharing: two-shot, punch on him at "not"
  4: [{ f: A[3], s: (f) => dolly(Ha(-0.6, 1.5, 2.4), Ha(-0.6, 1.45, -3.6), pushK(f, A[3], 0.003), { fov: 46, roll: -0.03 }) },
      { f: F(T_NOT3) - 8, cut: true, s: (f) => dolly(off(P.hRoger, -0.5, 1.6, 2.7), eye(P.hRoger, 1.55), pushK(f, F(T_NOT3) - 8, 0.003, 0.008, 25), { fov: 36, roll: 0.04 }) }],
  // 4 he pulls a burning stick from the fire: low at the hearth, then up on the flaming tip
  5: [{ f: A[4], s: (f) => dolly(Ha(-1.4, 0.9, -1.4), Ha(-1.0, 1.05, -5.2), pushK(f, A[4], 0.004), { fov: 50, roll: 0.03 }) },
      { f: F(T_STICK) - 8, cut: true, s: (f) => dolly(off(P.hRogerFire, 0.7, 1.45, 3.2), off(P.hRogerFire, 0.3, 1.45, 0), pushK(f, F(T_STICK) - 8, 0.003, 0.007, 25), { fov: 42, roll: -0.04 }) }],
  // 5 "all the land you can walk around": low heroic up the manor steps, Roger with the stick, Mabella below
  6: [{ f: A[5], s: (f) => dolly(Fi(-7.0, 0.7, -28.4), Fi(-10.0, 2.0, -35.6), pushK(f, A[5], 0.003), { fov: 50, roll: 0.03 }) },
      { f: F(T_OUT5) - 10, cut: true, s: (f) => dolly(off(P.rogerSteps, 1.0, 1.4, 3.2), eye(P.rogerSteps, 1.75), pushK(f, F(T_OUT5) - 10, 0.003, 0.008, 22), { fov: 40, roll: -0.04 }) }],
  // 6 the servants giggle at the gate; close on the loudest one for "a walk, or a nap?"
  7: [{ f: A[6], s: (f) => dolly(Fi(6.9, 1.4, -17.0), Fi(6.9, 1.15, -24.2), pushK(f, A[6], 0.003), { fov: 50, roll: -0.03 }) },
      { f: F(T_IS6) - 8, cut: true, s: (f) => dolly(off(P.serv1, -0.4, 1.5, 2.8), eye(P.serv1, 1.5), pushK(f, F(T_IS6) - 8, 0.003, 0.008, 25), { fov: 36, roll: 0.04 }) }],
  // 7 Mabella says nothing (tears), then gets down: camera sinks with her
  8: [{ f: A[7], s: (f) => dolly(off(P.mabGate, 0.4, 1.5, 3.0), eye(P.mabGate, 1.5), pushK(f, A[7], 0.003), { fov: 36, roll: -0.03 }) },
      { f: F(T_DOWN7) - 6, dur: 34, s: (f) => dolly(off(P.mabGate, 1.6, 0.6, 3.6), off(P.mabGate, 0, 0.32, 0), pushK(f, F(T_DOWN7) - 6, 0.003), { fov: 40, roll: 0.03 }) }],
  // 8 she starts to crawl: low side track
  9: [{ f: A[8], s: fol(follow(3.6, 0.55, 0, 0.3, 0), { fov: 44, roll: 0.03 }) }],
  // 9 the flame gets shorter: macro on the stick in Roger's hand, Mabella small on the path behind
  10: [{ f: A[9], s: (f) => dolly(off(P.rogerGate, 0.7, 1.5, 2.6), off(P.rogerGate, 0.25, 1.35, 0), pushK(f, A[9], 0.003, 0.007, 30), { fov: 38, roll: -0.04 }) },
       { f: F(T_KEEPS) - 8, cut: true, s: fol(follow(-3.6, 0.6, 0, 0.32, 0), { fov: 42, roll: 0.03 }) }],
  // 10 past the oak (low under the canopy), around the stream (bank level), back to the gate (gate POV)
  11: [{ f: A[10], s: (f) => { const h = mabHead(f / FPS); return dolly([h[0] - 4.2, 0.8, h[2] - 2.0], [h[0] + 0.3, 0.42, h[2] + 0.4], 1, { fov: 54, roll: -0.03 }); } },
       { f: F(T_STREAM) - 12, cut: true, s: (f) => { const h = mabHead(f / FPS); return dolly([h[0] + 1.2, 0.75, 21.8], [h[0], 0.2, h[2]], pushK(f, F(T_STREAM) - 12, 0.003), { fov: 42, roll: 0.04 }); } },
       { f: F(T_GATE) - 12, cut: true, s: (f) => dolly(Fi(3.4, 0.9, -29.6), Fi(2.6, 0.75, -19.5), pushK(f, F(T_GATE) - 12, 0.004), { fov: 48, roll: -0.03 }) }],
  // 11 the flame dies (macro, smoke wisp); then high over the field: the loop she crawled
  12: [{ f: A[11], s: (f) => dolly(off(P.rogerGate, -0.2, 1.45, 2.4), off(P.rogerGate, 0.3, 1.35, 0), pushK(f, A[11], 0.004, 0.008, 25), { fov: 38, roll: 0.03 }) },
       { f: F(T_CIRCLED) - 8, cut: true, s: (f) => dolly(Fi(-13, 15, -39), Fi(2, 0, -20), pushK(f, F(T_CIRCLED) - 8, 0.0025), { fov: 44, roll: -0.03 }) }],
  // 12 Sir Roger stares at the ground, stunned
  13: [{ f: A[12], s: (f) => dolly(off(P.rogerGate, 0.4, 0.9, 2.8), eye(P.rogerGate, 1.5), pushK(f, A[12], 0.003), { fov: 40, roll: -0.03 }) },
       { f: F(T_HOW12) - 6, cut: true, s: (f) => dolly(off(P.rogerGate, 0.1, 1.6, 2.2), eye(P.rogerGate, 1.6), pushK(f, F(T_HOW12) - 6, 0.003, 0.009, 22), { fov: 36, roll: 0.04 }) }],
  // 13 he said walk around: low at Mabella at the gate (resting on her knees), Roger behind; push on "what"
  14: [{ f: A[13], s: (f) => { const h = mabHead(f / FPS); return dolly(off(h, 1.2, 0.0, 4.2), off(h, -1.0, -0.3, -1.0), pushK(f, A[13], 0.003), { fov: 46, roll: 0.03 }); } },
       { f: F(T_NEVER13) - 8, cut: true, s: (f) => { const h = mabHead(f / FPS); return dolly(off(h, 0.9, 0.0, 4.3), off(h, -0.3, -0.4, 0), pushK(f, F(T_NEVER13) - 8, 0.003, 0.007, 30), { fov: 40, roll: -0.03 }); } }],
  // 14 the curse, by the firelight: Mabella's finger raised, Roger aghast
  15: [{ f: A[14], s: (f) => dolly(Ha(-0.1, 1.4, 4.6), Ha(-0.1, 1.2, -3), pushK(f, A[14], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_STOP14) - 8, cut: true, s: (f) => dolly(off(P.hMab15, 0.6, 1.55, 2.4), eye(P.hMab15, 1.5), pushK(f, F(T_STOP14) - 8, 0.003, 0.008, 25), { fov: 36, roll: -0.04 }) }],
  // 15 25 March: flour to the poor on the manor steps
  16: [{ f: A[15], s: (f) => dolly(Fi(-9.3, 1.5, -26.2), Fi(-9.6, 1.15, -32.5), pushK(f, A[15], 0.003), { fov: 50, roll: -0.03 }) },
       { f: F(T_FLOUR) - 8, cut: true, s: (f) => dolly(off(P.yServ, -0.5, 1.45, 3.0), off(P.yServ, 0.1, 1.05, 0), pushK(f, F(T_FLOUR) - 8, 0.003, 0.007, 25), { fov: 40, roll: 0.03 }) }],
  // 16 1796: the family stops it - the empty table
  17: [{ f: A[16], s: (f) => dolly(Ha(1.0, 1.4, 1.8), Ha(2.6, 1.1, -3.0), pushK(f, A[16], 0.0035, 0.007, 30), { fov: 44, roll: 0.03 }) }],
  // 17 the 1830s: quietly start again, just in case
  18: [{ f: A[17], s: (f) => dolly(Fi(-6.2, 1.4, -27.8), Fi(-9.4, 1.3, -33.6), pushK(f, A[17], 0.003), { fov: 46, roll: -0.03 }) },
       { f: F(T_CASE) - 12, cut: true, s: (f) => dolly(off(P.yHeir, 0.5, 1.6, 2.6), eye(P.yHeir, 1.6), pushK(f, F(T_CASE) - 12, 0.003, 0.009, 22), { fov: 36, roll: 0.04 }) }],
  // 18 THE CRAWLS: the sign at the gate, then Mabella crawling past it, grinning; rise to the wide golden field
  19: [{ f: A[18], s: (f) => dolly(off(SIGN, 0.8, 1.0, 5.6), off(SIGN, 0.1, 1.15, 0), pushK(f, A[18], 0.003, 0.006, 30), { fov: 46, roll: 0.03 }) },
       { f: F(T_STOOD) - 10, cut: true, s: (f) => { const h = endHead(f / FPS); return dolly(off(h, 0.8, 0.0, 4.3), off(h, -0.3, -0.4, 0), pushK(f, F(T_STOOD) - 10, 0.003), { fov: 40, roll: -0.03 }); } },
       { f: F(T_WON) - 4, dur: 30, s: (f) => { const h = endHead(f / FPS); return dolly(off(h, 1.0, 1.6, 7.0), off(h, -0.6, -0.45, -1.5), pushK(f, F(T_WON) - 4, 0.003), { fov: 46, roll: 0.02 }); } }],
};

const KICKS: [number, number][] = [[T_STICK, 0.6], [T_NOT3, 0.5], [T_NAP, 0.5], [T_DIES11, 0.7], [T_HOW12, 0.8], [T_CURSE, 0.6], [T_STOPS, 0.6], [T_CRAWLS, 0.5]];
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
const mabFace = (tf: (f: number) => number) => (f: number): V3 => mabHead(tf(f));
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: (f) => mabFace(hookT)(f) }, { f: F(1.3), cInf: 13, focus: mabFace(hookT) }, { f: F(2.68) - 4, cInf: 6 },
  { f: A[1], cInf: 6 }, { f: F_IN2, cInf: 12, focus: () => eyesOf(P.hMab, 1.5) },
  { f: A[2], cInf: 11, focus: () => eyesOf(P.hMab, 1.45) }, { f: A[3], cInf: 10 }, { f: F(T_NOT3) - 8, cInf: 13, focus: () => eyesOf(P.hRoger) },
  { f: A[4], cInf: 12, focus: () => FIRE }, { f: F(T_STICK) - 8, cInf: 12 },
  { f: A[5], cInf: 7 }, { f: F(T_OUT5) - 10, cInf: 12, focus: () => eyesOf(P.rogerSteps, 1.75) },
  { f: A[6], cInf: 10 }, { f: F(T_IS6) - 8, cInf: 13 },
  { f: A[7], cInf: 12 }, { f: F(T_DOWN7) - 6, dur: 30, cInf: 11 },
  { f: A[8], cInf: 10, focus: mabFace((f) => f / FPS) },
  { f: A[9], cInf: 12 }, { f: F(T_KEEPS) - 8, cInf: 11, focus: mabFace((f) => f / FPS) },
  { f: A[10], cInf: 7, focus: mabFace((f) => f / FPS) },
  { f: A[11], cInf: 12 }, { f: F(T_CIRCLED) - 8, cInf: 4 },
  { f: A[12], cInf: 12 }, { f: A[13], cInf: 11 }, { f: A[14], cInf: 10 }, { f: F(T_STOP14) - 8, cInf: 13 },
  { f: A[15], cInf: 7 }, { f: F(T_FLOUR) - 8, cInf: 11 }, { f: A[16], cInf: 10 }, { f: A[17], cInf: 8 }, { f: F(T_CASE) - 12, cInf: 13 },
  { f: A[18], cInf: 9 }, { f: F(T_STOOD) - 10, cInf: 11 }, { f: F(T_WON) - 4, dur: 30, cInf: 7 },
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
  { a: 0, b: F(1.3), kind: "flowers", pos: (() => { const m = mabAt(T_HOOK), d = m.dir; return off(m.p, -d[2] * 2.9 + d[0] * 1.2, 0, d[0] * 2.9 + d[2] * 1.2); })(), s: 1 },
  { a: A[6], b: A[7], kind: "post", pos: Fi(4.6, 0, -21.4), yaw: 0.1 },
  { a: F(T_STREAM) - 12, b: F(T_GATE) - 12, kind: "reeds", pos: Fi(mabAt(T_STREAM).p[0] + 0.5, 0, 21.0) },
  { a: A[15], b: A[16], kind: "sacks", pos: Fi(-6.4, 0, -26.6), yaw: -0.4 },
];
