// The planes cast drawn with the VenkyClips puppet rig (rig.ts, copied from the retired shared/rig.ts): head, body (posable arms) and
// legs are drawn on their own canvases exactly like shared/engine.tsx does, then composed onto the same 600 x 1000
// design card the toon drawing used (soles at y 975, centred at x 300), scaled so the head top lands where the toon
// head top did. Props the rig has no equivalent for (notepad, pencil, chalk, pin, lantern) are drawn here.
import { Look, Expr as RExpr, Hand, HEAD_BOX, BODY_BOX, LEG_BOX, drawHead, drawBody, drawLeg, K } from "./rig";
import { Pen, Expr, FrontOpts, Pose, headBlob } from "./toon";

// ---------------- the Tichborne cast (Hampshire, 1100s) ----------------
/** Lady Mabella (hero): the only violet on screen, white wimple with a violet band, pale */
export const MABELLA_LOOK: Look = { c: "#7b57b8", kind: "dress", hat: "wimple", hatCol: "#5a3a96" };
/** Sir Roger: heavy, red fur-trimmed cloak, dark chaperon hood-hat, brown beard + sideburns */
export const ROGER_LOOK: Look = { c: "#b3262e", kind: "cloak", hat: "chaperon", hatCol: "#3a2a4a", beard: "#5a3420", chops: "#5a3420", moustache: "#5a3420" };
/** giggling servants: aprons, bonnets / caps */
export const servantLook = (v = 0): Look => [
  { c: "#6f8a3c", kind: "apron", hat: "bonnet2", hatCol: "#f3e6c8", hair: ["#a0522d", "bun"] },
  { c: "#a86a3a", kind: "apron", hair: ["#3a2a1e", "curl"], freckles: true },
  { c: "#4f6f8f", kind: "tunic", hat: "cap", hatCol: "#6a4a2a", skin: "#c99067" },
][v % 3] as Look;
/** poor villagers: plain muted tunics */
export const villagerLook = (v = 0): Look => [
  { c: "#8a7a5a", kind: "tunic", hat: "cap", hatCol: "#5a4a3a" },
  { c: "#6a7a8a", kind: "apron", hat: "bonnet", hair: ["#6a3a1e", "bun"] },
  { c: "#7a5a4a", kind: "plain", hair: ["#d8c8a8", "tonsure"], beard: "#d8d0c0" },
  { c: "#5a7a5a", kind: "kid", hair: ["#c06a2a", "spike"], freckles: true },
  { c: "#9a6a7a", kind: "apron", hat: "bandana", hatCol: "#7a8a3a" },
][v % 5] as Look;
/** the 1796 Tichborne (powdered wig, navy coat) and the 1830s heir (top hat, green coat) */
export const SQUIRE1796_LOOK: Look = { c: "#26386a", kind: "coat", hat: "tricorn", hatCol: "#1a1a24", hair: ["#eeeae0", "wig"] };
export const HEIR1830_LOOK: Look = { c: "#2f6a4a", kind: "coat", hat: "top", hatCol: "#1e1e26", chops: "#5a3a22" };

