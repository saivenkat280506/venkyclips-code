// The places of "He Raised a Chimp Next to His Own Baby", built procedurally (Batch-merged pieces, painted canvas textures,
// two-tone shading): the nursery (two high chairs), the study (desk, chalkboard, DAY chart), the Florida porch + lawn, the playroom
// (test table, PLEASE SUBSCRIBE letter blocks). No model kits, no real photos.
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, NUR, HC, SEAT, TRAY, STU, DESK, DESK_H, BOARD, CHART, POR, DECK, PLY, TABLE, TABLE_H, BLK, ROW1, ROW2 } from "./story";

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

// ---------------- painted textures ----------------
const woodHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = jit(r, base, 0.06, 4, 0.08); g.globalAlpha = 0.5; g.fillRect(0, y, 512, 2 + r() * 2); }
  g.globalAlpha = 1; for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(40,20,10,.3)"; g.lineWidth = 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 20 * (r() - 0.5), 340, y + 20 * (r() - 0.5), 512, y); g.stroke(); }
  for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,20,10,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(r() * 512, r() * 512, 18, 8, 0, 0, 7); g.stroke(); }
});
const boardsHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = jit(r, base, 0.08, 5, 0.1); g.fillRect(x + 2, 0, 60, 512);
    for (let y = 0; y < 512; y += 5) { g.fillStyle = jit(r, base, 0.08, 4, 0.08); g.globalAlpha = 0.35; g.fillRect(x + 4 + r() * 50, y, 6 + r() * 20, 2); } g.globalAlpha = 1;
    g.fillStyle = "rgba(30,14,6,.55)"; g.fillRect(x, 0, 3, 512); const e = r() * 512; g.fillRect(x, e, 64, 3);
    g.fillStyle = "rgba(30,14,6,.45)"; for (const yy of [e + 20, e - 20]) { g.beginPath(); g.arc(x + 32, (yy + 512) % 512, 3, 0, 7); g.fill(); } }
});
const plasterHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 90; k++) { g.fillStyle = jit(r, base, 0.05, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
/** nursery wallpaper: butter yellow, small blue ducks + stars in a half-drop */
const nurseryPaper = () => ctex("nurPaper", 512, 512, (g, r) => {
  g.fillStyle = "#f6e6a8"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, 0, 22, 512); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + 64 + (j % 2) * 64, y = j * 128 + 64;
    g.fillStyle = "#6a9ad8"; g.beginPath(); g.ellipse(x, y, 22, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 18, y - 14, 10, 0, 7); g.fill(); g.fillStyle = "#f0a030"; g.beginPath(); g.moveTo(x + 27, y - 16); g.lineTo(x + 38, y - 12); g.lineTo(x + 27, y - 9); g.fill();
    g.fillStyle = "#e88a8a"; const sx = x - 50 + r() * 8, sy = y + 50; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = k % 2 ? 4 : 10; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } g.fill(); }
});
/** study wallpaper: deep green stripes */
const studyPaper = () => ctex("stuPaper", 512, 512, (g) => { g.fillStyle = "#3e6a4e"; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 64) { g.fillStyle = "#4a7a5a"; g.fillRect(x, 0, 30, 512); g.fillStyle = "rgba(240,220,160,.35)"; g.fillRect(x + 34, 0, 4, 512); } });
/** playroom wallpaper: pale blue with an ABC border at the top */
const playPaper = () => ctex("plyPaper", 512, 512, (g, r) => { g.fillStyle = "#cfe2f0"; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 40; k++) { g.fillStyle = ["#f0c040", "#e86a6a", "#6ac08a"][k % 3]; g.globalAlpha = 0.5; g.beginPath(); g.arc(r() * 512, r() * 512, 6, 0, 7); g.fill(); } g.globalAlpha = 1; });
const abcBorder = () => ctex("abcBorder", 1024, 128, (g) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 1024, 128); const L = "ABCDEFGHIJ"; for (let i = 0; i < 10; i++) { g.fillStyle = ["#d8443c", "#2a6ad8", "#e8a020", "#2a9a5a"][i % 4]; g.fillRect(i * 102 + 8, 14, 88, 100); txt(g, L[i], i * 102 + 52, 66, 76, "#fbf8ee", KK, 8); } });
/** white clapboard siding */
const clapHD = () => ctex("clapboard", 512, 512, (g, r) => { g.fillStyle = "#f4f0e6"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 32) { g.fillStyle = jit(r, "#f4f0e6", 0.03, 3, 0.05); g.fillRect(0, y, 512, 30); g.fillStyle = "rgba(120,110,150,.35)"; g.fillRect(0, y + 28, 512, 4); g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(0, y + 2, 512, 3); } });
/** a sash window: sky + garden reflections behind white muntins (glows) */
const sashTex = (key: string, night = false) => ctex(key, 256, 384, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, night ? "#ffd89a" : "#bfe0f6"); gr.addColorStop(0.6, night ? "#ffe8c0" : "#eaf6f4"); gr.addColorStop(0.61, night ? "#d8a870" : "#8ac07a"); gr.addColorStop(1, night ? "#b8885a" : "#5a9a5a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(20, 380); g.lineTo(120, 0); g.lineTo(160, 0); g.lineTo(60, 380); g.fill();
  g.strokeStyle = "#f8f6f0"; g.lineWidth = 18; g.strokeRect(0, 0, 256, 384); g.lineWidth = 12; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 384); g.moveTo(0, 192); g.lineTo(256, 192); g.moveTo(0, 96); g.lineTo(256, 96); g.moveTo(0, 288); g.lineTo(256, 288); g.stroke();
});
/** the chalkboard sum: a chimp face + a little house = a stick human ? */
const boardTex = () => ctex("chalkboard", 768, 480, (g, r) => {
  g.fillStyle = "#24382e"; g.fillRect(0, 0, 768, 480); for (let k = 0; k < 60; k++) { g.fillStyle = "rgba(255,255,255,.04)"; g.beginPath(); g.ellipse(r() * 768, r() * 480, 60, 20, r(), 0, 7); g.fill(); }
  g.strokeStyle = "#f4f2ea"; g.lineWidth = 9; g.lineCap = g.lineJoin = "round";
  const c = (x: number, y: number, rr: number) => { g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); };
  c(130, 200, 70); c(62, 190, 24); c(198, 190, 24); g.beginPath(); g.ellipse(130, 236, 40, 26, 0, 0, 7); g.stroke(); c(108, 186, 8); c(152, 186, 8); // chimp
  txt(g, "+", 262, 210, 100, "#f4f2ea", KK, 0);
  g.beginPath(); g.moveTo(320, 260); g.lineTo(320, 180); g.lineTo(380, 120); g.lineTo(440, 180); g.lineTo(440, 260); g.closePath(); g.stroke(); g.strokeRect(366, 206, 28, 54); // house
  txt(g, "=", 500, 200, 100, "#f4f2ea", KK, 0);
  c(600, 130, 34); g.beginPath(); g.moveTo(600, 164); g.lineTo(600, 250); g.moveTo(560, 196); g.lineTo(640, 196); g.moveTo(600, 250); g.lineTo(570, 310); g.moveTo(600, 250); g.lineTo(630, 310); g.stroke(); // stick human
  txt(g, "?", 700, 200, 150, "#f6d060", KK, 0); txt(g, "HUMAN?", 384, 410, 70, "#f4f2ea", KK, 0, 600, "'Comic Sans MS', 'Chalkboard SE', cursive");
});
/** the DAY chart for day d: a grid of 270 day boxes (crossed off up to d), the big counter */
export const chartTex = (d: number) => ctex(`chart${d}`, 512, 640, (g) => {
  g.fillStyle = "#f6efd8"; g.fillRect(0, 0, 512, 640); g.lineWidth = 10; g.strokeStyle = "#2a2230"; g.strokeRect(5, 5, 502, 630);
  txt(g, "GUA + DONALD", 256, 52, 44, "#2a2230", KK, 0, 470, "Georgia, serif");
  txt(g, `DAY ${d}`, 256, 128, 92, d >= 270 ? "#c8282e" : "#2a5ad8", KK, 0, 470);
  txt(g, "of 270", 256, 190, 36, "#6a5a5a", KK, 0, 300, "Georgia, serif");
  for (let i = 0; i < 270; i++) { const x = 26 + (i % 18) * 26.5, y = 226 + Math.floor(i / 18) * 26; g.lineWidth = 2; g.strokeStyle = "#8a7a7a"; g.strokeRect(x, y, 22, 22); if (i < d) { g.strokeStyle = i < 135 ? "#c8282e" : "#2a5ad8"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + 19, y + 19); g.moveTo(x + 19, y + 3); g.lineTo(x + 3, y + 19); g.stroke(); } }
});
/** the wall calendar: 1931, or MARCH 1932 (the end) */
export const calTex = (end: boolean) => ctex(`cal${end ? 1932 : 1931}`, 256, 320, (g) => {
  g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#c8282e"; g.fillRect(0, 0, 256, 86); g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(4, 4, 248, 312);
  txt(g, end ? "MARCH" : "JUNE", 128, 46, 50, "#fbf8ee", KK, 0, 230); txt(g, end ? "1932" : "1931", 128, 130, 60, "#2a2230", KK, 0, 230);
  for (let i = 0; i < 28; i++) { g.fillStyle = "#8a7a7a"; g.fillRect(22 + (i % 7) * 31, 178 + Math.floor(i / 7) * 32, 22, 22); }
});
const mailboxTex = () => ctex("mailboxName", 256, 96, (g) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 256, 96); g.lineWidth = 6; g.strokeStyle = KK; g.strokeRect(3, 3, 250, 90); txt(g, "KELLOGG", 128, 50, 48, "#2a2230", KK, 0, 230, "Georgia, serif"); });
const signTex = () => ctex("floridaSign", 384, 192, (g) => { g.fillStyle = "#2a6a8a"; g.fillRect(0, 0, 384, 192); g.lineWidth = 10; g.strokeStyle = "#f4ecd8"; g.strokeRect(10, 10, 364, 172); txt(g, "ORANGE PARK", 192, 70, 48, "#f4ecd8", KK, 0, 340, "Georgia, serif"); txt(g, "FLORIDA  1931", 192, 135, 40, "#f6d060", KK, 0, 340, "Georgia, serif"); });
/** a letter block face */
export const blockTex = (ch: string, col: string) => ctex(`blk${ch}${col}`, 128, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.lineWidth = 10; g.strokeStyle = "#fbf6e6"; g.strokeRect(10, 10, 108, 108); txt(g, ch, 64, 70, 84, "#fbf8ee", KK, 8); });
const rugTex = () => ctex("rug", 512, 512, (g) => { for (let k = 0; k < 9; k++) { g.fillStyle = ["#d8604a", "#f0c050", "#5a9ad0", "#f4ead6"][k % 4]; g.beginPath(); g.arc(256, 256, 256 - k * 28, 0, 7); g.fill(); } });
const grassTex = () => ctex("lawn", 512, 512, (g, r) => { g.fillStyle = "#6aa84a"; g.fillRect(0, 0, 512, 512); for (let k = 0; k < 900; k++) { g.strokeStyle = jit(r, "#5a9a3e", 0.1, 6, 0.12); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 8); g.stroke(); } });
const shingleTex = () => ctex("shingles", 512, 512, (g, r) => { g.fillStyle = "#5a6a7a"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < 512; x += 48) { g.fillStyle = jit(r, "#6a7a8e", 0.06, 4, 0.08); g.fillRect(x + 2, y + 2, 44, 28); g.fillStyle = "rgba(20,20,40,.35)"; g.fillRect(x, y + 28, 48, 4); } });

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** desk lamp glows (unused flicker list kept for world.ts) */
  lamps: THREE.Mesh[];
  /** study: the DAY chart face + the calendar face (world.ts swaps their maps) */
  chartMat: THREE.MeshBasicMaterial; calMat: THREE.MeshBasicMaterial;
  /** playroom: the 15 letter blocks (PLEASE over SUBSCRIBE), rest positions in userData.rest */
  blocks: THREE.Mesh[];
  /** nursery: the two bowls of mush on the trays */
  bowls: THREE.Group;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const M = {
    maple: lamb({ map: wrap(woodHD("maple", "#c8945a")) }), walnut: lamb({ map: wrap(woodHD("walnut", "#5a3420")) }), black: lamb({ color: "#22202a" }),
    white: lamb({ color: "#f8f6ee" }), cream: lamb({ color: "#f2ead6" }), red: lamb({ color: "#c8382e" }), blue: lamb({ color: "#3a6ac8" }), green: lamb({ color: "#2a7a4a" }),
    brass: phong({ color: "#e0b040", shininess: 80, specular: "#fff0c0" }), china: phong({ color: "#f4f6fa", shininess: 60, specular: "#ffffff" }), mush: lamb({ color: "#e8c860" }),
    paper: lamb({ color: "#fbf6e6" }), leaf: lamb({ color: "#3a8a3a" }), trunk: lamb({ color: "#8a6a4a" }), pink: lamb({ color: "#e86a8a" }),
  };
  const room = (b: Batch, x0: number, x1: number, z0: number, z1: number, h: number, floor: THREE.Material, floorTile: number, lower: THREE.Material, upper: THREE.Material, dado: number, ceilCol: string) => {
    b.add(rect(x0, x1, z0, z1, 0, floorTile), floor);
    for (const [a0, a1, c0, c1] of [[x0, x1, z0 - 0.25, z0], [x0, x1, z1, z1 + 0.25]] as [number, number, number, number][]) { b.add(bx(a0, 0, c0, a1, dado, c1), lower); b.add(bx(a0, dado, c0, a1, h, c1), upper); }
    for (const [a0, a1] of [[x0 - 0.25, x0], [x1, x1 + 0.25]] as [number, number][]) { b.add(bx(a0, 0, z0, a1, dado, z1), lower); b.add(bx(a0, dado, z0, a1, h, z1), upper); }
    const cm = lamb({ color: ceilCol }); CEIL.add(cm); b.add(ceil(x0, x1, z0, z1, h, 2), cm);
    b.add(bx(x0, dado - 0.03, z0, x1, dado + 0.04, z0 + 0.04), M.white); b.add(bx(x0, 0, z0, x1, 0.12, z0 + 0.03), M.white);
  };
  /** a bowl of mush (lathe) */
  const bowl = (b: Batch, x: number, y: number, z: number, s = 1) => { b.add(lathe([[0, 0], [0.05, 0], [0.08, 0.02], [0.1, 0.06], [0.095, 0.065]].map(([r, h]) => [r * s, h * s]) as [number, number][]), M.blue, mtx(x, y, z)); b.add(new THREE.SphereGeometry(0.085 * s, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.mush, mtx(x, y + 0.035 * s, z, 0, [1, 0.45, 1])); };
  /** a 1930s wooden high chair: splayed legs, seat at SEAT, spindle back, a tray at TRAY sticking out to the front */
  const highChair = (b: Batch, x: number, z: number) => {
    for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.22, 0.2], [0.22, 0.2]]) b.add(bx(-0.025, 0, -0.025, 0.025, SEAT, 0.025), M.maple, mtx(x + dx, 0, z + dz, 0, [1, 1, 1], -dz * 0.25, dx * 0.25));
    for (const y of [0.18, 0.36]) { b.add(bx(x - 0.2, y, z + 0.18, x + 0.2, y + 0.03, z + 0.21), M.maple); b.add(bx(x - 0.18, y, z - 0.18, x + 0.18, y + 0.03, z - 0.15), M.maple); }
    b.add(bx(x - 0.19, SEAT - 0.04, z - 0.17, x + 0.19, SEAT, z + 0.17), M.maple);
    for (let i = 0; i < 5; i++) b.add(cyl(0.014, 0.5, 6), M.maple, mtx(x - 0.15 + i * 0.075, SEAT + 0.25, z - 0.17));
    b.add(bx(x - 0.2, SEAT + 0.48, z - 0.2, x + 0.2, SEAT + 0.56, z - 0.15), M.maple);
    for (const s of [-1, 1]) b.add(bx(x + s * 0.2 - 0.02, SEAT, z - 0.15, x + s * 0.2 + 0.02, TRAY, z + 0.25), M.maple);
    b.add(bx(x - 0.26, TRAY - 0.03, z + 0.12, x + 0.26, TRAY, z + 0.42), M.maple); b.add(bx(x - 0.26, TRAY, z + 0.4, x + 0.26, TRAY + 0.03, z + 0.42), M.maple);
  };

  // ===================== nursery =====================
  let bowls!: THREE.Group;
  {
    const G = groups.nursery, b = new Batch(), { x0, x1, z0, z1, h } = NUR;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(boardsHD("nurFloor", "#c8945a")) }), 1.4, lamb({ map: rep(woodHD("nurDado", "#f4efe2"), 3, 1) }), lamb({ map: rep(nurseryPaper(), 3, 1.2) }), 0.9, "#fbf4e0");
    // the window on the back wall (right) with gingham curtains, a crib on the left, a rocking chair + toy shelf on the right
    b.add(card(1.0, 1.25, 1.7, 1.65, z0 + 0.02), glowTex(sashTex("nurWin"), 1.25)); b.add(bx(1.12, 1.0, z0, 2.28, 1.05, z0 + 0.12), M.white);
    for (const s of [-1, 1]) b.add(bx(1.7 + s * 0.58 - 0.1, 1.0, z0 + 0.02, 1.7 + s * 0.58 + 0.1, 2.35, z0 + 0.1), lamb({ color: "#e88a8a" }));
    { const cx = -2.0, cz = -2.2; b.add(bx(cx - 0.65, 0.45, cz - 0.35, cx + 0.65, 0.5, cz + 0.35), M.white); for (let i = 0; i <= 12; i++) { const x = cx - 0.62 + i * 0.103; b.add(cyl(0.015, 0.5, 6), M.white, mtx(x, 0.75, cz + 0.33)); b.add(cyl(0.015, 0.5, 6), M.white, mtx(x, 0.75, cz - 0.33)); }
      for (const s of [-1, 1]) b.add(bx(cx + s * 0.65 - 0.03, 0, cz - 0.36, cx + s * 0.65 + 0.03, 1.1, cz + 0.36), M.white); b.add(bx(cx - 0.65, 0.97, cz + 0.31, cx + 0.65, 1.02, cz + 0.36), M.white); b.add(bx(cx - 0.55, 0.5, cz - 0.3, cx + 0.55, 0.6, cz + 0.3), lamb({ color: "#9ac8f0" })); }
    { const rx = 2.2, rz = -0.9; b.add(bx(rx - 0.28, 0.42, rz - 0.25, rx + 0.28, 0.48, rz + 0.25), M.walnut); b.add(bx(rx - 0.28, 0.48, rz - 0.28, rx + 0.28, 1.2, rz - 0.22), M.walnut); for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.4, 0.02, 6, 20, 1.6), M.walnut, mtx(rx + s * 0.26, 0.42, rz, Math.PI / 2, [1, 1, 1], 0, -0.8 - Math.PI / 2)); }
    { const sx = -2.85, b0 = 1.0; for (const y of [b0, b0 + 0.4]) b.add(bx(sx - 0.15, y, -0.6, sx + 0.15, y + 0.03, 0.6), M.white);
      b.add(new THREE.SphereGeometry(0.1, 12, 10), lamb({ color: "#b8844a" }), mtx(sx, b0 + 0.13, -0.3)); b.add(new THREE.SphereGeometry(0.075, 12, 10), lamb({ color: "#b8844a" }), mtx(sx, b0 + 0.27, -0.3));
      for (let i = 0; i < 4; i++) b.add(bx(-0.05, 0, -0.05, 0.05, 0.1, 0.05), [M.red, M.blue, lamb({ color: "#f0c040" }), M.green][i], mtx(sx, b0 + 0.43, 0.1 + i * 0.12, i * 0.3)); }
    b.add(card(0.7, 0.5, -0.9, 1.7, z0 + 0.02), lamb({ map: ctex("nurPic", 256, 192, (g) => { g.fillStyle = "#fbf6e6"; g.fillRect(0, 0, 256, 192); g.lineWidth = 14; g.strokeStyle = "#b8844a"; g.strokeRect(7, 7, 242, 178); g.fillStyle = "#6a9ad8"; g.beginPath(); g.ellipse(128, 110, 50, 30, 0, 0, 7); g.fill(); g.beginPath(); g.arc(165, 80, 20, 0, 7); g.fill(); }) }));
    // round rug, the two high chairs, the feeding table with the jars
    { const rg = new THREE.CircleGeometry(1.25, 40); rg.rotateX(-Math.PI / 2); rg.translate(0.4, 0.004, 0.4); b.add(rg, lamb({ map: rugTex() })); }
    for (const [x, , z] of HC) highChair(b, x, z);
    { const tx = -1.75, tz = -0.9; b.add(bx(tx - 0.35, 0.72, tz - 0.3, tx + 0.35, 0.76, tz + 0.3), M.white); for (const [a, c] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) b.add(bx(tx + a - 0.025, 0, tz + c - 0.025, tx + a + 0.025, 0.72, tz + c + 0.025), M.white);
      for (let i = 0; i < 3; i++) { b.add(cyl(0.05, 0.12, 12), lamb({ color: "#f4e6b0", transparent: false }), mtx(tx - 0.18 + i * 0.16, 0.82, tz - 0.1)); b.add(cyl(0.052, 0.025, 12), M.red, mtx(tx - 0.18 + i * 0.16, 0.89, tz - 0.1)); }
      b.add(cyl(0.06, 0.16, 12), M.china, mtx(tx + 0.18, 0.84, tz + 0.12)); }
    b.build(G);
    // the bowls on the trays (own group: hidden while a held spoon covers them)
    const bb = new Batch(); for (const [x, , z] of HC) bowl(bb, x + 0.08, TRAY, z + 0.3); bowls = new THREE.Group(); bb.build(bowls); G.add(bowls);
  }

  // ===================== study =====================
  let chartMat!: THREE.MeshBasicMaterial, calMat!: THREE.MeshBasicMaterial;
  {
    const G = groups.study, b = new Batch(), { x0, x1, z0, z1, h } = STU;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(boardsHD("stuFloor", "#7a4a2a")) }), 1.4, lamb({ map: rep(woodHD("stuDado", "#5a3420"), 3, 1) }), lamb({ map: rep(studyPaper(), 3, 1.2) }), 1.0, "#e8dcc0");
    // chalkboard (back wall left) + chalk ledge, the DAY chart + calendar (back wall right)
    { const [bxp, by] = BOARD; b.add(bx(bxp - 0.9, by - 0.58, z0, bxp + 0.9, by + 0.58, z0 + 0.05), M.walnut); b.add(card(1.68, 1.04, bxp, by, z0 + 0.055), lamb({ map: boardTex() })); b.add(bx(bxp - 0.9, by - 0.62, z0, bxp + 0.9, by - 0.57, z0 + 0.12), M.walnut);
      for (let i = 0; i < 3; i++) b.add(cyl(0.012, 0.08, 6), M.white, mtx(bxp - 0.5 + i * 0.12, by - 0.555, z0 + 0.08, 0, [1, 1, 1], 0, Math.PI / 2)); }
    { const [cx, cy] = CHART; b.add(bx(cx - 0.47, cy - 0.58, z0, cx + 0.47, cy + 0.58, z0 + 0.03), M.walnut); chartMat = new THREE.MeshBasicMaterial({ map: chartTex(214), color: new THREE.Color(1.05, 1.05, 1.05) }); const m = new THREE.Mesh(card(0.86, 1.08, cx, cy, z0 + 0.035), chartMat); G.add(m);
      calMat = new THREE.MeshBasicMaterial({ map: calTex(false), color: new THREE.Color(1.05, 1.05, 1.05) }); G.add(new THREE.Mesh(card(0.34, 0.42, cx + 0.8, cy + 0.1, z0 + 0.03), calMat)); }
    // the window (left wall), bookshelf (right wall), the door (left wall, front)
    b.add(card(1.0, 1.3, x0 + 0.02, 1.75, -0.6, Math.PI / 2), glowTex(sashTex("stuWin"), 1.2));
    { const sx = x1 - 0.2; for (let k = 0; k < 5; k++) { const y = 0.3 + k * 0.42; b.add(bx(sx - 0.2, y, -1.6, sx + 0.2, y + 0.03, 0.4), M.walnut); for (let i = 0; i < 12; i++) b.add(bx(-0.12, 0, -0.03, 0.12, 0.26 + ((i * 7 + k) % 5) * 0.02, 0.03), [M.red, M.blue, M.green, lamb({ color: "#c8a060" })][(i + k) % 4], mtx(sx - 0.02, y + 0.03, -1.5 + i * 0.15)); } b.add(bx(sx - 0.2, 0, -1.65, sx + 0.2, 2.4, -1.6), M.walnut); b.add(bx(sx - 0.2, 0, 0.4, sx + 0.2, 2.4, 0.45), M.walnut); }
    b.add(bx(x0, 0, 0.9, x0 + 0.08, 2.1, 1.9), lamb({ map: rep(woodHD("stuDoor", "#6a3a22"), 1, 1) })); b.add(new THREE.SphereGeometry(0.04, 10, 8), M.brass, mtx(x0 + 0.1, 1.0, 1.75));
    // the desk: walnut, green blotter, the open notebook, the stopwatch, a desk lamp (glow), a stack of books, a framed photo
    { const [dx, , dz] = DESK; const wd = lamb({ map: wrap(woodHD("deskWal", "#5a2a18")) });
      b.add(bx(dx - 0.85, DESK_H - 0.06, dz - 0.42, dx + 0.85, DESK_H, dz + 0.42), wd); b.add(bx(dx - 0.85, 0, dz - 0.4, dx - 0.4, DESK_H - 0.06, dz + 0.4), wd); b.add(bx(dx + 0.4, 0, dz - 0.4, dx + 0.85, DESK_H - 0.06, dz + 0.4), wd);
      b.add(rect(dx - 0.7, dx + 0.7, dz - 0.32, dz + 0.32, DESK_H + 0.003, 1), M.green);
      { const pg = new THREE.PlaneGeometry(0.46, 0.32); pg.rotateX(-Math.PI / 2); pg.translate(dx - 0.05, DESK_H + 0.012, dz + 0.12); b.add(pg, lamb({ map: ctex("notebook", 256, 180, (g) => { g.fillStyle = "#fbf6e6"; g.fillRect(0, 0, 256, 180); g.fillStyle = "#c8b898"; g.fillRect(126, 0, 4, 180); for (let y = 24; y < 180; y += 18) { g.fillStyle = "rgba(90,120,200,.5)"; g.fillRect(8, y, 112, 2); g.fillRect(136, y, 112, 2); } g.fillStyle = "#2a2a4a"; for (let y = 20; y < 160; y += 18) { g.fillRect(14, y, 40 + (y * 7) % 60, 4); g.fillRect(142, y, 30 + (y * 13) % 70, 4); } }) })); }
      b.add(cyl(0.07, 0.025, 20), M.brass, mtx(dx + 0.45, DESK_H + 0.013, dz + 0.15)); b.add(cyl(0.012, 0.03, 8), M.brass, mtx(dx + 0.45, DESK_H + 0.02, dz + 0.07, 0, [1, 1, 1], Math.PI / 2));
      b.add(cyl(0.08, 0.02, 14), M.brass, mtx(dx - 0.6, DESK_H + 0.01, dz - 0.2)); b.add(cyl(0.012, 0.4, 6), M.brass, mtx(dx - 0.6, DESK_H + 0.2, dz - 0.2));
      b.add(new THREE.CylinderGeometry(0.07, 0.17, 0.13, 14, 1, true), lamb({ color: "#2a7a4a", side: THREE.DoubleSide }), mtx(dx - 0.6, DESK_H + 0.43, dz - 0.2));
      { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glow(3.0, 2.4, 1.4)); m.position.set(dx - 0.6, DESK_H + 0.39, dz - 0.2); m.layers.set(NOINK); G.add(m); }
      for (let i = 0; i < 3; i++) b.add(bx(-0.16, 0, -0.11, 0.16, 0.05, 0.11), [M.red, M.blue, M.green][i], mtx(dx + 0.55, DESK_H + i * 0.05, dz - 0.22, i * 0.15));
      b.add(bx(dx - 0.3, 0, dz - 1.05, dx + 0.3, 0.46, dz - 0.7), M.green); b.add(bx(dx - 0.3, 0.46, dz - 1.12, dx + 0.3, 1.15, dz - 1.04), wd); }
    b.build(G);
  }

  // ===================== porch (exterior) =====================
  {
    const G = groups.porch, b = new Batch(), { z0, z1, x0, x1 } = POR;
    b.add(rect(-30, 30, -30, 30, 0, 2.0), lamb({ map: wrap(grassTex()) }));
    b.add(rect(-0.55, 0.55, z1, 9, 0.006, 1.2), lamb({ map: wrap(ctex("path", 256, 256, (g, r) => { g.fillStyle = "#d8c8a8"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 40; k++) { g.fillStyle = jit(r, "#c8b890", 0.08, 4, 0.1); g.beginPath(); g.ellipse(r() * 256, r() * 256, 20, 14, r(), 0, 7); g.fill(); } })) }));
    // house: clapboard front + sides, a sash window either side of the green door, the porch deck, columns, porch roof, the shingled roof
    const clap = lamb({ map: rep(clapHD(), 4, 2) });
    b.add(bx(x0 - 1.2, 0, z0 - 6, x1 + 1.2, 4.6, z0), clap);
    b.add(card(1.0, 1.8, 0, DECK + 0.95, z0 + 0.02), lamb({ color: "#2a6a4a" })); b.add(bx(-0.6, DECK, z0, 0.6, DECK + 2.05, z0 + 0.04), M.white); b.add(new THREE.SphereGeometry(0.04, 8, 6), M.brass, mtx(0.35, DECK + 0.95, z0 + 0.06));
    for (const x of [-2.1, 2.1]) { b.add(card(1.1, 1.4, x, DECK + 1.25, z0 + 0.02), glowTex(sashTex("porWin"), 1.15)); for (const s of [-1, 1]) b.add(bx(x + s * 0.72 - 0.16, DECK + 0.5, z0, x + s * 0.72 + 0.16, DECK + 2.0, z0 + 0.06), M.green); }
    b.add(bx(x0, 0, z0, x1, DECK, z1), lamb({ map: rep(boardsHD("deck", "#b88a5a"), 2, 1) })); b.add(bx(x0, 0, z1 - 0.02, x1, DECK, z1 + 0.02), M.white);
    for (let k = 0; k < 3; k++) b.add(bx(-0.7, 0, z1 + k * 0.22, 0.7, DECK - k * 0.14, z1 + (k + 1) * 0.22), M.white);
    for (const x of [-3.4, -1.0, 1.0, 3.4]) { b.add(bx(x - 0.09, DECK, z1 - 0.18, x + 0.09, 2.85, z1), M.white); }
    for (const [a, c] of [[x0, -1.15], [1.15, x1]] as [number, number][]) { b.add(bx(a, DECK + 0.85, z1 - 0.14, c, DECK + 0.9, z1 - 0.06), M.white); for (let x = a + 0.1; x < c; x += 0.16) b.add(bx(x - 0.02, DECK, z1 - 0.12, x + 0.02, DECK + 0.85, z1 - 0.08), M.white); }
    b.add(bx(x0 - 0.2, 2.85, z0, x1 + 0.2, 2.95, z1 + 0.25), M.white);
    { const rg = new THREE.BoxGeometry(x1 - x0 + 3, 0.08, 3.6); rg.applyMatrix4(mtx(0, 5.3, z0 - 1.4, 0, [1, 1, 1], -0.55)); b.add(rg, lamb({ map: rep(shingleTex(), 6, 3) })); }
    b.add(card(1.0, 0.5, 0, 2.6, z1 + 0.26), lamb({ map: signTex() }));
    // the mailbox (KELLOGG) by the path, hibiscus bushes, palms, a picket fence
    b.add(bx(1.55, 0, 2.4, 1.6, 1.05, 2.45), M.white); b.add(bx(1.42, 1.05, 2.25, 1.74, 1.28, 2.62), lamb({ color: "#5a6a8a" })); b.add(card(0.3, 0.11, 1.58, 0.85, 2.46), lamb({ map: mailboxTex() }));
    b.add(bx(1.74, 1.18, 2.5, 1.76, 1.4, 2.53), M.red);
    for (const [x, z, s] of [[-2.4, z1 + 0.5, 1], [-3.2, z1 + 0.6, 0.8], [2.5, z1 + 0.5, 1.1], [3.3, z1 + 0.7, 0.8]] as [number, number, number][]) { b.add(new THREE.SphereGeometry(0.45 * s, 14, 10), M.leaf, mtx(x, 0.35 * s, z, 0, [1.3, 0.85, 1])); for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.06, 8, 6), k % 2 ? M.red : M.pink, mtx(x + Math.cos(k * 1.7) * 0.4 * s, 0.45 * s + Math.sin(k * 2.3) * 0.15, z + Math.sin(k * 1.7) * 0.3 * s)); }
    for (let x = -7; x <= 7; x += 0.25) if (Math.abs(x) > 0.7) b.add(bx(x - 0.04, 0, 6.5, x + 0.04, 0.8, 6.54), M.white);
    b.add(bx(-7, 0.55, 6.53, -0.7, 0.6, 6.57), M.white); b.add(bx(0.7, 0.55, 6.53, 7, 0.6, 6.57), M.white);
    const palm = (bb: Batch, x: number, z: number, hh: number, lean: number) => { for (let k = 0; k < 9; k++) { const u = k / 9; bb.add(cyl(0.16 - 0.04 * u, hh / 9 + 0.02, 8), M.trunk, mtx(x + lean * u * u * hh, (u + 0.5 / 9) * hh, z, 0, [1, 1, 1], 0, -lean * 2 * u)); }
      const tx = x + lean * hh, ty = hh; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const fg2 = new THREE.ConeGeometry(0.28, 1.9, 4); fg2.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.15)); fg2.applyMatrix4(mtx(0, 0.95, 0)); bb.add(fg2, M.leaf, mtx(tx, ty, z, a, [1, 1, 1], 0, 1.95)); } };
    palm(b, -4.4, -0.2, 6.2, 0.08); palm(b, 4.6, 0.4, 5.4, -0.1); palm(b, -6.5, 3.5, 5.0, 0.12); palm(b, 7.5, -4.0, 7.0, -0.05);
    // the playpen on the porch (line 5)
    { const [px, , pz] = [-1.4, 0, -1.3]; for (let i = 0; i <= 8; i++) { const u = -0.5 + i * 0.125; for (const [ax, az] of [[u, -0.5], [u, 0.5], [-0.5, u], [0.5, u]]) b.add(cyl(0.012, 0.5, 5), M.maple, mtx(px + ax, DECK + 0.25, pz + az)); }
      for (const s of [-1, 1]) { b.add(bx(px - 0.52, DECK + 0.48, pz + s * 0.5 - 0.02, px + 0.52, DECK + 0.52, pz + s * 0.5 + 0.02), M.maple); b.add(bx(px + s * 0.5 - 0.02, DECK + 0.48, pz - 0.52, px + s * 0.5 + 0.02, DECK + 0.52, pz + 0.52), M.maple); } }
    b.build(G);
  }

  // ===================== playroom =====================
  const blocks: THREE.Mesh[] = [];
  {
    const G = groups.playroom, b = new Batch(), { x0, x1, z0, z1, h } = PLY;
    room(b, x0, x1, z0, z1, h, lamb({ map: wrap(boardsHD("plyFloor", "#c8a070")) }), 1.4, lamb({ map: rep(woodHD("plyDado", "#f4efe2"), 3, 1) }), lamb({ map: rep(playPaper(), 3, 1.2) }), 0.9, "#f6f0e0");
    b.add(card(6, 0.36, 0, 2.55, z0 + 0.02), lamb({ map: rep(abcBorder(), 3, 1) }));
    b.add(card(1.1, 1.3, -1.6, 1.7, z0 + 0.02), glowTex(sashTex("plyWin"), 1.25));
    { const rg = new THREE.PlaneGeometry(3.2, 2.4); rg.rotateX(-Math.PI / 2); rg.translate(0, 0.004, -0.5); b.add(rg, lamb({ map: ctex("plyRug", 256, 192, (g) => { g.fillStyle = "#5a8ac8"; g.fillRect(0, 0, 256, 192); g.fillStyle = "#f4ead6"; g.fillRect(14, 14, 228, 164); g.fillStyle = "#e86a5a"; g.fillRect(28, 28, 200, 136); }) })); }
    // the low test table: two little chairs behind it, the tray with the cups + spoons, the flash card stand
    { const [tx, , tz] = TABLE; b.add(bx(tx - 0.8, TABLE_H - 0.04, tz - 0.35, tx + 0.8, TABLE_H, tz + 0.35), M.white); for (const [a, c] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]]) b.add(bx(tx + a - 0.03, 0, tz + c - 0.03, tx + a + 0.03, TABLE_H - 0.04, tz + c + 0.03), M.red);
      for (const s of [-1, 1]) { const cx = tx + s * 0.35, cz = tz - 0.62; b.add(bx(cx - 0.16, 0.26, cz - 0.15, cx + 0.16, 0.29, cz + 0.15), M.blue); b.add(bx(cx - 0.16, 0.29, cz - 0.17, cx + 0.16, 0.6, cz - 0.14), M.blue); for (const [a, c] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) b.add(bx(cx + a - 0.02, 0, cz + c - 0.02, cx + a + 0.02, 0.26, cz + c + 0.02), M.blue); }
      for (const s of [-1, 1]) { b.add(cyl(0.045, 0.09, 12), M.china, mtx(tx + s * 0.35 + 0.1, TABLE_H + 0.045, tz + 0.05)); b.add(new THREE.TorusGeometry(0.03, 0.008, 6, 10), M.china, mtx(tx + s * 0.35 + 0.15, TABLE_H + 0.05, tz + 0.05)); bowl(b, tx + s * 0.35 - 0.12, TABLE_H, tz + 0.08, 0.8);
        b.add(bx(-0.01, 0, -0.07, 0.01, 0.01, 0.07), M.china, mtx(tx + s * 0.35 - 0.02, TABLE_H + 0.005, tz + 0.12, 0.4)); }
      b.add(bx(tx + 1.05, 0, tz - 0.05, tx + 1.1, 1.1, tz), M.walnut); b.add(card(0.5, 0.36, tx + 1.08, 0.95, tz + 0.01), lamb({ map: ctex("standCard", 256, 180, (g) => { g.fillStyle = "#fbf6e6"; g.fillRect(0, 0, 256, 180); g.lineWidth = 8; g.strokeStyle = KK; g.strokeRect(4, 4, 248, 172); txt(g, "BALL", 128, 92, 80, "#2a5ad8", KK, 0, 230); }) })); }
    // toy shelf + a rocking horse
    { const sx = x1 - 0.2; for (let k = 0; k < 3; k++) { const y = 0.35 + k * 0.45; b.add(bx(sx - 0.2, y, -2.0, sx + 0.2, y + 0.03, -0.4), M.white); for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry(0.09, 12, 8), [M.red, M.blue, lamb({ color: "#f0c040" }), M.green][(i + k) % 4], mtx(sx, y + 0.12, -1.8 + i * 0.4)); } }
    { const hx = -2.2, hz = -1.8; b.add(new THREE.SphereGeometry(0.3, 14, 10), lamb({ color: "#f4ead6" }), mtx(hx, 0.6, hz, 0, [1.4, 0.7, 0.7])); b.add(new THREE.SphereGeometry(0.16, 12, 8), lamb({ color: "#f4ead6" }), mtx(hx + 0.4, 0.9, hz, 0, [1.3, 0.8, 0.7])); b.add(new THREE.TorusGeometry(0.6, 0.03, 6, 20, 1.4), M.red, mtx(hx, 0.62, hz, 0, [1, 1, 1], 0, Math.PI + 0.85)); for (const s of [-1, 1]) b.add(cyl(0.03, 0.4, 6), M.red, mtx(hx + s * 0.25, 0.32, hz)); }
    b.build(G);
    // the letter blocks on the rug in front of the table: PLEASE on top of SUBSCRIBE
    const cols = ["#d8443c", "#2a6ad8", "#e8a020", "#2a9a5a"];
    const rows: [string, number][] = [[ROW1, 1], [ROW2, 0]];
    let n = 0;
    for (const [w, r] of rows) for (let i = 0; i < w.length; i++) {
      const col = cols[(i + r) % 4], face = lamb({ map: blockTex(w[i], col) }), side = lamb({ color: col });
      const m = new THREE.Mesh(new THREE.BoxGeometry(BLK * 0.97, BLK * 0.97, BLK * 0.97), [side, side, side, side, face, side]);
      const x = (i - (w.length - 1) / 2) * BLK, y = BLK / 2 + r * BLK, z = -0.12;
      m.position.set(x, y, z); m.userData.rest = [x, y, z]; m.userData.i = n++; m.castShadow = true; G.add(m); blocks.push(m);
    }
  }

  // ===================== foreground framing props =====================
  const mk = (name: string, fill: (b2: Batch, g: THREE.Group) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2, g); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
  mk("palm", (b2) => { for (let k = 0; k < 6; k++) b2.add(cyl(0.14 - 0.02 * k, 0.7, 8), M.trunk, mtx(0.05 * k * k * 0.1, 0.35 + k * 0.7, 0)); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const fg2 = new THREE.ConeGeometry(0.3, 2.2, 4); fg2.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.15)); fg2.applyMatrix4(mtx(0, 1.1, 0)); b2.add(fg2, M.leaf, mtx(0.1, 4.2, 0, a, [1, 1, 1], 0, 1.9)); } });

  // interiors: ceilings and big walls must not shade the room from the camera-relative key light
  for (const n of names) groups[n].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.parent?.userData.keepShadow && !(m.userData.rest)) { m.geometry.computeBoundingSphere(); if (CEIL.has(m.material as THREE.Material) || (m.geometry.boundingSphere?.radius ?? 0) > 1.2) m.castShadow = false; } });
  return { groups, fg, lamps, chartMat, calMat, blocks, bowls };
};
