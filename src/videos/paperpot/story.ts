// Timeline of "The Cook Who Boiled Soup in Paper": one shot per script line (voice/words.json via timing.ts), each cut 2 frames before its
// line's first word. Camera grammar (kept from the planes short): smootherstep glides of 18-40 f, every hold creeps in
// (pushK 0.0025-0.0035 /f), punch pushes on key words (0.006-0.009 /f over 25-40 f), flip-sign kicks decaying over 7 f
// on impacts, 3-5 deg rolls (0.03-0.05 rad), DOF per beat (cInf 5-14 px at 1080), foreground props in ~1/3 of shots.
// TODO(story): everything marked TODO below is a stub that compiles. Rewrite it for the new story
// (see src/videos/planes/story.ts for the full worked example).
import { LINE_T, VOICE_S, wordT } from "./timing";

export const FPS = 30;
export const TOTAL = Math.ceil((VOICE_S + 0.8) * FPS); // voice + 0.8 s tail
export const D0 = 0; // ground height (kept for build.ts)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (t: number) => Math.round(t * FPS);

// ---------------- sets (far apart in one world) ----------------
export type SetName = "yard" | "kitchen" | "square" | "hall";
export const SET_AT: Record<SetName, V3> = { yard: [0, 0, 0], kitchen: [400, 0, 0], square: [0, 0, 400], hall: [400, 0, 400] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
const SETS: SetName[] = ["yard", "kitchen", "square", "kitchen", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard",
  "kitchen", "yard", "kitchen", "hall", "square", "yard"];
export const SHOTS: ShotDef[] = SETS.map((s, i) => ({
  id: i + 1, a: A[i], b: i + 1 < A.length ? A[i + 1] : TOTAL, light: s === "yard" ? "golden" : "day", set: () => s, tau: (t: number) => t,
}));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 5: 8, 15: 8, 16: 8, 17: 8, 18: 10, 19: 10, 20: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
export const T_PAPER0 = wordT("paper"), T_BURNS = wordT("burns"), T_KING1 = wordT("king"), T_KITCHEN = wordT("kitchen");
export const T_WHY = wordT("why"), T_MELTED = wordT("melted"), T_STATUE = wordT("statue"), T_NOSE = wordT("nose");
export const T_SHEET = wordT("sheet"), T_FOLDS = wordT("folds"), T_FILLS = wordT("fills");
export const T_LAUGHS = wordT("laughs"), T_CROWN = wordT("crown"), T_SLIPS = wordT("slips");
export const T_DRAGS = wordT("drags"), T_CHAIR = wordT("chair"), T_DOES = wordT("does");
export const T_FLAMES = wordT("flames"), T_SITS = wordT("sits"), T_BURNED = wordT("burned"), T_TOAST = wordT("toast");
export const T_BLACK = wordT("black"), T_CREEP = wordT("creeping"), T_GRINS = wordT("grins"), T_BLACK2 = wordT("black", 1);
export const T_REACHES = wordT("reaches"), T_SOUP9 = wordT("soup", 3), T_STOPS = wordT("stops");
export const T_LITTLE = wordT("little"), T_BIG = wordT("big"), T_BOILING = wordT("boiling", 1);
export const T_WITCH = wordT("witchcraft"), T_GRABS = wordT("grabs"), T_HOLDS = wordT("holds");
export const T_WHOOSH = wordT("whoosh"), T_GONE = wordT("gone"), T_BROWS = wordT("eyebrows");
export const T_EXCUSE = wordT("excuse"), T_HAPPY = wordT("happy");
export const T_HOTTER = wordT("hotter"), T_CATCHES = wordT("catches"), T_STEAL = wordT("stealing"), T_NEVER = wordT("never");
export const T_BALLOON = wordT("balloon"), T_CANDLE = wordT("candle"), T_TAKES2 = wordT("takes", 2);
export const T_TASTES = wordT("tastes"), T_SECONDS = wordT("seconds"), T_CHARGES = wordT("charges"), T_NOSE2 = wordT("nose", 1);
export const T_WOULD = wordT("would", 1), T_FOLLOW = wordT("follow");

/** pot state, all pure functions of the story time */
export const foldAt = (t: number) => smooth((t - T_FOLDS + 0.1) / 0.7);
export const fillAt = (t: number) => (t < LINE_T[3] ? 1 : smooth((t - T_FILLS) / 0.9));
/** char depth: 0 none .. 1 exactly the soup line (where it stops for good) */
export const charAt = (t: number) => (t < T_BLACK - 0.1 ? 0 : easeOut((t - T_BLACK + 0.1) / (T_SOUP9 - T_BLACK + 0.1)) );
export const boilAt = (id: number, t: number) => (id === 1 ? 0.7 : t < T_LITTLE ? 0.15 : t < T_BIG ? 0.45 : 1);
export const flareAt = (t: number) => (t > 2.2 ? 0 : smooth((t - 0.55) / 0.3) * (1 - smooth((t - T_PAPER0 - 0.25) / 0.4)));
export const scorchAt = (t: number) => (t > 2.3 ? 0 : smooth((t - 0.75) / 0.8) * 0.8);
export const singed = (t: number) => t >= T_WHOOSH + 0.05;
export const crownSlip = (t: number) => (t < T_SLIPS - 0.2 ? 0 : smooth((t - T_SLIPS + 0.2) / 0.3));
/** the king's chair slides in on line 5 */
export const chairAt = (t: number): V3 => { const u = smooth((t - T_DRAGS) / (T_CHAIR - T_DRAGS + 0.3)); return at("yard", -3.1 + 1.55 * u, 0, 0.1 + 0.75 * u); };
export const seatedAt = (t: number) => t > T_DOES - 0.3 && t < T_WITCH - 0.05;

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

// people (world, feet on the ground)
export const P = {
  yCook: at("yard", 0.12, 0, -0.78), yKing: at("yard", -1.2, 0, 0.7), yKingHold: at("yard", -0.95, 0, 0.45),
  yCourt0: at("yard", -2.7, 0, -1.7), yGuard0: at("yard", 2.3, 0, -1.9), yGuard1: at("yard", -0.9, 0, -2.6), yCourt1: at("yard", 1.4, 0, -2.4),
  kKing: at("kitchen", 1.35, 0, -2.35), kCook: at("kitchen", 0.1, 0, -2.6), kCookT: at("kitchen", 0, 0, -1.75), kCookB: at("kitchen", -0.75, 0, -2.2),
  sKing: at("square", -1.9, 0, -1.6), sCook: at("square", 0.9, 0, -0.9), sKing2: at("square", -0.8, 0, -0.9), sGuard: at("square", 2.6, 0, -2.8), sCourt: at("square", -3.0, 0, -2.6),
  hKing: at("hall", -0.65, 0, -0.9), hCook: at("hall", 0.95, 0, -0.75), hCourt: at("hall", -1.7, 0, -1.3),
};
export const POT = { yard: at("yard", 0, 0.42, 0), kitchen: at("kitchen", 0, 0.935, -0.55), hall: at("hall", 0.6, 0.86, 0.1) };
export const CANDLE = at("kitchen", 2.1, 0.82, -1.2);

const Y = (x: number, y: number, z: number) => at("yard", x, y, z), K = (x: number, y: number, z: number) => at("kitchen", x, y, z);
const S = (x: number, y: number, z: number) => at("square", x, y, z), H = (x: number, y: number, z: number) => at("hall", x, y, z);
const eye = (p: V3, h = 1.55): V3 => [p[0], p[1] + h, p[2]];
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const c = (f0: number, pos: V3, look: V3, rate: number, fov: number, roll = 0, punch = 0, pf = 0, n = 30) =>
  (f: number) => dolly(pos, look, pushK(f, pf || f0, rate, punch, n) * (pf && f < pf ? Math.exp(-rate * (f - f0)) / Math.exp(-rate * Math.max(0, f - pf)) : 1), { fov, roll });
const CAMS: Record<number, Key[]> = {
  // 0 hook: extreme close on the pot, cook behind, king's finger pushing in; flare + kick on "paper"; punch to the scorch
  1: [{ f: 0, s: (f) => dolly(Y(0.1, 2.0, 3.3), Y(-0.2, 0.86, 0.0), pushK(f, 0, 0.006), { fov: 40, roll: 0.03 }) },
      { f: F(0.75), cut: true, s: (f) => dolly(Y(0.8, 1.5, 1.45), Y(0.1, 0.72, 0.2), pushK(f, F(0.75), 0.003, 0.008, 22), { fov: 46, roll: -0.04 }) },
      { f: F(1.62), cut: true, s: (f) => dolly(Y(-0.1, 1.75, 2.0), Y(0.05, 1.3, -0.5), pushK(f, F(1.62), 0.006), { fov: 42, roll: 0.03 }) }],
  // 1 kitchen: the king looms in the door with the kitchen key; cook shock on "kitchen"
  2: [{ f: A[1], s: (f) => dolly(K(0.45, 0.25, -1.28), K(1.5, 1.2, -2.4), pushK(f, A[1], 0.005), { fov: 58, roll: -0.04 }) },
      { f: F(T_KITCHEN) - 8, cut: true, s: (f) => dolly(K(-0.3, 1.55, -0.2), eye(P.kCook, 1.45), pushK(f, F(T_KITCHEN) - 8, 0.004, 0.009, 22), { fov: 40, roll: 0.04 }) }],
  // 2 square: smash to the nose statue, fast tilt up; then the king proud, punch + kick on "nose"
  3: [{ f: A[2], s: (f) => { const u = glide((f - A[2]) / 26); return dolly(S(0.9, 1.8, 7.5), lerp3(S(0.0, 1.4, -4), S(0.0, 4.4, -4), u), pushK(f, A[2], 0.003), { fov: 54, roll: 0.03 }); } },
      { f: F(T_STATUE) - 10, cut: true, s: (f) => dolly(S(-0.6, 1.9, 7.6), S(-0.6, 3.5, -3), pushK(f, F(T_STATUE) - 10, 0.003, 0.009, 26), { fov: 52, roll: -0.035 }) }],
  // 3 kitchen: the sheet folds into a pot on the table, then broth
  4: [{ f: A[3], s: (f) => dolly(K(0.35, 2.4, 1.5), K(0, 0.95, -0.6), pushK(f, A[3], 0.0035), { fov: 46, roll: 0.03 }) },
      { f: F(T_FILLS) - 6, cut: true, s: (f) => dolly(K(-0.9, 1.6, 0.9), K(0.05, 1.15, -0.7), pushK(f, F(T_FILLS) - 6, 0.004), { fov: 40, roll: -0.03 }) }],
  // 4 yard: "Paper? On fire?" two-shot, then the crown slips (close)
  5: [{ f: A[4], s: (f) => dolly(Y(-0.6, 1.45, 4.4), Y(-0.55, 1.3, -0.1), pushK(f, A[4], 0.003), { fov: 46, roll: -0.03 }) },
      { f: F(T_CROWN) - 14, cut: true, s: (f) => dolly(Y(-0.75, 1.7, 2.9), eye(P.yKing, 1.7), pushK(f, F(T_CROWN) - 14, 0.003, 0.008, 25), { fov: 38, roll: 0.04 }) }],
  // 5 the chair: high side angle
  6: [{ f: A[5], s: (f) => dolly(Y(-4.2, 2.8, 3.6), Y(-1.4, 0.9, 0.4), pushK(f, A[5], 0.003), { fov: 46, roll: 0.03 }) }],
  // 6 flames lick the bottom: low macro looking up
  7: [{ f: A[6], s: (f) => dolly(Y(1.5, 1.0, 2.7), Y(0.05, 0.95, 0), pushK(f, A[6], 0.003), { fov: 48, roll: -0.04 }) },
      { f: F(T_SITS) - 12, dur: 30, s: (f) => dolly(Y(-1.2, 1.2, 2.8), Y(-0.2, 0.95, 0), pushK(f, F(T_SITS) - 12, 0.003), { fov: 48, roll: 0.03 }) }],
  // 7 the narrator's toast
  8: [{ f: A[7], s: (f) => dolly(Y(1.75, 0.95, 2.3), Y(0.3, 0.8, 0.15), pushK(f, A[7], 0.0035, 0.007, 30), { fov: 46, roll: 0.04 }) }],
  // 8 the char creeps down: macro on the front face, tilting down with it
  9: [{ f: A[8], s: (f) => dolly(Y(0.55, 1.45, 2.7), Y(0.0, 1.0, 0.0), pushK(f, A[8], 0.003), { fov: 44, roll: -0.03 }) }],
  // 9 king grins (seated, low), the black line reaches the soup... and stops (side macro, punch)
  10: [{ f: A[9], s: (f) => dolly(Y(-0.6, 0.9, 2.7), eye(P.yKing, 1.0), pushK(f, A[9], 0.004), { fov: 40, roll: 0.04 }) },
       { f: F(T_BLACK2) - 6, cut: true, s: (f) => dolly(Y(-0.5, 1.6, 4.3), Y(-0.85, 1.1, 0.3), pushK(f, F(T_BLACK2) - 6, 0.003, 0.006, 26), { fov: 50, roll: -0.03 }) }],
  // 10 bubbles: high angle into the pot
  11: [{ f: A[10], s: (f) => dolly(Y(0.45, 2.15, 1.55), Y(0, 0.95, 0), pushK(f, A[10], 0.003, 0.006, 30), { fov: 44, roll: 0.03 }) }],
  // 11 "Witchcraft!" he grabs an empty pot
  12: [{ f: A[11], s: (f) => dolly(Y(-0.2, 1.4, 3.9), Y(-0.65, 1.3, 0), pushK(f, A[11], 0.003), { fov: 46, roll: -0.03 }) }],
  // 12 whoosh (wide), then the eyebrows (close)
  13: [{ f: A[12], s: (f) => dolly(Y(0.4, 1.3, 3.6), Y(-0.55, 1.45, 0.3), pushK(f, A[12], 0.004), { fov: 48, roll: 0.04 }) },
       { f: F(T_GONE) + 4, cut: true, s: (f) => dolly(Y(-0.6, 1.75, 2.6), eye(P.yKingHold, 1.68), pushK(f, F(T_GONE) + 4, 0.003, 0.008, 26), { fov: 36, roll: -0.04 }) }],
  // 13 the cook turns to us
  14: [{ f: A[13], s: (f) => dolly(Y(0.35, 1.55, 1.75), eye(P.yCook, 1.5), pushK(f, A[13], 0.003), { fov: 38, roll: 0 }) }],
  // 14 kitchen board: two thermometers
  15: [{ f: A[14], s: (f) => dolly(K(-0.9, 1.6, 1.4), K(-1.55, 1.6, -2.9), pushK(f, A[14], 0.003, 0.006, 30), { fov: 46, roll: 0.03 }) }],
  // 15 heat arrows into the soup
  16: [{ f: A[15], s: (f) => dolly(Y(1.2, 1.05, 2.0), Y(0, 0.85, 0), pushK(f, A[15], 0.003), { fov: 44, roll: -0.03 }) }],
  // 16 the water balloon over a candle
  17: [{ f: A[16], s: (f) => dolly(K(2.45, 1.15, 0.05), K(2.1, 1.08, -1.2), pushK(f, A[16], 0.0035), { fov: 40, roll: 0.03 }) }],
  // 17 banquet hall: he tastes, she charges him one nose
  18: [{ f: A[17], s: (f) => dolly(H(0.2, 1.5, 3.9), H(0.12, 1.3, -0.8), pushK(f, A[17], 0.003), { fov: 46, roll: -0.03 }) },
       { f: F(T_CHARGES) - 8, cut: true, s: (f) => dolly(H(0.9, 1.5, 1.6), eye(P.hCook, 1.5), pushK(f, F(T_CHARGES) - 8, 0.003, 0.007, 26), { fov: 40, roll: 0.035 }) }],
  // 18 the question: square, both under the nose
  19: [{ f: A[18], s: (f) => dolly(S(0.1, 1.0, 4.6), S(0, 1.9, -2.2), pushK(f, A[18], 0.0025), { fov: 52, roll: 0 }) }],
  // 19 follow: the courtyard at dusk, crane up
  20: [{ f: A[19], s: (f) => { const u = glide((f - A[19]) / 70); return dolly(Y(0.8, 1.6 + 1.6 * u, 5.2 + 1.0 * u), Y(-0.3, 1.1, 0), 1, { fov: 48, roll: -0.02 }); } }],
};
void c; void T_WOULD; void T_FOLLOW;

// impact kicks: [time s, strength 0.5-0.8]. TODO(story): e.g. [[T_BANG, 0.8]]
const KICKS: [number, number][] = [[T_PAPER0, 0.8], [T_KITCHEN, 0.6], [T_NOSE, 0.8], [T_SLIPS, 0.5], [T_STOPS, 0.5], [T_WITCH, 0.5], [T_WHOOSH, 0.8]];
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
export const DOF: Dof[] = [{ f: 0, cInf: 9 }, { f: A[1], cInf: 8 }, { f: A[2], cInf: 6 }, { f: A[3], cInf: 8 }, { f: A[4], cInf: 8 },
  { f: A[5], cInf: 6 }, { f: A[6], cInf: 10 }, { f: A[7], cInf: 12 }, { f: A[8], cInf: 12 }, { f: A[9], cInf: 10 }, { f: A[10], cInf: 8 },
  { f: A[11], cInf: 7 }, { f: A[12], cInf: 7 }, { f: A[13], cInf: 12, focus: () => eyesOf(P.yCook, 1.5) }, { f: A[14], cInf: 8 }, { f: A[15], cInf: 9 },
  { f: A[16], cInf: 11 }, { f: A[17], cInf: 9 }, { f: A[18], cInf: 6 }, { f: A[19], cInf: 5 }];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

/** near framing props (built by sets.ts fg): visible while a <= f < b inside their own shot */
export type Fg = { a: number; b: number; kind: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = []; // TODO(story): e.g. { a: 0, b: A[1], kind: "crate", pos: at("main", 1.2, 0, 3.4), yaw: 0.3 }
