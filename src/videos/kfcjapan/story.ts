// Timeline of "Why Japan Eats KFC on Christmas" (Smithsonian Magazine; Wikipedia "KFC in Japan"): 1970, Takeshi Okawara,
// manager of the first shop in Japan, sells a chicken party barrel as the Christmas meal (no turkey to be found); 1974 the
// nationwide "Kentucky for Christmas" campaign; today families order weeks ahead, lines run up to two hours, office staff and
// executives help hand over buckets; the Christmas days bring about 5 % of the year's sales.
// Brand safety: every sign, bucket and mascot on screen is generic (red-and-white stripes, the word CHICKEN, a Santa-hat chicken);
// no logo, no likeness, no brand name in the pictures (only the narration names it).
//   street - a Tokyo shopping street in winter: the small fried-chicken shop (striped awning, CHICKEN sign, takeaway window, door,
//            Santa-hat chicken statue), neon signs as abstract shapes, snow, street lamps. 1970 by dusk; today by night with the
//            long queue, the PHONE ORDERS board and the paper PLEASE SUBSCRIBE banner over the takeaway window
//   shop   - inside the 1970 shop: the fryer (oil, baskets, steam), menu board, counter with buckets, a small Christmas tree
//   market - a supermarket aisle: full shelves and one empty bay labelled TURKEY
//   home   - a Japanese living room: tatami, shoji, a kotatsu, a 1970s TV (the ad), today's dinner (bucket + strawberry shortcake)
//   office - an office by day: the pie chart board with the 5 % slice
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
export type SetName = "street" | "shop" | "market" | "home" | "office";
export const SET_AT: Record<SetName, V3> = { street: [0, 0, 0], shop: [1400, 0, 0], market: [0, 0, 1400], home: [1400, 0, 1400], office: [-1400, 0, 0] };
export const at = (s: SetName, x: number, y: number, z: number): V3 => [SET_AT[s][0] + x, SET_AT[s][1] + y, SET_AT[s][2] + z];

// ---------------- word times ----------------
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
export const wl = (line: number, word: string, n = 0) => {
  const m = WORDS.filter((x) => x[3] === line && norm(x[2]) === norm(word));
  if (!m.length) throw new Error(`no word ${word} on line ${line}`);
  return m[Math.min(n, m.length - 1)][0];
};
export const T_CHICKEN0 = wl(0, "chicken"), T_MONTHS = wl(0, "months"), T_JUST = wl(0, "just");
export const T_SEVENTY = wl(1, "seventy."), T_NEW = wl(1, "new"), T_AND1 = wl(1, "and"), T_TURKEY = wl(1, "turkey.");
export const T_OKAWARA = wl(2, "okawara"), T_FIRST = wl(2, "first"), T_HE = wl(2, "he"), T_IDEA = wl(2, "idea.");
export const T_BARREL = wl(3, "barrel"), T_PARTY = wl(3, "party");
export const T_DINNER = wl(4, "dinner..."), T_BUCKET4 = wl(4, "bucket?");
export const T_WORKS = wl(5, "works."), T_FOUR = wl(5, "four,"), T_NATION = wl(5, "nationwide:"), T_KENTUCKY = wl(5, "kentucky");
export const T_EVE = wl(6, "eve,"), T_LINES = wl(6, "lines"), T_TWO = wl(6, "two"), T_HOURS = wl(6, "hours.");
export const T_EVEN = wl(7, "even"), T_BOSSES = wl(7, "bosses"), T_HAND = wl(7, "hand"), T_BUCKETS7 = wl(7, "buckets.");
export const T_FIVE = wl(8, "five"), T_PERCENT = wl(8, "percent"), T_SALES = wl(8, "sales.");
export const T_AD = wl(9, "ad,"), T_FAMILY = wl(9, "family"), T_TRADITION = wl(9, "tradition.");
export const T_WHATS = wl(10, "what's"), T_FOLLOW = wl(10, "follow");
/** the 1 s silent PLEASE SUBSCRIBE hold (spliced into the voice between lines 6 and 7) */
export const T_HOLD0 = 24.16, T_HOLD1 = 25.16;
/** the paper banner unrolls over the takeaway window on "two", hangs through the hold, rolls back up as line 7 starts */
export const T_BANNER_DOWN = T_TWO - 0.1, T_ROLL = LINE_T[7] - 0.12;

