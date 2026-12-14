// The places of "Why a Builder Bribed a Wife With Gold" (Hangzhou, Wuyue kingdom, 10th century), built procedurally in the
// planes style: Batch-merged pieces (one draw call per material), painted HD canvas textures (ctex + rng + jit from paint.ts),
// two-tone shading (twoTone from shade.ts). No model kits.
//   site  - Brahma Heaven Temple: paved court, main hall + side halls with curved tile roofs, ochre temple wall, timber pile,
//           tile stacks, gin pole, stone lanterns, incense burner, willows and the West Lake hills (the pagoda is pagoda.ts)
//   yu    - Yu Hao's house: white wall with a moon gate and black tile coping, courtyard, plum tree, open workshop + bench
//   lane  - the builder's lane at dusk: white walls with stepped gables, doors, red lanterns, laundry pole
//   study - Shen Kuo's study: desk, inkstone, brushes, lamp, books, shelves, lattice window, landscape scroll
// Story props built here and posed by world.ts: the 3D gold hairpin, the shoebox / six-faces box, the push arrow.
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, rng, stoneHD, planksHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3 } from "./story";
import { tileHD, timberHD } from "./pagoda";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8, r2 = r) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};

// ---------------- painted textures ----------------
const plasterHD = (key: string, col: string, band?: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.05, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
  for (let k = 0; k < 18; k++) { g.fillStyle = "rgba(120,110,100,.08)"; g.fillRect(r() * 512, 0, 6 + r() * 20, 512); }   // rain streaks
  if (band) { g.fillStyle = band; g.fillRect(0, 430, 512, 82); for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, band, 0.08, 4, 0.1); g.fillRect(r() * 512, 430 + r() * 82, 8, 6); } }
});
const earthHD = () => ctex("earthHD", 512, 512, (g, r) => {
  g.fillStyle = "#c8b28a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, "#b49c74", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 5 + r() * 18, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 120; k++) { g.fillStyle = "rgba(240,220,170,.5)"; g.fillRect(r() * 512, r() * 512, 3 + r() * 8, 2); }     // wood chips
});
const flagsHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#8a8070"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -48 : 0; x < 512; x += 96) { g.fillStyle = jit(r, base, 0.08, 5, 0.12); g.fillRect(x + 3, y + 3, 90, 58); }
});
const latticeHD = (key: string, wood: string, paper: string) => ctex(key, 256, 256, (g) => {
  g.fillStyle = paper; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = wood; g.lineWidth = 8;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  g.lineWidth = 18; g.strokeRect(0, 0, 256, 256);
});
const doorHD = (key: string, col: string) => ctex(key, 256, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 30; k++) { g.fillStyle = jit(r, col, 0.1, 4, 0.1); g.fillRect(r() * 256, 0, 3, 512); }
  g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(126, 0, 4, 512);
  g.fillStyle = "#c9962f"; for (const x of [100, 156]) { g.beginPath(); g.arc(x, 260, 14, 0, 7); g.fill(); }
  g.fillStyle = "#d8322a"; g.fillRect(14, 60, 40, 380); g.fillRect(202, 60, 40, 380);                      // spring couplets
});
const scrollPaintHD = () => ctex("scrollPaint", 256, 768, (g, r) => {
  g.fillStyle = "#3a4a5a"; g.fillRect(0, 0, 256, 768); g.fillStyle = "#efe6cf"; g.fillRect(18, 60, 220, 640);
  for (let k = 0; k < 5; k++) { // ink-wash mountains
    g.fillStyle = `rgba(40,50,60,${0.15 + k * 0.12})`; g.beginPath(); g.moveTo(18, 700);
    for (let x = 18; x <= 238; x += 10) g.lineTo(x, 640 - k * 90 - 80 * Math.abs(Math.sin(x / 40 + k * 1.7)) - r() * 10);
    g.lineTo(238, 700); g.fill();
  }
  g.fillStyle = "#c0302a"; g.fillRect(190, 90, 22, 22);
});
const writingHD = (key: string, rows = 9) => ctex(key, 512, 384, (g, r) => {
  g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 512, 384);
  g.fillStyle = "#1a1414";
  for (let c = 0; c < rows; c++) for (let k = 0; k < 9; k++) { // columns of brush strokes, right to left
    const x = 470 - c * 50, y = 30 + k * 38; if (c === rows - 1 && k > 4) continue;
    for (let s = 0; s < 3; s++) { g.save(); g.translate(x + (r() - 0.5) * 14, y + (r() - 0.5) * 14); g.rotate((r() - 0.5) * 2.2); g.fillRect(-10, -2, 14 + r() * 8, 4 + r() * 2); g.restore(); }
  }
});
const bookTex = () => ctex("bookCover", 256, 256, (g) => {
  g.fillStyle = "#3a5a7a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#f2ead6"; g.fillRect(150, 20, 70, 200);
  g.fillStyle = "#1a1414"; g.font = "900 44px 'PingFang SC','Songti SC','Hiragino Sans GB',serif"; g.textAlign = "center";
  ["梦", "溪", "笔", "谈"].forEach((ch, i) => g.fillText(ch, 185, 64 + i * 46));
});
const glintTex = () => ctex("glint", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,240,180,.5)"); gr.addColorStop(1, "rgba(255,220,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,240,.95)"; for (const r of [0, Math.PI / 2]) { g.save(); g.translate(64, 64); g.rotate(r); g.beginPath(); g.moveTo(-62, 0); g.lineTo(0, -4); g.lineTo(62, 0); g.lineTo(0, 4); g.fill(); g.restore(); }
});
const cardboardHD = () => ctex("cardboard", 256, 256, (g, r) => {
  g.fillStyle = "#c89c64"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 60; k++) { g.fillStyle = jit(r, "#b88a54", 0.06, 3, 0.1); g.fillRect(r() * 256, 0, 2, 256); }
  g.strokeStyle = "rgba(60,40,20,.5)"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
});
/** a face of the six-faces diagram: wooden boards (top / bottom) or a post-and-beam frame (sides), with a big number */
const faceHD = (n: number, floor: boolean) => ctex("face" + n + floor, 256, 256, (g, r) => {
  if (floor) { for (let i = 0; i < 6; i++) { g.fillStyle = jit(r, "#d2a066", 0.08, 4, 0.1); g.fillRect(0, i * 43, 256, 41); } g.fillStyle = "#3a2418"; for (let i = 0; i < 6; i++) for (const x of [14, 242]) { g.beginPath(); g.arc(x, i * 43 + 21, 4, 0, 7); g.fill(); } }
  else { g.fillStyle = "#f3ead6"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#b8864e"; g.lineWidth = 26; g.strokeRect(13, 13, 230, 230); g.lineWidth = 14; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); }
  g.beginPath(); g.arc(128, 128, 64, 0, 7); g.fillStyle = floor ? "#f3c545" : "#2a6fd0"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#241726"; g.stroke();
  g.fillStyle = floor ? "#241726" : "#ffffff"; g.font = "900 92px Arial Black, Arial"; g.textAlign = "center"; g.fillText(String(n), 128, 160);
});
const arrowTex = () => ctex("pushArrow", 512, 192, (g) => {
  g.fillStyle = "#ff5a3a"; g.strokeStyle = "#241726"; g.lineWidth = 12; g.lineJoin = "round";
  g.beginPath(); g.moveTo(10, 62); g.lineTo(330, 62); g.lineTo(330, 14); g.lineTo(500, 96); g.lineTo(330, 178); g.lineTo(330, 130); g.lineTo(10, 130); g.closePath(); g.fill(); g.stroke();
});

// ---------------- builders ----------------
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

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  pin: THREE.Group; glint: THREE.Sprite; box: Shoebox; arrow: THREE.Mesh; lanterns: THREE.Mesh[];
};

