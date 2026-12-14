// Original puppet cast: head, body (with posable arms) and legs are drawn on separate canvases so each part can move.
// Design space: head centre (0,0), neck y 90, hips y 340, soles y 566.
export const K = "#241726";
export type Expr = "plan" | "shock" | "grin" | "stern" | "worry" | "smug" | "talk" | "sad" | "cry"
  | "suspicious" | "anger" | "shout" | "scared" | "teary" | "joy" | "determined";
export type Kind = "vest" | "apron" | "uniform" | "dress" | "kid" | "plain" | "coat" | "cloak" | "tunic" | "habit" | "robe" | "jacket" | "vestless" | "coatee" | "officer" | "nightshirt" | "suit" | "parka" | "doublet" | "royal" | "tabard" | "gown" | "romper" | "labcoat" | "postal" | "feather" | "dhoti" | "rajah";
export type Look = { c: string; pat?: "plaid" | "stripe" | "dots"; kind: Kind; hair?: [string, "sweep" | "spike" | "bun" | "curl" | "wig" | "tonsure" | "high"]; hat?: "peeler" | "top" | "cap" | "bonnet" | "bonnet2" | "wide" | "fox" | "bandana" | "tricorn" | "chaperon" | "wimple" | "tam" | "futou" | "scholar" | "wrap" | "douli" | "curlwing" | "shako" | "bicorne" | "nightcap" | "santa" | "beanie" | "flat" | "police" | "headset" | "bowler" | "fedora" | "crown" | "tudor" | "babybonnet" | "mailcap" | "turban" | "mukut" | "pith"; chops?: string; hatCol?: string; skin?: string; glasses?: boolean; beard?: string; legs?: string; moustache?: string; locks?: string; freckles?: boolean; curlStache?: boolean;
  /** Song China: sash colour + collar trim of the crossed-collar robe / jacket */
  sash?: string; trim?: string;
  /** West Point 1826: shako plume colour, a bent plume (the ringleader), a scarf, officer epaulettes */
  plume?: string; bent?: boolean; scarf?: string; epaulettes?: boolean;
  /** kfcjapan: tie colour of the suit, lapel colour */
  tie?: string; lapel?: string;
  /** bellmove: an OVERSIZED bow tie colour (replaces the tie), a waistcoat colour (three-piece suit), blueprint-blue shirt */
  bow?: string; vest?: string;
  /** groom: a pleated ruff (size, 1 = normal), a towel over the left shoulder (stripe colour), a beard grown long (white, line 9) */
  ruff?: number; towel?: string; longBeard?: boolean;
  /** chimp: Gua is a cartoon baby chimp (fur head, big ears, pale face mask + muzzle); baby: big head, short body (rigcast);
   *  hand: hand colour (default white glove); hornrims: HUGE black horn-rimmed glasses (Kellogg); bitten: a bite out of the cap brim
   *  (the mailman), bandage: a bandaged right hand */
  chimp?: boolean; baby?: boolean;
  /** modhera: a big bulbous nose (colour), gold arm bands, gold ear studs, the turban jewel colour, the lower cloth colour (dhoti) */
  nose?: string; bands?: string; earring?: string; jewel?: string; lower?: string; hand?: string; hornrims?: boolean; bitten?: boolean; bandage?: boolean };
type G = CanvasRenderingContext2D;
const P = (g: G, d: string, f: string | CanvasGradient | CanvasPattern | null = null, w = 9, col = K) => {
  const p = new Path2D(d); g.lineJoin = g.lineCap = "round";
  if (f) { g.fillStyle = f; g.fill(p); }
  if (w) { g.lineWidth = w; g.strokeStyle = col; g.stroke(p); }
};
const E = (g: G, x: number, y: number, rx: number, ry: number, f: string, w = 0, gem = false) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = f; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = K; g.stroke(); } if (gem) { g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.36, ry * 0.3, 0, 0, 7); g.fillStyle = "#fffbe6"; g.fill(); } };
// ---------- render polish: applied to a finished drawing, clipped to its own silhouette
let tmp: HTMLCanvasElement | null = null;
/** key sheen (top left), cool falloff (bottom right) and a bright inner rim just inside the ink line */
const polish = (g: G, w: number, h: number, kx: number, ky: number, r: number, mul = 0.62) => {
  const cv = g.canvas, W = cv.width, H = cv.height, k = W / w;
  if (!tmp) tmp = document.createElement("canvas");
  const t = tmp, q = t.getContext("2d")!;
  // overlay / multiply keep the ink lines dark and the colours saturated
  const wash = (mode: GlobalCompositeOperation, fill: (c: G) => CanvasGradient) => { t.width = W; t.height = H; q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(cv, 0, 0); q.globalCompositeOperation = "source-in"; q.setTransform(k, 0, 0, k, 0, 0); q.fillStyle = fill(q); q.fillRect(0, 0, w, h); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = mode; g.drawImage(t, 0, 0); g.restore(); };
  wash("overlay", (c) => { const a = c.createRadialGradient(kx, ky, 4, kx, ky, r); a.addColorStop(0, "rgba(255,255,255,.8)"); a.addColorStop(0.5, "rgba(255,255,255,.28)"); a.addColorStop(1, "rgba(255,255,255,0)"); return a; });
  wash("multiply", (c) => { const a = c.createLinearGradient(kx, ky, kx + r * 1.5, ky + r * 1.15); a.addColorStop(0, "rgba(120,96,200,0)"); a.addColorStop(0.5, "rgba(120,96,200,.06)"); a.addColorStop(1, `rgba(104,80,190,${mul})`); return a; });
  const band = (dx0: number, dy0: number, dx1: number, dy1: number, col: string, al: number, mode: GlobalCompositeOperation) => {
    t.width = W; t.height = H; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = "source-over"; q.drawImage(cv, dx0 * k, dy0 * k); q.globalCompositeOperation = "destination-out"; q.drawImage(cv, dx1 * k, dy1 * k);
    q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, W, H); q.globalCompositeOperation = "destination-in"; q.drawImage(cv, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = mode; g.globalAlpha = al; g.drawImage(t, 0, 0); g.restore();
  };
  band(-12, -5, -22, -9, "#ffe6c0", 0.95, "overlay"); band(12, 10, 18, 15, "#ffffff", 0.55, "overlay");
};
const pats = new Map<string, CanvasPattern>();
const pattern = (g: G, k: string) => {
  let p = pats.get(k);
  if (!p) {
    const c = document.createElement("canvas"); c.width = c.height = 34; const q = c.getContext("2d")!;
    if (k === "plaid") { q.strokeStyle = "rgba(0,0,0,.22)"; q.lineWidth = 5; for (const v of [8, 25]) { q.strokeRect(-9, v, 60, 0.01); q.beginPath(); q.moveTo(0, v); q.lineTo(34, v); q.moveTo(v, 0); q.lineTo(v, 34); q.stroke(); } q.strokeStyle = "rgba(255,233,168,.5)"; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 17); q.lineTo(34, 17); q.moveTo(17, 0); q.lineTo(17, 34); q.stroke(); }
    if (k === "stripe") { q.fillStyle = "rgba(0,0,0,.2)"; q.fillRect(3, 0, 4, 34); q.fillRect(20, 0, 4, 34); }
    if (k === "dots") { q.fillStyle = "rgba(255,255,255,.65)"; for (const [x, y] of [[9, 9], [26, 26]]) { q.beginPath(); q.arc(x, y, 4, 0, 7); q.fill(); } }
    p = g.createPattern(c, "repeat")!; pats.set(k, p);
  }
  return p;
};
const E2 = (g: G, x: number, y: number, rx: number, ry: number, rot: number, al: number) => { const a = g.createRadialGradient(0, 0, 0, 0, 0, 1); a.addColorStop(0, `rgba(255,255,255,${al})`); a.addColorStop(0.6, `rgba(255,255,255,${al * 0.7})`); a.addColorStop(1, "rgba(255,255,255,0)"); g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); g.fillStyle = a; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
const HEAD = "M-112 -2 C-116 -78 -62 -112 4 -112 C72 -112 116 -70 114 2 C111 70 62 106 2 106 C-60 106 -108 70 -112 -2Z";

/** head card: canvas 420 x 480 units, origin at (210, 290) */
export const HEAD_BOX = { w: 580, h: 540, ox: 290, oy: 350 };
/** one teardrop path per eye, in face space (eye centre x0, lower lid y 30): well at the lid, slide down the cheek, hang at
 *  the jaw, drop. u = 0..1 phase of this drop (pure function of time). Returns nothing outside the face transform. */
