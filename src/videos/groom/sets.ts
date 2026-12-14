// The places of "The King's Most Wanted Job Was Wiping His Bottom", built procedurally (Batch-merged pieces, painted canvas
// textures, two-tone shading). No model kits, no real coats of arms or portraits.
//   gallery  - the long gallery: oak boards, linenfold dado, tapestries on the left wall, tall leaded windows on the right, ceiling
//              beams, the iron-strapped PRIVY door under its crimson sign, candle sconces, a bench, the year board (line 9)
//   hall     - the great hall: flagstones, a red runner to the dais, the throne under a cloth-of-gold canopy, the big tapestry, side
//              tapestries + high windows, long tables with plates and goblets, hammer beams, two candle chandeliers
//   privy    - the privy chamber: linenfold panels, the crimson velvet close stool (lid shut, gilt nails, fringe), bed-hanging
//              curtains half drawn, the low embroidered screen (king shots), the table with the golden basin, ewer, linen + candles
//   treasury - the strongroom: ashlar walls, a barred window, open coin chests, the ledger desk with an abacus, money bags
//   office   - 1901: green damask, mahogany dado + desk, a green-shaded lamp, the scroll + its ABOLISHED mark, the 1901 calendar,
//              the old close stool under a dust sheet
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, GAL, DOOR, HALL, DAIS, THRONE, PRV, STOOL, STOOL_H, BASIN_T, TABLE_H, TRS, TDESK, TDESK_H, OFF, ODESK, ODESK_H } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const glowTex = (t: THREE.Texture, k = 1.6) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) });
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const wrap = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile);
const rect = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};
const CEIL = new Set<THREE.Material>();
const ceil = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => { const g = rect(x0, x1, z0, z1, y, tile); g.rotateX(Math.PI); g.translate(0, 2 * y, (z0 + z1)); return g; };
/** a vertical plane facing +z (yaw 0) of w x h centred at (x, y, z) */
const card = (w: number, h: number, x: number, y: number, z: number, ry = 0) => { const g = new THREE.PlaneGeometry(w, h); g.applyMatrix4(mtx(x, y, z, ry)); return g; };
const cyl = (r: number, h: number, n = 12) => new THREE.CylinderGeometry(r, r, h, n);
const lathe = (pts: [number, number][], n = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const KK = "#241726";
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = KK, lw = 10, maxW?: number, font = "'Arial Black', Arial, sans-serif") => {
  g.font = `900 ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y, maxW); } g.fillStyle = fill; g.fillText(s, x, y, maxW);
};

// ---------------- painted textures ----------------
const woodHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = jit(r, base, 0.06, 4, 0.08); g.globalAlpha = 0.5; g.fillRect(0, y, 512, 2 + r() * 2); }
  g.globalAlpha = 1; for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(40,20,10,.3)"; g.lineWidth = 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 20 * (r() - 0.5), 340, y + 20 * (r() - 0.5), 512, y); g.stroke(); }
  for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,20,10,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(r() * 512, r() * 512, 18, 8, 0, 0, 7); g.stroke(); }
});
/** oak floorboards: long planks with dark seams and pegs */
const boardsHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = jit(r, base, 0.08, 5, 0.1); g.fillRect(x + 2, 0, 60, 512);
    for (let y = 0; y < 512; y += 5) { g.fillStyle = jit(r, base, 0.08, 4, 0.08); g.globalAlpha = 0.35; g.fillRect(x + 4 + r() * 50, y, 6 + r() * 20, 2); } g.globalAlpha = 1;
    g.fillStyle = "rgba(30,14,6,.55)"; g.fillRect(x, 0, 3, 512); const e = r() * 512; g.fillRect(x, e, 64, 3);
    g.fillStyle = "rgba(30,14,6,.45)"; for (const yy of [e + 20, e - 20]) { g.beginPath(); g.arc(x + 32, (yy + 512) % 512, 3, 0, 7); g.fill(); } }
});
/** linenfold oak panels: framed panels carved with vertical folds */
const linenfoldHD = (key: string, base = "#7a4a2a") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#4a2a16"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 256 + 22, y = j * 256 + 22, w = 212, h = 212;
    g.fillStyle = jit(r, base, 0.05, 4, 0.06); g.fillRect(x, y, w, h);
    for (let k = 0; k < 6; k++) { const fx = x + 14 + k * 33; const gr = g.createLinearGradient(fx, 0, fx + 30, 0); gr.addColorStop(0, "rgba(255,220,170,.28)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,12,4,.4)"); g.fillStyle = gr; g.fillRect(fx, y + 20, 30, h - 40);
      g.fillStyle = "rgba(30,12,4,.4)"; g.beginPath(); g.ellipse(fx + 15, y + 20, 15, 8, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(fx + 15, y + h - 20, 15, 8, 0, 0, Math.PI); g.fill(); }
    g.lineWidth = 8; g.strokeStyle = "rgba(24,10,4,.65)"; g.strokeRect(x, y, w, h); g.strokeStyle = "rgba(255,220,180,.2)"; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12); }
});
const plasterHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 90; k++) { g.fillStyle = jit(r, base, 0.05, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
/** flagstones: irregular grey slabs */
const flagHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#4a4448"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = (y / 128) % 2 ? -64 : 0; x < 512; x += 128) { g.fillStyle = jit(r, base, 0.07, 5, 0.08); g.fillRect(x + 4, y + 4, 120, 120);
    for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,255,255,.07)"; g.beginPath(); g.ellipse(x + 10 + r() * 100, y + 10 + r() * 100, 10 + r() * 20, 6 + r() * 10, r() * 3, 0, 7); g.fill(); } }
});
/** ashlar stone */
const ashlarHD = (key: string, base: string, mortar: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 512; x += 128) { g.fillStyle = jit(r, base, 0.06, 4, 0.08); g.fillRect(x + 3, y + 3, 122, 58);
    g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x + 3, y + 3, 122, 6); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(60,50,60,.12)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 30 + r() * 60, 0, 0, 7); g.fill(); }
});
/** a woven tapestry: border, field, a scene (stag hunt / garden / the rose) in flat colours */
const tapestryTex = (key: string, field: string, scene: 0 | 1 | 2) => ctex(key, 512, 640, (g, r) => {
  g.fillStyle = "#6a1e22"; g.fillRect(0, 0, 512, 640); g.fillStyle = field; g.fillRect(34, 34, 444, 572);
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#d8b048" : "#2a4a7a"; g.fillRect(8 + i * 19, 10, 12, 14); g.fillRect(8 + i * 19, 616, 12, 14); }
  for (let y = 0; y < 640; y += 3) { g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(34, y, 444, 1); }
  // ground + trees
  g.fillStyle = jit(r, "#4a6a3a", 0.05, 3, 0.05); g.fillRect(34, 430, 444, 176);
  for (let k = 0; k < 4; k++) { const x = 70 + k * 120 + r() * 30; g.fillStyle = "#5a3a22"; g.fillRect(x - 8, 300, 16, 140); g.fillStyle = jit(r, "#3a5a32", 0.08, 5, 0.1); g.beginPath(); g.arc(x, 280, 54, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = ["#e8c0c8", "#f0e0a0", "#c83a3a"][k % 3]; g.beginPath(); g.arc(50 + r() * 410, 450 + r() * 140, 5, 0, 7); g.fill(); }
  g.lineWidth = 7; g.strokeStyle = KK; g.lineJoin = "round";
  if (scene === 0) { // a stag and a hound
    g.fillStyle = "#b8783a"; g.beginPath(); g.ellipse(300, 430, 80, 38, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(380, 370, 22, 30, 0.4, 0, 7); g.fill(); g.stroke();
    for (const x of [240, 270, 330, 360]) { g.beginPath(); g.moveTo(x, 455); g.lineTo(x, 520); g.stroke(); }
    g.beginPath(); g.moveTo(380, 344); g.lineTo(360, 290); g.lineTo(340, 300); g.moveTo(360, 290); g.lineTo(380, 270); g.moveTo(392, 344); g.lineTo(420, 290); g.lineTo(440, 300); g.stroke();
    g.fillStyle = "#e8e0d0"; g.beginPath(); g.ellipse(130, 480, 50, 22, 0, 0, 7); g.fill(); g.stroke();
  } else if (scene === 1) { // a lady and a unicorn-ish horse in a garden
    g.fillStyle = "#2a4a8a"; g.beginPath(); g.moveTo(160, 300); g.lineTo(110, 520); g.lineTo(210, 520); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#f2d0b0"; g.beginPath(); g.arc(160, 280, 26, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#f4f0e6"; g.beginPath(); g.ellipse(340, 440, 76, 36, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(410, 380, 20, 30, 0.3, 0, 7); g.fill(); g.stroke();
  } else { // the red-and-white rose, big
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.fillStyle = "#c8282e"; g.beginPath(); g.arc(256 + Math.cos(a) * 80, 300 + Math.sin(a) * 80, 60, 0, 7); g.fill(); g.stroke(); }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.fillStyle = "#f4f0e6"; g.beginPath(); g.arc(256 + Math.cos(a) * 40, 300 + Math.sin(a) * 40, 36, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "#e8b030"; g.beginPath(); g.arc(256, 300, 22, 0, 7); g.fill(); g.stroke();
  }
});
/** tall leaded window: diamond lattice over a bright day sky + garden */
const leadedTex = (key: string, warm = false) => ctex(key, 256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, warm ? "#ffb37a" : "#bcd8f4"); gr.addColorStop(0.65, warm ? "#ffd8a0" : "#eef4f0"); gr.addColorStop(0.66, warm ? "#a87a5a" : "#9ab88a"); gr.addColorStop(1, warm ? "#7a5a4a" : "#6a8a5a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "rgba(40,36,40,.85)"; g.lineWidth = 4; for (let k = -16; k < 24; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 512, 512); g.stroke(); g.beginPath(); g.moveTo(k * 32 + 512, 0); g.lineTo(k * 32, 512); g.stroke(); }
  g.lineWidth = 14; g.strokeStyle = "#3a3430"; g.strokeRect(0, 0, 256, 512); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.moveTo(0, 256); g.lineTo(256, 256); g.stroke();
});
/** the PRIVY sign: gold letters on crimson, a little crown */
const privySignTex = () => ctex("privySign", 768, 256, (g) => {
  g.fillStyle = "#8a1a22"; g.fillRect(0, 0, 768, 256); g.lineWidth = 16; g.strokeStyle = "#d8b048"; g.strokeRect(14, 14, 740, 228);
  txt(g, "PRIVY", 384, 140, 150, "#f6d060", KK, 14, 640, "Georgia, 'Times New Roman', serif");
  g.fillStyle = "#f6d060"; g.beginPath(); g.moveTo(354, 44); g.lineTo(366, 20); g.lineTo(384, 40); g.lineTo(402, 20); g.lineTo(414, 44); g.closePath(); g.fill();
});
const doorTex = () => ctex("oakDoor", 256, 512, (g, r) => {
  g.fillStyle = "#5a3418"; g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 42) { g.fillStyle = jit(r, "#6a4020", 0.06, 4, 0.08); g.fillRect(x + 2, 0, 38, 512); g.fillStyle = "rgba(20,8,2,.6)"; g.fillRect(x, 0, 3, 512); }
  for (const y of [90, 400]) { g.fillStyle = "#2a2a30"; g.fillRect(0, y, 256, 26); for (let x = 16; x < 256; x += 40) { g.fillStyle = "#6a6a74"; g.beginPath(); g.arc(x, y + 13, 6, 0, 7); g.fill(); } }
  g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(200, 270, 26, 0, 7); g.fill(); g.fillStyle = "#c8a040"; g.beginPath(); g.arc(200, 270, 16, 0, 7); g.fill();
  g.fillStyle = "#14100c"; g.beginPath(); g.ellipse(200, 316, 6, 14, 0, 0, 7); g.fill(); // keyhole
});
/** crimson velvet with gilt nail rows and a sheen */
const velvetHD = (key: string, base = "#9a1420", nails = true) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 140; k++) { g.fillStyle = jit(r, base, 0.08, 4, 0.08); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 50, 10 + r() * 20, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "rgba(255,200,200,.18)"); gr.addColorStop(0.5, "rgba(255,200,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (nails) for (const y of [16, 496]) for (let x = 12; x < 512; x += 24) { g.fillStyle = "#f0c850"; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = "#fff4c0"; g.beginPath(); g.arc(x - 2, y - 2, 2.5, 0, 7); g.fill(); }
  if (nails) for (let x = 0; x <= 512; x += 512) for (let y = 12; y < 512; y += 24) { g.fillStyle = "#f0c850"; g.beginPath(); g.arc(Math.min(496, Math.max(16, x)), y, 7, 0, 7); g.fill(); }
});
/** gold fringe band */
const fringeTex = () => ctex("fringe", 512, 64, (g) => { g.fillStyle = "#c8962a"; g.fillRect(0, 0, 512, 18); for (let x = 0; x < 512; x += 8) { g.fillStyle = x % 16 ? "#f0c850" : "#b07a20"; g.fillRect(x, 16, 5, 48); } });
/** heavy curtain cloth: deep blue folds with a gold pomegranate pattern */
const curtainHD = (key: string, base = "#1f3478") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, "rgba(255,255,255,.14)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,20,.35)"); g.fillStyle = gr; g.fillRect(x, 0, 64, 512); }
  for (let y = 40; y < 512; y += 110) for (let x = 32; x < 512; x += 128) { g.fillStyle = "rgba(220,176,72,.65)"; g.beginPath(); g.ellipse(x + (y / 110 % 2) * 64, y, 18, 24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + (y / 110 % 2) * 64, y - 26, 8, 8, 0, 0, 7); g.fill(); }
  void r;
});
/** cloth of gold */
const clothGoldTex = () => ctex("clothGold", 256, 256, (g, r) => { g.fillStyle = "#c8962a"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 220; k++) { g.fillStyle = jit(r, "#e8b848", 0.12, 4, 0.1); g.fillRect(r() * 256, r() * 256, 6, 3); } for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(150,40,30,.5)"; g.beginPath(); g.arc(x + 16 + (y / 32 % 2) * 16, y + 16, 7, 0, 7); g.fill(); } });
/** the embroidered screen front: velvet with a gold crown */
const screenTex = () => ctex("privyScreen", 512, 384, (g, r) => {
  g.fillStyle = "#6a1428"; g.fillRect(0, 0, 512, 384); for (let k = 0; k < 80; k++) { g.fillStyle = jit(r, "#6a1428", 0.08, 4, 0.08); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 384, 40, 14, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.lineWidth = 14; g.strokeStyle = "#d8b048"; g.strokeRect(16, 16, 480, 352);
  g.fillStyle = "#f0c850"; g.strokeStyle = KK; g.lineWidth = 7; g.beginPath(); g.moveTo(176, 250); g.lineTo(166, 130); g.lineTo(216, 180); g.lineTo(256, 110); g.lineTo(296, 180); g.lineTo(346, 130); g.lineTo(336, 250); g.closePath(); g.fill(); g.stroke();
  for (const [x, c] of [[216, "#c8282e"], [256, "#2a5ab0"], [296, "#c8282e"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 222, 12, 0, 7); g.fill(); g.stroke(); }
});
/** linen: folded white cloth stack edge */
const linenTex = () => ctex("linen", 256, 128, (g) => { g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 256, 128); for (let y = 8; y < 128; y += 16) { g.fillStyle = "rgba(150,140,120,.35)"; g.fillRect(0, y, 256, 3); } g.fillStyle = "#d8b048"; g.fillRect(0, 0, 256, 6); });
/** the ledger's open pages: abstract columns + ticks (no words about what it records) */
export const ledgerTex = () => ctex("ledgerPages", 512, 320, (g, r) => {
  g.fillStyle = "#f2e6c8"; g.fillRect(0, 0, 512, 320); g.fillStyle = "rgba(120,80,40,.25)"; g.fillRect(250, 0, 12, 320);
  for (const x0 of [24, 280]) { for (let y = 30; y < 300; y += 22) { g.fillStyle = "rgba(60,40,30,.7)"; g.fillRect(x0, y, 60 + r() * 50, 5); g.fillRect(x0 + 140, y, 30 + r() * 30, 5); if (r() > 0.4) { g.strokeStyle = "#8a2020"; g.lineWidth = 4; g.beginPath(); g.moveTo(x0 + 200, y + 2); g.lineTo(x0 + 208, y + 8); g.lineTo(x0 + 220, y - 6); g.stroke(); } }
    g.strokeStyle = "rgba(140,40,40,.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 128, 20); g.lineTo(x0 + 128, 305); g.stroke(); }
});
const coinsTex = () => ctex("coinHeap", 256, 256, (g, r) => { g.fillStyle = "#c8962a"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 160; k++) { const x = r() * 256, y = r() * 256; g.fillStyle = jit(r, "#f0c850", 0.1, 4, 0.1); g.beginPath(); g.ellipse(x, y, 13, 9, r() * 3, 0, 7); g.fill(); g.strokeStyle = "rgba(120,70,10,.7)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "rgba(255,250,210,.7)"; g.beginPath(); g.arc(x - 4, y - 3, 3, 0, 7); g.fill(); } });
const damaskHD = () => ctex("damask", 512, 512, (g, r) => {
  g.fillStyle = "#2a5a4a"; g.fillRect(0, 0, 512, 512); void r;
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { const cx = x + 64 + ((y / 128) % 2) * 64, cy = y + 64; g.fillStyle = "rgba(200,190,120,.28)";
    g.beginPath(); g.moveTo(cx, cy - 50); g.bezierCurveTo(cx + 40, cy - 20, cx + 40, cy + 20, cx, cy + 50); g.bezierCurveTo(cx - 40, cy + 20, cx - 40, cy - 20, cx, cy - 50); g.fill(); g.beginPath(); g.arc(cx, cy, 12, 0, 7); g.fillStyle = "rgba(20,40,30,.4)"; g.fill(); }
});
const parquetHD = () => ctex("parquet", 512, 512, (g, r) => { for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { const v = ((x + y) / 64) % 2; for (let k = 0; k < 4; k++) { g.fillStyle = jit(r, "#8a5030", 0.08, 5, 0.1); if (v) g.fillRect(x + k * 16, y, 15, 63); else g.fillRect(x, y + k * 16, 63, 15); } } });
const portraitTex = (key: string, coat: string) => ctex(key, 256, 320, (g) => {
  g.fillStyle = "#2a2230"; g.fillRect(0, 0, 256, 320); g.fillStyle = coat; g.beginPath(); g.moveTo(40, 320); g.quadraticCurveTo(128, 170, 216, 320); g.fill();
  g.fillStyle = "#e8c0a0"; g.beginPath(); g.ellipse(128, 130, 46, 56, 0, 0, 7); g.fill(); g.fillStyle = "#8a5a2a"; g.beginPath(); g.ellipse(128, 168, 40, 26, 0, 0, Math.PI); g.fill();
  g.fillStyle = "#1a1a1a"; g.fillRect(84, 66, 88, 22); g.lineWidth = 16; g.strokeStyle = "#c8a048"; g.strokeRect(8, 8, 240, 304);
});
const calTex1901 = () => ctex("cal1901", 256, 320, (g) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#8a1a22"; g.fillRect(0, 0, 256, 80); txt(g, "1901", 128, 44, 64, "#fbf6e8", KK, 6); for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { g.fillStyle = "rgba(60,40,40,.5)"; g.fillRect(16 + j * 34, 100 + i * 42, 24, 24); } });
const tagTex = () => ctex("retiredTag", 256, 128, (g) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 256, 128); g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(4, 4, 248, 120); txt(g, "RETIRED", 128, 66, 46, "#8a1a22", KK, 0); });
/** ABOLISHED, the rubber-stamp mark on the scroll */
export const abolishedTex = () => ctex("abolished", 512, 160, (g, r) => {
  g.clearRect(0, 0, 512, 160); g.save(); g.translate(256, 80); g.rotate(-0.08);
  g.strokeStyle = "rgba(200,30,40,.92)"; g.lineWidth = 12; g.strokeRect(-236, -60, 472, 120);
  g.font = "900 84px 'Arial Black', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(200,30,40,.92)"; g.fillText("ABOLISHED", 0, 6, 440);
  g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 90; k++) { g.beginPath(); g.arc((r() - 0.5) * 470, (r() - 0.5) * 120, 1 + r() * 4, 0, 7); g.fill(); } g.restore();
});
const scrollTex = () => ctex("scroll1901", 512, 384, (g, r) => { g.fillStyle = "#f2e2bc"; g.fillRect(0, 0, 512, 384); for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(160,120,60,.12)"; g.beginPath(); g.arc(r() * 512, r() * 384, 20 + r() * 40, 0, 7); g.fill(); }
  txt(g, "GROOM OF THE STOOL", 256, 60, 38, "#3a2418", KK, 0, 460, "Georgia, serif"); for (let y = 110; y < 330; y += 26) { g.fillStyle = "rgba(60,40,30,.55)"; g.fillRect(50, y, 300 + r() * 110, 5); } });

// ---------------- the sets ----------------
export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** candle + chandelier flames (flicker in world.ts) */
  lamps: THREE.Mesh[];
  /** privy: the low embroidered screen in front of the stool (king shots only) */
  screen: THREE.Group;
  /** gallery: the year board face (world.ts swaps its map) */
  yearMat: THREE.MeshBasicMaterial;
  /** office: the ABOLISHED mark on the scroll */
  mark: THREE.Mesh;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const M = {
    oak: lamb({ map: wrap(woodHD("oak", "#7a4a26")) }), oakDark: lamb({ map: wrap(woodHD("oakDark", "#4a2a16")) }), black: lamb({ color: "#22202a" }),
    iron: phong({ color: "#4a4e5a", shininess: 30 }), gold: phong({ color: "#e8b030", shininess: 90, specular: "#fff0c0" }), goldDark: phong({ color: "#b07a20", shininess: 60, specular: "#ffe0a0" }),
    wax: lamb({ color: "#f6ecd2" }), cream: lamb({ color: "#f4ead6" }), red: lamb({ color: "#a81c24" }), linen: lamb({ map: linenTex() }), white: lamb({ color: "#f4f0e6" }),
    velvet: lamb({ map: velvetHD("stoolVelvet") }), velvetLid: lamb({ map: velvetHD("stoolLid", "#b01e2a", false) }), fringe: lamb({ map: fringeTex(), side: THREE.DoubleSide }),
    pewter: phong({ color: "#a8acb4", shininess: 70, specular: "#ffffff" }), leather: lamb({ color: "#7a4a2a" }), bag: lamb({ color: "#a87a4a" }),
  };
  /** a candle with a flickering flame (flame on the no-ink layer) */
  const candle = (G: THREE.Group, b: Batch, x: number, y: number, z: number, h = 0.22, r = 0.03) => {
    b.add(cyl(r, h, 10), M.wax, mtx(x, y + h / 2, z)); b.add(cyl(0.004, 0.03, 4), M.black, mtx(x, y + h + 0.012, z));
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), glow(3.2, 2.1, 0.8)); m.scale.set(0.022, 0.05, 0.022); m.position.set(x, y + h + 0.05, z); m.layers.set(NOINK); G.add(m); lamps.push(m);
    m.userData.base = m.scale.clone();
  };
  const sconce = (G: THREE.Group, b: Batch, x: number, y: number, z: number, ry: number) => { const d = 0.16; const dx = Math.sin(ry) * d, dz = Math.cos(ry) * d; b.add(bx(-0.05, -0.15, -0.02, 0.05, 0.15, 0.02), M.iron, mtx(x, y, z, ry)); b.add(cyl(0.06, 0.03, 10), M.iron, mtx(x + dx, y - 0.02, z + dz)); candle(G, b, x + dx, y, z + dz, 0.18, 0.025); };
  /** four walls + floor + ceiling of a room; returns nothing (walls are thick boxes outside the room box) */
  const room = (b: Batch, x0: number, x1: number, z0: number, z1: number, h: number, floor: THREE.Material, floorTile: number, lower: THREE.Material, upper: THREE.Material, dado: number, ceilCol: string) => {
    b.add(rect(x0, x1, z0, z1, 0, floorTile), floor);
    for (const [a0, a1, c0, c1] of [[x0, x1, z0 - 0.25, z0], [x0, x1, z1, z1 + 0.25]] as [number, number, number, number][]) { b.add(bx(a0, 0, c0, a1, dado, c1), lower); b.add(bx(a0, dado, c0, a1, h, c1), upper); }
    for (const [a0, a1] of [[x0 - 0.25, x0], [x1, x1 + 0.25]] as [number, number][]) { b.add(bx(a0, 0, z0, a1, dado, z1), lower); b.add(bx(a0, dado, z0, a1, h, z1), upper); }
    const cm = lamb({ color: ceilCol }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm);
  };

  // ===================== gallery =====================
  let yearMat!: THREE.MeshBasicMaterial;
  {
    const G = groups.gallery, b = new Batch(), { x0, x1, z0, z1, h } = GAL;
    const lf = lamb({ map: rep(linenfoldHD("galLF"), 4, 0.6) }), pl = lamb({ map: rep(plasterHD("galPlaster", "#e8dcc0"), 3, 1) });
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(boardsHD("galFloor", "#8a5a30")) }), 1.6, lf, pl, 1.2, "#e2d4b8");
    for (let z = z0 + 0.8; z < z1; z += 1.6) b.add(bx(x0, h - 0.28, z - 0.12, x1, h, z + 0.12), M.oakDark); // ceiling beams
    b.add(bx(x0, 1.18, z0 + 0.0, x1, 1.26, z0 + 0.06), M.oakDark); b.add(bx(x0 + 0.0, 1.18, z0, x0 + 0.06, 1.26, z1), M.oakDark); b.add(bx(x1 - 0.06, 1.18, z0, x1, 1.26, z1), M.oakDark);
    // tapestries along the left wall
    const tps = [tapestryTex("tapA", "#3a5a7a", 0), tapestryTex("tapB", "#6a4a2a", 1), tapestryTex("tapC", "#2a4a3a", 2)];
    [-2.6, 1.0, 4.6, 8.2].forEach((z, i) => { b.add(card(2.2, 2.6, x0 + 0.04, 2.75, z, Math.PI / 2), lamb({ map: tps[i % 3] })); b.add(cyl(0.035, 2.5, 8), M.oakDark, mtx(x0 + 0.08, 4.07, z, 0, [1, 1, 1], Math.PI / 2)); });
    // tall leaded windows along the right wall (glowing day), stone reveals
    const wt = glowTex(leadedTex("galWin"), 1.25);
    for (const z of [-2.2, 1.4, 5.0, 8.6]) { b.add(card(1.2, 2.5, x1 - 0.03, 2.55, z, -Math.PI / 2), wt); b.add(bx(x1 - 0.18, 1.25, z - 0.7, x1, 1.32, z + 0.7), lamb({ color: "#c8bca8" })); for (const s of [-1, 1]) b.add(bx(x1 - 0.16, 1.3, z + s * 0.62 - 0.05, x1, 3.82, z + s * 0.62 + 0.05), lamb({ color: "#c8bca8" })); b.add(bx(x1 - 0.16, 3.8, z - 0.7, x1, 3.9, z + 0.7), lamb({ color: "#c8bca8" })); }
    // the PRIVY door (shut), its stone frame and the crimson sign above
    { const { x, w, h: dh } = DOOR; b.add(card(w, dh, x, dh / 2, z0 + 0.03), lamb({ map: doorTex() }));
      b.add(bx(x - w / 2 - 0.16, 0, z0, x - w / 2, dh + 0.16, z0 + 0.12), lamb({ color: "#b8ac98" })); b.add(bx(x + w / 2, 0, z0, x + w / 2 + 0.16, dh + 0.16, z0 + 0.12), lamb({ color: "#b8ac98" })); b.add(bx(x - w / 2 - 0.16, dh, z0, x + w / 2 + 0.16, dh + 0.18, z0 + 0.12), lamb({ color: "#b8ac98" }));
      b.add(card(1.5, 0.5, x, dh + 0.55, z0 + 0.1), lamb({ map: privySignTex() })); b.add(bx(x - 0.8, dh + 0.27, z0, x + 0.8, dh + 0.83, z0 + 0.08), M.goldDark);
      sconce(G, b, x - w / 2 - 0.45, 1.85, z0 + 0.05, 0); sconce(G, b, x + w / 2 + 0.45, 1.85, z0 + 0.05, 0); }
    // a portrait of an old king on the back wall, a bench on the left, a chest under the window
    b.add(card(0.8, 1.0, -2.2, 2.3, z0 + 0.04), lamb({ map: portraitTex("galPortrait", "#6a1a2a") }));
    b.add(bx(x0 + 0.1, 0.42, -1.0, x0 + 0.55, 0.5, 0.8), M.oak); for (const z of [-0.9, 0.7]) b.add(bx(x0 + 0.15, 0, z - 0.05, x0 + 0.5, 0.42, z + 0.05), M.oakDark);
    b.add(bx(x1 - 0.7, 0, 6.2, x1 - 0.1, 0.55, 7.2), M.oakDark); b.add(bx(x1 - 0.72, 0.55, 6.18, x1 - 0.08, 0.6, 7.22), M.iron);
    for (const z of [3.0, 6.6]) sconce(G, b, x0 + 0.05, 2.0, z, Math.PI / 2);
    // the year board by the door (line 9), its face is a canvas
    b.add(bx(-1.35, 1.25, z0 + 0.02, -0.35, 1.95, z0 + 0.08), M.oakDark);
    yearMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.05, 1.05) }); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.58), yearMat); m.position.set(-0.85, 1.6, z0 + 0.09); m.layers.set(NOINK); G.add(m); }
    b.build(G);
  }

  // ===================== hall =====================
  {
    const G = groups.hall, b = new Batch(), { x0, x1, z0, z1, h } = HALL;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(flagHD("hallFloor", "#a89c90")) }), 1.6, lamb({ map: rep(linenfoldHD("hallLF", "#6a3e22"), 7, 1) }), lamb({ map: rep(ashlarHD("hallStone", "#d8ccb4", "#a89c88"), 8, 3) }), 2.0, "#5a3a24");
    // hammer beams + rafters
    for (let z = z0 + 1.5; z < z1; z += 3) { b.add(bx(x0, h - 0.4, z - 0.18, x1, h - 0.1, z + 0.18), M.oakDark); for (const s of [-1, 1]) { b.add(bx(s * 6.9, h - 2.0, z - 0.15, s * 6.0, h - 1.7, z + 0.15), M.oakDark); b.add(bx(s * 6.3, h - 1.75, z - 0.12, s * 6.0, h - 0.4, z + 0.12), M.oakDark); } }
    // the dais, the red runner, the throne and its cloth-of-gold canopy, the big rose tapestry
    b.add(bx(-3.2, 0, z0, 3.2, DAIS, -7.6), M.oakDark); b.add(bx(-1.0, 0.005, -7.6, 1.0, 0.02, z1), M.red); b.add(bx(-1.0, DAIS, z0, 1.0, DAIS + 0.015, -7.6), M.red);
    { const [tx, ty, tz] = THRONE; b.add(bx(tx - 0.55, ty, tz - 0.4, tx + 0.55, ty + 0.5, tz + 0.35), M.gold); b.add(bx(tx - 0.45, ty + 0.5, tz - 0.3, tx + 0.45, ty + 0.58, tz + 0.3), lamb({ map: velvetHD("throneSeat", "#8a1428", false) }));
      b.add(bx(tx - 0.6, ty, tz - 0.55, tx + 0.6, ty + 2.4, tz - 0.38), M.gold); b.add(bx(tx - 0.45, ty + 0.6, tz - 0.39, tx + 0.45, ty + 2.2, tz - 0.36), lamb({ map: velvetHD("throneBack", "#8a1428", false) }));
      for (const s of [-1, 1]) { b.add(bx(tx + s * 0.55 - 0.07, ty + 0.5, tz - 0.4, tx + s * 0.55 + 0.07, ty + 0.85, tz + 0.35), M.gold); b.add(new THREE.SphereGeometry(0.11, 10, 8), M.gold, mtx(tx + s * 0.6, ty + 2.5, tz - 0.46)); }
      const cg = lamb({ map: rep(clothGoldTex(), 2, 2) }); b.add(bx(-2.0, 4.6, z0, 2.0, 4.75, -8.0), cg); b.add(card(4.0, 0.6, 0, 4.35, -8.0), cg); b.add(bx(-2.0, 0, z0 + 0.02, 2.0, 4.6, z0 + 0.08), cg); }
    b.add(card(5.2, 3.0, 0, 5.6, z0 + 0.1), lamb({ map: tapestryTex("hallRose", "#2a3a6a", 2) }));
    // side tapestries + high windows
    [[-8.0, 0], [-2.5, 1], [3.0, 0]].forEach(([z, s], i) => { b.add(card(3.0, 2.8, x0 + 0.05, 3.6, z, Math.PI / 2), lamb({ map: tapestryTex(`hallTapL${i}`, i % 2 ? "#6a4a2a" : "#3a5a7a", s as 0 | 1) })); b.add(card(3.0, 2.8, x1 - 0.05, 3.6, z, -Math.PI / 2), lamb({ map: tapestryTex(`hallTapR${i}`, i % 2 ? "#3a5a3a" : "#5a3a5a", ((s as number) + 1) % 2 as 0 | 1) })); });
    const wt = glowTex(leadedTex("hallWin"), 1.3); for (const z of [-5.2, 0.3, 4.8]) for (const s of [-1, 1]) b.add(card(1.1, 1.9, s * (x1 - 0.04), 5.9, z, s < 0 ? Math.PI / 2 : -Math.PI / 2), wt);
    // long tables + benches with plates and goblets
    for (const s of [-1, 1]) { const tx = s * 4.2; b.add(bx(tx - 0.55, 0.76, -6.5, tx + 0.55, 0.82, 4.0), M.oak); for (const z of [-6.2, -1.2, 3.7]) b.add(bx(tx - 0.45, 0, z - 0.08, tx + 0.45, 0.76, z + 0.08), M.oakDark);
      for (const ss of [-1, 1]) b.add(bx(tx + ss * 0.95 - 0.18, 0.44, -6.4, tx + ss * 0.95 + 0.18, 0.5, 3.9), M.oakDark);
      for (let z = -6.0; z < 3.8; z += 1.1) { b.add(cyl(0.13, 0.015, 14), M.pewter, mtx(tx + 0.25, 0.83, z)); b.add(lathe([[0.0, 0], [0.04, 0], [0.012, 0.02], [0.012, 0.1], [0.05, 0.13], [0.05, 0.2]], 12), M.gold, mtx(tx - 0.2, 0.82, z + 0.3)); }
      candle(G, b, tx, 0.82, -3.5, 0.3, 0.035); candle(G, b, tx, 0.82, 1.5, 0.3, 0.035); }
    // chandeliers: iron hoops with candles
    for (const z of [-5.0, 0.5]) { b.add(new THREE.TorusGeometry(0.9, 0.04, 6, 24), M.iron, mtx(0, 4.6, z, 0, [1, 1, 1], Math.PI / 2)); b.add(cyl(0.015, h - 4.6, 4), M.iron, mtx(0, (h + 4.6) / 2, z)); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; candle(G, b, Math.cos(a) * 0.9, 4.63, z + Math.sin(a) * 0.9, 0.2, 0.03); } }
    for (const s of [-1, 1]) for (const z of [-9, -1.5]) sconce(G, b, s * (x1 - 0.05), 2.6, z, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    b.build(G);
  }

  // ===================== privy chamber =====================
  const screen = new THREE.Group();
  {
    const G = groups.privy, b = new Batch(), { x0, x1, z0, z1, h } = PRV;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(boardsHD("prvFloor", "#7a4a28")) }), 1.2, lamb({ map: rep(linenfoldHD("prvLF"), 3, 1.2) }), lamb({ map: rep(plasterHD("prvPlaster", "#e4d2b0"), 2, 1) }), 2.3, "#d8c6a6");
    for (let z = z0 + 0.6; z < z1; z += 1.2) b.add(bx(x0, h - 0.24, z - 0.1, x1, h, z + 0.1), M.oakDark);
    b.add(bx(x0, 2.28, z0, x1, 2.36, z0 + 0.07), M.oakDark);
    // small leaded window high on the back wall (right)
    b.add(card(0.7, 0.9, 1.6, 2.6, z0 + 0.03), glowTex(leadedTex("prvWin"), 1.2));
    // a rush mat in front of the stool
    b.add(rect(-1.2, 0.7, -1.4, -0.2, 0.006, 1), lamb({ color: "#b89a5a" }));
    // THE CLOSE STOOL: a crimson velvet box, gilt nails, gold fringe, a padded lid (shut), carrying handles
    { const [sx, , sz] = STOOL, w = 0.66, d = 0.52, hh = STOOL_H;
      b.add(bx(sx - w / 2, 0, sz - d / 2, sx + w / 2, hh, sz + d / 2), M.velvet);
      b.add(bx(sx - w / 2 - 0.02, hh, sz - d / 2 - 0.02, sx + w / 2 + 0.02, hh + 0.03, sz + d / 2 + 0.02), M.goldDark);
      const lid = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); b.add(lid, M.velvetLid, mtx(sx, hh + 0.03, sz, 0, [w / 2 - 0.01, 0.07, d / 2 - 0.01]));
      b.add(card(w + 0.02, 0.07, sx, hh - 0.04, sz + d / 2 + 0.012), M.fringe); b.add(card(d + 0.02, 0.07, sx - w / 2 - 0.012, hh - 0.04, sz, -Math.PI / 2), M.fringe); b.add(card(d + 0.02, 0.07, sx + w / 2 + 0.012, hh - 0.04, sz, Math.PI / 2), M.fringe);
      for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.05, 0.012, 6, 14), M.gold, mtx(sx + s * (w / 2 + 0.015), hh * 0.6, sz, Math.PI / 2));
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.SphereGeometry(0.04, 8, 6), M.gold, mtx(sx + dx * (w / 2 - 0.04), 0.03, sz + dz * (d / 2 - 0.04)));
      // bed-hanging canopy over it: rail, valance, curtains bunched at both sides (half drawn)
      const cur = lamb({ map: rep(curtainHD("prvCurtain"), 1, 1) });
      b.add(bx(sx - 1.15, 2.42, sz - 0.5, sx + 1.15, 2.62, sz + 0.75), cur); b.add(card(2.3, 0.12, sx, 2.36, sz + 0.76), M.fringe);
      for (const [cx, cw] of [[sx - 0.95, 0.4], [sx + 0.9, 0.46]] as [number, number][]) for (let k = 0; k < 4; k++) b.add(cyl(cw / 7, 2.42, 10), cur, mtx(cx - cw / 2 + (k + 0.5) * (cw / 4), 1.21, sz + 0.55 + (k % 2) * 0.04, k));
      b.add(bx(sx - 1.15, 0, sz - 0.5, sx + 1.15, 2.42, sz - 0.42), lamb({ map: rep(curtainHD("prvBack", "#2a2a60"), 2, 2) }));
      b.add(card(0.5, 0.5, sx, 1.85, sz - 0.41), lamb({ map: screenTex() }));
    }
    // the low embroidered screen (king shots): a velvet panel on a carved frame
    { const sb = new Batch(), [sx, , sz] = STOOL; const z = sz + 0.62, x0s = sx - 0.62, x1s = sx + 0.62, hs = 0.86;
      sb.add(bx(x0s, 0.08, z - 0.03, x1s, hs, z + 0.03), lamb({ map: screenTex() })); sb.add(bx(x0s - 0.05, 0, z - 0.05, x0s + 0.02, hs + 0.06, z + 0.05), M.oakDark); sb.add(bx(x1s - 0.02, 0, z - 0.05, x1s + 0.05, hs + 0.06, z + 0.05), M.oakDark);
      sb.add(bx(x0s - 0.05, hs, z - 0.05, x1s + 0.05, hs + 0.06, z + 0.05), M.goldDark); for (const x of [x0s, x1s]) sb.add(new THREE.SphereGeometry(0.06, 10, 8), M.gold, mtx(x, hs + 0.1, z));
      sb.build(screen); G.add(screen); screen.visible = false; screen.userData.keepShadow = true; }
    // the basin table: golden basin, ewer, linen stack, candles
    { const [tx, , tz] = BASIN_T; b.add(bx(tx - 0.45, TABLE_H - 0.05, tz - 0.32, tx + 0.45, TABLE_H, tz + 0.32), M.oak); for (const [dx, dz] of [[-0.4, -0.27], [0.4, -0.27], [-0.4, 0.27], [0.4, 0.27]]) b.add(bx(tx + dx - 0.035, 0, tz + dz - 0.035, tx + dx + 0.035, TABLE_H - 0.05, tz + dz + 0.035), M.oakDark);
      b.add(rect(tx - 0.42, tx + 0.42, tz - 0.3, tz + 0.3, TABLE_H + 0.003, 1), M.white);
      b.add(lathe([[0.0, 0], [0.1, 0], [0.16, 0.04], [0.2, 0.09], [0.24, 0.1], [0.23, 0.11]]), M.gold, mtx(tx - 0.12, TABLE_H, tz + 0.02));
      b.add(lathe([[0.0, 0], [0.07, 0], [0.08, 0.02], [0.05, 0.06], [0.1, 0.16], [0.1, 0.24], [0.06, 0.3], [0.045, 0.34], [0.07, 0.38]]), M.gold, mtx(tx + 0.25, TABLE_H, tz - 0.08));
      b.add(new THREE.ConeGeometry(0.025, 0.12, 8), M.gold, mtx(tx + 0.33, TABLE_H + 0.33, tz - 0.08, 0, [1, 1, 1], 0, -1.0)); b.add(new THREE.TorusGeometry(0.07, 0.012, 6, 14, Math.PI), M.gold, mtx(tx + 0.18, TABLE_H + 0.24, tz - 0.08, 0, [1, 1, 1], 0, Math.PI / 2));
      for (let k = 0; k < 5; k++) b.add(bx(-0.16, 0, -0.12, 0.16, 0.04, 0.12), M.linen, mtx(tx + 0.12, TABLE_H + k * 0.042, tz + 0.2, 0.05 * (k % 2 ? 1 : -1)));
      candle(G, b, tx - 0.36, TABLE_H, tz - 0.2, 0.26, 0.03); candle(G, b, tx + 0.38, TABLE_H, tz + 0.22, 0.2, 0.028);
      b.add(cyl(0.05, 0.02, 10), M.gold, mtx(tx - 0.36, TABLE_H + 0.01, tz - 0.2)); }
    // a stool for the doctor, a chest, wall sconces, a little portrait
    b.add(cyl(0.2, 0.05, 14), M.oak, mtx(-1.8, 0.45, -0.3)); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.add(cyl(0.025, 0.45, 6), M.oakDark, mtx(-1.8 + Math.cos(a) * 0.14, 0.22, -0.3 + Math.sin(a) * 0.14)); }
    b.add(bx(x0 + 0.1, 0, 0.6, x0 + 0.65, 0.5, 1.6), M.oakDark); b.add(bx(x0 + 0.08, 0.5, 0.58, x0 + 0.67, 0.56, 1.62), M.iron);
    sconce(G, b, x0 + 0.05, 1.7, -1.2, Math.PI / 2); sconce(G, b, x1 - 0.05, 1.7, 0.2, -Math.PI / 2); sconce(G, b, -1.8, 1.75, z0 + 0.05, 0);
    b.build(G);
  }

  // ===================== treasury =====================
  {
    const G = groups.treasury, b = new Batch(), { x0, x1, z0, z1, h } = TRS;
    const st = lamb({ map: rep(ashlarHD("trsStone", "#b0a898", "#7a7068"), 3, 2) });
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(flagHD("trsFloor", "#8a8078")) }), 1.2, st, st, 1.0, "#5a4a3a");
    for (let x = x0 + 0.5; x < x1; x += 1.0) b.add(bx(x - 0.1, h - 0.3, z0, x + 0.1, h, z1), M.oakDark);
    // barred window, back wall
    b.add(card(0.9, 1.0, -1.6, 2.3, z0 + 0.03), glowTex(leadedTex("trsWin"), 1.15)); for (let k = 0; k < 5; k++) b.add(cyl(0.02, 1.0, 6), M.iron, mtx(-1.95 + k * 0.175, 2.3, z0 + 0.08));
    // coin chests (open lids, gold heaps)
    const heap = lamb({ map: rep(coinsTex(), 2, 2) });
    const chest = (bb: Batch, x: number, z: number, ry: number, s = 1) => { const m = (dx: number, dy: number, dz: number) => mtx(x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, dy * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s, ry, [s, s, s]);
      bb.add(bx(-0.45, 0, -0.28, 0.45, 0.48, 0.28), M.oakDark, m(0, 0, 0)); for (const dx of [-0.3, 0.3]) bb.add(bx(-0.03, 0, -0.29, 0.03, 0.49, 0.29), M.iron, m(dx, 0, 0));
      bb.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), heap, m(0, 0.42, 0).multiply(new THREE.Matrix4().makeScale(0.43, 0.16, 0.26)));
      bb.add(bx(-0.45, 0, -0.04, 0.45, 0.5, 0.04), M.oakDark, m(0, 0.48, -0.3).multiply(new THREE.Matrix4().makeRotationX(-0.35))); };
    chest(b, -1.9, -2.1, 0.2); chest(b, 1.9, -2.2, -0.3); chest(b, -2.2, 0.4, 1.2, 0.9);
    // money bags + coin stacks on shelves along the right wall
    b.add(bx(x1 - 0.5, 1.0, -2.6, x1, 1.05, 1.0), M.oakDark); b.add(bx(x1 - 0.5, 1.8, -2.6, x1, 1.85, 1.0), M.oakDark);
    for (let k = 0; k < 6; k++) { b.add(new THREE.SphereGeometry(0.16, 10, 8), M.bag, mtx(x1 - 0.25, 1.17, -2.3 + k * 0.55, 0, [1, 1.1, 1])); b.add(cyl(0.06, 0.05, 8), M.bag, mtx(x1 - 0.25, 1.35, -2.3 + k * 0.55)); for (let j = 0; j < 3; j++) b.add(cyl(0.05, 0.08 + j * 0.03, 12), M.gold, mtx(x1 - 0.25 + (j - 1) * 0.11, 1.85 + (0.08 + j * 0.03) / 2, -2.3 + k * 0.55)); }
    // the ledger desk: oak table, the big open ledger, an abacus, inkwell + quill, coin stacks, candles
    { const [dx, , dz] = TDESK; b.add(bx(dx - 0.8, TDESK_H - 0.06, dz - 0.4, dx + 0.8, TDESK_H, dz + 0.4), M.oak); for (const [a, c] of [[-0.74, -0.34], [0.74, -0.34], [-0.74, 0.34], [0.74, 0.34]]) b.add(bx(dx + a - 0.05, 0, dz + c - 0.05, dx + a + 0.05, TDESK_H - 0.06, dz + c + 0.05), M.oakDark);
      b.add(bx(dx - 0.34, TDESK_H, dz - 0.05, dx + 0.34, TDESK_H + 0.05, dz + 0.36), M.leather); { const pg = new THREE.PlaneGeometry(0.64, 0.4); pg.rotateX(-Math.PI / 2 + 0.05); pg.translate(dx, TDESK_H + 0.056, dz + 0.15); b.add(pg, lamb({ map: ledgerTex() })); }
      const ab = new Batch(); ab.add(bx(-0.3, 0, -0.02, 0.3, 0.03, 0.02), M.oakDark, mtx(0, 0, 0)); ab.add(bx(-0.3, 0.32, -0.02, 0.3, 0.35, 0.02), M.oakDark); for (const s of [-1, 1]) ab.add(bx(s * 0.3 - 0.02, 0, -0.02, s * 0.3 + 0.02, 0.35, 0.02), M.oakDark);
      for (let r2 = 0; r2 < 5; r2++) { const y = 0.06 + r2 * 0.055; ab.add(cyl(0.005, 0.58, 4), M.iron, mtx(0, y, 0, 0, [1, 1, 1], 0, Math.PI / 2)); for (let k = 0; k < 7; k++) ab.add(new THREE.SphereGeometry(0.022, 8, 6), k < 3 + (r2 % 3) ? M.red : M.gold, mtx(-0.25 + k * 0.035 + (k >= 3 + (r2 % 3) ? 0.14 : 0), y, 0, 0, [1.3, 1, 1])); }
      const abG = new THREE.Group(); ab.build(abG); abG.position.set(dx + 0.58, TDESK_H, dz - 0.18); abG.rotation.set(-0.25, -0.5, 0); G.add(abG);
      b.add(cyl(0.04, 0.06, 10), M.black, mtx(dx - 0.5, TDESK_H + 0.03, dz + 0.1)); b.add(cyl(0.004, 0.25, 4), M.white, mtx(dx - 0.48, TDESK_H + 0.15, dz + 0.1, 0, [1, 1, 1], 0.2, -0.3));
      for (let j = 0; j < 4; j++) b.add(cyl(0.045, 0.04 + j * 0.025, 12), M.gold, mtx(dx - 0.62 + j * 0.1, TDESK_H + (0.04 + j * 0.025) / 2, dz - 0.25));
      candle(G, b, dx - 0.72, TDESK_H, dz - 0.05, 0.3, 0.035); candle(G, b, dx + 0.32, TDESK_H, dz - 0.32, 0.22, 0.03); }
    sconce(G, b, x0 + 0.05, 1.9, -1.0, Math.PI / 2); sconce(G, b, 1.2, 1.9, z0 + 0.05, 0);
    b.build(G);
  }

  // ===================== office (1901) =====================
  let mark!: THREE.Mesh;
  {
    const G = groups.office, b = new Batch(), { x0, x1, z0, z1, h } = OFF;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(parquetHD()) }), 1.0, lamb({ map: rep(woodHD("offDado", "#5a2a18"), 3, 1) }), lamb({ map: rep(damaskHD(), 3, 1.5) }), 1.0, "#efe6d2");
    b.add(bx(x0, h - 0.18, z0, x1, h, z0 + 0.12), M.cream); b.add(bx(x0, 0.98, z0, x1, 1.05, z0 + 0.04), M.oakDark);
    // window on the left wall (sunset), the calendar + a portrait on the back wall
    b.add(card(1.2, 1.7, x0 + 0.03, 1.95, -0.6, Math.PI / 2), glowTex(leadedTex("offWin", true), 1.3)); for (const s of [-1, 1]) b.add(bx(x0, 1.05, -0.6 + s * 0.7 - 0.06, x0 + 0.12, 2.85, -0.6 + s * 0.7 + 0.06), lamb({ map: rep(velvetHD("offDrape", "#6a1a22", false), 0.3, 1) }));
    b.add(card(0.55, 0.68, 1.4, 1.95, z0 + 0.03), glowTex(calTex1901(), 1.0)); b.add(card(0.8, 1.0, -0.9, 2.1, z0 + 0.03), lamb({ map: portraitTex("offPortrait", "#1e2a50") }));
    // the desk: mahogany, green leather top, the scroll, inkwell, a green-shaded lamp (glows)
    { const [dx, , dz] = ODESK; b.add(bx(dx - 0.85, ODESK_H - 0.06, dz - 0.42, dx + 0.85, ODESK_H, dz + 0.42), lamb({ map: wrap(woodHD("mahog", "#5a2016")) })); b.add(bx(dx - 0.85, 0, dz - 0.4, dx - 0.4, ODESK_H - 0.06, dz + 0.4), lamb({ map: wrap(woodHD("mahog", "#5a2016")) })); b.add(bx(dx + 0.4, 0, dz - 0.4, dx + 0.85, ODESK_H - 0.06, dz + 0.4), lamb({ map: wrap(woodHD("mahog", "#5a2016")) }));
      b.add(rect(dx - 0.75, dx + 0.75, dz - 0.34, dz + 0.34, ODESK_H + 0.003, 1), lamb({ color: "#2a6a3a" }));
      { const pg = new THREE.PlaneGeometry(0.62, 0.46); pg.rotateX(-Math.PI / 2); pg.translate(dx - 0.05, ODESK_H + 0.008, dz + 0.1); b.add(pg, lamb({ map: scrollTex() })); for (const s of [-1, 1]) b.add(cyl(0.025, 0.5, 10), lamb({ color: "#e8d4a8" }), mtx(dx - 0.05 + s * 0.32, ODESK_H + 0.03, dz + 0.1, 0, [1, 1, 1], Math.PI / 2)); }
      { const mg = new THREE.PlaneGeometry(0.42, 0.13); mg.rotateX(-Math.PI / 2); mark = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: abolishedTex(), transparent: true, depthWrite: false })); mark.position.set(dx - 0.05, ODESK_H + 0.012, dz + 0.12); mark.layers.set(NOINK); G.add(mark); }
      b.add(cyl(0.05, 0.05, 10), M.black, mtx(dx + 0.55, ODESK_H + 0.025, dz - 0.15)); b.add(cyl(0.07, 0.02, 14), M.gold, mtx(dx - 0.6, ODESK_H + 0.01, dz - 0.2)); b.add(cyl(0.012, 0.4, 6), M.gold, mtx(dx - 0.6, ODESK_H + 0.2, dz - 0.2));
      b.add(new THREE.CylinderGeometry(0.06, 0.16, 0.12, 14, 1, true), lamb({ color: "#2a7a4a", side: THREE.DoubleSide }), mtx(dx - 0.6, ODESK_H + 0.43, dz - 0.2));
      { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glow(3.0, 2.4, 1.4)); m.position.set(dx - 0.6, ODESK_H + 0.39, dz - 0.2); m.layers.set(NOINK); G.add(m); }
      b.add(bx(dx - 0.35, 0, dz - 1.35, dx + 0.35, 0.48, dz - 0.95), lamb({ color: "#6a1a22" })); b.add(bx(dx - 0.35, 0.48, dz - 1.42, dx + 0.35, 1.25, dz - 1.32), lamb({ map: wrap(woodHD("mahog", "#5a2016")) })); }
    // the old close stool under a dust sheet in the corner, with its tag
    { const sx = 2.1, sz = -2.2; b.add(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lamb({ color: "#e8e4da" }), mtx(sx, 0, sz, 0.3, [0.5, 0.66, 0.42])); b.add(card(0.36, 0.18, sx - 0.1, 0.42, sz + 0.44, -0.3), lamb({ map: tagTex(), side: THREE.DoubleSide })); }
    b.build(G);
  }

  // ===================== foreground framing props =====================
  const mk = (name: string, fill: (b2: Batch, g: THREE.Group) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2, g); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
  mk("candle", (b2, g) => { b2.add(cyl(0.12, 0.04, 12), M.gold, mtx(0, 0.02, 0)); b2.add(cyl(0.025, 1.3, 8), M.gold, mtx(0, 0.67, 0)); b2.add(cyl(0.09, 0.03, 12), M.gold, mtx(0, 1.33, 0)); candle(g, b2, 0, 1.34, 0, 0.3, 0.04); });
  mk("pillar", (b2) => { b2.add(cyl(0.35, 6.0, 16), lamb({ map: rep(ashlarHD("hallStone", "#d8ccb4", "#a89c88"), 1, 4) }), mtx(0, 3.0, 0)); b2.add(bx(-0.45, 0, -0.45, 0.45, 0.3, 0.45), lamb({ color: "#b8ac98" })); });
  mk("chest", (b2) => { b2.add(bx(-0.45, 0, -0.28, 0.45, 0.48, 0.28), M.oakDark); for (const dx of [-0.3, 0.3]) b2.add(bx(dx - 0.03, 0, -0.29, dx + 0.03, 0.49, 0.29), M.iron); b2.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lamb({ map: rep(coinsTex(), 2, 2) }), mtx(0, 0.42, 0, 0, [0.43, 0.2, 0.26])); });

  // interiors: ceilings and big walls must not shade the room from the camera-relative key light
  for (const n of names) groups[n].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.parent?.userData.keepShadow) { m.geometry.computeBoundingSphere(); if (CEIL.has(m.material as THREE.Material) || (m.geometry.boundingSphere?.radius ?? 0) > 1.2) m.castShadow = false; } });
  void THRONE; void z0Unused;
  return { groups, fg, lamps, screen, yearMat, mark };
};
const z0Unused = 0;
/** the year board face for year y (rounded by world.ts) */
export const yearTex = (y: number) => ctex(`year${y}`, 384, 256, (g) => {
  g.fillStyle = "#f2e2bc"; g.fillRect(0, 0, 384, 256); g.lineWidth = 12; g.strokeStyle = "#8a1a22"; g.strokeRect(10, 10, 364, 236);
  txt(g, "YEAR", 192, 58, 40, "#8a1a22", KK, 0, 300, "Georgia, serif"); txt(g, String(y), 192, 160, 120, "#241726", "#f2e2bc", 0, 340, "Georgia, serif");
});
