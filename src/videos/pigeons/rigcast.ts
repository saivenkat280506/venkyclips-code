// The planes cast drawn with the VenkyClips puppet rig (rig.ts, copied from the retired shared/rig.ts): head, body (posable arms) and
// legs are drawn on their own canvases exactly like shared/engine.tsx does, then composed onto the same 600 x 1000
// design card the toon drawing used (soles at y 975, centred at x 300), scaled so the head top lands where the toon
// head top did. Props the rig has no equivalent for (notepad, pencil, chalk, pin, lantern) are drawn here.
import { Look, Expr as RExpr, Hand, HEAD_BOX, BODY_BOX, LEG_BOX, drawHead, drawBody, drawLeg, K } from "./rig";
import { Pen, Expr, FrontOpts, Pose, headBlob } from "./toon";

// ---------------- the pigeons cast (USS Langley, 1922) ----------------
/** the sailor (hero): the only bright yellow on screen (oilskin), oversized white sailor hat with a red pompom, freckles */
export const SAILOR_LOOK: Look = { c: "#f5c518", kind: "coat", hat: "dixie", freckles: true, skin: "#f2c9a0" };
/** the executive officer: navy uniform, white-topped officer's cap, big moustache */
export const OFFICER_LOOK: Look = { c: "#22305f", kind: "uniform", hat: "officer", hatCol: "#1a2248", moustache: "#2a1a14", chops: "#2a1a14" };
/** the pigeon quartermaster (flown in): brown leather flying helmet + goggles, olive coat, ginger moustache */
export const QM_LOOK: Look = { c: "#6b7440", kind: "coat", hat: "aviator", hatCol: "#7a4a24", moustache: "#c0662a" };
/** deck crew: blue jumpers, navy caps */
export const crewLook = (v = 0): Look => ({ c: ["#3a5a9a", "#34548e", "#4062a4"][v % 3], kind: "plain", hat: "cap", hatCol: "#1d2650", ...(v % 3 === 1 ? { skin: "#c99067" } : {}) });

const EXPR: Record<Expr, RExpr> = {
  neutral: "plan", stern: "stern", grin: "grin", laugh: "grin", whistle: "talk", nervous: "worry", shock: "shock", relief: "grin",
  relief_open: "grin", dazed: "worry", pained: "sad", smile: "talk", smile_closed: "smug", lick: "talk",
};

// rig sizes (design units, soles = 0): hip 226, head centre 476, bare head top ~ 593
const HIP = 226, HEADC = 476, TOP = 593, BODY0 = 566;
const REST: [Hand, Hand] = [[-104, 292], [104, 292]];
const hands = (pose: Pose | undefined, k: number): { L: Hand; R: Hand; front: boolean } => {
  const w = Math.sin(k * 6.2832), c = Math.cos(k * 6.2832);
  switch (pose) {
    case "point": return { L: [-98, 276], R: [176, 56 - 14 * k], front: false };
    case "reach": case "chalk": case "pin": return { L: REST[0], R: [136 + 6 * w, -4 + 8 * c], front: false };
    case "hold": return { L: [-52, 262], R: [168, 70 - 8 * k], front: false };
    case "lantern": return { L: REST[0], R: [160, 120], front: false };
    case "notepad": return { L: [-38, 250], R: [40 + 4 * Math.sin(k * 12.57), 232 + 3 * Math.cos(k * 12.57)], front: true };
    case "fling": return { L: [-176, 30 + 10 * w], R: [176, 30 - 10 * w], front: false };
    case "net": return { L: [-60, 250], R: [150, 120], front: false };
    case "case": return { L: REST[0], R: [120, 310], front: false };
    case "shrug": return { L: [-170, 200 - 10 * w], R: [170, 200 - 10 * w], front: false };
    case "think": return { L: [-60, 280], R: [36, 214], front: true };
    case "hips": return { L: [-98, 276], R: [98, 276], front: false };
    case "belly": return { L: [-50, 262], R: [50, 262 + 4 * Math.sin(k * 31.4)], front: true };
    default: return { L: REST[0], R: REST[1], front: false };
  }
};
const rd = (h: Hand): Hand => [Math.round(h[0] / 3) * 3, Math.round(h[1] / 3) * 3];