const tearDrop = (g: G, x0: number, side: number, u: number) => {
  const lidY = 30, jx = x0 + side * 16, jy = 100;
  // wet streak from the lid down to the drop (always there once crying, brighter behind a moving drop)
  const bez = (v: number): [number, number] => { const a = (1 - v) * (1 - v), b = 2 * v * (1 - v), c = v * v; return [a * x0 + b * (x0 + side * 4) + c * jx, a * (lidY + 6) + b * 66 + c * jy]; };
  g.save(); g.lineCap = "round"; g.strokeStyle = "rgba(150,215,255,.45)"; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, lidY + 4);
  for (let i = 1; i <= 12; i++) { const [x, y] = bez(i / 12); g.lineTo(x, y); } g.stroke();
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0 - side * 2, lidY + 6); for (let i = 1; i <= 10; i++) { const [x, y] = bez(i / 12); g.lineTo(x - side * 2, y); } g.stroke(); g.restore();
  // the lid pool: a shining line of water along the lower lid
  P(g, `M${x0 - 20} ${lidY - 2}Q${x0} ${lidY + 8} ${x0 + 20} ${lidY - 2}`, null, 5, "rgba(170,225,255,.9)");
  const drop = (x: number, y: number, r: number, stretch: number, al = 1) => {
    g.save(); g.globalAlpha = al; g.translate(x, y);
    P(g, `M0 ${-r * stretch * 1.6}C${r * 0.5} ${-r * stretch * 0.6} ${r} ${-r * 0.1} ${r} ${r * 0.35}C${r} ${r * 1.1} ${-r} ${r * 1.1} ${-r} ${r * 0.35}C${-r} ${-r * 0.1} ${-r * 0.5} ${-r * stretch * 0.6} 0 ${-r * stretch * 1.6}Z`, "#8fd6ff", 4);
    E(g, -r * 0.35, r * 0.1, r * 0.28, r * 0.42, "rgba(255,255,255,.9)"); g.restore();
  };
  if (u < 0.28) { const r = 3 + 8 * (u / 0.28); drop(x0, lidY + r * 0.5, r, 0.7); }                     // welling at the lid
  else if (u < 0.7) { const v = (u - 0.28) / 0.42, w = v * v * (3 - 2 * v), [x, y] = bez(w); drop(x, y, 11, 1.2 + 0.4 * w); } // rolling down the cheek
  else if (u < 0.8) { drop(jx, jy + 4 * ((u - 0.7) / 0.1), 11, 1.5); }                                    // hanging at the jaw
  else { const v = (u - 0.8) / 0.2; drop(jx + side * 3 * v, jy + 4 + 80 * v * v, 10, 1.3, 1 - Math.max(0, v - 0.6) / 0.4); } // falling
};
/** the exaggerated reaction faces: eyes, brows and mouth of each, big enough to read at thumbnail size */
const drawReaction = (g: G, o: Look, e: Expr, look: number, lid: boolean) => {
  const skinLid = o.skin ?? "#f1d9c6";
  // a hard glance (look over 0.6) moves both pupils the same way, never at the lens
  const ball = (x: number, rx: number, ry: number, pr: number, px = 0, py = 0) => {
    if (lid) { P(g, `M${x - rx} 4Q${x} 16 ${x + rx} 4`, null, 9); return; }
    E(g, x, 2, rx, ry, "#fff", 7); const cx = x + (Math.abs(look) > 0.6 ? look * (rx - pr) : px + look * 9); E(g, cx, 2 + py, pr, pr * 1.08, "#120a14"); E(g, cx - pr * 0.35, py - pr * 0.3, Math.max(2.5, pr * 0.34), Math.max(2.5, pr * 0.34), "#fff");
  };
  const brow = (d: string, w = 13) => P(g, d, null, w);
  const open = (d: string, tongueY: number, tongueR: number, teeth?: string) => {
    const p = new Path2D(d); g.fillStyle = "#5a1622"; g.fill(p); g.save(); g.clip(p); E(g, 4, tongueY, tongueR, tongueR * 0.6, "#ee6a74"); P(g, `M4 ${tongueY - tongueR * 0.5}L4 ${tongueY}`, null, 4, "#c04452"); if (teeth) P(g, teeth, "#fff", 4); g.restore(); P(g, d, null, 9);
  };
  if (e === "shock") {
    ball(-42, 34, 40, 7); ball(48, 34, 40, 7);
    brow("M-78 -48Q-46 -76 -14 -56", 15); brow("M20 -56Q52 -76 84 -48", 15);
    open("M4 44C30 44 34 70 32 84C30 108 16 114 4 114C-8 114 -22 108 -24 84C-26 70 -22 44 4 44Z", 108, 24);
  }
  if (e === "suspicious") {
    // left eye squinted to a slit under a heavy flat brow, right eye wide with a brow shot up; pupils slid aside
    if (lid) P(g, "M-66 6L-12 6", null, 9); else { P(g, "M-68 4Q-40 -10 -10 4Q-40 16 -68 4Z", "#fff", 7); E(g, -24, 4, 8, 8, "#120a14"); }
    ball(46, 27, 31, 10, 12);
    brow("M-76 -18L-8 -14", 15); brow("M18 -54Q48 -100 86 -66", 15);
    P(g, "M-20 74L22 68Q40 66 48 54", null, 10);
  }
  if (e === "anger") {
    ball(-40, 26, 27, 9, 5, 5); ball(46, 26, 27, 9, -5, 5);
    if (!lid) { P(g, "M-70 -32L-10 -30L-10 -2L-70 -24Z", skinLid, 0); P(g, "M76 -32L16 -30L16 -2L76 -24Z", skinLid, 0); P(g, "M-68 -24L-12 -3", null, 8); P(g, "M18 -3L74 -24", null, 8); }
    brow("M-80 -50L-6 -10", 22); brow("M86 -50L12 -10", 22);
    const m = "M-42 54Q4 42 50 54L46 90Q4 80 -38 90Z"; P(g, m, "#fff", 8); P(g, "M-40 72Q4 62 48 72", null, 6); for (const x of [-22, -4, 14, 32]) P(g, `M${x} 50L${x} 85`, null, 5);
  }
  if (e === "shout") {
    ball(-42, 25, 22, 10, 0, 0); ball(48, 25, 22, 10, 0, 0);
    brow("M-76 -52L-14 -28", 16); brow("M82 -52L20 -28", 16);
    open("M-50 40Q4 30 58 40Q56 112 4 118Q-48 112 -50 40Z", 106, 36, "M-52 28L60 28L58 50Q4 42 -48 50Z");
  }
  if (e === "scared") {
    ball(-40, 31, 34, 9, 7, 4); ball(46, 31, 34, 9, -7, 4);
    brow("M-76 -36Q-42 -46 -16 -76"); brow("M82 -36Q48 -46 22 -76");
    const m = "M-42 72Q-30 56 -18 66T6 64T30 66T50 70Q44 90 30 84T6 92T-18 84T-42 72Z"; P(g, m, "#5a1622", 8);
    for (const [x, y, s] of [[-86, -44, 1.25], [94, -18, 1], [-94, 26, 0.8]]) { g.save(); g.translate(x, y); g.scale(s, s); P(g, "M0 -20C8 -4 14 4 14 12C14 26 -14 26 -14 12C-14 4 -8 -4 0 -20Z", "#9edcff", 5); E(g, -5, 10, 3, 6, "#fff"); g.restore(); }
  }
  if (e === "teary") {
    ball(-40, 29, 31, 19, 0, 6); ball(46, 29, 31, 19, 0, 6);
    if (!lid) for (const x of [-40, 46]) { E(g, x - 8, -3, 8, 8, "#fff"); E(g, x + 9, 16, 4, 4, "#fff"); P(g, `M${x - 26} 22Q${x} 38 ${x + 26} 22`, null, 8, "#9edcff"); }
    brow("M-74 -30Q-46 -36 -18 -68"); brow("M80 -30Q52 -36 24 -68");
    P(g, "M-24 90Q-12 62 4 68Q22 62 34 90Q20 80 4 86Q-12 80 -24 90Z", "#5a1622", 7);
  }
  if (e === "joy") {
    P(g, "M-70 14Q-40 -36 -10 14", null, 14); P(g, "M16 14Q46 -36 76 14", null, 14);
    brow("M-72 -48Q-42 -72 -12 -52", 11); brow("M18 -52Q48 -72 78 -48", 11);
    for (const x of [-78, 86]) E(g, x, 40, 19, 13, "rgba(236,90,100,.6)");
    open("M-56 40Q4 56 64 40Q58 108 4 110Q-50 108 -56 40Z", 100, 34, "M-58 32L66 32L64 54Q4 70 -54 54Z");
  }
  if (e === "determined") {
    ball(-40, 25, 24, 12, 3, 3); ball(46, 25, 24, 12, -3, 3);
    if (!lid) { P(g, "M-70 -28L-10 -26L-10 -8L-70 -14Z", skinLid, 0); P(g, "M76 -28L16 -26L16 -8L76 -14Z", skinLid, 0); P(g, "M-68 -14L-12 -8M18 -8L74 -14", null, 9); }
    brow("M-76 -38L-8 -24", 17); brow("M82 -38L14 -24", 17);
    P(g, "M-24 70L34 68M34 68L44 62", null, 12);
  }
};
export const drawHead = (g: G, o: Look, e: Expr, look: number, lid: boolean, open: boolean, tear = -1) => {
  g.save(); g.translate(HEAD_BOX.ox, HEAD_BOX.oy);
  if (o.locks) { P(g, "M-112 -30C-150 0 -146 70 -128 112C-120 140 -96 136 -92 108L-70 60L74 60L96 108C100 136 124 140 132 112C150 70 154 0 116 -30Z", o.locks, 10); for (const s of [-1, 1]) { P(g, `M${s * 126} 10Q${s * 136} 60 ${s * 114} 112`, null, 5, "rgba(36,23,38,.4)"); P(g, `M${s * 120} 0Q${s * 124} 30 ${s * 118} 60`, null, 7, "rgba(255,255,255,.35)"); } }
  if (o.hair?.[1] === "wig") { P(g, "M-120 -40C-170 -20 -176 40 -158 70C-178 100 -160 140 -128 138C-100 150 -84 130 -80 110L80 110C86 132 104 150 130 138C162 140 180 100 160 70C178 40 172 -20 122 -40Z", o.hair[0], 10); for (const s of [-1, 1]) for (const y of [0, 50, 96]) P(g, `M${s * 150} ${y}q${-s * 22} 12 ${-s * 6} 30`, null, 4, "rgba(36,23,38,.45)"); }
  if (o.hat === "wimple") P(g, "M-124 -40C-150 -150 150 -150 124 -40C150 40 128 110 172 178Q90 150 62 112L-62 112Q-90 150 -172 178C-128 110 -150 40 -124 -40Z", "#f6f0e2", 10);
  const sk = o.skin ?? "#fff1df", gr = g.createRadialGradient(-32, -50, 10, 0, 0, 190);
  gr.addColorStop(0, o.skin ? "#f0c8a0" : "#ffffff"); gr.addColorStop(0.5, sk); gr.addColorStop(1, o.skin ? "#8a5a58" : "#cfa6c0");
  if (o.hat === "bonnet") P(g, "M-136 30C-150 -90 -80 -150 4 -150C92 -150 150 -90 138 30C110 120 70 150 2 150C-70 150 -112 120 -136 30Z", "#f3d9a0", 10);
  if (o.hat === "bonnet2") { const c = o.hatCol ?? "#f3e6c8"; P(g, "M-156 70C-206 -70 -140 -206 4 -210C148 -206 214 -70 160 70C140 56 128 30 118 4L-116 4C-126 30 -140 56 -156 70Z", c, 11); P(g, "M-132 40C-170 -70 -116 -176 4 -180C124 -176 176 -70 136 40", null, 16, "#0b7a4e"); }
  if (o.chimp) { // Gua: big round ears out to the sides, a brown fur head, a pale heart-shaped face mask with a big muzzle
    const fg = g.createRadialGradient(-32, -50, 10, 0, 0, 190); fg.addColorStop(0, "#9a6a46"); fg.addColorStop(0.5, "#7a4e30"); fg.addColorStop(1, "#4a2c1c");
    P(g, HEAD, fg, 11); P(g, "M110 18C104 72 60 109 2 109C-50 109 -94 80 -107 34", null, 15);
    for (const x of [-20, 0, 20]) P(g, `M${x} -108Q${x + 6} -136 ${x + 18} -140`, null, 9, "#5a3420");
    P(g, "M-96 -14C-100 -64 -56 -70 -18 -44Q4 -56 26 -44C62 -70 106 -64 100 -14C104 30 90 50 70 58C84 90 54 120 4 120C-48 120 -78 90 -66 58C-88 50 -100 30 -96 -14Z", "#f0c8a8", 8);
    P(g, "M-60 58Q4 84 68 58", null, 5, "rgba(160,90,70,.5)"); E(g, -10, 40, 6, 4, "#5a2a20"); E(g, 18, 40, 6, 4, "#5a2a20");
    P(g, "M-70 -40Q-38 -60 -10 -40M14 -40Q44 -60 76 -40", null, 10, "#5a3420");
  } else { P(g, HEAD, gr, 11); P(g, "M110 18C104 72 60 109 2 109C-50 109 -94 80 -107 34", null, 15); }
  if (o.earring) for (const sd of [-1, 1]) { const eg = g.createRadialGradient(sd * 108, 6, 2, sd * 112, 14, 26); eg.addColorStop(0, o.skin ? "#f0c8a0" : "#fff1df"); eg.addColorStop(1, o.skin ?? "#e8b896");
    g.save(); g.globalCompositeOperation = "destination-over"; P(g, `M${sd * 100} -18Q${sd * 138} -24 ${sd * 134} 18Q${sd * 130} 52 ${sd * 100} 42Z`, eg, 8); g.restore();
    E(g, sd * 124, 46, 9, 11, o.earring, 5, true); }
  if (o.beard && o.longBeard) { P(g, "M-90 40Q-40 20 4 36Q50 20 96 40Q110 160 40 230Q8 270 -10 236Q-80 170 -90 40Z", o.beard, 8); P(g, "M-30 100Q-20 160 -6 210M20 90Q30 150 26 200", null, 5, "rgba(120,120,140,.45)"); }
  else if (o.beard) P(g, "M-84 52Q-40 24 4 40Q50 24 90 50Q70 112 4 116Q-62 112 -84 52Z", o.beard, 7);
  if (o.chops) for (const s of [-1, 1]) { P(g, `M${s * 112} -34Q${s * 142} 6 ${s * 128} 30Q${s * 150} 52 ${s * 120} 64Q${s * 130} 90 ${s * 96} 88Q${s * 84} 112 ${s * 60} 92Q${s * 50} 72 ${s * 76} 56Q${s * 98} 30 ${s * 90} -30Z`, o.chops, 8); P(g, `M${s * 106} 4Q${s * 116} 38 ${s * 88} 70`, null, 5, "rgba(255,225,180,.7)"); }
  // ---- face, shifted toward the look direction
  g.save(); g.translate(look * 24, 0); g.scale(1 - Math.abs(look) * 0.06, 1);
  const eye = (x: number, r = 23, px = 0, py = 0, half = false) => {
    if (lid) { P(g, `M${x - r} 4Q${x} 16 ${x + r} 4`, null, 8); return; }
    E(g, x, 2, r, r + 5, "#fff", 6); E2(g, x, 12, r * 0.95, r, 0, 0); E(g, x + px + look * 7, 2 + py, 11, 12, "#3a2418"); E(g, x + px + look * 7, 3 + py, 7, 8, "#120a14"); E(g, x + px + look * 7 - 4, -3 + py, 4.2, 4.2, "#fff"); E(g, x + px + look * 7 + 4, 7 + py, 2, 2, "rgba(255,255,255,.75)"); { const c = g.createLinearGradient(0, -26, 0, 10); c.addColorStop(0, "rgba(70,40,120,.34)"); c.addColorStop(1, "rgba(70,40,120,0)"); g.save(); g.beginPath(); g.ellipse(x, 2, r - 3, r + 2, 0, 0, 7); g.clip(); g.fillStyle = c; g.fillRect(x - r, -30, 2 * r, 44); g.restore(); }
    if (half) P(g, `M${x - r - 3} 2A${r + 3} ${r + 8} 0 0 1 ${x + r + 3} 2Z`, o.skin ? "#b87f58" : "#f1d9c6", 6);
  };
  const b = (...d: string[]) => d.forEach((x) => P(g, x, null, 9));
  const mouth = (y = 62, rx = 20, ry = 22) => { E(g, 4, y, rx, ry, "#5a1e28", 6); g.save(); g.beginPath(); g.ellipse(4, y, rx - 3, ry - 3, 0, 0, 7); g.clip(); E(g, 4, y + ry * 0.7, rx * 0.7, ry * 0.5, "#e86e78"); g.fillStyle = "#fff"; g.fillRect(4 - rx, y - ry, rx * 2, ry * 0.45); g.restore(); };
  const big = e === "shock" || e === "suspicious" || e === "anger" || e === "shout" || e === "scared" || e === "teary" || e === "joy" || e === "determined";
  if (big) drawReaction(g, o, e, look, lid);
  if (e === "plan") { eye(-38, 23, 5, 4, true); eye(44, 23, 5, 4, true); b("M-64 -36L-18 -26", "M22 -32Q46 -54 70 -40"); }
  if (e === "grin") { P(g, "M-62 8Q-40 -22 -18 8", null, 8); P(g, "M24 8Q46 -22 68 8", null, 8); b("M-64 -34Q-42 -48 -18 -36", "M22 -36Q46 -48 70 -34"); }
  if (e === "stern") { eye(-38, 21, 0, 5, true); eye(44, 21, 0, 5, true); b("M-68 -40L-14 -20", "M18 -20L74 -40"); }
  if (e === "worry" || e === "sad") { eye(-38, 25, -2, 5); eye(44, 25, -2, 5); b("M-66 -32L-20 -50", "M22 -50L70 -32"); }
  if (e === "smug") { eye(-38, 22, 7, 3, true); eye(44, 22, 7, 3, true); b("M-64 -34L-18 -34", "M22 -42Q46 -58 70 -46"); }
  if (e === "talk") { eye(-38, 25); eye(44, 25); b("M-64 -36Q-42 -50 -18 -38", "M22 -38Q46 -50 70 -36"); }
  if (e === "cry") { eye(-38, 23, -2, 6, true); eye(44, 23, -2, 6, true); b("M-66 -28Q-44 -40 -18 -54", "M22 -54Q48 -40 70 -28"); }
  if (big) { /* mouth drawn by drawReaction */ }
  else if (open && e !== "grin") mouth(64, 18, 17);
  else if (e === "plan") P(g, "M-10 62Q24 76 48 50", null, 7);
  else if (e === "grin") { P(g, `M-36 42Q4 50 44 42Q36 ${open ? 98 : 86} 4 ${open ? 98 : 86}Q-28 ${open ? 98 : 86} -36 42Z`, "#5a1e28", 6); P(g, "M-29 47Q4 53 37 47L34 58Q4 63 -26 58Z", "#fff", 0); E(g, 4, 79, 16, 6, "#e86e78"); }
  else if (e === "stern") P(g, "M-18 68Q4 54 28 68", null, 7);
  else if (e === "worry") P(g, "M-22 66q12 -14 22 0t22 0", null, 7);
  else if (e === "sad") P(g, "M-20 72Q4 50 30 72", null, 7);
  else if (e === "cry") { P(g, "M-22 78Q-12 58 4 64Q20 58 32 78Q4 70 -22 78Z", "#5a1e28", 6); }
  else P(g, "M-14 60Q24 74 50 50", null, 7);
  if (o.nose) { const ng = g.createRadialGradient(-6, 12, 3, 4, 24, 36); ng.addColorStop(0, "#ffe6cc"); ng.addColorStop(0.45, o.nose); ng.addColorStop(1, "#b27a62");
    g.save(); g.shadowColor = "rgba(90,40,50,.35)"; g.shadowBlur = 10; g.shadowOffsetX = 6; g.shadowOffsetY = 8; E(g, 4, 26, 27, 25, "#000"); g.restore();
    E(g, 4, 26, 27, 25, "#000", 0); g.save(); g.beginPath(); g.ellipse(4, 26, 27, 25, 0, 0, 7); g.fillStyle = ng; g.fill(); g.lineWidth = 7; g.strokeStyle = K; g.stroke(); g.restore();
    E2(g, -6, 14, 9, 7, -0.4, 0.85); }
  if (o.freckles) for (const [x, y] of [[-66, 36], [-54, 46], [-44, 36], [52, 36], [64, 46], [74, 36]]) E(g, x, y, 4, 4, "#d08a5a");
  if (o.moustache && o.curlStache) { const d = "M4 40C-30 28 -64 66 -100 54C-132 44 -128 4 -102 10C-86 16 -96 34 -108 28M4 40C38 28 72 66 108 54C140 44 136 4 110 10C94 16 104 34 116 28"; P(g, d, null, 25); P(g, d, null, 13, o.moustache); }
  else if (o.moustache) { if (!o.nose) P(g, "M-4 78Q4 72 12 78L10 112Q4 124 -2 112Z", o.moustache, 5); P(g, "M4 36Q-20 26 -40 42Q-62 52 -74 30Q-70 66 -42 62Q-16 60 4 46Q24 60 50 62Q78 66 82 30Q70 52 48 42Q28 26 4 36Z", o.moustache, 5); P(g, "M-56 46Q-38 42 -22 36M24 36Q40 42 58 46", null, 5, "rgba(255,235,190,.75)"); }
  // tears: drawn inside the face transform so they move with the eyes (look shift / squash); one drop per eye, staggered
  if (tear >= 0 && (e === "cry" || e === "sad" || e === "teary")) { tearDrop(g, -38, -1, (tear / 1.5) % 1); tearDrop(g, 44, 1, (tear / 1.5 + 0.47) % 1); }
  if (o.hornrims) { for (const x of [-38, 44]) { g.beginPath(); g.roundRect(x - 50, -40, 100, 84, 26); g.fillStyle = "rgba(210,235,255,.28)"; g.fill(); g.lineWidth = 17; g.strokeStyle = "#1a1418"; g.stroke(); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(x - 36, -30); g.lineTo(x - 14, -30); g.stroke(); }
    P(g, "M-4 -6Q3 -18 10 -6", null, 14, "#1a1418"); for (const s of [-1, 1]) P(g, `M${s > 0 ? 94 : -88} -14L${s * 122} -20`, null, 12, "#1a1418"); }
  if (o.glasses) { for (const x of [-38, 44]) { g.beginPath(); g.arc(x, 2, 36, 0, 7); g.lineWidth = 7; g.strokeStyle = "#8a5a1c"; g.stroke(); } P(g, "M-3 0Q3 -8 9 0", null, 7, "#8a5a1c"); }
  g.restore();
  { const c = g.createLinearGradient(0, -80, 0, -20); c.addColorStop(0, o.hat ? "rgba(60,26,90,.42)" : "rgba(60,26,90,.2)"); c.addColorStop(1, "rgba(60,26,90,0)"); g.save(); g.clip(new Path2D(HEAD)); g.fillStyle = c; g.fillRect(-130, -120, 260, 110); g.restore(); }
  // ---- hair / hat
  if (o.hat === "bandana") { const c = o.hatCol ?? "#e2453c"; P(g, "M100 -40Q150 -40 178 -4Q140 -6 120 -14Q150 14 152 44Q116 20 100 -14Z", c, 8); P(g, "M-120 -32Q-128 -128 4 -134Q134 -128 120 -32Q2 -74 -120 -32Z", c, 10); for (const [x, y] of [[-70, -74], [-30, -104], [20, -92], [62, -106], [84, -66], [-4, -116]]) E(g, x, y, 8, 8, "#fff2d8"); P(g, "M-92 -58Q-78 -106 -30 -120", null, 10, "rgba(255,255,255,.5)"); for (const x of [-96, -70, -44]) P(g, `M${x} -46Q${x - 14} -24 ${x - 2} -10Q${x + 8} -26 ${x + 16} -50Z`, o.hair?.[0] ?? "#f08a2c", 5); }
  if (o.hat === "tricorn") { const c = o.hatCol ?? "#22335e"; P(g, "M-84 -70Q-80 -150 2 -154Q88 -150 88 -70Z", c, 9); P(g, "M-168 -120Q-120 -60 2 -104Q124 -60 172 -120Q176 -50 92 -52Q2 -78 -88 -52Q-172 -50 -168 -120Z", c, 10); P(g, "M-160 -106Q-112 -52 2 -94Q118 -52 164 -106", null, 8, "#f3c545"); E(g, 2, -88, 13, 13, "#f3c545", 5, true); P(g, "M-60 -120Q-52 -138 -30 -142", null, 8, "rgba(255,255,255,.4)"); }
  if (o.hat === "fox") { const c = o.hatCol ?? "#1f5a48";
    P(g, "M70 -104Q96 -214 176 -226Q214 -216 196 -176Q176 -120 104 -90Z", "#e2453c", 9); P(g, "M96 -104Q126 -170 182 -204M122 -126l34 -8M136 -150l34 -8", null, 4, "rgba(36,23,38,.5)");
    P(g, "M-76 -70Q-92 -168 -44 -176Q4 -158 52 -176Q96 -168 80 -70Z", c, 10); P(g, "M-62 -150Q-66 -120 -60 -104", null, 11, "rgba(255,255,255,.45)");
    P(g, "M-78 -108Q2 -92 82 -108L84 -72Q2 -56 -80 -72Z", "#f3c545", 7); P(g, "M-20 -106h44v38h-44z", "#fff2b8", 6); P(g, "M-6 -94h16v14h-16z", c, 4);
    P(g, "M-196 -78Q-150 -92 -80 -82Q2 -70 84 -82Q156 -92 200 -78Q186 -44 100 -50Q2 -58 -96 -50Q-180 -44 -196 -78Z", c, 10); P(g, "M-178 -70Q-120 -80 -60 -72", null, 6, "rgba(255,255,255,.35)"); }
  if (o.hat === "wide") { const c = o.hatCol ?? "#2a2a33"; P(g, "M-74 -66Q-84 -150 -40 -160Q4 -146 48 -160Q88 -150 78 -66Z", c, 10); P(g, "M-76 -96Q2 -80 80 -96L82 -68Q2 -52 -78 -68Z", "#c9962f", 6); P(g, "M-186 -62Q-120 -100 2 -82Q124 -100 188 -62Q120 -40 2 -50Q-118 -40 -186 -62Z", c, 10); P(g, "M60 -100Q120 -190 168 -150Q140 -130 96 -92Z", "#f3ead2", 7); P(g, "M-56 -140Q-60 -110 -52 -100", null, 9, "rgba(255,255,255,.4)"); }
  if (o.hat === "chaperon") { const c = o.hatCol ?? "#8a1f5c";
    P(g, "M-66 -112C-90 -214 -10 -262 64 -240C132 -216 150 -150 196 -128C204 -108 184 -96 166 -108C122 -130 104 -178 58 -188C34 -180 56 -140 66 -112Z", c, 10); P(g, "M-46 -150Q-46 -208 14 -228", null, 10, "rgba(255,255,255,.42)");
    E(g, 184, -94, 19, 19, "#f3c545", 7, true); P(g, "M172 -90h26", null, 4);
    P(g, "M96 -96Q164 -70 150 20Q146 66 168 104Q122 104 112 56Q104 -10 82 -66Z", c, 9);
    P(g, "M-132 -62C-130 -134 130 -134 132 -62C136 -34 108 -36 96 -48C40 -82 -42 -82 -98 -48C-112 -36 -136 -34 -132 -62Z", c, 10);
    for (const x of [-96, -48, 4, 56]) P(g, `M${x} -106q22 18 34 42`, null, 5, "rgba(36,23,38,.45)"); P(g, "M-104 -86Q-60 -112 -4 -112", null, 9, "rgba(255,255,255,.45)"); }
  if (o.hat === "wimple") { const c = o.hatCol ?? "#2f5a8a"; P(g, "M-136 -48C-150 -150 150 -150 136 -48C100 -96 -100 -96 -136 -48Z", c, 10); for (const x of [-78, -26, 26, 78]) E(g, x, -101 + Math.abs(x) * 0.16, 8, 8, "#f3c545", 4, true); P(g, "M-100 -108Q-50 -132 10 -128", null, 8, "rgba(255,255,255,.45)"); }
  if (o.hat === "tam") { const c = o.hatCol ?? "#27336a";
    P(g, "M-186 -112C-200 -196 -96 -236 20 -232C136 -228 204 -176 188 -112C170 -66 96 -92 2 -94C-94 -92 -166 -68 -186 -112Z", c, 11); P(g, "M-150 -150Q-110 -208 -30 -214", null, 12, "rgba(255,255,255,.42)"); P(g, "M-140 -116Q0 -152 150 -120", null, 4, "rgba(255,255,255,.2)");
    g.beginPath(); g.arc(14, -240, 32, 0, 7); g.fillStyle = "#e2352c"; g.fill(); g.lineWidth = 9; g.strokeStyle = K; g.stroke(); E(g, 4, -251, 9, 7, "rgba(255,255,255,.7)");
    for (const [a, b] of [[-24, -258], [16, -278], [52, -250]]) P(g, `M${14 + (a - 14) * 0.7} ${-240 + (b + 240) * 0.7}L${a} ${b}`, null, 6, "#e2352c");
    P(g, "M-120 -104Q0 -132 122 -104L120 -62Q0 -92 -118 -62Z", "#f2ead8", 8); for (let i = 0; i < 8; i++) { const x = -112 + i * 29, y = -98 + (x * x) / 700; P(g, `M${x} ${y}h14v13h-14zM${x + 14} ${y + 13}h14v13h-14z`, "#c8302c", 0); } }
  if (o.hair && !o.hat && o.hair[1] === "tonsure") { for (const k of [-1, 1]) P(g, `M${k * 112} 20C${k * 140} -50 ${k * 104} -96 ${k * 54} -98Q${k * 72} -70 ${k * 96} -62Q${k * 84} -30 ${k * 112} 20Z`, o.hair[0], 9); }
  if (o.hair && (!o.hat || o.hat === "headset") && o.hair[1] !== "tonsure" && o.hair[1] !== "high") {
    const [c, k] = o.hair;
    if (k === "bun") P(g, "M-38 -128a40 34 0 1 1 78 0Z", c, 9);
    P(g, { sweep: "M-118 8C-128 -90 -60 -140 12 -134C100 -130 132 -70 117 10C110 -36 92 -62 56 -72C10 -56 -50 -60 -86 -68C-102 -46 -110 -24 -118 8Z", spike: "M-116 -10L-138 -64L-102 -74L-106 -128L-58 -112L-28 -160L12 -120L62 -150L72 -104L118 -100L106 -64L134 -40L112 -8C96 -60 60 -72 0 -70C-60 -72 -96 -56 -116 -10Z", bun: "M-118 24C-128 -88 -60 -132 2 -132C76 -132 126 -80 116 24C104 -36 70 -74 4 -80C-60 -74 -100 -36 -118 24Z", wig: "M-124 34C-160 0 -150 -60 -122 -70C-130 -120 -70 -150 -40 -126C-10 -156 40 -150 54 -126C92 -146 134 -110 124 -70C154 -56 160 4 124 34C116 -30 70 -66 4 -84C-60 -66 -108 -30 -124 34Z", curl: "M-118 14C-150 0 -146 -44 -122 -54C-132 -96 -92 -122 -64 -110C-48 -146 6 -148 22 -124C58 -146 96 -122 94 -92C130 -88 142 -44 118 -24C134 -8 128 14 116 14C108 -40 70 -72 4 -74C-64 -72 -104 -40 -118 14Z" }[k as Exclude<typeof k, "tonsure" | "high">], c, 9);
    for (let i = 0; i < 11; i++) { const x = -92 + i * 19; P(g, `M${x} ${-80 - 18 * Math.cos(x / 75)}Q${x * 0.85} -106 ${x * 0.5} -124`, null, 3, "rgba(36,23,38,.4)"); }
    P(g, "M-62 -98Q-30 -120 10 -118", null, 10, "rgba(255,255,255,.6)");
  }

  if (o.hair && !o.hat && o.hair[1] === "high") { // Song topknot: hair cap + a tall bun tied with a cord
    const c = o.hair[0];
    P(g, "M-46 -112C-80 -190 -40 -232 4 -232C48 -232 86 -190 50 -112Z", c, 9); P(g, "M-44 -150Q4 -136 50 -150", null, 12, o.sash ?? "#d8322a");
    P(g, "M-118 24C-128 -88 -60 -132 2 -132C76 -132 126 -80 116 24C104 -36 70 -74 4 -80C-60 -74 -100 -36 -118 24Z", c, 9);
    P(g, "M-62 -98Q-30 -120 10 -118", null, 10, "rgba(255,255,255,.6)");
  }
  if (o.hat === "curlwing") { const c = o.hatCol ?? "#1c1a22", gd = o.sash ?? "#f3c545"; // Huang Huaixin: a futou whose long wings curl UP into spirals
    for (const k of [-1, 1]) {
      P(g, `M${k * 96} -108C${k * 190} -120 ${k * 250} -150 ${k * 262} -214C${k * 272} -262 ${k * 232} -292 ${k * 196} -278C${k * 166} -266 ${k * 172} -230 ${k * 200} -226C${k * 222} -224 ${k * 226} -250 ${k * 210} -254`, null, 30, "#030303");
      P(g, `M${k * 96} -108C${k * 190} -120 ${k * 250} -150 ${k * 262} -214C${k * 272} -262 ${k * 232} -292 ${k * 196} -278C${k * 166} -266 ${k * 172} -230 ${k * 200} -226C${k * 222} -224 ${k * 226} -250 ${k * 210} -254`, null, 16, c);
      E(g, k * 208, -246, 12, 12, gd, 5); }
    P(g, "M-62 -150Q-60 -226 0 -228Q60 -226 62 -150Z", c, 10); P(g, "M-110 -40Q-122 -150 0 -158Q122 -150 110 -40Q0 -76 -110 -40Z", c, 10);
    P(g, "M-104 -64Q0 -96 104 -64", null, 8, gd); E(g, 0, -116, 16, 16, gd, 5);
    P(g, "M-70 -128Q-50 -150 -16 -152", null, 9, "rgba(255,255,255,.35)"); P(g, "M-36 -204Q-22 -218 -2 -218", null, 7, "rgba(255,255,255,.35)"); }
  if (o.hat === "futou") { const c = o.hatCol ?? "#1c1a22"; // official's black hat with long stiff wings
    for (const k of [-1, 1]) { P(g, `M${k * 90} -112L${k * 262} -128L${k * 264} -102L${k * 90} -92Z`, c, 8); E(g, k * 256, -115, 9, 15, "#f3c545", 5); }
    P(g, "M-62 -150Q-60 -222 0 -224Q60 -222 62 -150Z", c, 10); P(g, "M-110 -40Q-122 -150 0 -158Q122 -150 110 -40Q0 -76 -110 -40Z", c, 10);
    P(g, "M-104 -64Q0 -96 104 -64", null, 8, "#f3c545"); P(g, "M-70 -128Q-50 -150 -16 -152", null, 9, "rgba(255,255,255,.35)"); P(g, "M-36 -200Q-22 -214 -2 -214", null, 7, "rgba(255,255,255,.35)"); }
  if (o.hat === "scholar") { const c = o.hatCol ?? "#1d1b24"; // tall square scholar's cap
    P(g, "M-96 -48L-90 -236L90 -236L96 -48Q0 -70 -96 -48Z", c, 10); P(g, "M-90 -236L-60 -262L60 -262L90 -236Z", c, 9);
    P(g, "M-58 -60L-52 -226M58 -60L52 -226", null, 5, "rgba(255,255,255,.22)"); P(g, "M-74 -200Q-70 -140 -72 -90", null, 10, "rgba(255,255,255,.3)"); }
  if (o.hat === "wrap") { const c = o.hatCol ?? "#5a4a3a"; // a worker's head cloth tied in a knot on top
    P(g, "M-118 -30Q-130 -128 4 -134Q134 -128 118 -30Q0 -62 -118 -30Z", c, 10); E(g, 6, -140, 34, 24, c, 8); P(g, "M30 -150Q70 -170 84 -140Q60 -150 40 -136Z", c, 6);
    P(g, "M-84 -80Q-60 -112 -20 -120", null, 9, "rgba(255,255,255,.35)"); }
  if (o.hat === "douli") { const c = o.hatCol ?? "#e6c26a", tas = o.sash ?? "#e0262a"; // Gao Chao: a huge flat conical straw hat with a red tassel
    P(g, "M-236 -40Q-130 -140 -8 -206L8 -206Q130 -140 236 -40Q120 -10 0 -16Q-120 -10 -236 -40Z", c, 11);
    for (let i = 1; i < 5; i++) { const u = i / 5, y = -206 + 166 * u, hw = 236 * u; P(g, `M${-hw} ${y + 4}Q0 ${y + 26 * u} ${hw} ${y + 4}`, null, 4, "rgba(120,80,30,.55)"); }
    for (const x of [-180, -110, -45, 45, 110, 180]) P(g, `M0 -204L${x} ${-40 + Math.abs(x) * 0.05}`, null, 3, "rgba(120,80,30,.4)");
    P(g, "M-220 -42Q0 0 220 -42", null, 7, "#8a5a24"); P(g, "M-176 -66Q-110 -130 -20 -188", null, 14, "rgba(255,255,255,.45)");
    for (const k of [-1, 1]) P(g, `M${k * 112} -20Q${k * 118} 60 ${k * 70} 118`, null, 5, "#8a5a24");
    P(g, "M0 -204Q-14 -232 -30 -254M0 -204Q4 -238 0 -266M0 -204Q16 -232 32 -254", null, 13, tas); E(g, 0, -206, 16, 13, tas, 6, true); }
  if (o.hat === "shako") { const c = o.hatCol ?? "#16141c", pl = o.plume ?? "#f4f0e6"; // tall black cadet shako with brass plate, cords and a plume
    if (o.bent) { P(g, "M8 -238C20 -300 80 -330 130 -318C176 -306 196 -262 186 -214C180 -190 160 -196 164 -220C168 -258 140 -282 104 -282C64 -282 40 -262 30 -232Z", null, 30); P(g, "M8 -238C20 -300 80 -330 130 -318C176 -306 196 -262 186 -214C180 -190 160 -196 164 -220C168 -258 140 -282 104 -282C64 -282 40 -262 30 -232Z", pl, 9); P(g, "M40 -270Q90 -306 150 -290", null, 6, "rgba(255,255,255,.55)"); }
    else { P(g, "M-14 -236C-30 -280 -26 -330 2 -352C30 -330 34 -280 18 -236Z", pl, 9); P(g, "M-2 -250Q-8 -300 2 -336", null, 6, "rgba(255,255,255,.55)"); }
    P(g, "M-88 -60L-98 -244Q2 -262 102 -244L92 -60Q2 -46 -88 -60Z", c, 10);
    P(g, "M-96 -232Q2 -250 100 -232L98 -214Q2 -230 -94 -214Z", "#2c2a36", 6);
    P(g, "M-84 -92Q-20 -150 40 -96Q70 -130 90 -100", null, 7, "#f4f0e6");
    P(g, "M-30 -200L30 -200L34 -150Q2 -126 -32 -150Z", "#f3c545", 6); E(g, 2, -176, 10, 10, "#fff1b8", 4);
    P(g, "M-104 -60Q2 -40 106 -60Q110 -36 70 -30Q2 -22 -66 -30Q-108 -36 -104 -60Z", c, 9);
    P(g, "M-70 -230Q-74 -160 -68 -90", null, 14, "rgba(255,255,255,.28)"); }
  if (o.hat === "bicorne") { const c = o.hatCol ?? "#16141c"; // officer's chapeau worn side to side, gold edge, cockade, a feather crest
    P(g, "M-200 -70Q-160 -110 -100 -130Q-40 -200 2 -206Q44 -200 104 -130Q164 -110 204 -70Q100 -86 2 -80Q-100 -86 -200 -70Z", c, 10);
    P(g, "M-190 -76Q-100 -92 2 -86Q104 -92 194 -76", null, 8, "#f3c545"); E(g, 2, -130, 20, 20, "#2a2a6a", 5); E(g, 2, -130, 9, 9, "#f3c545", 3);
    P(g, "M-60 -190Q2 -232 64 -190Q2 -204 -60 -190Z", "#f4f0e6", 7); P(g, "M-120 -110Q-60 -170 -10 -180", null, 10, "rgba(255,255,255,.3)"); }
  if (o.hat === "nightcap") { const c = o.hatCol ?? "#f4efe6"; // a long white nightcap flopping over, red band and pompom
    P(g, "M-118 -40Q-130 -130 -20 -150Q100 -160 150 -110Q200 -60 210 20Q214 44 196 44Q186 -10 150 -50Q110 -80 118 -40Q0 -70 -118 -40Z", c, 10);
    P(g, "M-118 -44Q0 -76 118 -44L114 -24Q0 -56 -114 -24Z", "#d8322a", 6); E(g, 200, 52, 26, 26, "#d8322a", 7, true);
    P(g, "M-70 -110Q-20 -140 50 -136", null, 10, "rgba(255,255,255,.6)"); }
  if (o.hat === "santa") { const c = o.hatCol ?? "#d8262c"; // Okawara: an OVERSIZED Santa hat, tall cone flopping over to the right, fur band, big pompom
    P(g, "M-124 -44Q-140 -170 -40 -250Q40 -312 150 -300Q220 -284 240 -180Q250 -130 232 -96Q220 -150 200 -200Q150 -252 92 -228Q130 -150 124 -44Q0 -78 -124 -44Z", c, 10);
    P(g, "M-60 -200Q10 -270 120 -278", null, 14, "rgba(255,255,255,.35)");
    P(g, "M-140 -60Q0 -100 142 -60Q150 -30 134 -14Q0 -52 -132 -14Q-152 -30 -140 -60Z", "#fbf6ec", 9);
    for (const x of [-100, -50, 0, 50, 100]) P(g, `M${x - 10} -46q10 -10 20 0`, null, 4, "rgba(170,160,180,.6)");
    E(g, 230, -84, 40, 38, "#fbf6ec", 9); P(g, "M210 -100q14 -12 30 -4", null, 5, "rgba(170,160,180,.6)"); }
  if (o.hat === "beanie") { const c = o.hatCol ?? "#2f5a8a"; // a knit winter beanie with a turned-up band and a small pompom
    P(g, "M-120 -40Q-132 -160 2 -166Q134 -160 122 -40Z", c, 10);
    for (const x of [-80, -40, 0, 40, 80]) P(g, `M${x} -60Q${x * 0.9} -110 ${x * 0.6} -150`, null, 4, "rgba(36,23,38,.3)");
    P(g, "M-126 -64Q0 -90 128 -64L126 -24Q0 -50 -124 -24Z", c, 9); P(g, "M-110 -50Q0 -72 112 -50", null, 5, "rgba(255,255,255,.35)");
    E(g, 2, -170, 24, 22, o.plume ?? "#f4efe6", 7); }
  if (o.hat === "flat") { const c = o.hatCol ?? "#5a5048"; // 1930 worker's flat cap: low tweed crown sloping forward to a short peak
    P(g, "M-124 -36Q-136 -118 -10 -132Q110 -134 128 -60Q150 -40 168 -30Q120 -16 -10 -40Q-80 -34 -124 -36Z", c, 10);
    P(g, "M-96 -70Q-20 -112 80 -96M-100 -52Q0 -84 120 -60", null, 4, "rgba(36,23,38,.35)"); P(g, "M-80 -100Q-40 -122 10 -124", null, 9, "rgba(255,255,255,.35)");
    E(g, -6, -128, 10, 7, c, 5); }
  if (o.hat === "police") { const c = o.hatCol ?? "#1d2650"; // 1930 US police peaked cap: soft crown, black peak, silver badge
    P(g, "M-130 -60Q-150 -150 2 -158Q154 -150 134 -60Q0 -84 -130 -60Z", c, 10);
    P(g, "M-120 -70Q0 -90 124 -70L122 -40Q0 -60 -118 -40Z", "#16141c", 8);
    P(g, "M-110 -44Q20 -64 150 -30Q90 -6 -100 -24Z", "#16141c", 8);
    P(g, "M2 -132l12 18 20 -2-10 18 12 16-20 2-6 20-8-20-20-2 12-16-10-18 20 2z", "#dfe4ea", 5); P(g, "M-60 -130Q-10 -148 40 -144", null, 9, "rgba(255,255,255,.35)"); }
  if (o.hat === "headset") { // switchboard operator: a steel band over the hair, a black ear cup, a horn mouthpiece on a chest-height boom
    P(g, "M-118 20Q-130 -130 2 -136Q132 -130 120 20", null, 22); P(g, "M-118 20Q-130 -130 2 -136Q132 -130 120 20", null, 10, "#9aa2ae");
    E(g, -124, 20, 30, 38, "#1c1a22", 7); E(g, -132, 10, 10, 14, "#4a4a58");
    P(g, "M-112 46Q-80 120 -10 128", null, 14); P(g, "M-112 46Q-80 120 -10 128", null, 6, "#4a4a58");
    P(g, "M-22 112L6 108L14 144L-18 148Z", "#1c1a22", 6); }
  if (o.hat === "bowler" || o.hat === "fedora") { const c = o.hatCol ?? "#2a2630";
    if (o.hat === "bowler") P(g, "M-94 -64C-100 -176 104 -176 98 -64Z", c, 10); else P(g, "M-96 -64L-86 -160Q-40 -176 2 -150Q46 -176 90 -160L100 -64Z", c, 10);
    P(g, "M-96 -96Q2 -84 100 -96L100 -66Q2 -54 -96 -66Z", "#16141c", 6);
    P(g, o.hat === "bowler" ? "M-150 -60Q0 -84 152 -60Q150 -40 0 -46Q-148 -40 -150 -60Z" : "M-170 -50Q-80 -84 2 -70Q86 -84 172 -50Q100 -34 0 -44Q-100 -34 -170 -50Z", c, 9);
    P(g, "M-60 -150Q-40 -164 -10 -164", null, 9, "rgba(255,255,255,.35)"); }
  if (o.hat === "pith") { const c = o.hatCol ?? "#e6d29a"; // coweyes researcher: a tall domed khaki pith helmet, dark band, a wide brim
    P(g, "M-112 -44C-124 -196 128 -196 116 -44Z", c, 10); P(g, "M-114 -62L118 -62L116 -40L-112 -40Z", "#6a4a2a", 7);
    P(g, "M-196 -40Q0 -78 198 -40Q184 -8 0 -20Q-186 -8 -196 -40Z", c, 10); E(g, 2, -170, 16, 10, c, 7);
    P(g, "M-70 -120Q-56 -160 -14 -170", null, 10, "rgba(255,255,255,.5)"); }
  if (o.hat === "turban") { g.save(); g.translate(0, -26); g.scale(1.04, 1); const c = o.hatCol ?? "#f29a2e"; // modhera builder: a wrapped saffron pagdi, layered folds, a teal jewel at the front
    const tg = g.createLinearGradient(-130, -150, 120, -20); tg.addColorStop(0, "#ffd27a"); tg.addColorStop(0.45, c); tg.addColorStop(1, "#b8561e");
    P(g, "M-126 -20C-150 -70 -126 -150 -40 -166C10 -176 70 -172 104 -146C140 -118 146 -60 126 -20Q0 -52 -126 -20Z", tg, 10);
    for (const [d, w] of [["M-130 -40Q-10 -96 128 -54", 8], ["M-124 -76Q0 -132 116 -96", 8], ["M-96 -120Q-10 -162 84 -140", 7], ["M-136 -26Q-40 -70 60 -150", 6]] as [string, number][]) { P(g, d, null, w + 6, "rgba(140,52,20,.55)"); P(g, d, null, w - 3, "rgba(255,226,150,.65)"); }
    P(g, "M-126 -20Q0 -52 126 -20L122 -2Q0 -34 -122 -2Z", c, 8);
    E(g, 6, -58, 17, 15, "#f0c040", 6); E(g, 6, -60, 11, 10, o.jewel ?? "#3ad6c6", 4, true); P(g, "M6 -76L6 -104", null, 7, "#f0c040"); E(g, 6, -110, 8, 10, "#fff4d8", 4); g.restore(); }
  if (o.hat === "mukut") { // King Bhima: a tall gold mukut with points, a red jewel and pearl studs over black hair
    P(g, "M-120 -10C-132 -60 -112 -96 -70 -100L70 -100C112 -96 132 -60 120 -10Q100 -40 60 -44L-60 -44Q-100 -40 -120 -10Z", "#17121a", 9);
    const mg = g.createLinearGradient(-110, -230, 110, -40); mg.addColorStop(0, "#fff0a8"); mg.addColorStop(0.4, "#f2c040"); mg.addColorStop(1, "#a86a14");
    P(g, "M-116 -52L-124 -136L-82 -110L-62 -170L-30 -122L4 -236L38 -122L70 -170L90 -110L130 -136L120 -52Q0 -78 -116 -52Z", mg, 9);
    P(g, "M-118 -58Q0 -84 120 -58L118 -30Q0 -56 -116 -30Z", "#e0a828", 8); for (let x = -96; x <= 96; x += 24) E(g, x, -44 - (1 - (x / 100) ** 2) * 10, 6, 6, "#fff6e0", 3);
    E(g, 4, -120, 20, 24, "#d0283a", 6, true); E(g, -62, -146, 9, 10, "#2a8ad0", 4, true); E(g, 70, -146, 9, 10, "#2a8ad0", 4, true); E(g, 4, -232, 9, 9, "#fff6e0", 4); }
  if (o.hat === "crown") { const c = o.hatCol ?? "#9a1428"; // a Tudor crown: velvet cap, gold band, crosses + fleurs, jewels
    P(g, "M-92 -78C-96 -170 96 -170 92 -78Z", c, 9); P(g, "M-40 -150Q-10 -166 20 -160", null, 8, "rgba(255,255,255,.35)");
    P(g, "M-112 -60L-118 -112L-80 -96L-56 -150L-30 -100L0 -176L30 -100L56 -150L80 -96L118 -112L112 -60Q0 -80 -112 -60Z", "#f0c040", 9);
    P(g, "M-112 -64Q0 -86 112 -64L110 -40Q0 -62 -110 -40Z", "#e0a828", 8);
    for (const [x, y, col] of [[-70, -54, "#c8282e"], [0, -60, "#2a5ab0"], [70, -54, "#2a8a4a"]] as [number, number, string][]) E(g, x, y, 11, 9, col, 5, true);
    for (const [x, y] of [[-56, -150], [0, -176], [56, -150]]) E(g, x, y - 6, 9, 9, "#fff6e0", 5);
    P(g, "M-6 -186h12v-22h-12zM-14 -200h28v8h-28z", "#f0c040", 5); }
  if (o.hat === "babybonnet") { const c = o.hatCol ?? "#fbfaf4"; // a white frilled baby bonnet framing the face, a ribbon tied under the chin
    P(g, "M-150 40C-176 -80 -100 -168 4 -170C110 -168 182 -80 152 40C140 20 132 -10 126 -30C90 -110 -84 -110 -124 -30C-130 -10 -138 20 -150 40Z", c, 10);
    for (let i = 0; i < 13; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 12)), x = -Math.cos(a) * 150, y = -Math.sin(a) * 150 + 26; E(g, x, y, 20, 20, c, 6); }
    P(g, "M-118 -40Q4 -150 120 -40", null, 7, "rgba(150,170,210,.6)"); P(g, "M-90 -120Q-40 -150 10 -152", null, 12, "rgba(255,255,255,.8)");
    for (const s of [-1, 1]) P(g, `M${s * 130} 30Q${s * 110} 100 ${s * 24} 132`, null, 9, "#9ac8f0");
    P(g, "M0 132C-30 104 -64 112 -56 140C-50 162 -20 150 0 134C20 150 50 162 56 140C64 112 30 104 0 132Z", "#9ac8f0", 6); E(g, 0, 134, 11, 10, "#9ac8f0", 5); }
  if (o.hat === "mailcap") { const c = o.hatCol ?? "#4a5a7a"; // a 1930s mail carrier's peaked cap with a brass badge; bitten: a bite missing from the peak
    P(g, "M-104 -56C-110 -150 -60 -172 4 -172C70 -172 116 -150 108 -56Z", c, 10); P(g, "M-104 -74Q4 -94 108 -74L108 -56Q4 -76 -104 -56Z", "#1a1a26", 6);
    E(g, 4, -120, 18, 16, "#f3c545", 5, true);
    const peak = new Path2D("M-110 -58Q4 -84 120 -58Q150 -46 140 -34Q4 -50 -100 -36Q-124 -44 -110 -58Z"); g.fillStyle = "#1a1a26"; g.fill(peak); g.lineWidth = 8; g.strokeStyle = K; g.stroke(peak);
    if (o.bitten) { g.save(); g.globalCompositeOperation = "destination-out"; for (const [x, y, r] of [[70, -40, 22], [96, -36, 20], [120, -40, 18]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore();
      for (const [x, y, r] of [[70, -40, 22], [96, -36, 20], [120, -40, 18]]) { g.beginPath(); g.arc(x, y, r, 0.1, Math.PI - 0.1, true); g.lineWidth = 6; g.strokeStyle = K; g.stroke(); } } }
  if (o.hat === "tudor") { const c = o.hatCol ?? "#1c1a22", pl = o.plume ?? "#f4f0e6"; // a flat Tudor bonnet with a curling feather and a gold brooch
    P(g, "M-70 -104Q-74 -150 4 -152Q80 -150 76 -104Z", c, 9);
    P(g, "M-170 -86Q-140 -118 4 -116Q150 -118 176 -84Q150 -66 4 -70Q-148 -66 -170 -86Z", c, 10);
    P(g, "M60 -112C110 -170 190 -170 214 -120C190 -146 140 -144 96 -104Z", pl, 7); P(g, "M70 -112C120 -156 170 -156 200 -128", null, 4, "rgba(36,23,38,.45)");
    E(g, 56, -100, 13, 13, "#f0c040", 5, true); P(g, "M-120 -96Q-60 -112 -10 -110", null, 8, "rgba(255,255,255,.3)"); }
  const hc = o.hatCol ?? "#1d2650";
  if (o.hat === "peeler" || o.hat === "top") {
    P(g, "M-90 -70L-94 -226Q0 -246 98 -226L94 -70Z", hc, 10); P(g, "M-72 -214L-68 -92", null, 16, "rgba(255,255,255,.42)");
    P(g, "M-90 -108L95 -108L94 -72L-89 -72Z", o.hat === "peeler" ? "#3657c4" : "#d9a441", 7);
    P(g, "M-140 -62Q0 -94 142 -62Q140 -42 0 -50Q-140 -42 -140 -62Z", hc, 9);
    if (o.hat === "peeler") P(g, "M2 -184l10 22 24 2-18 16 6 24-22-12-22 12 6-24-18-16 24-2z", "#f3c545", 5);
  }
  if (o.hat === "cap") { P(g, "M-118 -38Q-132 -130 4 -138Q136 -130 116 -38Q0 -70 -118 -38Z", hc, 10); P(g, "M-90 -54Q-84 -112 -10 -126M-40 -60Q-30 -114 10 -132M56 -58Q50 -108 20 -132", null, 4, "rgba(36,23,38,.4)"); P(g, "M-100 -44Q40 -84 152 -32Q60 -42 -100 -30Z", hc, 8); E(g, 4, -138, 11, 11, hc, 6); P(g, "M-74 -78Q-50 -112 -14 -118", null, 9, "rgba(255,255,255,.4)"); }
  if (o.hat === "bonnet2") { const c = o.hatCol ?? "#f3e6c8", hr = o.hair?.[0] ?? "#6a3a1e";
    for (const k of [-1, 1]) P(g, `M${k * 66} -96C${k * 120} -92 ${k * 136} -40 ${k * 122} 10C${k * 132} 30 ${k * 118} 52 ${k * 100} 44C${k * 108} 20 ${k * 96} 0 ${k * 104} -20C${k * 100} -50 ${k * 86} -70 ${k * 66} -96Z`, hr, 8);
    P(g, "M-122 -50C-124 -120 -64 -140 4 -140C72 -140 126 -120 120 -50C92 -86 50 -98 4 -98C-46 -98 -94 -86 -122 -50Z", c, 9); P(g, "M-96 -86Q2 -112 98 -86", null, 6, "rgba(36,23,38,.3)"); P(g, "M-70 -116Q-30 -130 20 -128", null, 9, "rgba(255,255,255,.55)");
    for (const k of [-1, 1]) { P(g, `M${k * 116} -6Q${k * 100} 80 ${k * 12} 118`, null, 22); P(g, `M${k * 116} -6Q${k * 100} 80 ${k * 12} 118`, null, 12, "#0b7a4e"); }
    for (const k of [-1, 1]) P(g, `M2 120C${k * 30} 96 ${k * 64} 104 ${k * 58} 126C${k * 52} 146 ${k * 24} 138 2 120Z`, "#0b7a4e", 7);
    P(g, "M-4 124L-24 172L-6 166ZM8 124L28 170L10 166Z", "#0b7a4e", 6); E(g, 2, 122, 12, 12, "#0fa56a", 6, true); }
  if (o.hat === "bonnet") { P(g, "M-118 -10C-120 -90 -60 -126 4 -126C72 -126 122 -84 116 -10C96 -70 60 -88 4 -88C-58 -88 -96 -70 -118 -10Z", "#e0a94e", 8); P(g, "M-60 -104Q-20 -120 20 -116", null, 9, "rgba(255,255,255,.5)"); }
  if (o.bow) { // bellmove architect: the OVERSIZED polka-dot bow tie right under the chin, wider than the face
    g.save(); g.translate(0, 150);
    P(g, "M0 0C-44 -50 -170 -66 -180 4C-190 74 -64 58 0 10Z", o.bow, 11); P(g, "M0 0C44 -50 170 -66 180 4C190 74 64 58 0 10Z", o.bow, 11);
    for (const [x, y] of [[-120, -12], [-80, 22], [-140, 30], [120, -12], [80, 22], [140, 30], [-66, -20], [66, -20]]) E(g, x, y, 10, 10, "#fff4c8");
    P(g, "M-150 -30Q-110 -50 -64 -34", null, 9, "rgba(255,255,255,.5)"); E(g, 0, 4, 28, 26, o.bow, 9); g.restore(); }
  if (o.chimp) for (const s of [-1, 1]) { // Gua's big ears stick out through the bonnet
    E(g, s * 172, 10, 52, 58, "#7a4e30", 10); E(g, s * 176, 12, 32, 38, "#e8b49a", 0); P(g, `M${s * 160} -14Q${s * 190} 4 ${s * 166} 34`, null, 6, "rgba(120,60,40,.6)"); }
  // glassy forehead / cheek glints
  if (!o.hat) E2(g, -58, -46, 26, 15, -0.6, 0.3);
  E2(g, -74, 34, 10, 20, 0.3, o.skin ? 0.22 : 0.55);
  g.restore(); polish(g, HEAD_BOX.w, HEAD_BOX.h, 130, 150, 250);
};

/** body card: canvas 620 x 680 units, origin (310, 70) */
export const BODY_BOX = { w: 760, h: 900, ox: 380, oy: 290 };
export type Hand = [number, number];
export type Held = "hanky" | "news" | "law" | "fold" | "papers" | null;
const arm = (g: G, side: number, [hx, hy]: Hand, c: string, wide = false) => {
  const sx = side * 74, sy = 142, mx = (sx + hx) / 2, my = (sy + hy) / 2, dx = hx - sx, dy = hy - sy, l = Math.hypot(dx, dy) || 1, bend = Math.max(12, 120 - l * 0.45) * 1.5;
  const d = `M${sx} ${sy}Q${mx + (dy > -40 ? side : -side * 0.2) * bend * Math.abs(dy / l) + 0} ${my + bend * 0.45 * Math.abs(dx / l)} ${hx} ${hy}`;
  if (THICK) { P(g, d, null, 50); const ag = g.createLinearGradient(sx - 30, 0, sx + 30, 0); ag.addColorStop(0, side < 0 ? "#ffe2c4" : c); ag.addColorStop(1, side < 0 ? c : "#b98a72"); P(g, d, ag, 0); P(g, d, null, 36, c);
    P(g, d, null, 12, "rgba(255,236,210,.45)");
    if (BANDS) for (const u of [0.3, 0.8]) { const bx = (1 - u) * (1 - u) * sx + 2 * u * (1 - u) * (mx + (dy > -40 ? side : -side * 0.2) * bend * Math.abs(dy / l)) + u * u * hx, by = (1 - u) * (1 - u) * sy + 2 * u * (1 - u) * (my + bend * 0.45 * Math.abs(dx / l)) + u * u * hy;
      g.save(); g.translate(bx, by); g.rotate(Math.atan2(hy - sy, hx - sx) + Math.PI / 2); P(g, "M-22 -7L22 -7L22 7L-22 7Z", BANDS, 5); P(g, "M-18 -3L18 -3", null, 3, "rgba(255,250,200,.9)"); g.restore(); } }
  else if (wide) { P(g, d, null, 44); P(g, d, null, 34, c); P(g, `M${hx - (hx - sx) * 0.12} ${hy - (hy - sy) * 0.12}L${hx} ${hy}`, null, 46); P(g, `M${hx - (hx - sx) * 0.12} ${hy - (hy - sy) * 0.12}L${hx} ${hy}`, null, 36, "#f6ecd8"); }
  else { P(g, d, null, 20); P(g, d, null, 10, c); }
  g.save(); g.translate(hx, hy); g.scale(side, 1); P(g, "M-16 -12Q-18 -30 0 -28Q20 -28 20 -6Q20 18 0 18Q-18 16 -16 -12Z", HANDC, 7); P(g, "M-14 -4q-16 -2 -12 -18", null, 7); P(g, "M6 4q8 2 12 -2", null, 4);
  if (BANDAGE && side > 0) { P(g, "M-22 -20Q0 -34 24 -18L26 10Q0 22 -22 12Z", "#fbfbf6", 6); P(g, "M-18 -8L22 -2M-18 4L22 8", null, 4, "rgba(150,150,170,.7)"); }
  g.restore();
};
let HANDC = "#fff8ec", BANDAGE = false, THICK = false, BANDS = "";
export const drawBody = (g: G, o: Look, L: Hand, R: Hand, front: boolean, held: Held) => {
  HANDC = o.hand ?? "#fff8ec"; BANDAGE = !!o.bandage; THICK = o.kind === "dhoti" || o.kind === "rajah"; BANDS = o.bands ?? "";
  g.save(); g.translate(BODY_BOX.ox, BODY_BOX.oy);
  const wide = o.kind === "robe";
  const bare = o.kind === "vestless" || o.kind === "feather" || o.kind === "dhoti" || o.kind === "rajah", armC = bare ? (o.skin ?? "#f6d6b0") : o.c;
  if (!front) { arm(g, -1, L, armC, wide); arm(g, 1, R, armC, wide); }
  const dress = o.kind === "dress", long = dress || o.kind === "feather" || o.kind === "habit" || o.kind === "robe" || o.kind === "nightshirt" || o.kind === "royal" || o.kind === "gown" || o.kind === "labcoat" || o.kind === "dhoti" || o.kind === "rajah";
  const t = (o.kind === "dhoti" || o.kind === "rajah") ? "M-78 100C-96 130 -98 250 -96 320C-104 400 -110 470 -114 528Q0 548 116 528C112 470 106 400 98 320C100 250 98 130 80 100Q0 86 -78 100Z" : long ? "M-66 100C-92 170 -128 420 -134 556Q0 588 136 556C128 420 92 170 66 100Q0 88 -66 100Z" : "M-70 100C-98 158 -104 290 -78 332Q-50 356 0 356Q54 356 80 332C104 290 98 158 70 100Q0 86 -70 100Z";
  P(g, t, o.c, 10); if (o.pat) P(g, t, pattern(g, o.pat), 0);
  if (o.kind === "vest") { P(g, "M-34 98L0 196L36 98Z", "#fffaf0", 6); P(g, "M-12 112L14 112L22 190L2 214L-18 190Z", "#d9a441", 5); for (const y of [240, 276, 312]) E(g, 2, y, 7, 7, "#f3c545", 4, true); P(g, "M22 262q30 14 46 4", null, 4); }
  if (o.kind === "uniform") { for (const y of [140, 180, 220]) E(g, 0, y, 8, 8, "#f3c545", 4, true); P(g, "M-95 256Q0 276 97 256L95 290Q0 310 -93 290Z", "#2a2030", 6); P(g, "M-18 262h36v34h-36z", "#f3c545", 5); P(g, "M-64 150h40v34h-40zM24 150h40v34H24z", null, 4); }
  if (o.kind === "apron") { P(g, "M-52 160Q0 150 54 160L70 336Q0 360 -66 336Z", "#f2e2c4", 6); P(g, "M-30 220h62v44h-62z", "#e6d2ab", 4); P(g, "M-40 100L-30 162M40 100L32 162", null, 6); }
  if (o.kind === "romper") { // baby romper: round frilled collar, three buttons, puffed leg cuffs
    P(g, "M-78 300Q-90 350 -54 360Q-20 362 -4 340Q4 360 40 362Q86 352 80 300", o.c, 8); P(g, "M-70 344Q-40 356 -8 344M8 344Q40 356 74 344", null, 5, "rgba(150,170,210,.7)");
    P(g, "M-62 100Q-70 140 -30 146Q-6 146 0 124Q6 146 30 146Q70 140 62 100Q0 90 -62 100Z", "#fbfaf4", 7); P(g, "M-56 120Q-30 136 -6 126M6 126Q30 136 56 120", null, 4, "#9ac8f0");
    for (const y of [180, 220, 260]) E(g, 0, y, 8, 8, "#9ac8f0", 4); }
  if (o.kind === "labcoat") { // a long white lab coat open over a shirt + dark waistcoat; notched lapels, pockets, pens
    P(g, "M-30 98L0 210L32 98Z", "#f2f0ea", 6); P(g, "M-22 140L0 210L24 140L18 330L-16 330Z", "#4a3a3a", 5);
    P(g, "M-40 96L-6 214L-46 236L-60 150Z", "#ffffff", 7); P(g, "M42 96L8 214L48 236L62 150Z", "#ffffff", 7);
    P(g, "M-96 330h56v50h-56zM42 330h56v50h-56z", null, 6); P(g, "M30 170h40v34h-40z", null, 5); P(g, "M38 150V178M50 146V176M60 152V178", null, 7, "#2a5ad8"); P(g, "M0 214V520", null, 5, "rgba(150,150,170,.6)"); }
  if (o.kind === "postal") { // 1930s mail carrier: grey-blue tunic, brass buttons, a leather mailbag strap across the chest
    for (const y of [150, 196, 242, 288]) E(g, 0, y, 7, 7, "#f3c545", 4, true); P(g, "M-60 96L80 330", null, 26); P(g, "M-60 96L80 330", null, 16, "#8a5a32");
    P(g, "M-64 160h36v30h-36z", "#f3c545", 5); }
  if (o.kind === "kid") P(g, "M-40 96Q0 130 42 96L58 124Q0 160 -54 124Z", "#d8443c", 6);
  if (o.kind === "plain") { P(g, "M-40 96Q0 124 42 96L52 118Q0 150 -48 118Z", "#e8d9b8", 5); for (const y of [180, 226, 272]) E(g, 0, y, 7, 7, "#3a2418", 3); P(g, "M-64 230h40v40h-40z", "#a06a48", 5); P(g, "M-56 238l24 24", null, 3); }
  if (o.kind === "cloak") { P(g, "M-40 100Q0 92 42 100L54 350Q0 360 -52 350Z", "#f2e2c4", 5); for (const y of [186, 222, 258, 294, 328]) E(g, 1, y, 7, 7, "#f3c545", 4, true); P(g, "M-70 100C-104 150 -122 300 -104 366L-50 356Q-34 220 -30 120Z", o.c, 8); P(g, "M70 100C104 150 122 300 106 366L54 356Q36 220 32 120Z", o.c, 8); P(g, "M-30 124Q-34 224 -50 354M32 124Q36 224 54 354", null, 11, "#f3c545"); P(g, "M-72 98Q-60 150 -30 152Q-14 130 2 154Q16 130 34 152Q62 150 74 98Q0 124 -72 98Z", "#fffdf6", 6); P(g, "M-52 122l6 10M-28 134l4 10M52 122l-6 10M30 134l-4 10", null, 4, "rgba(36,23,38,.45)"); P(g, "M-14 300h30v26h-30z", "#f3c545", 6); P(g, "M-52 312H-14M16 312H54", null, 14, "#5a2f1c"); }
  if (o.kind === "tunic") { P(g, "M-42 98L0 150L42 98Q0 90 -42 98Z", "#f2e2c4", 6); P(g, "M0 152V246", null, 6); for (const y of [168, 196, 224]) P(g, `M-14 ${y}L14 ${y + 16}M14 ${y}L-14 ${y + 16}`, null, 4); P(g, "M-90 252Q0 276 90 252L92 288Q0 312 -92 288Z", "#5a2f1c", 6); P(g, "M-20 262h38v36h-38z", "#f3c545", 6); P(g, "M36 290Q26 342 58 344Q90 340 76 290Z", "#7a4a28", 6); P(g, "M-76 324Q0 348 78 324", null, 12, "#6a2a48"); }
  if (o.kind === "habit") { P(g, "M-62 94Q0 190 64 94Q40 128 0 130Q-40 128 -62 94Z", "rgba(0,0,0,.28)", 6); P(g, "M-84 270Q0 292 84 270", null, 13, "#e8d6a8"); P(g, "M-20 282Q-30 350 -22 410M2 284Q4 340 14 384", null, 9, "#e8d6a8"); }
  if (o.kind === "coat") { P(g, "M-70 100C-98 158 -104 290 -84 340L-20 352L-12 110Z", "rgba(0,0,0,.14)", 5); P(g, "M70 100C98 158 104 290 84 340L24 352L14 110Z", "rgba(0,0,0,.14)", 5); P(g, "M-30 94Q0 108 32 94L40 150Q18 138 2 168Q-14 138 -36 150Z", "#fffaf0", 6); for (const y of [196, 236, 276, 316]) E(g, -24, y, 7, 7, "#f3c545", 4, true); P(g, "M30 262q26 10 46 2", null, 4); }

  if (o.kind === "suit") { // a suit: white shirt V, tie, wide lapels (1970s: very wide), two buttons, a pocket square
    const la = o.lapel ?? o.c;
    P(g, "M-34 96L0 210L36 96Q0 108 -34 96Z", "#fbf8f0", 6); if (!o.bow) P(g, "M-10 112L12 112L20 196L0 226L-18 196Z", o.tie ?? "#8a2030", 5);
    if (o.vest) { P(g, "M-30 150L0 236L32 150L44 330Q0 346 -42 330Z", o.vest, 6); for (const y of [262, 290, 318]) E(g, 1, y, 6, 6, "#f3c545", 3, true); }
    P(g, "M-36 94L-74 150L-30 168L-8 216L-2 214L-22 160Z", la, 6); P(g, "M38 94L76 150L32 168L10 216L4 214L24 160Z", la, 6);
    for (const y of [256, 300]) E(g, -2, y, 8, 8, "#2a1a14", 3); P(g, "M40 156h34l-4 14h-28z", "#fbf6ec", 4); P(g, "M-70 280q28 8 50 0M24 280q28 8 50 0", null, 4);
 }
  if (o.kind === "parka") { // a puffy winter parka: quilted bands, zip, hood ring
    P(g, "M-64 92Q0 132 66 92L74 122Q0 168 -72 122Z", o.trim ?? "#e8dccb", 7);
    for (const y of [168, 214, 260, 304]) P(g, `M-86 ${y}Q0 ${y + 16} 88 ${y}`, null, 5, "rgba(36,23,38,.45)");
    P(g, "M2 130V350", null, 6); for (let y = 140; y < 340; y += 14) P(g, `M-4 ${y}h12`, null, 3, "#d8d4c8"); }
  if (o.kind === "robe" || o.kind === "jacket") { // crossed collar (left over right), sash with hanging ends
    const tr = o.trim ?? "#f2e6cc", sa = o.sash ?? "#3a2a2a", yb = o.kind === "robe" ? 262 : 250;
    P(g, "M-46 98L40 232L66 216L-18 96Z", tr, 6); P(g, "M44 98L-6 168L10 182L62 104Z", tr, 6);
    P(g, `M-84 ${yb}Q0 ${yb + 22} 86 ${yb}L84 ${yb + 36}Q0 ${yb + 58} -82 ${yb + 36}Z`, sa, 6);
    P(g, `M-22 ${yb + 40}L-34 ${yb + 150}L-10 ${yb + 150}L2 ${yb + 44}Z`, sa, 5); P(g, `M10 ${yb + 42}L24 ${yb + 130}L44 ${yb + 126}L28 ${yb + 38}Z`, sa, 5);
    if (o.kind === "robe") { P(g, "M40 232Q56 380 70 548", null, 5, "rgba(36,23,38,.45)"); P(g, "M-110 520Q0 548 112 520", null, 9, tr); }
    else P(g, "M-76 322Q0 344 80 322", null, 9, tr);
  }
  if (o.kind === "vestless") { // sleeveless open jacket over a bare chest, rope belt, rolled trousers band
    const sk = o.skin ?? "#f6d6b0";
    P(g, "M-30 100Q0 96 30 100L40 330Q0 340 -40 330Z", sk, 6); P(g, "M-14 150Q0 160 14 150M-18 200Q0 206 18 200", null, 4, "rgba(150,80,40,.5)");
    P(g, "M-36 98L-30 336", null, 8, o.trim ?? "#1a1a1a"); P(g, "M36 98L30 336", null, 8, o.trim ?? "#1a1a1a");
    P(g, "M-90 262Q0 284 90 262L88 290Q0 312 -88 290Z", o.sash ?? "#c8a060", 6); P(g, "M10 288Q4 330 16 352M22 288Q28 326 40 344", null, 8, o.sash ?? "#c8a060");
  }
  if (o.kind === "coatee" || o.kind === "officer") { // 1826: cadet grey coatee (three rows of brass buttons, black braid) / officer's blue coat
    const tr = o.trim ?? (o.kind === "officer" ? "#f3c545" : "#1c1a22");
    P(g, "M-56 96Q0 116 58 96L62 124Q0 146 -60 124Z", tr, 6);
    if (o.kind === "coatee") for (const x of [-34, 0, 34]) for (const y of [150, 190, 230, 270, 310]) { P(g, `M${x - 14} ${y}h28`, null, 5, "#1c1a22"); E(g, x, y, 8, 8, "#f3c545", 4, true); }
    else { P(g, "M-6 124L-6 340", null, 6); for (const y of [150, 196, 242, 288]) { E(g, -26, y, 8, 8, "#f3c545", 4, true); E(g, 22, y, 8, 8, "#f3c545", 4, true); } P(g, "M-92 260Q0 282 94 260L92 290Q0 310 -90 290Z", "#e8e2d2", 6); P(g, "M-16 268h32v28h-32z", "#f3c545", 5); }
    if (o.epaulettes) for (const k of [-1, 1]) { P(g, `M${k * 44} 98Q${k * 96} 86 ${k * 112} 118Q${k * 70} 132 ${k * 44} 118Z`, "#f3c545", 6); for (let i = 0; i < 5; i++) P(g, `M${k * (60 + i * 12)} 124L${k * (60 + i * 12)} 150`, null, 6, "#f3c545"); }
  }
  if (o.kind === "nightshirt") { P(g, "M-40 98L0 150L40 98", null, 6); P(g, "M-104 520Q0 548 106 520", null, 8, "#c8c0b4"); }
  if (o.kind === "doublet") { // Tudor doublet: puffed + slashed shoulders, slashed chest, gold buttons, belt, peplum, trunk hose
    const tr = o.trim ?? "#f2e6cc";
    P(g, "M-74 330Q-96 360 -86 420Q-40 446 0 430Q40 446 86 420Q96 360 74 330Z", o.c, 8); for (const x of [-56, -26, 26, 56]) P(g, `M${x} 340Q${x * 1.1} 380 ${x} 428`, null, 9, tr);
    P(g, "M-82 300Q0 322 84 300L96 352Q0 380 -94 352Z", o.c, 8);
    for (const x of [-46, -22, 24, 48]) P(g, `M${x} 150Q${x - 4} 200 ${x} 262`, null, 9, tr);
    for (const y of [150, 186, 222, 258]) E(g, 1, y, 7, 7, "#f3c545", 4, true);
    P(g, "M-84 290Q0 310 86 290L86 306Q0 326 -84 306Z", "#3a2418", 5); P(g, "M-12 290h24v22h-24z", "#f3c545", 4);
    for (const k of [-1, 1]) { P(g, `M${k * 50} 104Q${k * 132} 96 ${k * 124} 168Q${k * 100} 184 ${k * 60} 160Z`, o.c, 8); for (const d of [0, 1, 2]) P(g, `M${k * (70 + d * 18)} 112L${k * (66 + d * 18)} 166`, null, 7, tr); } }
  if (o.kind === "royal") { // a king's long robe: gold front band, ermine cape, a heavy gold chain with a jewel
    P(g, "M-22 110L-30 556L30 556L22 110Z", o.trim ?? "#e8b030", 7); for (const y of [200, 300, 400, 500]) E(g, 0, y, 8, 8, "#c8282e", 4, true);
    P(g, "M-98 104Q-130 180 -110 236Q-60 220 0 236Q60 220 110 236Q130 180 98 104Q0 84 -98 104Z", "#fbf8f0", 9);
    for (const [x, y] of [[-80, 140], [-50, 196], [-14, 160], [20, 200], [56, 150], [86, 196], [-96, 206], [40, 120], [-40, 120]]) P(g, `M${x} ${y}l0 14M${x - 5} ${y + 3}l5 -4 5 4`, null, 5, "#141018");
    P(g, "M-74 150Q0 250 76 150", null, 14, "#f0c040"); P(g, "M-74 150Q0 250 76 150", null, 5, "rgba(120,70,10,.6)"); E(g, 1, 204, 20, 24, "#c8282e", 6, true); }
  if (o.kind === "tabard") { // a herald's tabard: quartered red / blue, gold beasts (simple), short sleeves
    const t2 = "M-74 104L-84 360L84 360L74 104Q0 90 -74 104Z"; P(g, t2, "#c8282e", 9);
    g.save(); g.clip(new Path2D(t2)); g.fillStyle = "#2a4aa0"; g.fillRect(0, 90, 100, 136); g.fillRect(-100, 226, 100, 140); g.restore(); P(g, t2, null, 9);
    for (const [x, y] of [[-40, 170], [40, 290]]) { P(g, `M${x - 24} ${y + 14}Q${x - 20} ${y - 18} ${x + 4} ${y - 16}Q${x + 22} ${y - 30} ${x + 26} ${y - 8}Q${x + 14} ${y + 2} ${x + 20} ${y + 16}Z`, "#f0c040", 5); }
    for (const [x, y] of [[40, 170], [-40, 290]]) { P(g, `M${x - 18} ${y + 16}L${x} ${y - 24}L${x + 18} ${y + 16}Z`, "#f0c040", 5); } }
  if (o.kind === "gown") { // a physician's long dark gown, fur-trimmed front + collar
    P(g, "M-30 100L-40 556L-10 556L-6 120Z", "#8a6a4a", 6); P(g, "M30 100L40 556L10 556L6 120Z", "#8a6a4a", 6);
    P(g, "M-80 100Q-60 150 -28 156L-6 112M80 100Q60 150 28 156L6 112", null, 22, "#8a6a4a"); P(g, "M-80 100Q-60 150 -28 156M80 100Q60 150 28 156", null, 6); }
  if (o.kind === "dhoti" || o.kind === "rajah") { // modhera: bare chest (builder) or a red top (king), a sash across, a gold waistband, a long pleated dhoti
    const sk = o.skin ?? "#e8b896", king = o.kind === "rajah";
    const tg = g.createLinearGradient(-100, 0, 100, 0); tg.addColorStop(0, "#ffe0c0"); tg.addColorStop(0.35, sk); tg.addColorStop(1, "#a8705a");
    g.save(); g.clip(new Path2D(t)); g.fillStyle = king ? o.c : tg; g.fillRect(-160, 80, 320, 260);
    if (!king) { P(g, "M-40 150Q-20 166 -4 156M8 156Q26 166 44 150", null, 5, "rgba(150,80,60,.45)"); E(g, 2, 250, 5, 6, "rgba(150,80,60,.5)"); }
    else { P(g, "M-60 100Q0 140 62 100", null, 12, "#f2c040"); for (const y of [170, 220]) P(g, `M-90 ${y}Q0 ${y + 16} 90 ${y}`, null, 5, "rgba(255,200,120,.45)"); }
    const lg = g.createLinearGradient(-130, 0, 130, 0), lc = o.lower ?? "#fbfaf4"; lg.addColorStop(0, "#ffffff"); lg.addColorStop(0.4, lc); lg.addColorStop(1, king ? "#d8981c" : "#d6d4e6");
    g.fillStyle = lg; g.fillRect(-160, 306, 320, 280);
    for (const x of [-50, -18, 14, 44]) P(g, `M${x} 330Q${x * 1.15 + 4} 440 ${x * 1.3} 530`, null, 6, king ? "rgba(150,90,10,.5)" : "rgba(150,150,190,.6)");
    P(g, "M-20 330Q-10 450 -26 530L16 530Q6 450 12 330Z", king ? "rgba(255,240,160,.5)" : "rgba(255,255,255,.7)", 0);
    g.restore();
    P(g, "M-96 296Q0 320 98 296L100 330Q0 354 -98 330Z", "#f2c040", 7); for (const x of [-60, -20, 20, 60]) E(g, x, 320, 6, 6, "#d0283a", 3);
    const sa = o.sash ?? "#6aa8e8"; P(g, "M58 98L94 116L-48 312L-86 300Z", sa, 7); P(g, "M66 112L-62 296", null, 6, "rgba(255,255,255,.4)");
    if (o.bands) { P(g, "M-46 96Q0 116 48 96", null, 10, o.bands); }
  }
  if (o.kind === "feather") { // Juana Maria: a long dress of greenish cormorant feathers, rows of overlapping scallops, iridescent green-black
    g.save(); g.clip(new Path2D(t));
    for (let row = 0; row < 15; row++) { const y = 96 + row * 32, n = 9 + Math.floor(row / 3), w = 300 / n;
      for (let i = -1; i <= n; i++) { const x = -150 + (i + (row % 2) * 0.5) * w, hue = (((row * 7 + i * 13) % 5) + 5) % 5;
        const gr2 = g.createLinearGradient(x, y, x + w, y + 46); gr2.addColorStop(0, ["#3fae7a", "#2a9a86", "#4cb86a", "#2f8f9a", "#58c27c"][hue]); gr2.addColorStop(0.55, "#1f5e48"); gr2.addColorStop(1, "#0f2a26");
        P(g, `M${x} ${y}Q${x} ${y + 44} ${x + w / 2} ${y + 50}Q${x + w} ${y + 44} ${x + w} ${y}Z`, gr2, 3.5, "rgba(14,30,26,.85)");
        P(g, `M${x + w / 2} ${y + 6}L${x + w / 2} ${y + 40}`, null, 2.5, "rgba(190,255,220,.45)"); } }
    g.restore(); P(g, t, null, 10);
    P(g, "M-60 100Q0 124 62 100", null, 9, "#5a3a26"); // sinew neck tie
  }
  if (o.scarf) { const c = o.scarf; P(g, "M-64 92Q0 128 66 92L68 128Q0 162 -66 128Z", c, 7); P(g, "M30 120Q60 200 44 290L86 284Q96 196 60 116Z", c, 7); P(g, "M52 270L48 300M66 268L66 298M80 266L84 294", null, 5); P(g, "M-40 112Q0 132 40 112", null, 5, "rgba(255,255,255,.4)"); }
  if (dress) { P(g, "M-74 100Q0 170 76 100L92 170Q0 236 -90 170Z", o.trim ?? "#fbf4e6", 7); P(g, "M-60 330Q0 350 62 330L110 556Q0 580 -108 556Z", "#fff3e0", 6); }
  const a = g.createLinearGradient(-110, 0, 110, 0); a.addColorStop(0, "rgba(255,255,255,.34)"); a.addColorStop(0.3, "rgba(255,255,255,0)"); a.addColorStop(0.6, "rgba(58,32,128,0)"); a.addColorStop(1, "rgba(58,32,128,.45)"); P(g, t, a, 0);
  P(g, "M-74 150Q-90 230 -74 306", null, 13, "rgba(255,255,255,.5)");
  { const c = g.createLinearGradient(0, 92, 0, 150); c.addColorStop(0, "rgba(40,16,80,.5)"); c.addColorStop(1, "rgba(40,16,80,0)"); g.save(); g.clip(new Path2D(t)); g.fillStyle = c; g.fillRect(-120, 88, 240, 70); g.restore(); }
  E2(g, -52, 168, 16, 40, 0.16, 0.2); E2(g, 60, 300, 16, 30, -0.2, 0.16);
  if (o.towel) { // the Groom's towel, always over his left shoulder: a white linen panel with stripes + fringe
    const tw = "M-118 96Q-80 84 -44 100L-40 330Q-74 340 -108 328Z"; P(g, tw, "#fbf8f0", 8);
    for (const y of [272, 292]) P(g, `M-108 ${y}Q-76 ${y + 8} -42 ${y}`, null, 8, o.towel);
    for (let x = -104; x < -44; x += 10) P(g, `M${x} 330l-2 22`, null, 4); P(g, "M-104 120Q-100 200 -102 300", null, 6, "rgba(160,150,170,.45)"); }
  if (o.ruff) { const r = o.ruff, rx = 116 * r, ry = 40 * r, cy = 176 + 10 * r; // a pleated ruff round the neck (the chin sits on it)
    g.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2, k = i % 2 ? 1 : 0.9; g.lineTo(Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); } g.closePath();
    g.fillStyle = "#fbf8f0"; g.fill(); g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = K; g.stroke();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; P(g, `M${Math.cos(a) * rx * 0.35} ${cy + Math.sin(a) * ry * 0.35}L${Math.cos(a) * rx * 0.88} ${cy + Math.sin(a) * ry * 0.88}`, null, 4, "rgba(120,110,150,.55)"); }
    E2(g, -rx * 0.4, cy - ry * 0.2, rx * 0.3, ry * 0.3, 0, 0.5); }
  if (held) {
    const cx = (L[0] + R[0]) / 2, cy = (L[1] + R[1]) / 2, w = Math.max(60, (R[0] - L[0]) / 2);
    g.save(); g.translate(cx, cy);
    const col = held === "news" || held === "papers" ? "#ece4d2" : held === "law" ? "#f0dfb8" : "#fff6e0";
    P(g, `M${-w} -14Q${-w / 2} -24 0 -14T${w} -16L${w - 2} 112Q${w / 2} 124 0 112T${-w + 2} 114Z`, col, 7);
    const T = (s: string, y: number, z: number, c: string) => { g.fillStyle = c; g.font = `900 ${z}px Georgia, serif`; g.textAlign = "center"; g.fillText(s, 0, y, w * 1.8); };
    if (held === "hanky") { T("POLITICAL", 22, 26, "#c0353a"); T("HANDKERCHIEF", 42, 18, "#c0353a"); }
    if (held === "news" || held === "papers") T("THE NEWS", 26, 28, K);
    if (held === "law") { T("THE LAW", 24, 26, K); T("PAPER", 48, 28, "#c0353a"); }
    if (held === "fold") { P(g, `M0 -14V112M${-w} 48H${w}`, null, 3, "#b9a98c"); T("POLITICAL", 24, 22, "#c0353a"); }
    else for (let i = 0; i < 3; i++) P(g, `M${-w + 16} ${62 + i * 15}H${w - 16}`, null, 4, "#887a80");
    g.restore();
  }
  if (front) { arm(g, -1, L, armC, wide); arm(g, 1, R, armC, wide); }
  g.restore(); polish(g, BODY_BOX.w, BODY_BOX.h, 235, 180, 230, THICK ? 0.3 : 0.62);
};

/** leg card: canvas 140 x 280 units, hip at (60, 20) */
export const LEG_BOX = { w: 140, h: 280, ox: 60, oy: 20 };
export const drawLeg = (g: G, bend: number) => {
  g.save(); g.translate(LEG_BOX.ox, LEG_BOX.oy);
  P(g, `M0 0Q${10 + bend * 30} 110 0 ${212 - Math.abs(bend) * 16}`, null, 18);
  const y = 226 - Math.abs(bend) * 16; P(g, `M-18 ${y}Q-16 ${y - 22} 6 ${y - 18}Q40 ${y - 18} 44 ${y}Z`, "#6a4530", 7); P(g, `M-4 ${y - 12}q10 -4 20 0`, null, 6, "rgba(255,255,255,.75)"); P(g, `M-3 10Q${4 + bend * 30} 110 -3 ${190}`, null, 4, "rgba(150,120,220,.55)");
  g.restore();
};
