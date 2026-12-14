// The places of "They Moved a Building Without Dropping a Call", built procedurally (Batch-merged pieces, painted canvas textures,
// two-tone shading). No model kits, no real logos (the building's sign says TELEPHONE CO.).
//   street - downtown Indianapolis 1930: brick road, kerbs, pavements, rows of 1920s stone/brick blocks with shop fronts and
//            awnings, the empty lot to the west with steel rails on sleepers + a chalk measuring line, telephone poles with wires,
//            barricades, lamp posts, parked cars, the site shack with its big wall calendar, a street clock on a post, the brass
//            final-position marker; THE BUILDING (its own group, posed by world.ts from story.ts bldAt): timber crib, rollers,
//            horizontal screw jacks with levers, an 8-storey limestone facade with real window recesses on all four sides, belt
//            course, cornice, parapet and the TELEPHONE CO. sign band
//   board  - the 1929 boardroom: wood panels, window over the city, chalkboard (DEMOLISH?), the long table with the building model
//            and the blueprint (unrolled by world.ts), chairs, a portrait, pendant lamps
//   crib   - under the building: earth floor, rails, rollers rolling under runner beams, cribbing stacks up to the steel girders
//            (the moving part slides by world.ts), two horizontal screw jacks with levers, hanging work lamps
//   inside - the office floor: the switchboard wall (jack field, blinking lamps), desks with typewriters + candlestick phones +
//            a full coffee cup, the window wall onto a painted street that world.ts scrolls, the wall calendar, a clock
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, BW, BD, CRIB, STOREY, NF, FL, BH, BAYX, BAYZ, SILL, HEAD, POLE, SHACK, CLOCK, CHALK_Z, TABLE_Y, TABLE, CHALK, RAIL_Z, SWB, WINX, DESK, bldLocal, DAYS_T, SOUTH_K, SOUTH_F } from "./story";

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
const KK = "#241726";
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = KK, lw = 10, maxW?: number, font = "'Arial Black', Arial, sans-serif") => {
  g.font = `900 ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y, maxW); } g.fillStyle = fill; g.fillText(s, x, y, maxW);
};

// ---------------- painted textures ----------------
const brickRoadHD = () => ctex("brickRoad", 1024, 1024, (g, r) => {
  g.fillStyle = "#6a5048"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 1024; x += 64) { g.fillStyle = jit(r, "#9a6a58", 0.12, 6, 0.12); g.fillRect(x + 2, y + 2, 60, 28); }
  for (let k = 0; k < 70; k++) { g.fillStyle = "rgba(70,60,70,.25)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
});
const paveHD = () => ctex("pave", 512, 512, (g, r) => {
  g.fillStyle = "#c8c0b4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = jit(r, "#cfc7ba", 0.05, 4, 0.08); g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(120,110,110,.18)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); }
});
const dirtHD = () => ctex("dirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#9a7a5a"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, k % 2 ? "#8a6a4c" : "#aa8a66", 0.1, 6, 0.1); g.globalAlpha = 0.7; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 70, 8 + r() * 26, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; for (let k = 0; k < 400; k++) { g.fillStyle = jit(r, "#c8b498", 0.1, 4, 0.1); g.beginPath(); g.arc(r() * 1024, r() * 1024, 2 + r() * 5, 0, 7); g.fill(); }
});
/** ashlar limestone: big pale blocks, thin mortar */
const ashlarHD = (key: string, base: string, mortar: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 512; x += 128) { g.fillStyle = jit(r, base, 0.05, 4, 0.08); g.fillRect(x + 3, y + 3, 122, 58);
    g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x + 3, y + 3, 122, 6); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(120,100,90,.1)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 30 + r() * 60, 0, 0, 7); g.fill(); }
});
const brickWallHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#b8a898"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 21) for (let x = (y / 21) % 2 ? -24 : 0; x < 512; x += 48) { g.fillStyle = jit(r, base, 0.1, 6, 0.1); g.fillRect(x + 2, y + 2, 44, 17); }
});
/** a 1920s block facade: wall + window grid + a cornice band */
const blockTex = (key: string, base: string, cols: number, rows: number, brickish: boolean) => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  if (brickish) for (let y = 0; y < 1024; y += 14) { g.fillStyle = "rgba(60,30,30,.12)"; g.fillRect(0, y, 512, 3); }
  for (let k = 0; k < 40; k++) { g.fillStyle = jit(r, base, 0.08, 5, 0.1); g.globalAlpha = 0.5; g.fillRect(r() * 512, r() * 1024, 40 + r() * 80, 8 + r() * 20); }
  g.globalAlpha = 1; const cw = 512 / cols, rh = 1024 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = i * cw + cw * 0.22, y = j * rh + rh * 0.2;
    g.fillStyle = (i + j) % 3 ? "#3a4058" : "#e8d8a8"; g.fillRect(x, y, cw * 0.56, rh * 0.52); g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(x, y, cw * 0.56, rh * 0.52);
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y + rh * 0.24, cw * 0.56, 4); g.fillStyle = "#f4ecd8"; g.fillRect(x - 6, y + rh * 0.52, cw * 0.56 + 12, 9); }
  g.fillStyle = "rgba(40,30,40,.25)"; g.fillRect(0, 0, 512, 22);
});
const shopTex = (key: string, col: string) => ctex(key, 512, 256, (g, r) => {
  g.fillStyle = "#3a3040"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#e8d8a8"; g.fillRect(30, 60, 200, 170); g.fillRect(282, 60, 200, 170); g.fillStyle = "#6a5040"; g.fillRect(240, 60, 32, 196);
  for (let k = 0; k < 10; k++) { g.fillStyle = jit(r, ["#d04a3a", "#4a7ab0", "#e0b040", "#5a9a5a"][k % 4], 0.1, 6, 0.1); g.fillRect(40 + (k % 5) * 38, 150 + Math.floor(k / 5) * 40, 28, 32); g.fillRect(292 + (k % 5) * 38, 150 + Math.floor(k / 5) * 40, 28, 32); }
  g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(30, 60, 200, 170); g.strokeRect(282, 60, 200, 170);
  g.fillStyle = col; g.fillRect(0, 0, 512, 48); for (let x = 20; x < 500; x += 70) { g.fillStyle = "#fbf4e6"; g.fillRect(x, 16, 40, 14); }
});
const awningTex = (key: string, a: string, b: string) => ctex(key, 512, 128, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 33, 128); } g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(0, 100, 512, 28); });
const signTex = () => ctex("telSign", 2048, 256, (g) => {
  g.fillStyle = "#1e2a44"; g.fillRect(0, 0, 2048, 256); g.lineWidth = 16; g.strokeStyle = "#d8b048"; g.strokeRect(14, 14, 2020, 228);
  txt(g, "TELEPHONE  CO.", 1024, 134, 170, "#f4e6c0", KK, 14, 1800, "Georgia, 'Times New Roman', serif");
  for (const x of [120, 1928]) { g.fillStyle = "#d8b048"; g.beginPath(); g.arc(x, 128, 50, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = KK; g.stroke(); g.fillStyle = "#1e2a44"; g.fillRect(x - 10, 92, 20, 70); g.fillRect(x - 30, 150, 60, 14); g.beginPath(); g.ellipse(x, 92, 22, 10, 0, 0, 7); g.fill(); }
});
const woodHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = jit(r, base, 0.06, 4, 0.08); g.globalAlpha = 0.5; g.fillRect(0, y, 512, 2 + r() * 2); }
  g.globalAlpha = 1; for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(40,20,10,.3)"; g.lineWidth = 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 20 * (r() - 0.5), 340, y + 20 * (r() - 0.5), 512, y); g.stroke(); }
  for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,20,10,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(r() * 512, r() * 512, 18, 8, 0, 0, 7); g.stroke(); }
});
const panelHD = () => ctex("panel", 512, 512, (g, r) => {
  g.fillStyle = "#6a3e24"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = jit(r, "#7e4a2c", 0.05, 4, 0.06); g.fillRect(i * 256 + 24, j * 256 + 24, 208, 208); g.lineWidth = 8; g.strokeStyle = "rgba(30,14,8,.6)"; g.strokeRect(i * 256 + 24, j * 256 + 24, 208, 208); g.strokeStyle = "rgba(255,220,180,.2)"; g.lineWidth = 4; g.strokeRect(i * 256 + 32, j * 256 + 32, 192, 192); }
});
const plasterHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 90; k++) { g.fillStyle = jit(r, base, 0.05, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
const tilesHD = (key: string, a: string, b: string, n = 8) => ctex(key, 512, 512, (g, r) => { const s = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = jit(r, (i + j) % 2 ? a : b, 0.04, 3, 0.05); g.fillRect(i * s, j * s, s, s); } g.strokeStyle = "rgba(40,30,40,.25)"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); } });
const cityDayTex = () => ctex("cityDay30", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#86aee0"); gr.addColorStop(1, "#e4e0d0"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 22; k++) { const x = r() * 1024, w = 60 + r() * 100, h = 100 + r() * 260; g.fillStyle = jit(r, k % 2 ? "#c8b8a0" : "#a89078", 0.12, 8, 0.1); g.fillRect(x, 512 - h, w, h); g.strokeStyle = "rgba(36,23,38,.5)"; g.lineWidth = 4; g.strokeRect(x, 512 - h, w, h);
    g.fillStyle = "rgba(60,70,100,.5)"; for (let yy = 512 - h + 14; yy < 500; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 18) g.fillRect(xx, yy, 9, 12); }
  g.fillStyle = "#6a5a5a"; g.fillRect(0, 490, 1024, 22);
});
/** the street seen from the office window: a long horizontal strip (wrapped), sliding by in world.ts */
export const streetStripTex = () => wrap(ctex("streetStrip", 2048, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8ab4e4"); gr.addColorStop(0.55, "#dcdcd0"); gr.addColorStop(1, "#dcdcd0"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  let x = 0; while (x < 2048) { const w = 140 + r() * 160, h = 220 + r() * 230; g.fillStyle = jit(r, ["#c8a890", "#9aa4b8", "#d8c8a8", "#a89098", "#b86a50"][Math.floor(r() * 5)], 0.1, 6, 0.1); g.fillRect(x, 512 - h, w - 6, h);
    g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(x, 512 - h, w - 6, h);
    for (let yy = 512 - h + 20; yy < 430; yy += 46) for (let xx = x + 16; xx < x + w - 36; xx += 40) { g.fillStyle = "#3a4058"; g.fillRect(xx, yy, 22, 28); }
    g.fillStyle = jit(r, "#d04a3a", 0.1, 8, 0.1); g.fillRect(x + 10, 400, w - 26, 18); x += w; }
  g.fillStyle = "#6a5048"; g.fillRect(0, 440, 2048, 72); g.fillStyle = "#c8c0b4"; g.fillRect(0, 432, 2048, 12);
  for (let k = 0; k < 14; k++) { const px = r() * 2048; g.fillStyle = "#5a3a22"; g.fillRect(px, 250, 10, 190); g.fillRect(px - 30, 258, 70, 8); } // telephone poles
  for (let k = 0; k < 5; k++) { const cx = r() * 2048; g.fillStyle = ["#1c1a22", "#3a2a4a", "#2a3a2a"][k % 3]; g.beginPath(); g.roundRect(cx, 452, 130, 34, 10); g.fill(); g.beginPath(); g.roundRect(cx + 26, 428, 70, 30, 8); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(cx + 28, 488, 14, 0, 7); g.arc(cx + 104, 488, 14, 0, 7); g.fill(); }
}));
const chalkboardTex = () => ctex("chalkboard", 1024, 640, (g, r) => {
  g.fillStyle = "#2c3a32"; g.fillRect(0, 0, 1024, 640); for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(255,255,255,.04)"; g.beginPath(); g.ellipse(r() * 1024, r() * 640, 80, 20, r(), 0, 7); g.fill(); }
  g.strokeStyle = "#f2efe2"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round";
  // the building as a chalk sketch: 8 floors of windows
  g.strokeRect(120, 120, 260, 420); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) g.strokeRect(140 + j * 48, 140 + i * 50, 28, 30);
  // a big X + a wrecking ball on a chain
  g.strokeStyle = "#ff7a6a"; g.lineWidth = 16; g.beginPath(); g.moveTo(90, 100); g.lineTo(410, 560); g.moveTo(410, 100); g.lineTo(90, 560); g.stroke();
  g.strokeStyle = "#f2efe2"; g.lineWidth = 6; g.beginPath(); g.moveTo(470, 60); g.lineTo(520, 230); g.stroke(); g.fillStyle = "#f2efe2"; g.beginPath(); g.arc(524, 262, 36, 0, 7); g.fill();
  txt(g, "DEMOLISH?", 760, 200, 96, "#f2efe2", KK, 0, 460, "'Comic Sans MS', 'Chalkboard', Arial, sans-serif");
  txt(g, "+ REBUILD", 760, 320, 80, "#ffd27a", KK, 0, 460, "'Comic Sans MS', 'Chalkboard', Arial, sans-serif");
  txt(g, "1929", 760, 450, 90, "#9ad8ff", KK, 0, 460, "'Comic Sans MS', 'Chalkboard', Arial, sans-serif");
});
const blueprintTex = () => ctex("blueprint", 1024, 640, (g) => {
  g.fillStyle = "#2a5ab0"; g.fillRect(0, 0, 1024, 640); g.strokeStyle = "rgba(230,240,255,.18)"; g.lineWidth = 2; for (let x = 0; x < 1024; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke(); } for (let y = 0; y < 640; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = "#eef4ff"; g.lineWidth = 8; g.strokeRect(560, 200, 220, 160); g.setLineDash([18, 12]); g.strokeRect(160, 280, 160, 220); g.setLineDash([]);
  // the turn arrow + the slide arrow
  g.lineWidth = 12; g.beginPath(); g.arc(670, 280, 150, -2.6, -1.2); g.stroke(); g.beginPath(); g.moveTo(560, 420); g.lineTo(350, 420); g.stroke();
  g.fillStyle = "#eef4ff"; g.beginPath(); g.moveTo(330, 420); g.lineTo(370, 396); g.lineTo(370, 444); g.fill();
  txt(g, "90°", 600, 90, 80, "#ffd27a", KK, 0); txt(g, "100 FT WEST", 455, 480, 54, "#eef4ff", KK, 0);
  txt(g, "VONNEGUT, BOHN & MUELLER", 512, 590, 34, "#cfe0ff", KK, 0);
});
const jackFieldTex = () => ctex("jackField", 1024, 512, (g) => {
  g.fillStyle = "#4a2a1a"; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 24; i++) { const x = 30 + i * 41, y = 30 + j * 58; g.fillStyle = "#e8d8b0"; g.fillRect(x - 14, y - 8, 28, 40); g.fillStyle = "#14100c"; g.beginPath(); g.arc(x, y + 6, 7, 0, 7); g.fill(); g.fillStyle = "#7a6a4a"; g.beginPath(); g.arc(x, y + 24, 5, 0, 7); g.fill(); }
});
const portraitTex = () => ctex("portrait", 256, 320, (g) => {
  g.fillStyle = "#3a2a3a"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#c8a070"; g.beginPath(); g.ellipse(128, 130, 56, 70, 0, 0, 7); g.fill(); g.fillStyle = "#e8e0d8"; g.beginPath(); g.ellipse(128, 160, 50, 18, 0, 0, Math.PI); g.fill();
  g.fillStyle = "#2a2a33"; g.fillRect(50, 210, 156, 110); g.lineWidth = 16; g.strokeStyle = "#c8a048"; g.strokeRect(8, 8, 240, 304);
});
const shackTex = () => ctex("shackWall", 512, 512, (g, r) => { g.fillStyle = "#8a6a4a"; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 42) { g.fillStyle = jit(r, "#9a7a52", 0.08, 5, 0.1); g.fillRect(x + 2, 0, 38, 512); g.fillStyle = "rgba(40,20,10,.5)"; g.fillRect(x, 0, 3, 512); } });
/** the big wall calendar: page for day d (0 = OCT 14 .. 31 = NOV 15) */
/** page d: 0 = OCT 14 .. 17 = OCT 31, 18 = NOV 1 .. 32 = NOV 15 */
export const calTex = (d: number) => ctex(`cal${d}`, 384, 512, (g) => {
  const day = d <= 17 ? 14 + d : d - 17, mon = d <= 17 ? "OCT" : "NOV";
  g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 384, 512); g.fillStyle = "#c8282e"; g.fillRect(0, 0, 384, 140);
  for (let x = 40; x < 384; x += 60) { g.fillStyle = "#3a3440"; g.beginPath(); g.arc(x, 18, 10, 0, 7); g.fill(); }
  txt(g, mon, 192, 82, 96, "#fbf6e8", KK, 10); txt(g, String(day), 192, 320, 230, "#241726", KK, 0);
  txt(g, "1930", 192, 470, 54, "#c8282e", KK, 0); g.lineWidth = 14; g.strokeStyle = KK; g.strokeRect(7, 7, 370, 498);
});
const clockTex = () => ctex("clockFace", 256, 256, (g) => {
  g.fillStyle = "#fbf6e8"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = KK; g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke(); }
});
const chalkLineTex = () => wrap(ctex("chalkLine", 1024, 128, (g) => {
  g.clearRect(0, 0, 1024, 128); g.fillStyle = "rgba(248,246,236,.95)"; g.fillRect(0, 56, 1024, 10);
  for (let i = 0; i <= 32; i++) { const x = i * 32, big = i % 4 === 0; g.fillRect(x - 3, big ? 24 : 40, 6, big ? 72 : 40); }
  g.font = "900 30px 'Comic Sans MS', Arial"; g.textAlign = "center"; for (let i = 0; i < 8; i++) g.fillText(`${15 * (i + 1)}"`, i * 128 + 64, 116);
}));

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** street: the building (posed by world.ts), its rollers (spin) + jack levers (turn), the calendar page, the clock hands */
  bld: THREE.Group; bldRollers: THREE.Mesh[]; bldLevers: THREE.Object3D[];
  calMats: THREE.MeshBasicMaterial[]; hands: THREE.Object3D[];
  /** board: the blueprint sheet (scaled by unroll), the building model */
  blueprint: THREE.Mesh; model: THREE.Group;
  /** crib: the moving underside (girders + runner beams + cribbing), rollers, jack levers, the roller slid in */
  cribTop: THREE.Group; cribRollers: THREE.Mesh[]; cribLevers: THREE.Object3D[]; newRoller: THREE.Mesh;
  /** inside: the window strip (scrolls), switchboard lamps (blink) */
  strip: THREE.Texture; swLamps: THREE.Mesh[];
  lamps: THREE.Mesh[];
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const M = {
    road: lamb({ map: wrap(brickRoadHD()) }), pave: lamb({ map: wrap(paveHD()) }), dirt: lamb({ map: wrap(dirtHD()) }), kerb: lamb({ color: "#a8a098" }),
    steel: phong({ color: "#9aa0ac", shininess: 60, specular: "#ffffff" }), steelDark: phong({ color: "#4a4e5a", shininess: 30 }), rust: lamb({ color: "#8a4a32" }),
    timber: lamb({ map: wrap(woodHD("timber", "#a8784a")) }), timberDark: lamb({ map: wrap(woodHD("timberDark", "#6a4a30")) }),
    lime: lamb({ map: wrap(ashlarHD("lime", "#e8dcc0", "#c8b898")) }), limeLight: lamb({ map: wrap(ashlarHD("limeL", "#f2e8d0", "#d4c6a8")) }),
    granite: lamb({ map: wrap(ashlarHD("granite", "#a8a0a0", "#7a7078")) }), interior: glow(1.0, 0.86, 0.66), interiorDim: glow(0.6, 0.5, 0.42),
    black: lamb({ color: "#22202a" }), wood: lamb({ color: "#8a5a36" }), woodDark: lamb({ color: "#4a2e1e" }), cream: lamb({ color: "#f4ead6" }),
    red: lamb({ color: "#c8282e" }), white: lamb({ color: "#f4f0e6" }), brass: phong({ color: "#d8a83a", shininess: 80, specular: "#fff0c0" }),
    pole: lamb({ color: "#5a3a22" }), glass: glow(0.75, 0.85, 1.0),
  };

  // ===================== the building (local: centre of the footprint at ground, front face +z) =====================
  const bld = new THREE.Group(); const bldRollers: THREE.Mesh[] = []; const bldLevers: THREE.Object3D[] = [];
  {
    const b = new Batch();
    // ---- crib: steel girder grid under the base, timber cribbing stacks, a runner beam on each rail line, rollers between ----
    b.add(bx(-BW - 0.2, CRIB - 0.45, -BD - 0.2, BW + 0.2, CRIB, BD + 0.2), M.steelDark);                       // the base girder slab
    for (const x of [-BW, -BW / 2, 0, BW / 2, BW]) b.add(bx(x - 0.25, 1.1, -BD, x + 0.25, CRIB - 0.45, BD), M.steelDark); // cross girders
    const runZ = [-BD + 0.6, -BD / 2, 0, BD / 2, BD - 0.6];
    for (const z of runZ) b.add(bx(-BW - 0.3, 0.48, z - 0.35, BW + 0.3, 0.74, z + 0.35, 1.2), M.timberDark);     // runner beams on the rollers
    for (const x of [-BW + 0.4, -BW / 2, 0, BW / 2, BW - 0.4]) for (const z of runZ) for (let k = 0; k < 2; k++) {  // crossed cribbing stacks up to the girders
      const y = 0.74 + k * 0.18, along = k % 2 === 0; b.add(along ? bx(x - 0.9, y, z - 0.3, x + 0.9, y + 0.18, z + 0.3, 1) : bx(x - 0.3, y, z - 0.9, x + 0.3, y + 0.18, z + 0.9, 1), M.timber); }
    for (const z of runZ) b.add(bx(-BW - 0.2, 0, z - 0.42, BW + 0.2, 0.06, z + 0.42), M.timberDark);                // sole timbers on the ground (move with it, read as the track)
    // ---- the building body: base storey in granite, limestone shaft, belt course, cornice, parapet ----
    const face = (W: number, bays: number[], m: THREE.Matrix4) => { // a facade in face coords (u along, y up, w outward from the wall plane)
      const fb = (u0: number, y0: number, w0: number, u1: number, y1: number, w1: number, mat: THREE.Material, tile = 1.6) => b.add(bx(u0, y0, w0, u1, y1, w1, tile), mat, m);
      const edges = [-W / 2, ...bays.slice(1).map((x, i) => (x + bays[i]) / 2), W / 2];
      for (let i = 0; i < edges.length; i++) { const u = edges[i], hw = i === 0 || i === edges.length - 1 ? 0.75 : 0.32, uu0 = i === 0 ? u : u - hw, uu1 = i === edges.length - 1 ? u : u + hw;
        fb(uu0, CRIB, -0.35, uu1, FL(1), 0.12, M.granite); fb(uu0, FL(1), -0.35, uu1, BH, 0.08, M.lime); }
      for (let fl = 0; fl < NF; fl++) { const ys = FL(fl) + (fl === 0 ? 0 : HEAD), ye = FL(fl + 1) + SILL; if (fl === 0) fb(-W / 2, CRIB, -0.3, W / 2, CRIB + SILL, 0.05, M.granite);
        fb(-W / 2, ys, -0.3, W / 2, Math.min(ye, BH), 0.0, fl === 0 ? M.granite : M.lime);
        for (const u of bays) fb(u - 1.12, FL(fl) + SILL - 0.08, -0.3, u + 1.12, FL(fl) + SILL, 0.16, M.limeLight); }   // sills
      fb(-W / 2 - 0.1, FL(1) - 0.25, -0.3, W / 2 + 0.1, FL(1) + 0.15, 0.32, M.limeLight);                                     // belt course
      fb(-W / 2 - 0.2, BH - 0.1, -0.3, W / 2 + 0.2, BH + 0.5, 0.75, M.limeLight); fb(-W / 2 - 0.05, BH + 0.5, -0.3, W / 2 + 0.05, BH + 1.3, 0.1, M.lime); // cornice + parapet
      fb(-W / 2, BH - 0.9, -0.3, W / 2, BH - 0.1, 0.05, M.lime);
      for (let fl = 0; fl < NF; fl++) for (const u of bays) { fb(u - 1.05, FL(fl) + HEAD - 0.05, -0.9, u + 1.05, FL(fl) + HEAD + 0.02, -0.82, M.woodDark); // transom bar
        fb(u - 0.03, FL(fl) + SILL, -0.92, u + 0.03, FL(fl) + HEAD, -0.86, M.woodDark); }
      b.add(card(W, BH - CRIB, 0, (BH + CRIB) / 2, -0.95), M.interior, m);                                                   // the lit interior behind the windows
      for (let fl = 1; fl < NF; fl++) fb(-W / 2, FL(fl) - 0.02, -0.95, W / 2, FL(fl) + 0.04, -0.3, M.interiorDim);              // floor slab edges in the recesses
    };
    face(2 * BW, BAYX, mtx(0, 0, BD));                       // front (+z)
    face(2 * BW, BAYX.map((x) => -x), mtx(0, 0, -BD, Math.PI)); // back
    face(2 * BD, BAYZ.map((z) => -z), mtx(-BW, 0, 0, -Math.PI / 2)); // local -x side (faces south after the turn)
    face(2 * BD, BAYZ, mtx(BW, 0, 0, Math.PI / 2));          // local +x side
    b.add(bx(-BW + 0.9, BH - 0.2, -BD + 0.9, BW - 0.9, BH + 0.4, BD - 0.9), M.steelDark);                                   // roof
    b.add(bx(-3, BH, -2, 3, BH + 2.6, 2), M.limeLight); b.add(bx(-3.2, BH + 2.6, -2.2, 3.2, BH + 2.9, 2.2), M.lime);       // roof house
    // the TELEPHONE CO. sign band over the ground floor (front)
    b.add(card(2 * BW - 3.4, 1.0, 0, FL(1) - 0.72, BD + 0.36), glowTex(signTex(), 1.12));
    // the entrance (front, middle bay): bronze doors under a canopy
    b.add(bx(-1.1, CRIB + 0.0, BD - 0.4, 1.1, CRIB + 2.6, BD - 0.32), M.brass); b.add(bx(-1.5, CRIB + 2.6, BD - 0.3, 1.5, CRIB + 2.8, BD + 0.9), M.steelDark);
    b.build(bld);
    // rollers: steel tubes under every runner beam (axis along z), spun by world.ts as the building moves
    const rg = cyl(0.21, 0.9, 14); rg.rotateX(Math.PI / 2);
    const rm = M.steel;
    for (const z of runZ) for (let x = -BW + 0.6; x <= BW - 0.6; x += 1.4) { const m = new THREE.Mesh(rg, rm); m.position.set(x, 0.21 + 0.06, z); m.castShadow = true; bld.add(m); bldRollers.push(m); }
    // horizontal screw jacks along the front + the local -x side: a body on a thrust block, a lever bar through the head
    const jackAt: [number, number, number][] = [[-7.5, BD + 0.75, 0], [-2.5, BD + 0.75, 0], [2.5, BD + 0.75, 0], [7.5, BD + 0.75, 0], [-BW - 0.75, -4, Math.PI / 2], [-BW - 0.75, 3, Math.PI / 2]];
    for (const [x, z, yaw] of jackAt) {
      const j = new THREE.Group(), jb = new Batch();
      jb.add(bx(-0.35, 0, -0.35, 0.35, 0.5, 0.35), M.timberDark); jb.add(cyl(0.2, 0.6, 14), M.steelDark, mtx(0, 0.75, 0, 0, [1, 1, 1], Math.PI / 2));
      jb.add(cyl(0.07, 0.9, 10), M.steel, mtx(0, 0.75, -0.6, 0, [1, 1, 1], Math.PI / 2)); jb.build(j);
      const lev = new THREE.Group(); const lb = new Batch(); lb.add(cyl(0.04, 1.6, 8), M.rust, mtx(0, 0, 0, 0, [1, 1, 1], 0, Math.PI / 2)); lb.add(cyl(0.12, 0.16, 12), M.steelDark, mtx(0, 0, 0, 0, [1, 1, 1], Math.PI / 2)); lb.build(lev);
      lev.position.set(0, 0.75, 0.15); j.add(lev); bldLevers.push(lev);
      j.position.set(x, 0, z); j.rotation.y = yaw; bld.add(j);
    }
    bld.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    groups.street.add(bld);
  }

  // ===================== street =====================
  const calMats: THREE.MeshBasicMaterial[] = [], hands: THREE.Object3D[] = [];
  {
    const G = groups.street, b = new Batch(), X0 = -90, X1 = 60, LOT0 = -50, LOT1 = 16;
    b.add(rect(X0, X1, -5, SOUTH_K, -0.12, 8), M.road);
    b.add(rect(X0, X1, SOUTH_K, SOUTH_F, 0, 4), M.pave); b.add(bx(X0, -0.12, SOUTH_K - 0.1, X1, 0.02, SOUTH_K + 0.1), M.kerb);
    b.add(rect(X0, LOT0, -8, -5, 0, 4), M.pave); b.add(rect(LOT1, X1, -8, -5, 0, 4), M.pave); b.add(bx(X0, -0.12, -5.1, X1, 0.02, -4.9), M.kerb);
    b.add(rect(LOT0, LOT1, -36, -5, -0.02, 10), M.dirt);
    b.add(rect(X0, X1, -80, -36, -0.03, 10), M.dirt);
    // rails on sleepers across the lot, along the slide path (west)
    for (const z of [-7.1, -11.5, -15.5, -19.5, -23.9]) { b.add(bx(LOT0 + 2, 0, z - 0.06, LOT1 - 2, 0.12, z + 0.06), M.steel);
      for (let x = LOT0 + 2.5; x < LOT1 - 2; x += 1.6) b.add(bx(x - 0.12, -0.02, z - 0.5, x + 0.12, 0.05, z + 0.5), M.timberDark); }
    // the chalk measuring line along the south edge of the lot (the snail's track), with inch marks
    { const g = new THREE.PlaneGeometry(36, 0.5); g.rotateX(-Math.PI / 2); g.translate(-26, 0.015, CHALK_Z); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 36 / 1.2);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: chalkLineTex(), transparent: true, depthWrite: false, color: new THREE.Color(1.1, 1.1, 1.1) })); m.layers.set(NOINK); G.add(m); }
    // the brass final-position marker at the building's final south-east corner, chalk cross + the plan line
    { const c = bldLocal(DAYS_T, [-BW, 0, BD]); b.add(cyl(0.22, 0.04, 24), M.brass, mtx(c[0] + 0.45, 0.02, c[2] + 0.45)); b.add(bx(c[0] - 0.1, 0.005, c[2] + 0.42, c[0] + 1.4, 0.02, c[2] + 0.48), M.white); b.add(bx(c[0] + 0.42, 0.005, c[2] - 0.1, c[0] + 0.48, 0.02, c[2] + 1.4), M.white);
      b.add(bx(c[0] + 0.2, 0.02, c[2] + 0.85, c[0] + 1.6, 0.04, c[2] + 0.95), M.steel); for (let i = 0; i < 14; i++) b.add(bx(c[0] + 0.22 + i * 0.1, 0.04, c[2] + 0.85, c[0] + 0.23 + i * 0.1, 0.045, c[2] + (i % 4 ? 0.88 : 0.92)), M.black); }
    // rows of 1920s blocks: south side (facing -z) the whole way, north side only outside the lot
    const fac = [blockTex("blkA", "#c8a890", 3, 6, true), blockTex("blkB", "#b86a50", 3, 6, true), blockTex("blkC", "#d8c8a8", 2, 6, false), blockTex("blkD", "#a89098", 3, 6, false), blockTex("blkE", "#9aa4b8", 4, 7, false)].map((t) => lamb({ map: t }));
    const shops = [shopTex("shopA", "#2e6a4a"), shopTex("shopB", "#8a2a3a"), shopTex("shopC", "#2a4a8a")].map((t) => lamb({ map: t }));
    const awn = [awningTex("awnA", "#fbf4e6", "#2e7a4a"), awningTex("awnB", "#fbf4e6", "#c8282e"), awningTex("awnC", "#f0d070", "#3a4a8a")].map((t) => lamb({ map: t, side: THREE.DoubleSide }));
    const row = (side: 1 | -1, xa: number, xb: number, seed: number) => {
      const zF = side < 0 ? -8 : SOUTH_F; let x = xa, i = seed;
      while (x < xb) {
        const w = 7 + ((i * 37) % 5), h = 10 + ((i * 53) % 12), x1 = Math.min(xb, x + w), d = 12, m = fac[i % fac.length];
        const g = bx(x, 0, zF, x1, h, zF + side * d); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (x1 - x) / 8, uv.getY(k) * h / 16);
        b.add(g, m);
        b.add(bx(x, h, zF - side * 0.25, x1, h + 0.5, zF + side * 0.2), M.limeLight);
        b.add(card(x1 - x - 0.6, 3.0, (x + x1) / 2, 1.6, zF - side * 0.03, side < 0 ? 0 : Math.PI), shops[i % 3]);
        { const ag = new THREE.PlaneGeometry(x1 - x - 1.0, 1.4); ag.rotateX(-Math.PI / 2 + 0.5); ag.translate(0, 0, 0.62); ag.applyMatrix4(mtx((x + x1) / 2, 3.15, zF - side * 0.0, side < 0 ? 0 : Math.PI)); b.add(ag, awn[i % 3]); }
        x = x1; i++;
      }
    };
    row(1, X0, X1, 0); row(-1, X0, LOT0, 3); row(-1, LOT1, X1, 5);
    // the block behind the lot (north), so the high wide is not a void
    for (let x = X0, i = 0; x < X1; i++) { const w = 9 + ((i * 29) % 6), h = 12 + ((i * 41) % 16); const g = bx(x, 0, -40, x + w, h, -52); const uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 8, uv.getY(k) * h / 16); b.add(g, fac[(i + 2) % fac.length]); x += w; }
    // telephone poles along the north kerb (cables from POLE loop into the building: cast.ts), wires between poles
    const poles: V3[] = [[POLE[0], 0, POLE[2]], [33, 0, -5.4], [45, 0, -5.4], [-56, 0, -5.4], [-68, 0, -5.4]];
    for (const [x, , z] of poles) { b.add(cyl(0.16, 11, 10), M.pole, mtx(x, 5.5, z)); for (const y of [9.6, 10.4]) b.add(bx(x - 1.3, y, z - 0.08, x + 1.3, y + 0.14, z + 0.08), M.pole);
      for (const dx of [-1.1, -0.5, 0.5, 1.1]) for (const y of [9.74, 10.54]) b.add(cyl(0.05, 0.16, 8), M.glass, mtx(x + dx, y + 0.08, z)); }
    for (let i = 0; i + 1 < 3; i++) { const p = poles[i], q = poles[i + 1]; for (const y of [9.8, 10.6]) for (const dz of [-0.04, 0.04]) { const L = q[0] - p[0]; b.add(bx(p[0], y - 0.02, p[2] + dz - 0.01, q[0], y, p[2] + dz + 0.01), M.black); void L; } }
    // lamp posts (1930 twin globes) along both kerbs
    for (let x = X0 + 6; x < X1; x += 16) for (const z of [-5.6, SOUTH_K + 0.6]) { if (z < 0 && x > LOT0 && x < LOT1) continue;
      b.add(cyl(0.1, 4.2, 10), M.black, mtx(x, 2.1, z)); b.add(bx(x - 0.5, 4.1, z - 0.05, x + 0.5, 4.2, z + 0.05), M.black);
      for (const dx of [-0.45, 0.45]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), glow(1.9, 1.75, 1.4)); m.position.set(x + dx, 4.45, z); G.add(m); lamps.push(m); } }
    // striped barricades round the lot
    for (let x = LOT0 + 2; x < LOT1; x += 4.2) { if (x > -14 && x < 14) continue; b.add(bx(x - 0.9, 0.75, -4.55, x + 0.9, 0.95, -4.45), M.red); b.add(bx(x - 0.3, 0.75, -4.56, x + 0.3, 0.95, -4.44), M.white);
      for (const dx of [-0.75, 0.75]) b.add(bx(x + dx - 0.04, 0, -4.7, x + dx + 0.04, 0.95, -4.3), M.wood); }
    // parked 1930 cars along the south kerb
    const car = (x: number, col: THREE.Material, yaw = Math.PI / 2) => { const cb = new Batch(), cg = new THREE.Group();
      cb.add(bx(-0.85, 0.35, -2.1, 0.85, 1.05, 2.1), col); cb.add(bx(-0.75, 1.05, -1.2, 0.75, 1.75, 0.6), col); cb.add(bx(-0.7, 1.1, -1.1, 0.7, 1.65, 0.5), M.glass);
      cb.add(bx(-0.95, 0.3, -2.25, 0.95, 0.42, 2.25), M.black); cb.add(bx(-0.5, 0.55, 1.9, 0.5, 1.0, 2.15), M.steel);
      for (const [wx, wz] of [[-0.9, -1.4], [0.9, -1.4], [-0.9, 1.4], [0.9, 1.4]]) cb.add(cyl(0.38, 0.22, 16), M.black, mtx(wx, 0.38, wz, 0, [1, 1, 1], 0, Math.PI / 2));
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow(1.6, 1.5, 1.2)); h.position.set(s * 0.55, 1.05, 2.15); cg.add(h); }
      cb.build(cg); cg.position.set(x, 0, SOUTH_K - 1.4); cg.rotation.y = yaw; G.add(cg); };
    car(-62, lamb({ color: "#2a2a33" })); car(36, lamb({ color: "#3a5a3a" })); car(-40, lamb({ color: "#5a2a3a" }), -Math.PI / 2); car(30, lamb({ color: "#2c3a5c" }), -Math.PI / 2);
    // the site shack (west end of the lot) with the BIG wall calendar facing the street, and the street clock on a post
    { const sg = new THREE.Group(), sb = new Batch(), sw = lamb({ map: rep(shackTex(), 2, 1) });
      sb.add(bx(-2.2, 0, -1.6, 2.2, 2.6, 1.6), sw); sb.add(bx(-2.5, 2.6, -1.9, 2.5, 2.8, 1.9), M.woodDark); sb.add(bx(-0.5, 0, 1.6, 0.5, 2.1, 1.65), M.woodDark);
      sb.build(sg); const cm = glowTex(calTex(0), 1.1); calMats.push(cm); const cal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), cm); cal.position.set(1.35, 1.45, 1.62); cal.layers.set(NOINK); sg.add(cal);
      const cfr = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.12, 0.04), M.woodDark); cfr.position.set(1.35, 1.45, 1.6); sg.add(cfr);
      sg.position.set(SHACK.x, 0, SHACK.z); sg.rotation.y = SHACK.yaw; G.add(sg); }
    { const cg = new THREE.Group(), cb = new Batch(); for (const x of [-1.2, 1.2]) cb.add(cyl(0.1, 7.0, 10), M.woodDark, mtx(x, 3.5, -0.1));
      cb.add(bx(-1.5, 4.0, -0.12, 1.5, 6.8, 0.0), M.woodDark); cb.add(bx(-1.6, 6.8, -0.2, 1.6, 7.0, 0.1), M.red);
      const cm = glowTex(calTex(0), 1.1); calMats.push(cm); const cal = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.8), cm); cal.position.set(-0.65, 5.4, 0.02); cal.layers.set(NOINK); cg.add(cal);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), glowTex(clockTex(), 1.1)); face.position.set(0.72, 5.4, 0.02); face.layers.set(NOINK); cg.add(face);
      cb.add(cyl(0.68, 0.08, 28), M.black, mtx(0.72, 5.4, -0.02, 0, [1, 1, 1], Math.PI / 2));
      for (const [len, wd] of [[0.38, 0.07], [0.55, 0.045]]) { const h = new THREE.Group(); const hm = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.02), M.black); hm.position.y = len / 2 - 0.05; h.add(hm); h.position.set(0.72, 5.4, 0.05); cg.add(h); hands.push(h); }
      cb.build(cg); cg.position.set(...CLOCK); cg.rotation.y = 1.04; G.add(cg); }
    b.build(G);
  }

  // ===================== board (1929 boardroom) =====================
  let blueprint!: THREE.Mesh; const model = new THREE.Group();
  {
    const G = groups.board, b = new Batch(), x0 = -4, x1 = 4, z0 = -3.2, z1 = 3.6, h = 3.2;
    b.add(rect(x0, x1, z0, z1, 0, 2.5), lamb({ map: wrap(tilesHD("boardFloor", "#7a3a2a", "#8a4a32", 6)) }));
    const panel = lamb({ map: rep(panelHD(), 4, 1.4) }), upper = lamb({ map: rep(plasterHD("boardUpper", "#e8d8b8"), 2, 1) });
    b.add(bx(x0, 0, z0 - 0.2, x1, 2.2, z0), panel); b.add(bx(x0, 2.2, z0 - 0.2, x1, h, z0), upper);
    b.add(bx(x0 - 0.2, 0, z0, x0, 2.2, z1), panel); b.add(bx(x0 - 0.2, 2.2, z0, x0, h, z1), upper);
    // right wall: two tall windows onto the city
    b.add(bx(x1, 0, z0, x1 + 0.2, 0.9, z1), panel); b.add(bx(x1, 2.7, z0, x1 + 0.2, h, z1), upper);
    for (const z of [z0, -0.5, 2.2]) b.add(bx(x1, 0.9, z, x1 + 0.2, 2.7, z + (z === z0 ? 0.6 : 0.5)), panel);
    b.add(card(z1 - z0, 1.9, x1 + 0.3, 1.8, (z0 + z1) / 2, -Math.PI / 2), glowTex(cityDayTex(), 1.15));
    { const cm = lamb({ color: "#efe2c6" }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm); }
    b.add(bx(x0, 2.18, z0, x1, 2.26, z0 + 0.06), M.woodDark);
    // the chalkboard in a wooden frame
    b.add(card(2.6, 1.62, CHALK.x, CHALK.y, CHALK.z + 0.02), lamb({ map: chalkboardTex() }));
    b.add(bx(CHALK.x - 1.4, CHALK.y - 0.9, CHALK.z - 0.04, CHALK.x + 1.4, CHALK.y + 0.9, CHALK.z), M.woodDark); b.add(bx(CHALK.x - 1.4, CHALK.y - 0.92, CHALK.z, CHALK.x + 1.4, CHALK.y - 0.86, CHALK.z + 0.12), M.woodDark);
    b.add(card(0.8, 1.0, 2.6, 1.8, z0 + 0.02), lamb({ map: portraitTex() }));
    // the long table + chairs
    b.add(bx(TABLE.x0, TABLE_Y - 0.06, TABLE.z0, TABLE.x1, TABLE_Y, TABLE.z1), lamb({ map: wrap(woodHD("tableTop", "#5a3220")) }));
    for (const [x, z] of [[TABLE.x0 + 0.2, TABLE.z0 + 0.2], [TABLE.x1 - 0.2, TABLE.z0 + 0.2], [TABLE.x0 + 0.2, TABLE.z1 - 0.2], [TABLE.x1 - 0.2, TABLE.z1 - 0.2]]) b.add(bx(x - 0.07, 0, z - 0.07, x + 0.07, TABLE_Y - 0.06, z + 0.07), M.woodDark);
    for (const x of [-1.6, -0.4, 0.8]) { b.add(bx(x - 0.25, 0.45, -1.4, x + 0.25, 0.52, -0.95), M.red); b.add(bx(x - 0.25, 0.52, -1.45, x + 0.25, 1.25, -1.38), M.woodDark); }
    for (const x of [-1.0, 1.2]) b.add(bx(x - 0.25, 0.45, 0.95, x + 0.25, 0.52, 1.4), M.red);
    // papers, inkwell, water jug
    for (const [x, z, r] of [[-1.6, -0.45, 0.2], [-0.4, -0.5, -0.1], [0.8, -0.45, 0.15], [1.2, 0.45, -0.2]] as [number, number, number][]) b.add(bx(-0.15, 0, -0.1, 0.15, 0.005, 0.1), M.cream, mtx(x, TABLE_Y, z, r));
    b.add(cyl(0.08, 0.26, 14), M.glass, mtx(-2.0, TABLE_Y + 0.13, 0.2));
    for (const x of [-1.4, 1.4]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), glow(2.0, 1.75, 1.25)); m.position.set(x, h - 0.55, 0); G.add(m); lamps.push(m); b.add(cyl(0.01, 0.5, 4), M.black, mtx(x, h - 0.25, 0)); }
    b.build(G);
    // the blueprint (unrolled along x by world.ts) and the little building model on it
    { const g = new THREE.PlaneGeometry(1.5, 0.94); g.rotateX(-Math.PI / 2); g.translate(0.75, 0, 0); blueprint = new THREE.Mesh(g, lamb({ map: blueprintTex() })); blueprint.position.set(0.4, TABLE_Y + 0.006, -0.1); blueprint.receiveShadow = true; G.add(blueprint); }
    { const mb = new Batch(); mb.add(bx(-0.18, 0, -0.13, 0.18, 0.52, 0.13), lamb({ map: rep(ashlarHD("lime", "#e8dcc0", "#c8b898"), 0.3, 0.5) })); mb.add(bx(-0.19, 0.52, -0.14, 0.19, 0.55, 0.14), M.limeLight);
      for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { mb.add(bx(-0.15 + j * 0.085, 0.06 + i * 0.065, 0.13, -0.11 + j * 0.085, 0.1 + i * 0.065, 0.135), M.black); }
      mb.build(model); model.position.set(1.55, TABLE_Y + 0.01, 0.15); G.add(model); }
  }

  // ===================== crib (under the building) =====================
  const cribTop = new THREE.Group(); const cribRollers: THREE.Mesh[] = []; const cribLevers: THREE.Object3D[] = [];
  let newRoller!: THREE.Mesh;
  {
    const G = groups.crib, b = new Batch(), x0 = -30, x1 = 16, top = 2.5;
    b.add(rect(x0, x1, -7, 7, 0, 3), M.dirt);
    // stone foundation walls (fixed) at both long sides + the far end
    b.add(bx(x0, 0, -7.4, x1, 3.2, -7), M.granite); b.add(bx(x0, 0, 7, x1, 0.8, 7.4), M.granite); b.add(bx(x0 - 0.4, 0, -7.4, x0, 3.2, 7.4), M.granite);
    for (const z of RAIL_Z) { b.add(bx(x0, 0, z - 0.07, x1, 0.12, z + 0.07), M.steel); for (let x = x0 + 0.5; x < x1; x += 1.3) b.add(bx(x - 0.12, -0.01, z - 0.55, x + 0.12, 0.05, z + 0.55), M.timberDark); }
    // thrust blocks for the jacks (fixed to the ground), at the east end of two rails
    for (const z of [RAIL_Z[1], RAIL_Z[2]]) b.add(bx(4.2, 0, z - 0.5, 5.0, 0.9, z + 0.5), M.timberDark);
    b.build(G);
    // the moving top: girder ceiling + runner beams on every rail + slim cribbing piers (world.ts slides it along -x)
    const tb = new Batch();
    tb.add(bx(x0 - 20, top, -7, x1 + 20, top + 0.4, 7), M.steelDark);
    for (let x = x0 - 20; x < x1 + 20; x += 3) tb.add(bx(x - 0.18, top - 0.4, -7, x + 0.18, top, 7), M.steel);
    for (const z of RAIL_Z) { tb.add(bx(x0 - 20, 0.6, z - 0.3, 4.0, 0.84, z + 0.3, 1.2), M.timberDark);
      for (let x = x0 - 19; x < 3.0; x += 6.4) for (let k = 0; k < 7; k++) { const y = 0.84 + k * 0.18, along = k % 2 === 0; tb.add(along ? bx(x - 0.55, y, z - 0.26, x + 0.55, Math.min(top - 0.4, y + 0.18), z + 0.26, 1) : bx(x - 0.26, y, z - 0.55, x + 0.26, Math.min(top - 0.4, y + 0.18), z + 0.55, 1), M.timber); } }
    tb.build(cribTop); G.add(cribTop);
    // rollers (axis z) on every rail: world.ts moves them at half the top's speed, wrapped, and spins them
    const rg = cyl(0.24, 0.8, 16); rg.rotateX(Math.PI / 2);
    for (const z of RAIL_Z) for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(rg, M.steel); m.position.set(x0 + i * 1.8, 0.12 + 0.24, z); m.userData.x0 = x0 + i * 1.8; m.castShadow = true; G.add(m); cribRollers.push(m); }
    newRoller = new THREE.Mesh(rg, M.steel); newRoller.castShadow = true; G.add(newRoller);
    // two jacks between the thrust blocks and the runner beam ends; levers turned by world.ts
    for (const z of [RAIL_Z[1], RAIL_Z[2]]) { const j = new THREE.Group(), jb = new Batch();
      jb.add(cyl(0.2, 0.55, 14), M.steelDark, mtx(4.6 - 0.45, 0.67, z, 0, [1, 1, 1], 0, Math.PI / 2)); jb.add(cyl(0.07, 0.6, 10), M.steel, mtx(4.0 - 0.3, 0.67, z, 0, [1, 1, 1], 0, Math.PI / 2)); jb.build(j);
      const lev = new THREE.Group(), lb = new Batch(); lb.add(cyl(0.04, 1.6, 8), M.rust, mtx(0, 0, 0)); lb.add(cyl(0.13, 0.16, 12), M.steelDark, mtx(0, 0, 0, 0, [1, 1, 1], 0, Math.PI / 2)); lb.build(lev);
      lev.position.set(3.95, 0.67, z); j.add(lev); cribLevers.push(lev); G.add(j); }
    // hanging work lamps
    for (const [x, z] of [[2, -3], [-4, 0], [-10, 3], [-16, -3], [-22, 0], [7, 3]] as [number, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), glow(3.0, 2.3, 1.3)); m.position.set(x, top - 0.9, z); m.layers.set(NOINK); G.add(m); lamps.push(m);
      const c = new THREE.Mesh(cyl(0.008, 0.45, 4), M.black); c.position.set(x, top - 0.65, z); G.add(c); }
  }

  // ===================== inside (office floor) =====================
  const swLamps: THREE.Mesh[] = []; const strip = streetStripTex();
  {
    const G = groups.inside, b = new Batch(), x0 = -3.2, x1 = WINX, z0 = -3.6, z1 = 3.2, h = 3.1;
    b.add(rect(x0, x1, z0, z1, 0, 2), lamb({ map: wrap(tilesHD("officeFloor", "#5a6a5a", "#4a5a4a", 8)) }));
    const wall = lamb({ map: rep(plasterHD("officeWall", "#e6dcc4"), 2, 1) }), dado = lamb({ map: rep(woodHD("dado", "#7a4a2c"), 3, 1) });
    b.add(bx(x0, 0, z0 - 0.2, x1, 1.0, z0), dado); b.add(bx(x0, 1.0, z0 - 0.2, x1, h, z0), wall);
    b.add(bx(x0 - 0.2, 0, z0, x0, 1.0, z1), dado); b.add(bx(x0 - 0.2, 1.0, z0, x0, h, z1), wall);
    { const cm = lamb({ color: "#efe6d0" }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm); }
    // the window wall (x = WINX): three tall openings onto the painted street (a scrolling strip 4 m outside)
    b.add(bx(x1, 0, z0, x1 + 0.3, 0.85, z1), dado); b.add(bx(x1, 2.75, z0, x1 + 0.3, h, z1), wall);
    const wins = [-2.4, -0.2, 2.0]; let zz = z0; for (const wz of wins) { b.add(bx(x1, 0.85, zz, x1 + 0.3, 2.75, wz - 0.75), wall); zz = wz + 0.75; } b.add(bx(x1, 0.85, zz, x1 + 0.3, 2.75, z1), wall);
    for (const wz of wins) { b.add(bx(x1 - 0.02, 1.78, wz - 0.75, x1 + 0.05, 1.84, wz + 0.75), M.woodDark); b.add(bx(x1 - 0.02, 0.85, wz - 0.03, x1 + 0.05, 2.75, wz + 0.03), M.woodDark); b.add(bx(x1 - 0.2, 0.82, wz - 0.8, x1 + 0.05, 0.88, wz + 0.8), M.woodDark); }
    { const g = new THREE.PlaneGeometry(16, 4.4); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: strip, color: new THREE.Color(1.15, 1.15, 1.15) })); m.position.set(x1 + 4.0, 1.6, 0); m.rotation.y = -Math.PI / 2; m.layers.set(NOINK); G.add(m); strip.repeat.set(2, 1); }
    // the switchboard: a long wooden cabinet, jack field, a keyshelf, blinking lamps
    { const { z, x0: sx0, x1: sx1, y } = SWB; b.add(bx(sx0, 0, z - 0.5, sx1, 0.75, z + 0.25), M.wood); b.add(bx(sx0, 0.75, z - 0.5, sx1, 0.8, z + 0.42), M.woodDark);
      b.add(bx(sx0, 0.8, z - 0.5, sx1, y + 1.2, z - 0.3), M.wood); b.add(card(sx1 - sx0 - 0.2, 1.3, (sx0 + sx1) / 2, y + 0.45, z - 0.29), lamb({ map: jackFieldTex() }));
      b.add(bx(sx0 - 0.05, y + 1.2, z - 0.55, sx1 + 0.05, y + 1.32, z - 0.2), M.woodDark);
      for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(0.4, 0.3, 0.2)); m.position.set(sx0 + 0.2 + i * ((sx1 - sx0 - 0.4) / 17), 0.96, z - 0.28); m.layers.set(NOINK); G.add(m); swLamps.push(m); }
      for (let i = 0; i < 22; i++) b.add(cyl(0.025, 0.08, 8), M.black, mtx(sx0 + 0.15 + i * ((sx1 - sx0 - 0.3) / 21), 0.84, z + 0.18)); // the plugs standing on the keyshelf
      for (const x of [sx0 + 0.6, (sx0 + sx1) / 2, sx1 - 0.6]) { b.add(bx(x - 0.22, 0, z + 0.35, x + 0.22, 0.46, z + 0.75), M.woodDark); } }
    // desks with typewriters, candlestick phones, papers; the clerk's coffee cup (full, flat, steady)
    const desk = (x: number, z: number, yaw: number, cup: boolean) => { const db = new Batch(), dg = new THREE.Group();
      db.add(bx(-0.75, DESK.y - 0.05, -0.45, 0.75, DESK.y, 0.45), M.woodDark); db.add(bx(-0.72, 0, -0.42, -0.4, DESK.y - 0.05, 0.42), M.wood); db.add(bx(0.4, 0, -0.42, 0.72, DESK.y - 0.05, 0.42), M.wood);
      db.add(bx(-0.22, DESK.y, -0.25, 0.22, DESK.y + 0.14, 0.05), M.black); db.add(bx(-0.2, DESK.y + 0.14, -0.2, 0.2, DESK.y + 0.18, -0.05), M.steelDark); db.add(bx(-0.12, DESK.y + 0.14, -0.3, 0.12, DESK.y + 0.3, -0.25), M.cream);
      db.add(cyl(0.06, 0.03, 12), M.black, mtx(0.48, DESK.y + 0.015, -0.05)); db.add(cyl(0.015, 0.28, 8), M.black, mtx(0.48, DESK.y + 0.17, -0.05)); db.add(cyl(0.035, 0.05, 10), M.black, mtx(0.48, DESK.y + 0.33, -0.05));
      db.add(bx(-0.62, DESK.y, 0.05, -0.32, DESK.y + 0.04, 0.35), M.cream);
      if (cup) { db.add(cyl(0.045, 0.09, 14), M.white, mtx(-0.45, DESK.y + 0.045, -0.15)); db.add(cyl(0.04, 0.005, 14), lamb({ color: "#4a2a14" }), mtx(-0.45, DESK.y + 0.088, -0.15)); db.add(cyl(0.07, 0.01, 16), M.white, mtx(-0.45, DESK.y + 0.005, -0.15)); }
      db.build(dg); dg.position.set(x, 0, z); dg.rotation.y = yaw; G.add(dg); };
    desk(DESK.x, DESK.z, Math.PI, true); desk(-1.6, 1.4, Math.PI, false); desk(0.0, 1.6, Math.PI, false);
    // wall calendar (same day as the shack's), clock, filing cabinets, pendant lamps
    { const cm = glowTex(calTex(0), 1.0); calMats.push(cm); const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.64), cm); cal.position.set(x0 + 0.02, 1.85, -1.0); cal.rotation.y = Math.PI / 2; cal.layers.set(NOINK); G.add(cal); }
    b.add(cyl(0.22, 0.06, 24), M.woodDark, mtx(x0 + 0.04, 2.45, 1.0, 0, [1, 1, 1], 0, Math.PI / 2));
    { const face = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), glowTex(clockTex(), 1.0)); face.position.set(x0 + 0.08, 2.45, 1.0); face.rotation.y = Math.PI / 2; face.layers.set(NOINK); G.add(face); }
    for (const z of [2.2, 2.8]) b.add(bx(x0 + 0.02, 0, z - 0.28, x0 + 0.62, 1.3, z + 0.28), lamb({ color: "#5a6a5a" }));
    for (const [x, z] of [[-1.5, -1.4], [1.0, -1.4], [-0.5, 1.4], [2.0, 1.4]] as [number, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), glow(2.1, 1.85, 1.35)); m.position.set(x, h - 0.5, z); G.add(m); lamps.push(m); b.add(cyl(0.008, 0.45, 4), M.black, mtx(x, h - 0.22, z)); }
    b.build(G);
  }

  // ===================== foreground framing props =====================
  const mk = (name: string, fill: (b2: Batch) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
  mk("plant", (b2) => { b2.add(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 12), lamb({ color: "#c87a4a" }), mtx(0, 0.22, 0)); for (let k = 0; k < 7; k++) b2.add(new THREE.SphereGeometry(0.3, 8, 6), lamb({ color: "#2a6a3e" }), mtx(Math.cos(k) * 0.22, 0.75 + (k % 3) * 0.2, Math.sin(k) * 0.22, k, [1, 0.5, 0.6])); });
  mk("chair", (b2) => { b2.add(bx(-0.3, 0.45, -0.3, 0.3, 0.55, 0.3), M.red); b2.add(bx(-0.3, 0.55, 0.22, 0.3, 1.2, 0.3), M.woodDark); for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) b2.add(bx(x - 0.03, 0, z - 0.03, x + 0.03, 0.45, z + 0.03), M.woodDark); });

  // interiors: ceilings and walls must not shade the room from the camera-relative key light
  for (const n of ["board", "inside", "crib"] as SetName[]) groups[n].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.parent?.userData.keepShadow) { m.geometry.computeBoundingSphere(); if (CEIL.has(m.material as THREE.Material) || (m.geometry.boundingSphere?.radius ?? 0) > 1.2) m.castShadow = false; } });
  void STOREY;
  return { groups, fg, bld, bldRollers, bldLevers, calMats, hands, blueprint, model, cribTop, cribRollers, cribLevers, newRoller, strip, swLamps, lamps };
};