/** the shoebox / six-faces demo (origin = centre of the bottom face) */
export class Shoebox {
  root = new THREE.Group(); private inner = new THREE.Group(); faces: THREE.Mesh[] = []; private lid: THREE.Group; private tape: THREE.Mesh[] = [];
  private card: THREE.Material; private diag: THREE.Material[];
  static W = 0.36; static H = 0.17; static D = 0.24;
  constructor() {
    const { W, H, D } = Shoebox, t = 0.008;
    this.card = lamb({ map: cardboardHD() });
    this.diag = [1, 2, 3, 4, 5, 6].map((n) => lamb({ map: faceHD(n, n === 1 || n === 6) }));
    this.root.add(this.inner); this.inner.matrixAutoUpdate = false;
    // 0 bottom, 1 front, 2 back, 3 left, 4 right, 5 top (the lid's face)
    const geo = [new THREE.BoxGeometry(W, t, D), new THREE.BoxGeometry(W, H, t), new THREE.BoxGeometry(W, H, t), new THREE.BoxGeometry(t, H, D), new THREE.BoxGeometry(t, H, D)];
    const at: V3[] = [[0, t / 2, 0], [0, H / 2, D / 2], [0, H / 2, -D / 2], [-W / 2, H / 2, 0], [W / 2, H / 2, 0]];
    geo.forEach((g, i) => { const m = new THREE.Mesh(g, this.card); m.position.set(...at[i]); m.castShadow = m.receiveShadow = true; m.userData.home = at[i]; this.inner.add(m); this.faces.push(m); });
    this.lid = new THREE.Group(); this.root.add(this.lid);
    const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, t, D + 0.02), this.card); top.castShadow = true; this.lid.add(top); this.faces.push(top);
    const rimM = this.card;
    for (const [x, z, w, d] of [[0, (D + 0.02) / 2, W + 0.02, t], [0, -(D + 0.02) / 2, W + 0.02, t], [(W + 0.02) / 2, 0, t, D + 0.02], [-(W + 0.02) / 2, 0, t, D + 0.02]] as const) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), rimM); r.position.set(x, -0.02, z); this.lid.add(r);
    }
    const tm = lamb({ color: "#e8d27a" });
    for (const x of [-W / 3, W / 3]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, D + 0.08), tm); s.position.set(x, t / 2 + 0.002, 0); this.lid.add(s); this.tape.push(s); }
  }
  set(o: { shear: number; lid: number; explode: number; tape: number; diagram: boolean }) {
    const { H, D, W } = Shoebox;
    // shear: x' = x + shear * y (the open box racks into a parallelogram); the lid on top shares it
    const sh = new THREE.Matrix4().set(1, o.shear, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    this.inner.matrix.copy(sh); this.inner.matrixWorldNeedsUpdate = true;
    const e = o.explode * 0.16;
    const dirs: V3[] = [[0, -1, 0], [0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0]];
    this.faces.slice(0, 5).forEach((m, i) => { const h = m.userData.home as V3; m.position.set(h[0] + dirs[i][0] * e, h[1] + dirs[i][1] * e, h[2] + dirs[i][2] * e); m.material = o.diagram ? this.diag[i === 0 ? 0 : i] : this.card; });
    const lu = o.lid;
    this.lid.position.set(o.shear * H + (1 - lu) * 0.05, H + 0.004 + (1 - lu) * 0.22 + e, (1 - lu) * 0.06);
    this.lid.rotation.set((1 - lu) * 0.5, 0, (1 - lu) * -0.25);
    this.faces[5].material = o.diagram ? this.diag[5] : this.card;
    this.tape.forEach((s) => { s.visible = !o.diagram && o.tape > 0; s.scale.set(1, 1, Math.max(0.01, o.tape)); });
    void D; void W;
  }
}

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const M = {
    earth: lamb({ map: rep(earthHD(), 40, 40) }), paving: lamb({ map: rep(stoneHD("templePave", ["#c9c2b2", "#bfb7a6", "#d2cbbb", "#b8b09f"], "#8f877a"), 6, 6) }),
    flags: lamb({ map: rep(flagsHD("laneFlags", "#a8a294"), 3, 12) }), court: lamb({ map: rep(flagsHD("courtBrick", "#c4b49c"), 6, 6) }),
    white: lamb({ map: plasterHD("whiteWall", "#f1ece0", "#9a968c") }), ochre: lamb({ map: plasterHD("ochreWall", "#d4a04a", "#7a5a3a") }),
    redCol: lamb({ color: "#a8322a" }), redDark: lamb({ color: "#7a2420" }), tile: lamb({ map: rep(tileHD(), 1, 1), side: THREE.DoubleSide }), ridge: lamb({ color: "#3a424e" }),
    wood: lamb({ map: timberHD() }), woodDark: lamb({ color: "#6a4228" }), woodMid: lamb({ color: "#9a6a40" }), stone: lamb({ color: "#a8a296" }),
    stoneLight: lamb({ color: "#c8c2b4" }), bronze: phong({ color: "#7a6a4a", specular: "#e4d4a0", shininess: 40 }),
    lattice: lamb({ map: latticeHD("lat1", "#7a2420", "#f4e8cc") }), latticeDark: lamb({ map: latticeHD("lat2", "#5a3a22", "#efe2c2") }),
    leaf: lamb({ color: "#5e9a48" }), leafDark: lamb({ color: "#467e3c" }), willow: lamb({ color: "#8ab850" }), bark: lamb({ color: "#6a5040" }),
    hill: lamb({ color: "#6f9a7a" }), hill2: lamb({ color: "#8eb0a0" }), hill3: lamb({ color: "#a9c0c0" }), water: lamb({ color: "#7fa8b8" }),
    blossom: lamb({ color: "#f2a8c0" }), jar: phong({ color: "#4a5a50", specular: "#a0b0a8", shininess: 50 }), clay: lamb({ color: "#b0643c" }),
    bamboo: lamb({ color: "#9aa64a" }), straw: lamb({ color: "#d8b868" }), basket: lamb({ color: "#c49a5a" }), cloth: lamb({ color: "#e8e0c8" }),
    cloth2: lamb({ color: "#7a9ac0" }), black: lamb({ color: "#2a2428" }), paper: lamb({ map: writingHD("writing") }), floor: lamb({ map: rep(planksHD(), 3, 3) }),
    gold: phong({ color: "#e0b040", specular: "#fff2b0", shininess: 70, emissive: "#3a2400" }),
    banner: lamb({ color: "#c8362c", side: THREE.DoubleSide }), banner2: lamb({ color: "#e0a83a", side: THREE.DoubleSide }),
  };
  const fg: Record<string, THREE.Object3D> = {};
  const lanterns: THREE.Mesh[] = [];
  const lanternMat = lamb({ color: "#e04a2a", emissive: "#ff5a28", emissiveIntensity: 1.6 });
  const lantern = (G: THREE.Object3D, x: number, y: number, z: number, s = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 16, 12), lanternMat); m.scale.set(1, 1.15, 1); m.position.set(x, y, z); G.add(m); lanterns.push(m);
    for (const dy of [0.25, -0.25]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.05 * s, 10), M.black); c.position.set(x, y + dy * s, z); G.add(c); }
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * s, 0.05 * s, 0.22 * s, 6), M.banner2); tas.position.set(x, y - 0.38 * s, z); G.add(tas);
  };
  /** a tiled wall coping: a small gable of tiles along x from x0 to x1 at height h (local), depth d */
  const coping = (b: Batch, x0: number, x1: number, h: number, d: number, m = mtx(0, 0, 0)) => {
    const L = x1 - x0, g = new THREE.CylinderGeometry(d * 0.9, d * 0.9, L + 0.3, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 6);
    b.add(g, M.tile, new THREE.Matrix4().multiplyMatrices(m, mtx((x0 + x1) / 2, h + d * 0.4, 0, 0, [1, 0.6, 1])));
    b.add(rod(V(x0 - 0.15, h + d * 0.85, 0), V(x1 + 0.15, h + d * 0.85, 0), 0.07, 6).applyMatrix4(m), M.ridge);
    for (const x of [x0 - 0.15, x1 + 0.15]) b.add(new THREE.ConeGeometry(0.08, 0.3, 6), M.ridge, new THREE.Matrix4().multiplyMatrices(m, mtx(x, h + d * 0.95, 0, 0, [1, 1, 1], 0, x < (x0 + x1) / 2 ? 0.6 : -0.6)));
  };
  /** temple hall: platform, red columns, lattice walls, hip roof (front = +z before yaw) */
  const hall = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, ch: number) => {
    const m = mtx(x, 0, z, yaw), A = (g: THREE.BufferGeometry, mat: THREE.Material, l = mtx(0, 0, 0)) => b.add(g, mat, new THREE.Matrix4().multiplyMatrices(m, l));
    A(boxGeo(V(-w - 0.8, 0, -d - 0.8), V(w + 0.8, 0.9, d + 0.8), 1.5), M.stoneLight);
    for (let i = 0; i < 3; i++) A(boxGeo(V(-2, 0, d + 0.8), V(2, 0.9 - i * 0.3, d + 0.8 + 0.4 * (3 - i)), 1.5), M.stoneLight);
    const n = Math.round(w / 1.8);
    for (let i = 0; i <= 2 * n; i++) { const cx = -w + (i * w) / n; A(new THREE.CylinderGeometry(0.24, 0.27, ch, 12), M.redCol, mtx(cx, 0.9 + ch / 2, d)); }
    A(boxGeo(V(-w + 0.1, 0.9, -d), V(w - 0.1, 0.9 + ch, d - 0.6)), M.white);
    A(new THREE.PlaneGeometry(2 * w - 0.6, ch - 0.6), M.lattice, mtx(0, 0.9 + ch / 2 - 0.1, d - 0.58));
    A(boxGeo(V(-w - 0.3, 0.9 + ch, -d - 0.3), V(w + 0.3, 0.9 + ch + 0.45, d + 0.3)), M.redDark);
    for (let i = 0; i <= 2 * n; i++) A(boxGeo(V(-w + (i * w) / n - 0.25, 0.9 + ch + 0.45, d - 0.1), V(-w + (i * w) / n + 0.25, 0.9 + ch + 0.75, d + 0.6)), M.wood);
    const r = hipRoof(w + 2.0, d + 2.0, 0.9 + ch + 0.7, Math.min(w, d) * 0.85 + 1.2, 0.9, 0.45);
    A(r.g, M.tile);
    const yr = 0.9 + ch + 0.7 + Math.min(w, d) * 0.85 + 1.2;
    A(rod(V(-r.rl - 0.2, yr + 0.1, 0), V(r.rl + 0.2, yr + 0.1, 0), 0.2, 8), M.ridge);
    for (const s of [-1, 1]) { A(new THREE.ConeGeometry(0.22, 0.9, 8), M.ridge, mtx(s * (r.rl + 0.3), yr + 0.55, 0, 0, [1, 1, 1], 0, -s * 0.5)); }
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) { // hip ridges down to the upturned corners
      const a = V(sx * r.rl, yr + 0.05, 0), c = V(sx * (w + 2.0), r.Y(1, 0) + 0.15, sz * (d + 2.0));
      A(rod(a, c, 0.13, 6), M.ridge); A(new THREE.ConeGeometry(0.12, 0.5, 6), M.ridge, mtx(c.x, c.y + 0.2, c.z, 0, [1, 1, 1], -sz * 0.6, -sx * 0.6));
    }
  };
  const willow = (b: Batch, x: number, z: number, s = 1) => {
    b.add(rod(V(x, 0, z), V(x + 0.3 * s, 3.4 * s, z), 0.22 * s, 8, 0.15 * s), M.bark);
    b.add(new THREE.SphereGeometry(1.8 * s, 12, 8), M.willow, mtx(x + 0.3 * s, 4.0 * s, z, 0, [1.2, 0.7, 1.2]));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(new THREE.ConeGeometry(0.5 * s, 2.6 * s, 6, 1, true), i % 2 ? M.willow : M.leaf, mtx(x + 0.3 * s + Math.cos(a) * 1.4 * s, 2.9 * s, z + Math.sin(a) * 1.4 * s, a, [1, -1, 1])); }
  };
  const pine = (b: Batch, x: number, z: number, s = 1) => {
    b.add(rod(V(x, 0, z), V(x - 0.4 * s, 4.5 * s, z), 0.2 * s, 8, 0.12 * s), M.bark);
    for (const [dx, y, r] of [[-0.9, 4.2, 1.3], [0.6, 3.4, 1.0], [-0.3, 5.0, 1.0], [0.9, 4.6, 0.8]] as const) b.add(new THREE.SphereGeometry(r * s, 10, 6), M.leafDark, mtx(x + dx * s, y * s, z, 0, [1.4, 0.45, 1.1]));
  };
  const hills = (b: Batch, list: [number, number, number, number, number][]) => {
    for (const [x, z, r, h, k] of list) b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), [M.hill, M.hill2, M.hill3][k], mtx(x, -1, z, 0, [r, h, r * 0.8]));
  };

  // ===== site: Brahma Heaven Temple building site =====
  {
    const b = new Batch(), G = groups.site;
    const ground = new THREE.PlaneGeometry(900, 900); ground.rotateX(-Math.PI / 2); b.add(ground, M.earth);
    b.add(new THREE.PlaneGeometry(14, 44).rotateX(-Math.PI / 2), M.paving, mtx(0, 0.01, -2));          // paved axis from the gate to the hall
    b.add(new THREE.PlaneGeometry(40, 10).rotateX(-Math.PI / 2), M.paving, mtx(0, 0.008, -20));
    hall(b, 0, -26, 0, 11, 5.5, 4.4);
    hall(b, -19, -6, Math.PI / 2, 7, 4, 3.6); hall(b, 19, -6, -Math.PI / 2, 7, 4, 3.6);
    // ochre temple wall around the back, with tiled coping
    for (const [x0, z0, x1, z1] of [[-30, -36, 30, -35.4], [-30.6, -36, -30, 30], [30, -36, 30.6, 30]] as const) {
      b.add(boxGeo(V(x0, 0, z0), V(x1, 3.4, z1), 3), M.ochre);
    }
    coping(b, -30, 30, 3.4, 0.5, mtx(0, 0, -35.7));
    coping(b, -30, 36, 3.4, 0.5, mtx(-30.3, 0, 0, Math.PI / 2)); coping(b, -30, 36, 3.4, 0.5, mtx(30.3, 0, 0, Math.PI / 2));
    // stone lanterns along the axis + bronze incense burner
    for (const sx of [-1, 1]) for (const z of [9.5, 13.5]) {
      b.add(boxGeo(V(sx * 3.1 - 0.3, 0, z - 0.3), V(sx * 3.1 + 0.3, 0.3, z + 0.3)), M.stone);
      b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 8), M.stone, mtx(sx * 3.1, 0.75, z));
      b.add(boxGeo(V(sx * 3.1 - 0.28, 1.2, z - 0.28), V(sx * 3.1 + 0.28, 1.65, z + 0.28)), M.stoneLight);
      b.add(new THREE.ConeGeometry(0.48, 0.45, 4), M.stone, mtx(sx * 3.1, 1.88, z, Math.PI / 4));
    }
    b.add(new THREE.CylinderGeometry(0.75, 0.6, 0.8, 16), M.bronze, mtx(-2.2, 0.9, 19)); b.add(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 16), M.bronze, mtx(-2.2, 1.32, 19));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; b.add(rod(V(-2.2 + Math.cos(a) * 0.45, 0, 19 + Math.sin(a) * 0.45), V(-2.2 + Math.cos(a) * 0.55, 0.6, 19 + Math.sin(a) * 0.55), 0.07), M.bronze); }
    // timber pile + sawhorse + workbench with tools (right)
    for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i - [0, 4, 7][row]; b.add(new THREE.CylinderGeometry(0.2, 0.2, 5.5, 10).rotateX(Math.PI / 2), M.wood, mtx(6.6 + (k - (row === 0 ? 1.5 : row === 1 ? 1 : 0.5)) * 0.42, 0.2 + row * 0.36, 2.8)); }
    for (const x of [6.0, 7.2]) for (const z of [1.0, 4.6]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.12, z + 0.05)), M.woodDark);
    b.add(boxGeo(V(5.2, 0.78, 7.2), V(7.6, 0.88, 7.9)), M.wood);
    for (const x of [5.3, 7.5]) for (const z of [7.3, 7.8]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.78, z + 0.05)), M.woodDark);
    b.add(boxGeo(V(5.5, 0.88, 7.35), V(6.2, 0.98, 7.55)), M.woodDark); b.add(boxGeo(V(6.6, 0.88, 7.3), V(7.3, 0.9, 7.7)), M.stone);
    for (const [x, z, r] of [[4.4, 9.2, 0.4], [3.6, -4.2, 0.2], [-4.2, 9.8, 0.6]] as const) b.add(boxGeo(V(x - 0.6, 0, z - 0.3), V(x + 0.6, 0.12, z + 0.3)), M.wood, mtx(0, 0, 0, r));
    // roof tile stacks + baskets + carrying poles (left)
    for (let i = 0; i < 6; i++) { const x = -6.2 + (i % 3) * 0.75, z = 2.2 + Math.floor(i / 3) * 0.75; b.add(boxGeo(V(x - 0.3, 0, z - 0.3), V(x + 0.3, 0.55 + (i % 2) * 0.25, z + 0.3), 0.6), M.tile); }
    for (const [x, z] of [[-4.4, 4.4], [-4.9, 5.1], [-7.4, 4.6]] as const) { b.add(new THREE.CylinderGeometry(0.3, 0.24, 0.42, 12, 1, true), M.basket, mtx(x, 0.21, z)); b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 12), M.tile, mtx(x, 0.38, z)); }
    b.add(rod(V(-7.9, 0, 3.4), V(-7.6, 2.3, 3.0), 0.04), M.bamboo); b.add(rod(V(-8.1, 0, 3.6), V(-7.7, 2.3, 3.3), 0.04), M.bamboo);
    // gin pole with a rope to the top storey
    b.add(rod(V(4.9, 0, -4.4), V(4.6, 13, -4.1), 0.12), M.wood); b.add(rod(V(4.6, 13, -4.1), V(1.2, 10.2, -1.0), 0.02), M.woodDark);
    b.add(rod(V(4.6, 13, -4.1), V(8.5, 0, -8.5), 0.02), M.woodDark); b.add(rod(V(4.6, 13, -4.1), V(1.0, 0, -9.5), 0.02), M.woodDark);
    b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 12).rotateZ(Math.PI / 2), M.woodDark, mtx(5.6, 0.6, -3.2));
    // banners on poles
    for (const sx of [-1, 1]) { b.add(rod(V(sx * 8.5, 0, 9), V(sx * 8.5, 7.5, 9), 0.08), M.redDark); b.add(new THREE.PlaneGeometry(0.9, 4.2), sx < 0 ? M.banner : M.banner2, mtx(sx * 8.5 + sx * 0.5, 5.0, 9, 0)); }
    // trees and the West Lake hills
    willow(b, -12, 5, 1.1); willow(b, 13, 9, 1.0); willow(b, -14, 16, 0.9); pine(b, -10, -14, 1.3); pine(b, 11, -15, 1.2); pine(b, 14, -30, 1.4); pine(b, -15, -31, 1.3);
    hills(b, [[-120, -260, 110, 55, 0], [60, -300, 140, 70, 1], [200, -240, 100, 45, 0], [-260, -200, 120, 50, 1], [0, -420, 220, 95, 2], [-60, 260, 140, 50, 2], [180, 200, 120, 60, 1], [-250, 60, 110, 45, 2], [260, -40, 100, 40, 2]]);
    b.build(G);
  }

  // ===== yu: Yu Hao's house =====
  {
    const b = new Batch(), G = groups.yu;
    const ground = new THREE.PlaneGeometry(600, 600); ground.rotateX(-Math.PI / 2); b.add(ground, M.earth);
    b.add(new THREE.PlaneGeometry(30, 7).rotateX(-Math.PI / 2), M.flags, mtx(0, 0.01, 3.6));            // lane outside the gate
    b.add(new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2), M.court, mtx(0, 0.01, -5));             // courtyard
    // the moon-gate wall (z 0) with tiled coping
    {
      const sh = new THREE.Shape(); sh.moveTo(-9, 0); sh.lineTo(9, 0); sh.lineTo(9, 2.8); sh.lineTo(-9, 2.8); sh.lineTo(-9, 0);
      const hole = new THREE.Path(); hole.absarc(0, 1.25, 1.15, 0, Math.PI * 2, false); sh.holes.push(hole);
      const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false, curveSegments: 40 });
      const uvs = wg.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 2.8, uvs.getY(i) / 2.8);
      b.add(wg, M.white, mtx(0, 0, -0.16));
      b.add(new THREE.TorusGeometry(1.2, 0.07, 8, 48), M.stone, mtx(0, 1.25, 0.17)); b.add(new THREE.TorusGeometry(1.2, 0.07, 8, 48), M.stone, mtx(0, 1.25, -0.17));
      coping(b, -9, 9, 2.8, 0.42);
      b.add(boxGeo(V(-1.1, 0, -0.3), V(1.1, 0.08, 0.3)), M.stone);
      for (const [x0, z0, x1, z1] of [[-7.2, -11, -6.9, 0], [6.9, -11, 7.2, 0], [-7.2, -11.2, 7.2, -10.9]] as const) b.add(boxGeo(V(x0, 0, z0), V(x1, 2.8, z1), 2.8), M.white);
      coping(b, 0, 11, 2.8, 0.42, mtx(-7.05, 0, 0, Math.PI / 2)); coping(b, 0, 11, 2.8, 0.42, mtx(7.05, 0, 0, Math.PI / 2));
      // a plaque over the gate
      b.add(boxGeo(V(-0.6, 2.45, 0.16), V(0.6, 2.72, 0.22)), M.woodDark);
    }
    // outside: the big water jar (the builder hides behind it), potted plants, a tree
    b.add(new THREE.SphereGeometry(0.52, 16, 12), M.jar, mtx(-2.6, 0.5, 1.9, 0, [1, 1.05, 1])); b.add(new THREE.CylinderGeometry(0.42, 0.47, 0.12, 16), M.jar, mtx(-2.6, 1.04, 1.9));
    for (const x of [-1.6, 1.6]) { b.add(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 12), M.clay, mtx(x, 0.21, 0.55)); b.add(new THREE.SphereGeometry(0.36, 10, 8), M.leaf, mtx(x, 0.66, 0.55, 0, [1, 0.8, 1])); }
    willow(b, 4.6, 3.2, 0.8); pine(b, -6.5, 4.5, 0.8);
    // inside: the open workshop (posts, tile roof, plank back wall with tools), the bench, timber, sawhorse, plum tree
    for (const x of [-3.8, -1.3, 1.3, 3.8]) b.add(new THREE.CylinderGeometry(0.12, 0.13, 2.9, 10), M.woodMid, mtx(x, 1.45, -6.2));
    for (const x of [-3.8, 3.8]) b.add(new THREE.CylinderGeometry(0.12, 0.13, 2.9, 10), M.woodMid, mtx(x, 1.45, -9.0));
    b.add(boxGeo(V(-4.0, 2.8, -6.35), V(4.0, 3.05, -6.05)), M.woodMid);
    b.add(boxGeo(V(-4.0, 0, -9.2), V(4.0, 2.8, -9.0), 1), M.wood);
    { const r = hipRoof(4.9, 2.4, 3.0, 1.9, 0.5, 0.25); b.add(r.g, M.tile, mtx(0, 0, -7.6)); b.add(rod(V(-r.rl - 0.1, 4.95, -7.6), V(r.rl + 0.1, 4.95, -7.6), 0.12), M.ridge); }
    for (let i = 0; i < 6; i++) b.add(boxGeo(V(-3.2 + i * 0.5, 1.1, -8.98), V(-3.1 + i * 0.5, 1.9 - (i % 3) * 0.15, -8.94)), M.woodDark);                // chisels, saws
    b.add(boxGeo(V(0.6, 1.2, -8.98), V(1.6, 1.28, -8.94)), M.woodDark); b.add(boxGeo(V(0.6, 1.2, -8.98), V(0.68, 1.9, -8.94)), M.woodDark);  // a carpenter's square
    b.add(new THREE.TorusGeometry(0.18, 0.025, 6, 20), M.woodDark, mtx(2.4, 1.6, -8.96));
    // the bench
    b.add(boxGeo(V(-1.3, 0.8, -5.1), V(1.3, 0.88, -4.4), 1), M.wood);
    for (const x of [-1.2, 1.2]) for (const z of [-5.0, -4.5]) b.add(boxGeo(V(x - 0.06, 0, z - 0.06), V(x + 0.06, 0.8, z + 0.06)), M.woodDark);
    b.add(boxGeo(V(-0.8, 0.88, -4.9), V(-0.45, 0.98, -4.78)), M.woodDark);                                    // a plane
    for (let i = 0; i < 9; i++) b.add(new THREE.TorusGeometry(0.035, 0.008, 4, 10, Math.PI * 1.4), M.straw, mtx(-0.2 + (i % 3) * 0.12, 0.89, -4.6 - Math.floor(i / 3) * 0.1, i, [1, 1, 1], 1.3, 0));
    for (let i = 0; i < 10; i++) b.add(new THREE.TorusGeometry(0.05, 0.01, 4, 10, Math.PI * 1.5), M.straw, mtx(-1.6 + i * 0.3, 0.02, -4.0 - (i % 3) * 0.25, i, [1, 1, 1], Math.PI / 2, 0)); // shavings
    for (let i = 0; i < 5; i++) b.add(boxGeo(V(3.0, i * 0.12, -5.6), V(5.2, i * 0.12 + 0.1, -5.25)), M.wood, mtx(0, 0, -0.1 * i));
    for (const x of [2.3, 3.0]) b.add(boxGeo(V(x - 0.05, 0, -3.3), V(x + 0.05, 0.6, -2.8)), M.woodDark);
    b.add(boxGeo(V(2.1, 0.6, -3.2), V(3.2, 0.68, -2.9)), M.wood);
    // the plum tree, a stone bench, a water jar in the yard
    b.add(rod(V(-3.6, 0, -2.6), V(-3.4, 1.7, -2.8), 0.13, 8, 0.09), M.bark);
    for (const [dx, dy, dz] of [[-0.9, 0.7, 0.2], [0.8, 0.9, -0.3], [0.1, 1.2, 0.5], [-0.4, 1.0, -0.6]] as const) b.add(rod(V(-3.4, 1.7, -2.8), V(-3.4 + dx, 1.7 + dy, -2.8 + dz), 0.05, 6, 0.025), M.bark);
    const rb = rng(11); for (let i = 0; i < 40; i++) b.add(new THREE.SphereGeometry(0.06 + rb() * 0.05, 6, 4), M.blossom, mtx(-3.4 + (rb() - 0.5) * 2.0, 2.3 + rb() * 1.0, -2.8 + (rb() - 0.5) * 1.4));
    b.add(new THREE.SphereGeometry(0.42, 14, 10), M.jar, mtx(5.0, 0.4, -2.0, 0, [1, 1.05, 1]));
    b.add(boxGeo(V(-5.6, 0.38, -4.4), V(-4.2, 0.48, -3.9)), M.stoneLight); for (const x of [-5.4, -4.4]) b.add(boxGeo(V(x - 0.12, 0, -4.3), V(x + 0.12, 0.38, -4.0)), M.stone);
    // the house hall behind the workshop + the city beyond
    hall(b, 9, -19, 0, 5, 3.4, 3.0);
    hills(b, [[-100, -240, 110, 50, 1], [80, -280, 140, 65, 2], [-240, -160, 100, 40, 2], [220, -180, 110, 45, 0]]);
    b.build(G);
    lantern(G, -1.55, 2.25, 0.4); lantern(G, 1.55, 2.25, 0.4);
  }

  // ===== lane: the builder's street at dusk =====
  {
    const b = new Batch(), G = groups.lane;
    const ground = new THREE.PlaneGeometry(600, 600); ground.rotateX(-Math.PI / 2); b.add(ground, M.earth);
    b.add(new THREE.PlaneGeometry(4.4, 80).rotateX(-Math.PI / 2), M.flags, mtx(0, 0.01, -30));
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const z0 = 8 - k * 9.5, z1 = z0 - 9.5, h = 3.2 + ((k + (sx > 0 ? 1 : 0)) % 3) * 0.6;
        b.add(boxGeo(V(sx * 2.2 - 0.15, 0, z1), V(sx * 2.2 + 0.15, h, z0), 3), M.white);
        coping(b, -z0, -z1, h, 0.38, mtx(sx * 2.2, 0, 0, Math.PI / 2));
        // stepped "horse head" gable at the end of each wall section
        b.add(boxGeo(V(sx * 2.2 - 0.18, h, z1 - 0.1), V(sx * 2.2 + 0.18, h + 0.9, z1 + 0.5)), M.white); coping(b, -(z1 + 0.6), -(z1 - 0.2), h + 0.9, 0.3, mtx(sx * 2.2, 0, 0, Math.PI / 2));
        // a door every section, with a lantern bracket
        const dz = (z0 + z1) / 2;
        b.add(new THREE.PlaneGeometry(1.1, 2.1), lamb({ map: doorHD("door" + ((k + (sx > 0 ? 0 : 3)) % 3), ["#6a2a20", "#4a3424", "#5a3a2a"][(k + (sx > 0 ? 0 : 3)) % 3]) }), mtx(sx * 2.2 - sx * 0.16, 1.05, dz, -sx * Math.PI / 2));
        b.add(boxGeo(V(-0.7, 2.1, -0.2), V(0.7, 2.3, 0.2)), M.woodDark, mtx(sx * 2.2 - sx * 0.2, 0, dz, Math.PI / 2));
        b.add(boxGeo(V(sx * 2.2 - sx * 0.9 - 0.03, 2.65, dz + 0.6 - 0.03), V(sx * 2.2 - 0.05 * sx, 2.69, dz + 0.6 + 0.03)), M.woodDark);
        if (k < 5) lantern(G, sx * 2.2 - sx * 0.85, 2.35, dz + 0.6, 0.85);
        b.add(boxGeo(V(sx * 2.2 - sx * 0.5 - 0.5, 0, dz - 0.55), V(sx * 2.2 - sx * 0.05, 0.12, dz + 0.55)), M.stone);
      }
    }
    // the builder's door (right, z -1.4 .. -0.4) gets a bench, firewood, pots; laundry pole across the lane
    b.add(boxGeo(V(1.25, 0.42, 1.0), V(2.0, 0.5, 2.4)), M.wood); for (const z of [1.1, 2.3]) b.add(boxGeo(V(1.3, 0, z - 0.05), V(1.95, 0.42, z + 0.05)), M.woodDark);
    for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6).rotateX(Math.PI / 2), M.woodMid, mtx(-1.85 + (i % 4) * 0.12, 0.06 + Math.floor(i / 4) * 0.11, -3.2));
    for (const z of [-5.5, 3.0]) { b.add(new THREE.CylinderGeometry(0.26, 0.2, 0.4, 12), M.clay, mtx(-1.75, 0.2, z)); b.add(new THREE.SphereGeometry(0.34, 10, 8), M.leaf, mtx(-1.75, 0.62, z, 0, [1, 0.8, 1])); }
    b.add(rod(V(-2.1, 3.3, -11), V(2.1, 3.1, -11.5), 0.035), M.bamboo);
    for (const [x, w, c] of [[-1.2, 0.6, M.cloth], [-0.3, 0.7, M.cloth2], [0.7, 0.5, M.banner]] as const) b.add(new THREE.PlaneGeometry(w, 0.9), c, mtx(x, 2.75, -11.25 - x * 0.06, 0));
    willow(b, -6, -66, 1.2); willow(b, 7, -70, 1.1);
    hills(b, [[-90, -240, 120, 55, 1], [70, -260, 120, 60, 2], [0, -380, 200, 80, 2]]);
    b.build(G);
  }

  // ===== study: Shen Kuo's study =====
  {
    const b = new Batch(), G = groups.study;
    const fl = new THREE.PlaneGeometry(14, 14); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor);
    b.add(boxGeo(V(-3.2, 0, -2.8), V(3.2, 3.4, -2.6), 2), M.white);
    b.add(boxGeo(V(-3.2, 0, -2.8), V(-3.0, 3.4, 3), 2), M.white); b.add(boxGeo(V(3.0, 0, -2.8), V(3.2, 3.4, 3), 2), M.white);
    b.add(boxGeo(V(-3.2, 3.3, -2.8), V(3.2, 3.5, 3)), M.woodDark);
    for (const z of [-1.6, 0, 1.6]) b.add(boxGeo(V(-3.2, 3.05, z - 0.12), V(3.2, 3.3, z + 0.12)), M.woodDark);
    for (const x of [-2.95, 2.95]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 3.3, 10), M.redDark, mtx(x, 1.65, -2.45));
    // lattice window on the left wall + one on the back
    b.add(new THREE.PlaneGeometry(1.6, 1.3), M.latticeDark, mtx(-2.98, 1.7, -0.6, Math.PI / 2));
    b.add(new THREE.PlaneGeometry(1.2, 1.1), M.latticeDark, mtx(1.5, 1.85, -2.58));
    b.add(new THREE.PlaneGeometry(0.62, 1.86), lamb({ map: scrollPaintHD() }), mtx(-1.2, 1.95, -2.58));
    // desk + chair
    b.add(boxGeo(V(-0.95, 0.76, -1.2), V(0.95, 0.84, -0.4)), M.woodDark);
    for (const x of [-0.88, 0.88]) for (const z of [-1.12, -0.48]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.76, z + 0.05)), M.woodDark);
    b.add(boxGeo(V(-0.95, 0.62, -0.42), V(0.95, 0.76, -0.4)), M.woodDark);
    b.add(boxGeo(V(1.0, 0.45, -1.9), V(1.5, 0.5, -1.4)), M.woodMid); b.add(boxGeo(V(1.0, 0.5, -1.92), V(1.5, 1.2, -1.86)), M.woodMid);
    for (const x of [1.03, 1.47]) for (const z of [-1.88, -1.43]) b.add(boxGeo(V(x - 0.03, 0, z - 0.03), V(x + 0.03, 0.45, z + 0.03)), M.woodMid);
    // on the desk: paper with writing, inkstone, brush pot, brush rest, books, lamp
    b.add(new THREE.PlaneGeometry(0.55, 0.42).rotateX(-Math.PI / 2), M.paper, mtx(0.42, 0.842, -0.82));
    b.add(boxGeo(V(0.78, 0.84, -1.12), V(0.92, 0.87, -0.92)), M.black);
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), M.clay, mtx(0.82, 0.92, -0.72));
    for (const dx of [-0.02, 0.015, 0.03]) b.add(rod(V(0.82 + dx, 0.9, -0.72), V(0.82 + dx * 3, 1.12, -0.72 - dx), 0.006), M.woodMid);
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(-0.9, 0.84 + i * 0.035, -1.15), V(-0.62, 0.87 + i * 0.035, -0.95)), lamb({ map: bookTex() }), mtx(0, 0, 0, (i - 1.5) * 0.05));
    b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.05, 12), M.bronze, mtx(-0.75, 0.87, -0.55)); b.add(new THREE.CylinderGeometry(0.015, 0.02, 0.35, 8), M.bronze, mtx(-0.75, 1.02, -0.55));
    b.add(new THREE.CylinderGeometry(0.09, 0.03, 0.04, 12), M.bronze, mtx(-0.75, 1.2, -0.55));
    // shelves with scrolls and books (right wall)
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(2.4, 0.4 + i * 0.62, -2.5), V(2.98, 0.45 + i * 0.62, 0.6)), M.woodDark);
    for (const z of [-2.5, 0.55]) b.add(boxGeo(V(2.4, 0, z), V(2.98, 2.3, z + 0.05)), M.woodDark);
    const rs = rng(5);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) {
      const y = 0.45 + i * 0.62, z = -2.35 + k * 0.32;
      if ((k + i) % 3 === 0) b.add(boxGeo(V(2.5, y, z - 0.1), V(2.9, y + 0.12 + rs() * 0.1, z + 0.12)), lamb({ color: ["#3a5a7a", "#7a3a3a", "#c8b48a"][k % 3] }));
      else for (let j = 0; j < 3; j++) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8).rotateZ(Math.PI / 2), M.cloth, mtx(2.68, y + 0.05 + j * 0.08, z + (j - 1) * 0.07));
    }
    b.build(G);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.6) }));
    flame.scale.set(1, 1.8, 1); flame.position.set(-0.75, 1.25, -0.55); flame.layers.set(NOINK); G.add(flame);
  }

  // ===== foreground framing props =====
  {
    const mk = (fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); return g; };
    fg.timber = mk((b) => { for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.22, 0.22, 2.6, 10).rotateZ(Math.PI / 2), M.wood, mtx(0, 0.22 + (i > 2 ? 0.38 : 0), (i % 3) * 0.44 - 0.44 + (i > 2 ? 0.22 : 0))); });
    fg.baskets = mk((b) => {
      for (const [x, z] of [[0, 0], [0.75, 0.3]] as const) { b.add(new THREE.CylinderGeometry(0.34, 0.27, 0.48, 12, 1, true), M.basket, mtx(x, 0.24, z)); b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 12), M.tile, mtx(x, 0.44, z)); }
      b.add(rod(V(-0.4, 0.05, 0.6), V(1.2, 0.05, -0.2), 0.04), M.bamboo);
    });
    fg.jar = mk((b) => { b.add(new THREE.SphereGeometry(0.45, 16, 12), M.jar, mtx(0, 0.44, 0, 0, [1, 1.05, 1])); b.add(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 16), M.jar, mtx(0, 0.92, 0)); b.add(new THREE.SphereGeometry(0.3, 10, 8), M.leaf, mtx(0.7, 0.3, 0.1, 0, [1, 0.8, 1])); });
    fg.bamboo = mk((b) => { for (let i = 0; i < 6; i++) { const x = (i % 3) * 0.18, z = Math.floor(i / 3) * 0.2; b.add(new THREE.CylinderGeometry(0.035, 0.04, 3.6, 8), M.bamboo, mtx(x, 1.8, z, 0, [1, 1, 1], 0, (i - 2.5) * 0.03)); }
      for (let i = 0; i < 8; i++) b.add(new THREE.SphereGeometry(0.4, 8, 6), i % 2 ? M.leaf : M.willow, mtx((i % 3) * 0.3 - 0.2, 2.2 + (i % 4) * 0.4, (i % 2) * 0.3, i, [1, 0.35, 0.8])); });
    fg.vase = mk((b) => { b.add(new THREE.LatheGeometry([[0, 0], [0.14, 0], [0.2, 0.25], [0.12, 0.62], [0.08, 0.72], [0.11, 0.78], [0, 0.78]].map(([x, y]) => new THREE.Vector2(x, y)), 20), phong({ color: "#e6eef4", specular: "#ffffff", shininess: 60 }));
      b.add(rod(V(0, 0.7, 0), V(0.25, 1.5, 0.1), 0.012), M.bark); b.add(rod(V(0.1, 1.0, 0.04), V(-0.2, 1.4, 0), 0.01), M.bark);
      for (let i = 0; i < 10; i++) b.add(new THREE.SphereGeometry(0.035, 6, 4), M.blossom, mtx(0.25 - i * 0.04 + (i % 2) * 0.05, 1.5 - i * 0.05, 0.08)); });
  }

  // ===== story props: the 3D gold hairpin + glint, the shoebox, the push arrow =====
  const pin = new THREE.Group();
  {
    const gold = M.gold, red = phong({ color: "#d8322a", specular: "#ffffff", shininess: 90, emissive: "#3a0000" });
    for (const dx of [-0.012, 0.012]) pin.add(new THREE.Mesh(rod(V(dx, 0, 0), V(dx * 0.6, -0.26, 0), 0.0065, 8, 0.005), gold));
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.005, 6, 12, Math.PI), gold); u.rotation.z = Math.PI; pin.add(u);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), gold); p.position.set(Math.cos(a) * 0.032, 0.03 + Math.sin(a) * 0.032, 0); p.scale.set(1, 1, 0.45); pin.add(p); }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), red); gem.position.set(0, 0.03, 0.008); pin.add(gem);
    for (const dx of [-0.045, 0, 0.045]) { pin.add(new THREE.Mesh(rod(V(dx * 0.6, 0.0, 0.004), V(dx, -0.07, 0.004), 0.0018, 4), gold)); const bd = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), gold); bd.position.set(dx, -0.078, 0.004); pin.add(bd); }
    pin.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
    pin.visible = false; root.add(pin);
  }
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), color: new THREE.Color(2.2, 2.0, 1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glint.layers.set(NOINK); glint.visible = false; glint.renderOrder = 6; root.add(glint);
  const box = new Shoebox(); box.root.visible = false; root.add(box.root);
  const arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshBasicMaterial({ map: arrowTex(), transparent: true, depthTest: false, fog: false }));
  arrow.layers.set(NOINK); arrow.renderOrder = 9; arrow.visible = false; root.add(arrow);

  return { groups, fg, pin, glint, box, arrow, lanterns };
};
