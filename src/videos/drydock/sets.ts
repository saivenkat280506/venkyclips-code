// The places of "The Boat That Sat on Beams in the Air", built procedurally (Batch-merged pieces, painted canvas textures, two-tone
// shading). No model kits.
//   dock  - Jinming Lake and the dry dock beside it: grass and a trodden work yard at y +1, the dressed-stone lake embankment (x -30),
//           the gate channel (|z| < 4.5, stone walls, sill -2.0) with stone piers, plank grooves and a timber gantry with pulleys and a
//           windlass; the pit (x -22..22, z -6..6, floor -4.6): plank walls between proud timber piles, two wales, stone coping, a
//           railing on the south and east rims, a stone stair down the south wall; nine rows of posts on stone plinths with knee
//           braces, girts and heavy crossbeams (pegged tenons, softwood keel pads) - posed per row in world.ts; spoil heaps, a timber
//           yard, a shed, tents, baskets and carrying poles; willows on the shore; across the lake the water palace on its island,
//           an arched bridge, palace walls and hills. The garage roof (columns + a big hip roof) is posed by world.ts.
//   court - the palace hall: tiled floor, two rows of red columns, a dais with an empty throne behind a bead screen, painted screen,
//           lattice windows, coffered ceiling, bronze incense burners
//   under - under the lake: silty bed, weed, stones, light shafts, the surface seen from below (a dragon boat hull from world.ts)
//   bath  - a bath room: plank floor, plaster walls, lattice window, a stave tub with iron hoops (water posed by world.ts), stool,
//           towel rail, bucket and ladle, a lamp
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, GROUND_Y, FLOOR_Y, SILL_Y, PIT_X, PIT_Z, SHORE_X, GATE_X, CHAN_Z, ROWS, POST_Z, BEAM_TOP, BEAM_H, PAD_H, LAKE_Y, TUB_R, TUB_H } from "./story";
import { hipRoof } from "./boat";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8, r2 = r) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r2, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};
const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => boxGeo(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), tile);
/** a horizontal ground rectangle (uv in metres / tile) */
const rect = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};
/** a vertical wall face from (x0,z0) to (x1,z1), y0..y1, facing the side to the LEFT of the a->b direction (uv in metres / tile) */
const face = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, tile: number) => {
  const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, y1 - y0);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / tile, (p.getY(i) + (y0 + y1) / 2) / tile);
  g.rotateY(Math.atan2(-(z1 - z0), x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
};

// ---------------- painted textures ----------------
const grassHD2 = () => ctex("dockGrass", 512, 512, (g, r) => {
  g.fillStyle = "#8aa85a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, k % 2 ? "#7c9c4e" : "#98b466", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 700; k++) { const x = r() * 512, y = r() * 512; g.strokeStyle = jit(r, "#6a9040", 0.15, 8, 0.2); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 8); g.stroke(); }
});
const yardHD = () => ctex("dockYard", 512, 512, (g, r) => {
  g.fillStyle = "#c2a47a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 320; k++) { g.fillStyle = jit(r, "#b0926a", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 80; k++) { g.fillStyle = "rgba(110,80,50,.35)"; const x = r() * 512, y = r() * 512; g.beginPath(); g.ellipse(x, y, 9, 5, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 24, y + 12, 9, 5, 0.2, 0, 7); g.fill(); }
  for (let k = 0; k < 60; k++) { g.fillStyle = jit(r, "#9a948a", 0.15); g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 4, 0, 7); g.fill(); }
  for (let k = 0; k < 90; k++) { g.strokeStyle = "rgba(240,214,140,.7)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 10); g.stroke(); }
});
/** dressed stone courses (blocks with dark joints, a lighter top lip), tile 4 m */
const ashlarHD = (key: string, base: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = "#6a6458"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) { let x = (y / 128) % 2 ? -90 : 0;
    while (x < 1024) { const w = 180 + r() * 120; g.fillStyle = jit(r, base, 0.08, 5, 0.12); g.fillRect(x + 5, y + 5, w - 10, 118);
      g.fillStyle = "rgba(255,250,236,.25)"; g.fillRect(x + 5, y + 5, w - 10, 6); g.fillStyle = "rgba(40,34,26,.25)"; g.fillRect(x + 5, y + 115, w - 10, 8);
      for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(90,80,66,.25)"; g.beginPath(); g.arc(x + r() * w, y + 10 + r() * 108, 2 + r() * 4, 0, 7); g.fill(); }
      x += w; } }
});
/** the pit walls: vertical weathered planks with dark gaps and iron nails, tile 3 m */
const wallPlankHD = () => ctex("pitPlanks", 1024, 1024, (g, r) => {
  g.fillStyle = "#3a2618"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 85) { g.fillStyle = jit(r, "#8a6644", 0.08, 5, 0.12); g.fillRect(x + 4, 0, 77, 1024);
    for (let k = 0; k < 8; k++) { g.strokeStyle = jit(r, "#6e4e32", 0.1, 5, 0.12); g.lineWidth = 1.5 + r() * 2; const xx = x + 10 + r() * 65; g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + 6, 340, xx - 6, 680, xx + (r() - 0.5) * 6, 1024); g.stroke(); }
    g.fillStyle = "rgba(255,236,200,.22)"; g.fillRect(x + 4, 0, 4, 1024);
    for (const y of [120, 520, 900]) { g.fillStyle = "#1e1610"; g.beginPath(); g.arc(x + 20, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x + 64, y, 4, 0, 7); g.fill(); } }
});
/** timber (posts, beams, piles): weathered pine with grain, tile 1.5 m */
const timberHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 50; k++) { g.strokeStyle = jit(r, base, 0.14, 6, 0.15); g.lineWidth = 1.5 + r() * 3; const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, 170, x - 10, 340, x + (r() - 0.5) * 10, 512); g.stroke(); }
  for (let k = 0; k < 4; k++) { const x = r() * 512, y = r() * 512; g.strokeStyle = "rgba(60,36,18,.5)"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 10, 22, 0, 0, 7); g.stroke(); }
  for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(30,18,10,.55)"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + 40 + r() * 60); g.stroke(); } // checks
});
const flagHD = () => ctex("pitFloor", 1024, 1024, (g, r) => {
  g.fillStyle = "#6e6252"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) { let x = (y / 128) % 2 ? -60 : 0; while (x < 1024) { const w = 140 + r() * 140; g.fillStyle = jit(r, "#a89a84", 0.09, 6, 0.14); g.fillRect(x + 4, y + 4, w - 8, 120); g.fillStyle = "rgba(255,250,236,.18)"; g.fillRect(x + 4, y + 4, w - 8, 5); x += w; } }
  for (let k = 0; k < 120; k++) { g.fillStyle = "rgba(70,60,44,.3)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); }
});
const mudHD = () => ctex("lakeMud", 512, 512, (g, r) => {
  g.fillStyle = "#4e5a44"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, "#5e6a50", 0.12, 6, 0.15); g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 26, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 80; k++) { g.fillStyle = jit(r, "#8a8a78", 0.15); g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 5, 0, 7); g.fill(); }
});
const surfHD = () => ctex("underSurface", 512, 512, (g, r) => { // the lake surface seen from below: bright, with caustic web
  g.fillStyle = "#9fdad0"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(240,255,250,.8)"; g.lineWidth = 4;
  for (let k = 0; k < 90; k++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20 + r() * 20, y + (r() - 0.5) * 40, x + 30 + r() * 40, y + (r() - 0.5) * 40); g.stroke(); }
});
const rayTex = () => ctex("underRay", 64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(230,255,240,.55)"); gr.addColorStop(1, "rgba(230,255,240,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.5, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 64, 512); });
const tileFloorHD = () => ctex("courtTiles", 1024, 1024, (g, r) => {
  g.fillStyle = "#3a3640"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) for (let x = 0; x < 1024; x += 128) { g.fillStyle = jit(r, "#5a5662", 0.06, 4, 0.08); g.fillRect(x + 4, y + 4, 120, 120); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x + 4, y + 4, 120, 5); }
});
const latticeHD = (key: string, wood: string, paper: string) => ctex(key, 256, 256, (g) => {
  g.fillStyle = paper; g.fillRect(0, 0, 256, 256); g.strokeStyle = wood; g.lineWidth = 8;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  g.lineWidth = 18; g.strokeRect(0, 0, 256, 256);
});
const screenHD = () => ctex("courtScreen", 1024, 512, (g, r) => { // a painted landscape screen: mountains, mist, a lake with a dragon boat
  g.fillStyle = "#efe2c0"; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(40,70,70,${0.18 + k * 0.14})`; g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 380 - k * 70 - 90 * Math.abs(Math.sin(x / 120 + k * 1.3)) - r() * 10); g.lineTo(1024, 512); g.lineTo(0, 512); g.fill(); }
  g.fillStyle = "rgba(80,140,150,.5)"; g.fillRect(0, 420, 1024, 92);
  g.fillStyle = "#b8302a"; g.fillRect(380, 440, 200, 16); g.fillStyle = "#e8b23a"; g.fillRect(560, 420, 16, 24);
  g.strokeStyle = "#5a3a22"; g.lineWidth = 22; g.strokeRect(0, 0, 1024, 512);
});
const plasterHD = (key: string, col: string, band?: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.05, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
  if (band) { g.fillStyle = band; g.fillRect(0, 430, 512, 82); }
});
const floorPlankHD = () => ctex("bathFloor", 512, 512, (g, r) => {
  g.fillStyle = "#4a3020"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) { g.fillStyle = jit(r, "#a87a4e", 0.07, 4, 0.1); g.fillRect(0, y + 3, 512, 58); g.fillStyle = "rgba(255,236,200,.25)"; g.fillRect(0, y + 3, 512, 3);
    for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(100,64,36,.35)"; g.lineWidth = 2; const yy = y + 8 + r() * 48; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(170, yy + 4, 340, yy - 4, 512, yy); g.stroke(); } }
});
const staveHD = () => ctex("tubStave", 256, 512, (g, r) => {
  g.fillStyle = "#c08a54"; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 24; k++) { g.strokeStyle = jit(r, "#a87444", 0.1, 5, 0.12); g.lineWidth = 2 + r() * 2; const x = r() * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); g.stroke(); }
  g.fillStyle = "rgba(60,30,14,.6)"; g.fillRect(0, 0, 5, 512);
});
const towelHD = () => ctex("towel", 128, 256, (g) => { g.fillStyle = "#f2ecdc"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#3a5a8a"; for (const y of [30, 50, 200, 220]) g.fillRect(0, y, 128, 10); });
const spoilHD = () => ctex("spoilEarth", 512, 512, (g, r) => {
  g.fillStyle = "#a07c52"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 400; k++) { g.fillStyle = jit(r, k % 3 ? "#8e6c46" : "#b89064", 0.1, 6, 0.15); g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 18, 3 + r() * 10, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 80; k++) { g.fillStyle = jit(r, "#7a7468", 0.15); g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 5, 0, 7); g.fill(); }
});
const roofTileHD = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x, 0, 8, 512);
    for (let y = 0; y < 512; y += 64) { g.fillStyle = jit(r, base, 0.08, 3, 0.1); g.fillRect(x + 12, y + 4, 16, 58); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x + 14, y + 6, 4, 50); g.fillStyle = "rgba(20,24,34,.35)"; g.fillRect(x + 8, y + 58, 24, 6); } }
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** per crossbeam row: the two posts (+ plinths, braces) and the beam (+ pad, pegs) */
  rows: { posts: THREE.Group; beam: THREE.Group }[]; girts: THREE.Group;
  gate: THREE.Group; fill: THREE.Mesh; puddles: THREE.Group;
  roof: { cols: THREE.Group; top: THREE.Group };
  lamps: THREE.Mesh[]; tub: THREE.Group;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const M = {
    grass: lamb({ map: rep(grassHD2(), 1, 1) }), yard: lamb({ map: rep(yardHD(), 1, 1) }), ashlar: lamb({ map: rep(ashlarHD("ashlar", "#c4bcaa"), 1, 1) }), ashlarDark: lamb({ map: rep(ashlarHD("ashlar2", "#a8a08e"), 1, 1) }),
    planks: lamb({ map: rep(wallPlankHD(), 1, 1) }), timber: lamb({ map: rep(timberHD("timberA", "#9a7048"), 1, 1) }), timberDark: lamb({ map: rep(timberHD("timberB", "#6e4c30"), 1, 1) }), pad: lamb({ map: rep(timberHD("timberC", "#c8a070"), 1, 1) }),
    floor: lamb({ map: rep(flagHD(), 1, 1) }), coping: lamb({ map: rep(ashlarHD("coping", "#d4ccba"), 1, 1) }), spoil: lamb({ map: rep(spoilHD(), 1, 1) }), mud: lamb({ map: rep(mudHD(), 1, 1) }),
    iron: lamb({ color: "#3a3640" }), peg: lamb({ color: "#3a2416" }), rope: lamb({ color: "#c4a46a" }), wood: lamb({ color: "#8a6040" }), woodDark: lamb({ color: "#5a3a24" }), bamboo: lamb({ color: "#a8a856" }),
    stone: lamb({ color: "#a29c90" }), stoneLight: lamb({ color: "#c8c2b4" }), leaf: lamb({ color: "#6a9a48" }), leafDark: lamb({ color: "#4e7e3c" }), willow: lamb({ color: "#9ab858" }), bark: lamb({ color: "#6a5040" }),
    hill: lamb({ color: "#8aa074" }), hill2: lamb({ color: "#a6b494" }), hill3: lamb({ color: "#b8c0b4" }), redCol: lamb({ color: "#b8322a" }), redDark: lamb({ color: "#7a2420" }),
    tileGrey: lamb({ map: rep(roofTileHD("tileGrey", "#5c6672"), 1, 1), side: THREE.DoubleSide }), tileGreen: lamb({ map: rep(roofTileHD("tileGreen", "#2a7a64"), 1, 1), side: THREE.DoubleSide }), ridge: lamb({ color: "#3a424e" }),
    white: lamb({ map: plasterHD("whiteWall", "#f1ece0", "#9a968c") }), wallPink: lamb({ map: plasterHD("pinkWall", "#d88a74") }), lattice: lamb({ map: latticeHD("lat1", "#7a2420", "#f4e8cc") }), latticeDark: lamb({ map: latticeHD("lat2", "#5a3a22", "#efe2c2") }),
    gold: phong({ color: "#e0aa3a", specular: "#fff0b0", shininess: 40 }), bronze: phong({ color: "#6a5a3a", specular: "#e4d4a0", shininess: 40 }), cloth: lamb({ color: "#e8e0c8", side: THREE.DoubleSide }), yellow: lamb({ color: "#e8b830", side: THREE.DoubleSide }),
    tiles: lamb({ map: rep(tileFloorHD(), 1, 1) }), screen: lamb({ map: screenHD() }), weave: lamb({ color: "#b08a50" }), straw: lamb({ color: "#d8b868" }), tent: lamb({ color: "#d8ccb0", side: THREE.DoubleSide }),
    weed: lamb({ color: "#4e7a3a", side: THREE.DoubleSide }), weed2: lamb({ color: "#6a8a3a", side: THREE.DoubleSide }), sand: lamb({ color: "#8a8a6a" }),
    bathFloor: lamb({ map: rep(floorPlankHD(), 1, 1) }), stave: lamb({ map: staveHD() }), towel: lamb({ map: towelHD(), side: THREE.DoubleSide }), clay: lamb({ color: "#b0643c" }), jar: phong({ color: "#4a5a50", specular: "#a0b0a8", shininess: 50 }),
  };
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const r = rng(13), U = (a: number, b: number) => a + (b - a) * r();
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
  const basket = (b: Batch, x: number, y: number, z: number, s = 1, earth = true) => {
    b.add(new THREE.CylinderGeometry(0.3 * s, 0.24 * s, 0.4 * s, 14, 1, true), M.weave, mtx(x, y + 0.2 * s, z));
    b.add(new THREE.CylinderGeometry(0.25 * s, 0.25 * s, 0.04, 14), M.weave, mtx(x, y + 0.02, z));
    if (earth) b.add(new THREE.SphereGeometry(0.29 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.spoil, mtx(x, y + 0.36 * s, z, 0, [1, 0.45, 1]));
  };
  const carryPole = (b: Batch, x: number, y: number, z: number, yaw: number) => { // two baskets and a shoulder pole lying on the ground
    const c = Math.cos(yaw), s = Math.sin(yaw); basket(b, x - c * 0.7, y, z + s * 0.7, 0.9); basket(b, x + c * 0.7, y, z - s * 0.7, 0.9);
    b.add(rod(V(x - c * 0.95, y + 0.42, z + s * 0.95), V(x + c * 0.95, y + 0.42, z - s * 0.95), 0.035), M.bamboo);
  };
  const spade = (b: Batch, x: number, y: number, z: number, yaw: number) => { b.add(rod(V(x, y, z), V(x + Math.cos(yaw) * 0.25, y + 1.3, z - Math.sin(yaw) * 0.25), 0.03), M.wood); b.add(bx(-0.13, -0.05, -0.015, 0.13, 0.28, 0.015), M.iron, mtx(x, y, z, yaw)); };
  const logs = (b: Batch, x: number, y: number, z: number, yaw: number, n = 3) => { for (let i = 0; i < n; i++) for (let k = 0; k < n - i; k++) b.add(bx(-2.2, 0, -0.17, 2.2, 0.32, 0.17, 1.5), k % 2 ? M.timber : M.timberDark, mtx(x + Math.sin(yaw) * (k - (n - i - 1) / 2) * 0.38, y + i * 0.33, z + Math.cos(yaw) * (k - (n - i - 1) / 2) * 0.38, yaw)); };
  const tent = (b: Batch, x: number, y: number, z: number, yaw: number, w = 2.6, d = 3.4, h = 2.0) => {
    const m = mtx(x, y, z, yaw);
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(d, Math.hypot(w / 2, h)); g.rotateX(-Math.PI / 2 + s * Math.atan2(h, w / 2) * -1); g.rotateY(Math.PI / 2); g.translate(s * w / 4, h / 2, 0); b.add(g.applyMatrix4(m), M.tent); }
    b.add(rod(V(0, h, -d / 2 - 0.2), V(0, h, d / 2 + 0.2), 0.04).applyMatrix4(m), M.woodDark);
    for (const s of [-1, 1]) b.add(rod(V(0, 0, s * (d / 2 + 0.15)), V(0, h + 0.15, s * (d / 2 + 0.15)), 0.04).applyMatrix4(m), M.woodDark);
  };
  /** a small hall with a hip roof (water palace, sheds) */
  const hall = (b: Batch, x: number, y: number, z: number, W: number, D: number, H: number, roofMat: THREE.Material, yaw = 0, wall = M.white) => {
    const m = mtx(x, y, z, yaw), A = (g: THREE.BufferGeometry, mat: THREE.Material) => b.add(g.applyMatrix4(m), mat);
    A(bx(-W, 0, -D, W, 0.6, D, 2), M.stoneLight);
    A(bx(-W + 0.4, 0.6, -D + 0.4, W - 0.4, 0.6 + H, D - 0.4, 2), wall);
    for (let i = 0; i <= Math.round(W / 1.5); i++) { const xx = -W + 0.4 + (i * (2 * W - 0.8)) / Math.round(W / 1.5); for (const s of [-1, 1]) A(new THREE.CylinderGeometry(0.16, 0.18, H, 10).translate(xx, 0.6 + H / 2, s * (D - 0.25)), M.redCol); }
    const hr = hipRoof(W + 0.9, D + 0.9, 0.6 + H, Math.min(W, D) * 0.75, 0.6, 0.3); A(hr.g, roofMat);
    A(rod(V(-hr.rl - 0.2, 0.6 + H + Math.min(W, D) * 0.75 + 0.1, 0), V(hr.rl + 0.2, 0.6 + H + Math.min(W, D) * 0.75 + 0.1, 0), 0.16), M.ridge);
  };

  // ===================== dock =====================
  const rows: Sets["rows"] = [], girts = new THREE.Group(), gate = new THREE.Group(), puddles = new THREE.Group();
  const roof = { cols: new THREE.Group(), top: new THREE.Group() };
  let fill!: THREE.Mesh;
  {
    const b = new Batch(), G = groups.dock, Y = GROUND_Y;
    // ground: trodden work yard round the pit, grass beyond (both at y +1), split round the pit + channel hole
    const YX0 = SHORE_X, YX1 = 46, YZ = 24;
    b.add(rect(PIT_X, YX1, -YZ, YZ, Y, 6), M.yard); b.add(rect(YX0, PIT_X, PIT_Z, YZ, Y, 6), M.yard); b.add(rect(YX0, PIT_X, -YZ, -PIT_Z, Y, 6), M.yard);
    b.add(rect(YX0, -PIT_X, CHAN_Z, PIT_Z, Y, 6), M.yard); b.add(rect(YX0, -PIT_X, -PIT_Z, -CHAN_Z, Y, 6), M.yard);
    b.add(rect(YX1, 500, -400, 400, Y - 0.01, 8), M.grass); b.add(rect(YX0, YX1, YZ, 400, Y - 0.01, 8), M.grass); b.add(rect(YX0, YX1, -400, -YZ, Y - 0.01, 8), M.grass);
    // the lake embankment (dressed stone, facing the lake), its coping, and the lake bed in front
    for (const [z0, z1] of [[-400, -CHAN_Z], [CHAN_Z, 400]]) { b.add(face(SHORE_X, z0, SHORE_X, z1, -3.5, Y, 4), M.ashlar); b.add(bx(SHORE_X - 0.25, Y, z0, SHORE_X + 0.6, Y + 0.25, z1, 2), M.coping); }
    b.add(rect(-1400, SHORE_X, -700, 700, -3.5, 10), M.mud);
    // gate channel: stone walls, sill floor, the drop wall into the pit, stone piers with plank grooves at the gate
    for (const s of [-1, 1]) { b.add(s < 0 ? face(SHORE_X, -CHAN_Z, -PIT_X, -CHAN_Z, SILL_Y, Y, 4) : face(-PIT_X, CHAN_Z, SHORE_X, CHAN_Z, SILL_Y, Y, 4), M.ashlarDark);
      b.add(bx(SHORE_X - 0.25, Y, s * CHAN_Z, -PIT_X, Y + 0.25, s * (CHAN_Z + 0.7), 2), M.coping);
      b.add(bx(GATE_X - 0.55, SILL_Y, s * (CHAN_Z - 0.45), GATE_X + 0.55, Y + 0.55, s * (CHAN_Z + 0.9), 2), M.ashlar); // pier
      b.add(bx(GATE_X - 0.12, SILL_Y, s * (CHAN_Z - 0.47), GATE_X + 0.12, Y + 0.56, s * (CHAN_Z - 0.3), 2), M.iron); } // groove
    b.add(rect(SHORE_X - 0.1, -PIT_X, -CHAN_Z, CHAN_Z, SILL_Y, 4), M.ashlarDark);
    b.add(bx(GATE_X - 0.3, SILL_Y - 0.01, -CHAN_Z, GATE_X + 0.3, SILL_Y + 0.12, CHAN_Z), M.timberDark); // sill timber
    // the gantry over the gate: two posts each side, a heavy lintel with two pulleys, a windlass drum on the south bank
    for (const s of [-1, 1]) for (const dx of [-0.6, 0.6]) b.add(bx(GATE_X + dx - 0.16, Y, s * (CHAN_Z + 0.5) - 0.16, GATE_X + dx + 0.16, Y + 4.8, s * (CHAN_Z + 0.5) + 0.16, 1.5), M.timber);
    for (const dx of [-0.6, 0.6]) b.add(bx(GATE_X + dx - 0.2, Y + 4.8, -CHAN_Z - 0.9, GATE_X + dx + 0.2, Y + 5.2, CHAN_Z + 0.9, 1.5), M.timberDark);
    for (const s of [-1, 1]) b.add(bx(GATE_X - 0.8, Y + 5.2, s * (CHAN_Z + 0.5) - 0.2, GATE_X + 0.8, Y + 5.45, s * (CHAN_Z + 0.5) + 0.2, 1.5), M.timberDark);
    for (const z of [-2.2, 2.2]) b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14).rotateZ(Math.PI / 2), M.woodDark, mtx(GATE_X, Y + 4.55, z));
    { const wx = GATE_X, wz = -CHAN_Z - 1.8; b.add(new THREE.CylinderGeometry(0.28, 0.28, 2.0, 14).rotateX(Math.PI / 2), M.wood, mtx(wx, Y + 0.85, wz)); for (const dz of [-1.1, 1.1]) b.add(bx(wx - 0.3, Y, wz + dz - 0.08, wx + 0.3, Y + 1.0, wz + dz + 0.08), M.timberDark);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; b.add(rod(V(wx, Y + 0.85, wz - 1.25), V(wx + Math.cos(a) * 0.8, Y + 0.85 + Math.sin(a) * 0.8, wz - 1.25), 0.04), M.wood); }
      for (let k = 0; k < 6; k++) b.add(new THREE.TorusGeometry(0.3, 0.04, 6, 16), M.rope, mtx(wx, Y + 0.85, wz - 0.6 + k * 0.2, Math.PI / 2)); }
    // ---- the pit: walls of planks between proud timber piles, two wales, stone coping; floor ----
    const WALL: [number, number, number, number][] = [[-PIT_X, -PIT_Z, PIT_X, -PIT_Z], [PIT_X, -PIT_Z, PIT_X, PIT_Z], [PIT_X, PIT_Z, -PIT_X, PIT_Z]]; // faces into the pit (left of a->b)
    for (const [x0, z0, x1, z1] of WALL) {
      b.add(face(x0, z0, x1, z1, FLOOR_Y, Y, 3), M.planks);
      const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux; // inward normal
      for (let d = 0; d <= L + 0.01; d += 2.2) { const x = x0 + ux * d + nx * 0.12, z = z0 + uz * d + nz * 0.12; b.add(bx(x - 0.16, FLOOR_Y, z - 0.16, x + 0.16, Y + 0.05, z + 0.16, 1.5), M.timberDark); }
      for (const y of [-3.1, -0.9]) { const a = V(x0 + nx * 0.2, y, z0 + nz * 0.2), c = V(x1 + nx * 0.2, y + 0.24, z1 + nz * 0.2); b.add(bx(a.x - (nx ? 0.08 : 0), a.y, a.z - (nz ? 0.08 : 0), c.x + (nx ? 0.08 : 0), c.y, c.z + (nz ? 0.08 : 0), 1.5), M.timber); }
    }
    // west end wall: below the sill across the channel, full height beside it
    b.add(face(-PIT_X, PIT_Z, -PIT_X, -PIT_Z, FLOOR_Y, SILL_Y, 3), M.planks);
    for (const s of [-1, 1]) b.add(s < 0 ? face(-PIT_X, -CHAN_Z, -PIT_X, -PIT_Z, SILL_Y, Y, 3) : face(-PIT_X, PIT_Z, -PIT_X, CHAN_Z, SILL_Y, Y, 3), M.planks);
    for (const z of [-5.8, -4.6, -2.3, 0, 2.3, 4.6, 5.8]) b.add(bx(-PIT_X, FLOOR_Y, z - 0.16, -PIT_X + 0.3, Math.abs(z) > CHAN_Z ? Y : SILL_Y, z + 0.16, 1.5), M.timberDark);
    b.add(bx(-PIT_X - 0.1, SILL_Y - 0.25, -CHAN_Z, -PIT_X + 0.35, SILL_Y + 0.02, CHAN_Z, 1.5), M.timber); // the lip timber
    // coping round the rim (gap at the stair head x 5.6..7.6 on the south side)
    const cop = (x0: number, z0: number, x1: number, z1: number) => b.add(bx(x0, Y - 0.02, z0, x1, Y + 0.22, z1, 2), M.coping);
    cop(-PIT_X - 0.6, -PIT_Z - 0.7, 5.6, -PIT_Z + 0.12); cop(7.6, -PIT_Z - 0.7, PIT_X + 0.7, -PIT_Z + 0.12); cop(-PIT_X - 0.6, PIT_Z - 0.12, PIT_X + 0.7, PIT_Z + 0.7); cop(PIT_X - 0.12, -PIT_Z, PIT_X + 0.7, PIT_Z);
    b.add(rect(-PIT_X, PIT_X, -PIT_Z, PIT_Z, FLOOR_Y, 5), M.floor);
    b.add(rect(-PIT_X - 0.5, -PIT_X, -CHAN_Z, CHAN_Z, FLOOR_Y, 5), M.floor);
    // a drain sump in the floor under each pump foot (a stone-lined pit)
    // railing on the south and east rims (set back 0.5 m), gap at the stair head
    const rail = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2));
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; b.add(bx(x - 0.08, Y + 0.2, z - 0.08, x + 0.08, Y + 1.15, z + 0.08), M.timberDark); }
      b.add(rod(V(x0, Y + 1.12, z0), V(x1, Y + 1.12, z1), 0.06, 6), M.timber); b.add(rod(V(x0, Y + 0.62, z0), V(x1, Y + 0.62, z1), 0.04, 6), M.timber); };
    rail(-PIT_X + 0.4, -PIT_Z - 0.45, 5.2, -PIT_Z - 0.45); rail(8.0, -PIT_Z - 0.45, PIT_X + 0.45, -PIT_Z - 0.45); rail(PIT_X + 0.45, -PIT_Z - 0.45, PIT_X + 0.45, PIT_Z + 0.45);
    // the stone stair down the south wall: head at x 6.6 (rim), foot at x ~20 (floor)
    { const n = 28, rise = (Y - FLOOR_Y) / n, run = 0.48;
      for (let i = 1; i <= n; i++) { const x = 6.6 + (i - 0.5) * run, top = Y - i * rise; b.add(bx(x - run / 2, FLOOR_Y, -PIT_Z, x + run / 2, top, -PIT_Z + 1.3, 1), i % 2 ? M.ashlar : M.ashlarDark); }
      b.add(bx(6.4, FLOOR_Y, -PIT_Z + 1.3, 6.6 + n * run, FLOOR_Y + 0.25, -PIT_Z + 1.45), M.ashlarDark);
      for (let i = 0; i <= 7; i++) { const x = 6.8 + i * 1.9, y = Y - ((x - 6.6) / run) * rise; b.add(bx(x - 0.06, y, -PIT_Z + 1.32, x + 0.06, y + 1.0, -PIT_Z + 1.44), M.timberDark); }
      b.add(rod(V(6.8, Y + 1.0, -PIT_Z + 1.38), V(6.8 + 7 * 1.9, Y - ((7 * 1.9 + 0.2) / run) * rise + 1.0, -PIT_Z + 1.38), 0.05, 6), M.timber); }
    // ---- spoil heaps, the timber yard, a shed, tents, baskets and poles, spades ----
    for (const [x, z, rr, h] of [[34, 15, 7, 3.2], [40, 4, 5, 2.4], [33, -16, 6, 2.8], [-10, 17, 6, 2.2], [8, 18, 5, 2.0]] as [number, number, number, number][]) {
      const g = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 1 + 0.12 * Math.sin(p.getX(i) * 7 + p.getZ(i) * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals();
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
      b.add(g, M.spoil, mtx(x, Y - 0.1, z, 0, [rr, h, rr * 0.8])); }
    logs(b, 28, Y, -11, 0.1, 4); logs(b, 31, Y, -6.5, 0.2, 3);
    for (let i = 0; i < 6; i++) b.add(bx(-2.4, 0, -0.22, 2.4, 0.44, 0.22, 1.5), M.timber, mtx(26 + i * 0.1, Y + (i % 3) * 0.45, 9 + Math.floor(i / 3) * 0.5, 0.05));
    hall(b, 44, Y, -12, 4, 2.6, 2.4, M.tileGrey, 0.1, M.wallPink);
    tent(b, 42, Y, 16, 0.3); tent(b, 46.5, Y, 13, -0.2); tent(b, 40, Y, 21, 0.1);
    for (const [x, z, yaw] of [[25, 6.5, 0.4], [24, -7.5, 1.2], [12, 8.2, 0.1], [-16, -8.2, 0.7], [16, -9.5, 0.2]] as [number, number, number][]) carryPole(b, x, Y, z, yaw);
    for (const [x, z] of [[23.4, 7.6], [26.4, 8.4], [-18.5, -8.0], [3, 9.4], [19, -8.6], [20, -9.1]] as [number, number][]) basket(b, x, Y, z);
    for (const [x, z, yaw] of [[23.2, -9.2, 0.3], [23.6, -9.4, 0.5], [-12, 9.6, -0.3], [27, 3.0, 1.0]] as [number, number, number][]) spade(b, x, Y, z, yaw);
    // willows along the shore, trees round the yard, hills beyond
    for (let i = 0; i < 26; i++) { const z = (i % 2 ? 1 : -1) * U(14, 200); willow(b, SHORE_X + U(2, 6), Y, z, U(1.0, 1.5)); }
    for (let i = 0; i < 40; i++) { const x = U(50, 220), z = U(-200, 200); (i % 3 ? tree : willow)(b, x, Y, z, U(1.0, 1.6)); }
    hills(b, [[260, -250, 160, 50, 1], [300, 160, 180, 60, 2], [-520, -260, 200, 70, 2], [-560, 140, 220, 80, 2], [-380, 420, 200, 60, 1]]);
    // ---- across the lake: the water palace on its island, the arched bridge, palace walls on the far shore ----
    { const ix = -150, iz = 26;
      b.add(new THREE.CylinderGeometry(22, 24, 4.5, 28), M.ashlar, mtx(ix, -2.25 + 1.5, iz)); b.add(new THREE.CylinderGeometry(21.6, 21.6, 0.2, 28), M.yard, mtx(ix, 1.6, iz));
      hall(b, ix, 1.7, iz, 9, 6, 4.2, M.tileGreen); hall(b, ix + 13, 1.7, iz - 9, 3.5, 3.5, 3, M.tileGreen); hall(b, ix - 13, 1.7, iz + 8, 3.5, 3.5, 3, M.tileGreen);
      for (let i = 0; i < 8; i++) willow(b, ix + Math.cos(i * 0.8) * 18, 1.6, iz + Math.sin(i * 0.8) * 18, 1.1);
      // the arched bridge from the island toward the south shore
      const bz0 = iz - 22, bz1 = -150, n = 24; const pts: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push(V(ix, 1.6 + 7 * Math.sin(Math.PI * u), bz0 + (bz1 - bz0) * u)); }
      for (let i = 0; i < n; i++) { const a = pts[i], c = pts[i + 1]; b.add(bx(ix - 3, Math.min(a.y, c.y) - 0.8, Math.min(a.z, c.z), ix + 3, Math.max(a.y, c.y), Math.max(a.z, c.z), 3), M.ashlar); for (const s of [-1, 1]) b.add(bx(ix + s * 3 - 0.12, Math.max(a.y, c.y), Math.min(a.z, c.z), ix + s * 3 + 0.12, Math.max(a.y, c.y) + 1.0, Math.max(a.z, c.z)), M.redDark); }
      for (const z of [bz0 + (bz1 - bz0) * 0.3, bz0 + (bz1 - bz0) * 0.7]) b.add(new THREE.CylinderGeometry(2.2, 2.4, 6, 16), M.ashlarDark, mtx(ix, -3, z)); }
    for (let k = 0; k < 9; k++) { const x = -330, z = -200 + k * 50; b.add(bx(x - 4, 0, z - 25, x + 4, 7, z + 25, 4), M.wallPink); b.add(bx(x - 4.6, 7, z - 25, x + 4.6, 7.8, z + 25), M.ridge); }
    b.add(rect(-1400, -326, -700, 700, 1.0, 10), M.grass);
    hall(b, -350, 7.5, -40, 12, 7, 5, M.tileGreen); hall(b, -350, 7.5, 60, 10, 6, 4.5, M.tileGreen); hall(b, -380, 1.0, 10, 16, 9, 7, M.tileGreen);
    for (let i = 0; i < 30; i++) (i % 2 ? tree : willow)(b, U(-420, -336), 1.0, U(-300, 300), U(1.2, 1.8));
    // the jetty the boat moors at (south of the mooring), a skiff
    { const jz = -6.6; b.add(bx(-78, 0.55, jz - 1.2, SHORE_X, 0.75, jz + 1.2, 2), M.timber); for (let x = -78; x < SHORE_X; x += 3) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.15, 0.15, 4.4, 8), M.timberDark, mtx(x, -1.6, jz + s * 1.1));
      for (let x = -76; x < SHORE_X; x += 6) b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.6, 8), M.timberDark, mtx(x, 1.05, jz + 1.05)); }
    b.build(G);
    // the earth still to dig (hook / line 6): a block inside the pit whose top drops as it is dug out (scaled by world.ts)
    { const g = new THREE.BoxGeometry(2 * PIT_X - 0.1, 1, 2 * PIT_Z - 0.1); g.translate(0, -0.5, 0); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 3);
      fill = new THREE.Mesh(g, M.spoil); fill.castShadow = fill.receiveShadow = true; G.add(fill); }
    // ---- the posts and crossbeams (per row, posed in world.ts) ----
    const BOT = BEAM_TOP - PAD_H - BEAM_H; // beam underside -2.62
    for (const x of ROWS) {
      const pg = new THREE.Group(), bgp = new THREE.Group(), pb = new Batch(), bb = new Batch();
      for (const s of [-1, 1]) { const z = s * POST_Z;
        pb.add(bx(x - 0.34, FLOOR_Y, z - 0.34, x + 0.34, FLOOR_Y + 0.26, z + 0.34, 1), M.ashlar); // plinth
        pb.add(bx(x - 0.16, FLOOR_Y + 0.26, z - 0.16, x + 0.16, BOT + 0.05, z + 0.16, 1.5), M.timber); // post
        pb.add(bx(x - 0.1, BOT, z - 0.08, x + 0.1, BEAM_TOP - PAD_H + 0.04, z + 0.08, 1.5), M.timber); // tenon through the beam
        for (const dz of [-1, 1]) { const zz = z + dz * 0.75; pb.add(rod(V(x, BOT - 0.85, z + dz * 0.12), V(x, BOT - 0.02, zz), 0.07, 6), M.timberDark); } // knee braces
        pb.add(bx(x - 0.04, BOT + 0.12, z - 0.03, x + 0.04, BEAM_TOP - PAD_H + 0.06, z + 0.03), M.peg); } // wedge in the tenon
      pb.build(pg); pg.userData.x = x; G.add(pg);
      bb.add(bx(x - 0.21, BOT, -2.15, x + 0.21, BOT + BEAM_H, 2.15, 1.5), M.timberDark); // the heavy crossbeam
      bb.add(bx(x - 0.25, BEAM_TOP - PAD_H, -0.9, x + 0.25, BEAM_TOP, 0.9, 1), M.pad); // softwood keel pad
      for (const s of [-1, 1]) for (const dx of [-1, 1]) bb.add(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8).rotateZ(Math.PI / 2), M.peg, mtx(x + dx * 0.22, BOT + 0.2, s * (POST_Z + 0.16))); // peg heads
      for (const s of [-1, 1]) bb.add(bx(x - 0.12, BEAM_TOP - 0.02, s * 0.9, x + 0.12, BEAM_TOP + 0.09, s * 1.05), M.timberDark); // chocks
      bb.build(bgp); G.add(bgp);
      rows.push({ posts: pg, beam: bgp });
    }
    { const gb = new Batch(); for (const s of [-1, 1]) gb.add(bx(ROWS[0] - 0.3, FLOOR_Y + 0.85, s * POST_Z - 0.1, ROWS[ROWS.length - 1] + 0.3, FLOOR_Y + 1.07, s * POST_Z + 0.1, 1.5), M.timber);
      for (let i = 0; i < ROWS.length - 1; i++) { const x0 = ROWS[i], x1 = ROWS[i + 1]; for (const s of [-1, 1]) gb.add(rod(V(x0 + 0.16, FLOOR_Y + 1.07, s * POST_Z), V(x1 - 0.16, BOT - 0.05, s * POST_Z), 0.06, 6), M.timberDark); } // diagonal ties
      gb.build(girts); G.add(girts); }
    // ---- the sluice: stop planks between the piers (raised by world.ts) ----
    { const gb = new Batch(); for (let i = 0; i < 9; i++) gb.add(bx(-0.09, SILL_Y + i * 0.3, -CHAN_Z + 0.35, 0.09, SILL_Y + i * 0.3 + 0.29, CHAN_Z - 0.35, 1.5), i % 2 ? M.timber : M.timberDark);
      for (const z of [-2.2, 2.2]) gb.add(bx(-0.12, SILL_Y + 2.5, z - 0.12, 0.12, SILL_Y + 2.85, z + 0.12), M.iron);
      gb.build(gate); gate.position.set(GATE_X, 0, 0); G.add(gate); }
    // ---- puddles on the drained floor ----
    { const pm = new THREE.MeshBasicMaterial({ color: "#6a8a86", transparent: true, opacity: 0.55, depthWrite: false });
      for (let i = 0; i < 16; i++) { const g = new THREE.CircleGeometry(1, 18); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, pm); m.position.set(U(-20, 20), FLOOR_Y + 0.015, U(-5.5, 5.5)); m.scale.set(U(0.4, 1.6), 1, U(0.3, 0.9)); m.layers.set(NOINK); puddles.add(m); }
      G.add(puddles); }
    // ---- the garage: columns along both rims and a big hip roof (posed by world.ts) ----
    { const cb = new Batch(), tb = new Batch(), H = 8.2;
      for (let x = -PIT_X; x <= PIT_X + 0.01; x += 4.4) for (const s of [-1, 1]) { cb.add(new THREE.CylinderGeometry(0.3, 0.34, H, 12).translate(0, H / 2, 0), M.redCol, mtx(x, Y, s * (PIT_Z + 1.3))); cb.add(bx(-0.5, 0, -0.5, 0.5, 0.35, 0.5), M.ashlar, mtx(x, Y, s * (PIT_Z + 1.3))); }
      for (const s of [-1, 1]) tb.add(bx(-PIT_X - 0.6, H - 0.2, s * (PIT_Z + 1.3) - 0.3, PIT_X + 0.6, H + 0.4, s * (PIT_Z + 1.3) + 0.3, 2), M.redDark);
      for (let x = -PIT_X; x <= PIT_X + 0.01; x += 4.4) tb.add(bx(x - 0.25, H + 0.4, -PIT_Z - 1.6, x + 0.25, H + 0.8, PIT_Z + 1.6, 2), M.redDark);
      const hr = hipRoof(PIT_X + 3.2, PIT_Z + 3.2, H + 0.8, 5.0, 1.0, 0.6); tb.add(hr.g, M.tileGrey);
      tb.add(rod(V(-hr.rl - 0.3, H + 5.95, 0), V(hr.rl + 0.3, H + 5.95, 0), 0.26), M.ridge);
      for (const s of [-1, 1]) tb.add(new THREE.ConeGeometry(0.4, 1.4, 8), M.ridge, mtx(s * (hr.rl + 0.5), H + 6.6, 0, 0, [1, 1, 1], 0, -s * 0.5));
      cb.build(roof.cols); tb.build(roof.top); G.add(roof.cols, roof.top); }
  }

  // ===================== court =====================
  {
    const b = new Batch(), G = groups.court, FY = 0.3;
    b.add(bx(-14, 0, -9, 14, FY, 10, 2), M.stoneLight);
    b.add(rect(-14, 14, -9, 10, FY + 0.01, 3), M.tiles);
    b.add(face(-14, -8, 14, -8, FY, 9, 3), M.wallPink); // back wall (faces +z)
    for (const s of [-1, 1]) b.add(s < 0 ? face(-12, 10, -12, -8, FY, 9, 3) : face(12, -8, 12, 10, FY, 9, 3), M.wallPink);
    for (const s of [-1, 1]) for (const z of [-4, 0, 4]) b.add(new THREE.PlaneGeometry(3, 3.4), M.lattice, mtx(s * 11.95, 3.6, z, -s * Math.PI / 2));
    for (const x of [-7.5, -3.5, 3.5, 7.5]) for (const z of [-6, -1.5, 3, 7.5]) { b.add(new THREE.CylinderGeometry(0.34, 0.38, 8.4, 16), M.redCol, mtx(x, FY + 4.2, z)); b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 16), M.stone, mtx(x, FY + 0.15, z)); }
    for (const x of [-7.5, -3.5, 3.5, 7.5]) b.add(bx(x - 0.3, 8.4, -8, x + 0.3, 9.0, 10, 2), M.redDark);
    for (const z of [-6, -1.5, 3, 7.5]) b.add(bx(-12, 8.1, z - 0.25, 12, 8.6, z + 0.25, 2), M.redDark);
    { const g = new THREE.PlaneGeometry(24, 18); g.rotateX(Math.PI / 2); b.add(g, M.latticeDark, mtx(0, 9.0, 1)); }
    // dais, throne behind a bead screen, painted screen on the back wall, banners
    for (let i = 0; i < 3; i++) b.add(bx(-5 + i * 0.4, FY, -8, 5 - i * 0.4, FY + 0.3 + i * 0.3, -5.2 + i * -0.4, 2), M.stoneLight);
    b.add(bx(-1.2, FY + 1.2, -7.4, 1.2, FY + 1.75, -6.4), M.gold); b.add(bx(-1.2, FY + 1.75, -7.5, 1.2, FY + 3.6, -7.2), M.gold); for (const s of [-1, 1]) b.add(bx(s * 1.2 - 0.12, FY + 1.75, -7.4, s * 1.2 + 0.12, FY + 2.4, -6.4), M.gold);
    b.add(new THREE.PlaneGeometry(9, 4.5), M.screen, mtx(0, 4.6, -7.95));
    for (let i = 0; i < 36; i++) b.add(rod(V(-3.6 + i * 0.2, FY + 1.1, -5.6), V(-3.6 + i * 0.2, 6.2, -5.6), 0.03, 5), i % 3 ? M.gold : M.redCol);
    b.add(bx(-3.8, 6.2, -5.8, 3.8, 6.6, -5.4), M.redDark);
    for (const x of [-9.8, 9.8]) { b.add(new THREE.PlaneGeometry(1.2, 4), M.yellow, mtx(x, 5.6, -7.9)); }
    // bronze incense burners (smoke from cast.ts) and two tall lanterns
    for (const x of [-5.5, 5.5]) { b.add(new THREE.SphereGeometry(0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.6), M.bronze, mtx(x, FY + 1.1, -3.2, 0, [1, -1, 1])); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.add(rod(V(x + Math.cos(a) * 0.35, FY, -3.2 + Math.sin(a) * 0.35), V(x + Math.cos(a) * 0.3, FY + 0.8, -3.2 + Math.sin(a) * 0.3), 0.06), M.bronze); }
      b.add(new THREE.CylinderGeometry(0.3, 0.4, 0.35, 12), M.bronze, mtx(x, FY + 1.35, -3.2)); }
    b.build(G);
    for (const x of [-9.5, 9.5]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), lamb({ color: "#e04a2a", emissive: "#ff5a28", emissiveIntensity: 1.1 })); m.scale.set(1, 1.3, 1); m.position.set(x, 6.4, 6); G.add(m); lamps.push(m); }
  }

  // ===================== under: below the lake =====================
  {
    const b = new Batch(), G = groups.under;
    b.add(rect(-200, 200, -200, 200, -6.5, 6), M.mud);
    for (let i = 0; i < 90; i++) { const x = U(-30, 30), z = U(-30, 22), h = U(0.8, 2.6); const g = new THREE.PlaneGeometry(0.18, h, 1, 4); const p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) + 0.12 * Math.sin((p.getY(k) + h / 2) * 2.2 + i)); g.translate(0, h / 2, 0); b.add(g, i % 2 ? M.weed : M.weed2, mtx(x, -6.5, z, U(0, 3))); }
    for (let i = 0; i < 30; i++) b.add(new THREE.DodecahedronGeometry(U(0.2, 0.7), 0), M.stone, mtx(U(-25, 25), -6.4, U(-25, 20), U(0, 3), [1, 0.6, 1]));
    for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.15, 0.18, 7, 8), M.timberDark, mtx(-14 + i * 3, -3, -8)); // the jetty's piles
    b.build(G);
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: rep(surfHD(), 60, 60), color: new THREE.Color(1.15, 1.25, 1.2), fog: true }));
    surf.position.y = LAKE_Y; G.add(surf);
    const rm = new THREE.MeshBasicMaterial({ map: rayTex(), transparent: true, depthWrite: false, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(U(1, 2.4), 9), rm); m.position.set(U(-16, 14), -4.4, U(-14, 6)); m.rotation.set(0, U(0, 3), 0.35); m.layers.set(NOINK); G.add(m); }
  }

  // ===================== bath =====================
  const tub = new THREE.Group();
  {
    const b = new Batch(), G = groups.bath;
    b.add(rect(-4, 4, -4, 4, 0, 1.6), M.bathFloor);
    b.add(face(-4, -2.2, 4, -2.2, 0, 3.2, 2), M.white); b.add(face(-2.6, 3, -2.6, -2.2, 0, 3.2, 2), M.white); b.add(face(2.6, -2.2, 2.6, 3, 0, 3.2, 2), M.white);
    b.add(new THREE.PlaneGeometry(1.3, 1.1), M.lattice, mtx(1.1, 1.75, -2.18));
    b.add(bx(-2.6, 3.0, -2.2, 2.6, 3.2, 3), M.woodDark); for (const x of [-1.8, 0, 1.8]) b.add(bx(x - 0.1, 2.9, -2.2, x + 0.1, 3.05, 3), M.woodDark);
    // the stave tub: 26 staves, two iron hoops, floor; the plug hole in the middle of the floor
    { const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, w = (2 * Math.PI * TUB_R) / n; tub.add(new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, TUB_H, 0.05), M.stave)); const m = tub.children[tub.children.length - 1]; m.position.set(Math.cos(a) * TUB_R, TUB_H / 2, Math.sin(a) * TUB_R); m.rotation.y = -a + Math.PI / 2; }
      for (const y of [0.12, TUB_H - 0.1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(TUB_R + 0.03, 0.022, 6, 48).rotateX(Math.PI / 2), M.iron); h.position.y = y; tub.add(h); }
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(TUB_R - 0.02, TUB_R - 0.02, 0.06, 32), M.stave); fl.position.y = 0.03; tub.add(fl);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16).rotateX(-Math.PI / 2), M.iron); hole.position.y = 0.062; tub.add(hole);
      tub.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      tub.position.set(0, 0.0, -0.15); G.add(tub); }
    // stool, towel rail with towel, bucket and ladle, water jar, a lamp on a stand
    b.add(bx(-1.7, 0.4, -0.6, -1.1, 0.46, -0.2), M.woodDark); for (const [x, z] of [[-1.65, -0.55], [-1.15, -0.55], [-1.65, -0.25], [-1.15, -0.25]] as [number, number][]) b.add(bx(x - 0.03, 0, z - 0.03, x + 0.03, 0.4, z + 0.03), M.woodDark);
    for (const x of [-2.3, -1.3]) b.add(bx(x - 0.04, 0, -2.1, x + 0.04, 1.3, -2.0), M.woodDark); b.add(rod(V(-2.35, 1.25, -2.05), V(-1.25, 1.25, -2.05), 0.025), M.woodDark);
    b.add(new THREE.PlaneGeometry(0.8, 0.9), M.towel, mtx(-1.8, 0.85, -1.98));
    b.add(new THREE.CylinderGeometry(0.2, 0.17, 0.3, 16, 1, true), M.stave, mtx(1.3, 0.15, 0.3)); b.add(new THREE.TorusGeometry(0.2, 0.012, 5, 20).rotateX(Math.PI / 2), M.iron, mtx(1.3, 0.25, 0.3));
    b.add(rod(V(1.3, 0.25, 0.3), V(1.6, 0.55, 0.45), 0.015), M.wood); b.add(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.wood, mtx(1.6, 0.55, 0.45, 0, [1, -1, 1]));
    b.add(new THREE.SphereGeometry(0.3, 14, 10), M.jar, mtx(-1.9, 0.28, 1.1, 0, [1, 1.1, 1])); b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 14), M.jar, mtx(-1.9, 0.6, 1.1));
    b.add(rod(V(1.9, 0, -1.6), V(1.9, 1.2, -1.6), 0.03), M.woodDark); b.add(new THREE.CylinderGeometry(0.1, 0.08, 0.06, 12), M.clay, mtx(1.9, 1.22, -1.6));
    b.build(G);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.8, 0.6) })); flame.scale.set(1, 1.8, 1); flame.position.set(1.9, 1.3, -1.6); flame.layers.set(NOINK); G.add(flame); lamps.push(flame);
  }

  // ===== foreground framing props =====
  {
    const mk = (name: string, fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); fg[name] = g; };
    mk("baskets", (b) => { basket(b, 0, 0, 0, 1.3); basket(b, 0.9, 0, 0.4, 1.1); carryPole(b, -0.6, 0, 0.9, 0.6); spade(b, 0.4, 0, 1.0, 0.4); });
    mk("timber", (b) => { logs(b, 0, 0, 0, 0.2, 3); b.add(new THREE.TorusGeometry(0.4, 0.06, 6, 20).rotateX(Math.PI / 2), M.rope, mtx(1.4, 0.06, 0.8)); });
    mk("buckets", (b) => { for (const [x, z] of [[0, 0], [0.6, 0.3], [-0.5, 0.5]] as [number, number][]) { b.add(new THREE.CylinderGeometry(0.22, 0.18, 0.36, 14, 1, true), M.stave, mtx(x, 0.18, z)); b.add(new THREE.TorusGeometry(0.21, 0.015, 5, 20).rotateX(Math.PI / 2), M.iron, mtx(x, 0.3, z)); } });
    mk("tiles", (b) => { for (let i = 0; i < 5; i++) b.add(bx(-0.5, i * 0.09, -0.3, 0.5, i * 0.09 + 0.08, 0.3), M.tileGrey, mtx(0, 0, 0, i * 0.05)); b.add(bx(0.8, 0, -0.2, 1.4, 0.5, 0.3), M.timber); });
  }
  return { groups, fg, rows, girts, gate, fill, puddles, roof, lamps, tub };
};
void PIT_X;
