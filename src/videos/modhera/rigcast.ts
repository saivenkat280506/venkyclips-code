// The breach cast drawn with the VenkyClips puppet rig (rig.ts, copied from the retired shared/rig.ts): head, body (posable arms) and
// legs are drawn on their own canvases exactly like shared/engine.tsx does, then composed onto the same 600 x 1000
// design card the toon drawing used (soles at y 975, centred at x 300), scaled so the head top lands where the toon
// head top did. Props the rig has no equivalent for (notepad, pencil, chalk, pin, lantern) are drawn here.
import { Look, Expr as RExpr, Hand, HEAD_BOX, BODY_BOX, LEG_BOX, drawHead, drawBody, drawLeg, K } from "./rig";
import { Pen, Expr, FrontOpts, Pose, headBlob } from "./toon";

// ---------------- the cast of "The Indian Temple Built to Catch a Sunrise" ----------------
/** the builder (hero): big white eyes, bulbous nose, black moustache, wrapped saffron turban with a teal jewel, bare chest,
 *  blue sash, white dhoti, gold arm bands + ear studs */
const SKIN = "#e8b48e";
export const HERO_LOOK: Look = { c: "#e8b48e", kind: "dhoti", skin: SKIN, hand: "#f0c4a0", nose: "#eab08c", hat: "turban", hatCol: "#f29a2e", jewel: "#36d6c8",
  moustache: "#1c1418", sash: "#5c9ee6", bands: "#f2c040", earring: "#f2c040", lower: "#f6f4ee" };
/** King Bhima I: gold mukut, red top, yellow sash + dhoti, moustache */
export const KING_LOOK: Look = { c: "#c4283a", kind: "rajah", skin: SKIN, hand: "#f0c4a0", nose: "#eab08c", hat: "mukut", moustache: "#1c1418", sash: "#f2c040",
  bands: "#f2c040", earring: "#f2c040", lower: "#f6c838" };
/** two more builders: a green turban + orange sash, a red turban + no sash */
export const B1_LOOK: Look = { ...HERO_LOOK, hatCol: "#3aa06a", jewel: "#f2c040", sash: "#f28c28", nose: "#e0a07c", skin: "#d49a72" };
export const B2_LOOK: Look = { ...HERO_LOOK, hatCol: "#d8402e", jewel: "#36d6c8", sash: "#f2e6c8", nose: "#dca484", moustache: "#2a1e18", skin: "#dca27a" };
/** the priest: saffron dhoti, white thread, no turban, black hair tied */
export const PRIEST_LOOK: Look = { c: "#e0a07c", kind: "dhoti", skin: "#d8a07c", hand: "#f0c4a0", nose: "#d89a78", hair: ["#17121a", "sweep"], sash: "#fbf6ea", lower: "#f2922e", earring: "#f2c040" };
/** today's visitors */
export const TOUR_LOOKS: Look[] = [
  { c: "#2a8ad0", kind: "plain", hand: "#f0c4a0", skin: "#d8a07c", hair: ["#17121a", "sweep"], nose: "#d89a78" },
  { c: "#e0407a", kind: "dress", hand: "#f0c4a0", skin: "#c88a64", hair: ["#17121a", "bun"], locks: "#17121a", trim: "#f6c838" },
  { c: "#f2c040", kind: "plain", hand: "#f0c4a0", skin: "#e8b48e", hat: "cap", hatCol: "#2a5ab0", nose: "#e0a07c" },
];

const EXPR: Record<Expr, RExpr> = {
  neutral: "plan", stern: "stern", grin: "grin", laugh: "grin", whistle: "talk", nervous: "worry", shock: "shock", relief: "grin",
  relief_open: "grin", dazed: "worry", pained: "sad", smile: "talk", smile_closed: "smug", lick: "talk", cry: "cry",
  suspicious: "suspicious", anger: "anger", shout: "shout", scared: "scared", teary: "teary", joy: "joy", determined: "determined",
};

