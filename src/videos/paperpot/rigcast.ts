// The planes cast drawn with the VenkyClips puppet rig (rig.ts, copied from the retired shared/rig.ts): head, body (posable arms) and
// legs are drawn on their own canvases exactly like shared/engine.tsx does, then composed onto the same 600 x 1000
// design card the toon drawing used (soles at y 975, centred at x 300), scaled so the head top lands where the toon
// head top did. Props the rig has no equivalent for (notepad, pencil, chalk, pin, lantern) are drawn here.
import { Look, Expr as RExpr, Hand, HEAD_BOX, BODY_BOX, LEG_BOX, drawHead, drawBody, drawLeg, K } from "./rig";
import { Pen, Expr, FrontOpts, Pose, headBlob } from "./toon";

/** mathematician: brown plaid tweed suit + waistcoat, round glasses, short beard, no hat */
export const MATH_LOOK: Look = { c: "#8a6040", pat: "plaid", kind: "vest", hair: ["#3c2a1e", "sweep"], glasses: true, beard: "#5a3e2a" };
/** crew chief: blue-grey overalls, brown cap, sideburns */
export const CHIEF_LOOK: Look = { c: "#6f8299", kind: "plain", hat: "cap", hatCol: "#6a3c1e", chops: "#4a2c18" };
/** ground crew: olive uniform with a cap */
export const crewLook = (v = 0): Look => ({ c: ["#6b7440", "#646d3c", "#737b47"][v % 3], kind: "uniform", hat: "cap", hatCol: ["#5d6536", "#6a723f", "#555c33"][v % 3], ...(v % 3 === 2 ? { skin: "#c99067" } : {}) });

/** the cook: one strong cobalt dress nobody else wears, a tall folded paper-boat hat with a cobalt band */
export const COOK_LOOK: Look = { c: "#2a55d6", kind: "dress", hair: ["#3a2216", "bun"], boat: "#2a55d6", freckles: true };
/** the king: plum cloak, gold crown (slip 0..1), big nose, curled moustache; eyebrows go after the whoosh */
export const kingLook = (slip: number, singed: boolean): Look => ({ c: "#7a2c6e", kind: "cloak", hair: ["#d9d2c4", "curl"], crown: slip, nose: true,
  moustache: "#e8e2d6", curlStache: true, ...(singed ? { noBrows: true, soot: true } : {}) });
export const courtLook = (v = 0): Look => [
  { c: "#3f7a4a", kind: "tunic", hat: "chaperon", hatCol: "#2f5a3a" },
  { c: "#b07a2a", kind: "coat", hair: ["#5a3a22", "sweep"], glasses: true },
  { c: "#8a3a2a", kind: "uniform", hat: "tricorn", hatCol: "#3a2430", chops: "#4a2c18" },
  { c: "#6a6a7a", kind: "uniform", hat: "tricorn", hatCol: "#2a2a36", skin: "#c99067" },
  { c: "#c0607a", kind: "dress", hat: "bonnet2", hatCol: "#f3e6c8" },
][v % 5] as Look;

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
    case "hips": return { L: [-98, 276], R: [98, 276], front: false };
    case "belly": return { L: [-50, 262], R: [50, 262 + 4 * Math.sin(k * 31.4)], front: true };
    case "stir": return { L: [-100, 270], R: [118 + 22 * w, 262 + 14 * c], front: true };
    case "potup": case "lift": return { L: [120, 300 + 4 * w], R: [270, 290 + 4 * w], front: true };
    case "spoon": return { L: REST[0], R: [34, 168 + 10 * w], front: true };
    case "key": return { L: [-98, 276], R: [158, 30 + 10 * w], front: false };
    case "ask": return { L: [-150, 190], R: [150, 190 - 6 * w], front: false };
    case "sheet": return { L: [-112, 210], R: [112, 210 + 4 * w], front: true };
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
  if (pose === "stir") { line(g, [R[0], R[1]], [R[0] - 30, R[1] + 190], 16); line(g, [R[0], R[1]], [R[0] - 30, R[1] + 190], 8, "#b07a44"); stamp(g, R, 1); }
  if (pose === "potup") { const y = R[1] + 60, x = 196; poly(g, [[x - 110, y - 170], [x + 110, y - 170], [x + 78, y + 20], [x - 78, y + 20]], "#fbf8ef", 8); line(g, [x - 52, y - 168], [x - 38, y + 18], 4, "#b9a98c"); line(g, [x + 52, y - 168], [x + 38, y + 18], 4, "#b9a98c"); line(g, [x - 106, y - 150], [x + 106, y - 150], 5, "#d8c8a4"); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "spoon") { line(g, [R[0] + 10, R[1] + 10], [R[0] + 70, R[1] + 120], 12); line(g, [R[0] + 10, R[1] + 10], [R[0] + 70, R[1] + 120], 6, "#d8d8d0"); g.beginPath(); g.ellipse(R[0] - 6, R[1] - 6, 20, 14, 0.5, 0, 7); g.fillStyle = "#c9c9c0"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "key") { g.save(); g.translate(R[0], R[1]); g.scale(1.5, 1.5); g.translate(-R[0], -R[1]); const x = R[0], y = R[1] + 20; line(g, [x, R[1]], [x, y + 20], 5);
    g.beginPath(); g.arc(x, y + 44, 26, 0, 7); g.lineWidth = 22; g.strokeStyle = K; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#f3c545"; g.stroke();
    line(g, [x, y + 70], [x, y + 200], 22); line(g, [x, y + 70], [x, y + 200], 12, "#f3c545");
    poly(g, [[x, y + 160], [x + 40, y + 160], [x + 40, y + 182], [x + 22, y + 182], [x + 22, y + 200], [x, y + 200]], "#f3c545", 6); stamp(g, R, 1); g.restore(); }
  if (pose === "sheet") { poly(g, [[L[0] - 10, L[1] - 120], [R[0] + 10, R[1] - 124], [R[0] + 14, R[1] + 40], [L[0] - 14, L[1] + 44]], "#f6efdc", 7); line(g, [0, L[1] - 120], [0, L[1] + 44], 3, "#c9b994"); stamp(g, L, -1); stamp(g, R, 1); }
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
