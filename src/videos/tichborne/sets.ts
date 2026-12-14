// The places of "The Woman Who Crawled Around a Field", built procedurally in the planes / pigeons style: Batch-merged pieces (one draw
// call per material), painted HD canvas textures (ctex + rng + jit from paint.ts), two-tone shading (twoTone from shade.ts). No model kits.
//   field - the Tichborne estate, Hampshire: rolling meadow (vertex-tinted, painted grass), the stone manor (walls, quoins, gabled
//           tile roof, two chimneys, oak door with iron straps, mullioned windows, stone steps), the cobbled yard with a cart, barrels
//           and a well, the hedgerow with the five-bar gate (open), the great oak, the stream with mud banks / stones / reeds,
//           wildflowers, rocks, hedged fields and woods on the hills, a far village and church; the sign THE CRAWLS
//   hall  - inside the manor: flagstone floor, stone walls, timber ceiling beams, the big hearth (jambs, mantel, hood, logs on
//           firedogs, sooty firebox + glow), the long trestle table with benches, candles, the bread (hidden in 1796), tapestry, window
// The flames, sparks and smoke are fx cards in cast.ts placed on their true sources (FIRE, CHIMNEY, the stick tip).
import * as THREE from "three";
import { Batch, boxGeo, V, addVeg, VegKind } from "./build";
import { ctex, jit, rng, grassHD, stoneHD, roofHD, planksHD, cobbleHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pathAt, SET_AT, SetName, V3, DOOR, GATE, OAK, SIGN, FIRE, TABLE, CHIMNEY } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rp = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
/** a cylinder between two points */
const rod = (b: Batch, m: THREE.Material, a: V3, c: V3, r: number, r2 = r, seg = 8) => {
  const d = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  b.add(g, m, new THREE.Matrix4().compose(V((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), q, V(1, 1, 1)));
};
const box = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile), m);