// rig sizes (design units, soles = 0): hip 226, head centre 476, bare head top ~ 593
const HIP = 226, HEADC = 476, TOP = 593, BODY0 = 566;
const REST: [Hand, Hand] = [[-104, 292], [104, 292]];
const hands = (pose: Pose | undefined, k: number): { L: Hand; R: Hand; front: boolean } => {
  const w = Math.sin(k * 6.2832), c = Math.cos(k * 6.2832);
  switch (pose) {
    case "cheeks": return { L: [-134 - 4 * w, 108], R: [134 + 4 * w, 108], front: false };
    case "namaste": return { L: [-14, 196], R: [14, 196], front: true };
    case "brow": return { L: [-98, 276], R: [70, -40 + 4 * w], front: false };
    case "present": return { L: [-168 - 8 * w, 150], R: [168 + 8 * w, 150], front: false };
    case "board": return { L: [-150, 40], R: [150, 40], front: false };
    case "point": return { L: [-98, 276], R: [176, 56 - 14 * k], front: false };
    case "reach": case "chalk": case "pin": return { L: REST[0], R: [136 + 6 * w, -4 + 8 * c], front: false };
    case "hold": return { L: [-52, 262], R: [168, 70 - 8 * k], front: false };
    case "lantern": return { L: REST[0], R: [160, 120], front: false };
    case "notepad": return { L: [-38, 250], R: [40 + 4 * Math.sin(k * 12.57), 232 + 3 * Math.cos(k * 12.57)], front: true };
    case "hips": return { L: [-98, 276], R: [98, 276], front: false };
    case "belly": return { L: [-50, 262], R: [50, 262 + 4 * Math.sin(k * 31.4)], front: true };
    case "torch": return { L: [-96, 270], R: [172, 172 + 4 * w], front: false };
    case "plead": return { L: [-22, 214], R: [22, 214], front: true };
    case "sack": return { L: [-70, 300], R: [70, 300], front: true };
    case "shrug": return { L: [-170, 200 - 10 * w], R: [170, 200 - 10 * w], front: false };
    case "giggle": return { L: [-46, 262 + 6 * Math.sin(k * 31.4)], R: [150, 110 + 6 * Math.sin(k * 31.4)], front: false };
    case "wag": return { L: REST[0], R: [130 + 18 * Math.sin(k * 25), -20], front: false };
    case "scoop": return { L: [-60, 250], R: [140, 200], front: false };
    case "chop": { const u = Math.max(-0.2, Math.min(1, k)); return { L: [196 - 76 * u, 40 + 180 * u + 60 * Math.min(0, u)], R: [246 - 96 * u, -6 + 306 * u + 80 * Math.min(0, u)], front: u > 0.6 }; }
    case "brush": return { L: [-70, 300], R: [70 + 12 * Math.sin(k * 6.283), 286 + 6 * Math.cos(k * 6.283)], front: true };
    case "banner": return { L: [-150, -30], R: [150, -30], front: false };
    case "cheer": return { L: [-170, -50 + 20 * w], R: [170, -50 - 20 * w], front: false };
    case "spoon": return { L: [-50, 262 + 4 * Math.sin(k * 31.4)], R: [140, 40], front: false };
    case "signal": return { L: REST[0], R: [126 + 8 * w, -84], front: false };
    case "chin": return { L: [-44, 250], R: [30, 150], front: true };
    case "saw": return { L: [70 + 50 * w, 250], R: [150 + 50 * w, 268], front: true };
    case "mallet": { const u = Math.max(0, Math.min(1, k)); return { L: [-96, 250], R: [176 - 20 * u, 20 + 230 * u * u], front: false }; }
    case "bar": return { L: [-118, 196], R: [118, 196], front: true };
    case "tablet": return { L: [-26, 236], R: [26, 236], front: true };
    case "rod": return { L: [-98, 276], R: [168, 196], front: false };
    case "cord": { const u = Math.max(0, Math.min(1, k)); return { L: [-60, 262], R: [150, 150 - 140 * u], front: false }; }
    case "hammer": return { L: [-150, 120 + 10 * w], R: [172, 70 - 30 * w], front: false };
    case "basket": return { L: [-82, 280], R: [82, 280], front: true };
    case "fist": return { L: [-98, 276], R: [150, -60 + 14 * w], front: false };
    case "pour": return { L: [-40, 180], R: [146, -56 + 4 * w], front: false };
    case "jug": return { L: [-98, 276], R: [150, -60 + 10 * w], front: false };
    case "rum": return { L: [-40, 250], R: [120, 200], front: true };
    case "mug": return { L: [-98, 276], R: [158, 92 + 8 * w], front: false };
    case "shush": return { L: [-98, 276], R: [14, 150], front: true };
    case "head": return { L: [-118, 34 + 6 * w], R: [118, 34 - 6 * w], front: false };
    case "chair": { const u = Math.max(0, Math.min(1, k)); return { L: [-60 + 120 * u, -90 + 220 * u], R: [60 + 120 * u, -90 + 220 * u], front: false }; }
    case "ladle": return { L: [-60, 250], R: [150, 186 + 10 * w], front: false };
    case "sip": return { L: [-98, 276], R: [150, 176], front: false };
    case "arms": return { L: [44, 222], R: [-44, 216], front: true };
    case "hug": return { L: [-84, 222], R: [84, 222], front: true };
    case "barrel": return { L: [-206, 90], R: [98, 276], front: false };
    case "offer": return { L: [-98, 276], R: [178, 176 + 6 * w], front: false };
    case "drum": return { L: [-50, 262], R: [150, 96 + 6 * w], front: false };
    case "blueprint": return { L: [-150, 176 + 4 * w], R: [150, 176 - 4 * w], front: true };
    case "roll": return { L: [-98, 276], R: [168, 40 + 10 * w], front: false };
    case "phone": return { L: [-70, 40], R: [60, 250], front: true };
    case "type": return { L: [-60, 300 + 10 * Math.max(0, Math.sin(k * 40))], R: [60, 300 + 10 * Math.max(0, Math.sin(k * 40 + 2))], front: true };
    case "lean": return { L: [-98, 276], R: [-30, 236], front: false };
    case "basin": return { L: [-110, 300 + 3 * w], R: [110, 300 - 3 * w], front: true };
    case "goldroll": return { L: [-120, 60 + 10 * w], R: [190, -170 + 10 * c], front: false };
    case "ledger": return { L: [-84, 232], R: [36 + 10 * Math.sin(k * 25), 214 + 5 * Math.cos(k * 25)], front: true };
    case "magnify": return { L: [-60, 300], R: [96, 300 + 4 * w], front: true };
    case "linen": return { L: [-92, 330], R: [92, 330 + 3 * w], front: true };
    case "ear": return { L: REST[0], R: [128, 66 + 4 * w], front: false };
    case "drumstick": return { L: [-98, 276], R: [70, 150 + 12 * Math.max(0, w)], front: true };
    case "stamp": { const u = Math.max(0, Math.min(1, k)); return { L: [-96, 262], R: [96 - 10 * u, -40 + 330 * u], front: u > 0.5 }; }
    case "scroll": return { L: [-60, 250], R: [150, 40 + 3 * w], front: false };
    case "coins": return { L: [-70, 250], R: [158, 196 + 6 * w], front: false };
    case "feed": return { L: [-98, 276], R: [110, 170 + 10 * w], front: false };
    case "bspoon": return { L: [-70, 250], R: [120, 250 - 30 * Math.max(0, w)], front: true };
    case "cup": return { L: [-50, 220], R: [46, 120 + 6 * w], front: true };
    case "card": return { L: [-170, 440], R: [170, 440], front: true };
    case "watch": return { L: [-98, 276], R: [150, 120], front: false };
    case "letter": return { L: [-98, 276], R: [160, 150 + 4 * w], front: false };
    case "case": return { L: [-98, 276], R: [110, 330], front: false };
    case "scratch": return { L: [-60, 280], R: [70, -40 + 8 * w], front: false };
    case "clap": { const u = Math.abs(Math.sin(k * 12.57)); return { L: [-20 - 40 * u, 170], R: [20 + 40 * u, 170], front: true }; }
    case "sew": return { L: [-46, 236], R: [44 + 8 * Math.sin(k * 12.57), 214 + 6 * Math.cos(k * 12.57)], front: true };
    case "shell": return { L: [-98, 276], R: [150, 236 + 6 * w], front: false };
    case "bless": return { L: [-70, 236], R: [140, 30 + 6 * w], front: false };
    case "oar": return { L: [-60, 250], R: [60, 250], front: true };
    case "speak": return { L: [-98, 276], R: [150, 176 + 14 * w], front: false };
    case "trumpet": return { L: [-98, 276], R: [54, 150], front: true };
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

let HANDC = "#fff8ec";
const stamp = (g: CanvasRenderingContext2D, [x, y]: Hand, side: number) => { // a small white hand over a prop
  g.save(); g.translate(x, y); g.scale(side, 1); const p = new Path2D("M-16 -12Q-18 -30 0 -28Q20 -28 20 -6Q20 18 0 18Q-18 16 -16 -12Z");
  g.fillStyle = HANDC; g.fill(p); g.lineWidth = 7; g.lineJoin = g.lineCap = "round"; g.strokeStyle = K; g.stroke(p); g.restore();
};
const poly = (g: CanvasRenderingContext2D, pts: [number, number][], f: string, w = 6) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = f; g.fill();
  g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.strokeStyle = K; g.stroke();
};
const P2 = (g: CanvasRenderingContext2D, d: string, f: string) => { const p = new Path2D(d); g.fillStyle = f; g.fill(p); g.lineWidth = 6; g.lineJoin = "round"; g.strokeStyle = K; g.stroke(p); };
const line = (g: CanvasRenderingContext2D, a: [number, number], b: [number, number], w: number, col = K) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineWidth = w; g.lineCap = "round"; g.strokeStyle = col; g.stroke(); };

/** body-space centre of the axe head for the chop pose at swing k (for the chips) */
/** the axe sprite (drawn by cast.ts axeFx) in local haft coords: a along the haft from the butt, b across toward the blade */
export const drawAxe = (g: CanvasRenderingContext2D, len: number, head: number, bs: number, q: number, cx: number, cy: number) => {
  const P = (a: number, b: number): [number, number] => [cx + a * q, cy - b * q * bs];
  const ln = (a0: number, a1: number, w: number, c: string) => { g.lineCap = "round"; g.strokeStyle = c; g.lineWidth = w * q; g.beginPath(); g.moveTo(...P(a0, 0)); g.lineTo(...P(a1, 0)); g.stroke(); };
  ln(0, head, 30, K); ln(0, head, 18, "#a8763e");
  const pts = [P(head - 60, 0), P(head + 66, 0), P(head + 114, 170), P(head - 100, 170)];
  g.beginPath(); g.moveTo(...pts[0]); for (const t of pts.slice(1)) g.lineTo(...t); g.closePath(); g.fillStyle = "#8a929c"; g.fill(); g.lineJoin = "round"; g.lineWidth = 10 * q; g.strokeStyle = K; g.stroke();
  g.lineWidth = 12 * q; g.strokeStyle = "#eef2f6"; g.beginPath(); g.moveTo(...P(head + 100, 158)); g.lineTo(...P(head - 88, 158)); g.stroke();
};
export const axeHead = (k: number): Hand => { const { L, R } = handsOf("chop", Math.round(k * 60) / 60), dx = R[0] - L[0], dy = R[1] - L[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, sd = nx > 0 ? 1 : -1; return [R[0] + ux * 240 + nx * sd * 110, R[1] + uy * 240 + ux * sd * 110]; };
/** props in body space (origin = body card origin), after the body so they sit in front of the torso */
/** body-space tip of the burning stick held in hand R; k = fraction of the stick left (1 = new, 0 = burnt to the hand) */
export const torchTip = (R: Hand, k: number): Hand => [R[0] + 34 + 30 * k, R[1] - 40 - 176 * k];
/** the stoneware whiskey jug held in hand R and tipped for the pour: body centre and the mouth (the stream starts at the mouth) */
export const JUG_TILT = 2.3;
const rot = (x: number, y: number, a: number): Hand => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export const jugMouth = (R: Hand, tilt = JUG_TILT): Hand => { const m = rot(0, -96 * 1.25, tilt); return [R[0] + 34 + m[0], R[1] + m[1]]; };
const drawJug = (g: CanvasRenderingContext2D, cx: number, cy: number, tilt: number, label: string, s = 1) => {
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(s, s);
  poly(g, [[-14, -96], [14, -96], [16, -70], [-16, -70]], "#6a4a30", 7);
  g.beginPath(); g.moveTo(-22, -72); g.bezierCurveTo(-70, -60, -62, 40, -46, 56); g.lineTo(46, 56); g.bezierCurveTo(62, 40, 70, -60, 22, -72); g.closePath();
  g.fillStyle = "#e8dcc0"; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke();
  g.save(); g.clip(); g.fillStyle = "#8a5a32"; g.fillRect(-80, -80, 160, 52); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-44, -20, 12, 66); g.restore();
  g.beginPath(); g.moveTo(-22, -72); g.bezierCurveTo(-70, -60, -62, 40, -46, 56); g.lineTo(46, 56); g.bezierCurveTo(62, 40, 70, -60, 22, -72); g.closePath(); g.lineWidth = 8; g.strokeStyle = K; g.stroke();
  g.beginPath(); g.moveTo(26, -64); g.bezierCurveTo(70, -76, 76, -20, 48, -12); g.lineWidth = 16; g.strokeStyle = K; g.stroke(); g.lineWidth = 7; g.strokeStyle = "#8a5a32"; g.stroke();
  g.fillStyle = "#3a2418"; g.font = "900 34px Georgia, serif"; g.textAlign = "center"; g.fillText(label, 0, 28);
  g.restore();
};
const drawLadle = (g: CanvasRenderingContext2D, R: Hand, a: number) => { const [x, y] = R, e = rot(0, 150, a);
  line(g, [x - e[0] * 0.25, y - e[1] * 0.25], [x + e[0], y + e[1]], 14); line(g, [x - e[0] * 0.25, y - e[1] * 0.25], [x + e[0], y + e[1]], 7, "#d8dce2");
  g.beginPath(); g.ellipse(x + e[0], y + e[1] + 10, 30, 22, 0, 0, 7); g.fillStyle = "#c8ccd2"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke();
  g.beginPath(); g.ellipse(x + e[0], y + e[1] + 4, 22, 9, 0, 0, 7); g.fillStyle = "#f4e2a8"; g.fill(); stamp(g, R, 1); };