// ---------------- shots (several per line) ----------------
export type Light = LightName;
export type ShotDef = { id: number; a: number; b: number; light: Light; set: (f: number) => SetName; tau: (t: number) => number };
/** first frame of each script line (cut 2 frames before its first word) */
export const A = LINE_T.map((t, i) => (i === 0 ? 0 : F(t) - 2));
const CUTS: [number, SetName, Light][] = [
  [0, "street", "night"],                     // 1  hook: a family in the snowy queue, mum hugging the reserved bucket
  [F(T_CHICKEN0) - 6, "street", "night"],     // 2  close: the bucket and its RESERVED tag
  [F(T_JUST) - 4, "street", "night"],         // 3  high: the queue snakes down the whole street
  [A[1], "street", "golden"],                 // 4  1970: the same street at dusk, Christmas is new
  [F(T_AND1) - 3, "market", "day"],           // 5  expats at the empty TURKEY shelf
  [A[2], "street", "golden"],                 // 6  Okawara at his little shop; close on the idea
  [A[3], "shop", "lamp"],                     // 7  the barrel of chicken at the fryer
  [A[4], "shop", "lamp"],                     // 8  "Christmas dinner... from a bucket?" (reverse angle, the doubter)
  [A[5], "home", "lamp"],                     // 9  1974: the TV ad in a living room
  [F(T_KENTUCKY) - 4, "home", "lamp"],        // 10 close on the screen: CHRISTMAS = CHICKEN
  [A[6], "street", "night"],                  // 11 today: the two-hour line; the banner; it rolls up on the bosses
  [F(T_HAND) - 4, "street", "night"],         // 12 close: a boss hands over a bucket
  [A[8], "office", "day"],                    // 13 the year's sales: the 5 % slice
  [A[9], "home", "lamp"],                     // 14 the family dinner: bucket + strawberry shortcake
  [A[10], "street", "night"],                 // 15 back in the queue: the question
];
export const SHOTS: ShotDef[] = CUTS.map(([a, s, l], i) => ({ id: i + 1, a, b: i + 1 < CUTS.length ? CUTS[i + 1][0] : TOTAL, light: l, set: () => s, tau: (t: number) => t }));
/** crossfades (frames) at place/time changes, keyed by the incoming shot id; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 9: 8, 13: 8, 14: 10 };
export const FLASH_AT = A[1];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** today (queue, banner, phone board) vs 1970 (shots 4-8) */
export const modern = (id: number) => id <= 3 || id >= 11;

// ---------------- geometry constants (set-local metres) ----------------
/** street: north facades at z FAC_N (facing +z), the shop front x SHOP_X0..SHOP_X1; its takeaway window and door */
export const FAC_N = -8, FAC_S = 8, SHOP_X0 = -3.2, SHOP_X1 = 3.2;
export const WIN = { x0: -2.4, x1: 0.4, y0: 0.95, y1: 2.35 }, DOOR = { x0: 1.0, x1: 2.2, y1: 2.35 };
/** the queue: person i stands at QX(i), QZ(i) (from the door down the street) */
export const QX = (i: number) => 0.5 - 0.78 * i, QZ = (i: number) => -5.9 + 0.22 * Math.sin(i * 1.9);
/** shop: counter top, fryer */
export const CTR_Y = 1.0, CTR_Z = -0.9, FRY = { x: -0.9, z: -2.4, y: 0.92 };
/** home: kotatsu top height; seated people sink below the floor by SIT */
export const KOT_Y = 0.42, SIT = 0.62, TV = { x: 2.3, z: -2.2, yaw: -0.62 };
/** the TV screen centre (set-local) and its facing direction */
export const TV_SCR: V3 = [TV.x + 0.345 * Math.sin(TV.yaw) - 0.09 * Math.cos(TV.yaw), 0.69, TV.z + 0.345 * Math.cos(TV.yaw) + 0.09 * Math.sin(TV.yaw)], TV_N: V3 = [Math.sin(TV.yaw), 0, Math.cos(TV.yaw)];
/** office: the pie chart board centre */
export const PIE = { x: 0.3, y: 1.5, z: -2.2, r: 0.46 };

