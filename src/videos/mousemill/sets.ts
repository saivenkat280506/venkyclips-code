// The places of "He Hired Mice to Run His Factory" (Dunfermline, about 1825), built procedurally in the planes / pagoda
// style: Batch-merged pieces, painted canvas textures (ctex + rng + jit), two-tone shading. No model kits.
//   shop    - Hatton's workshop: long work table with the two mouse mills, shelves of thread hanks, window, slate board,
//             the miles board, oatmeal sack; the PLEASE SUBSCRIBE board (mill.ts) is posed by world.ts
//   street  - a Dunfermline street: harled houses both sides, cobbles, Hatton's shop window with the threads board,
//             the abbey church tower at the end
//   weaver  - a weaver's shop: big hand loom, bobbin rack, window light
//   church  - a huge empty church: stone nave, tall arched windows, pillars; "mills" = rows of mouse mills + benches for
//             spectators (the dream of line 11, hidden by world.ts otherwise)
//   cottage - Hatton's cottage at dusk: rubble walls, blue door, WHALE JAWBONES arched over the door
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, grassHD, cobbleHD, roofHD, facade, stoneHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, TABLE_Y } from "./story";
import { Mill, makeBoard, rod } from "./mill";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };

// ---------------- painted textures ----------------
const plasterHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.06, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
});
const boardsHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = jit(r, col, 0.08, 4, 0.1); g.fillRect(0, i * 64, 512, 62); g.fillStyle = "rgba(40,20,10,.35)"; g.fillRect(0, i * 64 + 62, 512, 2); }
  for (let k = 0; k < 200; k++) { g.fillStyle = "rgba(60,30,10,.12)"; g.fillRect(r() * 512, r() * 512, 30 + r() * 60, 2); }
});
const rubbleHD = () => ctex("rubbleHD", 512, 512, (g, r) => {
  g.fillStyle = "#8a8070"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 40) for (let x = -40 + r() * 30; x < 512; x += 50 + r() * 40) { g.fillStyle = jit(r, "#b8aa94", 0.12, 8, 0.15); g.beginPath(); g.ellipse(x, y + 20, 26 + r() * 14, 16 + r() * 4, r() * 0.3, 0, 7); g.fill(); }
});
const chalkTex = (key: string, lines: [string, string, number][]) => ctex(key, 512, 384, (g, r) => {
  g.fillStyle = "#2c3a34"; g.fillRect(0, 0, 512, 384);
  for (let k = 0; k < 120; k++) { g.fillStyle = "rgba(255,255,255,.04)"; g.fillRect(r() * 512, r() * 384, 40 + r() * 80, 6); }
  g.strokeStyle = "#7a5230"; g.lineWidth = 24; g.strokeRect(12, 12, 488, 360);
  g.textAlign = "center";
  for (const [txt, col, y] of lines) { g.fillStyle = col; g.font = `900 ${txt.length > 9 ? 62 : 92}px 'Arial Black', Arial`; g.fillText(txt, 256, y); }
});
const windowHD = (key: string, glow: string) => ctex(key, 256, 384, (g) => {
  g.fillStyle = glow; g.fillRect(0, 0, 256, 384);
  g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.moveTo(20, 360); g.lineTo(110, 20); g.lineTo(160, 20); g.lineTo(70, 360); g.fill();
  g.strokeStyle = "#4a3020"; g.lineWidth = 18; g.strokeRect(9, 9, 238, 366); g.lineWidth = 10;
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 384); for (const y of [128, 256]) { g.moveTo(0, y); g.lineTo(256, y); } g.stroke();
});
const archWinHD = () => ctex("archWin", 256, 640, (g) => {
  g.fillStyle = "#cfd8d2"; g.fillRect(0, 0, 256, 640);
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#fff4cc"); gr.addColorStop(1, "#bcd8e6");
  g.fillStyle = gr; g.beginPath(); g.moveTo(30, 640); g.lineTo(30, 128); g.arc(128, 128, 98, Math.PI, 0); g.lineTo(226, 640); g.fill();
  g.strokeStyle = "#5a5048"; g.lineWidth = 8; for (let x = 30; x <= 226; x += 49) { g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 120); g.stroke(); }
  for (let y = 200; y < 640; y += 80) { g.beginPath(); g.moveTo(30, y); g.lineTo(226, y); g.stroke(); }
});
const hankTex = () => ctex("hanks", 512, 256, (g, r) => {
  g.fillStyle = "#6a4226"; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const x = 30 + i * 54, y = 20 + row * 124; g.fillStyle = jit(r, "#f2ead8", 0.05, 3, 0.1); g.fillRect(x, y, 44, 100);
    g.strokeStyle = "rgba(120,100,80,.5)"; g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x, y + 8 + k * 12); g.lineTo(x + 44, y + 12 + k * 12); g.stroke(); }
  }
});
const clothTex = () => ctex("damask", 512, 512, (g, r) => {
  g.fillStyle = "#efe6d0"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(160,140,110,.45)"; g.lineWidth = 6;
  for (let y = 32; y < 512; y += 96) for (let x = 32; x < 512; x += 96) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 2, y, 26, 34, 0.3, 0, 7); g.stroke(); }
});
const sackTex = () => ctex("oatSack", 256, 256, (g, r) => {
  g.fillStyle = "#c8a878"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, "#b8986a", 0.08, 4, 0.1); g.fillRect(r() * 256, r() * 256, 6, 2); }
  g.fillStyle = "#5a3a22"; g.font = "900 54px Georgia, serif"; g.textAlign = "center"; g.fillText("OATS", 128, 150);
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  millA: Mill; millB: Mill; millW: Mill; board: THREE.Group; churchMills: THREE.Group; coin: THREE.Mesh;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const grass = lamb({ map: rep(grassHD(), 60, 60) });
  const M = {
    grass, floor: lamb({ map: rep(boardsHD("floorB", "#9a6a40"), 3, 3) }), wallW: lamb({ map: rep(plasterHD("shopWall", "#e3d4b4"), 2, 2) }),
    table: lamb({ map: rep(boardsHD("tableB", "#b98652"), 1, 1) }), dark: lamb({ color: "#5a3820" }), beam: lamb({ color: "#6a4226" }),
    shelf: lamb({ color: "#7a4e2a" }), sack: lamb({ map: sackTex() }), hanks: lamb({ map: hankTex() }), cloth: lamb({ map: clothTex() }),
    cobble: lamb({ map: rep(cobbleHD(), 6, 6) }), stone: lamb({ map: rep(stoneHD("churchStone"), 4, 4) }), rubble: lamb({ map: rep(rubbleHD(), 3, 2) }),
    slate: lamb({ map: rep(roofHD("#6a7080", true), 2, 2), side: THREE.DoubleSide }), door: lamb({ color: "#2f5a8a" }), bone: lamb({ color: "#efe6d2" }),
    pew: lamb({ color: "#7a4e2a" }), white: lamb({ color: "#f2ecde" }), spire: lamb({ color: "#5a6070" }),
  };
  const basic = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, fog: false });
  const fg: Record<string, THREE.Object3D> = {};
  const flat = (b: Batch, mat: THREE.Material, w: number, d: number, x = 0, z = 0) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); b.add(g, mat, mtx(x, 0, z)); };
  const card = (G: THREE.Group, t: THREE.Texture, w: number, h: number, p: V3, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(t)); m.position.set(...p); m.rotation.y = ry; m.layers.set(NOINK); G.add(m); return m; };

  // ===== shop: Hatton's workshop (front of the table = +z, camera side) =====
  const millA = new Mill(), millB = new Mill(), millW = new Mill();
  {
    const b = new Batch(), G = groups.shop;
    flat(b, M.floor, 14, 14);
    b.add(boxGeo(V(-5, 0, -3.6), V(5, 3.4, -3.4)), M.wallW); b.add(boxGeo(V(-5, 0, -3.6), V(-4.8, 3.4, 4)), M.wallW); b.add(boxGeo(V(4.8, 0, -3.6), V(5, 3.4, 4)), M.wallW);
    for (const x of [-3.5, -1, 1.5, 4]) b.add(boxGeo(V(x - 0.1, 3.1, -3.6), V(x + 0.1, 3.3, 4)), M.beam);
    // table
    b.add(boxGeo(V(-1.3, TABLE_Y - 0.06, -0.45), V(1.3, TABLE_Y, 0.5)), M.table);
    for (const x of [-1.2, 1.2]) for (const z of [-0.38, 0.42]) b.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, TABLE_Y - 0.06, z + 0.04)), M.dark);
    // shelves of thread hanks on the back wall
    for (const y of [1.2, 1.9]) { b.add(boxGeo(V(-3.2, y, -3.4), V(-0.6, y + 0.04, -3.05)), M.shelf); }
    const hk = new THREE.PlaneGeometry(2.5, 1.2); b.add(hk, M.hanks, mtx(-1.9, 1.75, -3.38));
    // oatmeal sack + bowl at the right of the table
    const sk = new THREE.CylinderGeometry(0.26, 0.32, 0.7, 14); b.add(sk, M.sack, mtx(1.75, 0.35, -0.3, -0.6));
    const bowl = new THREE.CylinderGeometry(0.09, 0.06, 0.06, 16); b.add(bowl, M.shelf, mtx(-0.75, TABLE_Y + 0.03, 0.1));
    const oats = new THREE.SphereGeometry(0.08, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); b.add(oats, M.sack, mtx(-0.75, TABLE_Y + 0.05, 0.1, 0, [1, 0.4, 1]));
    // a bolt of damask cloth on the left end
    const bolt = new THREE.CylinderGeometry(0.09, 0.09, 0.7, 16); bolt.rotateZ(Math.PI / 2); b.add(bolt, M.cloth, mtx(-1.0, TABLE_Y + 0.09, -0.25));
    b.build(G);
    card(G, windowHD("shopWin", "#cfe4ee"), 1.3, 1.8, [1.6, 1.85, -3.38]);
    card(G, chalkTex("milesBoard", [["MILES TODAY", "#f4f0e2", 120], ["10½", "#f3c545", 250], ["each mouse", "#cfe4ee", 340]]), 0.9, 0.68, [0.0, 2.05, -3.38]);
    card(G, chalkTex("sumsBoard", [["PER MOUSE", "#f4f0e2", 120], ["6 shillings", "#f3c545", 230], ["a year", "#cfe4ee", 330]]), 0.9, 0.68, [-1.3, 2.05, -3.38]);
    millA.root.position.set(0, TABLE_Y, 0.15); G.add(millA.root);
    millB.root.position.set(0.62, TABLE_Y, 0.05); millB.root.rotation.y = -0.25; G.add(millB.root);
  }
  // ===== street: a Dunfermline street (runs along -z), Hatton's shop on the left =====
  {
    const b = new Batch(), G = groups.street;
    flat(b, M.grass, 600, 600, 0, 0);
    const cob = new THREE.PlaneGeometry(9, 90); cob.rotateX(-Math.PI / 2); b.add(cob, M.cobble, mtx(0, 0.01, -30));
    const STY = [{ wall: "#e8dcc0", shutter: "#3f6fb5" }, { wall: "#d8c8a8", shutter: "#8c3b4a" }, { wall: "#eadfca", shutter: "#2f6a43" }, { wall: "#cbbca0", shutter: "#5a4a8a" }];
    let i = 0;
    for (const side of [-1, 1]) for (let z = 4; z > -60; z -= 8.5) {
      const w = 8, h = 5.4 + ((i * 7) % 3) * 0.8, x = side * 8.5, st = STY[i % 4];
      const fm = lamb({ map: facade(`st${i % 4}_${h}`, w, h, { ...st, door: true }) });
      const geo = new THREE.PlaneGeometry(w, h); b.add(geo, fm, mtx(x - side * 3.5, h / 2, z, side > 0 ? -Math.PI / 2 : Math.PI / 2));
      b.add(boxGeo(V(x - 3.48, 0, z - 4), V(x + 3.48, h - 0.02, z + 4)), lamb({ color: st.wall }));
      const roof = new THREE.CylinderGeometry(0.01, 5.2, 2.6, 4, 1, true); roof.rotateY(Math.PI / 4); b.add(roof, M.slate, mtx(x, h + 1.3, z, 0, [0.72, 1, 1.15]));
      i++;
    }
    // the abbey tower at the end of the street
    b.add(boxGeo(V(-3, 0, -78), V(3, 22, -72)), M.stone);
    const sp = new THREE.ConeGeometry(4.4, 12, 4); sp.rotateY(Math.PI / 4); b.add(sp, M.spire, mtx(0, 28, -75));
    b.build(G);
    card(G, chalkTex("threadsBoard", [["THREADS", "#f4f0e2", 120], ["100+", "#f3c545", 250], ["A DAY", "#cfe4ee", 340]]), 1.4, 1.05, [-4.95, 2.3, -1.2], Math.PI / 2);
    card(G, windowHD("hatWin", "#ffe6a8"), 1.2, 1.4, [-4.95, 1.6, 1.0], Math.PI / 2);
  }
  // ===== weaver: a weaver's shop with a big hand loom =====
  {
    const b = new Batch(), G = groups.weaver;
    flat(b, M.floor, 12, 12);
    b.add(boxGeo(V(-4, 0, -3.2), V(4, 3.2, -3.0)), M.wallW); b.add(boxGeo(V(-4.2, 0, -3.2), V(-4.0, 3.2, 3)), M.wallW);
    // loom: four posts, top beams, cloth beam with damask, warp threads
    for (const x of [-1.2, 1.2]) for (const z of [-1.6, -0.2]) b.add(boxGeo(V(x - 0.07, 0, z - 0.07), V(x + 0.07, 2.2, z + 0.07)), M.beam);
    for (const z of [-1.6, -0.2]) b.add(boxGeo(V(-1.27, 2.1, z - 0.08), V(1.27, 2.24, z + 0.08)), M.beam);
    b.add(boxGeo(V(-1.27, 2.1, -1.6), V(-1.13, 2.24, -0.2)), M.beam); b.add(boxGeo(V(1.13, 2.1, -1.6), V(1.27, 2.24, -0.2)), M.beam);
    const cb = new THREE.CylinderGeometry(0.1, 0.1, 2.3, 14); cb.rotateZ(Math.PI / 2); b.add(cb, M.cloth, mtx(0, 0.95, -0.15));
    const warp = new THREE.PlaneGeometry(2.2, 1.3); b.add(warp, M.cloth, mtx(0, 1.2, -0.9, 0, [1, 1, 1], -1.1));
    for (let k = 0; k < 18; k++) b.add(rod(V(-1.05 + k * 0.124, 1.0, -0.2), V(-1.05 + k * 0.124, 2.1, -1.55), 0.006, 4), M.white);
    b.add(boxGeo(V(-0.9, 0, 0.4), V(0.9, 0.5, 0.75)), M.dark);                                   // bench
    // bobbin rack: empty pegs on the wall
    b.add(boxGeo(V(1.8, 1.2, -3.0), V(3.4, 1.3, -2.85)), M.shelf);
    for (let k = 0; k < 7; k++) b.add(rod(V(1.9 + k * 0.22, 1.3, -2.92), V(1.9 + k * 0.22, 1.55, -2.92), 0.015, 6), M.shelf);
    b.build(G);
    card(G, windowHD("weaveWin", "#d8ecf2"), 1.4, 1.8, [-1.9, 1.8, -2.98]);
    millW.root.position.set(2.3, 0.82, -2.5); millW.root.visible = false; G.add(millW.root);
  }
  // ===== church: a huge empty church (nave along -z) =====
  const churchMills = new THREE.Group();
  {
    const b = new Batch(), G = groups.church;
    flat(b, M.stone, 30, 60, 0, -10);
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(s * 9 - 0.3, 0, -40), V(s * 9 + 0.3, 14, 12)), M.wallW);
      for (let z = 6; z > -38; z -= 7) b.add(boxGeo(V(s * 6 - 0.45, 0, z - 0.45), V(s * 6 + 0.45, 11, z + 0.45)), M.stone);
    }
    b.add(boxGeo(V(-9, 0, -40.5), V(9, 14, -39.9)), M.wallW);
    b.add(boxGeo(V(-9.5, 14, -41), V(9.5, 14.6, 12)), M.beam);
    b.build(G);
    for (const s of [-1, 1]) for (let z = 2.5; z > -36; z -= 7) card(G, archWinHD(), 2.0, 5.0, [s * 8.68, 7.0, z], -s * Math.PI / 2);
    card(G, archWinHD(), 3.2, 8.0, [0, 6.5, -39.85]);
    // the dream: rows of tables full of mouse mills + spectator benches
    const d = new Batch();
    for (let row = 0; row < 7; row++) for (const s of [-1, 1]) {
      const z = -2 - row * 4.8, x0 = s * 3.2;
      d.add(boxGeo(V(x0 - 2.2, 0.76, z - 0.5), V(x0 + 2.2, 0.82, z + 0.5)), M.table);
      for (const x of [x0 - 2.1, x0 + 2.1]) d.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.76, z + 0.04)), M.dark);
      for (let k = 0; k < 9; k++) { const t = new THREE.TorusGeometry(0.12, 0.012, 6, 20); d.add(t, M.beam, mtx(x0 - 1.9 + k * 0.475, 0.98, z)); d.add(boxGeo(V(-0.2, 0, -0.12), V(0.2, 0.025, 0.12)), M.dark, mtx(x0 - 1.9 + k * 0.475, 0.82, z)); }
    }
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) d.add(boxGeo(V(s * 7.4 - 0.9, 0, 3 - k * 9), V(s * 7.4 + 0.9, 0.48, 3.5 - k * 9)), M.pew);
    d.build(churchMills); G.add(churchMills);
  }
  // ===== cottage: Hatton's cottage, whale jawbones over the door =====
  {
    const b = new Batch(), G = groups.cottage;
    flat(b, M.grass, 600, 600, 0, 0);
    const path = new THREE.PlaneGeometry(1.6, 12); path.rotateX(-Math.PI / 2); b.add(path, M.cobble, mtx(0, 0.01, 4));
    b.add(boxGeo(V(-5, 0, -6), V(5, 3.2, -2)), M.rubble);
    const roof = new THREE.CylinderGeometry(0.01, 4.4, 2.4, 4, 1, true); roof.rotateY(Math.PI / 4); b.add(roof, M.slate, mtx(0, 4.4, -4, 0, [1.65, 1, 0.68]));
    b.add(boxGeo(V(-0.55, 0, -2.04), V(0.55, 2.1, -1.98)), M.door);
    b.add(boxGeo(V(-0.7, 2.1, -2.06), V(0.7, 2.22, -1.96)), M.beam);
    // the two jawbones: long curved white bones from each side of the path meeting in a point over the door
    for (const s of [-1, 1]) {
      const c = new THREE.CubicBezierCurve3(V(s * 1.35, 0, -1.4), V(s * 1.55, 2.2, -1.4), V(s * 0.9, 3.9, -1.4), V(s * 0.02, 4.3, -1.4));
      const tg = new THREE.TubeGeometry(c, 30, 0.15, 10, false); b.add(tg, M.bone);
      const knob = new THREE.SphereGeometry(0.22, 12, 8); b.add(knob, M.bone, mtx(s * 1.35, 0.1, -1.4, 0, [1, 0.6, 1]));
    }
    // a low wall + a few bushes
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 1.9, 0, 1.2), V(s * 7, 0.8, 1.6)), M.rubble);
    b.build(G);
    card(G, windowHD("cotWin", "#ffd27a"), 1.0, 0.9, [-2.6, 1.6, -1.97]); card(G, windowHD("cotWin", "#ffd27a"), 1.0, 0.9, [2.6, 1.6, -1.97]);
  }
  // ===== the board (posed by world.ts) + the halfpenny =====
  const board = makeBoard(); board.visible = false; root.add(board);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.003, 24), twoTone(new THREE.MeshPhongMaterial({ color: "#c77a3a", shininess: 70 })));
  coin.visible = false; root.add(coin);
  // ===== foreground framing props =====
  {
    const sp = new THREE.Group(), b = new Batch();
    const s = new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16); s.rotateZ(Math.PI / 2); b.add(s, M.white);
    for (const x of [-0.035, 0.035]) { const d = new THREE.CylinderGeometry(0.065, 0.065, 0.01, 16); d.rotateZ(Math.PI / 2); b.add(d, M.shelf, mtx(x, 0, 0)); }
    b.build(sp); fg.bobbin = sp; root.add(sp); sp.visible = false;
    const lamp = new THREE.Group(), lb = new Batch();
    lb.add(boxGeo(V(-0.25, 0, -0.25), V(0.25, 1.0, 0.25)), M.dark); lb.add(boxGeo(V(-0.3, 1.0, -0.3), V(0.3, 1.06, 0.3)), M.dark);
    lb.build(lamp); fg.barrel = lamp; root.add(lamp); lamp.visible = false;
  }
  return { groups, fg, millA, millB, millW, board, churchMills, coin };
};