// part canvases are cached: the same head / body / leg is asked for on many frames
const cache = new Map<string, HTMLCanvasElement>();
const part = (key: string, w: number, h: number, m: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const kk = `${Math.round(w * m)}x${Math.round(h * m)}|${key}`;
  let cv = cache.get(kk);
  if (!cv) {
    if (cache.size > 40) cache.clear();
    cv = document.createElement("canvas"); cv.width = Math.round(w * m); cv.height = Math.round(h * m);
    const g = cv.getContext("2d")!; g.setTransform(m, 0, 0, m, 0, 0); draw(g);
    cache.set(kk, cv);
  }
  return cv;
};

const stamp = (g: CanvasRenderingContext2D, [x, y]: Hand, side: number) => { // a small white hand over a prop
  g.save(); g.translate(x, y); g.scale(side, 1); const p = new Path2D("M-16 -12Q-18 -30 0 -28Q20 -28 20 -6Q20 18 0 18Q-18 16 -16 -12Z");
  g.fillStyle = "#fff8ec"; g.fill(p); g.lineWidth = 7; g.lineJoin = g.lineCap = "round"; g.strokeStyle = K; g.stroke(p); g.restore();
};
const poly = (g: CanvasRenderingContext2D, pts: [number, number][], f: string, w = 6) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = f; g.fill();
  g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.strokeStyle = K; g.stroke();
};
const line = (g: CanvasRenderingContext2D, a: [number, number], b: [number, number], w: number, col = K) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineWidth = w; g.lineCap = "round"; g.strokeStyle = col; g.stroke(); };

/** props in body space (origin = body card origin), after the body so they sit in front of the torso */
const props = (g: CanvasRenderingContext2D, pose: Pose | undefined, L: Hand, R: Hand) => {
  if (pose === "chalk") { line(g, [R[0] - 6, R[1] + 6], [R[0] + 14, R[1] - 24], 17); line(g, [R[0] - 6, R[1] + 6], [R[0] + 14, R[1] - 24], 9, "#f4f4ee"); stamp(g, R, 1); }
  if (pose === "pin") {
    line(g, [R[0], R[1] - 10], [R[0] + 6, R[1] - 36], 5, "#9aa0a6");
    g.beginPath(); g.ellipse(R[0] + 6, R[1] - 42, 13, 13, 0, 0, 7); g.fillStyle = "#d8322a"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, R, 1);
  }
  if (pose === "lantern") {
    const x = R[0], y = R[1] + 14;
    line(g, [x, R[1]], [x, y], 5);
    poly(g, [[x - 28, y], [x + 28, y], [x + 22, y + 14], [x - 22, y + 14]], "#2c2a26", 5);
    poly(g, [[x - 24, y + 14], [x + 24, y + 14], [x + 26, y + 80], [x - 26, y + 80]], "#ffd27a", 6);
    g.beginPath(); g.ellipse(x, y + 46, 11, 20, 0, 0, 7); g.fillStyle = "#fff6d8"; g.fill();
    poly(g, [[x - 31, y + 80], [x + 31, y + 80], [x + 31, y + 92], [x - 31, y + 92]], "#2c2a26", 5); stamp(g, R, 1);
  }
  if (pose === "net") { // a long butterfly-net pole up and over the shoulder
    line(g, [R[0] - 30, R[1] + 60], [R[0] + 70, R[1] - 200], 16); line(g, [R[0] - 30, R[1] + 60], [R[0] + 70, R[1] - 200], 8, "#b07a44");
    g.beginPath(); g.ellipse(R[0] + 90, R[1] - 250, 56, 40, -0.4, 0, 7); g.fillStyle = "rgba(240,236,220,.55)"; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke();
    for (let i = -2; i <= 2; i++) line(g, [R[0] + 90 + i * 20, R[1] - 282], [R[0] + 90 + i * 14, R[1] - 214], 3, "rgba(36,23,38,.5)"); stamp(g, R, 1); }
  if (pose === "case") { poly(g, [[R[0] - 50, R[1]], [R[0] + 50, R[1]], [R[0] + 50, R[1] + 70], [R[0] - 50, R[1] + 70]], "#8a5a2a", 6); line(g, [R[0] - 50, R[1] + 30], [R[0] + 50, R[1] + 30], 4, "#5a3a1a"); stamp(g, R, 1); }
  if (pose === "notepad") {
    const [x, y] = L;
    poly(g, [[x - 28, y - 62], [x + 34, y - 70], [x + 40, y + 8], [x - 22, y + 16]], "#f6f1df", 6);
    for (let i = 0; i < 4; i++) line(g, [x - 16, y - 44 + i * 14], [x + 26, y - 50 + i * 14], 3, "#7a8aa8");
    stamp(g, L, -1);
    line(g, [R[0] - 12, R[1] + 16], [R[0] + 8, R[1] - 26], 14); line(g, [R[0] - 12, R[1] + 16], [R[0] + 8, R[1] - 26], 7, "#e8b84a"); stamp(g, R, 1);
  }
};

