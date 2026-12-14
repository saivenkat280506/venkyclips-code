// The places of "The Inspector Who Praised a Repair Nobody Made", built procedurally in the planes style: Batch-merged
// pieces (one draw call per material), painted HD canvas textures (ctex + rng + jit from paint.ts), two-tone shading.
// No model kits, no ceilings (roof trusses only, built without shadows so the key light reaches the floor).
//   factory - 1904 motor works: plank floor, brick back wall with tall windows, the line track, MOTOR WORKS / 1904 boards
//   paint   - the paint shop at night: paint track, shelves of paint pots, hanging lamps, a clock, the REWIND board
//   bench   - fitting shop: workbench + bracket with the short bolt, pegboard of tools, the '2 NUTS' sign, magazine stand
//   class   - small schoolroom: blackboard, teacher's desk, the NAME: SAM sheet on a stand, pupils' desks
// Story props posed by world.ts: the cars (cars.ts), the pipe + second nut, the tick, the REWIND board.
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, rng, brick, planksHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, LINE_X, PAINT_X, BOLT, MAG, SHEET, REWIND } from "./story";
import { Car } from "./cars";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const unlit = (t: THREE.Texture, transparent = false) => new THREE.MeshBasicMaterial({ map: t, fog: false, transparent, alphaTest: transparent ? 0.3 : 0 });

