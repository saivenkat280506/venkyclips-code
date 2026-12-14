// The places of "The Pigeons That Quit the Navy", built procedurally in the planes / inspector style: Batch-merged pieces (one draw call
// per material), painted HD canvas textures (ctex + rng + jit from paint.ts), two-tone shading (twoTone from shade.ts). No model kits.
//   deck     - USS Langley flight deck (y 0) over a grey hull on open sea (y -7); the pigeon house on the stern between two big guns,
//              the hull side painted U.S.S. LANGLEY, a parked biplane, Tangier Island low on the horizon
//   yard     - Norfolk Navy Yard: concrete quay, a drydock with the hull being rebuilt, two tall gantry cranes with long jibs,
//              a brick shop with the NAVY YARD sign, water beyond the quay, a second Langley that sails off (line 16)
//   chart    - the chart room: the wall chart (Norfolk pin = HOME, a ship icon that sails away), chart table, portholes
//   street   - the cat gag: OLD house, NEW house, a moving van
//   quarters - inside the pigeon house: pigeon-hole wall, a narrow bunk, porthole with the sea
// Animated bits posed by world.ts: the biplanes + propellers, the sailing ship, the loft sign swap, the chart ship icon, lamps.
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, rng, planksHD, brick, cobbleHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3 } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const unlit = (t: THREE.Texture, transparent = false) => new THREE.MeshBasicMaterial({ map: t, fog: false, transparent, alphaTest: transparent ? 0.3 : 0 });
/** a cylinder between two points */
const rod = (b: Batch, m: THREE.Material, a: V3, c: V3, r: number) => {
  const d = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, 6); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  b.add(g, m, new THREE.Matrix4().compose(V((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), q, V(1, 1, 1)));
};