/** drop-in for toon.bodyFront: the same 600 x 1000 card, the rig cast on it */
export const rigFront = (p: Pen, look: Look, o: { bodyH: number }, opts: FrontOpts) => {
  const g = p.g, k = (opts.k ?? 0), pose = opts.pose;
  const s = o.bodyH / (look.hat ? TOP + 33 : TOP), m = s * (g.getTransform().a || 1);
  const e = EXPR[opts.expr ?? "neutral"], lq = Math.round((opts.look ?? 0) * 6) / 6, lid = Number(opts.blink ?? 0) >= 0.5;
  const open = opts.expr === "laugh" && (k * 4) % 1 > 0.5;
  const { L: L0, R: R0, front } = hands(pose, k), L = rd(L0), R = rd(R0), held = null;
  const lk = JSON.stringify(look);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const y = (h: number) => 975 - h * s;
  for (const j of [0, 1]) {
    const c = part("L", LEG_BOX.w, LEG_BOX.h, m, (q) => drawLeg(q, 0));
    g.drawImage(c, 300 + (j ? 32 : -32) * s - LEG_BOX.ox * s, y(HIP) - LEG_BOX.oy * s, LEG_BOX.w * s, LEG_BOX.h * s);
  }
  const b = part(`B|${lk}|${L}|${R}|${front}|${pose ?? ""}`, BODY_BOX.w, BODY_BOX.h, m, (q) => { drawBody(q, look, L, R, front, held); q.save(); q.translate(BODY_BOX.ox, BODY_BOX.oy); props(q, pose, L, R); q.restore(); });
  g.drawImage(b, 300 - BODY_BOX.ox * s, y(BODY0) - BODY_BOX.oy * s, BODY_BOX.w * s, BODY_BOX.h * s);
  const h = part(`H|${lk}|${e}|${lq}|${lid}|${open}`, HEAD_BOX.w, HEAD_BOX.h, m, (q) => drawHead(q, look, e, lq, lid, open));
  g.drawImage(h, 300 - HEAD_BOX.ox * s, y(HEADC) - HEAD_BOX.oy * s, HEAD_BOX.w * s, HEAD_BOX.h * s);
  g.restore();
};
/** height (design units) of the toon figure from sole to bare head top, so the rig card lands where it did */
export const toonHeight = (seed: number, stout: boolean, facing: number) => {
  const H = headBlob(seed, 118, facing), HH = 2 * H.b;
  return (1 + (stout ? 1.15 : 1.1) + (stout ? 1.32 : 1.4)) * HH;
};