// ---------------- painted textures ----------------
const plasterHD = (key: string, col: string, band?: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.05, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
  if (band) { g.fillStyle = band; g.fillRect(0, 380, 512, 132); for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, band, 0.08, 4, 0.1); g.fillRect(r() * 512, 380 + r() * 132, 8, 6); } }
});
const windowHD = (key: string, glass: string, frame: string) => ctex(key, 256, 512, (g) => {
  g.fillStyle = frame; g.fillRect(0, 0, 256, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, glass); gr.addColorStop(1, "#ffffff"); g.fillStyle = gr;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) g.fillRect(20 + x * 116, 20 + y * 122, 100, 106);
  g.fillStyle = "rgba(255,255,255,.5)"; for (let y = 0; y < 4; y++) g.fillRect(30, 30 + y * 122, 14, 80);
});
const boardHD = (key: string, w: number, h: number, bg: string, fg: string, lines: [string, number][], rim = "#241726") => ctex(key, w, h, (g) => {
  g.fillStyle = rim; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(14, 14, w - 28, h - 28);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  const tot = lines.reduce((a, [, s]) => a + s * 1.1, 0); let y = h / 2 - tot / 2;
  for (const [s, z] of lines) { g.font = `900 ${z}px 'Arial Black', Georgia, serif`; g.fillText(s, w / 2, y + z * 0.55, w - 50); y += z * 1.1; }
});
const rewindTex = () => ctex("rewindBoard", 1024, 384, (g) => {
  g.fillStyle = "#241726"; g.fillRect(0, 0, 1024, 384); g.fillStyle = "#fff4e0"; g.fillRect(16, 16, 992, 352);
  g.fillStyle = "#d8322a";
  for (const x of [70, 210]) { g.beginPath(); g.moveTo(x + 130, 80); g.lineTo(x, 192); g.lineTo(x + 130, 304); g.closePath(); g.fill(); }
  g.font = "900 170px 'Arial Black', sans-serif"; g.textBaseline = "middle"; g.fillText("REWIND", 370, 200, 610);
});
const sheetTex = (tick: boolean) => ctex("samSheet" + tick, 512, 680, (g) => {
  g.fillStyle = "#241726"; g.fillRect(0, 0, 512, 680); g.fillStyle = "#fbf6e8"; g.fillRect(10, 10, 492, 660);
  g.strokeStyle = "#9ab4d8"; g.lineWidth = 3; for (let y = 200; y < 660; y += 44) { g.beginPath(); g.moveTo(30, y); g.lineTo(482, y); g.stroke(); }
  g.fillStyle = "#241726"; g.font = "900 68px Georgia, serif"; g.textAlign = "left"; g.fillText("NAME: SAM", 30, 120, 330);
  g.fillStyle = "#3a4a8a"; g.font = "italic 700 46px Georgia, serif";
  ["2 + 2 = 5", "7 x 3 = 12", "10 - 4 = 2", "1904 = ???"].forEach((s, i) => g.fillText(s, 50, 260 + i * 88));
  g.strokeStyle = "#3a4a8a"; g.lineWidth = 5; g.beginPath(); for (let x = 60; x < 440; x += 18) g.lineTo(x, 610 + 14 * Math.sin(x / 9)); g.stroke();
  if (tick) { g.strokeStyle = "#d8322a"; g.lineWidth = 30; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(360, 70); g.lineTo(410, 130); g.lineTo(490, 20); g.stroke(); }
});
const magTex = () => ctex("magazine", 640, 860, (g, r) => {
  g.fillStyle = "#241726"; g.fillRect(0, 0, 640, 860); g.fillStyle = "#efe6cc"; g.fillRect(12, 12, 616, 836);
  for (let k = 0; k < 400; k++) { g.fillStyle = "rgba(150,120,70,.06)"; g.fillRect(r() * 640, r() * 860, 4, 4); }
  g.fillStyle = "#1f2f5a"; g.fillRect(12, 12, 616, 230);
  g.fillStyle = "#f6ecd2"; g.textAlign = "center"; g.font = "900 82px Georgia, serif"; g.fillText("AMERICAN", 320, 110); g.fillText("MACHINIST", 320, 205);
  g.fillStyle = "#c0302a"; g.fillRect(12, 242, 616, 74); g.fillStyle = "#fff4e0"; g.font = "900 54px Georgia, serif"; g.fillText("MAY 1904", 320, 298);
  // two engravings: a car with a big plate, a bolt with two nuts
  g.strokeStyle = "#241726"; g.lineWidth = 7; g.fillStyle = "#d8c8a0";
  g.fillRect(70, 470, 230, 80); g.strokeRect(70, 470, 230, 80); g.strokeRect(80, 400, 60, 70);
  for (const x of [110, 260]) { g.beginPath(); g.arc(x, 570, 40, 0, 7); g.stroke(); }
  g.fillStyle = "#fbf6e8"; g.fillRect(150, 488, 70, 46); g.strokeRect(150, 488, 70, 46); g.fillStyle = "#241726"; g.font = "900 36px Georgia, serif"; g.fillText("12", 185, 524);
  g.fillStyle = "#b8b8c0"; g.fillRect(445, 380, 30, 230); g.strokeRect(445, 380, 30, 230);
  for (const y of [430, 470]) { g.fillStyle = "#8a8a96"; g.fillRect(410, y, 100, 34); g.strokeRect(410, y, 100, 34); }
  g.fillStyle = "#3a3040"; for (let i = 0; i < 9; i++) g.fillRect(60, 660 + i * 20, 520 - (i % 3) * 60, 8);
});
const clockTex = () => ctex("clockFace", 256, 256, (g) => {
  g.fillStyle = "#241726"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = "#fbf4e2"; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill();
  g.fillStyle = "#241726"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(124 + Math.sin(a) * 92, 120 - Math.cos(a) * 92, 8, 14); }
  g.strokeStyle = "#241726"; g.lineCap = "round"; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 + 22); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 40); g.stroke();
});
const pegTex = () => ctex("pegboard", 512, 256, (g, r) => {
  g.fillStyle = "#b98a5a"; g.fillRect(0, 0, 512, 256); g.fillStyle = "rgba(60,40,30,.5)";
  for (let y = 12; y < 256; y += 24) for (let x = 12; x < 512; x += 24) g.fillRect(x, y, 4, 4);
  g.strokeStyle = "#241726"; g.lineWidth = 6;
  const tool = (x: number, c: string, h: number) => { g.fillStyle = c; g.fillRect(x, 40, 16, h); g.strokeRect(x, 40, 16, h); g.fillRect(x - 14, 30, 44, 26); g.strokeRect(x - 14, 30, 44, 26); };
  for (let i = 0; i < 7; i++) tool(30 + i * 68, ["#8a8a96", "#c0302a", "#8a8a96", "#2f6a9a", "#8a8a96", "#d9a441", "#8a8a96"][i], 110 + r() * 70);
});
const blackboardTex = () => ctex("blackboard", 1024, 512, (g) => {
  g.fillStyle = "#6a4a2a"; g.fillRect(0, 0, 1024, 512); g.fillStyle = "#2d4a3a"; g.fillRect(24, 24, 976, 464);
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "700 74px Georgia, serif"; g.fillText("Spelling test", 60, 120);
  g.font = "italic 56px Georgia, serif"; ["1. motor", "2. inspector", "3. bolt"].forEach((s, i) => g.fillText(s, 90, 220 + i * 80));
  g.fillText("A B C", 700, 400);
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  line: Car[]; pair: Car[]; pipe: THREE.Object3D; nut2: THREE.Object3D; tick: THREE.Mesh; rewind: THREE.Mesh; lamps: THREE.Mesh[]; clockHand: THREE.Object3D;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const floor = lamb({ map: rep(planksHD(), 6, 6) });
  const M = {
    floor, brick: lamb({ map: rep(brick(), 6, 3) }), beam: lamb({ color: "#6a4a32" }), iron: lamb({ color: "#4a4a58" }), rail: phong({ color: "#9aa0aa", specular: "#ffffff", shininess: 60 }),
    sleeper: lamb({ color: "#7a5a3a" }), wall2: lamb({ map: plasterHD("paintWall", "#d8c8a8", "#8a6a52") }), wood: lamb({ color: "#a8784a" }), woodDark: lamb({ color: "#6a4630" }),
    steel: phong({ color: "#a6acb8", specular: "#ffffff", shininess: 80 }), tyre: lamb({ color: "#2a2428" }), crate: lamb({ color: "#c49a5a" }),
    classWall: lamb({ map: plasterHD("classWall", "#e8dcc0", "#5a7a6a") }), red: lamb({ color: "#c0302a" }), teal: lamb({ color: "#1a8a86" }), cream: lamb({ color: "#efe2c4" }), ceil: lamb({ color: "#5a4636", side: THREE.DoubleSide }),
    pot: [lamb({ color: "#c0302a" }), lamb({ color: "#2f6a9a" }), lamb({ color: "#e0aa3c" }), lamb({ color: "#3a8a5a" })],
  };
  const win = unlit(windowHD("winDay", "#bfe0ff", "#5a4030")), winNight = unlit(windowHD("winNight", "#3a3c7a", "#3a2a2a"));
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const room = (b: Batch, w: number, d: number, h: number, wall: THREE.Material, back = -d) => {
    const fl = new THREE.PlaneGeometry(w * 2 + 10, d * 2 + 14); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor, mtx(0, 0, 3));
    b.add(boxGeo(V(-w, 0, back - 0.3), V(w, h, back), 2), wall);
    b.add(boxGeo(V(-w - 0.3, 0, back), V(-w, h, d), 2), wall); b.add(boxGeo(V(w, 0, back), V(w + 0.3, h, d), 2), wall);
    const c = new THREE.PlaneGeometry(w * 2 + 1, d - back + 1); c.rotateX(Math.PI / 2); ceil.push([c, (back + d) / 2, h + 0.4]);
  };
  const ceil: [THREE.BufferGeometry, number, number][] = [];
  const ceiling = (G: THREE.Group) => { const b = new Batch(); for (const [c, z, y] of ceil) b.add(c, M.ceil, mtx(0, y, z)); ceil.length = 0; b.build(G, false); };
  const track = (b: Batch, x0: number, x1: number) => {
    for (const z of [-0.62, 0.62]) b.add(boxGeo(V(x0, 0, z - 0.04), V(x1, 0.07, z + 0.04)), M.rail);
    for (let x = x0; x < x1; x += 0.6) b.add(boxGeo(V(x, 0, -0.85), V(x + 0.22, 0.04, 0.85)), M.sleeper);
  };
  const roofTruss = (G: THREE.Group, w: number, d: number, h: number, back: number) => {
    const b = new Batch();
    for (let z = back + 1; z < d; z += 3.5) { b.add(boxGeo(V(-w, h - 0.3, z - 0.12), V(w, h, z + 0.12)), M.beam); for (let x = -w; x < w; x += 2) b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), M.iron, mtx(x, h - 0.8, z, 0, [1, 1, 1], 0, 0.6)); }
    b.build(G, false);
  };
  const lamp = (G: THREE.Group, x: number, y: number, z: number, col: THREE.Color) => {
    const b = new Batch(); b.add(new THREE.CylinderGeometry(0.01, 0.01, 2, 6), M.iron, mtx(x, y + 1.15, z)); b.add(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), M.iron, mtx(x, y + 0.12, z)); b.build(G, false);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); m.layers.set(NOINK); G.add(m); lamps.push(m);
  };

  // ===== factory =====
  const line: Car[] = [];
  {
    const b = new Batch(), G = groups.factory;
    room(b, 14, 9, 7, M.brick, -5);
    for (let x = -12; x <= 12; x += 3.2) b.add(new THREE.PlaneGeometry(1.4, 2.8), win, mtx(x, 3.4, -4.99));
    for (let x = -13; x <= 13; x += 6.4) b.add(boxGeo(V(x - 0.18, 0, -4.9), V(x + 0.18, 7, -4.55)), M.beam);
    track(b, -14, 14);
    b.add(new THREE.PlaneGeometry(3.2, 0.9), unlit(boardHD("worksBoard", 1024, 288, "#1f2f5a", "#f6ecd2", [["MOTOR WORKS", 150]])), mtx(-4.6, 5.3, -4.68));
    b.add(new THREE.PlaneGeometry(1.5, 0.75), unlit(boardHD("yearBoard", 512, 256, "#c0302a", "#fff4e0", [["1904", 170]])), mtx(2.4, 5.2, -4.68));
    b.add(new THREE.PlaneGeometry(1.6, 0.6), unlit(boardHD("lineBoard", 640, 240, "#f6ecd2", "#241726", [["INSPECTION →", 96]])), mtx(8.2, 3.0, -4.68));
    // inspector's high desk at the end of the line, parts shelves, tyre stacks
    b.add(boxGeo(V(8.6, 1.05, 0.9), V(9.6, 1.12, 1.7)), M.woodDark, mtx(0, 0, 0)); for (const [x, z] of [[8.65, 0.95], [9.55, 0.95], [8.65, 1.65], [9.55, 1.65]]) b.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 1.05, z + 0.04)), M.woodDark);
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(-12, 0.5 + i * 0.7, -4.5), V(-7, 0.56 + i * 0.7, -3.8)), M.woodDark);
    for (let i = 0; i < 12; i++) b.add(boxGeo(V(-11.8 + i * 0.4, 0.56 + (i % 3) * 0.7, -4.4), V(-11.5 + i * 0.4, 0.86 + (i % 3) * 0.7, -3.9)), M.crate);
    for (const [x, z] of [[11, -3.5], [11.8, -3.0], [-12.5, 2.5]] as const) for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.36, 0.11, 8, 20).rotateX(Math.PI / 2), M.tyre, mtx(x, 0.11 + i * 0.22, z));
    b.build(G);
    roofTruss(G, 14, 9, 7, -5); ceiling(G);
    const cols = [{ body: "#6a3a8a", trim: "#d9a441" }, { body: "#2f6a5a", trim: "#d9a441" }, { body: "#d9a441", trim: "#6a3a2a" }, { body: "#b8322e", trim: "#d9a441" }, { body: "#b8322e", trim: "#d9a441" }, { body: "#2f4a8a", trim: "#d9a441" }];
    LINE_X.forEach((_, i) => line.push(new Car(G, cols[i])));
  }

  // ===== paint shop (night) =====
  const pair: Car[] = [];
  let clockHand: THREE.Object3D;
  {
    const b = new Batch(), G = groups.paint;
    room(b, 7, 8, 5.5, M.wall2, -4);
    for (const x of [-4.5, 4.5]) b.add(new THREE.PlaneGeometry(1.3, 2.4), winNight, mtx(x, 2.9, -3.99));
    track(b, -7, 7);
    // shelves of paint pots (back wall) + brushes
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(-6.5, 0.6 + i * 0.75, -3.95), V(-2.2, 0.66 + i * 0.75, -3.45)), M.woodDark);
    const r = rng(7);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), M.pot[(k + i) % 4], mtx(-6.3 + k * 0.48, 0.81 + i * 0.75, -3.7 + r() * 0.05));
    for (let i = 0; i < 3; i++) b.add(boxGeo(V(3.2, 0.6 + i * 0.75, -3.95), V(6.5, 0.66 + i * 0.75, -3.45)), M.woodDark);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), M.pot[(k + i + 1) % 4], mtx(3.45 + k * 0.52, 0.81 + i * 0.75, -3.7));
    // drips and a ladder, a work table with pots
    b.add(boxGeo(V(-5.6, 0.85, 1.6), V(-4.2, 0.92, 2.4)), M.wood); for (const [x, z] of [[-5.5, 1.7], [-4.3, 1.7], [-5.5, 2.3], [-4.3, 2.3]]) b.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.85, z + 0.04)), M.wood);
    for (let k = 0; k < 3; k++) b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12), M.pot[k], mtx(-5.3 + k * 0.4, 1.05, 2.0));
    b.build(G);
    roofTruss(G, 7, 8, 5.5, -4); ceiling(G);
    for (const x of [-3.2, 0, 3.2]) lamp(G, x, 3.6, 0.2, new THREE.Color(3.2, 2.4, 1.2));
    // clock (hand spins backwards on REWIND)
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), unlit(clockTex())); face.position.set(-1.9, 3.3, -3.68); face.layers.set(NOINK); G.add(face);
    const hg = new THREE.PlaneGeometry(0.04, 0.36); hg.translate(0, 0.16, 0); clockHand = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: "#c0302a" }));
    clockHand.position.set(-1.9, 3.3, -3.66); clockHand.layers.set(NOINK); G.add(clockHand);
    pair.push(new Car(G, { body: "#b8322e", trim: "#d9a441" }), new Car(G, { body: "#b8322e", trim: "#d9a441" }));
  }
  const rewind = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.98), unlit(rewindTex())); rewind.layers.set(NOINK);
  rewind.position.set(REWIND[0] - SET_AT.paint[0], REWIND[1], REWIND[2] - SET_AT.paint[2]); rewind.visible = false; groups.paint.add(rewind);

  // ===== bench (fitting shop) =====
  const pipe = new THREE.Group(), nut2 = new THREE.Group();
  {
    const b = new Batch(), G = groups.bench;
    room(b, 7, 8, 5, M.brick, -2.4);
    b.add(new THREE.PlaneGeometry(1.3, 2.2), win, mtx(-3.4, 2.8, -2.39)); b.add(new THREE.PlaneGeometry(1.3, 2.2), win, mtx(5.6, 2.8, -2.39));
    b.add(new THREE.PlaneGeometry(2.4, 1.2), lamb({ map: pegTex() }), mtx(-0.1, 2.05, -2.38));
    b.add(new THREE.PlaneGeometry(1.7, 0.72), unlit(boardHD("nutsBoard", 680, 288, "#c0302a", "#fff4e0", [["2 NUTS", 150]])), mtx(-0.05, 3.15, -2.36));
    // workbench
    b.add(boxGeo(V(-1.8, 0.86, -0.75), V(1.8, 0.98 - 0.0, 0.15)), M.wood);
    for (const x of [-1.7, 1.7]) for (const z of [-0.65, 0.05]) b.add(boxGeo(V(x - 0.06, 0, z - 0.06), V(x + 0.06, 0.86, z + 0.06)), M.woodDark);
    b.add(boxGeo(V(-1.8, 0.25, -0.7), V(1.8, 0.3, 0.1)), M.woodDark);
    // the bracket and the short bolt with its first nut (world BOLT = top of the bracket)
    const bx = BOLT[0] - SET_AT.bench[0], by = BOLT[1], bz = BOLT[2] - SET_AT.bench[2];
    b.add(boxGeo(V(bx - 0.16, 0.98, bz - 0.09), V(bx + 0.16, by, bz + 0.09)), M.iron);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 12), M.steel, mtx(bx, by + 0.035, bz));
    for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.02, 0.004, 4, 12).rotateX(Math.PI / 2), M.steel, mtx(bx, by + 0.03 + i * 0.008, bz));
    b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6), M.steel, mtx(bx, by + 0.015, bz));
    // loose bolts, nuts, a vise, an oil can
    for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8).rotateZ(Math.PI / 2), M.steel, mtx(-0.9 + i * 0.05, 1.0, 0.0 - i * 0.02, i * 0.3));
    for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 6), M.steel, mtx(-0.5 + (i % 3) * 0.09, 0.995, -0.45 + Math.floor(i / 3) * 0.09));
    b.add(boxGeo(V(-1.6, 0.98, -0.5), V(-1.3, 1.18, -0.3)), M.iron); b.add(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 12), M.red, mtx(1.4, 1.09, -0.5));
    // magazine stand
    const mx = MAG[0] - SET_AT.bench[0], my = MAG[1], mz = MAG[2] - SET_AT.bench[2];
    b.add(boxGeo(V(mx - 0.05, 0, mz - 0.12), V(mx + 0.05, my - 0.3, mz - 0.04)), M.woodDark); b.add(boxGeo(V(mx - 0.35, 0, mz - 0.3), V(mx + 0.35, 0.05, mz + 0.2)), M.woodDark);
    b.add(boxGeo(V(mx - 0.36, my - 0.42, mz - 0.04), V(mx + 0.36, my - 0.37, mz + 0.06)), M.woodDark);
    b.build(G);
    roofTruss(G, 7, 8, 5, -2.4); ceiling(G);
    const mag = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.83), unlit(magTex())); mag.position.set(mx, my, mz); mag.rotation.x = -0.12; mag.layers.set(NOINK); G.add(mag);
    // pipe + second nut (posed by world.ts around BOLT)
    const pb = new Batch(); pb.add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 6, 1, true), M.steel); pb.add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12, 1, true), M.iron); pb.build(pipe);
    const nb = new Batch(); nb.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6), M.steel); nb.build(nut2);
    G.add(pipe, nut2);
  }

  // ===== class =====
  let tick: THREE.Mesh;
  {
    const b = new Batch(), G = groups.class;
    room(b, 4, 6, 3.6, M.classWall, -2.4);
    b.add(new THREE.PlaneGeometry(3.0, 1.5), lamb({ map: blackboardTex() }), mtx(0.2, 2.1, -2.38));
    b.add(new THREE.PlaneGeometry(1.2, 1.6), win, mtx(-3.0, 2.0, -2.38));
    b.add(boxGeo(V(-1.3, 0.76, -0.95), V(0.9, 0.82, -0.25)), M.woodDark);
    b.add(boxGeo(V(-1.25, 0, -0.9), V(-1.15, 0.76, -0.3)), M.woodDark); b.add(boxGeo(V(0.75, 0, -0.9), V(0.85, 0.76, -0.3)), M.woodDark);
    for (let i = 0; i < 4; i++) b.add(boxGeo(V(-1.2, 0.82 + i * 0.05, -0.85), V(-0.75, 0.86 + i * 0.05, -0.5)), lamb({ color: ["#c0302a", "#2f6a9a", "#e0aa3c", "#3a8a5a"][i] }), mtx(0, 0, 0, i * 0.05));
    b.add(new THREE.SphereGeometry(0.07, 12, 8), M.red, mtx(-0.5, 0.89, -0.4)); // the apple
    const sx = SHEET[0] - SET_AT.class[0], sy = SHEET[1], sz = SHEET[2] - SET_AT.class[2];
    b.add(boxGeo(V(sx - 0.02, 0.82, sz - 0.08), V(sx + 0.02, sy - 0.25, sz - 0.04)), M.woodDark);
    for (const [x, z] of [[-1.6, 1.6], [1.8, 1.8], [-2.4, 0.6]] as const) { b.add(boxGeo(V(x - 0.4, 0.62, z - 0.3), V(x + 0.4, 0.68, z + 0.3)), M.wood); for (const dx of [-0.35, 0.35]) b.add(boxGeo(V(x + dx - 0.03, 0, z - 0.03), V(x + dx + 0.03, 0.62, z + 0.03)), M.woodDark); }
    b.build(G); ceiling(G);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.61), unlit(sheetTex(false))); sheet.position.set(sx, sy, sz); sheet.layers.set(NOINK); G.add(sheet);
    tick = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.61), unlit(sheetTex(true))); tick.position.set(sx, sy, sz + 0.002); tick.layers.set(NOINK); tick.visible = false; G.add(tick);
  }

  // ===== foreground framing props =====
  {
    const mk = (fill: (b: Batch) => void) => { const g = new THREE.Group(), b = new Batch(); fill(b); b.build(g); g.visible = false; root.add(g); return g; };
    fg.pots = mk((b) => { for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 14), M.pot[i % 4], mtx((i % 3) * 0.42, 0.2 + (i > 2 ? 0.4 : 0), (i % 2) * 0.3)); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), M.wood, mtx(0.4, 0.9, 0.1, 0, [1, 1, 1], 0, 0.4)); });
    fg.tyres = mk((b) => { for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.38, 0.12, 8, 20).rotateX(Math.PI / 2), M.tyre, mtx(0, 0.12 + i * 0.24, 0)); });
    fg.crate = mk((b) => { b.add(boxGeo(V(-0.5, 0, -0.35), V(0.5, 0.06, 0.35)), M.crate); for (const [x0, x1, z0, z1] of [[-0.5, 0.5, -0.35, -0.3], [-0.5, 0.5, 0.3, 0.35], [-0.5, -0.45, -0.35, 0.35], [0.45, 0.5, -0.35, 0.35]]) b.add(boxGeo(V(x0, 0, z0), V(x1, 0.55, z1)), M.crate);
      b.add(new THREE.PlaneGeometry(0.8, 0.3), unlit(boardHD("partsLabel", 400, 150, "#efe2c4", "#241726", [["PARTS", 96]])), mtx(0, 0.32, 0.36)); });
    fg.toolbox = mk((b) => { b.add(boxGeo(V(-0.22, 0, -0.1), V(0.22, 0.16, 0.1)), M.red); b.add(boxGeo(V(-0.1, 0.16, -0.01), V(0.1, 0.22, 0.01)), M.iron); });
    fg.books = mk((b) => { for (let i = 0; i < 6; i++) b.add(boxGeo(V(-0.3, i * 0.12, -0.2), V(0.3, 0.11 + i * 0.12, 0.2)), lamb({ color: ["#c0302a", "#2f6a9a", "#e0aa3c"][i % 3] }), mtx(0, 0, 0, i * 0.15)); });
  }

  return { groups, fg, line, pair, pipe, nut2, tick, rewind, lamps, clockHand: clockHand! };
};