const props = (g: CanvasRenderingContext2D, pose: Pose | undefined, L: Hand, R: Hand, k = 0) => {
  if (pose === "blueprint") { const [lx, ly] = L, [rx, ry] = R; // an open blueprint sheet between both hands: blue paper, white plan lines, a curled edge
    poly(g, [[lx - 10, ly - 120], [rx + 10, ry - 120], [rx + 14, ry + 40], [lx - 14, ly + 40]], "#2a5ab0", 7);
    for (let i = 0; i < 5; i++) line(g, [lx + 20, ly - 96 + i * 26], [rx - 20, ry - 96 + i * 26], 3, "rgba(230,240,255,.7)");
    line(g, [lx + 50, ly - 90], [lx + 50, ly + 20], 4, "#e8f0ff"); g.strokeStyle = "#e8f0ff"; g.lineWidth = 6; g.beginPath(); g.arc((lx + rx) / 2, (ly + ry) / 2 - 40, 50, -1.4, 0.6); g.stroke();
    line(g, [lx - 14, ly + 40], [rx + 14, ry + 40], 16, "#1e4690"); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "roll") { const [x, y] = R; line(g, [x - 40, y + 130], [x + 30, y - 110], 40); line(g, [x - 40, y + 130], [x + 30, y - 110], 28, "#3a6ac8"); line(g, [x - 34, y + 110], [x + 24, y - 90], 5, "rgba(230,240,255,.8)");
    g.beginPath(); g.ellipse(x + 30, y - 110, 16, 10, -0.4, 0, 7); g.fillStyle = "#e8f0ff"; g.fill(); g.lineWidth = 5; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "phone") { const [x, y] = R; // a 1930 candlestick phone held at the chest, the earpiece at the ear (hand L)
    line(g, [x, y + 60], [x, y - 70], 22); line(g, [x, y + 60], [x, y - 70], 12, "#2a2630"); poly(g, [[x - 34, y + 60], [x + 34, y + 60], [x + 26, y + 86], [x - 26, y + 86]], "#2a2630", 6);
    poly(g, [[x - 22, y - 70], [x + 22, y - 70], [x + 30, y - 100], [x - 30, y - 100]], "#2a2630", 6); stamp(g, R, 1);
    poly(g, [[L[0] - 16, L[1] - 30], [L[0] + 16, L[1] - 30], [L[0] + 12, L[1] + 30], [L[0] - 12, L[1] + 30]], "#2a2630", 6); stamp(g, L, -1); }
  if (pose === "type") { stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "pour") { stamp(g, L, -1); } // the jug itself is 3D (world.ts), held at hand R
  if (pose === "jug") { drawJug(g, R[0] - 46, R[1] - 30, 0.15, "XXX"); stamp(g, R, 1); }
  if (pose === "rum") { drawJug(g, 30, 200, -0.25, "RUM", 1.15); stamp(g, R, 1); stamp(g, L, -1); }
  if (pose === "mug" || pose === "sip") { const [x, y] = R; poly(g, [[x - 34, y - 70], [x + 30, y - 70], [x + 26, y + 10], [x - 30, y + 10]], "#c8ccd2", 7); g.beginPath(); g.ellipse(x - 2, y - 70, 32, 10, 0, 0, 7); g.fillStyle = "#fff6dc"; g.fill(); g.lineWidth = 5; g.strokeStyle = K; g.stroke();
    for (const [dx, r] of [[-18, 14], [0, 18], [18, 13]] as [number, number][]) { g.beginPath(); g.arc(x + dx, y - 78, r, Math.PI, 0); g.fillStyle = "#fffaf0"; g.fill(); g.lineWidth = 5; g.stroke(); }
    g.beginPath(); g.moveTo(x + 30, y - 54); g.bezierCurveTo(x + 64, y - 54, x + 64, y - 6, x + 28, y - 6); g.lineWidth = 9; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "shush") { line(g, [R[0] + 2, R[1] - 6], [R[0] + 6, R[1] - 52], 15); line(g, [R[0] + 2, R[1] - 6], [R[0] + 6, R[1] - 52], 7, "#fff8ec"); }
  if (pose === "chair") { stamp(g, L, -1); stamp(g, R, 1); } // the chair is 3D (world.ts)
  if (pose === "ladle") drawLadle(g, R, -0.5);
  if (pose === "arms" || pose === "head" || pose === "lean" || pose === "hug" || pose === "barrel" || pose === "offer") { /* hands only (the bucket is 3D) */ }
  if (pose === "drum") { const [x, y] = R; g.save(); g.translate(x + 6, y - 40); g.rotate(0.3); g.beginPath(); g.ellipse(0, -18, 34, 46, 0, 0, 7); g.fillStyle = "#c97f2a"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke();
    for (const [dx, dy] of [[-12, -30], [10, -8], [-4, -44], [14, -36]]) { g.beginPath(); g.arc(dx, dy, 5, 0, 7); g.fillStyle = "#e8a848"; g.fill(); }
    g.fillStyle = "#f4ead6"; g.fillRect(-8, 24, 16, 34); g.strokeRect(-8, 24, 16, 34); for (const s2 of [-1, 1]) { g.beginPath(); g.arc(s2 * 9, 62, 10, 0, 7); g.fill(); g.stroke(); } g.restore(); stamp(g, R, 1); }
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
  if (pose === "torch") { // the burning stick: k = fraction left; the charred end shortens with it (flame is an anchored fx card)
    const [bx, by] = R, [tx, ty] = torchTip(R, k);
    line(g, [bx - 6, by + 40], [tx, ty], 22); line(g, [bx - 6, by + 40], [tx, ty], 12, "#8a5a32");
    line(g, [bx - 2, by + 30], [(bx + tx) / 2, (by + ty) / 2], 3, "rgba(255,230,190,.6)");
    const cx = tx - (tx - bx) * 0.12, cy = ty - (ty - by) * 0.12; line(g, [cx, cy], [tx, ty], 14, "#2a1a18"); g.beginPath(); g.arc(tx, ty, 9, 0, 7); g.fillStyle = "#ff7a2a"; g.fill();
    stamp(g, R, 1); }
  if (pose === "sack") { const x = 0, y = 300;
    poly(g, [[x - 74, y - 40], [x + 74, y - 40], [x + 88, y + 80], [x + 60, y + 120], [x - 60, y + 120], [x - 88, y + 80]], "#efe6cf", 7);
    line(g, [x - 30, y - 60], [x + 30, y - 60], 16, "#d8cba8"); line(g, [x - 40, y - 44], [x + 40, y - 44], 6, "#8a5a32");
    g.fillStyle = "#b08a4a"; g.font = "900 34px Georgia, serif"; g.textAlign = "center"; g.fillText("FLOUR", x, y + 50);
    stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "scoop") { line(g, [R[0], R[1]], [R[0] + 70, R[1] - 30], 12, "#8a5a32"); g.beginPath(); g.ellipse(R[0] + 92, R[1] - 40, 30, 18, -0.4, 0, 7); g.fillStyle = "#f7f2e4"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "wag") { line(g, [R[0] + 4, R[1] - 16], [R[0] + 8, R[1] - 52], 13); line(g, [R[0] + 4, R[1] - 16], [R[0] + 8, R[1] - 52], 6, "#fff8ec"); }
  if (pose === "chop") { stamp(g, L, -1); stamp(g, R, 1); } // the axe itself is an fx card in cast.ts (axeFx): it reaches past this card
  if (pose === "spoon") { line(g, [R[0], R[1] + 10], [R[0] + 20, R[1] - 70], 14); line(g, [R[0], R[1] + 10], [R[0] + 20, R[1] - 70], 7, "#e8eef0"); g.beginPath(); g.ellipse(R[0] + 24, R[1] - 86, 18, 24, 0.2, 0, 7); g.fillStyle = "#e8eef0"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "brush") { line(g, [R[0] - 10, R[1] + 20], [R[0] + 14, R[1] - 60], 12); line(g, [R[0] - 10, R[1] + 20], [R[0] + 14, R[1] - 60], 6, "#8a5a32"); g.beginPath(); g.ellipse(R[0] - 12, R[1] + 30, 7, 14, 0.3, 0, 7); g.fillStyle = "#1a1414"; g.fill(); stamp(g, R, 1);
    poly(g, [[L[0] - 40, L[1] - 30], [L[0] + 60, L[1] - 36], [L[0] + 64, L[1] + 40], [L[0] - 36, L[1] + 46]], "#f4ecd8", 5); stamp(g, L, -1); }
  if (pose === "signal" || pose === "chin" || pose === "bar" || pose === "fist" || pose === "cord") { /* open hand only (the bar / cord are 3D) */ }
  if (pose === "saw") { // a frame saw: blade from the hands out and down to the right, teeth along the bottom (sawdust comes from sawTip)
    const [x0, y0] = R, x1 = x0 + 250, y1 = y0 + 90; poly(g, [[x0 - 10, y0 - 14], [x1, y1 - 16], [x1 + 4, y1 + 10], [x0 - 6, y0 + 18]], "#c8ccd2", 6);
    for (let i = 0; i < 12; i++) { const u = i / 12, x = x0 + (x1 - x0) * u, y = y0 + 18 + (y1 + 10 - y0 - 18) * u; line(g, [x, y], [x + 10, y + 12], 4); }
    line(g, [x0 - 30, y0 - 50], [x0 + 6, y0 + 20], 22); line(g, [x0 - 30, y0 - 50], [x0 + 6, y0 + 20], 12, "#8a5a32"); stamp(g, R, 1); stamp(g, L, -1); }
  if (pose === "mallet") { const [x, y] = R, a = Math.atan2(-60, 40); void a; line(g, [x, y + 30], [x + 8, y - 120], 18); line(g, [x, y + 30], [x + 8, y - 120], 9, "#a8763e");
    poly(g, [[x - 50, y - 170], [x + 66, y - 160], [x + 64, y - 104], [x - 52, y - 114]], "#9a6a3e", 7); line(g, [x - 40, y - 160], [x + 54, y - 152], 5, "rgba(255,236,200,.5)"); stamp(g, R, 1); }
  if (pose === "tablet") { poly(g, [[-30, 120], [30, 120], [36, 300], [-36, 300]], "#f4ecd6", 6); line(g, [-14, 140], [-16, 280], 5, "rgba(160,140,110,.5)"); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "rod") { const [x, y] = R; line(g, [x + 4, y - 470], [x - 8, y + 380], 18); line(g, [x + 4, y - 470], [x - 8, y + 380], 9, "#f4ead2");
    for (let i = 0; i < 8; i++) { const u0 = i / 8 + 0.03, u1 = u0 + 0.0625; line(g, [x + 4 - 12 * u0, y - 470 + 850 * u0], [x + 4 - 12 * u1, y - 470 + 850 * u1], 9, "#d8322a"); } stamp(g, R, 1); }
  if (pose === "hammer") { const [x, y] = R; line(g, [x - 6, y + 40], [x + 10, y - 110], 16); line(g, [x - 6, y + 40], [x + 10, y - 110], 8, "#a8763e"); poly(g, [[x - 40, y - 150], [x + 58, y - 140], [x + 56, y - 100], [x - 42, y - 110]], "#6a7078", 7); stamp(g, R, 1); }
  if (pose === "basket") { const x = 0, y = 300; poly(g, [[x - 96, y - 30], [x + 96, y - 30], [x + 80, y + 90], [x - 80, y + 90]], "#c8a466", 7);
    for (let i = 0; i < 4; i++) line(g, [x - 90 + i * 10, y - 6 + i * 26], [x + 90 - i * 10, y - 6 + i * 26], 4, "rgba(90,60,30,.6)");
    g.beginPath(); g.ellipse(x, y - 34, 92, 34, 0, Math.PI, 0); g.fillStyle = "#8e6c46"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "basin") { const cx = (L[0] + R[0]) / 2, cy = (L[1] + R[1]) / 2 - 6; // the golden basin, held out at the chest
    g.beginPath(); g.moveTo(cx - 132, cy); g.quadraticCurveTo(cx - 110, cy + 74, cx, cy + 78); g.quadraticCurveTo(cx + 110, cy + 74, cx + 132, cy); g.closePath(); g.fillStyle = "#e8b030"; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke();
    g.beginPath(); g.ellipse(cx, cy, 134, 30, 0, 0, 7); g.fillStyle = "#f6d060"; g.fill(); g.stroke(); g.beginPath(); g.ellipse(cx, cy + 2, 104, 20, 0, 0, 7); g.fillStyle = "#c8902a"; g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = "rgba(255,252,220,.9)"; g.beginPath(); g.ellipse(cx - 70, cy + 34, 12, 26, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + 40, cy - 2, 26, 5, 0, 0, 7); g.fill();
    stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "goldroll") { const [x, y] = R; g.save(); g.translate(x, y); g.scale(1.6, 1.6); // a golden linen ROLL (upright cylinder, hole on top) with its loose end trailing down
    const tail = new Path2D("M30 -10C70 20 40 90 70 150C90 190 60 230 76 262L40 266C30 230 54 196 34 160C10 110 36 40 10 0Z"); g.fillStyle = "#fbf6e6"; g.fill(tail); g.lineWidth = 6; g.strokeStyle = K; g.lineJoin = "round"; g.stroke(tail); line(g, [40, 240], [72, 240], 5, "#e0b040");
    g.beginPath(); g.moveTo(-44, -40); g.lineTo(-44, 30); g.ellipse(0, 30, 44, 16, 0, Math.PI, 0, true); g.lineTo(44, -40); g.closePath(); g.fillStyle = "#f0c040"; g.fill(); g.lineWidth = 7; g.stroke();
    g.fillStyle = "rgba(255,250,210,.8)"; g.fillRect(-32, -34, 12, 58); for (const yy of [-14, 6]) { g.beginPath(); g.ellipse(0, yy, 44, 14, 0, 0.2, Math.PI - 0.2); g.lineWidth = 3; g.strokeStyle = "rgba(150,90,10,.6)"; g.stroke(); }
    g.beginPath(); g.ellipse(0, -40, 44, 16, 0, 0, 7); g.fillStyle = "#f8dc80"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); g.beginPath(); g.ellipse(0, -40, 15, 6, 0, 0, 7); g.fillStyle = "#6a4210"; g.fill();
    g.restore(); stamp(g, R, 1); stamp(g, L, -1); }
  if (pose === "ledger") { // the stool ledger: an open book on the forearm, a white quill writing in it (columns + ticks only)
    const [x, y] = L; poly(g, [[x - 70, y - 50], [x + 104, y - 66], [x + 120, y + 30], [x - 60, y + 46]], "#6a2a1a", 7); poly(g, [[x - 58, y - 44], [x + 20, y - 52], [x + 26, y + 30], [x - 50, y + 38]], "#f2e6c8", 5); poly(g, [[x + 20, y - 52], [x + 100, y - 60], [x + 110, y + 24], [x + 26, y + 30]], "#f6ecd4", 5);
    for (let i = 0; i < 4; i++) { line(g, [x - 44, y - 30 + i * 16], [x + 8, y - 36 + i * 16], 3, "#7a6a60"); line(g, [x + 34, y - 38 + i * 16], [x + 90, y - 44 + i * 16], 3, "#7a6a60"); }
    stamp(g, L, -1); const [qx, qy] = R; g.beginPath(); g.moveTo(qx - 8, qy + 18); g.quadraticCurveTo(qx + 40, qy - 60, qx + 70, qy - 130); g.quadraticCurveTo(qx + 30, qy - 80, qx - 8, qy + 18); g.fillStyle = "#fbf8f0"; g.fill(); g.lineWidth = 5; g.strokeStyle = K; g.stroke(); line(g, [qx - 8, qy + 18], [qx + 60, qy - 116], 3, "#9a8a9a"); stamp(g, R, 1); }
  if (pose === "magnify") { // the doctor reads the ledger (left hand) through his magnifying glass (right hand)
    const [lx, ly] = L; poly(g, [[lx - 60, ly - 70], [lx + 150, ly - 84], [lx + 160, ly + 20], [lx - 50, ly + 34]], "#6a2a1a", 7); poly(g, [[lx - 48, ly - 62], [lx + 50, ly - 72], [lx + 56, ly + 14], [lx - 40, ly + 26]], "#f2e6c8", 5); poly(g, [[lx + 50, ly - 72], [lx + 146, ly - 80], [lx + 152, ly + 6], [lx + 56, ly + 14]], "#f6ecd4", 5);
    for (let i = 0; i < 4; i++) { line(g, [lx - 34, ly - 48 + i * 17], [lx + 36, ly - 54 + i * 17], 4, "#7a6a60"); line(g, [lx + 64, ly - 58 + i * 17], [lx + 136, ly - 64 + i * 17], 4, "#7a6a60"); } stamp(g, L, -1);
    const [x, y] = R, cx = x - 40, cy = y - 92; line(g, [x, y + 20], [x - 20, y - 40], 18); line(g, [x, y + 20], [x - 20, y - 40], 9, "#8a5a32");
    g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fillStyle = "#f6ecd4"; g.fill(); g.save(); g.clip(); for (let i = 0; i < 3; i++) line(g, [cx - 50, cy - 26 + i * 26], [cx + 40, cy - 34 + i * 26], 9, "#7a6a60"); g.restore();
    g.fillStyle = "rgba(200,230,255,.35)"; g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = "#e8b030"; g.stroke(); g.lineWidth = 6; g.strokeStyle = K; g.beginPath(); g.arc(cx, cy, 65, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 51, 0, 7); g.stroke();
    g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(cx - 22, cy - 26, 10, 20, 0.6, 0, 7); g.fill(); stamp(g, R, 1); }
  if (pose === "linen") { const y = (L[1] + R[1]) / 2; // folded cloths over both forearms, gold-trimmed
    for (let i = 0; i < 3; i++) { poly(g, [[-118, y - 40 - i * 24], [118, y - 46 - i * 24], [122, y - 24 - i * 24], [-114, y - 18 - i * 24]], "#fbf8f0", 6); line(g, [-110, y - 22 - i * 24], [116, y - 28 - i * 24], 4, "#e0b040"); }
    P2(g, `M-60 ${y - 20}Q-70 ${y + 70} -40 ${y + 120}L-10 ${y + 116}Q-30 ${y + 60} -20 ${y - 20}Z`, "#fbf8f0"); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "ear") { stamp(g, R, 1); }
  if (pose === "drumstick") { const [x, y] = R; line(g, [x - 10, y + 30], [x + 26, y + 70], 22); line(g, [x - 10, y + 30], [x + 26, y + 70], 12, "#f4ecd8"); g.beginPath(); g.ellipse(x - 30, y - 10, 46, 34, -0.7, 0, 7); g.fillStyle = "#b8642a"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); g.fillStyle = "rgba(255,220,170,.6)"; g.beginPath(); g.ellipse(-44 + x, y - 26, 12, 7, -0.7, 0, 7); g.fill(); for (const dx of [18, 34]) { g.beginPath(); g.arc(x + dx + 6, y + 74 + (dx - 18) * 0.4, 9, 0, 7); g.fillStyle = "#f4ecd8"; g.fill(); g.lineWidth = 5; g.stroke(); } stamp(g, R, 1); }
  if (pose === "stamp") { const [x, y] = R; poly(g, [[x - 50, y + 26], [x + 50, y + 26], [x + 50, y + 56], [x - 50, y + 56]], "#7a2a20", 7); poly(g, [[x - 54, y + 52], [x + 54, y + 52], [x + 54, y + 64], [x - 54, y + 64]], "#c8282e", 5); line(g, [x, y + 26], [x, y - 10], 22); line(g, [x, y + 26], [x, y - 10], 12, "#8a5a32"); g.beginPath(); g.arc(x, y - 28, 24, 0, 7); g.fillStyle = "#8a5a32"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "scroll") { const x = 150; line(g, [x, -262], [x, 560], 22); line(g, [x, -262], [x, 560], 12, "#8a5a32"); // the herald's staff, the banner hangs from its top (cast.ts)
    g.beginPath(); g.arc(x, -272, 16, 0, 7); g.fillStyle = "#e8b030"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); }
  if (pose === "coins") { const [x, y] = R; for (const [dx, dy] of [[-14, -22], [8, -26], [-2, -36]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 16, 8, 0, 0, 7); g.fillStyle = "#f0c040"; g.fill(); g.lineWidth = 5; g.strokeStyle = K; g.stroke(); } stamp(g, R, 1);
    const [lx, ly] = L; g.beginPath(); g.ellipse(lx, ly + 30, 46, 52, 0, 0, 7); g.fillStyle = "#a87a4a"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); line(g, [lx - 20, ly - 18], [lx + 20, ly - 18], 10, "#6a4a2a"); stamp(g, L, -1); }
  if (pose === "sew") { // a green cormorant feather in the left hand, a bone needle with sinew thread in the right
    const [lx, ly] = L, [rx, ry] = R; g.save(); g.translate(lx + 4, ly - 6); g.rotate(-0.5);
    P2(g, "M0 0Q-18 -60 0 -120Q18 -60 0 0Z", "#2f9a6e"); line(g, [0, 0], [0, -116], 3, "rgba(200,255,230,.8)"); g.restore();
    line(g, [rx - 6, ry + 12], [rx + 20, ry - 40], 9); line(g, [rx - 6, ry + 12], [rx + 20, ry - 40], 4, "#f4ecd6");
    g.beginPath(); g.moveTo(rx + 20, ry - 40); g.quadraticCurveTo((lx + rx) / 2, ry - 70, lx, ly - 40); g.lineWidth = 2.5; g.strokeStyle = "#c8a878"; g.stroke();
    stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "shell" || pose === "bless") { const [x, y] = pose === "shell" ? R : L; // an abalone shell, rough brick-red outside, a pearly blue-green inside
    g.save(); g.translate(x, y - 10); g.rotate(-0.3); g.beginPath(); g.ellipse(0, 0, 46, 32, 0, 0, 7); g.fillStyle = "#9a5a4a"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke();
    const sh = g.createLinearGradient(-36, -20, 36, 24); sh.addColorStop(0, "#bfe8e0"); sh.addColorStop(0.4, "#7ac0d8"); sh.addColorStop(0.7, "#b8a8e0"); sh.addColorStop(1, "#6ab8a0");
    g.beginPath(); g.ellipse(4, -2, 34, 22, 0, 0, 7); g.fillStyle = sh; g.fill(); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-30 + i * 12, -24 + i * 2, 3.5, 0, 7); g.fillStyle = K; g.fill(); } g.restore();
    stamp(g, pose === "shell" ? R : L, pose === "shell" ? 1 : -1); if (pose === "bless") stamp(g, R, 1); }
  if (pose === "speak") stamp(g, R, 1);
  if (pose === "oar") { line(g, [-140, 420], [160, 40], 18); line(g, [-140, 420], [160, 40], 9, "#b8905a"); stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "trumpet") { const [x, y] = R; g.save(); g.translate(x - 30, y); g.rotate(-0.85); line(g, [0, 0], [300, 0], 20); line(g, [0, 0], [300, 0], 10, "#f0c040"); poly(g, [[300, -12], [380, -50], [380, 50], [300, 12]], "#f0c040", 7);
    poly(g, [[80, 8], [230, 8], [222, 110], [155, 90], [88, 110]], "#c8282e", 6); g.restore(); stamp(g, R, 1); }
  if (pose === "feed") { const [x, y] = R; // a spoon held out sideways with a dollop of mush on it
    line(g, [x - 20, y + 10], [x + 70, y - 20], 15); line(g, [x - 20, y + 10], [x + 70, y - 20], 8, "#c8d0d8");
    g.beginPath(); g.ellipse(x + 88, y - 26, 28, 18, -0.25, 0, 7); g.fillStyle = "#c8d0d8"; g.fill(); g.lineWidth = 6; g.strokeStyle = K; g.stroke();
    g.beginPath(); g.ellipse(x + 88, y - 36, 24, 15, -0.25, 0, 7); g.fillStyle = "#ecc858"; g.fill(); g.lineWidth = 5; g.stroke(); stamp(g, R, 1); }
  if (pose === "bspoon") { const [x, y] = R; // a baby's BIG spoon raised to the mouth, heaped with mush
    line(g, [x, y + 10], [x - 60, y - 150], 26); line(g, [x, y + 10], [x - 60, y - 150], 14, "#c8d0d8");
    g.beginPath(); g.ellipse(x - 74, y - 188, 40, 52, 0.35, 0, 7); g.fillStyle = "#c8d0d8"; g.fill(); g.lineWidth = 9; g.strokeStyle = K; g.stroke();
    g.beginPath(); g.ellipse(x - 78, y - 200, 36, 30, 0.35, 0, 7); g.fillStyle = "#ecc858"; g.fill(); g.lineWidth = 7; g.stroke(); g.beginPath(); g.ellipse(x - 90, y - 210, 10, 6, 0, 0, 7); g.fillStyle = "#fff6c8"; g.fill(); stamp(g, R, 1); }
  if (pose === "cup") { const [x, y] = R; poly(g, [[x - 34, y - 64], [x + 34, y - 64], [x + 28, y + 14], [x - 28, y + 14]], "#e8f0f8", 7); line(g, [x - 30, y - 40], [x + 30, y - 40], 6, "#5a8ad8");
    g.beginPath(); g.ellipse(x, y - 64, 34, 10, 0, 0, 7); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 5; g.strokeStyle = K; g.stroke(); stamp(g, R, 1); stamp(g, L, -1); }
  if (pose === "card") { const [lx, ly] = L, [rx, ry] = R; poly(g, [[lx - 10, ly - 150], [rx + 10, ry - 150], [rx + 10, ry + 30], [lx - 10, ly + 30]], "#fbf6e6", 8);
    g.font = "900 120px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = k < 0.5 ? "#c8282e" : "#2a5ad8"; g.fillText(k < 0.5 ? "CUP" : "BALL", (lx + rx) / 2, ly - 58, rx - lx - 20);
    stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "watch") { const [x, y] = R; g.beginPath(); g.arc(x + 10, y - 40, 40, 0, 7); g.fillStyle = "#f0c040"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke();
    g.beginPath(); g.arc(x + 10, y - 40, 30, 0, 7); g.fillStyle = "#fbfaf2"; g.fill(); g.lineWidth = 4; g.stroke(); line(g, [x + 10, y - 40], [x + 10 + 22 * Math.sin(k * 6.283), y - 40 - 22 * Math.cos(k * 6.283)], 5, "#c8282e");
    line(g, [x + 10, y - 80], [x + 10, y - 94], 12); stamp(g, R, 1); }
  if (pose === "letter") { const [x, y] = R; poly(g, [[x - 10, y - 90], [x + 110, y - 100], [x + 116, y - 20], [x - 4, y - 10]], "#fbf6e6", 7); line(g, [x - 8, y - 88], [x + 56, y - 46], 4); line(g, [x + 112, y - 98], [x + 56, y - 46], 4); stamp(g, R, 1); }
  if (pose === "case") { const [x, y] = R; poly(g, [[x - 60, y + 10], [x + 60, y + 10], [x + 60, y + 100], [x - 60, y + 100]], "#a8642a", 7); line(g, [x - 60, y + 40], [x + 60, y + 40], 5, "#6a3a18");
    g.beginPath(); g.arc(x, y + 10, 18, Math.PI, 0); g.lineWidth = 9; g.strokeStyle = K; g.stroke(); poly(g, [[x - 20, y + 54], [x + 20, y + 54], [x + 20, y + 80], [x - 20, y + 80]], "#f4ead6", 4); stamp(g, R, 1); }
  if (pose === "clap") { stamp(g, L, -1); stamp(g, R, 1); }
  if (pose === "notepad") {
    const [x, y] = L;
    poly(g, [[x - 28, y - 62], [x + 34, y - 70], [x + 40, y + 8], [x - 22, y + 16]], "#f6f1df", 6);
    for (let i = 0; i < 4; i++) line(g, [x - 16, y - 44 + i * 14], [x + 26, y - 50 + i * 14], 3, "#7a8aa8");
    stamp(g, L, -1);
    line(g, [R[0] - 12, R[1] + 16], [R[0] + 8, R[1] - 26], 14); line(g, [R[0] - 12, R[1] + 16], [R[0] + 8, R[1] - 26], 7, "#e8b84a"); stamp(g, R, 1);
  }
};

