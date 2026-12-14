// The hero prop: an imperial dragon boat (Song China) at 1:1, local axes: x along the hull (bow / dragon head toward +x), y up with
// the keel bottom at 0 (waterline at DRAFT 1.6), z across (starboard +z). Hull 34 m (x -17..17), ~38 m with the dragon head and tail.
//   hull   - lofted from cross sections: flat bottom with rocker toward both ends, a round bilge, flared sides, a sheer that rises
//            at bow and stern. Sides carry a painted strake texture (tarred dark below the waterline, red lacquer above, gold band),
//            with rotten patches (black-green, weed, split plank ends) painted where the planks have gone soft.
//   repair - new planks as real strips standing proud of the hull (fresh pale wood), one strip per strake over each rotten patch,
//            shown as repairK grows (planks(k)).
//   deck   - deck, balustrade, a two-storey pavilion: red columns, lattice walls, bracket blocks, two hip roofs with upturned eaves,
//            gold ridge ornaments, red lanterns, pennants on poles, the stern flag and a steering oar.
//   dragon - neck, head (snout, open jaw, teeth, fangs, eyes, brows, horns, whiskers, beard), red flame mane; a curling tail with fins.
// BELLY: boat-local points on the bottom / bilge (for drips while it hangs on the beams).
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit, rng } from "./paint";
import { twoTone } from "./shade";
import { DRAFT } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8, r2 = r) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};
const tube = (pts: THREE.Vector3[], r: number, seg = 24, rs = 8, taper?: (u: number) => number) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, r, rs, false);
  if (taper) { // scale each ring about the curve point
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= seg; i++) { const u = i / seg, cp = c.getPointAt(u), k = taper(u);
      for (let j = 0; j <= rs; j++) { const n = i * (rs + 1) + j; p.setXYZ(n, cp.x + (p.getX(n) - cp.x) * k, cp.y + (p.getY(n) - cp.y) * k, cp.z + (p.getZ(n) - cp.z) * k); } }
    g.computeVertexNormals();
  }
  return g;
};