// ---------------- painted textures ----------------
const flatHD = (key: string, col: string, dots = 900, dv = 0.05) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < dots; k++) { g.fillStyle = jit(r, col, dv, 4, 0.1); const w = 3 + r() * 12; g.fillRect(r() * 512, r() * 512, w, w * (0.4 + r())); }
});
const oceanHD = () => ctex("oceanHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#3d7fc4"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 700; k++) { g.fillStyle = jit(r, "#4a8dd0", 0.08, 6, 0.1); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 60, 3 + r() * 5, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 220; k++) { g.strokeStyle = "rgba(235,248,255,.75)"; g.lineWidth = 3; const x = r() * 1024, y = r() * 1024, w = 10 + r() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
});
const boardHD = (key: string, w: number, h: number, bg: string, fg: string, lines: [string, number][], rim = "#241726") => ctex(key, w, h, (g) => {
  g.fillStyle = rim; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(14, 14, w - 28, h - 28);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  const tot = lines.reduce((a, [, s]) => a + s * 1.1, 0); let y = h / 2 - tot / 2;
  for (const [s, z] of lines) { g.font = `900 ${z}px 'Arial Black', Georgia, serif`; g.fillText(s, w / 2, y + z * 0.55, w - 50); y += z * 1.1; }
});
const hullTextHD = () => ctex("hullText", 2048, 256, (g) => {
  g.fillStyle = "#fbf6ea"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 180px 'Arial Black', sans-serif";
  g.strokeStyle = "#241726"; g.lineWidth = 16; g.strokeText("U.S.S. LANGLEY  1922", 1024, 132, 1960); g.fillText("U.S.S. LANGLEY  1922", 1024, 132, 1960);
});
/** the pigeon house front: cream boards, 3 x 2 round pigeon holes with tiny ledges, a door */
const loftFrontHD = () => ctex("loftFront", 512, 384, (g, r) => {
  g.fillStyle = "#f0d9a4"; g.fillRect(0, 0, 512, 384);
  for (let y = 0; y < 384; y += 32) { g.fillStyle = jit(r, "#e8cd92", 0.05, 4, 0.1); g.fillRect(0, y, 512, 30); g.fillStyle = "rgba(90,60,30,.35)"; g.fillRect(0, y + 30, 512, 2); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
    const x = 92 + i * 164, y = 92 + j * 150;
    g.fillStyle = "#3a2a2a"; g.beginPath(); g.arc(x, y, 40, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = "#241726"; g.stroke();
    g.fillStyle = "#b8743a"; g.fillRect(x - 56, y + 42, 112, 16); g.strokeRect(x - 56, y + 42, 112, 16);
  }
});
const loftSideHD = () => ctex("loftSide", 384, 384, (g, r) => {
  g.fillStyle = "#f0d9a4"; g.fillRect(0, 0, 384, 384);
  for (let y = 0; y < 384; y += 32) { g.fillStyle = jit(r, "#e8cd92", 0.05, 4, 0.1); g.fillRect(0, y, 384, 30); g.fillStyle = "rgba(90,60,30,.35)"; g.fillRect(0, y + 30, 384, 2); }
  g.fillStyle = "#9fd4f0"; g.beginPath(); g.arc(192, 170, 70, 0, 7); g.fill(); g.lineWidth = 16; g.strokeStyle = "#b8743a"; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#241726"; g.stroke();
  g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(150, 120, 18, 60);
});
const cubbyHD = () => ctex("cubbies", 1024, 512, (g, r) => {
  g.fillStyle = "#c89a5a"; g.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const x = 16 + i * 126, y = 16 + j * 124;
    g.fillStyle = "#4a3022"; g.fillRect(x, y, 112, 110); g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(x, y, 112, 110);
    g.strokeStyle = "#e8c860"; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); const sx = x + 10 + r() * 90, sy = y + 90 + r() * 16; g.moveTo(sx, sy); g.lineTo(sx + 14 - r() * 28, sy - 6 - r() * 8); g.stroke(); }
    if (r() < 0.35) { g.fillStyle = "#fbfbf6"; g.beginPath(); g.ellipse(x + 30 + r() * 50, y + 80, 9, 5, r(), 0, 7); g.fill(); }
  }
});
const chartHD = () => ctex("chartMap", 1400, 860, (g, r) => {
  g.fillStyle = "#3d2a1e"; g.fillRect(0, 0, 1400, 860);
  g.fillStyle = "#cfe4ea"; g.fillRect(20, 20, 1360, 820);
  for (let k = 0; k < 160; k++) { g.strokeStyle = "rgba(60,110,150,.25)"; g.lineWidth = 2; const x = 400 + r() * 960, y = 30 + r() * 800; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 22, y); g.stroke(); }
  // land on the left: Virginia, the bay, Tangier Island
  g.fillStyle = "#e8d8a8"; g.strokeStyle = "#241726"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(20, 20); g.lineTo(420, 20); g.bezierCurveTo(380, 160, 470, 240, 400, 330); g.bezierCurveTo(330, 430, 470, 520, 430, 620); g.bezierCurveTo(400, 720, 300, 760, 330, 840); g.lineTo(20, 840); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#b8d08a"; for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(40 + r() * 300, 60 + r() * 740, 14, 8, 0, 0, 7); g.fill(); }
  g.fillStyle = "#e8d8a8"; g.beginPath(); g.ellipse(560, 210, 40, 22, 0.4, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#241726"; g.textAlign = "center"; g.font = "italic 700 34px Georgia, serif"; g.fillText("Tangier I.", 560, 270);
  g.font = "900 46px Georgia, serif"; g.fillText("NORFOLK", 230, 455);
  g.font = "900 60px 'Arial Black', sans-serif"; g.fillStyle = "#c0302a"; g.fillText("HOME", 230, 560);
  g.fillStyle = "#241726"; g.font = "italic 700 40px Georgia, serif"; g.fillText("Atlantic Ocean", 1000, 700);
  // compass rose
  g.save(); g.translate(1200, 160); g.fillStyle = "#c0302a"; g.beginPath(); g.moveTo(0, -80); g.lineTo(18, 0); g.lineTo(0, 80); g.lineTo(-18, 0); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-80, 0); g.lineTo(0, 18); g.lineTo(80, 0); g.lineTo(0, -18); g.closePath(); g.fillStyle = "#fbf6ea"; g.fill(); g.stroke(); g.restore();
});
const shipIconHD = () => ctex("shipIcon", 512, 256, (g) => {
  g.strokeStyle = "#241726"; g.lineWidth = 10; g.lineJoin = "round";
  g.fillStyle = "#7a8698"; g.beginPath(); g.moveTo(30, 120); g.lineTo(482, 120); g.lineTo(430, 200); g.lineTo(70, 200); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#c89a5a"; g.fillRect(20, 96, 472, 26); g.strokeRect(20, 96, 472, 26);
  g.fillStyle = "#f0d9a4"; g.fillRect(52, 50, 60, 46); g.strokeRect(52, 50, 60, 46);
  g.fillStyle = "#241726"; g.font = "900 40px 'Arial Black', sans-serif"; g.textAlign = "center"; g.fillText("LANGLEY", 256, 175);
});
const wickerHD = () => ctex("wicker", 256, 256, (g, r) => {
  g.fillStyle = "#c08a48"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 256; x += 32) { g.fillStyle = jit(r, "#a8743a", 0.08, 4, 0.1); g.fillRect(x, y, 16, 14); }
});