// ---------------- story state: pure functions of (shot, time) ----------------
/** the banner: unrolled 0..1 (down) and rolled back 0..1 */
export const banner = (t: number) => ({ down: smooth(prog(t, T_BANNER_DOWN, T_BANNER_DOWN + 0.45)), up: smooth(prog(t, T_ROLL, T_ROLL + 0.5)) });
/** the 5 % slice slides out of the pie on "five" */
/** the bosses step out of the door (0 inside .. 1 out) as the banner rolls up */
export const bossOut = (t: number) => smooth(prog(t, T_ROLL + 0.15, T_ROLL + 0.75));
export const sliceOut = (t: number) => easeOut(prog(t, T_FIVE - 0.08, T_FIVE + 0.35));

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
export const Sh = (x: number, y: number, z: number) => at("shop", x, y, z);
export const Mk = (x: number, y: number, z: number) => at("market", x, y, z);
export const Hm = (x: number, y: number, z: number) => at("home", x, y, z);
export const Of = (x: number, y: number, z: number) => at("office", x, y, z);
export const Q = (i: number, dz = 0) => St(QX(i), 0, QZ(i) + dz);
export const P = {
  // the modern family in the queue (hook + ending): mum hugs the bucket, the kid in front, dad behind
  mum: Q(9), dad: St(QX(9) + 0.65, 0, QZ(9) + 0.6), kid: St(QX(9) + 0.55, 1.08, QZ(9) + 0.65),
  // 1970 street + shop front
  walkers: [St(-9, 0, -5.4), St(-14, 0, 5.8), St(4.5, 0, 5.2)] as V3[],
  okawara: St(1.25, 0, -6.4), mascot: St(2.75, 0, -7.25),
  // market
  expats: [Mk(-0.6, 0, 0.63), Mk(-0.05, 0, -0.3)] as V3[],
  // shop
  okShop: Sh(0.45, 0, 0.1), okBehind: Sh(-0.6, 0, -1.6), doubter: Sh(0.15, 0, -0.2),
  // home: seated round the kotatsu (y sunk by SIT)
  tv70: [Hm(-0.6, -SIT, -0.7), Hm(0.2, -SIT, -0.95), Hm(0.95, -SIT, -0.3)] as V3[],
  dinner: [Hm(-0.72, -SIT, -0.5), Hm(-0.25, -SIT, -0.85), Hm(0.74, -SIT, -0.5), Hm(0.3, -SIT, -0.85)] as V3[],
  // street today: two bosses come out of the door to hand buckets to the head of the queue
  bosses: [St(1.45, 0, -6.7), St(2.3, 0, -6.35)] as V3[], customer: St(QX(0), 0, QZ(0)),
  // office
  exec: Of(-0.55, 0, -0.9),
};
const eye = (p: V3, h = 1.6): V3 => [p[0], p[1] + h - 0.3, p[2]];
const off = (p: V3, dx: number, dy: number, dz: number): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
/** the hugged bucket sits in front of mum's chest */
export const MUM_BUCKET: V3 = off(P.mum, 0.0, 1.02, 0.3);