// ---------------- hull lines ----------------
export const HALF_L = 17;
const au = (x: number) => Math.min(1, Math.abs(x) / HALF_L);
/** keel bottom height (rocker toward both ends) */
export const bottomY = (x: number) => 1.75 * Math.max(0, (au(x) - 0.6) / 0.4) ** 2;
/** sheer (deck edge) height */
export const sheerY = (x: number) => 2.6 + 1.25 * au(x) ** 3;
/** half beam at the sheer and half width of the flat bottom */
export const halfBeam = (x: number) => Math.max(0.14, 3.3 * Math.max(0, 1 - au(x) ** 2.4) ** 0.55);
const flatW = (x: number) => halfBeam(x) * 0.48;
/** section point at girth s (0.3..1 = bilge start .. sheer) for the side at x: [z (>= 0), y] */
const sect = (x: number, s: number): [number, number] => {
  const W = halfBeam(x), Wb = flatW(x), yb = bottomY(x), H = sheerY(x) - yb, Ry = Math.min(0.45 * H, 1.25);
  if (s <= 0.65) { const a = (clamp01((s - 0.3) / 0.35) * Math.PI) / 2; return [Wb + (W - Wb) * Math.sin(a), yb + Ry * (1 - Math.cos(a))]; }
  const v = (s - 0.65) / 0.35; return [W * (1 + 0.04 * v), yb + Ry + (H - Ry) * v];
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** hull half width at height y (outer skin), and the girth slope there (dz/dy) */
export const hullZ = (x: number, y: number) => {
  let best = sect(x, 0.3), prev = best;
  for (let i = 1; i <= 70; i++) { const p = sect(x, 0.3 + (0.7 * i) / 70); if (p[1] >= y) { const k = (y - prev[1]) / Math.max(1e-4, p[1] - prev[1]); return { z: prev[0] + (p[0] - prev[0]) * k, slope: (p[0] - prev[0]) / Math.max(1e-4, p[1] - prev[1]) }; } prev = p; best = p; }
  return { z: best[0], slope: 0 };
};

// ---------------- the rotten patches (painted) and their new planks ----------------
/** side patches [side, x0, x1, y0, y1] (side +1 starboard), bottom patches [0, x0, x1, z0, z1] */
export const ROT: [number, number, number, number, number][] = [
  [1, -1.6, 1.4, 0.45, 1.35], [-1, -3.6, -0.8, 0.35, 1.2], [0, 1.8, 5.4, -0.9, 0.6], [1, 4.8, 7.8, 0.3, 1.1], [-1, 3.0, 5.4, 0.55, 1.45],
  [0, -6.2, -3.0, -0.4, 0.9], [1, -8.2, -5.6, 0.4, 1.25], [-1, -10.6, -8.2, 0.5, 1.3], [1, 9.6, 11.4, 0.6, 1.45], [-1, 8.4, 10.4, 0.35, 1.05],
];
const TW = 4096, TH = 768, YMAX = 4.2;
const texU = (side: number, x: number) => (side > 0 ? 0.5 : 0) + ((x + HALF_L) / (2 * HALF_L)) * 0.5;
const ragged = (g: CanvasRenderingContext2D, r: () => number, cx: number, cy: number, rx: number, ry: number) => {
  g.beginPath(); const n = 22;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = 0.72 + 0.35 * r(); const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.closePath();
};
const rotBlot = (g: CanvasRenderingContext2D, r: () => number, cx: number, cy: number, rx: number, ry: number) => {
  ragged(g, r, cx, cy, rx * 1.15, ry * 1.2); g.fillStyle = "rgba(70,86,40,.85)"; g.fill();                    // slimy green fringe
  ragged(g, r, cx, cy, rx, ry); g.fillStyle = "#2a2018"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#0c0806"; g.stroke(); // soft black wood
  for (let k = 0; k < 10; k++) { g.fillStyle = jit(r, "#4a3a28", 0.15, 6, 0.2); g.beginPath(); g.ellipse(cx + (r() - 0.5) * rx * 1.4, cy + (r() - 0.5) * ry * 1.2, 6 + r() * rx * 0.25, 3 + r() * 6, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 4; k++) { g.fillStyle = "#050302"; g.beginPath(); g.ellipse(cx + (r() - 0.5) * rx, cy + (r() - 0.5) * ry * 0.8, 4 + r() * 10, 2 + r() * 5, r(), 0, 7); g.fill(); } // holes
  g.strokeStyle = "rgba(200,170,120,.7)"; g.lineWidth = 3; for (let k = 0; k < 6; k++) { const x = cx + (r() - 0.5) * rx * 1.6, y = cy + (r() - 0.5) * ry; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 20, y + (r() - 0.5) * 8); g.stroke(); } // split fibres
  for (let k = 0; k < 14; k++) { g.strokeStyle = jit(r, "#5a7a30", 0.15, 8, 0.2); g.lineWidth = 3; const x = cx + (r() - 0.5) * rx * 2, y = cy + ry * (0.3 + r() * 0.7); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 14, x - 2 + (r() - 0.5) * 10, y + 22 + r() * 16); g.stroke(); } // weed
};
/** side skin: strakes running fore and aft, tar + weed below the waterline, red lacquer above with a gold band and painted scales */
const sideHD = () => ctex("hullSideHD", TW, TH, (g, r) => {
  const py = (y: number) => (1 - y / YMAX) * TH, wl = py(DRAFT);
  g.fillStyle = "#b8302a"; g.fillRect(0, 0, TW, wl);
  g.fillStyle = "#3a2c22"; g.fillRect(0, wl, TW, TH - wl);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, "#4c3a2a", 0.12, 6, 0.15); g.fillRect(r() * TW, wl + r() * (TH - wl), 20 + r() * 60, 3 + r() * 4); } // tarred grain
  for (let k = 0; k < 700; k++) { g.fillStyle = jit(r, "#c43a30", 0.06, 4, 0.1); g.fillRect(r() * TW, r() * wl, 30 + r() * 80, 2 + r() * 3); }
  // weed and slime along and below the waterline
  for (let k = 0; k < 500; k++) { const x = r() * TW, y = wl + 4 + r() * 60 * (r() + 0.3); g.strokeStyle = jit(r, k % 3 ? "#4f6a2c" : "#6a7c34", 0.12, 8, 0.2); g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 8 + r() * 18); g.stroke(); }
  g.fillStyle = "#f2e6c8"; g.fillRect(0, wl - 6, TW, 10); // waterline stripe
  g.fillStyle = "#e8b23a"; g.fillRect(0, py(2.42), TW, py(2.2) - py(2.42)); g.fillStyle = "#8a5a1a"; g.fillRect(0, py(2.2) - 3, TW, 3); g.fillRect(0, py(2.42), TW, 3);
  for (let x = 20; x < TW; x += 46) { g.strokeStyle = "#8a2018"; g.lineWidth = 3; g.beginPath(); g.arc(x, py(1.9), 22, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.beginPath(); g.arc(x + 23, py(1.75), 22, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } // painted scales
  // strake seams (every 0.3 m) and staggered butt joints, trenails
  for (let y = 0.15; y < YMAX; y += 0.3) { const yy = py(y); g.fillStyle = y < DRAFT ? "rgba(10,6,4,.7)" : "rgba(60,10,8,.55)"; g.fillRect(0, yy - 2, TW, 4);
    for (let x = r() * 200; x < TW; x += 180 + r() * 160) { g.fillRect(x, yy - (py(0) - py(0.3)), 3, py(0) - py(0.3)); g.fillStyle = "rgba(0,0,0,.45)"; for (const d of [-10, 10]) { g.beginPath(); g.arc(x + d, yy - 12, 2.5, 0, 7); g.fill(); } g.fillStyle = y < DRAFT ? "rgba(10,6,4,.7)" : "rgba(60,10,8,.55)"; } }
  // the rot
  const rs = rng(77);
  for (const [side, x0, x1, y0, y1] of ROT) { if (!side) continue;
    const cx = texU(side, (x0 + x1) / 2) * TW, cy = (py(y0) + py(y1)) / 2, rx = ((x1 - x0) / (4 * HALF_L)) * TW * 0.5, ry = (py(y0) - py(y1)) * 0.5;
    rotBlot(g, rs, cx, cy, rx, ry); }
});
/** the flat bottom: planks fore and aft, tar, weed, barnacles, rotten patches */
const BW = 2048, BH = 256, BZ = 2.2;
const bottomHD = () => ctex("hullBottomHD", BW, BH, (g, r) => {
  g.fillStyle = "#33281e"; g.fillRect(0, 0, BW, BH);
  for (let k = 0; k < 600; k++) { g.fillStyle = jit(r, "#43362a", 0.14, 6, 0.15); g.fillRect(r() * BW, r() * BH, 20 + r() * 60, 2 + r() * 4); }
  for (let z = 0; z < BH; z += 22) { g.fillStyle = "rgba(8,5,3,.75)"; g.fillRect(0, z, BW, 3); for (let x = r() * 100; x < BW; x += 110 + r() * 90) g.fillRect(x, z, 3, 22); }
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, "#9a9a86", 0.12, 6, 0.2); g.beginPath(); g.arc(r() * BW, r() * BH, 2 + r() * 3, 0, 7); g.fill(); } // barnacles
  for (let k = 0; k < 260; k++) { const x = r() * BW, y = r() * BH; g.strokeStyle = jit(r, "#4f6a2c", 0.15, 8, 0.2); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 14, y + (r() - 0.5) * 6); g.stroke(); }
  g.fillStyle = "#1a120c"; g.fillRect(0, BH / 2 - 8, BW, 16); // keel plank
  const rs = rng(78);
  for (const [side, x0, x1, z0, z1] of ROT) { if (side) continue;
    rotBlot(g, rs, ((x0 + x1) / 2 + HALF_L) / (2 * HALF_L) * BW, ((z0 + z1) / 2 + BZ) / (2 * BZ) * BH, ((x1 - x0) / (2 * HALF_L)) * BW * 0.5, ((z1 - z0) / (2 * BZ)) * BH * 0.5); }
});
const freshHD = () => ctex("freshPlank", 512, 64, (g, r) => {
  g.fillStyle = "#e6c48a"; g.fillRect(0, 0, 512, 64);
  for (let k = 0; k < 60; k++) { g.strokeStyle = jit(r, "#c89a5e", 0.1, 5, 0.15); g.lineWidth = 1.5 + r() * 2; const y = r() * 64; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 10, 340, y + (r() - 0.5) * 10, 512, y + (r() - 0.5) * 6); g.stroke(); }
  g.fillStyle = "rgba(120,80,40,.6)"; for (const x of [20, 492]) for (const y of [18, 46]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
});
const latticeHD = () => ctex("boatLattice", 256, 256, (g) => {
  g.fillStyle = "#f4e2b8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#8a2018"; g.lineWidth = 7;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.moveTo(0, i * 32 + 8); g.lineTo(256, i * 32 + 8); g.stroke(); }
  g.lineWidth = 18; g.strokeRect(0, 0, 256, 256); g.fillStyle = "#8a2018"; g.fillRect(0, 196, 256, 60);
});
const roofTileHD = () => ctex("boatTiles", 512, 512, (g, r) => {
  g.fillStyle = "#1f6a5a"; g.fillRect(0, 0, 512, 512); // green glazed tiles
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "#154a40"; g.fillRect(x, 0, 8, 512);
    for (let y = 0; y < 512; y += 64) { g.fillStyle = jit(r, "#2a8a72", 0.07, 3, 0.1); g.fillRect(x + 12, y + 4, 16, 58); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(x + 14, y + 6, 4, 50); } }
});