/** body-space tips for anchored effects: the quill nib (ledger), the stamp's rubber face, the coin hand */
export const quillTip = (R: Hand): Hand => [R[0] - 8, R[1] + 18];
export const stampFace = (R: Hand): Hand => [R[0], R[1] + 64];
/** drop-in for toon.bodyFront: the same 600 x 1000 card, the rig cast on it */
export const rigFront = (p: Pen, look: Look, o: { bodyH: number }, opts: FrontOpts) => {
  const g = p.g, k = (opts.k ?? 0), pose = opts.pose;
  const s = o.bodyH / (look.hat ? TOP + 33 : TOP), m = s * (g.getTransform().a || 1);
  const e = EXPR[opts.expr ?? "neutral"], lq = Math.round((opts.look ?? 0) * 6) / 6, lid = Number(opts.blink ?? 0) >= 0.5;
  const open = opts.expr === "laugh" && (k * 4) % 1 > 0.5;
  const { L: L0, R: R0, front } = hands(pose, k), L = rd(L0), R = rd(R0), held = null, L0r = L, R0r = R;
  const lk = JSON.stringify(look);
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const y = (h: number) => 975 - h * s;
  HANDC = look.hand ?? "#fff8ec";
  if (look.baby) { // baby layout: stubby legs, a small body (BS), a big head (HS); raised hands move out clear of the big head
    const L = L0r, R = R0r;
    const legC = look.chimp ? "#7a4e30" : "#ffe2c8", footC = look.chimp ? "#e8b898" : "#ffe2c8";
    for (const j of [-1, 1]) { const x = 300 + j * 38 * s;
      g.lineCap = "round"; g.strokeStyle = K; g.lineWidth = 78 * s; g.beginPath(); g.moveTo(x, y(BHIP)); g.lineTo(x + j * 6 * s, y(26)); g.stroke();
      g.strokeStyle = legC; g.lineWidth = 62 * s; g.stroke();
      g.beginPath(); g.ellipse(x + j * 18 * s, y(14), 44 * s, 24 * s, 0, 0, 7); g.fillStyle = footC; g.fill(); g.lineWidth = 8 * s; g.strokeStyle = K; g.stroke(); }
    // body (arms) under the big head, then the props + hands on top of it (a spoon / cup reaches the mouth)
    const bb = part(`B|${lk}|${L}|${R}|${front}|${pose ?? ""}`, BODY_BOX.w, BODY_BOX.h, m * BS, (q) => drawBody(q, look, L, R, front, held));
    const pb = part(`PR|${look.hand}|${L}|${R}|${pose ?? ""}|${Math.round(k * 4)}`, BODY_BOX.w, BODY_BOX.h, m * BS, (q) => { HANDC = look.hand ?? "#fff8ec"; q.save(); q.translate(BODY_BOX.ox, BODY_BOX.oy); props(q, pose, L, R, k); q.restore(); });
    const bxy = [300 - BODY_BOX.ox * s * BS, y(B0B) - BODY_BOX.oy * s * BS, BODY_BOX.w * s * BS, BODY_BOX.h * s * BS] as const;
    g.drawImage(bb, ...bxy);
    const hb = part(`H|${lk}|${e}|${lq}|${lid}|${open}|-1`, HEAD_BOX.w, HEAD_BOX.h, m * HS, (q) => drawHead(q, look, e, lq, lid, open, -1));
    g.drawImage(hb, 300 - HEAD_BOX.ox * s * HS, y(HCB) - HEAD_BOX.oy * s * HS, HEAD_BOX.w * s * HS, HEAD_BOX.h * s * HS);
    if (pose) g.drawImage(pb, ...bxy);
    g.restore(); return;
  }
  for (const j of [0, 1]) {
    const c = part("L", LEG_BOX.w, LEG_BOX.h, m, (q) => drawLeg(q, 0));
    g.drawImage(c, 300 + (j ? 32 : -32) * s - LEG_BOX.ox * s, y(HIP) - LEG_BOX.oy * s, LEG_BOX.w * s, LEG_BOX.h * s);
  }
  const pk = pose === "torch" || pose === "chop" || pose === "chair" || pose === "stamp" ? Math.round(k * 60) / 60 : 0;
  const b = part(`B|${lk}|${L}|${R}|${front}|${pose ?? ""}|${pk}`, BODY_BOX.w, BODY_BOX.h, m, (q) => { drawBody(q, look, L, R, front, held); q.save(); q.translate(BODY_BOX.ox, BODY_BOX.oy); props(q, pose, L, R, pk); q.restore(); });
  g.drawImage(b, 300 - BODY_BOX.ox * s, y(BODY0) - BODY_BOX.oy * s, BODY_BOX.w * s, BODY_BOX.h * s);
  const tear = opts.tear ?? -1, tq = tear < 0 ? -1 : Math.round(tear * 30) / 30;
  const h = part(`H|${lk}|${e}|${lq}|${lid}|${open}|${tq}`, HEAD_BOX.w, HEAD_BOX.h, m, (q) => drawHead(q, look, e, lq, lid, open, tq));
  // head tilt + squash-stretch about the neck
  const sq = opts.squash ?? 0, ny = y(HEADC - 90);
  g.translate(300, ny); g.rotate(opts.roll ?? 0); g.scale(1 - 0.7 * sq, 1 + sq);
  g.drawImage(h, -HEAD_BOX.ox * s, y(HEADC) - ny - HEAD_BOX.oy * s, HEAD_BOX.w * s, HEAD_BOX.h * s);
  g.restore();
};
/** baby layout constants (rig units, soles = 0): body scale, head scale, hip, body-card origin, head centre */
export const BS = 0.72, HS = 1.25, BHIP = 113, B0B = BHIP + 356 * BS, HCB = 405;
/** body-space point -> card design offset [right, up] for a look (baby-aware) */
export const babyHand = (h: Hand): Hand => h;
export const lookBodyToCard = (look: Look, s: number, h: Hand): [number, number] => { if (!look.baby) return [h[0] * s, (BODY0 - h[1]) * s]; const [hx, hy] = h; return [hx * s * BS, (B0B - hy * BS) * s]; };
/** head-space offset (dy below the head centre, look shift) -> card design offset for a look */
export const lookHeadToCard = (look: Look, s: number, dy: number, lk: number): [number, number] => look.baby ? [lk * 24 * s * HS, (HCB - dy * HS) * s] : [lk * 24 * s, (476 - dy) * s];
/** rig units -> card design scale for a look (the same s rigFront uses) */
export const rigS = (look: Look, bodyH: number) => bodyH / (look.hat ? TOP + 33 : TOP);
/** body-space point (rig body card coords, e.g. a hand) -> card design offset from the soles centre: [right, up] in design units */
export const bodyToCard = (s: number, [hx, hy]: Hand): [number, number] => [hx * s, (BODY0 - hy) * s];
/** handy for cast: the hand positions of a pose (rounded like the drawing) */
export const handsOf = (pose: Pose | undefined, k: number) => { const h = hands(pose, k); return { L: rd(h.L), R: rd(h.R) }; };

