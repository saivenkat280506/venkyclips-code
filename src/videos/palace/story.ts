// Timeline of "A Mailman Tripped on a Rock and Built a Palace": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0035 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
// TODO(story): everything marked TODO below is a stub that compiles. Rewrite it for the new story
// (see src/videos/planes/story.ts for the full worked example).
import { LINE_T, VOICE_S, wordT } from "./timing";
void wordT;

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
// TODO(story): one name per place; each set is built in sets.ts and sits at its own SET_AT offset (300+ m apart).
export type SetName = "main";
export const SET_AT: Record<SetName, V3> = { main: [0, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
// TODO(story): one set per script line (length = number of lines in script.txt); "golden" light for dusk shots
const SETS: SetName[] = LINE_T.map(() => "main");
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: "day", set: () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = {}; // TODO(story): e.g. { 6: 8, 13: 10 }
export const FLASH_AT = A.length > 1 ? A[1] : -100;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
// TODO(story): key word times, e.g. export const T_BANG = wordT("bang"); (wordT(word, n) = n-th occurrence)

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

// people (world, feet on the ground). TODO(story): where everyone stands, per set
export const P = { hero: at("main", -0.6, 0, 0), friend: at("main", 0.8, 0, -0.4) };

// TODO(story): one camera per shot. Eye height 1.3-1.6 m, fov 34-56, every hold pushK-creeps, alternate small rolls.
const wide = (f0: number, roll: number) => (f: number) => dolly(at("main", 0.6, 1.45, 5.2), at("main", 0, 1.3, 0), pushK(f, f0, 0.003), { fov: 44, roll });
const CAMS: Record<number, Key[]> = Object.fromEntries(SHOTS.map((s, i) => [s.id, [{ f: s.a, s: wide(s.a, i % 2 ? -0.03 : 0.03) }]]));

// impact kicks: [time s, strength 0.5-0.8]. TODO(story): e.g. [[T_BANG, 0.8]]
const KICKS: [number, number][] = [];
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
const eyesOf = (p: V3, h = 1.55): V3 => [p[0], p[1] + h, p[2]];
// TODO(story): one entry per beat (cInf 10-14 on faces, 5-8 on wides); focus defaults to the camera look point
export const DOF: Dof[] = [{ f: 0, cInf: 12, focus: () => eyesOf(P.hero) }];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (built by sets.ts fg): visible while a <= f < b inside their own shot */
export type Fg = { a: number; b: number; kind: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = []; // TODO(story): e.g. { a: 0, b: A[1], kind: "crate", pos: at("main", 1.2, 0, 3.4), yaw: 0.3 }