/** boat-local belly points (bottom + bilge) where drips form while it hangs */
export const BELLY: [number, number, number][] = [];
{ const r = rng(5); for (let i = 0; i < 28; i++) { const x = -11 + r() * 22, side = i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : -1;
  if (!side) BELLY.push([x, bottomY(x) - 0.01, (r() - 0.5) * 2 * flatW(x) * 0.9]);
  else { const y = 0.15 + r() * 0.4; BELLY.push([x, y, side * (hullZ(x, y).z + 0.01)]); } } }

export class Boat {
  root = new THREE.Group();
  /** new-plank strips, one group per rotten patch */
  private patches: THREE.Group[] = [];
  constructor(full = true) {
    const M = {
      side: lamb({ map: sideHD() }), bottom: lamb({ map: bottomHD() }), fresh: lamb({ map: freshHD() }),
      deck: lamb({ color: "#b07a48" }), red: lamb({ color: "#c0302a" }), redDark: lamb({ color: "#7a1c18" }), gold: phong({ color: "#e8b23a", specular: "#fff0b0", shininess: 40 }),
      goldDark: lamb({ color: "#b8801e" }), lattice: lamb({ map: latticeHD() }), tile: lamb({ map: roofTileHD(), side: THREE.DoubleSide }), ridge: lamb({ color: "#123a32" }),
      white: lamb({ color: "#f6f0e0" }), black: lamb({ color: "#141012" }), ivory: lamb({ color: "#efe2c0" }), whisker: lamb({ color: "#3a8a7a" }), mane: lamb({ color: "#e03a26" }),
      wood: lamb({ color: "#7a4a2a" }), cloth: lamb({ color: "#e8c040", side: THREE.DoubleSide }), clothRed: lamb({ color: "#d8322a", side: THREE.DoubleSide }), lantern: lamb({ color: "#e84a2a", emissive: "#ff5a28", emissiveIntensity: 0.5 }),
    };
    const b = new Batch();
    // ---- hull sides (own meshes: lofted grid per side) ----
    const NI = 72, NJ = 28;
    for (const side of [1, -1]) {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= NI; i++) { const x = -HALF_L + (2 * HALF_L * i) / NI;
        for (let j = 0; j <= NJ; j++) { const [z, y] = sect(x, 0.3 + (0.7 * j) / NJ); pos.push(x, y, side * z); uv.push(texU(side, x), y / YMAX); } }
      for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const a = i * (NJ + 1) + j, c = a + NJ + 1; if (side > 0) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const mid = (NI / 2) * (NJ + 1) + NJ - 4; if (Math.sign(g.attributes.normal.getZ(mid)) !== side) { const ix = g.index!.array as Uint16Array | Uint32Array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
      b.add(g, M.side);
    }
    // ---- flat bottom (rocker) ----
    { const pos: number[] = [], uv: number[] = [], idx: number[] = [], NZ = 4;
      for (let i = 0; i <= NI; i++) { const x = -HALF_L + (2 * HALF_L * i) / NI, w = flatW(x);
        for (let j = 0; j <= NZ; j++) { const z = -w + (2 * w * j) / NZ; pos.push(x, bottomY(x), z); uv.push((x + HALF_L) / (2 * HALF_L), (z + BZ) / (2 * BZ)); } }
      for (let i = 0; i < NI; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, c = a + NZ + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(10) > 0) { const ix = g.index!.array as Uint16Array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
      b.add(g, M.bottom);
      // keel timber and a rubbing strip under the bottom
      const kp: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const x = -HALF_L + 0.3 + ((2 * HALF_L - 0.6) * i) / 24; kp.push(V(x, bottomY(x) - 0.06, 0)); }
      b.add(tube(kp, 0.12, 48, 6), M.black);
    }
    // stem and stern posts close the ends
    for (const s of [1, -1]) { const x = s * (HALF_L - 0.05); b.add(rod(V(x - s * 0.4, bottomY(x - s * 0.4) - 0.1, 0), V(x + s * 0.35, sheerY(x) + 0.35, 0), 0.2, 8), M.redDark); }
    // ---- rub rails: gold along the sheer, red wale at 1.95 m ----
    for (const side of [1, -1]) {
      const sh: THREE.Vector3[] = [], wa: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) { const x = -HALF_L + 0.25 + ((2 * HALF_L - 0.5) * i) / 40; sh.push(V(x, sheerY(x) + 0.04, side * halfBeam(x) * 1.04)); const yw = Math.max(1.95, bottomY(x) + 0.3); wa.push(V(x, yw, side * (hullZ(x, yw).z + 0.03))); }
      b.add(tube(sh, 0.11, 80, 6), M.gold); b.add(tube(wa, 0.08, 80, 6), M.redDark);
    }
    // ---- deck + balustrade ----
    { const sh = new THREE.Shape(); const n = 40; for (let i = 0; i <= n; i++) { const x = -HALF_L + 0.6 + ((2 * HALF_L - 1.2) * i) / n; (i ? sh.lineTo(x, halfBeam(x) * 0.98) : sh.moveTo(x, halfBeam(x) * 0.98)); }
      for (let i = n; i >= 0; i--) { const x = -HALF_L + 0.6 + ((2 * HALF_L - 1.2) * i) / n; sh.lineTo(x, -halfBeam(x) * 0.98); }
      const dg = new THREE.ShapeGeometry(sh); dg.rotateX(Math.PI / 2); b.add(dg, M.deck, mtx(0, 2.6, 0)); }
    for (const side of [1, -1]) for (let x = -12.5; x <= 12.6; x += 1.0) { const z = side * (halfBeam(x) - 0.12); b.add(rod(V(x, 2.6, z), V(x, 3.4, z), 0.045, 6), M.red); }
    for (const side of [1, -1]) { const rp: THREE.Vector3[] = []; for (let x = -12.5; x <= 12.6; x += 1.0) rp.push(V(x, 3.42, side * (halfBeam(x) - 0.12))); b.add(tube(rp, 0.06, 50, 6), M.redDark); }
    // ---- the two-storey pavilion ----
    const col = (x: number, z: number, y0: number, y1: number) => { b.add(new THREE.CylinderGeometry(0.15, 0.17, y1 - y0, 12), M.red, mtx(x, (y0 + y1) / 2, z)); b.add(boxGeo2(x, y1 - 0.05, z, 0.42, 0.22, 0.42), M.goldDark); b.add(boxGeo2(x, y1 + 0.12, z, 0.62, 0.14, 0.3), M.gold); };
    const storey = (x0: number, x1: number, zw: number, y0: number, h: number, step: number) => {
      for (let x = x0; x <= x1 + 1e-3; x += step) for (const s of [1, -1]) col(x, s * zw, y0, y0 + h);
      for (const s of [1, -1]) { b.add(boxGeo2((x0 + x1) / 2, y0 + h + 0.3, s * zw, x1 - x0 + 0.6, 0.32, 0.26), M.redDark); for (const xx of [x0, x1]) b.add(boxGeo2(xx, y0 + h + 0.3, 0, 0.26, 0.32, 2 * zw + 0.26), M.redDark); }
      for (let x = x0; x < x1 - 1e-3; x += step) for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(step - 0.32, h * 0.78); if (s < 0) g.rotateY(Math.PI); b.add(g, M.lattice, mtx(x + step / 2, y0 + h * 0.43, s * (zw - 0.05))); }
      for (const xx of [x0, x1]) { const g = new THREE.PlaneGeometry(2 * zw - 0.32, h * 0.78); g.rotateY(xx > 0 ? Math.PI / 2 : -Math.PI / 2); b.add(g, M.lattice, mtx(xx + (xx > 0 ? 0.05 : -0.05), y0 + h * 0.43, 0)); }
      b.add(boxGeo2((x0 + x1) / 2, y0 + 0.06, 0, x1 - x0 + 0.5, 0.12, 2 * zw + 0.5), M.redDark);
    };
    storey(-8, 6, 1.75, 2.6, 2.5, 2);
    const r1 = hipRoof(8.6, 2.7, 5.55, 1.3, 0.75, 0.3); b.add(r1.g, M.tile);
    b.add(boxGeo2(-1, 6.1, 0, 8.5, 0.6, 2.0), M.redDark); // the upper floor rising through the lower roof
    storey(-4, 2, 1.3, 6.3, 2.0, 2);
    const r2 = hipRoof(4.6, 2.05, 8.75, 1.5, 0.7, 0.3); b.add(r2.g, M.tile, mtx(-1, 0, 0));
    b.add(rod(V(-1 - r2.rl - 0.3, 10.22, 0), V(-1 + r2.rl + 0.3, 10.22, 0), 0.16), M.ridge);
    for (const s of [-1, 1]) { const x = -1 + s * (r2.rl + 0.35); b.add(new THREE.ConeGeometry(0.26, 0.9, 8), M.gold, mtx(x, 10.65, 0, 0, [1, 1, 1], 0, -s * 0.5)); b.add(new THREE.SphereGeometry(0.2, 10, 8), M.gold, mtx(x - s * 0.15, 10.35, 0)); }
    b.add(new THREE.SphereGeometry(0.32, 12, 10), M.gold, mtx(-1, 10.58, 0)); b.add(new THREE.ConeGeometry(0.14, 0.7, 8), M.gold, mtx(-1, 11.1, 0));
    b.add(rod(V(-r1.rl - 0.3, 7.08, 0), V(r1.rl + 0.3, 7.08, 0), 0.0, 3), M.ridge);
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) { const c = V(-1 + sx * 4.6, r2.Y(1, 0) + 0.15, sz * 2.05); b.add(rod(V(-1 + sx * r2.rl, 10.16, 0), c, 0.1, 6), M.ridge); }
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) { const c = V(sx * 8.6, r1.Y(1, 0) + 0.12, sz * 2.7); b.add(rod(V(sx * 6.0, 6.2, sz * 1.5), c, 0.1, 6), M.ridge); b.add(new THREE.SphereGeometry(0.16, 10, 8), M.gold, mtx(c.x, c.y + 0.12, c.z)); }
    // lanterns under the lower eave corners, pennant poles at the deck corners, stern flag, steering oar, a parasol at the bow
    for (const [x, z] of [[-8.3, 2.2], [-8.3, -2.2], [6.3, 2.2], [6.3, -2.2]] as [number, number][]) { b.add(rod(V(x, 5.2, z), V(x, 4.75, z), 0.015), M.black); b.add(new THREE.SphereGeometry(0.26, 14, 10), M.lantern, mtx(x, 4.5, z, 0, [1, 1.25, 1])); b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), M.goldDark, mtx(x, 4.2, z)); }
    for (const [x, z] of [[-12.4, 2.4], [-12.4, -2.4], [12.3, 1.9], [12.3, -1.9]] as [number, number][]) { b.add(rod(V(x, 2.6, z), V(x, 6.6, z), 0.05), M.wood); const fl = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(-1.5, -0.35, 0), V(0, -0.8, 0)]); fl.computeVertexNormals(); b.add(fl, x > 0 ? M.cloth : M.clothRed, mtx(x, 6.55, z)); }
    b.add(rod(V(-14.6, 3.0, 0), V(-14.6, 9.5, 0), 0.08), M.wood); b.add(new THREE.PlaneGeometry(2.6, 1.6, 6, 2), M.clothRed, mtx(-15.95, 8.6, 0));
    b.add(rod(V(-14.8, 3.6, 0.5), V(-19.2, -0.2, 0.9), 0.08), M.wood); b.add(boxGeo2(-18.8, 0.3, 0.88, 1.2, 1.1, 0.08), M.wood, mtx(0, 0, 0)); // steering oar
    b.add(rod(V(10.5, 2.6, 0), V(10.5, 5.2, 0), 0.05), M.wood); b.add(new THREE.ConeGeometry(1.5, 0.6, 16, 1, true), M.cloth, mtx(10.5, 5.35, 0)); b.add(new THREE.CylinderGeometry(1.52, 1.52, 0.25, 16, 1, true), M.clothRed, mtx(10.5, 4.95, 0));
    // ---- the dragon: neck, head, mane ----
    const neck = [V(14.6, 2.7, 0), V(16.4, 3.3, 0), V(17.8, 4.6, 0), V(18.6, 5.9, 0), V(19.3, 6.6, 0)];
    b.add(tube(neck, 0.62, 30, 12, (u) => 1 - 0.35 * u), M.gold);
    { const nc = new THREE.CatmullRomCurve3(neck);
      for (let i = 0; i < 9; i++) { const u = 0.08 + i * 0.1, p = nc.getPointAt(u), t = nc.getTangentAt(u), nx = -t.y, ny = t.x; // red flame spikes on the back of the neck
        const g = new THREE.ConeGeometry(0.2, 0.9 - 0.04 * i, 4); g.rotateZ(Math.atan2(-nx, ny) - 0.35); const r = 0.62 * (1 - 0.35 * u);
        b.add(g, M.mane, mtx(p.x + nx * (r + 0.25), p.y + ny * (r + 0.25), p.z)); } }
    for (let i = 0; i < 7; i++) { const u = 0.12 + i * 0.12, p = new THREE.CatmullRomCurve3(neck).getPointAt(u); b.add(new THREE.TorusGeometry(0.6 - 0.035 * i, 0.05, 6, 16), M.goldDark, mtx(p.x, p.y, p.z, Math.PI / 2, [1, 1, 1], 0, -0.6 - 0.1 * i)); } // scale rings
    const H = V(19.7, 6.85, 0); // head centre
    b.add(new THREE.SphereGeometry(0.62, 16, 12), M.gold, mtx(H.x, H.y, H.z, 0, [1.15, 0.85, 0.95])); // cranium
    b.add(boxGeo2(H.x + 0.95, H.y - 0.05, 0, 1.3, 0.5, 0.72), M.gold); // upper snout
    b.add(new THREE.SphereGeometry(0.33, 12, 10), M.gold, mtx(H.x + 1.65, H.y + 0.12, 0, 0, [1, 0.9, 1.2])); // nose
    for (const s of [1, -1]) b.add(new THREE.SphereGeometry(0.09, 8, 6), M.black, mtx(H.x + 1.86, H.y + 0.18, s * 0.17)); // nostrils
    { const jaw = boxGeo2(0.6, 0, 0, 1.25, 0.2, 0.6); jaw.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.42)); b.add(jaw, M.gold, mtx(H.x + 0.3, H.y - 0.42, 0)); } // lower jaw, open
    b.add(boxGeo2(H.x + 0.95, H.y - 0.33, 0, 1.15, 0.08, 0.55), M.mane); // mouth
    for (let i = 0; i < 6; i++) { const x = H.x + 0.45 + i * 0.22; for (const s of [1, -1]) { const g = new THREE.ConeGeometry(0.06, i === 0 || i === 5 ? 0.34 : 0.16, 5); g.rotateX(Math.PI); b.add(g, M.white, mtx(x, H.y - 0.36, s * 0.24)); } } // upper teeth + fangs
    for (let i = 0; i < 4; i++) { const k = i / 3, x = H.x + 0.55 + k * 0.75, y = H.y - 0.55 - k * 0.32; for (const s of [1, -1]) b.add(new THREE.ConeGeometry(0.05, 0.16, 5), M.white, mtx(x, y + 0.08, s * 0.22)); }
    for (const s of [1, -1]) {
      b.add(new THREE.SphereGeometry(0.19, 12, 10), M.white, mtx(H.x + 0.42, H.y + 0.3, s * 0.42)); b.add(new THREE.SphereGeometry(0.1, 10, 8), M.black, mtx(H.x + 0.54, H.y + 0.32, s * 0.52)); // eyes
      b.add(boxGeo2(H.x + 0.38, H.y + 0.52, s * 0.42, 0.55, 0.12, 0.22), M.mane, mtx(0, 0, 0)); // brows
      b.add(tube([V(H.x - 0.1, H.y + 0.45, s * 0.3), V(H.x - 0.55, H.y + 1.1, s * 0.5), V(H.x - 1.2, H.y + 1.5, s * 0.6), V(H.x - 1.7, H.y + 1.45, s * 0.7)], 0.1, 16, 6, (u) => 1 - 0.7 * u), M.ivory); // horns
      b.add(tube([V(H.x - 0.7, H.y + 1.25, s * 0.55), V(H.x - 0.85, H.y + 1.6, s * 0.62)], 0.06, 4, 5, (u) => 1 - 0.6 * u), M.ivory);
      b.add(tube([V(H.x + 1.6, H.y - 0.05, s * 0.3), V(H.x + 1.9, H.y - 0.3, s * 0.8), V(H.x + 1.4, H.y - 0.9, s * 1.2), V(H.x + 0.6, H.y - 1.1, s * 1.4), V(H.x + 0.1, H.y - 0.8, s * 1.5)], 0.045, 24, 5, (u) => 1 - 0.7 * u), M.whisker); // whiskers
      for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(0.16, 0.8, 4); g.rotateZ(1.9 + i * 0.25); b.add(g, M.mane, mtx(H.x - 0.55 - i * 0.12, H.y + 0.05 - i * 0.18, s * (0.4 + i * 0.05))); } // cheek flames
    }
    for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(0.12, 0.6, 4); g.rotateZ(Math.PI + 0.3); b.add(g, M.ivory, mtx(H.x + 0.4 + i * 0.18, H.y - 1.0 - (i % 2) * 0.1, (i - 1.5) * 0.12)); } // beard
    // ---- the tail at the stern ----
    const tailP = [V(-14.8, 2.8, 0), V(-16.6, 3.6, 0), V(-17.8, 5.0, 0), V(-18.0, 6.4, 0), V(-17.3, 7.4, 0)];
    b.add(tube(tailP, 0.5, 28, 10, (u) => 1 - 0.75 * u), M.gold);
    for (let i = 0; i < 6; i++) { const p = new THREE.CatmullRomCurve3(tailP).getPointAt(0.1 + i * 0.14); const g = new THREE.ConeGeometry(0.16, 0.75 - i * 0.06, 4); g.rotateZ(0.9 - i * 0.35); b.add(g, M.mane, mtx(p.x - 0.35, p.y + 0.35, p.z)); }
    for (const s of [1, -1]) { const fin = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(-1.3, 1.4, s * 0.5), V(0.2, 1.9, 0), V(0, 0, 0), V(0.2, 1.9, 0), V(1.0, 1.2, -s * 0.2)]); fin.computeVertexNormals(); b.add(fin, M.mane, mtx(-17.3, 7.3, 0)); }
    if (full) { /* nothing extra */ }
    b.build(this.root);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // ---- new planks (one group per rotten patch; strips follow the strakes) ----
    for (const [side, x0, x1, a0, a1] of ROT) {
      const pg = new THREE.Group(), pb = new Batch(), L = x1 - x0 + 0.5;
      if (side) for (let y = Math.floor((a0 - 0.15) / 0.3) * 0.3 + 0.15; y < a1 + 0.05; y += 0.3) {
        const yc = y + 0.15, { z, slope } = hullZ((x0 + x1) / 2, yc), tilt = Math.atan(slope);
        const g = new THREE.BoxGeometry(L, 0.28, 0.07); g.rotateX(side * -tilt);
        pb.add(g, M.fresh, mtx((x0 + x1) / 2, yc, side * (z + 0.04)));
      }
      else for (let zz = a0 - 0.1; zz < a1 + 0.1; zz += 0.3) { const g = new THREE.BoxGeometry(L, 0.07, 0.28); pb.add(g, M.fresh, mtx((x0 + x1) / 2, bottomY((x0 + x1) / 2) - 0.04, zz + 0.14)); }
      pb.build(pg); pg.visible = false; this.root.add(pg); this.patches.push(pg);
    }
  }
  /** k = fraction of patches replaced (in list order) */
  planks(k: number) { const n = Math.round(k * this.patches.length); this.patches.forEach((p, i) => (p.visible = i < n)); }
}

const boxGeo2 = (x: number, y: number, z: number, w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

/** a Chinese hip roof with concave slopes and upturned eave corners: eave half sizes W x D at y0, ridge at y0 + h */
export const hipRoof = (W: number, D: number, y0: number, h: number, lift = 0.7, sag = 0.35) => {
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
