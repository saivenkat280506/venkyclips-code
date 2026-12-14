// The places of "The Cook Who Boiled Soup in Paper", built procedurally in the planes style: Batch-merged pieces (one draw call per
// material), painted HD canvas textures (ctex + rng + jit from paint.ts), two-tone shading (twoTone from shade.ts).
//   yard    - the palace courtyard fire pit at golden hour (most of the story)
//   kitchen - the cook's kitchen: door, big table, the thermometer board, the candle and the water balloon
//   square  - the town square with the king's nose statue made of melted pots
//   hall    - the banquet hall: long table, banners, the king's chair
// Animated faces (the thermometer board) are unlit canvases on NOINK, painted from world.ts.
import * as THREE from "three";
import { Batch, boxGeo, V, house } from "./build";
import { ctex, jit, cobbleHD, stoneHD, planksHD, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3 } from "./story";
import { flameSprite } from "./paperpot";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };

// ---------------- painted textures ----------------
const plasterHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.06, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
});
const sandHD = () => ctex("sandHD", 512, 512, (g, r) => {
  g.fillStyle = "#cdb38c"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, "#b89c74", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 20, 5 + r() * 14, r() * 3, 0, 7); g.fill(); }
});
const bannerTex = (key: string, col: string) => ctex(key, 128, 384, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 128, 384);
  g.fillStyle = "#f3c545"; g.fillRect(0, 0, 128, 18);
  // a gold crown: the king's emblem
  g.beginPath(); g.moveTo(28, 214); g.lineTo(22, 140); g.lineTo(45, 172); g.lineTo(64, 128); g.lineTo(83, 172); g.lineTo(106, 140); g.lineTo(100, 214); g.closePath(); g.fill();
  g.fillRect(28, 222, 72, 14);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 384); g.lineTo(64, 330); g.lineTo(128, 384); g.fill();
});
const plaqueTex = () => ctex("plaque", 512, 160, (g) => {
  g.fillStyle = "#c9962f"; g.fillRect(0, 0, 512, 160); g.strokeStyle = "#5a3e10"; g.lineWidth = 10; g.strokeRect(8, 8, 496, 144);
  g.fillStyle = "#3a2608"; g.font = "900 64px Georgia, serif"; g.textAlign = "center"; g.fillText("MY NOSE", 256, 102);
});
const clothHD = () => ctex("clothHD", 512, 512, (g, r) => {
  g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(200,60,60,.25)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 14, 512);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, "#e8dec6", 0.04, 4, 0.1); g.fillRect(r() * 512, r() * 512, 4, 4); }
});
const skyWin = (key: string, top: string, bot: string) => ctex(key, 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "#3a2a22"; g.lineWidth = 8; g.strokeRect(4, 4, 120, 248); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.moveTo(0, 128); g.lineTo(128, 128); g.stroke();
});