const S = SHOTS.map((s) => s.a);
const CAMS: Record<number, Key[]> = {
  // 1 hook: medium on the family in the queue, snow falling, drifting right to left along the line
  1: [{ f: 0, s: (f) => dolly(St(QX(9) - 3.0 + 0.008 * f, 1.75, -3.6 - 0.006 * f), St(QX(9) + 0.25, 1.45, -5.7), pushK(f, 0, 0.004), { fov: 44, roll: 0.03 }) }],
  // 2 close: the bucket in mum's arms, the RESERVED tag; a slow arc round it
  2: [{ f: S[1], s: (f) => { const u = (f - S[1]) / 40; return dolly(off(MUM_BUCKET, 0.75 - 0.3 * u, 0.42, 2.0), off(MUM_BUCKET, 0, 0.26, 0), pushK(f, S[1], 0.004, 0.008, 25), { fov: 36, roll: -0.04 }); } }],
  // 3 high: the queue snakes down the street to the glowing shop, rising
  3: [{ f: S[2], s: (f) => dolly(St(-21, 4.8 + 0.03 * (f - S[2]), 2.0), St(-4, 1.2, -6.2), pushK(f, S[2], 0.003), { fov: 48, roll: 0.03 }) }],
  // 4 1970: the same street at dusk, low and gliding toward the little shop, neon coming on
  4: [{ f: S[3], s: (f) => dolly(St(-13 + 0.02 * (f - S[3]), 1.5, 3.4), St(0, 2.4, -7.5), pushK(f, S[3], 0.003), { fov: 46, roll: -0.03 }) }],
  // 5 the empty TURKEY shelf: down the aisle past the expats, punch on "turkey"
  5: [{ f: S[4], s: (f) => dolly(Mk(0.6, 1.5, 3.6), Mk(-0.75, 1.1, -0.4), pushK(f, S[4], 0.003, 0.008, 25), { fov: 48, roll: 0.03 }) }],
  // 6 Okawara at his shop: medium from the road; on "He" close on the face and the idea
  6: [{ f: S[5], s: (f) => dolly(St(1.85, 1.45, -2.0), St(1.65, 1.25, -7.0), pushK(f, S[5], 0.003), { fov: 50, roll: -0.03 }) },
      { f: F(T_HE) - 4, cut: true, s: (f) => dolly(St(0.85, 1.45, -3.95), off(eye(P.okawara, 1.65), -0.15, -0.12, 0), pushK(f, F(T_HE) - 4, 0.003, 0.008, 25), { fov: 38, roll: 0.04 }) }],
  // 7 the barrel: low across the shop floor, Okawara lifts the bucket, the fryer steams behind; punch on "barrel"
  7: [{ f: S[6], s: (f) => dolly(Sh(1.3, 1.25, 4.4), Sh(-0.1, 1.32, -0.8), pushK(f, S[6], 0.003, 0.008, 25), { fov: 44, roll: 0.04 }) }],
  // 8 the doubter: reverse angle from behind the counter toward the door and the snowy window
  8: [{ f: S[7], s: (f) => dolly(Sh(-2.7, 1.6, 3.3), Sh(-0.2, 1.3, -0.8), pushK(f, S[7], 0.004, 0.008, 20), { fov: 46, roll: -0.03 }) }],
  // 9 1974: the living room, the family round the kotatsu watching the TV ad
  9: [{ f: S[8], s: (f) => dolly(Hm(-1.0, 2.1, 3.2), Hm(0.7, 0.8, -0.9), pushK(f, S[8], 0.003), { fov: 46, roll: 0.02 }) }],
  // 10 close on the TV screen: CHRISTMAS = CHICKEN
  10: [{ f: S[9], s: (f) => dolly(Hm(TV_SCR[0] + TV_N[0] * 2.0 + 0.1, 0.62, TV_SCR[2] + TV_N[2] * 2.0), Hm(TV_SCR[0], 0.56, TV_SCR[2]), pushK(f, S[9], 0.004, 0.008, 25), { fov: 34, roll: -0.04 }) }],
  // 11 today: down the long line (two hours), glide to the shop front for the PLEASE SUBSCRIBE banner, hold, it rolls up on the bosses
  11: [{ f: S[10], s: (f) => dolly(St(-15, 2.6, -2.3), St(-1, 1.6, -7.2), pushK(f, S[10], 0.003), { fov: 46, roll: 0.03 }) },
       { f: F(T_TWO) - 8, dur: 34, s: (f) => dolly(St(0.0, 1.8, 0.6), St(0.0, 1.5, -6.8), pushK(f, F(T_TWO) - 8, 0.0022), { fov: 50, roll: -0.02 }) },
       { f: F(T_ROLL) + 10, dur: 30, s: (f) => dolly(St(1.6, 1.7, -2.0), St(1.5, 1.45, -6.6), pushK(f, F(T_ROLL) + 10, 0.003), { fov: 46, roll: 0.02 }) }],
  // 12 close: a boss hands a bucket out of the window, steam in the cold
  12: [{ f: S[11], s: (f) => dolly(St(1.95, 1.5, -3.7), St(1.2, 1.32, -6.7), pushK(f, S[11], 0.004, 0.008, 20), { fov: 40, roll: 0.04 }) }],
  // 13 the chart: over the exec's shoulder to the pie; punch on "five"
  13: [{ f: S[12], s: (f) => dolly(Of(-0.3, 1.75, 3.6), Of(0.1, 1.45, -1.8), pushK(f, S[12], 0.003), { fov: 48, roll: -0.03 }) },
       { f: F(T_FIVE) - 8, dur: 26, s: (f) => dolly(Of(PIE.x + 0.5, 1.7, PIE.z + 4.0), Of(PIE.x + 0.14, PIE.y - 0.12, PIE.z), pushK(f, F(T_FIVE) - 8, 0.003, 0.006, 30), { fov: 40, roll: 0.03 }) }],
  // 14 the family dinner: high over the kotatsu, bucket and cake, creeping in
  14: [{ f: S[13], s: (f) => dolly(Hm(0.25, 2.6, 4.1), Hm(0.0, 0.85, -0.4), pushK(f, S[13], 0.0035, 0.007, 30), { fov: 50, roll: 0.03 }) }],
  // 15 back in the queue: low on mum and the bucket, the question card above
  15: [{ f: S[14], s: (f) => dolly(off(P.mum, 1.9, 1.6, 4.6), off(P.mum, 0.0, 1.55, 0), pushK(f, S[14], 0.0012), { fov: 40, roll: -0.03 }) }],
};