// ---------------- haulers (side view): leaning on a rope or pushing a pole, no face to camera ----------------
/** digging cycle: 0 upright with a full spade (throw) .. 1 bent, blade in the ground; k loops 0..1 */
export const digK = (k: number) => { const u = ((k % 1) + 1) % 1; return u < 0.55 ? Math.sin((u / 0.55) * Math.PI / 2) : Math.cos(((u - 0.55) / 0.45) * Math.PI / 2); };
/** rig-unit blade tip of the spade (dig mode), on the ground when bent */
export const digBlade = (k: number): Hand => { const dg = digK(k), hp = haulPose("dig", k); return [hp.hand[0] + 105 - 30 * dg, Math.max(-20, hp.hand[1] - 330 + 40 * (1 - dg))]; };
export type HaulMode = "pull" | "lower" | "push" | "dig";
/** rig-unit pose of a hauler facing +x (y up, soles at 0): hip, shoulder, head centre, hands, feet; k = effort phase */
export const haulPose = (mode: HaulMode, k: number) => {
  const w = Math.sin(k * 6.2832);
  const dg = digK(k);
  const th = mode === "dig" ? -0.25 - 0.45 * dg : mode === "push" ? -0.5 - 0.05 * w : mode === "lower" ? 0.26 + 0.04 * w : 0.36 + 0.06 * w; // lean (+ = back, away from +x)
  const hip: Hand = [mode === "push" ? -40 : -34 - 10 * w, 212];
  const sh: Hand = [hip[0] - 222 * Math.sin(th), hip[1] + 222 * Math.cos(th)];
  const hd: Hand = [sh[0] - 96 * Math.sin(th * 0.6) + (mode === "push" ? 22 : 12), sh[1] + 104 * Math.cos(th * 0.6)];
  const hand: Hand = mode === "dig" ? [hip[0] + 150 + 40 * dg, 360 - 150 * dg] : mode === "push" ? [hip[0] + 230, 360 + 8 * w] : mode === "lower" ? [hip[0] + 150 + 8 * w, 430] : [hip[0] + 170 + 16 * w, 330 + 6 * w];
  const feet: [Hand, Hand] = mode === "push" ? [[hip[0] - 170, 0], [hip[0] + 50, 0]] : [[hip[0] - 70, 0], [hip[0] + 110, 0]];
  return { hip, sh, hd, hand, feet, th };
};
/** card design offset [right, up] of a rig-unit point on a hauler card (soles centre at x 300) */
export const haulToCard = (s: number, [x, y]: Hand): [number, number] => [x * s, y * s];
export const rigHaul = (p: Pen, look: Look, o: { bodyH: number }, opts: { mode: HaulMode; k: number; strain: boolean; blink: boolean }) => {
  const g = p.g, s = rigS(look, o.bodyH), { hip, sh, hd, hand, feet, th } = haulPose(opts.mode, opts.k);
  g.save(); g.translate(300, 975); g.scale(s, -s); g.lineJoin = g.lineCap = "round";
  const ink = (d: string, f: string | null, w = 10, col = K) => { const pd = new Path2D(d); if (f) { g.fillStyle = f; g.fill(pd); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(pd); } };
  const limb = (d: string, w: number, col: string) => { ink(d, null, w + 14); ink(d, null, w, col); };
  const skin = look.skin ?? "#f6d6b0", trou = look.legs ?? "#3a3440", sleeve = look.kind === "vestless" ? skin : look.c;
  const knee = (a: Hand, b: Hand, bend: number): Hand => [(a[0] + b[0]) / 2 + bend, (a[1] + b[1]) / 2 + 10];
  // far leg + far arm (darker), torso, near leg + near arm
  const leg = (f: Hand, col: string, bend: number) => { const kn = knee(hip, f, bend); limb(`M${hip[0]} ${hip[1]}L${kn[0]} ${kn[1]}L${f[0]} ${f[1] + 24}`, 40, col); ink(`M${f[0] - 26} ${f[1] + 6}L${f[0] + 40} ${f[1] + 4}Q${f[0] + 46} ${f[1] + 24} ${f[0] + 10} ${f[1] + 26}L${f[0] - 22} ${f[1] + 26}Z`, "#8a6a3a", 7); };
  const arm = (dz: number, col: string) => { const a: Hand = [sh[0] + dz, sh[1] - 20], hnd: Hand = [hand[0] + dz * 0.5, hand[1] - dz * 0.3], el: Hand = [(a[0] + hnd[0]) / 2 - 10, (a[1] + hnd[1]) / 2 - 26];
    limb(`M${a[0]} ${a[1]}Q${el[0]} ${el[1]} ${hnd[0]} ${hnd[1]}`, 30, col); g.beginPath(); g.ellipse(hnd[0] + 6, hnd[1], 20, 17, 0, 0, 7); g.fillStyle = skin; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); };
  leg(opts.mode === "push" ? feet[0] : feet[0], "#2a2430", opts.mode === "push" ? -10 : -24);
  arm(-14, opts.mode === "push" ? sleeve : "#3a3048");
  // torso: a rounded slab from hip to shoulder, depth 120 (back to chest)
  const ux = Math.sin(th), uy = Math.cos(th), nx = uy, ny = ux; // up the spine (-x when leaning back) and toward the chest
  const pt = (base: Hand, a: number, b: number): Hand => [base[0] - ux * a + nx * b, base[1] + uy * a + ny * b];
  const p1 = pt(hip, -10, -58), p2 = pt(hip, -10, 62), p3 = pt(sh, 10, 66), p4 = pt(sh, 18, -56);
  ink(`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}Q${(p2[0] + p3[0]) / 2 + nx * 18} ${(p2[1] + p3[1]) / 2 + ny * 18} ${p3[0]} ${p3[1]}Q${sh[0] - ux * 30} ${sh[1] + uy * 30} ${p4[0]} ${p4[1]}Q${(p4[0] + p1[0]) / 2 - nx * 14} ${(p4[1] + p1[1]) / 2 - ny * 14} ${p1[0]} ${p1[1]}Z`, look.c, 10);
  if (look.kind === "vestless") { const c1 = pt(hip, 30, 40), c2 = pt(sh, 0, 52); ink(`M${c1[0]} ${c1[1]}L${c2[0]} ${c2[1]}L${c2[0] + nx * 14} ${c2[1] + ny * 14}L${c1[0] + nx * 22} ${c1[1] + ny * 22}Z`, skin, 6); }
  { const b1 = pt(hip, 34, -60), b2 = pt(hip, 34, 64), b3 = pt(hip, 62, 64), b4 = pt(hip, 62, -60); ink(`M${b1[0]} ${b1[1]}L${b2[0]} ${b2[1]}L${b3[0]} ${b3[1]}L${b4[0]} ${b4[1]}Z`, look.sash ?? "#3a2a1a", 6); }
  { const s1 = pt(hip, 80, -40), s2 = pt(sh, -30, -36); ink(`M${s1[0]} ${s1[1]}L${s2[0]} ${s2[1]}`, null, 12, "rgba(255,255,255,.3)"); }
  leg(feet[1], trou, opts.mode === "push" ? 30 : 34);
  if (look.ruff) { const nk: Hand = [sh[0] * 0.55 + hd[0] * 0.45, sh[1] * 0.55 + hd[1] * 0.45]; g.save(); g.translate(nk[0], nk[1]); g.rotate(-th * 0.6); g.beginPath(); for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2, kk = i % 2 ? 1 : 0.86; g.lineTo(Math.cos(a) * 92 * kk, Math.sin(a) * 34 * kk); } g.closePath(); g.fillStyle = "#fbf8f0"; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke(); g.restore(); }
  // head in profile, facing +x: skull, face, ear, eye, brow, mouth (gritted when straining), hat / cloth
  g.save(); g.translate(hd[0], hd[1]); g.rotate(th * 0.5); g.scale(1, -1);
  ink("M-86 -10C-92 -70 -40 -104 10 -100C60 -96 88 -64 90 -30C92 -18 108 -8 104 6C100 14 90 12 90 20C92 44 76 78 40 88C0 98 -60 84 -80 40C-88 22 -88 6 -86 -10Z", skin, 10);
  ink("M-36 -10C-50 -10 -54 16 -38 24C-30 28 -24 20 -26 10", null, 7); // ear
  if (opts.blink) ink("M36 -18Q48 -12 60 -18", null, 7); else { g.beginPath(); g.ellipse(50, -20, 8, 11, 0, 0, 7); g.fillStyle = "#120a14"; g.fill(); }
  ink(opts.strain ? "M30 -44L66 -32" : "M30 -42Q48 -52 66 -40", null, 8);
  if (opts.strain) { ink("M54 40L88 36L86 52L56 54Z", "#fff", 5); ink("M60 46L84 44", null, 3); } else ink("M58 46Q72 50 86 42", null, 6);
  if (look.moustache) ink("M66 30Q82 26 96 32Q84 40 66 36Z", look.moustache, 4);
  if (look.chops) ink("M-20 10Q-10 60 20 76Q-6 72 -26 40Z", look.chops, 5);
  const hc = look.hatCol ?? "#4a4a52";
  if (look.hat === "douli") { ink("M-200 -40Q-60 -110 0 -150Q60 -110 200 -40Q0 -22 -200 -40Z", hc, 10); ink("M-160 -48Q0 -30 160 -48", null, 5, "#8a5a24"); ink("M0 -150Q-10 -176 -24 -190M0 -150Q8 -180 6 -198", null, 12, look.sash ?? "#e0262a"); }
  else if (look.hat === "wrap" || !look.hair) { ink("M-88 -20Q-96 -100 6 -106Q92 -100 90 -36Q20 -66 -88 -20Z", hc, 10); g.beginPath(); g.ellipse(-30, -108, 30, 22, -0.3, 0, 7); g.fillStyle = hc; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke(); ink("M-56 -112Q-90 -126 -100 -100Q-80 -110 -58 -100Z", hc, 6); }
  else if (look.hat === "tudor") { ink("M-88 -10Q-96 -100 6 -106Q92 -100 90 -40Q40 -60 -20 -50Q-60 -40 -88 -10Z", look.hair[0], 10); g.beginPath(); g.ellipse(-4, -104, 70, 30, -0.1, 0, 7); g.fillStyle = hc; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke(); ink("M-110 -86Q-4 -126 110 -96Q20 -74 -110 -86Z", hc, 8); ink("M-40 -120C-90 -190 -170 -170 -170 -120C-140 -150 -90 -150 -56 -110Z", look.plume ?? "#f4f0e6", 7); }
  else { ink("M-88 -10Q-96 -100 6 -106Q92 -100 90 -40Q40 -60 -20 -50Q-60 -40 -88 -10Z", look.hair[0], 10); g.beginPath(); g.ellipse(-20, -112, 26, 30, 0, 0, 7); g.fillStyle = look.hair[0]; g.fill(); g.lineWidth = 8; g.strokeStyle = K; g.stroke(); }
  g.restore();
  if (opts.mode === "dig") { // the spade: shaft from above the hands down to the blade, iron blade (with a load of earth when lifting)
    const bl = digBlade(opts.k), top: Hand = [hand[0] - 70, hand[1] + 110];
    ink(`M${top[0]} ${top[1]}L${bl[0]} ${bl[1] + 70}`, null, 24); ink(`M${top[0]} ${top[1]}L${bl[0]} ${bl[1] + 70}`, null, 12, "#a8763e");
    ink(`M${bl[0] - 36} ${bl[1] + 80}L${bl[0] + 36} ${bl[1] + 80}L${bl[0] + 30} ${bl[1]}Q${bl[0]} ${bl[1] - 18} ${bl[0] - 30} ${bl[1]}Z`, "#8a929c", 8);
    if (digK(opts.k) < 0.35) { g.beginPath(); g.ellipse(bl[0], bl[1] + 92, 44, 22, 0, 0, 7); g.fillStyle = "#8e6c46"; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); } }
  // near arm on top
  arm(10, sleeve);
  g.restore();
};
/** design-unit forehead point of a hauler (for sweat drops) */
export const haulBrow = (s: number, mode: HaulMode, k: number): [number, number] => { const { hd, th } = haulPose(mode, k); return [(hd[0] + 56 * Math.cos(th * 0.5) + 0) * s, (hd[1] + 40) * s]; };
/** height (design units) of the toon figure from sole to bare head top, so the rig card lands where it did */
export const toonHeight = (seed: number, stout: boolean, facing: number) => {
  const H = headBlob(seed, 118, facing), HH = 2 * H.b;
  return (1 + (stout ? 1.15 : 1.1) + (stout ? 1.32 : 1.4)) * HH;
};