// ---------------- painted textures ----------------
const flatHD = (key: string, col: string, dots = 900, dv = 0.06) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < dots; k++) { g.fillStyle = jit(r, col, dv, 4, 0.1); const w = 3 + r() * 12; g.fillRect(r() * 512, r() * 512, w, w * (0.4 + r())); }
});
/** rough rubble stone wall (manor): irregular courses, light mortar, a few darker / warmer stones */
const rubbleHD = (key: string, base: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = "#b9ad97"; g.fillRect(0, 0, 1024, 1024);
  let y = 0;
  while (y < 1024) {
    const h = 44 + r() * 30; let x = -r() * 60;
    while (x < 1024) { const w = 60 + r() * 90; g.fillStyle = jit(r, base, 0.09, 6, 0.18); g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 10); g.fill();
      g.fillStyle = "rgba(255,248,230,.22)"; g.fillRect(x + 8, y + 7, w - 20, 5); g.fillStyle = "rgba(60,40,40,.16)"; g.fillRect(x + 8, y + h - 12, w - 16, 5); x += w; }
    y += h;
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(90,120,60,.18)"; g.beginPath(); g.ellipse(r() * 1024, 900 + r() * 124, 30 + r() * 60, 10 + r() * 20, 0, 0, 7); g.fill(); }
});
const barkHD = () => ctex("oakBark", 256, 512, (g, r) => {
  g.fillStyle = "#7a5236"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 256; g.strokeStyle = r() < 0.5 ? "rgba(50,30,20,.45)" : "rgba(170,130,90,.35)"; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y / 40 + i) * 8, y); g.stroke(); }
});
const doorHD = () => ctex("oakDoor", 256, 512, (g, r) => {
  g.fillStyle = "#6a3f24"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 5; i++) { g.fillStyle = jit(r, "#74462a", 0.08, 4, 0.1); g.fillRect(i * 51 + 3, 0, 46, 512); g.fillStyle = "rgba(30,15,10,.6)"; g.fillRect(i * 51, 0, 3, 512); }
  for (const y of [90, 420]) { g.fillStyle = "#2a2426"; g.fillRect(0, y, 256, 22); for (let x = 20; x < 256; x += 46) { g.fillStyle = "#6a6470"; g.beginPath(); g.arc(x, y + 11, 6, 0, 7); g.fill(); } }
  g.fillStyle = "#2a2426"; g.beginPath(); g.arc(200, 270, 16, 0, 7); g.lineWidth = 7; g.strokeStyle = "#2a2426"; g.stroke();
});
/** leaded window: dark blue-violet glass, diamond leading, two glints */
const leadHD = (key: string, glass: string) => ctex(key, 256, 384, (g) => {
  g.fillStyle = glass; g.fillRect(0, 0, 256, 384);
  const gr = g.createLinearGradient(0, 0, 256, 384); gr.addColorStop(0, "rgba(255,255,255,.18)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = "rgba(30,24,30,.75)"; g.lineWidth = 4;
  for (let k = -400; k < 700; k += 48) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 384 * 0.6, 384); g.moveTo(k + 384 * 0.6, 0); g.lineTo(k, 384); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 10; g.beginPath(); g.moveTo(40, 120); g.lineTo(110, 50); g.moveTo(60, 160); g.lineTo(150, 70); g.stroke();
});
const pathHD = () => ctex("dirtPath", 512, 512, (g, r) => {
  g.fillStyle = "#b89a6c"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 220; k++) { g.fillStyle = jit(r, "#a88a5e", 0.1, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 22, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 160; k++) { g.fillStyle = "rgba(255,245,220,.5)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const mudHD = () => ctex("mudBank", 512, 512, (g, r) => {
  g.fillStyle = "#7d6a4a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, "#6d5a3e", 0.12, 6, 0.15); g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 18, 3 + r() * 9, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 300; k++) { g.strokeStyle = "rgba(96,150,60,.7)"; g.lineWidth = 3; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 14); g.stroke(); }
});
const streamHD = () => ctex("streamHD", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "#4f8fb0"); gr.addColorStop(0.5, "#3f7fb8"); gr.addColorStop(1, "#4f8fb0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 70; i++) { const x = 60 + r() * 392, y = r() * 512, l = 20 + r() * 50; g.strokeStyle = r() < 0.5 ? "rgba(210,240,255,.7)" : "rgba(120,190,230,.6)"; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 6, y + l / 2, x, y + l); g.stroke(); }
});
const signHD = () => ctex("crawlsSign", 1024, 420, (g) => {
  g.fillStyle = "#8a5a32"; g.fillRect(0, 0, 1024, 420);
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#946238" : "#80532e"; g.fillRect(0, i * 84, 1024, 80); g.fillStyle = "rgba(40,20,10,.5)"; g.fillRect(0, i * 84 + 80, 1024, 4); }
  g.lineWidth = 18; g.strokeStyle = "#3a2418"; g.strokeRect(9, 9, 1006, 402);
  g.font = "900 150px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 16; g.strokeStyle = "#2a1810"; g.strokeText("THE CRAWLS", 512, 150); g.fillStyle = "#f6e7c4"; g.fillText("THE CRAWLS", 512, 150);
  // a little crawling lady (side view) under the name
  g.save(); g.translate(512, 330); g.fillStyle = "#f6e7c4"; g.strokeStyle = "#2a1810"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-150, 40); g.quadraticCurveTo(-120, -40, -20, -40); g.quadraticCurveTo(60, -50, 90, -20); g.lineTo(110, 40); g.lineTo(80, 40); g.lineTo(70, 0); g.lineTo(-60, 10); g.lineTo(-70, 40); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(130, -50, 34, 0, 7); g.fill(); g.stroke(); g.restore();
  g.strokeStyle = "#f6e7c4"; g.lineWidth = 7; g.setLineDash([16, 12]); g.beginPath(); g.ellipse(512, 330, 300, 60, 0, 0, 7); g.stroke();
});
const tapestryHD = () => ctex("tapestry", 512, 640, (g, r) => {
  g.fillStyle = "#8a2a34"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 900; i++) { g.fillStyle = jit(r, "#8a2a34", 0.08, 4, 0.1); g.fillRect(r() * 512, r() * 640, 4, 4); }
  g.strokeStyle = "#d1aa5c"; g.lineWidth = 16; g.strokeRect(24, 24, 464, 592);
  g.fillStyle = "#e8d6a8"; g.beginPath(); g.moveTo(256, 140); g.lineTo(380, 190); g.lineTo(370, 400); g.lineTo(256, 500); g.lineTo(142, 400); g.lineTo(132, 190); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = "#3a2418"; g.stroke();
  g.fillStyle = "#2f5a8a"; for (const [x, y] of [[210, 260], [302, 260], [256, 360]]) { g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); }
});
const glowTex = () => ctex("fireGlow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 200, 10, 128, 200, 150); gr.addColorStop(0, "rgba(255,190,90,1)"); gr.addColorStop(0.5, "rgba(255,110,40,.55)"); gr.addColorStop(1, "rgba(40,16,16,0)");
  g.fillStyle = "#1e1414"; g.fillRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

export type Sets = { groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>; bread: THREE.Group; gate: THREE.Group };

// ---------------- terrain ----------------
/** stream centre line (field set, metres) */
const STREAM: [number, number][] = [[-80, 34], [-40, 28], [-18, 22], [-4, 19.5], [6, 19.8], [12, 17.4], [18, 15.2], [26, 18], [34, 24], [60, 30], [110, 34]];
/** field height: flat over the action area, rolling hills beyond */
const hAt = (x: number, z: number) => {
  const r = Math.hypot((x - 3) / 1.1, z + 6);
  const k = THREE.MathUtils.smoothstep(r, 48, 140);
  return k * (7 + 5 * Math.sin(x / 41) + 4 * Math.cos(z / 33 + 1) + 3 * Math.sin((x + z) / 57)) + (r > 48 ? 0.15 * Math.sin(x / 3) * Math.cos(z / 4) * k : 0);
};
const ribbon = (pts: [number, number][], w: number, y: number) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const wv = w * (1 + 0.18 * Math.sin(i * 1.7));
    pos.push(pts[i][0] + nx * wv, y, pts[i][1] + nz * wv, pts[i][0] - nx * wv, y, pts[i][1] - nz * wv); uv.push(0, acc / 4, 1, acc / 4);
    if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
  return g;
};
/** smooth Catmull-Rom resample of a polyline */
const smoothLine = (p: [number, number][], n = 6): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const w = k / n, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const cr = (j: 0 | 1) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * w + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * w * w + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * w * w * w);
    out.push([cr(0), cr(1)]);
  }
  out.push(p[p.length - 1]); return out;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const grassT = grassHD(); grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping;
  const M = {
    grass: lamb({ map: grassT, vertexColors: true }), path: lamb({ map: pathHD() }), mud: lamb({ map: mudHD() }), water: lamb({ map: streamHD() }),
    wall: lamb({ map: rubbleHD("manorWall", "#cfc2a6") }), quoin: lamb({ map: flatHD("quoin", "#e6dcc4") }), roof: lamb({ map: roofHD("#8a5a4a") }), roofEdge: lamb({ color: "#6a4034" }),
    timber: lamb({ map: flatHD("timber", "#6a4a32", 700, 0.1) }), door: lamb({ map: doorHD() }), glass: lamb({ map: leadHD("glassDay", "#4a5a8a") }),
    step: lamb({ map: flatHD("stepStone", "#c9bfae") }), cobble: lamb({ map: cobbleHD() }), bark: lamb({ map: barkHD() }), wood: lamb({ map: flatHD("gateWood", "#9a7048", 700, 0.1) }),
    iron: lamb({ color: "#3a3640" }), rock: lamb({ map: flatHD("rock", "#a9a49a", 500, 0.1) }), sack: lamb({ map: flatHD("sackCloth", "#e9dfc6", 900, 0.05) }),
    reed: lamb({ color: "#6f9a3c" }), reedHead: lamb({ color: "#6a4a2a" }), sign: lamb({ map: signHD() }), straw: lamb({ color: "#d8b860" }),
    flower: ["#f4f0e4", "#f3c63a", "#e96f8a", "#9a7ad8", "#e2453c"].map((c) => lamb({ color: c })), stem: lamb({ color: "#4f8a3a" }),
    floor: lamb({ map: stoneHD("hallFloor", ["#b7aa98", "#aa9d8a", "#c1b4a2", "#a29482"], "#7a6e60") }), hallWall: lamb({ map: rubbleHD("hallWall", "#bfb29a") }),
    beam: lamb({ map: flatHD("beam", "#5a3a26", 700, 0.1) }), plaster: lamb({ map: flatHD("plaster", "#e3d6bc") }), soot: lamb({ color: "#2a2020" }),
    table: lamb({ map: planksHD() }), bread: lamb({ map: flatHD("crust", "#c8873e", 600, 0.12) }), candle: lamb({ color: "#f4ecd4" }), tapestry: lamb({ map: tapestryHD() }),
    pewter: twoTone(new THREE.MeshPhongMaterial({ color: "#9aa0a8", shininess: 40 })), cloth: lamb({ color: "#efe6d0" }),
  };
  M.floor.map = rp(M.floor.map!, 1, 1);
  const fg: Record<string, THREE.Object3D> = {};
  const mkFg = (name: string, fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); fg[name] = g; };
  const r = rng(77), U = (a: number, c: number) => a + (c - a) * r();
  const veg = (b: Batch, k: VegKind, x: number, z: number, h: number, q = 0) => addVeg(b, k, x, hAt(x, z), z, h, x * 131 + z * 7, q);
  const rock = (b: Batch, x: number, z: number, s: number) => { const g = new THREE.DodecahedronGeometry(1, 0); b.add(g, M.rock, mtx(x, hAt(x, z) + s * 0.25, z, U(0, 6), [s * U(0.9, 1.4), s * U(0.5, 0.8), s * U(0.8, 1.2)], U(-0.3, 0.3))); };
  const flowers = (b: Batch, x: number, z: number, n: number, rad: number, col = -1) => {
    for (let i = 0; i < n; i++) {
      const a = U(0, 6.28), d = Math.sqrt(r()) * rad, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, h = U(0.18, 0.4), c = col >= 0 ? col : Math.floor(r() * 5);
      rod(b, M.stem, [fx, 0, fz], [fx + U(-0.04, 0.04), h, fz], 0.012, 0.01, 4);
      b.add(new THREE.IcosahedronGeometry(0.05, 0), M.flower[c], mtx(fx, h, fz, 0, [1, 0.6, 1]));
    }
  };
  const tufts = (b: Batch, x: number, z: number, n: number, rad: number) => {
    for (let i = 0; i < n; i++) { const a = U(0, 6.28), d = Math.sqrt(r()) * rad, h = U(0.2, 0.45); b.add(new THREE.ConeGeometry(0.03, h, 4), M.reed, mtx(x + Math.cos(a) * d, h / 2, z + Math.sin(a) * d, 0, [1, 1, 1], U(-0.3, 0.3), U(-0.3, 0.3))); }
  };

  // ===== field =====
  {
    const b = new Batch(), G = groups.field;
    // -- terrain: 900 m, rolling beyond the action area, vertex-tinted patches (meadow / mown / damp) under the painted grass
    const ter = new THREE.PlaneGeometry(900, 900, 200, 200); ter.rotateX(-Math.PI / 2);
    const tp = ter.attributes.position as THREE.BufferAttribute, col: number[] = [], uvA = ter.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, hAt(x, z) - 0.02); uvA.setXY(i, x / 9, z / 9);
      const n = 0.5 + 0.25 * Math.sin(x / 9.7 + Math.cos(z / 13)) + 0.25 * Math.sin(z / 7.3 - x / 17);
      const field = Math.floor((x + 300) / 70) + Math.floor((z + 300) / 55), stripe = Math.hypot(x - 3, z + 6) > 60 ? ((field % 3) - 1) * 0.07 : 0;
      const k = 0.86 + 0.2 * n + stripe; col.push(k * 0.98, k * (1.0 + 0.04 * n), k * 0.9);
    }
    ter.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); ter.computeVertexNormals();
    { const tm = new THREE.Mesh(ter, M.grass); tm.receiveShadow = true; tm.matrixAutoUpdate = false; G.add(tm); }
    // -- stream: mud banks under the water ribbon, stones and reeds along both banks
    const sl = smoothLine(STREAM, 8);
    b.add(ribbon(sl, 2.3, 0.012), M.mud); b.add(ribbon(sl, 1.35, 0.03), M.water);
    for (let i = 0; i < sl.length; i += 2) {
      const [x, z] = sl[i], [x2, z2] = sl[Math.min(sl.length - 1, i + 1)], l = Math.hypot(x2 - x, z2 - z) || 1, nx = -(z2 - z) / l, nz = (x2 - x) / l;
      if (Math.abs(x) > 70) continue;
      for (const s of [-1, 1]) {
        if (r() < 0.55) rock(b, x + nx * s * U(1.4, 2.1), z + nz * s * U(1.4, 2.1), U(0.12, 0.3));
        if (r() < 0.5) for (let k = 0; k < 6; k++) { const px = x + nx * s * U(1.6, 2.5) + U(-0.4, 0.4), pz = z + nz * s * U(1.6, 2.5) + U(-0.4, 0.4), h = U(0.6, 1.2); rod(b, M.reed, [px, 0, pz], [px + U(-0.1, 0.1), h, pz + U(-0.1, 0.1)], 0.02, 0.012, 4); if (r() < 0.4) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), M.reedHead, mtx(px, h - 0.05, pz)); }
      }
    }
    // stepping stones at the bend
    for (let i = 0; i < 4; i++) rock(b, 8 + i * 0.4, 18.6 + i * 0.9 - 1.3, 0.32);
    // -- the manor: x -18..-2, z -44..-36, walls 6.4 m (two storeys), gable roof along x, quoins, plinth, chimneys
    const X0 = -18, X1 = -2, Z0 = -44, Z1 = -36, WH = 6.4;
    box(b, M.wall, X0, 0, Z0, X1, WH, Z1, 3.2);
    box(b, M.quoin, X0 - 0.06, 0, Z1 - 0.12, X1 + 0.06, 0.45, Z1 + 0.12, 1.5); // plinth
    box(b, M.quoin, X0 - 0.06, 3.1, Z1 - 0.06, X1 + 0.06, 3.3, Z1 + 0.08, 1.5); // string course
    for (const x of [X0, X1]) for (let y = 0; y < WH; y += 0.6) { const w = (y / 0.6) % 2 ? 0.45 : 0.7, sx = x === X0 ? 1 : -1; box(b, M.quoin, x - 0.07 * sx - (sx < 0 ? 0 : 0), y + 0.02, Z1 - w, x + sx * w, y + 0.56, Z1 + 0.07); }
    // roof: two slopes + gable ends (stone) + ridge
    const RH = 4.2, ov = 0.5;
    const slope = (front: boolean) => { const g = new THREE.PlaneGeometry(X1 - X0 + 2 * ov, Math.hypot((Z1 - Z0) / 2 + ov, RH)); const a = Math.atan2(RH, (Z1 - Z0) / 2 + ov);
      g.rotateX(front ? -Math.PI / 2 + a : -Math.PI / 2 - a); if (!front) g.rotateY(Math.PI); return g; };
    const sl0 = slope(true); sl0.translate((X0 + X1) / 2, WH + RH / 2 - 0.08, Z1 - ((Z1 - Z0) / 2 + ov) / 2 + ov); b.add(sl0, M.roof);
    const sl1 = slope(false); sl1.translate((X0 + X1) / 2, WH + RH / 2 - 0.08, Z0 + ((Z1 - Z0) / 2 + ov) / 2 - ov); b.add(sl1, M.roof);
    // roof thickness edges (eaves) and ridge
    box(b, M.roofEdge, X0 - ov, WH - 0.3, Z1 + ov - 0.08, X1 + ov, WH - 0.12, Z1 + ov + 0.06);
    box(b, M.roofEdge, X0 - ov, WH + RH - 0.2, (Z0 + Z1) / 2 - 0.16, X1 + ov, WH + RH + 0.08, (Z0 + Z1) / 2 + 0.16);
    for (const x of [X0, X1]) { const sh = new THREE.Shape(); sh.moveTo(Z0 - 0.1, 0); sh.lineTo(Z1 + 0.1, 0); sh.lineTo((Z0 + Z1) / 2, RH); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x + (x === X0 ? 0.2 : 0.2), WH, 0); b.add(g, M.wall); }
    // chimneys (one is CHIMNEY's stack, on the back slope) with pots
    for (const [cx, cz] of [[CHIMNEY[0], CHIMNEY[2]], [-4.6, -41.5]] as [number, number][]) {
      box(b, M.quoin, cx - 0.65, WH, cz - 0.65, cx + 0.65, CHIMNEY[1] - 0.5, cz + 0.65, 1.2);
      box(b, M.roofEdge, cx - 0.8, CHIMNEY[1] - 0.7, cz - 0.8, cx + 0.8, CHIMNEY[1] - 0.45, cz + 0.8);
      for (const dx of [-0.3, 0.3]) b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 10), M.roofEdge, mtx(cx + dx, CHIMNEY[1] - 0.2, cz));
    }
    // door (1.3 x 2.25 m, a 2 m-scale door) in a stone arch surround, iron straps painted on, studded
    const dx0 = DOOR[0] - 0.65, dx1 = DOOR[0] + 0.65;
    box(b, M.door, dx0, 0.45, Z1, dx1, 2.7, Z1 + 0.06);
    box(b, M.quoin, dx0 - 0.32, 0.45, Z1, dx0, 2.95, Z1 + 0.18); box(b, M.quoin, dx1, 0.45, Z1, dx1 + 0.32, 2.95, Z1 + 0.18);
    box(b, M.quoin, dx0 - 0.4, 2.7, Z1, dx1 + 0.4, 3.05, Z1 + 0.22);
    // three stone steps up to the door (rise .17, tread .45): the top step is y .51
    for (let i = 0; i < 3; i++) box(b, M.step, DOOR[0] - 1.6 + i * 0.12, 0, Z1 + 0.05, DOOR[0] + 1.6 - i * 0.12, 0.17 * (3 - i), Z1 + 1.4 - i * 0.45, 1);
    // windows: leaded glass in timber frames with stone sills and mullions, two rows
    const win = (cx: number, y0: number, w: number, h: number) => {
      box(b, M.glass, cx - w / 2, y0, Z1 - 0.02, cx + w / 2, y0 + h, Z1 + 0.03);
      box(b, M.quoin, cx - w / 2 - 0.16, y0 - 0.16, Z1, cx + w / 2 + 0.16, y0, Z1 + 0.22); // sill
      box(b, M.quoin, cx - w / 2 - 0.2, y0 + h, Z1, cx + w / 2 + 0.2, y0 + h + 0.18, Z1 + 0.16); // hood
      box(b, M.quoin, cx - 0.06, y0, Z1, cx + 0.06, y0 + h, Z1 + 0.1); // mullion
      for (const s of [-1, 1]) box(b, M.quoin, cx + s * (w / 2) - 0.08, y0, Z1, cx + s * (w / 2) + 0.08, y0 + h, Z1 + 0.1);
    };
    for (const x of [-16, -13.2, -6.8, -4]) win(x, 1.1, 1.2, 1.5);
    for (const x of [-16, -13.2, -10, -6.8, -4]) win(x, 4.0, 1.1, 1.3);
    // -- yard: cobbles in front of the house, a dirt track to the gate, a cart with sacks, barrels, a well, a bench
    const yard = new THREE.PlaneGeometry(20, 9); yard.rotateX(-Math.PI / 2); const ytex = rp(M.cobble.map!, 4, 1.8);
    b.add(yard, lamb({ map: ytex }), mtx(-10, 0.01, -31.4));
    const trk = ribbon(smoothLine([[-8, -28.2], [-4, -27.6], [0, -27.0], [GATE[0], -26.4], [GATE[0] + 0.2, -25.6]], 8), 0.8, 0.014); b.add(trk, M.path);
    // cart
    { const cx = -15.6, cz = -30.5; box(b, M.wood, cx - 1.2, 0.7, cz - 0.7, cx + 1.2, 0.8, cz + 0.7, 1); for (const s of [-1, 1]) box(b, M.wood, cx - 1.2, 0.8, cz + s * 0.7 - 0.05, cx + 1.2, 1.15, cz + s * 0.7 + 0.05, 1);
      for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(0.5, 0.06, 6, 18), M.wood, mtx(cx, 0.52, cz + s * 0.82)); b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 8), M.iron, mtx(cx, 0.52, cz + s * 0.82, 0, [1, 1, 1], Math.PI / 2)); for (let k = 0; k < 4; k++) rod(b, M.wood, [cx, 0.52, cz + s * 0.82], [cx + Math.cos(k * 0.785) * 0.48, 0.52 + Math.sin(k * 0.785) * 0.48, cz + s * 0.82], 0.025); }
      rod(b, M.wood, [cx + 1.2, 0.75, cz - 0.4], [cx + 3.0, 0.3, cz - 0.4], 0.05); rod(b, M.wood, [cx + 1.2, 0.75, cz + 0.4], [cx + 3.0, 0.3, cz + 0.4], 0.05);
      for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(0.32, 12, 8), M.sack, mtx(cx - 0.7 + k * 0.45, 1.05, cz + (k % 2 ? 0.2 : -0.2), k, [1, 0.8, 0.75])); }
    for (const [x, z] of [[-1.4, -36.8], [-0.7, -36.6], [-1.1, -35.9]]) { b.add(new THREE.CylinderGeometry(0.34, 0.3, 0.85, 14), M.wood, mtx(x, 0.425, z)); for (const y of [0.15, 0.7]) b.add(new THREE.TorusGeometry(0.33, 0.025, 5, 16), M.iron, mtx(x, y, z, 0, [1, 1, 1], Math.PI / 2)); }
    { const wx = -19.5, wz = -29; b.add(new THREE.CylinderGeometry(0.9, 0.95, 0.85, 18, 1, true), M.step, mtx(wx, 0.42, wz)); b.add(new THREE.TorusGeometry(0.9, 0.1, 6, 20), M.step, mtx(wx, 0.85, wz, 0, [1, 1, 1], Math.PI / 2));
      const wd = new THREE.CircleGeometry(0.85, 18); wd.rotateX(-Math.PI / 2); b.add(wd, M.soot, mtx(wx, 0.6, wz));
      for (const s of [-1, 1]) rod(b, M.wood, [wx + s * 0.85, 0.8, wz], [wx + s * 0.85, 2.3, wz], 0.07); rod(b, M.wood, [wx - 1.0, 2.2, wz], [wx + 1.0, 2.2, wz], 0.06);
      const rf = new THREE.ConeGeometry(1.4, 0.8, 4); rf.rotateY(Math.PI / 4); b.add(rf, M.roof, mtx(wx, 2.7, wz, 0, [1, 1, 0.7])); }
    box(b, M.wood, -22.6, 0.42, -35.4, -20.2, 0.5, -35.0); for (const x of [-22.3, -20.5]) box(b, M.wood, x - 0.05, 0, -35.35, x + 0.05, 0.42, -35.05);
    // -- hedgerow along z -26 with the gate gap (GATE x +- 1.6), and round the field; posts and a stile
    const hedgeRow = (x0: number, z0: number, x1: number, z1: number, h = 1.7) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3.0)), yaw = -Math.atan2(z1 - z0, x1 - x0);
      const hb = new Batch();
      for (let i = 0; i < n; i++) addVeg(hb, "hedge", -L / 2 + (i + 0.5) * (L / n), 0, 0, h * U(0.9, 1.12), x0 * 13 + i * 7 + z0, 0);
      const g = new THREE.Group(); hb.build(g); g.position.set((x0 + x1) / 2, hAt((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2); g.rotation.y = yaw; G.add(g);
      for (let i = 0; i < n; i += 3) { const u = (i + 0.3) / n; if (Math.hypot(x0 + (x1 - x0) * u - GATE[0], z0 + (z1 - z0) * u - GATE[2]) < 14) continue; veg(b, r() < 0.5 ? "round" : "fat", x0 + (x1 - x0) * u + U(-0.5, 0.5), z0 + (z1 - z0) * u + U(-0.5, 0.5), U(6, 9), 1); }
    };
    hedgeRow(-40, -26, GATE[0] - 1.75, -26); hedgeRow(GATE[0] + 1.75, -26, 44, -26);
    hedgeRow(-24, -25, -24, 30); hedgeRow(34, -25, 34, 30, 1.9); hedgeRow(-24, 38, 34, 38, 1.9);
    // the gate: two square posts, a five-bar gate swung open into the field (hinge on the west post), latch
    for (const s of [-1, 1]) { box(b, M.wood, GATE[0] + s * 1.7 - 0.13, 0, -26.13, GATE[0] + s * 1.7 + 0.13, 1.45, -25.87); b.add(new THREE.ConeGeometry(0.19, 0.18, 4), M.wood, mtx(GATE[0] + s * 1.7, 1.54, -26, Math.PI / 4)); }
    const gate = new THREE.Group(); { const gb = new Batch(), W = 3.1;
      for (let i = 0; i < 5; i++) box(gb, M.wood, 0, 0.25 + i * 0.24, -0.04, W, 0.34 + i * 0.24, 0.04);
      for (const x of [0, W / 2, W - 0.1]) box(gb, M.wood, x, 0.2, -0.05, x + 0.1, 1.32, 0.05);
      const br = Math.atan2(1.0, W - 0.2); gb.add(boxGeo(V(-(W - 0.2) / 2 / Math.cos(br), -0.045, -0.04), V((W - 0.2) / 2 / Math.cos(br), 0.045, 0.04)), M.wood, mtx(W / 2, 0.78, 0, 0, [1, 1, 1], 0, br));
      box(gb, M.iron, W - 0.15, 0.95, -0.06, W + 0.1, 1.02, 0.06); for (const y of [0.4, 1.15]) box(gb, M.iron, -0.08, y, -0.06, 0.25, y + 0.05, 0.06);
      gb.build(gate); gate.position.set(GATE[0] - 1.57, 0, -26); gate.rotation.y = 1.25; G.add(gate); }
    // -- the great oak at OAK (h 14): fat canopy, a thick buttressed trunk, two low limbs, roots, a few acorns of moss and the bare soil ring
    veg(b, "fat", OAK[0], OAK[2], 14, 0);
    rod(b, M.bark, [OAK[0], 0, OAK[2]], [OAK[0], 5.4, OAK[2]], 1.05, 0.72, 12);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; rod(b, M.bark, [OAK[0] + Math.cos(a) * 0.6, 0.55, OAK[2] + Math.sin(a) * 0.6], [OAK[0] + Math.cos(a) * 1.7, 0.02, OAK[2] + Math.sin(a) * 1.7], 0.3, 0.12, 6); }
    for (const [a, l] of [[2.6, 4.8], [0.4, 4.2], [4.4, 3.8]]) rod(b, M.bark, [OAK[0], 4.6, OAK[2]], [OAK[0] + Math.cos(a) * l, 6.6, OAK[2] + Math.sin(a) * l], 0.38, 0.18, 8);
    const ring = new THREE.CircleGeometry(3.2, 24); ring.rotateX(-Math.PI / 2); b.add(ring, M.mud, mtx(OAK[0], 0.008, OAK[2]));
    // -- field dressing: flower patches, tufts, rocks, a few young trees and bushes
    for (let i = 0; i < 46; i++) { const x = U(-20, 30), z = U(-22, 34); if (Math.abs(z - 19) < 3.4 && x > -30) continue; flowers(b, x, z, 10 + Math.floor(r() * 10), U(0.6, 1.6)); }
    for (let i = 0; i < 70; i++) tufts(b, U(-20, 30), U(-24, 34), 8, 0.5);
    for (let i = 0; i < 14; i++) { const x = U(-20, 30), z = U(-22, 34), sz = U(0.2, 0.6); let near = false; for (let k = 0; k < 100; k++) { const [px, pz] = pathAt(k / 100); if (Math.hypot(px - x, pz - z) < 3.5) near = true; } if (!near) rock(b, x, z, sz); }
    for (const [x, z, k, h] of [[-18, 4, "bush", 1.8], [27, -12, "bush", 2.0], [24, 30, "round", 7], [-16, 28, "fat", 8], [28, 4, "tall", 9], [-20, -12, "round", 6.5]] as [number, number, VegKind, number][]) veg(b, k, x, z, h, 1);
    // -- beyond: hedged hills with woods, a far village (cottages + church tower) on the south-east rise
    for (let i = 0; i < 90; i++) { const a = U(0, 6.28), d = U(70, 260), x = 3 + Math.cos(a) * d, z = -6 + Math.sin(a) * d; if (z < -60 && Math.abs(x + 10) < 40) continue;
      veg(b, (["round", "fat", "tall", "cone"] as VegKind[])[Math.floor(r() * 4)], x, z, U(7, 14), 2); }
    for (let i = 0; i < 9; i++) { const x = 120 + i * 9 + U(-3, 3), z = 150 + (i % 3) * 8, y = hAt(x, z);
      box(b, M.plaster, x - 2.5, y - 0.5, z - 2, x + 2.5, y + 3, z + 2); const rf = new THREE.ConeGeometry(3.8, 2.6, 4); rf.rotateY(Math.PI / 4); b.add(rf, M.roof, mtx(x, y + 4.3, z, 0, [1, 1, 0.75])); }
    { const x = 150, z = 172, y = hAt(x, z); box(b, M.quoin, x - 2.5, y - 0.5, z - 2.5, x + 2.5, y + 14, z + 2.5, 3); b.add(new THREE.ConeGeometry(3.3, 6, 4), M.roofEdge, mtx(x, y + 17, z, Math.PI / 4)); }
    // -- THE CRAWLS sign: two posts and a painted board facing the gate path
    { const sx = SIGN[0], sz = SIGN[2]; for (const s of [-1, 1]) box(b, M.wood, sx + s * 0.85 - 0.07, 0, sz - 0.07, sx + s * 0.85 + 0.07, 2.2, sz + 0.07);
      box(b, M.wood, sx - 1.15, 2.05, sz - 0.1, sx + 1.15, 2.15, sz + 0.1); b.add(new THREE.PlaneGeometry(2.0, 0.82), M.sign, mtx(sx, 1.6, sz + 0.08));
      box(b, M.timber, sx - 1.02, 1.17, sz, sx + 1.02, 2.03, sz + 0.07); flowers(b, sx, sz - 0.6, 18, 0.8); }
    b.build(G);
    // -- foreground framing props
    mkFg("flowers", (fb) => { flowers(fb, 0, 0, 40, 0.5); tufts(fb, 0, 0, 30, 0.6); });
    mkFg("reeds", (fb) => { for (let k = 0; k < 16; k++) { const px = U(-0.4, 0.4), pz = U(-0.4, 0.4), h = U(0.7, 1.3); rod(fb, M.reed, [px, 0, pz], [px + U(-0.15, 0.15), h, pz], 0.022, 0.012, 4); if (k % 3 === 0) fb.add(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6), M.reedHead, mtx(px, h - 0.05, pz)); } });
    mkFg("post", (fb) => { box(fb, M.wood, -0.1, 0, -0.1, 0.1, 1.3, 0.1); fb.add(new THREE.ConeGeometry(0.15, 0.14, 4), M.wood, mtx(0, 1.37, 0, Math.PI / 4)); flowers(fb, 0, 0.2, 14, 0.4); });
    mkFg("sacks", (fb) => { for (let k = 0; k < 5; k++) { const x = (k % 3) * 0.55 - 0.5, y = k < 3 ? 0.32 : 0.82, z = k < 3 ? 0 : 0.05; fb.add(new THREE.SphereGeometry(0.36, 14, 10), M.sack, mtx(x + (k >= 3 ? 0.27 : 0), y, z, k, [0.85, 0.95, 0.7])); fb.add(new THREE.CylinderGeometry(0.08, 0.14, 0.2, 8), M.sack, mtx(x + (k >= 3 ? 0.27 : 0), y + 0.38, z)); } });
  }

  // ===== hall (interior; no front wall: the camera stands there) =====
  const bread = new THREE.Group();
  {
    const b = new Batch(), G = groups.hall, W = 7, D0 = -6, D1 = 5, H = 5;
    const fl = new THREE.PlaneGeometry(W * 2, D1 - D0 + 4); fl.rotateX(-Math.PI / 2); const ft = fl.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < ft.count; i++) ft.setXY(i, ft.getX(i) * 4.5, ft.getY(i) * 4.5); b.add(fl, M.floor, mtx(0, 0, (D0 + D1) / 2 + 2));
    // back wall around the hearth (x -3.4 .. -0.6 is the hearth), side walls; a window on the left wall
    box(b, M.hallWall, -W, 0, D0 - 0.4, -3.4, H, D0, 2.5); box(b, M.hallWall, -0.6, 0, D0 - 0.4, W, H, D0, 2.5);
    box(b, M.soot, -3.4, 0, D0 - 0.4, -0.6, 2.0, D0 - 0.3);
    box(b, M.hallWall, -W - 0.4, 0, D0, -W, H, D1, 2.5); box(b, M.hallWall, W, 0, D0, W + 0.4, H, D1, 2.5);
    box(b, M.glass, -W + 0.01, 1.4, -2.2, -W + 0.05, 3.4, -0.8); box(b, M.quoin, -W, 1.25, -2.4, -W + 0.3, 1.4, -0.6);
    for (const z of [-2.2, -1.5, -0.8]) box(b, M.quoin, -W, 1.4, z - 0.06, -W + 0.12, 3.4, z + 0.06);
    // ceiling beams + boards (no shadows from the ceiling)
    const cb = new Batch(); const ce = new THREE.PlaneGeometry(W * 2 + 1, D1 - D0 + 2); ce.rotateX(Math.PI / 2); cb.add(ce, M.plaster, mtx(0, H, (D0 + D1) / 2));
    for (let x = -W + 0.6; x < W; x += 1.6) cb.add(boxGeo(V(x - 0.13, H - 0.32, D0), V(x + 0.13, H, D1)), M.beam);
    box(cb, M.beam, -W, H - 0.5, -0.2, W, H - 0.2, 0.2); cb.build(G, false);
    // hearth: jambs, mantel, hood (chimney breast), hearth stone, firedogs and logs, sooty back with a glow
    const hx = FIRE[0] - 600;
    box(b, M.quoin, hx - 1.45, 0, D0, hx - 0.95, 1.9, D0 + 0.75, 1); box(b, M.quoin, hx + 0.95, 0, D0, hx + 1.45, 1.9, D0 + 0.75, 1);
    box(b, M.beam, hx - 1.65, 1.9, D0, hx + 1.65, 2.25, D0 + 0.9, 1);
    b.add(boxGeo(V(hx - 1.4, 2.25, D0), V(hx + 1.4, H, D0 + 0.6), 2.5), M.hallWall);
    box(b, M.step, hx - 1.7, 0, D0, hx + 1.7, 0.08, D0 + 1.5, 1);
    for (const s of [-1, 1]) { box(b, M.iron, hx + s * 0.55 - 0.03, 0.08, FIRE[2] - 0.3, hx + s * 0.55 + 0.03, 0.18, FIRE[2] + 0.3); box(b, M.iron, hx + s * 0.55 - 0.03, 0.08, FIRE[2] + 0.28, hx + s * 0.55 + 0.03, 0.45, FIRE[2] + 0.34); }
    for (const [a, y] of [[0.12, 0.22], [-0.15, 0.22], [0.05, 0.36]]) rod(b, M.bark, [hx - 0.75, y, FIRE[2] + a], [hx + 0.75, y + 0.02, FIRE[2] - a * 0.5], 0.09, 0.08, 8);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.9), new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(1.4, 1.2, 1.1) })); glow.position.set(hx, 0.95, D0 - 0.28); glow.layers.set(NOINK); G.add(glow);
    // the long table (top y .8) with trestles and benches, candles, a pewter jug
    const [tx, , tz] = [TABLE[0] - 600, 0, TABLE[2]];
    box(b, M.table, tx - 1.9, 0.74, tz - 0.55, tx + 1.9, 0.82, tz + 0.55, 1.5);
    for (const s of [-1, 1]) { box(b, M.beam, tx + s * 1.4 - 0.07, 0, tz - 0.42, tx + s * 1.4 + 0.07, 0.74, tz + 0.42); box(b, M.beam, tx + s * 1.4 - 0.1, 0, tz - 0.5, tx + s * 1.4 + 0.1, 0.08, tz + 0.5); }
    box(b, M.beam, tx - 1.4, 0.3, tz - 0.05, tx + 1.4, 0.4, tz + 0.05);
    for (const s of [-1, 1]) { box(b, M.table, tx - 1.7, 0.42, tz + s * 0.95 - 0.16, tx + 1.7, 0.48, tz + s * 0.95 + 0.16, 1.5); for (const e of [-1, 1]) box(b, M.beam, tx + e * 1.4 - 0.05, 0, tz + s * 0.95 - 0.1, tx + e * 1.4 + 0.05, 0.42, tz + s * 0.95 + 0.1); }
    for (const x of [tx - 1.3, tx + 1.3]) { b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 12), M.pewter, mtx(x, 0.845, tz)); b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 10), M.candle, mtx(x, 0.98, tz)); }
    b.add(new THREE.CylinderGeometry(0.08, 0.11, 0.3, 12), M.pewter, mtx(tx + 0.9, 0.97, tz + 0.25));
    // tapestry, shields, rushes
    b.add(new THREE.PlaneGeometry(2.0, 2.5), M.tapestry, mtx(5.2, 2.9, D0 + 0.02)); box(b, M.beam, 4.0, 4.15, D0, 6.4, 4.25, D0 + 0.1);
    for (let i = 0; i < 40; i++) { const x = U(-6, 6), z = U(-4.5, 3); b.add(new THREE.PlaneGeometry(U(0.3, 0.7), 0.03), M.straw, mtx(x, 0.006, z, U(0, 3), [1, 1, 1], -Math.PI / 2)); }
    b.build(G);
    // the bread on the table (hidden in 1796): loaves on a cloth, a basket
    const bb = new Batch(); box(bb, M.cloth, tx - 1.0, 0.82, tz - 0.4, tx + 0.6, 0.83, tz + 0.4);
    for (let k = 0; k < 6; k++) bb.add(new THREE.SphereGeometry(0.15, 14, 10), M.bread, mtx(tx - 0.8 + k * 0.26, 0.9, tz + (k % 2 ? 0.14 : -0.12), k, [1.3, 0.7, 0.9]));
    bb.build(bread); G.add(bread);
    mkFg("loaves", (fb) => { box(fb, M.table, -0.5, -0.04, -0.3, 0.5, 0, 0.3); for (let k = 0; k < 3; k++) fb.add(new THREE.SphereGeometry(0.16, 14, 10), M.bread, mtx(-0.3 + k * 0.3, 0.07, (k % 2) * 0.1, k, [1.3, 0.75, 0.95])); });
  }
  return { groups, fg, bread, gate: new THREE.Group() };
};