// ---------------- the thermometer board (line 14), painted live ----------------
export class Board {
  mesh: THREE.Mesh; private cv: HTMLCanvasElement; private tex: THREE.CanvasTexture; private key = "";
  constructor() {
    this.cv = document.createElement("canvas"); this.cv.width = 768; this.cv.height = 1024;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ map: this.tex, fog: false }));
    this.mesh.layers.set(NOINK);
    this.set(0, 0);
  }
  /** w = water mercury 0..1 (stops at 100 C), p = paper flame marker reveal 0..1 */
  set(w: number, p: number) {
    const key = `${Math.round(w * 60)}|${Math.round(p * 20)}`;
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!;
    g.fillStyle = "#2e3a34"; g.fillRect(0, 0, 768, 1024); g.strokeStyle = "#7a5230"; g.lineWidth = 36; g.strokeRect(0, 0, 768, 1024);
    const y = (c: number) => 900 - (c / 250) * 760; // 0..250 C
    const th = (x: number, val: number, col: string, label: string) => {
      g.strokeStyle = "#f4f1e6"; g.lineWidth = 8; g.beginPath(); g.roundRect(x - 34, 110, 68, 800, 34); g.stroke();
      g.beginPath(); g.arc(x, 920, 60, 0, 7); g.fillStyle = col; g.fill(); g.stroke();
      g.fillStyle = col; g.fillRect(x - 20, y(val), 40, 920 - y(val));
      g.fillStyle = "#f4f1e6"; g.font = "900 54px Arial Black, Arial"; g.textAlign = "center"; g.fillText(label, x, 1004);
    };
    th(230, 20 + 80 * w, "#4aa8e8", "SOUP");
    th(560, 20 + 210 * p, "#ff7a2a", "PAPER");
    g.strokeStyle = "rgba(244,241,230,.7)"; g.lineWidth = 4;
    for (let c = 0; c <= 250; c += 50) { g.beginPath(); g.moveTo(130, y(c)); g.lineTo(160, y(c)); g.stroke(); }
    g.fillStyle = "#f4f1e6"; g.font = "900 58px Arial Black, Arial"; g.textAlign = "left";
    if (w > 0.95) { g.fillStyle = "#9fd8ff"; g.fillText("100°C", 290, y(100) + 20); g.fillRect(150, y(100) - 4, 140, 8); }
    if (p > 0.95) { g.fillStyle = "#ffb35a"; g.textAlign = "right"; g.fillText("~230°C", 480, y(230) + 20); g.fillRect(480, y(230) - 4, 120, 8); }
    this.tex.needsUpdate = true;
  }
}