const EXPR: Record<Expr, RExpr> = {
  neutral: "plan", stern: "stern", grin: "grin", laugh: "grin", whistle: "talk", nervous: "worry", shock: "shock", relief: "grin",
  relief_open: "grin", dazed: "worry", pained: "sad", smile: "talk", smile_closed: "smug", lick: "talk", cry: "cry",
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
    case "torch": return { L: [-96, 270], R: [172, 172 + 4 * w], front: false };
    case "plead": return { L: [-22, 214], R: [22, 214], front: true };
    case "sack": return { L: [-70, 300], R: [70, 300], front: true };
    case "shrug": return { L: [-170, 200 - 10 * w], R: [170, 200 - 10 * w], front: false };
    case "giggle": return { L: [-46, 262 + 6 * Math.sin(k * 31.4)], R: [150, 110 + 6 * Math.sin(k * 31.4)], front: false };
    case "wag": return { L: REST[0], R: [130 + 18 * Math.sin(k * 25), -20], front: false };
    case "scoop": return { L: [-60, 250], R: [140, 200], front: false };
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
/** body-space tip of the burning stick held in hand R; k = fraction of the stick left (1 = new, 0 = burnt to the hand) */
export const torchTip = (R: Hand, k: number): Hand => [R[0] + 34 + 30 * k, R[1] - 40 - 176 * k];
const props = (g: CanvasRenderingContext2D, pose: Pose | undefined, L: Hand, R: Hand, k = 0) => {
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
  const pk = pose === "torch" ? Math.round(k * 60) / 60 : 0;
  const b = part(`B|${lk}|${L}|${R}|${front}|${pose ?? ""}|${pk}`, BODY_BOX.w, BODY_BOX.h, m, (q) => { drawBody(q, look, L, R, front, held); q.save(); q.translate(BODY_BOX.ox, BODY_BOX.oy); props(q, pose, L, R, pk); q.restore(); });
  g.drawImage(b, 300 - BODY_BOX.ox * s, y(BODY0) - BODY_BOX.oy * s, BODY_BOX.w * s, BODY_BOX.h * s);
  const tear = opts.tear ?? -1, tq = tear < 0 ? -1 : Math.round(tear * 30) / 30;
  const h = part(`H|${lk}|${e}|${lq}|${lid}|${open}|${tq}`, HEAD_BOX.w, HEAD_BOX.h, m, (q) => drawHead(q, look, e, lq, lid, open, tq));
  g.drawImage(h, 300 - HEAD_BOX.ox * s, y(HEADC) - HEAD_BOX.oy * s, HEAD_BOX.w * s, HEAD_BOX.h * s);
  g.restore();
};
/** rig units -> card design scale for a look (the same s rigFront uses) */
export const rigS = (look: Look, bodyH: number) => bodyH / (look.hat ? TOP + 33 : TOP);
/** body-space point (rig body card coords, e.g. a hand) -> card design offset from the soles centre: [right, up] in design units */
export const bodyToCard = (s: number, [hx, hy]: Hand): [number, number] => [hx * s, (BODY0 - hy) * s];
/** handy for cast: the hand positions of a pose (rounded like the drawing) */
export const handsOf = (pose: Pose | undefined, k: number) => { const h = hands(pose, k); return { L: rd(h.L), R: rd(h.R) }; };

// ---------------- crawling (side view on a double-wide card: 1200 x 1000 design, hands / knees on the ground at y 975) ----------------
// One connected side-on body in rig units (x forward, y up, ground 0), proportioned from the standing rig (arm ~150, thigh ~115,
// shoulder-hip ~200): hands under the shoulders, knees under the hips, the skirt draping from the hips over the knees, shins
// and shoes trailing behind, a 3/4 head (wimpleSide) on the shoulders looking forward and a little down.
/** gait: k = crawl phase (cycles). Limb a: 0 near hand, 1 far hand, 2 near knee, 3 far knee. Returns the rig x (forward +) of the
 *  limb's ground contact point (palm heel / kneecap, exactly where it is drawn) and lift (0 = on the ground).
 *  Diagonal gait: near hand moves with far knee. */
export const crawlLimb = (k: number, a: number) => {
  const ph = 2 * Math.PI * (k + [0, 0.5, 0.5, 0][a]), sx = Math.sin(ph), lift = Math.max(0, Math.cos(ph)) ** 2;
  return a < 2 ? { x: 112 + 30 * sx, lift: 26 * lift } : { x: -84 + 24 * sx, lift: 16 * lift };
};
/** the phase at which limb a touches down (cos crosses 0 going negative): k + offset = 0.25 mod 1 */
export const CRAWL_LAND = [0.25, 0.75, 0.75, 0.25];
/** rig x extent of the crawling figure (shoe heel .. face front), for the contact shadow */
export const CRAWL_SPAN: [number, number] = [-290, 250];
const SKIN = "#fff3e6", STOCK = "#4a3352";
/** side-on head for the crawl, in local units (y down, face toward +x, ~ the standing head's size): hood behind and over the top,
 *  wrapping under the chin to the shoulders; one eye, brow and mouth per expression; tears roll down the near cheek */
const profileHead = (g: CanvasRenderingContext2D, look: Look, e: RExpr, lid: boolean, tear: number) => {
  const P = (d: string, f: string | CanvasGradient | null, w = 9, col = K) => { const pd = new Path2D(d); if (f) { g.fillStyle = f; g.fill(pd); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(pd); } };
  const E = (x: number, y: number, rx: number, ry: number, f: string, w = 0, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = f; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = K; g.stroke(); } };
  const hood = "M74 -64C50 -112 -40 -120 -86 -78C-118 -46 -116 24 -100 62C-86 100 -56 128 -10 140L60 132C72 112 80 92 70 74C40 70 22 40 20 0C20 -40 40 -64 74 -64Z";
  P(hood, "#f6f0e2", 10);
  P("M-90 20C-86 70 -60 108 -20 124", null, 6, "rgba(36,23,38,.25)"); P("M-70 -30C-78 20 -60 70 -30 100", null, 5, "rgba(36,23,38,.18)");
  const sk = g.createRadialGradient(56, -10, 6, 50, 0, 100); sk.addColorStop(0, "#ffffff"); sk.addColorStop(0.55, look.skin ?? "#fff1df"); sk.addColorStop(1, "#e7bcc8");
  const face = "M22 -70C60 -80 88 -58 92 -26C94 -14 96 -6 110 8C114 14 106 20 96 20C98 28 96 32 92 36C96 44 94 54 84 62C70 76 42 78 22 68C6 44 4 -40 22 -70Z";
  P(face, sk, 10);
  P("M16 -68C0 -36 -2 40 16 70", null, 7); // hood edge framing the face
  const c = look.hatCol ?? "#5a3a96";
  P("M-100 -40C-100 -118 60 -128 92 -60C50 -88 -40 -92 -100 -40Z", c, 10); for (const [x, y] of [[-60, -84], [-16, -100], [30, -100], [70, -82]]) E(x, y, 8, 8, "#f3c545", 4);
  P("M-70 -86Q-30 -108 20 -108", null, 8, "rgba(255,255,255,.45)");
  E(58, 26, 16, 10, "rgba(240,120,150,.35)"); // cheek
  const ex = 64, ey = -12, happy = e === "smug" || e === "grin";
  if (lid) P(`M${ex - 14} ${ey + 2}Q${ex} ${ey + 10} ${ex + 14} ${ey + 2}`, null, 7);
  else if (happy) P(`M${ex - 14} ${ey + 4}Q${ex} ${ey - 12} ${ex + 14} ${ey + 4}`, null, 7);
  else if (e === "cry") P(`M${ex - 14} ${ey}Q${ex} ${ey + 10} ${ex + 14} ${ey - 2}`, null, 7);
  else { E(ex, ey, 12, 15, "#fff", 5); E(ex + 5, ey + 1, 7, 9, "#3a2418"); E(ex + 5, ey + 2, 4.5, 5.5, "#120a14"); E(ex + 3, ey - 3, 2.6, 2.6, "#fff");
    if (e === "stern" || e === "plan") P(`M${ex - 14} ${ey - 4}Q${ex} ${ey - 10} ${ex + 14} ${ey - 2}L${ex + 14} ${ey - 16}L${ex - 14} ${ey - 16}Z`, "#f1d9c6", 5); }
  const brow: Partial<Record<RExpr, string>> = { stern: "M44 -38L84 -26", cry: "M44 -30Q62 -44 84 -46", sad: "M44 -30Q62 -44 84 -46", worry: "M44 -32L82 -44", smug: "M44 -40Q64 -50 84 -40", grin: "M44 -42Q64 -54 84 -42", talk: "M44 -40Q64 -50 84 -40" };
  P(brow[e] ?? "M44 -38Q64 -46 84 -36", null, 8);
  if (e === "grin") { P("M70 38Q86 40 96 36Q94 56 82 58Q72 56 70 38Z", "#5a1e28", 5); }
  else if (e === "cry") P("M72 50Q80 38 94 42Q90 54 72 50Z", "#5a1e28", 5);
  else if (e === "stern") P("M72 46L94 42", null, 6);
  else if (e === "sad" || e === "worry") P("M72 50Q82 40 94 46", null, 6);
  else P("M70 40Q82 50 96 38", null, 6);
  if (tear >= 0 && (e === "cry" || e === "sad")) for (const [i, off] of [[0, 0], [1, 0.5]] as const) {
    const u = (tear / 1.3 + off) % 1, x0 = ex - 4 + i * 8, y0 = ey + 10;
    P(`M${x0} ${y0}Q${x0 - 4} ${y0 + 30} ${x0 - 10} ${y0 + 62}`, null, 6, "rgba(150,215,255,.5)");
    const [tx, ty, r] = u < 0.25 ? [x0, y0 + 4, 4 + 22 * u] : u < 0.75 ? [x0 - 10 * (u - 0.25) * 2, y0 + 8 + 110 * (u - 0.25), 10] : [x0 - 10, y0 + 63 + 160 * (u - 0.75) ** 1.5, 9];
    g.save(); g.globalAlpha = u > 0.9 ? (1 - u) / 0.1 : 1; P(`M${tx} ${ty - r * 1.8}C${tx + r * 0.6} ${ty - r * 0.6} ${tx + r} ${ty} ${tx + r} ${ty + r * 0.35}C${tx + r} ${ty + r * 1.1} ${tx - r} ${ty + r * 1.1} ${tx - r} ${ty + r * 0.35}C${tx - r} ${ty} ${tx - r * 0.6} ${ty - r * 0.6} ${tx} ${ty - r * 1.8}Z`, "#8fd6ff", 4); E(tx - r * 0.35, ty, r * 0.28, r * 0.42, "rgba(255,255,255,.9)"); g.restore();
  }
};
export const rigCrawl = (p: Pen, look: Look, o: { bodyH: number }, opts: FrontOpts & { gait: number }) => {
  const g = p.g, s = rigS(look, o.bodyH), k = opts.gait;
  const e = EXPR[opts.expr ?? "neutral"], lid = Number(opts.blink ?? 0) >= 0.5, tear = opts.tear ?? -1, tq = tear < 0 ? -1 : Math.round(tear * 30) / 30;
  const bob = 5 * Math.sin(4 * Math.PI * k), hbob = 6 * Math.sin(4 * Math.PI * k - 0.9), c = look.c, dark = "#4e3684", sleeve = "#6a4aa6";
  const S: [number, number] = [86, 140 + bob], H: [number, number] = [-92, 146 + bob * 0.6]; // shoulder joint, hip joint
  g.save(); g.translate(600, 975); g.scale(s, -s); g.lineJoin = g.lineCap = "round";
  const ink = (d: string | Path2D, f: string | CanvasGradient | null, w = 10, col = K) => { const pd = typeof d === "string" ? new Path2D(d) : d; if (f) { g.fillStyle = f; g.fill(pd); } if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(pd); } return pd; };
  const limb = (d: string, w: number, col: string) => { ink(d, null, w + 14); ink(d, null, w, col); };
  // two-bone joint: from a to b with bone length l each, the joint pushed to side sd (+1 = toward +x)
  const joint = (a: [number, number], b: [number, number], l: number, sd: number): [number, number] => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), 2 * l - 1), h = Math.sqrt(Math.max(0, l * l - (d * d) / 4)), n = Math.hypot(dx, dy) || 1;
    const mx = a[0] + dx / 2, my = a[1] + dy / 2, px = -dy / n, py = dx / n, sg = Math.sign(px) === Math.sign(sd) ? 1 : -1;
    return [mx + px * h * sg, my + py * h * sg];
  };
  const arm = (a: number, col: string, cuff: string, dz: number) => { // shoulder -> elbow (slightly back) -> wrist; flat hand, fingers forward
    const { x, lift } = crawlLimb(k, a), sh: [number, number] = [S[0] + dz, S[1] - 6], w: [number, number] = [x + 4, 20 + lift];
    const el = joint(sh, w, 74, -1);
    limb(`M${sh[0]} ${sh[1]}L${el[0]} ${el[1]}L${w[0]} ${w[1]}`, 30, col);
    ink(`M${w[0] - 13} ${w[1] + 8}L${w[0] + 13} ${w[1] + 4}`, null, 10, cuff);
    const hy = 9 + lift, tilt = lift * 0.012;
    g.save(); g.translate(x, hy); g.rotate(tilt);
    ink("M-14 -8C-18 6 -4 14 10 12L40 10C50 8 50 -4 40 -6L6 -10C-4 -12 -12 -12 -14 -8Z", SKIN, 7);
    ink("M18 4L36 3M14 -2L34 -3", null, 3, "rgba(36,23,38,.45)"); g.restore();
  };
  const leg = (a: number, col: string, shoe: string) => { // knee on the ground under the hip, shin trailing back, shoe toes down
    const { x, lift } = crawlLimb(k, a), kn: [number, number] = [x, 22 + lift], ft: [number, number] = [x - 150, 18 + lift * 0.4];
    limb(`M${kn[0]} ${kn[1]}Q${kn[0] - 60} ${kn[1] + 4} ${ft[0]} ${ft[1]}`, 26, col);
    g.save(); g.translate(ft[0] - 6, ft[1]); g.rotate(0.35);
    ink("M10 -14C-10 -22 -34 -16 -40 0C-44 14 -28 20 -10 14L12 10Z", shoe, 7); g.restore();
    return kn;
  };
  // ---- far side (darker, behind)
  arm(1, dark, "#d8cfc0", -14);
  leg(3, "#3a2840", "#2e2018");
  const nk = leg(2, STOCK, "#5a3a24"), fk: [number, number] = [crawlLimb(k, 3).x, 22 + crawlLimb(k, 3).lift];
  // ---- bodice: shoulders -> waist, back slightly arched
  const bod = ink(`M${S[0] + 40} ${S[1] + 40}C${S[0] - 20} ${S[1] + 74} ${H[0] + 90} ${H[1] + 72} ${H[0] + 30} ${H[1] + 52}L${H[0] + 40} ${H[1] - 44}`
    + `C${H[0] + 110} ${H[1] - 66} ${S[0] - 40} ${S[1] - 70} ${S[0] + 18} ${S[1] - 46}C${S[0] + 52} ${S[1] - 30} ${S[0] + 58} ${S[1] + 20} ${S[0] + 40} ${S[1] + 40}Z`, c, 10);
  // ---- skirt: from the waist over the rump, down the thighs to the knees (front edge = the near knee bump), hem lying back over the shins
  const kf = Math.max(nk[0], fk[0]) + 26, kb = Math.min(nk[0], fk[0]);
  const sk = new Path2D(`M${H[0] + 46} ${H[1] + 56}C${H[0] - 10} ${H[1] + 76} ${H[0] - 76} ${H[1] + 52} ${H[0] - 88} ${H[1] - 10}`
    + `C${H[0] - 98} ${H[1] - 60} ${kb - 80} 80 ${kb - 88} 50L${kb - 80} 44Q${kb - 40} 14 ${nk[0] - 20} 4`
    + `C${nk[0] + 14} -2 ${kf + 14} 12 ${kf + 6} ${40 + crawlLimb(k, 2).lift}C${kf} 62 ${kf - 22} 76 ${kf - 26} 92C${kf - 30} 110 ${H[0] + 64} ${H[1] - 50} ${H[0] + 52} ${H[1] - 36}Z`);
  g.fillStyle = c; g.fill(sk);
  g.save(); g.clip(sk);
  const gr = g.createLinearGradient(0, 240, 0, 0); gr.addColorStop(0, "rgba(255,255,255,.28)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(48,24,110,.45)"); g.fillStyle = gr; g.fillRect(-400, -20, 700, 300);
  ink(`M${H[0] - 40} ${H[1] + 20}Q${kb - 60} 90 ${kb - 70} 20M${H[0]} ${H[1] - 10}Q${nk[0] - 10} 90 ${nk[0] - 30} 14`, null, 6, "rgba(36,23,38,.3)"); // folds
  ink(`M${kb - 92} 46Q${kb - 40} 14 ${nk[0] - 18} 8`, null, 16, "#f3ead2"); // underskirt hem
  g.restore(); ink(sk, null, 10);
  ink(`M${nk[0] - 30} 56Q${nk[0] + 6} 70 ${kf - 4} 52`, null, 6, "rgba(36,23,38,.45)"); ink(`M${kf - 10} 30Q${kf + 2} 48 ${kf - 10} 70`, null, 8, "rgba(255,255,255,.4)"); // kneecap crease + sheen
  // bodice shading + girdle + back sheen (over the skirt top)
  g.save(); g.clip(bod); const gb = g.createLinearGradient(0, S[1] + 70, 0, S[1] - 60); gb.addColorStop(0, "rgba(255,255,255,.25)"); gb.addColorStop(1, "rgba(48,24,110,.4)"); g.fillStyle = gb; g.fillRect(-200, 0, 450, 300); g.restore();
  ink(`M${H[0] + 34} ${H[1] + 58}L${H[0] + 46} ${H[1] - 42}`, null, 16, "#f3c545");
  ink(`M${H[0] + 60} ${H[1] + 58}Q${(H[0] + S[0]) / 2} ${S[1] + 66} ${S[0] - 10} ${S[1] + 50}`, null, 10, "rgba(255,255,255,.4)");
  // ---- near arm on top
  arm(0, sleeve, "#f3ead2", 6);
  // ---- head: a profile head (wimple from the side), face turned forward and tipped down, sized like the standing head
  const hx = S[0] + 62, hy = S[1] + 112 + hbob;
  ink(`M${S[0] - 6} ${S[1] + 44}C${S[0] + 20} ${S[1] + 70} ${hx - 40} ${hy - 50} ${hx - 10} ${hy - 70}L${hx + 34} ${hy - 76}C${hx + 10} ${hy - 110} ${S[0] + 50} ${S[1] - 20} ${S[0] + 30} ${S[1] - 26}Z`, "#f6f0e2", 9); // wimple neck
  g.save(); g.translate(hx, hy); g.scale(1, -1); g.rotate(0.2); g.scale(0.86, 0.86);
  profileHead(g, look, e, lid, tq);
  g.restore();
  g.restore();
};
/** height (design units) of the toon figure from sole to bare head top, so the rig card lands where it did */
export const toonHeight = (seed: number, stout: boolean, facing: number) => {
  const H = headBlob(seed, 118, facing), HH = 2 * H.b;
  return (1 + (stout ? 1.15 : 1.1) + (stout ? 1.32 : 1.4)) * HH;
};