const KICKS: [number, number][] = [[A[1] / FPS + 0.05, 0.5], [T_IDEA, 0.4], [T_BARREL, 0.35], [T_WORKS, 0.4], [T_ROLL + 0.45, 0.3], [T_FIVE + 0.2, 0.5]];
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
  { f: 0, cInf: 9, focus: () => eyesOf(P.mum, 1.45) },
  { f: S[1], cInf: 12, focus: () => MUM_BUCKET },
  { f: S[2], cInf: 4 },
  { f: S[3], cInf: 5 },
  { f: S[4], cInf: 10, focus: () => eyesOf(P.expats[0]) },
  { f: S[5], cInf: 9, focus: () => eyesOf(P.okawara) }, { f: F(T_HE) - 4, cInf: 12, focus: () => eyesOf(P.okawara) },
  { f: S[6], cInf: 10, focus: () => eyesOf(P.okShop, 1.3) },
  { f: S[7], cInf: 11, focus: () => eyesOf(P.doubter) },
  { f: S[8], cInf: 7, focus: () => Hm(0, 1.0, -0.8) },
  { f: S[9], cInf: 10, focus: () => Hm(TV_SCR[0], TV_SCR[1], TV_SCR[2]) },
  { f: S[10], cInf: 5 }, { f: F(T_TWO) - 8, dur: 30, cInf: 6, focus: () => St(0.3, 2.4, -6.8) },
  { f: S[11], cInf: 11, focus: () => St(0.97, 1.4, -6.3) },
  { f: S[12], cInf: 8, focus: () => Of(PIE.x, PIE.y, PIE.z) },
  { f: S[13], cInf: 9, focus: () => Hm(0, KOT_Y + 0.2, 0) },
  { f: S[14], cInf: 11, focus: () => eyesOf(P.mum, 1.45) },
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
  { a: S[4], b: S[5], kind: "cart", pos: Mk(0.9, 0, 2.3), yaw: 0.3 },
  { a: S[8], b: S[9], kind: "plant", pos: Hm(-2.2, 0, 1.6) },
  { a: S[12], b: S[13], kind: "chair", pos: Of(0.35, 0, 1.4), yaw: 0.5 },
];