/** a label card (unlit, NOINK) */
const label = (key: string, text: string, col: string, w: number) => {
  const t = ctex(key, 512, 160, (g) => {
    g.fillStyle = "rgba(255,250,236,.95)"; g.beginPath(); g.roundRect(6, 6, 500, 148, 40); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 10; g.stroke();
    g.fillStyle = col; g.font = "900 82px Arial Black, Arial"; g.textAlign = "center"; g.fillText(text, 256, 110);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 512), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthTest: false }));
  m.layers.set(NOINK); m.renderOrder = 10; return m;
};
const arrowTex = (key: string, col: string) => ctex(key, 128, 512, (g) => {
  g.fillStyle = col; g.strokeStyle = "#241726"; g.lineWidth = 10;
  g.beginPath(); g.moveTo(64, 10); g.lineTo(118, 120); g.lineTo(84, 120);
  for (let y = 120; y <= 500; y += 20) g.lineTo(84 + Math.sin(y / 30) * 14, y);
  g.lineTo(44 + Math.sin(500 / 30) * 14, 500);
  for (let y = 500; y >= 120; y -= 20) g.lineTo(44 + Math.sin(y / 30) * 14, y);
  g.lineTo(10, 120); g.closePath(); g.fill(); g.stroke();
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  chair: THREE.Group; toast: THREE.Mesh; toastMat: THREE.MeshLambertMaterial; board: Board;
  candleFlame: THREE.Sprite; balloon: THREE.Mesh; heat: THREE.Group; heatArrows: THREE.Mesh[]; soupTag: THREE.Mesh;
  pour: THREE.Mesh; balloonTag: THREE.Mesh;
};

/** a box armchair with a solid front skirt (hides the legs of whoever sits in it), front = local +z */
const chairGroup = (wood: THREE.Material, cushion: THREE.Material) => {
  const b = new Batch(), G = new THREE.Group();
  b.add(boxGeo(V(-0.42, 0, -0.32), V(0.42, 0.52, 0.32)), wood);                 // seat block with skirt
  b.add(boxGeo(V(-0.38, 0.52, -0.28), V(0.38, 0.6, 0.28)), cushion);
  b.add(boxGeo(V(-0.44, 0, -0.42), V(0.44, 1.35, -0.3)), wood);                 // back
  b.add(boxGeo(V(-0.5, 0, -0.32), V(-0.4, 0.78, 0.34)), wood);                  // arms
  b.add(boxGeo(V(0.4, 0, -0.32), V(0.5, 0.78, 0.34)), wood);
  b.add(new THREE.SphereGeometry(0.07, 8, 6), cushion, mtx(-0.44, 1.38, -0.36)); b.add(new THREE.SphereGeometry(0.07, 8, 6), cushion, mtx(0.44, 1.38, -0.36));
  b.build(G); return G;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const M = {
    sand: lamb({ map: rep(sandHD(), 30, 30) }), cobble: lamb({ map: rep(cobbleHD(), 40, 40) }),
    wall: lamb({ map: rep(stoneHD("palaceHD"), 4, 2) }), wallDark: lamb({ map: rep(stoneHD("hallHD", ["#b7a58e", "#ad9b84", "#c0ae96", "#a6957f"], "#857560"), 3, 1.5) }),
    plaster: lamb({ map: plasterHD("kitPlaster", "#ead9b8") }), floor: lamb({ map: rep(planksHD(), 3, 3) }),
    wood: lamb({ color: "#8a5a36" }), woodDark: lamb({ color: "#5e3a22" }), roofRed: lamb({ color: "#b4553a" }),
    gold: phong({ color: "#e0b040", specular: "#fff2b0", shininess: 60 }), bronze: phong({ color: "#9a8f7a", specular: "#f4e4b0", shininess: 40 }),
    copper: phong({ color: "#b8774a", specular: "#ffd0a0", shininess: 40 }), iron: phong({ color: "#5d6068", specular: "#b0b4c0", shininess: 30 }),
    cushion: lamb({ color: "#a2283a" }), cloth: lamb({ map: clothHD() }), carpet: lamb({ color: "#9a2a3a" }), copeStone: lamb({ map: stoneHD("copeHD2") }),
    green: lamb({ color: "#5a8a3a" }), door: lamb({ color: "#6a4228" }),
  };
  const fg: Record<string, THREE.Object3D> = {};

  // ===== yard: palace courtyard at golden hour =====
  {
    const b = new Batch(), G = groups.yard;
    const ground = new THREE.PlaneGeometry(400, 400); ground.rotateX(-Math.PI / 2); b.add(ground, M.sand);
    // dark sooty flagstones around the fire pit, so the white paper pot reads against them
    b.add(new THREE.CircleGeometry(3.2, 40).rotateX(-Math.PI / 2), lamb({ map: rep(stoneHD("sootHD", ["#5a4a44", "#4e403b", "#64534c", "#463935"], "#2e2420"), 3, 3) }), mtx(0, 0.006, 0));
    // palace walls: back (z -7) and left (x -7), with arches, crenellations and two towers
    b.add(boxGeo(V(-14, 0, -8), V(14, 5.5, -7), 2), M.wall);
    b.add(boxGeo(V(-8, 0, -14), V(-7, 5.5, 8), 2), M.wall);
    for (let x = -13.5; x < 14; x += 1.2) b.add(boxGeo(V(x, 5.5, -8), V(x + 0.6, 6.2, -7)), M.wall);
    for (let z = -13.5; z < 8; z += 1.2) b.add(boxGeo(V(-8, 5.5, z), V(-7, 6.2, z + 0.6)), M.wall);
    for (const [x, z] of [[-7.5, -7.5], [7, -7.5]] as const) {
      b.add(new THREE.CylinderGeometry(1.6, 1.8, 10, 16), M.wall, mtx(x, 5, z));
      b.add(new THREE.ConeGeometry(2.1, 3.2, 16), M.roofRed, mtx(x, 11.6, z));
    }
    for (const x of [-4.5, -1.5, 1.5, 4.5]) { // arches on the back wall
      b.add(boxGeo(V(x - 0.9, 0, -7.0), V(x + 0.9, 3.0, -6.9)), M.woodDark);
      b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), M.woodDark, mtx(x, 3.0, -6.95, 0, [1, 1, 1], 0, Math.PI / 2));
    }
    for (const x of [-6, -3, 0, 3, 6]) { const bt = lamb({ map: bannerTex("bnr" + (x % 2 ? "a" : "b"), x % 2 ? "#7a2c6e" : "#2c4a7a"), side: THREE.DoubleSide }); b.add(new THREE.PlaneGeometry(0.9, 2.7), bt, mtx(x, 4.0, -6.88)); }
    // kitchen barrels + crates by the wall, a bench, a broth cauldron... of paper sheets
    for (const [x, z] of [[2.9, -3.4], [3.5, -3.0], [-3.6, -3.6]] as const) b.add(new THREE.CylinderGeometry(0.32, 0.28, 0.85, 12), M.wood, mtx(x, 0.425, z));
    b.add(boxGeo(V(3.0, 0, -4.6), V(3.8, 0.6, -3.9)), M.wood);
    b.add(boxGeo(V(-4.2, 0, 1.6), V(-2.6, 0.45, 2.0)), M.wood);
    b.add(boxGeo(V(2.2, 0, 0.8), V(3.0, 0.75, 1.5)), M.wood); // side table with a stack of paper sheets
    b.add(boxGeo(V(2.3, 0.75, 0.9), V(2.9, 0.9, 1.4)), lamb({ color: "#f3e9d0" }));
    for (const [x, z] of [[-5.5, 4.5], [5.5, 4.0], [-5.8, -2.0]] as const) { b.add(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), M.woodDark, mtx(x, 0.8, z)); b.add(new THREE.SphereGeometry(1.2, 10, 8), M.green, mtx(x, 2.2, z, 0, [1, 1.1, 1])); }
    b.build(G);
  }
  const chair = chairGroup(M.wood, M.cushion); groups.yard.add(chair);
  const toastMat = lamb({ map: ctex("toastTex", 256, 256, (g) => { g.fillStyle = "#c8843a"; g.beginPath(); g.roundRect(4, 20, 248, 232, 60); g.fill();
    g.fillStyle = "#f6e2b0"; g.beginPath(); g.roundRect(26, 44, 204, 190, 44); g.fill(); g.fillStyle = "#e2c48a"; for (const [x, y] of [[80, 100], [150, 150], [110, 190], [180, 90]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }) });
  const toast = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.045), toastMat); toast.castShadow = true;
  {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), M.iron);
    fork.position.set(0, -0.55, -0.01); toast.add(fork);
    toast.position.set(0.5, 0.32, 0.42); toast.rotation.set(0, 0.6, 0.12);
    const crust = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.045), lamb({ color: "#f6ecd2" })); crust.scale.set(1, 1, 1.02); void crust; groups.yard.add(toast);
  }

  // heat diagram (line 15): arrows up into the soup + a 100 C tag
  const heat = new THREE.Group(); const heatArrows: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.62), new THREE.MeshBasicMaterial({ map: arrowTex("arrowHot", "#ff5a2a"), transparent: true, depthTest: false, fog: false, color: new THREE.Color(1.6, 1.4, 1.3) }));
    m.layers.set(NOINK); m.renderOrder = 9; heat.add(m); heatArrows.push(m);
  }
  const soupTag = label("tag100", "100°C", "#2f6cd0", 0.62); heat.add(soupTag);
  groups.yard.add(heat); heat.visible = false;

  // ===== kitchen =====
  const board = new Board();
  const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1, 8), lamb({ color: "#d99a3a" }));
  let candleFlame: THREE.Sprite, balloon: THREE.Mesh, balloonTag: THREE.Mesh;
  {
    const b = new Batch(), G = groups.kitchen;
    const fl = new THREE.PlaneGeometry(14, 14); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor);
    b.add(boxGeo(V(-6, 0, -3.2), V(6, 4, -3.0)), M.plaster);                    // back wall
    b.add(boxGeo(V(-3.6, 0, -3.2), V(-3.4, 4, 4)), M.plaster);                  // left wall
    b.add(boxGeo(V(4.2, 0, -3.2), V(4.4, 4, 4)), M.plaster);                    // right wall
    b.add(boxGeo(V(-3.6, 3.9, -3.2), V(4.4, 4.1, 4)), M.woodDark);              // ceiling beams
    for (const z of [-2, 0, 2]) b.add(boxGeo(V(-3.6, 3.6, z - 0.12), V(4.4, 3.85, z + 0.12)), M.woodDark);
    // the door (the king stands in it), frame
    b.add(boxGeo(V(0.75, 0, -3.02), V(1.95, 2.45, -2.98)), M.door);
    b.add(boxGeo(V(0.62, 0, -3.0), V(0.78, 2.6, -2.9)), M.woodDark); b.add(boxGeo(V(1.92, 0, -3.0), V(2.08, 2.6, -2.9)), M.woodDark);
    b.add(boxGeo(V(0.62, 2.45, -3.0), V(2.08, 2.6, -2.9)), M.woodDark);
    // a window (warm sky), shelves with empty hooks (no metal pots left!)
    b.add(new THREE.PlaneGeometry(0.9, 1.4), lamb({ map: skyWin("kwin", "#9cc8f0", "#f6d8a8") }), mtx(2.9, 2.0, -2.97));
    b.add(boxGeo(V(-3.0, 2.3, -3.0), V(0.2, 2.38, -2.7)), M.wood);
    for (let i = 0; i < 6; i++) { const x = -2.8 + i * 0.55; b.add(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), M.iron, mtx(x, 2.2, -2.85, 0, [1, 1, 1], 0, Math.PI)); }
    for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.08, 0.07, 0.22, 10), lamb({ color: ["#c8a070", "#7a9a5a", "#c86a4a"][i % 3] }), mtx(-2.7 + i * 0.6, 2.49, -2.85));
    // hearth on the left wall
    b.add(boxGeo(V(-3.4, 0, -1.4), V(-2.9, 1.6, 0.4)), M.copeStone);
    // big table
    b.add(boxGeo(V(-1.3, 0.82, -1.25), V(1.3, 0.92, 0.15)), M.wood);
    for (const [x, z] of [[-1.2, -1.15], [1.2, -1.15], [-1.2, 0.05], [1.2, 0.05]] as const) b.add(boxGeo(V(x - 0.06, 0, z - 0.06), V(x + 0.06, 0.82, z + 0.06)), M.woodDark);
    // jug of broth
    b.add(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 12), lamb({ color: "#c86a4a" }), mtx(-0.95, 1.1, -0.3));
    // candle table (line 16)
    b.add(boxGeo(V(1.65, 0.74, -1.6), V(2.55, 0.82, -0.8)), M.wood);
    for (const [x, z] of [[1.72, -1.52], [2.48, -1.52], [1.72, -0.88], [2.48, -0.88]] as const) b.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.74, z + 0.04)), M.woodDark);
    b.add(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 12), lamb({ color: "#fff4dc" }), mtx(2.1, 0.9, -1.2));
    b.add(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 14), M.wood, mtx(2.1, 0.83, -1.2));
    // the gallows that hangs the balloon
    b.add(boxGeo(V(2.38, 0.82, -1.24), V(2.42, 1.62, -1.16)), M.woodDark);
    b.add(boxGeo(V(2.08, 1.58, -1.23), V(2.42, 1.62, -1.17)), M.woodDark);
    b.build(G);
    board.mesh.position.set(-1.55, 1.75, -2.96); G.add(board.mesh);
    candleFlame = flameSprite(2.4); candleFlame.position.set(2.1, 0.98, -1.2); candleFlame.scale.set(0.045, 0.1, 1); G.add(candleFlame);
    balloon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), phong({ color: "#e23a4a", specular: "#ffffff", shininess: 80 }));
    balloon.scale.set(1, 1.12, 1); balloon.position.set(2.1, 1.3, -1.2); G.add(balloon);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.05, 8), M.cushion); knot.position.y = 0.155; balloon.add(knot);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.15, 4), M.woodDark); str.position.y = 0.24; balloon.add(str);
    balloonTag = label("tagWater", "WATER", "#2f6cd0", 0.36); balloonTag.position.set(2.1, 1.62, -1.05); G.add(balloonTag);
    pour.visible = false; G.add(pour);
  }

  // ===== square: the nose statue =====
  {
    const b = new Batch(), G = groups.square;
    const ground = new THREE.PlaneGeometry(400, 400); ground.rotateX(-Math.PI / 2); b.add(ground, M.cobble);
    // plinth
    b.add(boxGeo(V(-1.6, 0, -5.6), V(1.6, 2.4, -2.4), 1), M.copeStone);
    b.add(boxGeo(V(-1.8, 0, -5.8), V(1.8, 0.35, -2.2), 1), M.copeStone);
    b.add(new THREE.PlaneGeometry(1.6, 0.5), lamb({ map: plaqueTex() }), mtx(0, 1.55, -2.39));
    // THE NOSE, front view: long bridge widening into one big bulb tip, two nostril balls, two dark nostrils, warm bronze,
    // pot rims and handles embedded, and the king's big curled moustache underneath
    const br = phong({ color: "#c8894a", specular: "#ffe0b0", shininess: 50 }), dark = lamb({ color: "#1a1214" });
    const Y0 = 3.7;
    b.add(new THREE.CylinderGeometry(0.5, 0.85, 1.7, 24), br, mtx(0, Y0 + 1.3, -3.9));                     // short bridge
    // the brow it hangs from: a wide bronze band with two bushy eyebrows and two eyes, so it reads as a face's nose
    b.add(boxGeo(V(-2.3, Y0 + 2.0, -4.4), V(2.3, Y0 + 2.9, -3.7)), M.bronze);
    for (const sx of [-1, 1]) {
      b.add(new THREE.CapsuleGeometry(0.22, 1.1, 6, 12).rotateZ(Math.PI / 2 + sx * 0.18), M.woodDark, mtx(sx * 1.25, Y0 + 2.75, -3.55));
      b.add(new THREE.SphereGeometry(0.3, 16, 10), lamb({ color: "#f6f0e2" }), mtx(sx * 1.2, Y0 + 2.3, -3.62, 0, [1, 1, 0.4]));
      b.add(new THREE.SphereGeometry(0.13, 12, 8), dark, mtx(sx * 1.15, Y0 + 2.28, -3.5, 0, [1, 1, 0.4]));
    }
    b.add(new THREE.SphereGeometry(1.05, 28, 20), br, mtx(0, Y0 + 0.35, -3.55));                           // bulb tip
    for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(0.62, 20, 14), br, mtx(sx * 1.0, Y0 + 0.05, -3.85, 0, [1, 0.9, 1])); // nostril balls
    for (const sx of [-1, 1]) b.add(new THREE.SphereGeometry(0.28, 16, 10), dark, mtx(sx * 0.45, Y0 - 0.42, -2.95, 0, [1.3, 0.6, 0.9])); // nostrils
    // embedded pots: rims (tori) and handles poking out of the bronze
    const rp = rng(7), rimM = [M.copper, M.iron, M.gold];
    for (let i = 0; i < 9; i++) {
      const a2 = rp() * Math.PI * 2, y = Y0 + 0.3 + rp() * 1.7, rr = y > Y0 + 1 ? 0.45 + (Y0 + 3.5 - y) * 0.13 : 0.95;
      const m = mtx(Math.sin(a2) * rr * 0.9, y, -3.9 + Math.abs(Math.cos(a2)) * rr * 0.9, a2, [1, 1, 1], Math.PI / 2 - 0.3, 0);
      b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 18), rimM[i % 3], m);
      b.add(boxGeo(V(0.17, -0.025, -0.02), V(0.47, 0.025, 0.02)), M.woodDark, m);
    }
    // the moustache: two big curls
    for (const sx of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(0.28, 0.22, 1.4, 14).rotateZ(Math.PI / 2), M.woodDark, mtx(sx * 0.8, Y0 - 0.75, -3.4, 0, [1, 1, 1], 0, sx * 0.2));
      b.add(new THREE.TorusGeometry(0.42, 0.16, 10, 24, Math.PI * 1.5), M.woodDark, mtx(sx * 1.75, Y0 - 0.45, -3.4, 0, [sx, 1, 1], 0, -Math.PI * 0.6));
    }
    b.add(boxGeo(V(-1.3, 2.4, -4.6), V(1.3, Y0 - 0.6, -3.2)), M.bronze);                                  // neck block on the plinth
    // a heap of unmelted pots at the foot (still waiting)
    for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.2, 0.17, 0.26, 12), [M.copper, M.iron][i % 2], mtx(2.1 + (i % 3) * 0.38, 0.13 + Math.floor(i / 3) * 0.26 * 0.9, -2.6 + (i % 2) * 0.1, i, [1, 1, 1], 0, Math.floor(i / 3) === 1 ? 0.3 : 0));
    // houses around the square
    house(b, -9, -10, 0.25, 7, 6, 6.5, 0); house(b, 9, -10, -0.25, 7, 6, 6, 1); house(b, 0, -14, 0, 8, 6, 7.5, 2);
    house(b, -13, 0, Math.PI / 2, 8, 6, 6, 3); house(b, 13, -1, -Math.PI / 2, 8, 6, 6.5, 4);
    // banquet-free square: bunting posts
    for (const x of [-4.5, 4.5]) b.add(new THREE.CylinderGeometry(0.08, 0.1, 4, 8), M.woodDark, mtx(x, 2, -2.5));
    b.build(G);
  }

  // ===== hall: banquet hall =====
  {
    const b = new Batch(), G = groups.hall;
    const fl = new THREE.PlaneGeometry(20, 20); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor);
    b.add(new THREE.PlaneGeometry(1.6, 12).rotateX(-Math.PI / 2), M.carpet, mtx(0, 0.01, 0));
    b.add(boxGeo(V(-7, 0, -3.6), V(7, 6, -3.3), 2), M.wallDark);
    b.add(boxGeo(V(-7, 0, -3.6), V(-6.7, 6, 6), 2), M.wallDark); b.add(boxGeo(V(6.7, 0, -3.6), V(7, 6, 6), 2), M.wallDark);
    for (const x of [-4.5, -2.2, 2.2, 4.5]) { b.add(new THREE.CylinderGeometry(0.3, 0.34, 6, 14), M.copeStone, mtx(x, 3, -3.0)); }
    for (const x of [-3.3, 0, 3.3]) { const bt = lamb({ map: bannerTex("hb" + x, x ? "#2c4a7a" : "#7a2c6e"), side: THREE.DoubleSide }); b.add(new THREE.PlaneGeometry(1.0, 3.0), bt, mtx(x, 3.6, -3.28)); }
    b.add(new THREE.PlaneGeometry(1.0, 1.8), lamb({ map: skyWin("hwin", "#f6b88e", "#f6d8a8") }), mtx(-1.4, 2.6, -3.29)); b.add(new THREE.PlaneGeometry(1.0, 1.8), lamb({ map: skyWin("hwin", "#f6b88e", "#f6d8a8") }), mtx(1.4, 2.6, -3.29));
    // long table with a cloth, candles, bread, goblets
    b.add(boxGeo(V(-2.4, 0.76, -0.75), V(2.4, 0.86, 0.35)), M.cloth);
    b.add(boxGeo(V(-2.42, 0.4, 0.33), V(2.42, 0.86, 0.37)), M.cloth);          // cloth drop in front: hides the seated legs
    for (const x of [-2.3, 2.3]) for (const z of [-0.65, 0.25]) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.76, z + 0.05)), M.woodDark);
    for (const x of [-1.6, -0.9, 1.6]) { b.add(new THREE.CylinderGeometry(0.03, 0.035, 0.25, 8), lamb({ color: "#fff4dc" }), mtx(x, 0.98, -0.5)); }
    b.add(new THREE.SphereGeometry(0.16, 12, 8), lamb({ color: "#c88a4a" }), mtx(-1.3, 0.92, -0.1, 0, [1.4, 0.7, 1]));
    for (const x of [-0.6, 1.0]) { b.add(new THREE.CylinderGeometry(0.05, 0.03, 0.14, 10), M.gold, mtx(x, 0.98, 0.05)); b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 6), M.gold, mtx(x, 0.89, 0.05)); }
    b.build(G);
    for (const x of [-1.6, -0.9, 1.6]) { const f = flameSprite(2.2); f.position.set(x, 1.1, -0.5); f.scale.set(0.05, 0.11, 1); G.add(f); }
    const throne = chairGroup(M.gold, M.cushion); throne.position.set(-0.2, 0, -1.25); throne.scale.set(1.1, 1.2, 1.1); G.add(throne);
  }

  return { groups, fg, chair, toast, toastMat, board, candleFlame: candleFlame!, balloon: balloon!, heat, heatArrows, soupTag, pour, balloonTag: balloonTag! };
};
