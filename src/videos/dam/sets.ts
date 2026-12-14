// The places of "The Worker Who Cut a Dam Into Three", built procedurally (Batch-merged pieces, painted canvas textures, two-tone
// shading). No model kits.
//   dyke  - the earthen dyke swept along x (tamped-earth crest path, grassy slopes, the river side under water), the breach cut
//           through it (|x| < 12.5: tamped-layer walls, scoured mud floor, slumped clods, two crumbling lips |x| 10..12.5 that
//           fall in on "bigger"), the river's far bank with willows and hills, the dry fields and the flooded paddies south,
//           drowned farmhouses, the worker camp (tents, cooking fire, brushwood stacks, stone baskets, rope coils), bamboo
//           tripods with pulleys on both shoulders, tamping mallets and stakes on the crest
//   farm  - a drowned hamlet: thatched mud farmhouses, a threshing yard, rice paddies with bunds, willows (water from cast/world)
//   pav   - the magistrate's pavilion: stone platform, red columns, railings, curved hip roof, a table with tea, maps and seals,
//           above the valley (the river and the far dyke below)
//   storm - a farmhouse room in a storm: mud walls, beams, the plank door (posed in world.ts), the stormy doorway light
//   study - Shen Kuo's study (desk, scroll with the name written live, inkstone, brushes, shelves, lamp)
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, rng, planksHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, RIVER_Y, GAP_FLOOR, FIELD_Y, CREST_Z0, CREST_Z1, TRIPOD, PAV_Y, STACK_Z } from "./story";
import { ropeHD } from "./plug";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8, r2 = r) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};