export type Plane = { g: THREE.Group; prop: THREE.Object3D };
export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  planes: Record<"deck" | "yard", Plane>; sail: THREE.Group; signNo: THREE.Mesh; signXO: THREE.Mesh; chartShip: THREE.Mesh; lamps: THREE.Mesh[];
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const M = {
    planks: lamb({ map: rep(planksHD(), 1, 1) }), ocean: lamb({ map: rep(oceanHD(), 160, 160) }), hull: lamb({ map: flatHD("hullGrey", "#8b95a6") }), hullDark: lamb({ color: "#5d6678" }),
    steel: phong({ color: "#9aa3b2", specular: "#ffffff", shininess: 60 }), gun: lamb({ color: "#7d8696" }), iron: lamb({ color: "#3e4250" }),
    loftF: lamb({ map: loftFrontHD() }), loftS: lamb({ map: loftSideHD() }), roof: lamb({ color: "#3f8a5a" }), trim: lamb({ color: "#b8743a" }), wood: lamb({ color: "#a8784a" }), woodDark: lamb({ color: "#6a4630" }),
    concrete: lamb({ map: rep(flatHD("concrete", "#c9c2b4", 1400, 0.06), 1, 1) }), dockWall: lamb({ color: "#9a948a" }), crane: lamb({ color: "#d0582e" }), craneDark: lamb({ color: "#8a3a22" }),
    brick: lamb({ map: rep(brick(), 1, 1) }), island: lamb({ color: "#6a9a4a" }), sand: lamb({ color: "#e4d0a0" }), cream: lamb({ color: "#efe2c4" }), red: lamb({ color: "#c0302a" }),
    wing: lamb({ color: "#f0e6cc" }), fuse: lamb({ color: "#8b95a6" }), tyre: lamb({ color: "#2a2428" }), blue: lamb({ color: "#2f4a8a" }), white: lamb({ color: "#f6f2e8" }),
    wall: lamb({ map: flatHD("cabinWall", "#c8a272") }), cubby: lamb({ map: cubbyHD() }), blanket: lamb({ map: flatHD("blanket", "#5a6aa8", 600, 0.08) }), pillow: lamb({ color: "#f6f2e8" }),
    cobble: lamb({ map: rep(cobbleHD(), 1, 1) }), wicker: lamb({ map: wickerHD() }), sack: lamb({ color: "#d8c49a" }), van: lamb({ color: "#3a7a6a" }), green: lamb({ color: "#3f6a3a" }),
  };
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const lamp = (G: THREE.Group, x: number, y: number, z: number, r = 0.1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.2) })); m.position.set(x, y, z); m.layers.set(NOINK); G.add(m); lamps.push(m);
  };
  const sign = (G: THREE.Group, tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unlit(tex)); m.position.set(x, y, z); m.rotation.y = ry; m.layers.set(NOINK); G.add(m); return m;
  };
  /** a 1920s navy biplane (nose +z, wheels at y 0) */
  const biplane = (G: THREE.Group): Plane => {
    const g = new THREE.Group(), b = new Batch();
    b.add(boxGeo(V(-0.45, 0.7, -3.2), V(0.45, 1.5, 2.2)), M.fuse); b.add(boxGeo(V(-0.3, 0.85, -4.6), V(0.3, 1.35, -3.2)), M.fuse);
    b.add(boxGeo(V(-4.6, 0.75, 0.2), V(4.6, 0.85, 1.6)), M.wing); b.add(boxGeo(V(-4.8, 2.25, 0.4), V(4.8, 2.35, 1.8)), M.wing);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) { rod(b, M.iron, [x, 0.85, 0.5], [x, 2.25, 0.7], 0.04); rod(b, M.iron, [x, 0.85, 1.4], [x, 2.25, 1.6], 0.04); }
    b.add(boxGeo(V(-1.8, 1.0, -4.6), V(1.8, 1.08, -3.8)), M.wing); b.add(boxGeo(V(-0.05, 1.08, -4.6), V(0.05, 2.0, -3.9)), M.red);
    b.add(boxGeo(V(-0.06, 1.3, -4.4), V(0.06, 1.9, -4.0)), M.white); b.add(boxGeo(V(-0.07, 1.5, -4.3), V(0.07, 1.8, -4.1)), M.blue);
    for (const x of [-0.8, 0.8]) { b.add(new THREE.TorusGeometry(0.32, 0.12, 8, 18).rotateY(Math.PI / 2), M.tyre, mtx(x, 0.42, 1.2)); rod(b, M.iron, [x, 0.42, 1.2], [x * 0.4, 0.75, 1.0], 0.04); }
    b.add(new THREE.CylinderGeometry(0.42, 0.45, 0.4, 14).rotateX(Math.PI / 2), M.iron, mtx(0, 1.1, 2.4));
    for (const x of [-4.2, 4.2]) { const r = new THREE.CircleGeometry(0.42, 20); r.rotateX(-Math.PI / 2); b.add(r, M.blue, mtx(x, 2.36, 1.1)); const w = new THREE.CircleGeometry(0.2, 16); w.rotateX(-Math.PI / 2); b.add(w, M.red, mtx(x, 2.37, 1.1)); }
    b.build(g);
    const prop = new THREE.Group(); const pb = new Batch(); pb.add(boxGeo(V(-1.25, -0.08, -0.03), V(1.25, 0.08, 0.03)), M.woodDark); pb.build(prop); prop.position.set(0, 1.1, 2.65); g.add(prop);
    G.add(g); return { g, prop };
  };
  /** a Langley hull + flight deck along x (bow +x), waterline y 0 */
  const langley = (b: Batch, x0: number, x1: number, y: number, w: number) => {
    b.add(boxGeo(V(x0, y, -w), V(x1, y + 4.5, w)), M.hull); b.add(boxGeo(V(x1, y, -w * 0.6), V(x1 + 6, y + 4.5, w * 0.6)), M.hull);
    for (let x = x0 + 2; x < x1; x += 5) for (const z of [-w + 0.3, w - 0.3]) b.add(boxGeo(V(x - 0.2, y + 4.5, z - 0.2), V(x + 0.2, y + 7, z + 0.2)), M.iron);
    b.add(boxGeo(V(x0 - 1, y + 7, -w - 1), V(x1 + 4, y + 7.4, w + 1)), M.planks);
  };

  // ===== deck: the Langley at sea =====
  let signNo: THREE.Mesh, signXO: THREE.Mesh;
  {
    const b = new Batch(), G = groups.deck;
    const sea = new THREE.PlaneGeometry(3000, 3000); sea.rotateX(-Math.PI / 2); b.add(sea, M.ocean, mtx(0, -7, 0));
    b.add(boxGeo(V(-10, -0.3, -78), V(10, 0, 9.5), 4), M.planks);
    for (const x of [-10.1, 9.9]) b.add(boxGeo(V(x, -0.45, -78), V(x + 0.2, 0.08, 9.5)), M.woodDark);
    b.add(boxGeo(V(-9, -7.5, -80), V(9, -2.6, 5.5), 6), M.hull); b.add(boxGeo(V(-6, -7.5, -88), V(6, -2.6, -80)), M.hull);
    for (let z = -76; z < 9; z += 4) for (const x of [-8.8, 8.8]) b.add(boxGeo(V(x - 0.18, -2.6, z - 0.18), V(x + 0.18, -0.3, z + 0.18)), M.iron);
    for (let z = -74; z < 8; z += 8) b.add(boxGeo(V(-8.8, -1.6, z - 0.1), V(8.8, -1.4, z + 0.1)), M.iron);
    b.add(boxGeo(V(-8.6, -2.6, -78), V(8.6, -2.4, 5.5)), M.hullDark);
    // deck markings: a centre line, bollards, a few tie-downs
    b.add(boxGeo(V(-0.12, 0.0, -74), V(0.12, 0.012, 4)), M.cream);
    for (const z of [-60, -40, -20, 0]) for (const x of [-8.6, 8.6]) b.add(new THREE.CylinderGeometry(0.22, 0.26, 0.45, 12), M.iron, mtx(x, 0.22, z));
    // two big guns on the stern quarters: pedestal ring, slab-sided shield with a rivet band, long banded barrel, muzzle swell
    for (const sg of [-1, 1]) {
      const x = 4.4 * sg, z = 7.2, ry = sg * 0.6, G0 = mtx(x, 0, z, ry);
      const put = (g: THREE.BufferGeometry, m: THREE.Material, lx: number, ly: number, lz: number) => b.add(g, m, G0.clone().multiply(mtx(lx, ly, lz)));
      put(new THREE.CylinderGeometry(1.25, 1.4, 0.35, 24), M.iron, 0, 0.17, 0);
      put(new THREE.CylinderGeometry(1.05, 1.1, 0.45, 24), M.gun, 0, 0.57, 0);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; put(new THREE.SphereGeometry(0.06, 8, 6), M.iron, Math.cos(a) * 1.08, 0.82, Math.sin(a) * 1.08); }
      // shield: back box + sloped front plate + roof, open slot for the barrel
      put(boxGeo(V(-1.05, 0, -0.9), V(1.05, 1.6, 0.5)), M.gun, 0, 0.8, 0);
      b.add(boxGeo(V(-1.05, 0, -0.05), V(1.05, 1.5, 0.05)), M.gun, G0.clone().multiply(mtx(0, 0.85, 0.75, 0, [1, 1, 1], -0.35)));
      put(boxGeo(V(-1.12, 0, -0.95), V(1.12, 0.12, 1.0)), M.iron, 0, 2.4, 0);
      put(boxGeo(V(-1.08, 0, -0.93), V(1.08, 0.16, 0.53)), M.iron, 0, 1.55, 0); // rivet band
      for (let k = 0; k < 9; k++) put(new THREE.SphereGeometry(0.055, 8, 6), M.steel, -0.9 + k * 0.225, 1.63, 0.56);
      for (const sx of [-1.07, 1.07]) for (let k = 0; k < 5; k++) put(new THREE.SphereGeometry(0.05, 8, 6), M.steel, sx, 1.0 + k * 0.3, 0.3);
      // barrel along +z with bands and a muzzle swell, recoil cylinders under it
      const B = (r0: number, r1: number, L: number, z0: number, m: THREE.Material) => put(new THREE.CylinderGeometry(r1, r0, L, 18).rotateX(Math.PI / 2), m, 0, 1.75, z0 + L / 2);
      B(0.34, 0.3, 1.0, 0.6, M.steel); B(0.26, 0.2, 4.2, 1.6, M.steel);
      for (const zb of [1.7, 2.8, 4.0]) B(0.3, 0.3, 0.14, zb, M.iron);
      B(0.27, 0.3, 0.5, 5.8, M.iron);
      put(new THREE.CircleGeometry(0.16, 18), M.tyre, 0, 1.75, 6.31);
      for (const sx of [-0.2, 0.2]) put(new THREE.CylinderGeometry(0.09, 0.09, 1.4, 10).rotateX(Math.PI / 2), M.iron, sx, 1.45, 1.4);
    }
    // the pigeon house (front face z 6.2), on legs, green gable roof, landing ledges
    for (const [x, z] of [[-1.15, 6.35], [1.15, 6.35], [-1.15, 7.65], [1.15, 7.65]]) b.add(boxGeo(V(x - 0.07, 0, z - 0.07), V(x + 0.07, 0.5, z + 0.07)), M.woodDark);
    b.add(boxGeo(V(-1.3, 0.5, 6.2), V(1.3, 2.3, 7.8)), M.loftS);
    const front = new THREE.PlaneGeometry(2.6, 1.8); front.rotateY(Math.PI); b.add(front, M.loftF, mtx(0, 1.4, 6.19, 0, [1, 1, 1]));
    b.add(new THREE.BoxGeometry(1.84, 1.84, 1.56).rotateZ(Math.PI / 4), M.roof, mtx(0, 2.3, 7.0, 0, [1.05, 0.5, 1]));
    b.add(boxGeo(V(-1.6, 2.28, 6.0), V(1.6, 2.36, 8.0)), M.roof);
    b.add(boxGeo(V(-1.4, 0.45, 6.05), V(1.4, 0.55, 6.2)), M.trim);
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 6).rotateZ(Math.PI / 2), M.woodDark, mtx(0, 2.0, 5.95));
    b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.12, 14), M.red, mtx(0.9, 0.06, 5.5)); // feed bowl
    b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 14), M.sand, mtx(0.9, 0.12, 5.5));
    b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.1, 14), M.blue, mtx(-0.9, 0.05, 5.6)); // water bowl
    // Tangier Island, low on the horizon off the starboard quarter
    b.add(new THREE.SphereGeometry(1, 32, 14), M.island, mtx(34, -7, 150, 0, [42, 9, 14])); b.add(new THREE.SphereGeometry(1, 32, 14), M.sand, mtx(34, -7.8, 150, 0, [47, 4.5, 17]));
    b.add(new THREE.SphereGeometry(1, 20, 10), M.green, mtx(22, -1.5, 148, 0, [12, 6, 8])); b.add(new THREE.SphereGeometry(1, 20, 10), M.green, mtx(46, -2.5, 152, 0, [10, 5, 7]));
    b.add(new THREE.CylinderGeometry(0.9, 1.3, 9, 12), M.white, mtx(33, 5, 150)); b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.6, 12), M.red, mtx(33, 9.8, 150)); b.add(new THREE.ConeGeometry(1.2, 1.8, 12), M.red, mtx(33, 11, 150));
    b.build(G);
    sign(G, hullTextHD(), 30, 3.75, 9.02, -4.8, -30, Math.PI / 2);
    signNo = sign(G, boardHD("noRent", 768, 256, "#c0302a", "#fff4e0", [["NO RENT", 150]]), 1.4, 0.46, 0, 2.6, 6.15, Math.PI);
    signXO = sign(G, boardHD("xoSign", 768, 256, "#22305f", "#f3c545", [["EXECUTIVE", 92], ["OFFICER", 92]]), 1.4, 0.46, 0, 2.6, 6.14, Math.PI); signXO.visible = false;
    const sv = sign(G, boardHD("seaView", 640, 200, "#2f6a9a", "#fff4e0", [["SEA VIEW", 120]]), 1.1, 0.34, 1.32, 2.0, 7.0, Math.PI / 2); void sv;
  }
  const deckPlane = biplane(groups.deck);

  // ===== yard: Norfolk Navy Yard =====
  const sail = new THREE.Group();
  {
    const b = new Batch(), G = groups.yard;
    const sea = new THREE.PlaneGeometry(3000, 1500); sea.rotateX(-Math.PI / 2); b.add(sea, M.ocean, mtx(0, -2, -764)); // water only beyond the quay edge (z < -14): the drydock stays dry
    // quay (y 0) with the drydock cut in at x -34..-12, z -14..34
    b.add(boxGeo(V(-140, -3, -14), V(-34, 0, 120), 6), M.concrete); b.add(boxGeo(V(-12, -3, -14), V(140, 0, 120), 6), M.concrete); b.add(boxGeo(V(-34, -3, 34), V(-12, 0, 120), 6), M.concrete);
    b.add(boxGeo(V(-34, -9, -14), V(-12, -8.6, 34)), M.dockWall);
    for (let k = 0; k < 4; k++) { b.add(boxGeo(V(-34, -8.6 + k * 2.15, -14), V(-33 + k * 0.9, -6.45 + k * 2.15, 34)), M.dockWall); b.add(boxGeo(V(-13 - k * 0.9, -8.6 + k * 2.15, -14), V(-12, -6.45 + k * 2.15, 34)), M.dockWall); }
    b.add(boxGeo(V(-34, -9, -14.6), V(-12, -1.0, -14)), M.iron); // the dock gate
    // the hull in the dock (bow toward the gate), half rebuilt: girders up, deck half laid
    b.add(boxGeo(V(-28.5, -8.6, -10), V(-17.5, 2.6, 30), 4), M.hull); b.add(boxGeo(V(-27, -8.6, -12.5), V(-19, 2.6, -10)), M.hull); b.add(boxGeo(V(-28.6, 0.4, -10), V(-17.4, 0.9, 30)), M.red); // boot-top stripe
    b.add(new THREE.CylinderGeometry(4, 4, 11.2, 3, 1).rotateY(Math.PI / 6), M.hull, mtx(-23, -3.0, -13.5, 0, [1, 1, 0.9])); // bow wedge
    for (let z = -9; z < 30; z += 4) for (const x of [-28, -18]) b.add(boxGeo(V(x - 0.18, 2.6, z - 0.18), V(x + 0.18, 5.4, z + 0.18)), M.iron);
    b.add(boxGeo(V(-29, 5.4, 8), V(-17, 5.65, 30)), M.planks);
    for (let z = -8; z < 8; z += 2) b.add(boxGeo(V(-29, 5.4, z - 0.1), V(-17, 5.55, z + 0.1)), M.iron);
    // two gantry cranes (legs x -8..-4), jibs over the dock at y ~20; the near one has a low cross beam at y 6
    for (const zc of [0, 12]) {
      for (const x of [-8, -4]) for (const z of [zc - 2, zc + 2]) b.add(boxGeo(V(x - 0.25, 0, z - 0.25), V(x + 0.25, 18.5, z + 0.25)), M.crane);
      for (let y = 2; y < 18; y += 4) {
        for (const z of [zc - 2, zc + 2]) { rod(b, M.craneDark, [-8, y, z], [-4, y + 4, z], 0.08); b.add(boxGeo(V(-8, y - 0.12, z - 0.12), V(-4, y + 0.12, z + 0.12)), M.crane); }
        for (const x of [-8, -4]) rod(b, M.craneDark, [x, y, zc - 2], [x, y + 4, zc + 2], 0.08);
      }
      b.add(boxGeo(V(-9, 18.5, zc - 2.6), V(-3, 19.4, zc + 2.6)), M.crane);
      b.add(boxGeo(V(-7.5, 19.4, zc - 1.6), V(-3.6, 22.0, zc + 1.6)), M.craneDark); // cab
      b.add(boxGeo(V(-7.0, 20.4, zc + 1.62), V(-5.0, 21.4, zc + 1.66)), M.cream);
      for (const z of [zc - 0.7, zc + 0.7]) { b.add(boxGeo(V(-26, 19.6, z - 0.15), V(4, 19.9, z + 0.15)), M.crane); b.add(boxGeo(V(-26, 20.1, z - 0.15), V(4, 20.4, z + 0.15)), M.crane); }
      for (let x = -26; x < 4; x += 2) { rod(b, M.craneDark, [x, 19.9, zc - 0.7], [x + 2, 20.1, zc - 0.7], 0.06); rod(b, M.craneDark, [x, 19.9, zc + 0.7], [x + 2, 20.1, zc + 0.7], 0.06); }
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 9, 6), M.iron, mtx(-22, 15.2, zc)); b.add(boxGeo(V(-22.4, 10.3, zc - 0.3), V(-21.6, 10.8, zc + 0.3)), M.iron);
      b.add(boxGeo(V(-8.3, 0, zc - 2.5), V(-3.7, 0.15, zc + 2.5)), M.iron);
    }
    b.add(boxGeo(V(-8, 5.9, 13.85), V(-4, 6.25, 14.15)), M.crane);
    // the brick shop with the NAVY YARD sign, crates, bollards on the quay edge
    b.add(boxGeo(V(14, 0, -8), V(34, 10, 10), 4), M.brick); b.add(boxGeo(V(13.6, 10, -8.4), V(34.4, 10.6, 10.4)), M.woodDark);
    for (let x = 16; x < 33; x += 3.2) b.add(boxGeo(V(x, 2.5, 10.0), V(x + 1.4, 5.5, 10.05)), M.iron);
    for (const [x, z] of [[8, -12], [16, -12], [24, -12], [0, -12], [-40, -12], [-52, -12]] as const) b.add(new THREE.CylinderGeometry(0.3, 0.36, 0.7, 12), M.iron, mtx(x, 0.35, z));
    for (const [x, z, h] of [[22, 14, 2], [23.4, 14.3, 1], [22.6, 15.6, 3]] as const) for (let k = 0; k < h; k++) b.add(boxGeo(V(-0.6, 0, -0.6), V(0.6, 1.2, 0.6)), M.wood, mtx(x, k * 1.2, z, 0.2 * k));
    b.add(boxGeo(V(-60, 0, 20), V(-40, 8, 32), 4), M.brick);
    // quay-edge rail (line 16 perch): posts + a timber rail between the bollards at x 0..8
    for (let x = 0.6; x < 8; x += 2.3) b.add(boxGeo(V(x - 0.1, 0, -12.9), V(x + 0.1, 1.0, -12.7)), M.woodDark);
    b.add(boxGeo(V(0.3, 1.0, -12.95), V(7.9, 1.14, -12.65)), M.wood);
    b.build(G);
    sign(G, boardHD("yardSign", 1280, 256, "#1f2f5a", "#f6ecd2", [["NORFOLK NAVY YARD", 150]]), 14, 2.8, 24, 8.0, 10.1);
    // the Langley under way (posed by world.ts on line 16)
    const sb = new Batch(); langley(sb, -30, 30, 0, 6.5); sb.add(boxGeo(V(-28, 7.4, -1.4), V(-25, 9.2, 1.4)), M.loftS); sb.build(sail);
    sail.visible = false; G.add(sail);
  }
  const yardPlane = biplane(groups.yard);

  // ===== chart room =====
  let chartShip: THREE.Mesh;
  {
    const b = new Batch(), b2 = new Batch(), G = groups.chart;
    const fl = new THREE.PlaneGeometry(14, 14); fl.rotateX(-Math.PI / 2); b.add(fl, M.planks, mtx(0, 0, 2));
    b.add(boxGeo(V(-4, 0, -2.8), V(4, 3.4, -2.5), 2), M.wall); b.add(boxGeo(V(-4.3, 0, -2.8), V(-4, 3.4, 5), 2), M.wall); b.add(boxGeo(V(4, 0, -2.8), V(4.3, 3.4, 5), 2), M.wall);
    b.add(boxGeo(V(-1.75, 0.85, -2.5), V(1.75, 0.95, -2.45)), M.woodDark); b.add(boxGeo(V(-1.75, 3.05, -2.5), V(1.75, 3.15, -2.45)), M.woodDark);
    b.add(boxGeo(V(-1.6, 0.82, -1.3), V(1.6, 0.95, -0.3)), M.woodDark); for (const x of [-1.5, 1.5]) for (const z of [-1.2, -0.4]) b.add(boxGeo(V(x - 0.06, 0, z - 0.06), V(x + 0.06, 0.82, z + 0.06)), M.woodDark);
    b.add(new THREE.PlaneGeometry(1.4, 0.9).rotateX(-Math.PI / 2), M.cream, mtx(-0.6, 0.955, -0.8, 0.2));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10).rotateZ(Math.PI / 2), M.trim, mtx(0.6, 1.0, -0.7, 0.4)); // rolled chart
    b.add(boxGeo(V(-3.9, 0, -2.4), V(-2.6, 1.6, -1.6)), M.wood); b.add(boxGeo(V(2.6, 0, -2.4), V(3.9, 2.2, -1.9)), M.wood);
    b.add(new THREE.SphereGeometry(0.035, 10, 8), M.red, mtx(-0.55, 2.2, -2.4)); // pin head (PIN)
    b.add(boxGeo(V(0.05, 2.37, -2.44), V(0.9, 2.45, -2.0)), M.woodDark); // little shelf the pointing pigeon stands on
    for (const x of [0.15, 0.8]) b.add(boxGeo(V(x - 0.03, 2.2, -2.44), V(x + 0.03, 2.37, -2.38)), M.woodDark);
    b.add(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6).rotateX(Math.PI / 2), M.steel, mtx(-0.55, 2.2, -2.43));
    b.build(G);
    sign(G, chartHD(), 3.4, 2.09, 0, 2.0, -2.46);
    for (const x of [-2.9, 2.9]) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: "#9fd4f0", fog: false })); p.position.set(x, 2.1, -2.49); p.layers.set(NOINK); G.add(p); }
    chartShip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), unlit(shipIconHD(), true)); chartShip.position.set(-0.45, 2.15, -2.43); chartShip.layers.set(NOINK); G.add(chartShip);
    b2.add(boxGeo(V(-4.3, 3.4, -2.8), V(4.3, 3.6, 6)), M.woodDark);
    for (let z = -2.2; z < 6; z += 1.4) b2.add(boxGeo(V(-4.3, 3.22, z - 0.12), V(4.3, 3.4, z + 0.12)), M.wood); // deck beams
    b2.build(G, false);
  }

  // ===== street: OLD house, NEW house, the van =====
  {
    const b = new Batch(), G = groups.street;
    const gr = new THREE.PlaneGeometry(200, 200); gr.rotateX(-Math.PI / 2); b.add(gr, M.cobble, mtx(0, 0, 0));
    const house = (x: number, wall: THREE.Material, roofM: THREE.Material) => {
      b.add(boxGeo(V(x - 2.2, 0, -4.5), V(x + 2.2, 3.2, -1.5), 2), wall);
      b.add(new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4), roofM, mtx(x, 4.2, -3.0, 0, [3.4, 2.0, 2.4]));
      b.add(boxGeo(V(x - 0.5, 0, -1.52), V(x + 0.5, 2.0, -1.46)), M.woodDark);
      for (const dx of [-1.4, 1.4]) b.add(boxGeo(V(x + dx - 0.4, 1.2, -1.52), V(x + dx + 0.4, 2.1, -1.46)), M.blue);
    };
    house(-3.4, lamb({ map: flatHD("oldWall", "#d8b48a") }), lamb({ color: "#8a4a3a" })); house(3.4, lamb({ map: flatHD("newWall", "#bcd8c8") }), lamb({ color: "#3a5a8a" }));
    for (let x = -18; x <= 18; x += 4.5) if (Math.abs(x) > 6) { b.add(boxGeo(V(x - 2, 0, -9), V(x + 2, 4 + (Math.abs(x) % 3), -6)), M.brick); }
    for (const x of [-9, 9]) { b.add(new THREE.CylinderGeometry(0.15, 0.2, 2.5, 8), M.woodDark, mtx(x, 1.25, -2)); b.add(new THREE.SphereGeometry(1.2, 14, 10), M.green, mtx(x, 3.2, -2)); }
    // the moving van (1920s box truck), nose toward NEW
    b.add(boxGeo(V(5.6, 0.6, -1.0), V(8.6, 2.8, 0.6)), M.van); b.add(boxGeo(V(8.6, 0.6, -0.9), V(9.7, 2.0, 0.5)), M.van); b.add(boxGeo(V(8.7, 1.4, -0.92), V(9.5, 1.9, 0.52)), M.cream);
    for (const x of [6.4, 9.0]) for (const z of [-1.0, 0.6]) b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 16).rotateX(Math.PI / 2), M.tyre, mtx(x, 0.4, z));
    b.build(G);
    sign(G, boardHD("movers", 640, 256, "#f6ecd2", "#241726", [["MOVERS", 150]]), 2.4, 0.9, 7.1, 1.9, 0.62);
    sign(G, boardHD("oldSign", 384, 192, "#efe2c4", "#241726", [["OLD", 130]]), 0.9, 0.45, -3.4, 2.5, -1.44);
    sign(G, boardHD("newSign", 384, 192, "#c0302a", "#fff4e0", [["NEW", 130]]), 0.9, 0.45, 3.4, 2.5, -1.44);
  }

  // ===== quarters: inside the pigeon house =====
  {
    const b = new Batch(), G = groups.quarters;
    const fl = new THREE.PlaneGeometry(10, 10); fl.rotateX(-Math.PI / 2); b.add(fl, M.planks, mtx(0, 0, 1));
    b.add(boxGeo(V(-2.2, 0, -1.5), V(2.2, 2.6, -1.3)), M.wall); b.add(boxGeo(V(-2.4, 0, -1.5), V(-2.2, 2.6, 3)), M.wall); b.add(boxGeo(V(2.2, 0, -1.5), V(2.4, 2.6, 3)), M.wall);
    b.add(new THREE.PlaneGeometry(4.2, 1.2), M.cubby, mtx(0, 1.95, -1.29));
    // the bunk: frame, mattress, pillow, blanket (the officer lies in it, head at x -0.55)
    b.add(boxGeo(V(-1.25, 0, -1.25), V(1.55, 0.5, -0.05)), M.woodDark);
    b.add(boxGeo(V(-1.2, 0.5, -1.2), V(1.5, 0.72, -0.1)), M.white);
    b.add(boxGeo(V(-1.15, 0.72, -1.1), V(-0.6, 0.82, -0.7)), M.pillow);
    b.add(boxGeo(V(-0.3, 0.72, -1.15), V(1.5, 1.16, -0.15)), M.blanket);
    b.add(boxGeo(V(1.5, 0, -1.25), V(1.62, 1.25, -0.05)), M.woodDark); b.add(boxGeo(V(-1.37, 0, -1.25), V(-1.25, 1.35, -0.05)), M.woodDark);
    for (const y of [1.45, 2.65]) b.add(new THREE.CylinderGeometry(0.025, 0.025, 4.2, 6).rotateZ(Math.PI / 2), M.woodDark, mtx(0, y, -1.15)); // perches
    b.add(boxGeo(V(1.7, 0, -1.2), V(2.15, 0.5, -0.7)), M.wood); b.add(new THREE.CylinderGeometry(0.12, 0.1, 0.15, 12), M.red, mtx(1.9, 0.58, -0.95)); // seed tin on a crate
    b.add(boxGeo(V(-2.1, 0, -0.9), V(-1.6, 0.7, -0.3)), M.wicker);
    b.build(G);
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: "#4a5aa0", fog: false })); port.position.set(-2.19, 1.6, 0.2); port.rotation.y = Math.PI / 2; port.layers.set(NOINK); G.add(port);
    sign(G, boardHD("xoSmall", 384, 160, "#22305f", "#f3c545", [["X.O.", 110]]), 0.6, 0.25, 1.2, 1.25, -1.28);
    lamp(G, 1.7, 1.15, -1.1, 0.09);
  }

  // ===== foreground framing props =====
  {
    const mk = (fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); return g; };
    fg.basket = mk((b) => { b.add(boxGeo(V(-0.5, 0, -0.35), V(0.5, 0.6, 0.35)), M.wicker); b.add(boxGeo(V(-0.52, 0.6, -0.37), V(0.52, 0.66, 0.37)), M.woodDark); b.add(boxGeo(V(0.6, 0, -0.3), V(1.3, 0.5, 0.3)), M.wicker, mtx(0, 0, 0, 0.3)); });
    fg.seed = mk((b) => { b.add(new THREE.CylinderGeometry(0.28, 0.36, 0.7, 14), M.sack, mtx(0, 0.35, 0)); b.add(new THREE.SphereGeometry(0.29, 14, 8), M.sack, mtx(0, 0.72, 0, 0, [1, 0.4, 1])); b.add(new THREE.CylinderGeometry(0.3, 0.38, 0.6, 14), M.sack, mtx(0.62, 0.3, 0.2)); });
    fg.rope = mk((b) => { for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.45 - i * 0.03, 0.06, 8, 24).rotateX(Math.PI / 2), M.sand, mtx(0, 0.06 + i * 0.1, 0)); b.add(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 12), M.iron, mtx(1.0, 0.3, 0.2)); });
    fg.bollard = mk((b) => { b.add(new THREE.CylinderGeometry(0.32, 0.4, 0.8, 14), M.iron, mtx(0, 0.4, 0)); b.add(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 14), M.iron, mtx(0, 0.84, 0)); });
    fg.boxes = mk((b) => { b.add(boxGeo(V(-0.4, 0, -0.35), V(0.4, 0.6, 0.35)), M.sack); b.add(boxGeo(V(-0.3, 0.6, -0.3), V(0.35, 1.05, 0.3)), M.sack, mtx(0, 0, 0, 0.3)); b.add(boxGeo(V(0.5, 0, -0.3), V(1.1, 0.5, 0.3)), M.wood); });
  }

  return { groups, fg, planes: { deck: deckPlane, yard: yardPlane }, sail, signNo: signNo!, signXO: signXO!, chartShip: chartShip!, lamps };
};
