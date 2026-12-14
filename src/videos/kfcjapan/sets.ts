// The places of "Why Japan Eats KFC on Christmas", built procedurally (Batch-merged pieces, painted canvas textures, two-tone
// shading). No model kits, no real logos or lettering on signs (neon = abstract squiggles, the shop says CHICKEN).
//   street - shopping street in winter: asphalt + snowy pavements, two rows of buildings (lit windows, abstract neon boards, bulb
//            garlands), street lamps; the small chicken shop (striped awning, CHICKEN sign, takeaway window with a lit interior,
//            glass door, a pedestal for the Santa-hat chicken statue); today's PHONE ORDERS board (posed by world.ts)
//   shop   - the 1970 shop inside: chequered floor, tiled walls, menu board, red counter with buckets and a till, the fryer
//            (steel, golden oil, two baskets), a small Christmas tree, the front window + door onto the snowy night
//   market - supermarket aisle: shelves stocked with boxes and tins, one bay empty with TURKEY labels, strip lights
//   home   - living room: tatami, shoji back wall with a night window, plaster side walls with a scroll, the kotatsu (quilt + top),
//            cushions, a 1970s TV on legs (screen painted by world.ts), a lamp; dinner things (posed by world.ts)
//   office - office by day: carpet, window wall over the city, desk, the pie chart board on an easel (slice posed by world.ts)
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { makeBucket, drawMascotFace } from "./bucket";
import { SET_AT, SetName, V3, FAC_N, FAC_S, SHOP_X0, SHOP_X1, WIN, DOOR, CTR_Y, CTR_Z, FRY, KOT_Y, TV, PIE } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const glowTex = (t: THREE.Texture, k = 1.6) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) });
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile);
const rect = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};
/** a ceiling plane facing down */
const CEIL = new Set<THREE.Material>();
const ceil = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => { const g = rect(x0, x1, z0, z1, y, tile); g.rotateX(Math.PI); g.translate(0, 2 * y, (z0 + z1)); return g; };
/** a vertical plane facing +z (yaw 0) of w x h centred at (x, y, z) */
const card = (w: number, h: number, x: number, y: number, z: number, ry = 0) => { const g = new THREE.PlaneGeometry(w, h); g.applyMatrix4(mtx(x, y, z, ry)); return g; };
const KK = "#241726";
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = KK, lw = 10, maxW?: number) => {
  g.font = `900 ${size}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y, maxW); } g.fillStyle = fill; g.fillText(s, x, y, maxW);
};

// ---------------- painted textures ----------------
const asphaltHD = () => ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#4a4a5c"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 220; k++) { g.fillStyle = jit(r, "#56566a", 0.1, 6, 0.1); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; for (let k = 0; k < 60; k++) { g.fillStyle = "rgba(230,236,250,.55)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 90, 6 + r() * 14, (r() - 0.5) * 0.3, 0, 7); g.fill(); }
});
const snowHD = () => ctex("snowHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e8eef8"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, k % 3 ? "#dfe6f4" : "#f6f8fc", 0.04, 6, 0.1); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 90, 10 + r() * 30, (r() - 0.5) * 0.4, 0, 7); g.fill(); }
  for (let k = 0; k < 120; k++) { g.strokeStyle = "rgba(160,176,214,.45)"; g.lineWidth = 3; const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 8, x + 60 + r() * 40, y); g.stroke(); }
  for (let k = 0; k < 120; k++) { g.fillStyle = "rgba(150,140,150,.35)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 8, 14, r() * 3, 0, 7); g.fill(); } // footprints
});
/** a building facade: wall colour, a grid of windows (dark; world-lit ones are separate glow quads), sills */
const facadeTex = (key: string, base: string, cols: number, rows: number) => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  for (let k = 0; k < 60; k++) { g.fillStyle = jit(r, base, 0.08, 5, 0.1); g.globalAlpha = 0.5; g.fillRect(r() * 512, r() * 1024, 40 + r() * 80, 8 + r() * 20); }
  g.globalAlpha = 1; const cw = 512 / cols, rh = 1024 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = i * cw + cw * 0.2, y = j * rh + rh * 0.22;
    g.fillStyle = "#2a2a44"; g.fillRect(x, y, cw * 0.6, rh * 0.5); g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(x, y, cw * 0.6, rh * 0.5);
    g.fillStyle = "rgba(240,244,255,.9)"; g.fillRect(x - 6, y + rh * 0.5, cw * 0.6 + 12, 8); }
});
/** an abstract neon board: dark panel, glowing rim, glyph-like squiggles that are NOT any real script */
const neonTex = (key: string, col: string, w = 128, h = 512) => ctex(key, w, h, (g, r) => {
  g.fillStyle = "#1a1626"; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = "round";
  g.strokeStyle = col; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  const n = Math.floor(h / w); for (let i = 0; i < n; i++) { const cx = w / 2, cy = (i + 0.5) * (h / n), s = w * 0.3; g.lineWidth = 9; g.strokeStyle = col;
    const kind = Math.floor(r() * 4);
    g.beginPath();
    if (kind === 0) { g.arc(cx, cy, s * 0.8, 0.3, 5.6); }
    else if (kind === 1) { g.moveTo(cx - s, cy - s * 0.4); g.bezierCurveTo(cx - s * 0.3, cy - s * 1.2, cx + s * 0.3, cy + s * 1.2, cx + s, cy + s * 0.4); }
    else if (kind === 2) { g.ellipse(cx, cy, s * 0.9, s * 0.5, 0.4, 0, 7); g.moveTo(cx + s * 0.25, cy); g.arc(cx, cy, s * 0.25, 0, 7); }
    else { g.moveTo(cx - s, cy); for (let k = 1; k <= 6; k++) g.lineTo(cx - s + (k * 2 * s) / 6, cy + (k % 2 ? -s * 0.5 : s * 0.5)); }
    g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(cx + s * 0.7, cy - s * 0.7, 6, 0, 7); g.fill(); }
});
const shopSignTex = () => ctex("shopSign", 1024, 256, (g) => {
  g.fillStyle = "#fbf4e6"; g.fillRect(0, 0, 1024, 256); g.lineWidth = 16; g.strokeStyle = "#d4242a"; g.strokeRect(14, 14, 996, 228);
  drawMascotFace(g, 130, 140, 150); drawMascotFace(g, 894, 140, 150);
  txt(g, "CHICKEN", 512, 134, 150, "#d4242a", KK, 14, 640);
});
const awningTex = () => ctex("awning", 512, 128, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#fbf4e6" : "#d4242a"; g.fillRect(i * 32, 0, 33, 128); } g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(0, 100, 512, 28); });
const phoneBoardTex = () => ctex("phoneBoard", 512, 640, (g) => {
  g.fillStyle = "#1c3a2e"; g.fillRect(0, 0, 512, 640); g.lineWidth = 18; g.strokeStyle = "#c8a060"; g.strokeRect(9, 9, 494, 622);
  // a phone handset icon
  g.save(); g.translate(256, 170); g.fillStyle = "#fbf4e6"; g.strokeStyle = KK; g.lineWidth = 8; const p = new Path2D("M-110 -20Q-110 -70 -60 -70L60 -70Q110 -70 110 -20L80 0L40 -10L40 -36L-40 -36L-40 -10L-80 0Z"); g.fill(p); g.stroke(p);
  g.beginPath(); g.roundRect(-70, -6, 140, 90, 20); g.fill(); g.stroke(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(-34 + i * 34, 16 + j * 24, 8, 0, 7); g.fillStyle = KK; g.fill(); } g.restore();
  txt(g, "PHONE", 256, 340, 92, "#fbf4e6", KK, 10, 440); txt(g, "ORDERS", 256, 438, 92, "#fbf4e6", KK, 10, 440);
  txt(g, "RESERVE FOR", 256, 530, 48, "#ffd27a", KK, 8, 440); txt(g, "CHRISTMAS", 256, 586, 48, "#ffd27a", KK, 8, 440);
});
const menuTex = () => ctex("menuBoard", 1024, 384, (g) => {
  g.fillStyle = "#2a1e1a"; g.fillRect(0, 0, 1024, 384); g.lineWidth = 14; g.strokeStyle = "#d4242a"; g.strokeRect(7, 7, 1010, 370);
  txt(g, "MENU", 512, 62, 64, "#fbf4e6", KK, 8);
  const bucket = (x: number, y: number, s: number) => { g.save(); g.translate(x, y); g.scale(s, s); for (let i = -3; i < 3; i++) { g.fillStyle = i % 2 ? "#fbf4e6" : "#d4242a"; g.beginPath(); g.moveTo(i * 18, -50); g.lineTo(i * 18 + 18, -50); g.lineTo(i * 14 + 14, 50); g.lineTo(i * 14, 50); g.fill(); }
    g.lineWidth = 6; g.strokeStyle = KK; g.beginPath(); g.moveTo(-54, -50); g.lineTo(54, -50); g.lineTo(42, 50); g.lineTo(-42, 50); g.closePath(); g.stroke();
    for (const [dx, r] of [[-30, 22], [0, 28], [30, 22]]) { g.beginPath(); g.arc(dx, -52, r, Math.PI, 0); g.fillStyle = "#c97f2a"; g.fill(); g.stroke(); } g.restore(); };
  const leg = (x: number, y: number) => { g.save(); g.translate(x, y); g.rotate(-0.6); g.fillStyle = "#c97f2a"; g.strokeStyle = KK; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 40, 28, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#f4ead6"; g.fillRect(36, -7, 40, 14); g.strokeRect(36, -7, 40, 14); g.restore(); };
  bucket(200, 230, 1.3); leg(480, 230); leg(540, 260); bucket(800, 230, 1.0);
});
const tilesHD = (key: string, a: string, b: string, n = 8) => ctex(key, 512, 512, (g, r) => { const s = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = jit(r, (i + j) % 2 ? a : b, 0.04, 3, 0.05); g.fillRect(i * s, j * s, s, s); } g.strokeStyle = "rgba(40,30,40,.25)"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); } });
const tatamiHD = () => ctex("tatami", 512, 512, (g, r) => {
  g.fillStyle = "#c8c088"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) { g.fillStyle = jit(r, "#d2ca92", 0.05, 4, 0.1); g.fillRect(0, y, 512, 3); }
  g.fillStyle = "#2e3a2a"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 490, 512, 22); g.fillRect(0, 0, 14, 512); g.fillRect(498, 0, 14, 512);
});
const shojiHD = () => ctex("shoji", 512, 1024, (g) => {
  g.fillStyle = "#f6f0e0"; g.fillRect(0, 0, 512, 1024); g.strokeStyle = "#6a4a30"; g.lineWidth = 14;
  for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
  for (let y = 0; y <= 1024; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.lineWidth = 26; g.strokeRect(0, 0, 512, 1024);
});
const plasterHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 90; k++) { g.fillStyle = jit(r, base, 0.05, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
const quiltHD = () => ctex("kotatsuQuilt", 512, 512, (g, r) => {
  g.fillStyle = "#b8402e"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 40; k++) { const x = r() * 512, y = r() * 512; g.fillStyle = ["#f0c050", "#f4ead6", "#6a8a4a"][k % 3]; for (let p = 0; p < 5; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.26) * 14, y + Math.sin(p * 1.26) * 14, 10, 6, p * 1.26, 0, 7); g.fill(); } g.fillStyle = "#f0c050"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});
const nightWinTex = () => ctex("nightWindow", 256, 256, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#1a2450"); gr.addColorStop(1, "#4a5a96"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 6; k++) { g.fillStyle = "#2a2a44"; const x = r() * 256, w = 30 + r() * 50, h = 60 + r() * 120; g.fillRect(x, 256 - h, w, h); g.fillStyle = "#ffd27a"; for (let j = 0; j < 4; j++) g.fillRect(x + 6 + (j % 2) * 14, 256 - h + 10 + j * 20, 8, 10); }
  g.fillStyle = "#eef2fa"; g.fillRect(0, 236, 256, 20); for (let k = 0; k < 70; k++) { g.beginPath(); g.arc(r() * 256, r() * 236, 2 + r() * 3, 0, 7); g.fill(); }
});
const cityDayTex = () => ctex("cityDay", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#7aa6e0"); gr.addColorStop(1, "#dce6f0"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 26; k++) { const x = r() * 1024, w = 50 + r() * 90, h = 120 + r() * 300; g.fillStyle = jit(r, "#a8b4c8", 0.12, 8, 0.1); g.fillRect(x, 512 - h, w, h); g.strokeStyle = "rgba(36,23,38,.5)"; g.lineWidth = 4; g.strokeRect(x, 512 - h, w, h);
    g.fillStyle = "rgba(60,80,120,.5)"; for (let yy = 512 - h + 14; yy < 500; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 18) g.fillRect(xx, yy, 9, 11); }
  g.fillStyle = "#eef2fa"; for (let k = 0; k < 40; k++) g.fillRect(r() * 1024, 500, 60, 12);
});
const pieBoardTex = () => ctex("pieBoard2", 768, 1024, (g) => {
  g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 768, 1024); g.lineWidth = 18; g.strokeStyle = KK; g.strokeRect(9, 9, 750, 1006);
  txt(g, "A WHOLE YEAR", 384, 92, 82, "#2c4a8c", KK, 0, 700); txt(g, "OF SALES", 384, 182, 82, "#2c4a8c", KK, 0, 700);
});
const pctTex = () => ctex("pct5", 512, 256, (g) => { txt(g, "5%", 256, 128, 210, "#d4242a", KK, 18); });
const turkeyLabel = () => ctex("turkeyLabel", 512, 96, (g) => { g.fillStyle = "#fff6b8"; g.fillRect(0, 0, 512, 96); g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(4, 4, 504, 88); txt(g, "TURKEY", 256, 50, 66, "#d4242a", KK, 0); });
const priceLabel = () => ctex("priceLabel", 256, 48, (g) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 256, 48); g.fillStyle = "#d4242a"; g.fillRect(0, 0, 40, 48); g.fillStyle = "#3a3a4a"; g.fillRect(60, 18, 120, 12); });
const scrollTex = () => ctex("scroll", 128, 512, (g) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 128, 512); g.strokeStyle = "#3a5a3a"; g.lineWidth = 10; g.beginPath(); g.moveTo(20, 400); g.bezierCurveTo(40, 300, 90, 280, 100, 160); g.stroke(); g.fillStyle = "#d4242a"; g.beginPath(); g.arc(64, 110, 26, 0, 7); g.fill(); });

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** street: today's things (phone board), lamp heads + neon for flicker */
  modernSt: THREE.Group; lamps: THREE.Mesh[]; neon: THREE.Mesh[];
  /** home: the TV screen, the 1970 tea things, today's dinner (bucket, cake, plates) */
  tvScreen: THREE.Mesh; tea70: THREE.Group; dinner: THREE.Group;
  /** office: the 5 % slice + its label (slid out by world.ts) */
  slice: THREE.Group; pct: THREE.Mesh;
  /** shop: the oil surface (shimmer) */
  oil: THREE.Mesh;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [], neon: THREE.Mesh[] = [];
  let modernSt!: THREE.Group;
  const M = {
    asphalt: lamb({ map: asphaltHD() }), snow: lamb({ map: snowHD() }), kerb: lamb({ color: "#9a98a8" }),
    steel: phong({ color: "#b8bcc8", shininess: 60, specular: "#ffffff" }), steelDark: phong({ color: "#6a6e7a", shininess: 30 }),
    red: lamb({ color: "#d4242a" }), cream: lamb({ color: "#fbf4e6" }), wood: lamb({ color: "#8a5a36" }), woodDark: lamb({ color: "#4a2e1e" }), woodLight: lamb({ color: "#c8925a" }),
    black: lamb({ color: "#22202a" }), pine: lamb({ color: "#2a6a3e" }), pineDark: lamb({ color: "#1e4a30" }),
    awning: lamb({ map: awningTex(), side: THREE.DoubleSide }), sign: lamb({ map: shopSignTex() }),
    glass: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.05, 0.7) }), dark: new THREE.MeshBasicMaterial({ color: "#0c0a12" }),
  };
  const winGlow = glow(2.0, 1.4, 0.7), winCool = glow(1.0, 1.2, 1.6), bulbs = [glow(2.6, 0.6, 0.5), glow(2.4, 2.0, 0.6), glow(0.6, 2.2, 0.9), glow(0.8, 1.2, 2.6)];
  const NEON = ["#ff4fa0", "#4fe8ff", "#ffe04f", "#7dff6a", "#ff8a3a", "#b88aff"];

  // ===================== street =====================
  {
    const G = groups.street, b = new Batch(), X0 = -70, X1 = 34;
    b.add(rect(X0, X1, -4, 4, -0.12, 8), M.asphalt);
    b.add(rect(X0, X1, FAC_N, -4, 0, 5), M.snow); b.add(rect(X0, X1, 4, FAC_S, 0, 5), M.snow);
    b.add(bx(X0, -0.12, -4.15, X1, 0.02, -3.95), M.kerb); b.add(bx(X0, -0.12, 3.95, X1, 0.02, 4.15), M.kerb);
    // snow banks along the kerbs
    for (let x = X0 + 2; x < X1; x += 2.6) for (const z of [-3.7, 3.7]) b.add(new THREE.SphereGeometry(1, 10, 6), M.snow, mtx(x + Math.sin(x) * 0.6, 0, z, x, [0.9 + 0.3 * Math.sin(x * 1.3), 0.22, 0.28]));
    // the two rows of buildings
    const fac = [facadeTex("facA", "#c8a890", 3, 6), facadeTex("facB", "#9aa4b8", 3, 6), facadeTex("facC", "#d8c8a8", 2, 6), facadeTex("facD", "#a89098", 3, 6)].map((t) => lamb({ map: t }));
    const row = (side: 1 | -1) => {
      const zF = side < 0 ? FAC_N : FAC_S; let x = X0, i = 0;
      while (x < X1) {
        const w = 5 + ((i * 37) % 4), h = 7 + ((i * 53) % 9);
        if (side < 0 && x < SHOP_X1 && x + w > SHOP_X0) { x = SHOP_X1; i++; continue; }
        const x1 = Math.min(X1, x + w), d = 8, m = fac[i % 4];
        const g = bx(x, 0, zF, x1, h, zF + side * d); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (x1 - x) / 6, uv.getY(k) * h / 12);
        b.add(g, m);
        // lit windows (glow quads just in front of the facade) and a ground-floor shop window
        for (let r2 = 1; r2 < Math.floor(h / 2); r2++) for (let c = 0; c < 3; c++) if ((i * 7 + r2 * 3 + c) % 3 !== 0) {
          const wx = x + (x1 - x) * (0.2 + c * 0.3), wy = r2 * 2 + 0.7; if (wx > x1 - 0.6) continue;
          b.add(card(0.8, 0.9, wx, wy, zF - side * 0.02, side < 0 ? 0 : Math.PI), (r2 + c) % 2 ? winGlow : winCool);
        }
        b.add(card(Math.min(3, x1 - x - 1), 1.6, (x + x1) / 2, 1.3, zF - side * 0.02, side < 0 ? 0 : Math.PI), winGlow);
        // a vertical neon board on every other building, a horizontal one on the others
        const col = NEON[i % NEON.length];
        const nm = glowTex(neonTex(`neon${i % 6}_${side}`, col, 128, 512), 1.8);
        const nb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.0, 0.2), [M.black, M.black, M.black, M.black, nm, nm]); nb.position.set(x + 0.7, 4.4, zF - side * 0.55); nb.rotation.y = side < 0 ? 0 : Math.PI; nb.rotation.y += side * 0.0; G.add(nb); neon.push(nb);
        if (i % 2) { const hm = glowTex(neonTex(`neonH${i % 6}`, NEON[(i + 3) % 6], 512, 128), 1.7); b.add(card(2.4, 0.6, (x + x1) / 2 + 0.6, 2.75, zF - side * 0.05, side < 0 ? 0 : Math.PI), hm); }
        x = x1; i++;
      }
    };
    row(-1); row(1);
    // street lamps along both kerbs
    for (let x = X0 + 3; x < X1; x += 12) for (const z of [-4.5, 4.5]) { if (z < 0 && x > -12 && x < 8) continue;
      b.add(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), M.black, mtx(x, 2.3, z));
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), M.black, mtx(x, 4.55, z + (z < 0 ? 0.45 : -0.45), 0, [1, 1, 1], Math.PI / 2));
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), glow(2.6, 2.1, 1.4)); head.position.set(x, 4.45, z + (z < 0 ? 0.9 : -0.9)); head.layers.set(NOINK); G.add(head); lamps.push(head);
    }
    // ---- the chicken shop ----
    const s = new Batch(), sh = 4.6, wallM = lamb({ map: rep(plasterHD("shopWall", "#f4ead6"), 2, 2) });
    s.add(bx(SHOP_X0, 0, FAC_N, WIN.x0, sh, FAC_N - 6), wallM);                    // left of the window
    s.add(bx(WIN.x1, 0, FAC_N, DOOR.x0, sh, FAC_N - 6), wallM);                    // between window and door
    s.add(bx(DOOR.x1, 0, FAC_N, SHOP_X1, sh, FAC_N - 6), wallM);                    // right of the door
    s.add(bx(WIN.x0, 0, FAC_N, WIN.x1, WIN.y0, FAC_N - 0.3), M.red);              // red base under the window
    s.add(bx(WIN.x0, WIN.y1, FAC_N, DOOR.x1, sh, FAC_N - 0.3), wallM);            // lintel over window + door
    s.add(bx(WIN.x0 - 0.05, WIN.y0 - 0.06, FAC_N + 0.25, WIN.x1 + 0.05, WIN.y0 + 0.02, FAC_N - 0.7), M.steel); // the takeaway sill
    s.add(bx(SHOP_X0, 0, FAC_N + 0.01, SHOP_X1, 0.6, FAC_N - 0.05), M.red);
    // lit interior behind the window and the door
    s.add(bx(WIN.x0, 0, FAC_N - 3.0, DOOR.x1, 3, FAC_N - 3.1), glow(1.5, 1.15, 0.8));
    s.add(rect(WIN.x0, DOOR.x1, FAC_N - 3, FAC_N, 0.01, 1), lamb({ map: tilesHD("shopFloor", "#d4242a", "#fbf4e6", 8) }));
    s.add(bx(WIN.x0, 2.6, FAC_N - 3, DOOR.x1, 2.7, FAC_N), wallM);
    s.add(bx(WIN.x0 + 0.2, 0, FAC_N - 2.0, WIN.x1 - 0.2, 0.95, FAC_N - 1.4), M.red);  // inner counter
    s.add(card(2.4, 0.9, (WIN.x0 + WIN.x1) / 2, 2.0, FAC_N - 2.98), glowTex(menuTex(), 1.4));
    // the door: a glass panel in a red frame
    s.add(card(DOOR.x1 - DOOR.x0 - 0.16, DOOR.y1 - 0.12, (DOOR.x0 + DOOR.x1) / 2, DOOR.y1 / 2, FAC_N - 0.12), M.glass);
    for (const x of [DOOR.x0, DOOR.x1]) s.add(bx(x - 0.06, 0, FAC_N - 0.05, x + 0.06, DOOR.y1, FAC_N - 0.18), M.red);
    s.add(bx(DOOR.x0, DOOR.y1 - 0.06, FAC_N - 0.05, DOOR.x1, DOOR.y1 + 0.06, FAC_N - 0.18), M.red);
    // the awning: a slanted striped sheet over window and door, with a scalloped valance
    { const g = new THREE.PlaneGeometry(SHOP_X1 - SHOP_X0 - 0.4, 1.4); g.rotateX(-Math.PI / 2 + 0.55); g.translate(0, 2.95, FAC_N + 0.62); s.add(g, M.awning);
      for (let x = SHOP_X0 + 0.3; x < SHOP_X1 - 0.3; x += 0.4) s.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12, 1, false, 0, Math.PI), Math.round((x - SHOP_X0) / 0.4) % 2 ? M.cream : M.red, mtx(x + 0.2, 2.6, FAC_N + 1.21, Math.PI / 2, [1, 1, 1], Math.PI / 2)); }
    // the CHICKEN sign over the awning
    s.add(bx(SHOP_X0 + 0.2, 3.45, FAC_N + 0.05, SHOP_X1 - 0.2, 4.45, FAC_N + 0.2), M.red);
    s.add(card(SHOP_X1 - SHOP_X0 - 0.6, 0.86, 0, 3.95, FAC_N + 0.21), glowTex(shopSignTex(), 1.25));
    // bulb garland along the awning edge
    for (let k = 0, x = SHOP_X0 + 0.25; x < SHOP_X1 - 0.2; x += 0.3, k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bulbs[k % 4]); m.position.set(x, 2.52 - 0.05 * Math.sin((x - SHOP_X0) * 3.3), FAC_N + 1.25); m.layers.set(NOINK); G.add(m); }
    // the statue's pedestal by the door
    s.add(new THREE.CylinderGeometry(0.32, 0.36, 0.35, 16), M.red, mtx(2.75, 0.175, -7.25)); s.add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), M.cream, mtx(2.75, 0.37, -7.25));
    s.build(G); b.build(G);
    // ---- today only: the PHONE ORDERS A-board and a stack of buckets on the sill ----
    const mo = new THREE.Group(), mb = new Batch();
    { const bx0 = 3.9, bz = -5.3; mb.add(card(0.8, 1.0, bx0, 0.72, bz, -0.2), lamb({ map: phoneBoardTex() }));
      mb.add(bx(bx0 - 0.45, 0, bz - 0.1, bx0 - 0.41, 1.25, bz - 0.02), M.woodDark); mb.add(bx(bx0 + 0.41, 0, bz + 0.05, bx0 + 0.45, 1.25, bz + 0.12), M.woodDark);
      mb.add(bx(bx0 - 0.4, 0.15, bz - 0.5, bx0 + 0.4, 1.18, bz - 0.4), M.woodDark); }
    mb.build(mo); G.add(mo);
    for (const x of [-2.1, -1.75]) { const k = makeBucket(); k.position.set(x, WIN.y0 + 0.16, FAC_N + 0.08); k.rotation.y = 0.3; k.scale.setScalar(0.9); mo.add(k); }
    modernSt = mo;
  }

  // ===================== shop (1970, inside) =====================
  {
    const G = groups.shop, b = new Batch(), x0 = -3.5, x1 = 3.5, z0 = -3.5, z1 = 3.3, h = 3.0;
    const wall = lamb({ map: rep(tilesHD("wallTiles", "#f6efe0", "#ece2cc", 6), 3, 2) }), upper = lamb({ map: rep(plasterHD("shopUpper", "#f4e2c4"), 2, 1) });
    b.add(rect(x0, x1, z0, z1, 0, 3), lamb({ map: tilesHD("shopFloorIn", "#d4242a", "#fbf4e6", 8) }));
    b.add(bx(x0, 0, z0 - 0.2, x1, 1.6, z0), wall); b.add(bx(x0, 1.6, z0 - 0.2, x1, h, z0), upper);
    b.add(bx(x0 - 0.2, 0, z0, x0, h, z1), upper); b.add(bx(x1, 0, z0, x1 + 0.2, h, z1), upper);
    { const cm = lamb({ color: "#fbf4e6" }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm); }
    // the front wall: window (night outside) + door
    b.add(bx(x0, 0, z1, -0.4, 0.9, z1 + 0.2), M.red); b.add(bx(x0, 2.3, z1, x1, h, z1 + 0.2), upper); b.add(bx(1.4, 0, z1, x1, 2.3, z1 + 0.2), upper); b.add(bx(-0.4, 0, z1, 0.3, 2.3, z1 + 0.2), upper);
    b.add(card(-0.4 - x0 - 0.2, 1.4, (x0 - 0.4) / 2, 1.6, z1 + 0.15, Math.PI), glowTex(nightWinTex(), 1.2));
    b.add(card(1.1, 2.3, 0.85, 1.15, z1 + 0.15, Math.PI), glowTex(nightWinTex(), 1.0));
    // the menu board
    b.add(card(3.4, 1.27, -0.6, 2.25, z0 + 0.02), glowTex(menuTex(), 1.25));
    // the counter: red front with a cream stripe, steel top
    b.add(bx(-2.7, 0, CTR_Z - 0.35, 2.0, CTR_Y - 0.05, CTR_Z + 0.35), M.red); b.add(bx(-2.7, 0.55, CTR_Z + 0.351, 2.0, 0.7, CTR_Z + 0.36), M.cream);
    b.add(bx(-2.75, CTR_Y - 0.05, CTR_Z - 0.4, 2.05, CTR_Y, CTR_Z + 0.4), M.steel);
    // the till
    b.add(bx(1.2, CTR_Y, CTR_Z - 0.25, 1.75, CTR_Y + 0.3, CTR_Z + 0.2), M.steelDark); b.add(bx(1.25, CTR_Y + 0.3, CTR_Z - 0.25, 1.7, CTR_Y + 0.42, CTR_Z - 0.05), M.black);
    // the fryer: steel body, golden oil, two baskets with handles, a hood
    { const { x, z, y } = FRY; b.add(bx(x - 0.6, 0, z - 0.4, x + 0.6, y, z + 0.4), M.steel); b.add(bx(x - 0.62, y - 0.02, z - 0.42, x + 0.62, y + 0.05, z + 0.42), M.steelDark);
      for (const dx of [-0.28, 0.28]) { b.add(bx(x + dx - 0.22, y - 0.05, z - 0.25, x + dx + 0.22, y + 0.12, z + 0.25), lamb({ color: "#8a8e9a", wireframe: false })); b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), M.black, mtx(x + dx, y + 0.22, z + 0.4, 0, [1, 1, 1], -1.0)); }
      b.add(bx(x - 0.7, 2.2, z - 0.5, x + 0.7, 2.5, z + 0.45), M.steel); }
    // the small Christmas tree in the corner (tiers, a star, baubles)
    { const tx = 2.65, tz = -0.2; b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 8), M.woodDark, mtx(tx, 0.2, tz)); b.add(new THREE.CylinderGeometry(0.22, 0.26, 0.25, 12), M.red, mtx(tx, 0.12, tz));
      for (const [y, r, hh2] of [[0.55, 0.6, 0.6], [0.95, 0.46, 0.55], [1.3, 0.32, 0.5]]) b.add(new THREE.ConeGeometry(r, hh2, 14), M.pine, mtx(tx, y, tz));
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), glow(2.6, 2.1, 0.6)); star.position.set(tx, 1.62, tz); star.layers.set(NOINK); G.add(star); lamps.push(star);
      for (let k = 0; k < 12; k++) { const a = k * 2.4, y = 0.45 + (k % 4) * 0.25, r = 0.5 - (k % 4) * 0.1; const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bulbs[k % 4]); m.position.set(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r); m.layers.set(NOINK); G.add(m); } }
    // ceiling lamps
    for (const x of [-1.8, 0, 1.8]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), glow(2.2, 1.9, 1.4)); m.position.set(x, h - 0.05, 0.3); G.add(m); }
    // a poster of the barrel on the side wall
    b.add(card(0.9, 1.2, x1 - 0.02, 1.7, -1.6, -Math.PI / 2), lamb({ map: ctex("barrelPoster", 256, 340, (g) => { g.fillStyle = "#2c6a3e"; g.fillRect(0, 0, 256, 340); drawMascotFace(g, 128, 130, 140); txt(g, "PARTY", 128, 250, 46, "#fbf4e6", KK, 6); txt(g, "BARREL", 128, 300, 46, "#ffd27a", KK, 6); }) }));
    b.build(G);
    for (const [x, z] of [[-2.2, CTR_Z], [-1.85, CTR_Z + 0.1], [0.6, CTR_Z]] as [number, number][]) { const k = makeBucket(); k.position.set(x, CTR_Y + 0.14, z); k.rotation.y = 0.2; G.add(k); }
  }
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.05, 0.35) }));
  oil.position.set(FRY.x, FRY.y + 0.03, FRY.z); oil.layers.set(NOINK); groups.shop.add(oil);

  // ===================== market =====================
  {
    const G = groups.market, b = new Batch(), z0 = -8, z1 = 6;
    b.add(rect(-4, 4, z0, z1, 0, 2), lamb({ map: tilesHD("marketFloor", "#e8e4dc", "#d0ccc4", 4) }));
    b.add(bx(-4, 0, z0 - 0.2, 4, 3.4, z0), lamb({ map: rep(plasterHD("marketWall", "#e8d8b8"), 2, 1) }));
    { const cm = lamb({ color: "#e8e4dc" }); CEIL.add(cm); b.add(ceil(-4, 4, z0, z1 + 4, 3.4, 2), cm); } for (const sx of [-1, 1]) b.add(bx(sx * 2.6, 0, z0, sx * 2.8, 3.4, z1 + 4), lamb({ map: rep(plasterHD("marketWall", "#e8d8b8"), 2, 1) }));
    b.add(card(3.0, 0.7, 0, 2.7, z0 + 0.02), lamb({ map: ctex("marketBanner", 512, 128, (g) => { g.fillStyle = "#2c6a3e"; g.fillRect(0, 0, 512, 128); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#d4242a" : "#ffd27a"; g.beginPath(); g.arc(40 + k * 62, 64, 18, 0, 7); g.fill(); } }) }));
    for (let z = z0 + 1; z < z1; z += 2.5) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 1.8), glow(2.0, 2.1, 2.2)); m.position.set(0, 3.3, z); G.add(m); }
    const boxCols = ["#d4242a", "#2c4a8c", "#f0c050", "#3a8a4e", "#e8822a", "#7a4a9a", "#f4ead6", "#4ab0c8"];
    const boxMats = boxCols.map((c) => lamb({ color: c })), price = lamb({ map: priceLabel() }), tl = lamb({ map: turkeyLabel() });
    const shelfM = lamb({ color: "#c8ccd4" }), back = lamb({ color: "#9aa0b0" });
    for (const side of [-1, 1]) {
      const xs = side * 1.35, face = -side; // shelf front faces the aisle
      b.add(bx(xs + side * 0.56, 0, z0 + 0.5, xs + side * 0.6, 2.0, z1 - 1), back);
      for (const y of [0.12, 0.6, 1.08, 1.56]) {
        b.add(bx(xs, y, z0 + 0.5, xs + side * 0.6, y + 0.04, z1 - 1), shelfM);
        for (let z = z0 + 0.6; z < z1 - 1.2; z += 0.32) {
          const empty = side < 0 && z > -1.5 && z < 0.7;
          if (empty) continue;
          const k = Math.abs(Math.floor(z * 7 + y * 13 + side * 5)) % boxCols.length, hgt = 0.26 + ((k * 3) % 4) * 0.04;
          if (k % 3 === 0) b.add(new THREE.CylinderGeometry(0.11, 0.11, hgt, 12), boxMats[k], mtx(xs + side * 0.2, y + 0.04 + hgt / 2, z + 0.15));
          else b.add(bx(xs + side * 0.06, y + 0.04, z, xs + side * 0.45, y + 0.04 + hgt, z + 0.28), boxMats[k]);
        }
        // price strips along the shelf edge; TURKEY labels on the empty bay
        b.add(card(z1 - z0 - 1.5, 0.05, xs - side * 0.01, y + 0.02, (z0 + z1) / 2 - 0.25, face > 0 ? Math.PI / 2 : -Math.PI / 2), price);
        if (side < 0) b.add(card(0.62, 0.12, xs + 0.02, y + 0.06, -0.4, Math.PI / 2), tl);
      }
      b.add(bx(xs, 2.0, z0 + 0.5, xs + side * 0.6, 2.06, z1 - 1), shelfM);
    }
    // a hanging TURKEY sign over the empty bay
    b.add(card(0.9, 0.24, -1.25, 2.35, -0.4, Math.PI / 2), tl);
    b.add(new THREE.CylinderGeometry(0.006, 0.006, 1.0, 4), M.black, mtx(-1.25, 2.95, -0.7)); b.add(new THREE.CylinderGeometry(0.006, 0.006, 1.0, 4), M.black, mtx(-1.25, 2.95, -0.1));
    b.build(G);
  }

  // ===================== home =====================
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.25, 1.25) }));
  const tea70 = new THREE.Group(), dinner = new THREE.Group();
  {
    const G = groups.home, b = new Batch(), x0 = -4, x1 = 4, z0 = -4, z1 = 3.5, h = 2.6;
    b.add(rect(x0, x1, z0, z1, 0, 1.8), lamb({ map: tatamiHD() }));
    const shoji = lamb({ map: shojiHD() }), plaster = lamb({ map: rep(plasterHD("homeWall", "#e6d6b8"), 2, 1) });
    b.add(card(3.0, 2.2, -2.2, 1.1, z0), shoji); b.add(card(2.0, 2.2, 2.9, 1.1, z0), shoji);
    b.add(card(1.8, 1.3, 0.55, 1.35, z0 - 0.02), glowTex(nightWinTex(), 1.1)); b.add(bx(-0.35, 0, z0 - 0.1, 1.45, 0.7, z0), plaster); b.add(bx(-0.35, 2.0, z0 - 0.1, 1.45, h, z0), plaster);
    for (const x of [-0.35, 1.45]) b.add(bx(x - 0.06, 0, z0 - 0.08, x + 0.06, h, z0 + 0.04), M.woodDark);
    b.add(bx(x0, 2.2, z0 - 0.1, x1, h, z0), plaster);
    b.add(bx(x0 - 0.2, 0, z0, x0, h, z1), plaster); b.add(bx(x1, 0, z0, x1 + 0.2, h, z1), plaster);
    { const cm = lamb({ color: "#c8925a" }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm); } b.add(bx(x0, 2.2, z0, x1, 2.28, z0 + 0.1), M.woodDark);
    b.add(card(0.55, 1.5, x0 + 0.02, 1.3, -1.0, Math.PI / 2), lamb({ map: scrollTex() }));
    // the kotatsu: quilt skirt + wooden top
    b.add(bx(-0.75, 0, -0.6, 0.75, KOT_Y - 0.04, 0.6), lamb({ map: quiltHD() }));
    b.add(bx(-0.66, KOT_Y - 0.04, -0.52, 0.66, KOT_Y, 0.52), M.woodLight);
    for (const [x, z] of [[-1.05, -0.1], [0, -0.95], [1.05, -0.1], [0.2, 0.95]] as [number, number][]) b.add(bx(x - 0.32, 0, z - 0.32, x + 0.32, 0.09, z + 0.32), lamb({ color: "#6a4a8a" }));
    // the 1970s TV: wooden cabinet on splayed legs, grey bezel, two knobs
    { const T = new Batch(), tg = new THREE.Group();
      T.add(bx(-0.48, 0.32, -0.32, 0.48, 1.06, 0.32), M.wood); T.add(bx(-0.4, 0.4, 0.32, 0.22, 0.98, 0.34), M.steelDark);
      for (const y of [0.85, 0.65]) T.add(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), M.cream, mtx(0.34, y, 0.34, 0, [1, 1, 1], Math.PI / 2));
      for (const [x, z] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]]) T.add(new THREE.CylinderGeometry(0.025, 0.02, 0.34, 6), M.woodDark, mtx(x * 1.05, 0.16, z * 1.05, 0, [1, 1, 1], z * 0.3, -x * 0.3));
      T.add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), M.steel, mtx(-0.2, 1.3, 0, 0, [1, 1, 1], 0, 0.5)); T.add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), M.steel, mtx(0.1, 1.3, 0, 0, [1, 1, 1], 0, -0.5));
      T.build(tg); tvScreen.position.set(-0.09, 0.69, 0.345); tvScreen.layers.set(NOINK); tg.add(tvScreen);
      tg.position.set(TV.x, 0, TV.z); tg.rotation.y = TV.yaw; G.add(tg); }
    // a paper floor lamp
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), M.woodDark, mtx(-3.2, 0.6, -3.2)); const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.5, 14), glow(2.0, 1.6, 1.0)); lp.position.set(-3.2, 1.4, -3.2); G.add(lp);
    b.build(G);
    // 1970: a teapot and cups on the kotatsu
    { const tb = new Batch(); tb.add(new THREE.SphereGeometry(0.11, 14, 10), lamb({ color: "#6a8a6a" }), mtx(0, KOT_Y + 0.1, 0, 0, [1, 0.85, 1]));
      for (const [x, z] of [[-0.3, 0.2], [0.3, 0.15], [0.0, -0.3]]) tb.add(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 10), M.cream, mtx(x, KOT_Y + 0.04, z));
      tb.build(tea70); G.add(tea70); }
    // today: the bucket, the strawberry shortcake, plates and glasses
    { const db = new Batch();
      for (const [x, z] of [[-0.45, 0.0], [0.0, -0.32], [0.45, 0.0], [0.12, 0.32]]) db.add(new THREE.CylinderGeometry(0.12, 0.1, 0.02, 16), M.cream, mtx(x, KOT_Y + 0.01, z));
      db.add(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 24), lamb({ color: "#fbf8f0" }), mtx(0.3, KOT_Y + 0.09, 0.12)); // the cake
      db.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), M.steel, mtx(0.3, KOT_Y + 0.01, 0.12));
      db.add(new THREE.CylinderGeometry(0.171, 0.171, 0.03, 24), lamb({ color: "#f2c8c0" }), mtx(0.3, KOT_Y + 0.08, 0.12));
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; db.add(new THREE.SphereGeometry(0.03, 8, 6), lamb({ color: "#fffaf2" }), mtx(0.3 + Math.cos(a) * 0.12, KOT_Y + 0.17, 0.12 + Math.sin(a) * 0.12, 0, [1, 0.8, 1]));
        db.add(new THREE.ConeGeometry(0.028, 0.05, 8), lamb({ color: "#e0262a" }), mtx(0.3 + Math.cos(a + 0.4) * 0.12, KOT_Y + 0.2, 0.12 + Math.sin(a + 0.4) * 0.12, 0, [1, 1, 1], Math.PI)); }
      db.add(new THREE.ConeGeometry(0.035, 0.06, 8), lamb({ color: "#e0262a" }), mtx(0.3, KOT_Y + 0.2, 0.12, 0, [1, 1, 1], Math.PI));
      for (const [x, z] of [[-0.55, -0.3], [0.55, -0.3]]) db.add(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 10), lamb({ color: "#f0b040", transparent: false }), mtx(x, KOT_Y + 0.06, z));
      db.build(dinner);
      const bk = makeBucket(); bk.position.set(-0.22, KOT_Y + 0.14, -0.05); bk.rotation.y = 0.35; dinner.add(bk); G.add(dinner); }
  }

  // ===================== office =====================
  const slice = new THREE.Group();
  const pct = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.32), new THREE.MeshBasicMaterial({ map: pctTex(), transparent: true, alphaTest: 0.3 }));
  {
    const G = groups.office, b = new Batch(), x0 = -4, x1 = 4, z0 = -3.2, z1 = 3, h = 3;
    b.add(rect(x0, x1, z0, z1, 0, 2), lamb({ map: rep(plasterHD("carpet", "#5a6a8a"), 1, 1) }));
    const wall = lamb({ map: rep(plasterHD("officeWall", "#e8e4dc"), 2, 1) });
    b.add(card(8, 2.4, 0, 1.5, z0 - 0.05), glowTex(cityDayTex(), 1.15));
    for (let x = x0; x <= x1; x += 1.6) b.add(bx(x - 0.05, 0, z0 - 0.02, x + 0.05, h, z0 + 0.06), M.steelDark);
    b.add(bx(x0, 0, z0 - 0.1, x1, 0.3, z0 + 0.05), wall); b.add(bx(x0, 2.7, z0 - 0.1, x1, h, z0 + 0.05), wall);
    b.add(bx(x0 - 0.2, 0, z0, x0, h, z1), wall); b.add(bx(x1, 0, z0, x1 + 0.2, h, z1), wall);
    // the easel + board
    const BY = PIE.y + 0.08, BW = 1.5, BH = 2.0;
    b.add(card(BW, BH, PIE.x, BY, PIE.z - 0.04), lamb({ map: pieBoardTex() }));
    b.add(bx(PIE.x - BW / 2 - 0.05, BY - BH / 2 - 0.05, PIE.z - 0.1, PIE.x + BW / 2 + 0.05, BY + BH / 2 + 0.05, PIE.z - 0.06), M.woodDark);
    for (const dx of [-0.55, 0.55]) b.add(new THREE.CylinderGeometry(0.03, 0.03, 3.0, 6), M.woodDark, mtx(PIE.x + dx, 1.35, PIE.z - 0.2, 0, [1, 1, 1], 0.1));
    b.add(bx(PIE.x - BW / 2, BY - BH / 2 - 0.1, PIE.z - 0.05, PIE.x + BW / 2, BY - BH / 2 - 0.04, PIE.z + 0.1), M.woodDark);
    // the big part of the pie (95 %): a cream disc wedge
    const R = PIE.r, tilt = (g: THREE.BufferGeometry) => { g.rotateX(Math.PI / 2); return g; };
    const big = tilt(new THREE.CylinderGeometry(R, R, 0.07, 64, 1, false, 0.05 * Math.PI * 2 + Math.PI / 2, 0.95 * Math.PI * 2)); big.translate(PIE.x, PIE.y, PIE.z + 0.04);
    b.add(big, lamb({ color: "#9aa8c8" }));
    // desk + plant
    b.add(bx(1.8, 0, -1.6, 3.6, 0.75, -0.6), M.woodDark); b.add(bx(1.9, 0.75, -1.5, 2.6, 1.15, -1.0), M.black);
    b.add(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 12), M.red, mtx(-3.2, 0.2, -2.5)); for (let k = 0; k < 6; k++) b.add(new THREE.ConeGeometry(0.12, 0.7, 6), M.pine, mtx(-3.2 + Math.cos(k) * 0.1, 0.7, -2.5 + Math.sin(k) * 0.1, k, [1, 1, 1], Math.cos(k) * 0.3, Math.sin(k) * 0.3));
    b.build(G);
    // the 5 % slice (red), pivot at the pie centre: world.ts slides it out along its bisector
    const sg = tilt(new THREE.CylinderGeometry(R, R, 0.09, 12, 1, false, Math.PI / 2, 0.05 * Math.PI * 2));
    const sm = new THREE.Mesh(sg, lamb({ color: "#d4242a" })); sm.castShadow = true; slice.add(sm); slice.position.set(PIE.x, PIE.y, PIE.z + 0.05); G.add(slice);
    pct.position.set(PIE.x + 0.28, PIE.y - 0.66, PIE.z + 0.1); pct.layers.set(NOINK); G.add(pct);
  }

  // ===================== foreground framing props =====================
  const mk = (name: string, fill: (b2: Batch) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
  mk("lamp", (b2) => { b2.add(new THREE.CylinderGeometry(0.09, 0.11, 5, 8), M.black, mtx(0, 2.5, 0)); b2.add(bx(-0.3, 0, -0.3, 0.3, 0.3, 0.3), M.black); });
  mk("cart", (b2) => { b2.add(bx(-0.3, 0.55, -0.45, 0.3, 0.58, 0.45), M.steel); for (const s of [-1, 1]) { b2.add(bx(s * 0.3 - 0.01, 0.55, -0.45, s * 0.3 + 0.01, 0.95, 0.45), M.steel); b2.add(bx(-0.3, 0.55, s * 0.45 - 0.01, 0.3, 0.95, s * 0.45 + 0.01), M.steel); }
    for (const [x, z] of [[-0.25, -0.4], [0.25, -0.4], [-0.25, 0.4], [0.25, 0.4]]) { b2.add(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.steel, mtx(x, 0.3, z)); b2.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), M.black, mtx(x, 0.05, z, 0, [1, 1, 1], Math.PI / 2)); }
    b2.add(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6), M.red, mtx(0, 1.05, 0.5, 0, [1, 1, 1], 0, Math.PI / 2)); });
  mk("plant", (b2) => { b2.add(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 12), lamb({ color: "#c87a4a" }), mtx(0, 0.22, 0)); for (let k = 0; k < 7; k++) b2.add(new THREE.SphereGeometry(0.3, 8, 6), M.pine, mtx(Math.cos(k) * 0.22, 0.75 + (k % 3) * 0.2, Math.sin(k) * 0.22, k, [1, 0.5, 0.6])); });
  mk("chair", (b2) => { b2.add(bx(-0.3, 0.45, -0.3, 0.3, 0.55, 0.3), M.black); b2.add(bx(-0.3, 0.55, 0.22, 0.3, 1.2, 0.3), M.black); b2.add(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), M.steel, mtx(0, 0.25, 0)); });

  // interiors: ceilings and walls must not shade the room from the camera-relative key light
  for (const n of ["shop", "market", "home", "office"] as SetName[]) groups[n].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.parent?.userData.keepShadow) { m.geometry.computeBoundingSphere(); if (CEIL.has(m.material as THREE.Material) || (m.geometry.boundingSphere?.radius ?? 0) > 1.2) m.castShadow = false; } });
  return { groups, fg, modernSt, lamps, neon, tvScreen, tea70, dinner, slice, pct, oil };
};