// ---------------- painted textures ----------------
/** rammed earth in tamped layers: ochre bands ~25 cm, a dark line between courses, pebbles, root hairs, wet and darker low down */
const layersHD = () => ctex("layersHD", 512, 1024, (g, r) => {
  let y = 0, i = 0;
  while (y < 1024) { const h = 34 + r() * 12; g.fillStyle = jit(r, i % 2 ? "#b48c58" : "#a47c4a", 0.06, 4, 0.1); g.fillRect(0, y, 512, h);
    for (let k = 0; k < 40; k++) { g.fillStyle = jit(r, "#c09a64", 0.1, 5, 0.15); g.fillRect(r() * 512, y + r() * h, 3 + r() * 10, 2 + r() * 3); }
    g.fillStyle = "rgba(70,46,24,.55)"; g.fillRect(0, y + h - 3, 512, 3); g.fillStyle = "rgba(255,236,190,.28)"; g.fillRect(0, y, 512, 3); y += h; i++; }
  for (let k = 0; k < 220; k++) { const x = r() * 512, yy = r() * 1024, s = 2 + r() * 5; g.fillStyle = jit(r, "#8c8678", 0.15); g.beginPath(); g.ellipse(x, yy, s, s * 0.8, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 60; k++) { g.strokeStyle = "rgba(70,50,30,.5)"; g.lineWidth = 1.5; const x = r() * 512, yy = r() * 400; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + 10, yy + 20, x + (r() - 0.5) * 20, yy + 40 + r() * 30); g.stroke(); }
  const gr = g.createLinearGradient(0, 560, 0, 1024); gr.addColorStop(0, "rgba(60,40,20,0)"); gr.addColorStop(1, "rgba(60,40,20,.45)"); g.fillStyle = gr; g.fillRect(0, 560, 512, 464);
});
/** dyke slopes: ochre earth with grass tufts and the odd stone */
const slopeHD = () => ctex("slopeHD", 512, 512, (g, r) => {
  g.fillStyle = "#a09a5e"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, "#a88650", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 520; k++) { const x = r() * 512, y = r() * 512; g.strokeStyle = jit(r, "#7fa048", 0.15, 8, 0.2); g.lineWidth = 3; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x + j * 3, y); g.lineTo(x + j * 3 + (r() - 0.5) * 8, y - 10 - r() * 10); g.stroke(); } }
  for (let k = 0; k < 40; k++) { g.fillStyle = jit(r, "#9a948a", 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 5 + r() * 8, 4 + r() * 5, 0, 0, 7); g.fill(); }
});
/** the crest path: trodden earth, cart ruts, footprints, straw */
const crestHD = () => ctex("crestHD", 512, 512, (g, r) => {
  g.fillStyle = "#c4b496"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, "#b0a084", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 20, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (const y of [170, 340]) { g.fillStyle = "rgba(110,80,46,.18)"; for (let x = 0; x < 512; x += 8) g.fillRect(x, y + Math.sin(x / 40) * 4, 9, 10 + Math.sin(x / 23) * 3); }
  for (let k = 0; k < 70; k++) { g.fillStyle = "rgba(110,80,50,.35)"; const x = r() * 512, y = r() * 512; g.beginPath(); g.ellipse(x, y, 9, 5, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 26, y + 12, 9, 5, 0.2, 0, 7); g.fill(); }
  for (let k = 0; k < 120; k++) { g.strokeStyle = "rgba(240,214,140,.8)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 10); g.stroke(); }
});
/** scoured gap floor: wet dark mud, pebbles, puddle sheen */
const mudHD = () => ctex("gapMud", 512, 512, (g, r) => {
  g.fillStyle = "#6e5434"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 240; k++) { g.fillStyle = jit(r, "#806240", 0.1, 6, 0.15); g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 24, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(210,200,180,.35)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 14 + r() * 30, 4 + r() * 8, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, "#8c8678", 0.15); g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 4, 0, 7); g.fill(); }
});
/** rice paddies: green rows on wet mud, one paddy per tile */
const paddyHD = () => ctex("paddyHD", 512, 512, (g, r) => {
  g.fillStyle = "#7a9a58"; g.fillRect(0, 0, 512, 512);
  for (let y = 10; y < 512; y += 22) for (let x = 6 + (y % 44 ? 0 : 10); x < 512; x += 20) { g.fillStyle = jit(r, "#78a448", 0.1, 6, 0.1); g.beginPath(); g.ellipse(x, y, 8, 10, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(170,200,210,.35)"; g.fillRect(r() * 512, r() * 512, 30 + r() * 50, 4); }
  g.fillStyle = "#a08a5a"; g.fillRect(0, 0, 512, 10); g.fillRect(0, 0, 10, 512);
});
const tentHD = () => ctex("tentHD", 256, 256, (g, r) => {
  g.fillStyle = "#d8ccb0"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 400; k++) { g.fillStyle = jit(r, "#d0c2a2", 0.06); g.fillRect(r() * 256, r() * 256, 4, 4); }
  for (const x of [0, 128]) { g.fillStyle = "rgba(90,70,50,.25)"; g.fillRect(x, 0, 6, 256); }
  g.fillStyle = "rgba(120,90,50,.3)"; g.fillRect(0, 220, 256, 36);
});
const weaveHD = () => ctex("basketWeave", 256, 256, (g) => {
  g.fillStyle = "#b08a50"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 32) { const o = (y / 16) % 2 ? 16 : 0; g.fillStyle = "#c8a466"; g.fillRect(x + o, y + 2, 28, 12); g.fillStyle = "rgba(60,40,20,.5)"; g.fillRect(x + o + 28, y, 4, 16); }
});
const thatchHD = () => ctex("thatchHD", 512, 512, (g, r) => {
  g.fillStyle = "#b8955a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 1400; k++) { const x = r() * 512, y = r() * 512; g.strokeStyle = jit(r, k % 3 ? "#c8a464" : "#8a6a3a", 0.12, 6, 0.15); g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 30 + r() * 30); g.stroke(); }
  for (let y = 0; y < 512; y += 64) { g.fillStyle = "rgba(80,60,30,.4)"; g.fillRect(0, y + 58, 512, 6); }
});
const mudWallHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 600; k++) { g.fillStyle = jit(r, col, 0.07, 5, 0.12); const w = 4 + r() * 14; g.fillRect(r() * 512, r() * 512, w, w * 0.6); }
  for (let k = 0; k < 160; k++) { g.strokeStyle = "rgba(230,200,130,.7)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 10, y + (r() - 0.5) * 4); g.stroke(); }
  for (let k = 0; k < 8; k++) { g.strokeStyle = "rgba(90,60,40,.35)"; g.lineWidth = 2; const x = r() * 512; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < 512; y += 40) g.lineTo(x + (r() - 0.5) * 20, y); g.stroke(); }
});
const plasterHD = (key: string, col: string, band?: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.05, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
  if (band) { g.fillStyle = band; g.fillRect(0, 430, 512, 82); }
});
const latticeHD = (key: string, wood: string, paper: string) => ctex(key, 256, 256, (g) => {
  g.fillStyle = paper; g.fillRect(0, 0, 256, 256); g.strokeStyle = wood; g.lineWidth = 8;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  g.lineWidth = 18; g.strokeRect(0, 0, 256, 256);
});
const tileHD = () => ctex("tileHD", 512, 512, (g, r) => {
  g.fillStyle = "#5c6672"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "#47505c"; g.fillRect(x, 0, 8, 512);
    for (let y = 0; y < 512; y += 64) { g.fillStyle = jit(r, "#76808c", 0.07, 3, 0.1); g.fillRect(x + 12, y + 4, 16, 58); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x + 14, y + 6, 4, 50); g.fillStyle = "rgba(20,24,34,.35)"; g.fillRect(x + 8, y + 58, 24, 6); } }
});
const mapHD = () => ctex("riverMap", 512, 384, (g, r) => {
  g.fillStyle = "#efe2c0"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#b8862e"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(-10, 120); g.bezierCurveTo(150, 60, 300, 220, 530, 140); g.stroke();
  g.strokeStyle = "#6a4a2a"; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, 170); g.bezierCurveTo(150, 110, 300, 270, 530, 190); g.stroke();
  g.strokeStyle = "#c0302a"; g.lineWidth = 8; g.beginPath(); g.arc(262, 196, 26, 0, 7); g.stroke();
  g.fillStyle = "#1a1414"; for (let c = 0; c < 6; c++) for (let k = 0; k < 4; k++) g.fillRect(470 - c * 22, 250 + k * 28, 12, 6 + r() * 8);
});
const scrollPaintHD = () => ctex("scrollPaint", 256, 768, (g, r) => {
  g.fillStyle = "#3a4a5a"; g.fillRect(0, 0, 256, 768); g.fillStyle = "#efe6cf"; g.fillRect(18, 60, 220, 640);
  for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(40,50,60,${0.15 + k * 0.12})`; g.beginPath(); g.moveTo(18, 700); for (let x = 18; x <= 238; x += 10) g.lineTo(x, 640 - k * 90 - 80 * Math.abs(Math.sin(x / 40 + k * 1.7)) - r() * 10); g.lineTo(238, 700); g.fill(); }
  g.fillStyle = "#c0302a"; g.fillRect(190, 90, 22, 22);
});
const bookTex = () => ctex("bookCover", 256, 256, (g) => {
  g.fillStyle = "#3a5a7a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#f2ead6"; g.fillRect(150, 20, 70, 200);
  g.fillStyle = "#1a1414"; g.font = "900 44px 'PingFang SC','Songti SC','Hiragino Sans GB',serif"; g.textAlign = "center";
  ["梦", "溪", "笔", "谈"].forEach((ch, i) => g.fillText(ch, 185, 64 + i * 46));
});
const stormSkyHD = () => ctex("stormSky", 256, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#4a4e78"); gr.addColorStop(0.6, "#8a86a8"); gr.addColorStop(1, "#5a6058"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(40,40,70,${0.3 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 256, r() * 260, 60 + r() * 80, 20 + r() * 30, 0, 0, 7); g.fill(); }
  g.fillStyle = "#3a4a2a"; g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 256; x += 16) g.lineTo(x, 380 - 30 * Math.abs(Math.sin(x / 30)) - r() * 10); g.lineTo(256, 512); g.lineTo(0, 512); g.fill();
});
const doorPlankHD = () => ctex("doorPlank", 256, 512, (g, r) => {
  g.fillStyle = "#7a5634"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 5; i++) { g.fillStyle = jit(r, "#84603a", 0.08, 4, 0.1); g.fillRect(i * 51 + 3, 0, 46, 512); g.fillStyle = "rgba(30,15,10,.6)"; g.fillRect(i * 51, 0, 3, 512); }
  for (const y of [70, 430]) { g.fillStyle = "#5a3e26"; g.fillRect(0, y, 256, 34); g.fillStyle = "#2a2426"; for (let x = 20; x < 256; x += 54) { g.beginPath(); g.arc(x, y + 17, 5, 0, 7); g.fill(); } }
  g.fillStyle = "#c8322a"; g.fillRect(60, 180, 136, 150); g.fillStyle = "#f3c545"; g.font = "900 110px 'PingFang SC','Songti SC',serif"; g.textAlign = "center"; g.fillText("福", 128, 296);
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  lips: THREE.Group[]; door: THREE.Group; scroll: { mesh: THREE.Mesh; cv: HTMLCanvasElement; tex: THREE.CanvasTexture };
  lamps: THREE.Mesh[]; lowered: THREE.Group;
};

// ---------------- the dyke profile (cross-section z -> y), swept along x ----------------
const PROF: [number, number][] = [[-18, GAP_FLOOR - 0.3], [-12.5, -4.2], [-8.5, -1.7], [-6.0, -0.35], [CREST_Z0, 0], [0.5, 0.05], [CREST_Z1, 0], [7.2, -0.4], [11, -2.6], [14.5, -4.1], [17, FIELD_Y]];
/** dyke surface height at z (the profile, linear between points) */
export const profY = (z: number) => { for (let i = 1; i < PROF.length; i++) if (z <= PROF[i][0]) { const [z0, y0] = PROF[i - 1], [z1, y1] = PROF[i]; return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0); } return FIELD_Y; };
/** sweep the profile pts (from index a to b) along x from x0 to x1; uv u = x / tu, v = profile distance / tv */
const sweep = (pts: [number, number][], x0: number, x1: number, tu: number, tv: number, nx = 1) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let acc = 0; const n = pts.length;
  for (let j = 0; j <= nx; j++) { const x = x0 + ((x1 - x0) * j) / nx; acc = 0;
    for (let i = 0; i < n; i++) { if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pos.push(x, pts[i][1], pts[i][0]); uv.push(x / tu, acc / tv); } }
  for (let j = 0; j < nx; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(n + 5 < pos.length / 3 ? 5 : 0) < 0) { const id2: number[] = []; for (let i = 0; i < idx.length; i += 3) id2.push(idx[i], idx[i + 2], idx[i + 1]); g.setIndex(id2); g.computeVertexNormals(); }
  return g;
};
/** the gap wall at x (facing +x when face = 1): the profile polygon down to the floor, uv in metres for the layer texture */
const wallCap = (x: number, face: 1 | -1) => {
  const sh = new THREE.Shape(); sh.moveTo(PROF[0][0], GAP_FLOOR - 0.3); for (const [z, y] of PROF) sh.lineTo(z, y); sh.lineTo(PROF[PROF.length - 1][0], GAP_FLOOR - 0.3); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); uv.setXY(i, z / 6, (y + 6.6) / 6.6); p.setXYZ(i, x, y, z); }
  if (face < 0) { const ix = g.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  g.computeVertexNormals(); return g;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const M = {
    layers: lamb({ map: layersHD(), side: THREE.DoubleSide, emissive: "#4a3218" }), slope: lamb({ map: slopeHD(), side: THREE.DoubleSide }), crest: lamb({ map: crestHD(), side: THREE.DoubleSide }), mud: lamb({ map: rep(mudHD(), 4, 4) }),
    paddy: lamb({ map: rep(paddyHD(), 1, 1) }), bund: lamb({ color: "#9c8a58" }), tent: lamb({ map: tentHD(), side: THREE.DoubleSide }), weave: lamb({ map: weaveHD() }),
    thatch: lamb({ map: thatchHD() }), mudWall: lamb({ map: mudWallHD("mudWall", "#c4a274") }), mudWall2: lamb({ map: mudWallHD("mudWall2", "#b8946a") }),
    bamboo: lamb({ color: "#a8a856" }), bambooDark: lamb({ color: "#7a8040" }), wood: lamb({ color: "#8a6040" }), woodDark: lamb({ color: "#5a3a24" }), woodMid: lamb({ color: "#9a6a40" }),
    rope: lamb({ map: ropeHD() }), stone: lamb({ color: "#a29c90" }), stoneLight: lamb({ color: "#c8c2b4" }), brush: lamb({ color: "#9a7446" }), stalk: lamb({ color: "#d4b864" }),
    leaf: lamb({ color: "#6a9a48" }), leafDark: lamb({ color: "#4e7e3c" }), willow: lamb({ color: "#9ab858" }), bark: lamb({ color: "#6a5040" }),
    hill: lamb({ color: "#8aa074" }), hill2: lamb({ color: "#a6b494" }), hill3: lamb({ color: "#b8c0b4" }), farbank: lamb({ color: "#b49a68" }),
    redCol: lamb({ color: "#a8322a" }), redDark: lamb({ color: "#7a2420" }), tile: lamb({ map: rep(tileHD(), 1, 1), side: THREE.DoubleSide }), ridge: lamb({ color: "#3a424e" }),
    white: lamb({ map: plasterHD("whiteWall", "#f1ece0", "#9a968c") }), lattice: lamb({ map: latticeHD("lat1", "#7a2420", "#f4e8cc") }), latticeDark: lamb({ map: latticeHD("lat2", "#5a3a22", "#efe2c2") }),
    floor: lamb({ map: rep(planksHD(), 3, 3) }), paveStone: lamb({ color: "#bcb5a6" }), cloth: lamb({ color: "#e8e0c8" }), red: lamb({ color: "#c8362c", side: THREE.DoubleSide }),
    clay: lamb({ color: "#b0643c" }), jar: phong({ color: "#4a5a50", specular: "#a0b0a8", shininess: 50 }), bronze: phong({ color: "#7a6a4a", specular: "#e4d4a0", shininess: 40 }),
    paper: lamb({ map: mapHD() }), black: lamb({ color: "#2a2428" }), grass: lamb({ color: "#8aa858" }), earth: lamb({ color: "#c4a676" }), iron: lamb({ color: "#3a3640" }),
    tea: phong({ color: "#e8eef0", specular: "#ffffff", shininess: 60 }), straw: lamb({ color: "#d8b868" }),
  };
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const r = rng(11), U = (a: number, b: number) => a + (b - a) * r();
  // ---- shared builders ----
  const willow = (b: Batch, x: number, y: number, z: number, s = 1) => {
    b.add(rod(V(x, y, z), V(x + 0.3 * s, y + 3.4 * s, z), 0.22 * s, 8, 0.15 * s), M.bark);
    b.add(new THREE.SphereGeometry(1.8 * s, 12, 8), M.willow, mtx(x + 0.3 * s, y + 4.0 * s, z, 0, [1.2, 0.7, 1.2]));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(new THREE.ConeGeometry(0.5 * s, 2.6 * s, 6, 1, true), i % 2 ? M.willow : M.leaf, mtx(x + 0.3 * s + Math.cos(a) * 1.4 * s, y + 2.9 * s, z + Math.sin(a) * 1.4 * s, a, [1, -1, 1])); }
  };
  const tree = (b: Batch, x: number, y: number, z: number, s = 1) => {
    b.add(rod(V(x, y, z), V(x - 0.3 * s, y + 4.2 * s, z), 0.2 * s, 8, 0.12 * s), M.bark);
    for (const [dx, yy, rr] of [[-0.8, 4.4, 1.6], [0.6, 3.8, 1.3], [-0.2, 5.3, 1.2], [0.9, 4.9, 1.0]] as const) b.add(new THREE.IcosahedronGeometry(rr * s, 1), M.leafDark, mtx(x + dx * s, y + yy * s, z, 0, [1.2, 0.8, 1.1]));
  };
  const hills = (b: Batch, list: [number, number, number, number, number][]) => {
    for (const [x, z, rr, h, k] of list) b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), [M.hill, M.hill2, M.hill3][k], mtx(x, -6, z, 0, [rr, h, rr * 0.8]));
  };
  const coil = (b: Batch, x: number, y: number, z: number, s = 1) => { for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.42 * s - i * 0.02, 0.06 * s, 6, 20), M.rope, mtx(x, y + 0.06 * s + i * 0.1 * s, z, 0, [1, 1, 1], Math.PI / 2)); };
  const basket = (b: Batch, x: number, y: number, z: number, s = 1) => { b.add(new THREE.CylinderGeometry(0.36 * s, 0.3 * s, 0.6 * s, 14, 1, true), M.weave, mtx(x, y + 0.3 * s, z));
    b.add(new THREE.CylinderGeometry(0.33 * s, 0.33 * s, 0.05, 14), M.weave, mtx(x, y + 0.03, z));
    for (let k = 0; k < 7; k++) b.add(new THREE.DodecahedronGeometry(0.13 * s, 0), M.stone, mtx(x + U(-0.18, 0.18) * s, y + 0.58 * s + U(0, 0.08), z + U(-0.18, 0.18) * s, U(0, 3), [1, 0.8, 1])); };
  const bundle = (b: Batch, x: number, y: number, z: number, yaw: number, l = 2.4, rr = 0.28) => {
    b.add(new THREE.CylinderGeometry(rr, rr, l, 10).rotateZ(Math.PI / 2), M.brush, mtx(x, y + rr, z, yaw));
    for (const u of [-0.3, 0.3]) b.add(new THREE.TorusGeometry(rr + 0.01, 0.03, 5, 14).rotateY(Math.PI / 2), M.rope, mtx(x + Math.cos(yaw) * u * l, y + rr, z - Math.sin(yaw) * u * l, yaw));
    for (let k = 0; k < 8; k++) { const a = U(0, 6.28), d = U(0, rr); const ex = l / 2 + U(0.05, 0.3); for (const s of [-1, 1]) { const p0 = V(s * l / 2, Math.sin(a) * d, Math.cos(a) * d), p1 = V(s * ex, Math.sin(a) * d * 1.3, Math.cos(a) * d * 1.3); const m = mtx(x, y + rr, z, yaw); b.add(rod(p0, p1, 0.015).applyMatrix4(m), k % 3 ? M.brush : M.stalk); } }
  };
  const brushStack = (b: Batch, x: number, y: number, z: number, yaw: number) => { for (let i = 0; i < 6; i++) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, k = i - [0, 3, 5][row]; bundle(b, x - Math.sin(yaw) * (k - (2 - row) / 2 + 0.5 * row) * 0.56 + 0, y + row * 0.48, z - Math.cos(yaw) * (k - (2 - row) / 2 + 0.5 * row) * 0.56, yaw); } };
  const tent = (b: Batch, x: number, y: number, z: number, yaw: number, w = 2.4, d = 3.2, h = 1.9) => {
    const m = mtx(x, y, z, yaw);
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(d, Math.hypot(w / 2, h)); g.rotateX(-Math.PI / 2 + s * Math.atan2(h, w / 2) * -1); g.rotateY(Math.PI / 2); g.translate(s * w / 4, h / 2, 0); b.add(g.applyMatrix4(m), M.tent); }
    const back = new THREE.BufferGeometry().setFromPoints([V(-w / 2, 0, -d / 2), V(w / 2, 0, -d / 2), V(0, h, -d / 2)]); back.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); back.computeVertexNormals(); b.add(back.applyMatrix4(m), M.tent);
    b.add(rod(V(0, h, -d / 2 - 0.2), V(0, h, d / 2 + 0.2), 0.04).applyMatrix4(m), M.woodDark);
    for (const s of [-1, 1]) b.add(rod(V(0, 0, s * (d / 2 + 0.15)), V(0, h + 0.15, s * (d / 2 + 0.15)), 0.04).applyMatrix4(m), M.woodDark);
  };
  const farmhouse = (b: Batch, x: number, y: number, z: number, yaw: number, w = 6, d = 4.5, h = 2.6) => {
    const m = mtx(x, y, z, yaw), A = (g: THREE.BufferGeometry, mat: THREE.Material, l = mtx(0, 0, 0)) => b.add(g, mat, new THREE.Matrix4().multiplyMatrices(m, l));
    A(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 2.2), M.mudWall);
    A(boxGeo(V(-0.55, 0, d / 2 - 0.02), V(0.55, 1.9, d / 2 + 0.04)), M.woodDark);
    for (const sx of [-1.8, 1.8]) A(new THREE.PlaneGeometry(0.8, 0.6), M.latticeDark, mtx(sx, 1.5, d / 2 + 0.03));
    const rf = new THREE.ConeGeometry(1, 1, 4, 1); rf.rotateY(Math.PI / 4); A(rf, M.thatch, mtx(0, h + 1.15, 0, 0, [w * 0.78, 2.3, d * 0.84]));
    A(rod(V(-w * 0.32, h + 2.3, 0), V(w * 0.32, h + 2.3, 0), 0.12), M.woodDark);
  };
  const tripod = (b: Batch, head: V3, s: 1 | -1) => {
    const [hx, hy, hz] = head, H = V(hx, hy, hz);
    for (const [fx, fz] of [[hx + s * 2.2, hz - 1.6], [hx + s * 2.8, hz + 2.6], [hx - s * 1.4, hz + 1.9]] as [number, number][]) { b.add(rod(V(fx, 0, fz), H, 0.09, 8, 0.07), M.bamboo); for (let k = 1; k < 5; k++) { const p = V(fx + (hx - fx) * k / 5, hy * k / 5, fz + (hz - fz) * k / 5); b.add(new THREE.TorusGeometry(0.085, 0.022, 4, 10), M.bambooDark, mtx(p.x, p.y, p.z, 0, [1, 1, 1], Math.PI / 2)); } }
    b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16).rotateX(Math.PI / 2), M.woodDark, mtx(hx, hy - 0.25, hz, Math.PI / 2)); // pulley wheel
    for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.16, 0.05, 5, 12), M.rope, mtx(hx, hy + 0.05 - i * 0.06, hz, 0, [1, 1, 1], Math.PI / 2)); // lashing
  };

  // ===== dyke =====
  const lips: THREE.Group[] = [];
  const lowered = new THREE.Group();
  {
    const b = new Batch(), G = groups.dyke, GW = 7.5;
    const crestPts = PROF.slice(4, 7), riverPts = PROF.slice(0, 5), landPts = PROF.slice(6);
    for (const [x0, x1] of [[-420, -GW], [GW, 420]]) {
      b.add(sweep(crestPts, x0, x1, 6, 6), M.crest); b.add(sweep(riverPts, x0, x1, 6, 6), M.slope); b.add(sweep(landPts, x0, x1, 6, 6), M.slope);
    }
    b.add(wallCap(-GW, -1), M.layers); b.add(wallCap(GW, 1), M.layers);
    // gap floor (scoured mud) and slumped clods, roots and broken reeds along the wall feet
    { const fl = new THREE.PlaneGeometry(2 * GW, 36); fl.rotateX(-Math.PI / 2); b.add(fl, M.mud, mtx(0, GAP_FLOOR, -1)); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = U(-14, 14), sz = U(0.4, 1.1); b.add(new THREE.DodecahedronGeometry(1, 0), M.layers, mtx(s * (GW - U(0.2, 1.2)), GAP_FLOOR + sz * 0.3, z, U(0, 3), [sz * 1.2, sz * 0.7, sz])); }
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, z = U(-5, 6); b.add(rod(V(s * GW, U(-1.2, -0.1), z), V(s * (GW - U(0.3, 0.9)), U(-2, -0.6), z + U(-0.3, 0.3)), 0.02), M.bark); }
    // fields south (dry beyond the flood fan), bunds, the flooded paddies under the pond
    { const fl = new THREE.PlaneGeometry(900, 420); fl.rotateX(-Math.PI / 2); const uv = fl.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 900 / 24, uv.getY(i) * 420 / 18); b.add(fl, M.paddy, mtx(0, FIELD_Y, 17 + 210)); }
    for (let x = -300; x <= 300; x += 24) b.add(boxGeo(V(x - 0.3, FIELD_Y, 17), V(x + 0.3, FIELD_Y + 0.5, 420)), M.bund);
    for (let z = 35; z <= 420; z += 18) b.add(boxGeo(V(-300, FIELD_Y, z - 0.3), V(300, FIELD_Y + 0.5, z + 0.3)), M.bund);
    // river bed (seen through the gap mouth) and the far bank: a low earth bank, willows, hills
    { const bed = new THREE.PlaneGeometry(900, 400); bed.rotateX(-Math.PI / 2); b.add(bed, M.mud, mtx(0, GAP_FLOOR - 0.4, -210)); }
    { const fb = sweep([[-260, -6], [-205, -1.2], [-200, 0.8], [-170, 1.2]].map(([z, y]) => [z, y]) as [number, number][], -600, 600, 10, 6); b.add(fb, M.farbank); }
    for (let i = 0; i < 46; i++) { const x = U(-400, 400), z = U(-214, -196); (i % 3 ? willow : tree)(b, x, 1.0, z, U(1.2, 2.0)); }
    hills(b, [[-200, -330, 140, 40, 1], [40, -380, 180, 60, 2], [260, -320, 140, 45, 1], [-420, -300, 160, 50, 2], [420, -360, 170, 55, 2], [-120, 480, 200, 45, 2], [220, 520, 220, 50, 2]]);
    // farmhouses out in the flood (half drowned) and on the dry fields, willows, a village beyond
    for (const [x, z, yaw, k] of [[-34, 58, 0.3, 0], [26, 74, -0.4, 1], [-12, 104, 0.1, 0], [48, 118, 0.6, 1], [-66, 92, -0.2, 1], [80, 150, 0.2, 0], [-110, 140, 0.4, 0], [130, 96, -0.3, 1]] as [number, number, number, number][])
      farmhouse(b, x, FIELD_Y + (Math.abs(x) < 60 ? -0.6 : 0), z, yaw, k ? 7 : 5.5, k ? 5 : 4.2);
    for (let i = 0; i < 30; i++) { const x = U(-260, 260), z = U(40, 260); (i % 2 ? willow : tree)(b, x, FIELD_Y, z, U(0.9, 1.5)); }
    for (let i = 0; i < 14; i++) willow(b, U(-200, -40) * (i % 2 ? 1 : -1), FIELD_Y, U(18, 30), U(0.9, 1.2));
    // the worker camp on the dry field west of the flood: tents, cooking fire, brushwood stacks, stone baskets, coils
    for (const [x, z, yaw] of [[-34, 23, 0.2], [-41, 25, -0.1], [-27.5, 27, 0.5], [44, 24, -0.3], [52, 27, 0.1]] as [number, number, number][]) tent(b, x, FIELD_Y, z, yaw);
    { const fx = -36.5, fz = 19.5; for (let k = 0; k < 8; k++) { const a = k * 0.785; b.add(new THREE.DodecahedronGeometry(0.16, 0), M.stone, mtx(fx + Math.cos(a) * 0.45, FIELD_Y + 0.08, fz + Math.sin(a) * 0.45)); }
      for (const a of [0, 2.1, 4.2]) b.add(rod(V(fx + Math.cos(a) * 0.7, FIELD_Y, fz + Math.sin(a) * 0.7), V(fx, FIELD_Y + 1.3, fz), 0.03), M.woodDark);
      b.add(new THREE.SphereGeometry(0.32, 12, 8, 0, 6.3, 0, 1.9), M.iron, mtx(fx, FIELD_Y + 0.75, fz)); }
    for (const [x, z, yaw] of [[-24, 9.5, 0.1], [-50, 11, 0.4], [-80, 9, -0.2], [28, 10, -0.3], [34, 12.5, 0.2]] as [number, number, number][]) brushStack(b, x, profY(z), z, yaw);
    // crest dressing: rope coils, stone baskets, stakes, tamping mallets, loose bundles; (keep the action spots clear)
    for (const [x, z] of [[-20, 4.6], [-25, -3.8], [-33, 5.2], [-48, 5.0], [-68, 4.9], [-86, 4.4], [20.5, 4.8], [26, -3.6], [36, 4.5]] as [number, number][]) coil(b, x, 0, z, U(0.8, 1.1));
    for (const [x, z] of [[-22.5, 5.1], [-23.2, 4.2], [-29, -3.9], [-52, -3.6], [-71, -3.9], [24, 5.0], [24.8, 4.1], [30, -4.0], [42, 5.0]] as [number, number][]) basket(b, x, 0, z);
    for (let i = 0; i < 40; i++) { const x = (i % 2 ? 1 : -1) * U(14, 120), z = i % 3 ? -4.7 : 5.7; b.add(rod(V(x, -0.4, z), V(x + U(-0.1, 0.1), 0.9, z), 0.06, 6, 0.045), M.woodDark); }
    for (const [x, z, yaw] of [[-27, 5.3, 0.3], [31, -4.2, 1.2], [-90, -4.0, 0.2]] as [number, number, number][]) { b.add(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 10), M.stone, mtx(x, 0.21, z)); b.add(rod(V(x, 0.4, z), V(x + Math.cos(yaw) * 0.2, 1.5, z + Math.sin(yaw) * 0.2), 0.04), M.wood); }
    for (const [x, z, yaw] of [[-18.6, -4.2, 0.1], [-92, 4.8, 0.2], [27.5, 5.3, -0.2], [46, -3.8, 0.1]] as [number, number, number][]) bundle(b, x, 0, z, yaw);
    // bamboo tripods on both shoulders, with the lowering ropes coiled at their feet
    tripod(b, [TRIPOD[0][0], TRIPOD[0][1], TRIPOD[0][2]], -1); tripod(b, [TRIPOD[1][0], TRIPOD[1][1], TRIPOD[1][2]], 1);
    coil(b, -18.5, 0, -0.4, 1.2); coil(b, 18.5, 0, -0.4, 1.2);
    // reeds along the river margin
    for (let i = 0; i < 160; i++) { const x = U(-300, 300); if (Math.abs(x) < 30) continue; const z = U(-9.2, -7.6), h = U(0.8, 1.6); b.add(rod(V(x, RIVER_Y - 0.2, z), V(x + U(-0.15, 0.15), RIVER_Y + h, z + U(-0.1, 0.1)), 0.025, 4, 0.012), M.leaf); }
    b.build(G);
    // the two crumbling lips of the gap (|x| 10..12.5): fall in on "bigger" (posed in world.ts about their outer bottom edge)
    for (const s of [-1, 1]) {
      const lg = new THREE.Group(), lb = new Batch(), x0 = s < 0 ? -7.5 : 6, x1 = s < 0 ? -6 : 7.5;
      lb.add(sweep(crestPts, x0, x1, 6, 6), M.crest); lb.add(sweep(riverPts, x0, x1, 6, 6), M.slope); lb.add(sweep(landPts, x0, x1, 6, 6), M.slope);
      lb.add(wallCap(s * 6, s < 0 ? -1 : 1), M.layers);
      lb.build(lg); lg.userData.s = s; G.add(lg); lips.push(lg);
    }
    G.add(lowered); void STACK_Z;
  }

  // ===== farm: the drowned hamlet (water from world.ts / cast.ts) =====
  {
    const b = new Batch(), G = groups.farm, Y = -0.9;
    { const fl = new THREE.PlaneGeometry(600, 600); fl.rotateX(-Math.PI / 2); const uv = fl.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 25, uv.getY(i) * 33); b.add(fl, M.paddy, mtx(0, Y, 0)); }
    for (let x = -120; x <= 120; x += 22) b.add(boxGeo(V(x - 0.3, Y, -200), V(x + 0.3, Y + 0.55, 200)), M.bund);
    for (const [x, z, yaw, k] of [[-5.5, -9, 0.15, 1], [5.5, -14, -0.25, 0], [-13, -22, 0.4, 0], [14, -4, -0.6, 1], [-16, 2, 0.9, 0], [2, -30, 0.1, 1], [24, -26, -0.2, 0]] as [number, number, number, number][]) farmhouse(b, x, Y, z, yaw, k ? 7 : 5.5, k ? 5 : 4.2, 2.8);
    for (let i = 0; i < 22; i++) (i % 2 ? willow : tree)(b, U(-60, 60), Y, U(-70, -20), U(0.9, 1.4));
    for (const [x, z] of [[-2, -4], [9, -8], [-9, -15]] as [number, number][]) { b.add(new THREE.CylinderGeometry(0.5, 0.6, 1.2, 12), M.clay, mtx(x, Y + 0.6, z)); }
    hills(b, [[-120, -260, 140, 40, 1], [80, -300, 160, 55, 2], [260, -220, 120, 40, 2]]);
    b.build(G);
  }

  // ===== pav: the magistrate's pavilion above the river =====
  {
    const b = new Batch(), G = groups.pav;
    { const gr = new THREE.PlaneGeometry(80, 40); gr.rotateX(-Math.PI / 2); b.add(gr, M.grass, mtx(0, 0, 14)); }
    { const cl = sweep([[-6.5, 0.02], [-9, -3], [-16, -14], [-30, -26]], -60, 60, 6, 6); b.add(cl, M.slope); }
    // the valley below: the river, the far dyke line, hills
    { const rv = new THREE.PlaneGeometry(900, 220); rv.rotateX(-Math.PI / 2); b.add(rv, lamb({ map: rep(ctex("pavRiver", 4, 4, (g) => { g.fillStyle = "#b08850"; g.fillRect(0, 0, 4, 4); }), 1, 1) }), mtx(0, -26, -150)); }
    { const dk = sweep([[-60, -26], [-70, -22], [-74, -22], [-84, -26]], -400, 400, 10, 6); b.add(dk, M.slope); }
    hills(b, [[-160, -320, 160, 45, 1], [60, -360, 200, 60, 2], [260, -300, 160, 45, 1]]);
    for (let i = 0; i < 18; i++) tree(b, U(-40, 40), 0, U(6, 30), U(0.9, 1.3));
    // platform, steps, columns, railings, roof
    b.add(boxGeo(V(-4.6, 0, -3.4), V(4.6, PAV_Y, 3.4), 1.5), M.stoneLight);
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(-1.6, 0, 3.4), V(1.6, PAV_Y - i * 0.3, 3.4 + 0.45 * (3 - i)), 1.5), M.stoneLight);
    { const fl = new THREE.PlaneGeometry(9, 6.6); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor, mtx(0, PAV_Y + 0.01, 0)); }
    for (const x of [-4.1, -1.4, 1.4, 4.1]) for (const z of [-3.0, 3.0]) b.add(new THREE.CylinderGeometry(0.2, 0.23, 3.2, 12), M.redCol, mtx(x, PAV_Y + 1.6, z));
    for (const z of [-3.0, 3.0]) b.add(boxGeo(V(-4.5, PAV_Y + 3.2, z - 0.22), V(4.5, PAV_Y + 3.6, z + 0.22)), M.redDark);
    for (const x of [-4.1, 4.1]) b.add(boxGeo(V(x - 0.22, PAV_Y + 3.2, -3.2), V(x + 0.22, PAV_Y + 3.6, 3.2)), M.redDark);
    for (const [x0, x1, z] of [[-4.1, -1.6, -3.0], [1.6, 4.1, -3.0], [-4.1, -1.6, 3.0], [1.6, 4.1, 3.0]] as [number, number, number][]) { b.add(boxGeo(V(x0, PAV_Y + 0.85, z - 0.06), V(x1, PAV_Y + 0.95, z + 0.06)), M.redDark); for (let x = x0 + 0.3; x < x1; x += 0.3) b.add(boxGeo(V(x - 0.03, PAV_Y, z - 0.03), V(x + 0.03, PAV_Y + 0.85, z + 0.03)), M.redDark); }
    for (const x of [-1.4, 1.4]) b.add(boxGeo(V(x - 0.02, PAV_Y + 0.85, -3.06), V(x + 0.02, PAV_Y + 0.95, -2.94)), M.redDark);
    { const hr = hipRoof(6.4, 4.6, PAV_Y + 3.6, 2.6, 0.9, 0.45); b.add(hr.g, M.tile); b.add(rod(V(-hr.rl - 0.2, PAV_Y + 6.3, 0), V(hr.rl + 0.2, PAV_Y + 6.3, 0), 0.18), M.ridge);
      for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.2, 0.8, 8), M.ridge, mtx(s * (hr.rl + 0.3), PAV_Y + 6.75, 0, 0, [1, 1, 1], 0, -s * 0.5));
      for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) { const c = V(sx * 6.4, hr.Y(1, 0) + 0.15, sz * 4.6); b.add(rod(V(sx * hr.rl, PAV_Y + 6.25, 0), c, 0.11, 6), M.ridge); } }
    // table: maps, seals, tea; a banner pole with the river commission's flag
    b.add(boxGeo(V(-1.4, PAV_Y + 0.74, -1.4), V(1.4, PAV_Y + 0.8, -0.6)), M.woodDark);
    for (const x of [-1.3, 1.3]) for (const z of [-1.3, -0.7]) b.add(boxGeo(V(x - 0.05, PAV_Y, z - 0.05), V(x + 0.05, PAV_Y + 0.74, z + 0.05)), M.woodDark);
    b.add(new THREE.PlaneGeometry(0.9, 0.65).rotateX(-Math.PI / 2), M.paper, mtx(-0.3, PAV_Y + 0.805, -1.0, 0.1));
    for (const [x, z] of [[0.7, -0.9], [0.95, -1.15]] as [number, number][]) b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.07, 10), M.tea, mtx(x, PAV_Y + 0.84, z));
    b.add(new THREE.SphereGeometry(0.11, 12, 10), M.tea, mtx(0.45, PAV_Y + 0.9, -1.15, 0, [1, 0.85, 1])); b.add(rod(V(0.55, PAV_Y + 0.9, -1.15), V(0.66, PAV_Y + 0.98, -1.15), 0.015), M.tea);
    b.add(boxGeo(V(1.1, PAV_Y + 0.8, -1.35), V(1.22, PAV_Y + 0.92, -1.23)), M.red);
    b.add(rod(V(-4.9, 0, 2.6), V(-4.9, 6.5, 2.6), 0.06), M.woodDark);
    b.build(G);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), M.red); flag.position.set(-4.2, 6.0, 2.6); G.add(flag);
    for (const [x, z] of [[-4.1, 3.0], [4.1, 3.0], [-4.1, -3.0], [4.1, -3.0]] as [number, number][]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), lamb({ color: "#e04a2a", emissive: "#ff5a28", emissiveIntensity: 1.2 })); m.scale.set(1, 1.2, 1); m.position.set(x, PAV_Y + 2.9, z + (z > 0 ? 0.3 : -0.3)); G.add(m); lamps.push(m); }
  }

  // ===== storm: a farmhouse room, the plank door (hinge x -0.75 at z -1.5) =====
  const door = new THREE.Group();
  {
    const b = new Batch(), G = groups.storm;
    { const fl = new THREE.PlaneGeometry(12, 10); fl.rotateX(-Math.PI / 2); b.add(fl, M.mud, mtx(0, 0, 2)); }
    b.add(boxGeo(V(-4.5, 0, -1.8), V(-0.8, 3.2, -1.5), 2), M.mudWall2); b.add(boxGeo(V(0.8, 0, -1.8), V(4.5, 3.2, -1.5), 2), M.mudWall2); b.add(boxGeo(V(-0.8, 2.25, -1.8), V(0.8, 3.2, -1.5), 2), M.mudWall2);
    b.add(boxGeo(V(-4.5, 0, -1.8), V(-4.2, 3.2, 5), 2), M.mudWall2); b.add(boxGeo(V(4.2, 0, -1.8), V(4.5, 3.2, 5), 2), M.mudWall2);
    for (const x of [-0.92, 0.82]) b.add(boxGeo(V(x, 0, -1.85), V(x + 0.12, 2.3, -1.45)), M.woodDark); b.add(boxGeo(V(-0.95, 2.22, -1.85), V(0.95, 2.36, -1.45)), M.woodDark);
    for (let x = -4; x <= 4; x += 1.3) b.add(boxGeo(V(x - 0.1, 3.0, -1.8), V(x + 0.1, 3.2, 5)), M.woodDark);
    // a water jar, a straw rain-cape on a peg, a hoe, baskets, a little oil lamp on a shelf
    b.add(new THREE.SphereGeometry(0.4, 14, 10), M.jar, mtx(-2.6, 0.38, -0.9, 0, [1, 1.1, 1])); b.add(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 14), M.jar, mtx(-2.6, 0.8, -0.9));
    b.add(new THREE.ConeGeometry(0.5, 1.1, 10, 1, true), M.straw, mtx(2.3, 1.6, -1.45)); b.add(rod(V(1.4, 0, -1.4), V(1.6, 1.8, -1.45), 0.03), M.wood);
    b.add(boxGeo(V(-3.4, 1.4, -1.5), V(-2.4, 1.46, -1.2)), M.woodDark); b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.06, 10), M.clay, mtx(-2.9, 1.5, -1.35));
    basket(b, 2.6, 0, -0.9, 1.1); basket(b, 3.3, 0, -0.5, 0.9);
    // outside: the storm sky + a wet yard and a bent willow beyond the doorway
    b.add(new THREE.PlaneGeometry(30, 4), M.mud, mtx(0, 0, -16, 0, [1, 1, 1], -Math.PI / 2));
    willow(b, 2.5, 0, -8, 1.0); willow(b, -4, 0, -12, 1.2);
    b.build(G);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ map: stormSkyHD(), fog: false, color: new THREE.Color(0.9, 0.9, 1.0) })); sky.position.set(0, 6, -20); sky.layers.set(NOINK); G.add(sky);
    const db = new Batch(); db.add(boxGeo(V(0, 0, -0.06), V(1.52, 2.2, 0.0)), lamb({ map: doorPlankHD() })); db.add(boxGeo(V(1.36, 1.0, 0.0), V(1.44, 1.24, 0.08)), M.iron); db.build(door);
    door.position.set(-0.78, 0.02, -1.5); G.add(door);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.6) })); lamp.scale.set(1, 1.8, 1); lamp.position.set(-2.9, 1.58, -1.35); lamp.layers.set(NOINK); G.add(lamp); lamps.push(lamp);
  }

  // ===== study: Shen Kuo's study (desk at z -0.8) =====
  let scroll: Sets["scroll"];
  {
    const b = new Batch(), G = groups.study;
    const fl = new THREE.PlaneGeometry(14, 14); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor);
    b.add(boxGeo(V(-3.2, 0, -2.8), V(3.2, 3.4, -2.6), 2), M.white);
    b.add(boxGeo(V(-3.2, 0, -2.8), V(-3.0, 3.4, 3), 2), M.white); b.add(boxGeo(V(3.0, 0, -2.8), V(3.2, 3.4, 3), 2), M.white);
    b.add(boxGeo(V(-3.2, 3.3, -2.8), V(3.2, 3.5, 3)), M.woodDark);
    for (const z of [-1.6, 0, 1.6]) b.add(boxGeo(V(-3.2, 3.05, z - 0.12), V(3.2, 3.3, z + 0.12)), M.woodDark);
    for (const x of [-2.95, 2.95]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 3.3, 10), M.redDark, mtx(x, 1.65, -2.45));
    b.add(new THREE.PlaneGeometry(1.6, 1.3), M.latticeDark, mtx(-2.98, 1.7, -0.6, Math.PI / 2));
    b.add(new THREE.PlaneGeometry(1.2, 1.1), M.latticeDark, mtx(1.5, 1.85, -2.58));
    b.add(new THREE.PlaneGeometry(0.62, 1.86), lamb({ map: scrollPaintHD() }), mtx(-1.2, 1.95, -2.58));
    b.add(boxGeo(V(-0.95, 0.76, -1.2), V(0.95, 0.84, -0.4)), M.woodDark);
    for (const x of [-0.88, 0.88]) for (const z of [-1.12, -0.48]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.76, z + 0.05)), M.woodDark);
    b.add(boxGeo(V(0.78, 0.84, -1.12), V(0.92, 0.87, -0.92)), M.black);
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), M.clay, mtx(0.82, 0.92, -0.62));
    for (const dx of [-0.02, 0.015, 0.03]) b.add(rod(V(0.82 + dx, 0.9, -0.62), V(0.82 + dx * 3, 1.12, -0.62 - dx), 0.006), M.woodMid);
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(-0.9, 0.84 + i * 0.035, -1.15), V(-0.62, 0.87 + i * 0.035, -0.95)), lamb({ map: bookTex() }), mtx(0, 0, 0, (i - 1.5) * 0.05));
    b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.05, 12), M.bronze, mtx(-0.75, 0.87, -0.55)); b.add(new THREE.CylinderGeometry(0.015, 0.02, 0.35, 8), M.bronze, mtx(-0.75, 1.02, -0.55));
    b.add(new THREE.CylinderGeometry(0.09, 0.03, 0.04, 12), M.bronze, mtx(-0.75, 1.2, -0.55));
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(2.4, 0.4 + i * 0.62, -2.5), V(2.98, 0.45 + i * 0.62, 0.6)), M.woodDark);
    for (const z of [-2.5, 0.55]) b.add(boxGeo(V(2.4, 0, z), V(2.98, 2.3, z + 0.05)), M.woodDark);
    const rs = rng(5);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) {
      const y = 0.45 + i * 0.62, z = -2.35 + k * 0.32;
      if ((k + i) % 3 === 0) b.add(boxGeo(V(2.5, y, z - 0.1), V(2.9, y + 0.12 + rs() * 0.1, z + 0.12)), lamb({ color: ["#3a5a7a", "#7a3a3a", "#c8b48a"][k % 3] }));
      else for (let j = 0; j < 3; j++) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8).rotateZ(Math.PI / 2), M.cloth, mtx(2.68, y + 0.05 + j * 0.08, z + (j - 1) * 0.07));
    }
    // the scroll on the desk: two wooden rollers, paper written live (world.ts draws the name into the canvas)
    for (const x of [-0.05, 0.85]) b.add(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 10).rotateX(Math.PI / 2), M.woodDark, mtx(x, 0.865, -0.82));
    b.build(G);
    const cv = document.createElement("canvas"); cv.width = 768; cv.height = 432; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.44).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: tex })));
    mesh.position.set(0.4, 0.846, -0.82); G.add(mesh); scroll = { mesh, cv, tex };
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.6) }));
    flame.scale.set(1, 1.8, 1); flame.position.set(-0.75, 1.25, -0.55); flame.layers.set(NOINK); G.add(flame); lamps.push(flame);
  }

  // ===== foreground framing props =====
  {
    const mk = (name: string, fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); fg[name] = g; };
    mk("rope", (b) => { coil(b, 0, 0, 0, 1.3); coil(b, 0.9, 0, 0.4, 1.0); basket(b, -0.8, 0, 0.3, 1.1); b.add(rod(V(-0.4, 0.05, 0.8), V(1.6, 0.05, 0.6), 0.05), M.rope); });
    mk("brush", (b) => { brushStack(b, 0, 0, 0, 0.1); });
    mk("teapot", (b) => { b.add(boxGeo(V(-0.6, -0.06, -0.4), V(0.6, 0, 0.4)), M.woodDark); b.add(new THREE.SphereGeometry(0.15, 14, 10), M.tea, mtx(0, 0.12, 0, 0, [1, 0.85, 1])); b.add(rod(V(0.12, 0.12, 0), V(0.28, 0.24, 0), 0.02), M.tea); for (const x of [-0.35, 0.35]) b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.09, 12), M.tea, mtx(x, 0.05, 0.15)); });
    mk("stones", (b) => { basket(b, 0, 0, 0, 1.3); basket(b, 0.95, 0, -0.3, 1.1); for (let k = 0; k < 6; k++) b.add(new THREE.DodecahedronGeometry(0.2, 0), M.stone, mtx(U(-0.6, 1.4), 0.12, U(0.4, 0.9), U(0, 3))); });
    mk("reeds", (b) => { for (let k = 0; k < 26; k++) { const px = U(-0.7, 0.7), pz = U(-0.4, 0.4), h = U(0.9, 1.7); b.add(rod(V(px, 0, pz), V(px + U(-0.2, 0.2), h, pz), 0.025, 4, 0.012), M.leaf); if (k % 3 === 0) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 6), M.bark, mtx(px, h - 0.05, pz)); } });
    mk("books", (b) => { for (let i = 0; i < 5; i++) b.add(boxGeo(V(-0.2, i * 0.04, -0.15), V(0.2, i * 0.04 + 0.035, 0.15)), lamb({ map: bookTex() }), mtx(0, 0, 0, (i - 2) * 0.08)); b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10).rotateZ(Math.PI / 2), M.cloth, mtx(0.05, 0.24, 0.05)); });
  }
  return { groups, fg, lips, door, scroll: scroll!, lamps, lowered };
};

/** a Chinese hip roof with concave slopes and upturned eave corners: eave half sizes W x D at y0, ridge at y0 + h */
const hipRoof = (W: number, D: number, y0: number, h: number, lift = 0.7, sag = 0.35) => {
  const rl = Math.max(0.3, W - D), R = 6, S = 12, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const face = (P: (s: number, u: number) => [number, number, number]) => {
    const base = pos.length / 3;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const s = -1 + (2 * i) / S, u = j / R; pos.push(...P(s, u)); uv.push(s * W / 1.2, u * 4); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  };
  const Y = (s: number, u: number) => y0 + h * u - sag * Math.sin(Math.PI * u) * (1 - 0.5 * s * s) + lift * (1 - u) ** 3 * Math.abs(s) ** 8;
  face((s, u) => [s * (W + (rl - W) * u), Y(s, u), D * (1 - u)]);
  face((s, u) => [-s * (W + (rl - W) * u), Y(s, u), -D * (1 - u)]);
  face((s, u) => [W + (rl - W) * u, Y(s, u), -s * D * (1 - u)]);
  face((s, u) => [-(W + (rl - W) * u), Y(s, u), s * D * (1 - u)]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return { g, rl, Y };
};
void jit;
