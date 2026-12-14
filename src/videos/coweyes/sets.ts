// The places of "Why He Painted Eyes on Cow Butts", built procedurally in the modhera look (soft 3-green / golden grass patches,
// three layered ridges, a distant ring of tree blobs, acacias with flat umbrella crowns, low tufts, rocks, bushes):
//   kraal   - a round cattle pen of crooked poles and thorn branches, dusty floor, two thatched rondavels outside
//   savanna - golden grass, bands of tall grass (lion country), acacias, a short fence that simply ends
//   field   - open grazing land, greener, scattered acacias
//   camp    - the researcher's tent, a folding table, the TALLY BOARD (live canvas) and the PLEASE SUBSCRIBE sign
// Batch-merged (one draw call per material per set), painted canvases, two-tone shading. No model kits.
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, PEN, TALL, BOARD, SIGN } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const KK = "#241726";
const hsh = (n: number) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- painted textures ----------------
/** ground in soft patches of three colours (no stick strokes) + tiny dabs */
const groundHD = (key: string, base: string, c3: [string, string, string]) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 40; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 80 + r() * 220, col = c3[i % 3];
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.35; g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y + oy, rad, rad * 0.8, 0, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 400; i++) { g.fillStyle = jit(r, c3[i % 3], 0.1, 6, 0.1); g.globalAlpha = 0.3; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 3 + r() * 5, 2 + r() * 3, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
});
const dirtHD = () => ctex("kraalDirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#b8916a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { g.fillStyle = jit(r, i % 2 ? "#a47c58" : "#cba47a", 0.08, 6, 0.1); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 20 + r() * 60, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,60,40" : "230,210,180"},.25)`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 4 + r() * 8, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
});
const thatchHD = () => ctex("thatch", 512, 512, (g, r) => {
  g.fillStyle = "#c9a45c"; g.fillRect(0, 0, 512, 512); g.lineCap = "round";
  for (let i = 0; i < 1600; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = jit(r, r() < 0.5 ? "#a8803e" : "#e0c27a", 0.1, 5, 0.1); g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 20 + r() * 20); g.stroke(); }
});
const mudHD = () => ctex("mudWall", 512, 512, (g, r) => {
  g.fillStyle = "#d8b48a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 200; i++) { g.fillStyle = jit(r, "#c49a6e", 0.1, 6, 0.1); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 30, 6 + r() * 14, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = "#8a5a36"; g.fillRect(0, 440, 512, 72);
});
const canvasHD = () => ctex("tentCanvas", 512, 512, (g, r) => {
  g.fillStyle = "#d9cfa8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = jit(r, "#c8bc92", 0.06, 4, 0.1); g.globalAlpha = 0.5; g.fillRect(r() * 512, r() * 512, 60 + r() * 80, 4); }
  g.globalAlpha = 1;
});
const signTex = () => ctex("subSign", 1024, 640, (g) => {
  g.fillStyle = "#f6ead0"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#7a4a22"; g.lineWidth = 36; g.strokeRect(18, 18, 988, 604);
  g.strokeStyle = "#e2402a"; g.lineWidth = 10; g.strokeRect(46, 46, 932, 548);
  g.font = "900 150px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  for (const [s, y] of [["PLEASE", 230], ["SUBSCRIBE", 410]] as [string, number][]) { g.lineWidth = 18; g.strokeStyle = KK; g.strokeText(s, 512, y, 900); g.fillStyle = "#e2402a"; g.fillText(s, 512, y, 900); }
});

// ---------------- the live tally board ----------------
export type Tally = { none: boolean; cross: boolean; eyes: boolean };
/** small cow-rump icon with its marking */
const rumpIcon = (g: CanvasRenderingContext2D, x: number, y: number, mark: "eyes" | "cross" | "none") => {
  g.save(); g.translate(x, y);
  g.fillStyle = "#a04e28"; g.lineWidth = 8; g.strokeStyle = KK; g.beginPath(); g.ellipse(0, 0, 70, 62, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, -62); g.quadraticCurveTo(6, 0, 0, 70); g.lineWidth = 7; g.stroke();
  if (mark === "eyes") for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 32, -6, 22, 15, 0, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(s * 30, -5, 9, 0, 7); g.fillStyle = "#000"; g.fill(); }
  if (mark === "cross") { g.lineWidth = 12; g.beginPath(); g.moveTo(-30, -30); g.lineTo(30, 30); g.moveTo(30, -30); g.lineTo(-30, 30); g.stroke(); }
  g.restore();
};
export const drawTally = (g: CanvasRenderingContext2D, s: Tally) => {
  const W = 1600, H = 1000;
  g.fillStyle = "#2c4a38"; g.fillRect(0, 0, W, H); // green chalkboard
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,.03)"; g.fillRect(hsh(i) * W, hsh(i + 9) * H, 200, 30); }
  g.strokeStyle = "#8a5a32"; g.lineWidth = 40; g.strokeRect(20, 20, W - 40, H - 40);
  g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = "900 92px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff4d8"; g.fillText("COWS KILLED", W / 2, 120);
  const rows: [string, "eyes" | "cross" | "none", boolean, string, string][] = [
    ["EYES", "eyes", s.eyes, "0", "683"], ["CROSS", "cross", s.cross, "4", "543"], ["NONE", "none", s.none, "15", "835"]];
  rows.forEach(([lab, mk, on, n, of], i) => {
    const y = 300 + i * 240;
    rumpIcon(g, 170, y, mk);
    g.textAlign = "left"; g.font = "900 80px 'Arial Black', Arial, sans-serif"; g.fillStyle = "#e8e2cc"; g.fillText(lab, 270, y);
    g.textAlign = "right";
    if (on) { g.font = "900 150px 'Arial Black', Arial, sans-serif"; g.fillStyle = mk === "eyes" ? "#7cf07a" : "#ff6a50"; g.fillText(n, 1010, y + 6);
      g.font = "900 84px 'Arial Black', Arial, sans-serif"; g.fillStyle = "#fff4d8"; g.fillText(`of ${of}`, 1500, y + 10); }
    else { g.font = "900 130px 'Arial Black', Arial, sans-serif"; g.fillStyle = "rgba(255,244,216,.45)"; g.fillText("?", 1010, y + 6); g.font = "900 84px 'Arial Black', Arial, sans-serif"; g.fillText(`of ${of}`, 1500, y + 10); }
  });
  for (let k = 0; k < 7; k++) { g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 5; g.beginPath(); g.moveTo(1080 + k * 18, 920); g.lineTo(1090 + k * 18, 970); g.stroke(); } // tally strokes
};

export type Sets = { groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>; sign: THREE.Object3D; tally: { g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
  fence: THREE.Object3D };

const cyl = (r0: number, r1: number, h: number, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n);

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const rep = (t: THREE.Texture, x: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, x); c.needsUpdate = true; return c; };
  const M = {
    gold: lamb({ map: rep(groundHD("savGround", "#c9b060", ["#b89a48", "#d8c478", "#9ea650"]), 160) }),
    green: lamb({ map: rep(groundHD("fieldGround", "#a8b45a", ["#8aa04a", "#c4c070", "#b8a458"]), 160) }),
    dirt: lamb({ map: rep(dirtHD(), 10) }),
    pole: lamb({ color: "#7a5a3c" }), pole2: lamb({ color: "#5e4430" }), thorn: lamb({ color: "#4a3626" }),
    thatch: lamb({ map: thatchHD() }), mud: lamb({ map: mudHD() }), door: lamb({ color: "#3a2a22" }),
    bark: lamb({ color: "#5a4636" }), crown: lamb({ color: "#5f7a34" }), crown2: lamb({ color: "#4a6a2c" }), crownL: lamb({ color: "#7c9440" }),
    tall: lamb({ color: "#d4b45c", side: THREE.DoubleSide }), tall2: lamb({ color: "#b8963e", side: THREE.DoubleSide }), tall3: lamb({ color: "#e4cc7a", side: THREE.DoubleSide }),
    tuft: lamb({ color: "#a8a04a" }), tuft2: lamb({ color: "#c8b45a" }), tuft3: lamb({ color: "#7e8c3c" }),
    rock: lamb({ color: "#a39a8c" }), rock2: lamb({ color: "#8b8478" }), bush: lamb({ color: "#5a7436" }), bush2: lamb({ color: "#6e8a3e" }),
    hill: new THREE.MeshBasicMaterial({ color: "#9cae9a" }), hill2: new THREE.MeshBasicMaterial({ color: "#aebca4" }), hill3: new THREE.MeshBasicMaterial({ color: "#86a08a" }),
    canopyD: new THREE.MeshBasicMaterial({ color: "#4a6236" }), canopyM: new THREE.MeshBasicMaterial({ color: "#5e7440" }), canopyL: new THREE.MeshBasicMaterial({ color: "#7c8a4c" }),
    canvas: lamb({ map: canvasHD() }), wood: lamb({ color: "#8a5a32" }), metal: lamb({ color: "#5a5e66" }), cloth: lamb({ color: "#3f6fb0" }), paper: lamb({ color: "#f4efe0" }),
    wire: lamb({ color: "#8a8a8a" }), fire: new THREE.MeshBasicMaterial({ color: "#ffb040" }),
  };
  const sphere = new THREE.SphereGeometry(1, 12, 8), rockG = new THREE.DodecahedronGeometry(1, 0);

  /** an acacia: a forked leaning trunk and a flat wide umbrella crown of blobs */
  const acacia = (b: Batch, x: number, z: number, h: number, seed: number) => {
    const lean = (hsh(seed) - 0.5) * 0.3, w = h * (1.0 + hsh(seed + 1) * 0.5);
    b.add(cyl(0.16 * h / 6, 0.1 * h / 6, h * 0.55, 7), M.bark, mtx(x, h * 0.27, z, 0, [1, 1, 1], 0, lean));
    for (const s of [-1, 1]) b.add(cyl(0.09 * h / 6, 0.05 * h / 6, h * 0.5, 6), M.bark, mtx(x + s * h * 0.12 + lean * h * 0.4, h * 0.7, z, 0, [1, 1, 1], 0, -s * 0.55));
    const cy = h * 0.92;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + seed, r = (i % 3 === 0 ? 0.2 : 0.42) * w, s = w * (0.22 + 0.06 * hsh(seed + i));
      b.add(sphere, i % 3 === 0 ? M.crown2 : i % 3 === 1 ? M.crown : M.crownL, mtx(x + Math.cos(a) * r + lean * h * 0.4, cy + 0.06 * h * hsh(i + seed), z + Math.sin(a) * r * 0.8, 0, [s * 1.4, s * 0.34, s * 1.2])); }
    b.add(sphere, M.crown2, mtx(x + lean * h * 0.4, cy - 0.05 * h, z, 0, [w * 0.42, w * 0.1, w * 0.36])); // darker inner core
  };
  /** tall grass clump: a fan of thin blades (NOINK batch) */
  const blade = (() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.025, 0, 0, 0.025, 0, 0, 0, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); return g; })();
  const clumpAt = (nb: Batch, x: number, z: number, h: number, i: number) => {
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, lean = (hsh(i * 7 + k) - 0.5) * 0.7, hh = h * (0.7 + 0.4 * hsh(i + k * 3));
      nb.add(blade, k % 3 === 0 ? M.tall2 : k % 3 === 1 ? M.tall : M.tall3, mtx(x + Math.cos(a) * 0.08, 0, z + Math.sin(a) * 0.08, a, [1.6, hh, 1], lean * 0.5, lean)); }
  };
  /** the shared landscape: ground, 3 ridges, a tree ring, acacias, tufts, rocks, bushes */
  const land = (G: THREE.Group, ground: THREE.Material, keep: (x: number, z: number) => boolean, nAc: number, seed: number) => {
    const b = new Batch(), nb = new Batch(), hb = new Batch();
    const pl = new THREE.PlaneGeometry(1400, 1400); pl.rotateX(-Math.PI / 2); b.add(pl, ground);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + 0.2 + seed, d = 260 + (i % 3) * 70, r = 60 + (i % 5) * 22;
      hb.add(new THREE.SphereGeometry(1, 20, 10), i % 2 ? M.hill : M.hill2, mtx(Math.cos(a) * d, -r * 0.2, Math.sin(a) * d, 0, [r * 1.8, r * 0.32, r])); }
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + 0.5 + seed, d = 150 + (i % 3) * 38, r = 26 + (i % 4) * 10;
      hb.add(new THREE.SphereGeometry(1, 16, 8), i % 2 ? M.hill3 : M.hill, mtx(Math.cos(a) * d, -r * 0.6, Math.sin(a) * d, 0, [r * 2, r * 0.7, r])); }
    for (let i = 0; i < 220; i++) { const a = i * 0.0286 + 0.3 * Math.sin(i * 1.7), d = 100 + ((i * 37) % 50), s = 3 + ((i * 53) % 5), j = i % 3;
      hb.add(new THREE.SphereGeometry(1, 8, 6), j === 0 ? M.canopyD : j === 1 ? M.canopyM : M.canopyL, mtx(Math.cos(a) * d, s * 1.1, Math.sin(a) * d, 0, [s * 1.8, s * 0.45, s * 1.5])); }
    for (let i = 0; i < nAc; i++) { const a = i * 2.39996 + seed, d = 16 + Math.sqrt(i) * 9, x = Math.cos(a) * d, z = Math.sin(a) * d - 10;
      if (!keep(x, z)) continue; acacia(b, x, z, 5 + 3 * hsh(i + seed), i); }
    for (let i = 0; i < 1600; i++) { const x = -45 + hsh(i * 3 + seed) * 90, z = -50 + hsh(i * 5 + seed) * 70;
      if (!keep(x, z)) continue; const s = 0.4 + hsh(i) * 0.6; nb.add(sphere, i % 3 === 0 ? M.tuft2 : i % 3 === 1 ? M.tuft : M.tuft3, mtx(x, 0.02, z, i, [s * 0.5, s * 0.2, s * 0.5])); }
    for (let p = 0; p < 30; p++) { const x = -40 + hsh(p * 11 + seed) * 80, z = -45 + hsh(p * 13 + seed) * 55; if (!keep(x, z)) continue;
      if (p % 2) { const rs = 0.3 + hsh(p) * 0.4; b.add(rockG, p % 4 === 1 ? M.rock : M.rock2, mtx(x, rs * 0.3, z, p, [rs * 1.3, rs * 0.7, rs])); }
      else for (let k = 0; k < 3; k++) b.add(sphere, k % 2 ? M.bush : M.bush2, mtx(x + (k - 1) * 0.3, 0.22 + 0.08 * k, z + (k % 2) * 0.25, k, [0.36 - 0.05 * k, 0.26, 0.32])); }
    hb.build(G, false);
    return { b, nb };
  };
  const finish = (G: THREE.Group, b: Batch, nb: Batch) => { b.build(G); const ng = new THREE.Group(); nb.build(ng, false); ng.traverse((o) => o.layers.set(NOINK)); G.add(ng); };

  // ===== kraal =====
  {
    const G = groups.kraal, inPen = (x: number, z: number) => Math.hypot(x - PEN.x, z - PEN.z) < PEN.r + 1.5;
    const { b, nb } = land(G, M.gold, (x, z) => !inPen(x, z) && !(Math.abs(x) < 5 && z > 0) , 30, 0.4);
    const floor = new THREE.CircleGeometry(PEN.r + 0.6, 48); floor.rotateX(-Math.PI / 2); b.add(floor, M.dirt, mtx(PEN.x, 0.012, PEN.z));
    for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, h = 1.5 + hsh(i) * 0.6, x = PEN.x + Math.cos(a) * PEN.r, z = PEN.z + Math.sin(a) * PEN.r;
      if (z > PEN.z + PEN.r - 0.8 && Math.abs(x) < 1.6) continue; // the gate gap behind the cameras
      b.add(cyl(0.07, 0.05, h, 6), i % 3 ? M.pole : M.pole2, mtx(x, h / 2, z, 0, [1, 1, 1], (hsh(i + 3) - 0.5) * 0.12, (hsh(i + 5) - 0.5) * 0.12));
      if (i % 2 === 0) for (let k = 0; k < 3; k++) b.add(cyl(0.025, 0.015, 1.6, 4), M.thorn, mtx(x, 0.5 + k * 0.38, z, a + Math.PI / 2 + (hsh(i * 3 + k) - 0.5), [1, 1, 1], 0, Math.PI / 2 + (hsh(i + k) - 0.5) * 0.6)); }
    for (const y of [0.6, 1.2]) { const tor = new THREE.TorusGeometry(PEN.r, 0.035, 5, 96); tor.rotateX(Math.PI / 2); b.add(tor, M.pole2, mtx(PEN.x, y, PEN.z)); }
    for (const [x, z, s] of [[-16, -14, 1], [17, -18, 1.15], [-9, -24, 0.9]] as [number, number, number][]) {
      b.add(cyl(2.4 * s, 2.4 * s, 2.2 * s, 20), M.mud, mtx(x, 1.1 * s, z));
      b.add(new THREE.ConeGeometry(3.1 * s, 2.4 * s, 20), M.thatch, mtx(x, 2.2 * s + 1.1 * s, z));
      b.add(new THREE.BoxGeometry(0.9 * s, 1.6 * s, 0.1), M.door, mtx(x, 0.8 * s, z + 2.38 * s)); }
    // a small fire ring for the night shot
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add(rockG, M.rock2, mtx(3.6 + Math.cos(a) * 0.45, 0.1, 1.2 + Math.sin(a) * 0.45, i, [0.16, 0.12, 0.16])); }
    for (let i = 0; i < 4; i++) b.add(cyl(0.05, 0.05, 0.7, 5), M.pole2, mtx(3.6, 0.12, 1.2, i * 0.8, [1, 1, 1], 0, Math.PI / 2 - 0.2));
    finish(G, b, nb);
  }
  // ===== savanna =====
  const fence = new THREE.Group();
  {
    const G = groups.savanna, inTall = (x: number, z: number) => TALL.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
    const { b, nb } = land(G, M.gold, (x, z) => !inTall(x, z) && z < 0 && !(x > -3 && x < 9 && z > -6) && !(x > 25 && x < 40 && z > -16), 40, 1.3);
    let n = 0;
    for (const [x0, x1, z0, z1] of TALL) for (let x = x0; x < x1; x += 0.55) for (let z = z0; z < z1; z += 0.55) {
      const jx = (hsh(n * 3) - 0.5) * 0.5, jz = (hsh(n * 7) - 0.5) * 0.5, far = z < -26 ? 1 : 0;
      if (far && n % 3) { n++; continue; }
      clumpAt(nb, x + jx, z + jz, (x0 >= -12 && x0 !== -60 ? 0.45 : 0.85) + (x0 >= -12 && x0 !== -60 ? 0.15 : 0.5) * hsh(n * 11), n); n++; }
    for (let i = 0; i < 6; i++) acacia(b, [-18, 14, 46, -30, 22, 52][i], [-20, -26, -14, -34, -46, -30][i], 6 + i % 3, i * 5);
    finish(G, b, nb);
    // the fence that just ends (line 5)
    const fb = new Batch();
    for (let x = -26; x <= 2; x += 2) fb.add(cyl(0.07, 0.06, 1.4, 6), M.pole, mtx(x, 0.7, 4.0, 0, [1, 1, 1], 0, (hsh(x) - 0.5) * 0.1));
    for (const y of [0.55, 0.95, 1.3]) { const w = cyl(0.012, 0.012, 28, 4); w.rotateZ(Math.PI / 2); fb.add(w, M.wire, mtx(-12, y, 4.0)); }
    fb.build(fence); fence.visible = false; G.add(fence);
  }
  // ===== field =====
  {
    const G = groups.field;
    const { b, nb } = land(G, M.green, (x, z) => !(Math.abs(x) < 4 && z > -6) && !(x > 24 && x < 38 && z > -10) && !(Math.abs(x) < 6 && z > -40 && z < -8 && false), 34, 2.2);
    for (let i = 0; i < 5; i++) acacia(b, [-12, 14, 40, 22, -26][i], [-12, -30, -22, -8, -40][i], 6 + (i % 3), i * 7 + 3);
    finish(G, b, nb);
  }
  // ===== camp =====
  let tally: Sets["tally"];
  {
    const G = groups.camp;
    const { b, nb } = land(G, M.gold, (x, z) => !(Math.abs(x) < 9 && z > -10), 30, 3.1);
    acacia(b, 5.5, -9, 7, 11); acacia(b, -9, -13, 6, 12);
    // tent: a ridge tent (two sloping panels + gable ends)
    const tx = -5.4, tz = -5.5;
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(2.6, 0.04, 3.4), M.canvas, mtx(tx + s * 0.9, 1.0, tz, 0, [1, 1, 1], 0, s * 0.75));
    { const sh = new THREE.Shape([new THREE.Vector2(-1.9, 0), new THREE.Vector2(1.9, 0), new THREE.Vector2(0, 1.9)]); const eg = new THREE.ShapeGeometry(sh); b.add(eg, M.canvas, mtx(tx, 0, tz - 1.7)); b.add(eg, M.door, mtx(tx, 0, tz + 1.69, 0, [0.6, 0.85, 1])); b.add(eg, M.canvas, mtx(tx, 0, tz + 1.7, Math.PI)); }
    // folding table + papers + a mug
    b.add(new THREE.BoxGeometry(1.4, 0.06, 0.8), M.wood, mtx(2.6, 0.78, -0.6));
    for (const [x, z] of [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]]) b.add(cyl(0.025, 0.025, 0.78, 5), M.metal, mtx(2.6 + x, 0.39, -0.6 + z));
    b.add(new THREE.BoxGeometry(0.4, 0.02, 0.3), M.paper, mtx(2.4, 0.82, -0.55, 0.2)); b.add(cyl(0.05, 0.05, 0.1, 10), M.cloth, mtx(2.95, 0.86, -0.4));
    // the tally board on two legs (its face is a live canvas)
    const bx = BOARD[0] - SET_AT.camp[0], bz = BOARD[2] - SET_AT.camp[2], by = BOARD[1];
    b.add(new THREE.BoxGeometry(3.5, 2.2, 0.08), M.wood, mtx(bx, by, bz - 0.05));
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.12, by + 1.1, 0.12), M.wood, mtx(bx + s * 1.6, (by + 1.1) / 2, bz - 0.12));
    finish(G, b, nb);
    const cv = document.createElement("canvas"); cv.width = 1600; cv.height = 1000;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 2.1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.02, 1.0, 0.96) }));
    face.position.set(bx, by, bz); face.layers.set(NOINK); G.add(face);
    tally = { g: cv.getContext("2d")!, tex, key: "" };
  }
  // ===== foreground + story props (positioned by world.ts) =====
  const fg: Record<string, THREE.Object3D> = {};
  { const nb = new Batch(), o = new THREE.Group(); for (let i = 0; i < 26; i++) clumpAt(nb, (hsh(i) - 0.5) * 2.4, (hsh(i + 50) - 0.5) * 0.8, 1.2 + hsh(i + 9) * 0.5, i); nb.build(o, false); o.traverse((c) => c.layers.set(NOINK)); o.visible = false; root.add(o); fg.tallgrass = o; }
  { const fb = new Batch(), o = new THREE.Group(); for (let k = 0; k < 6; k++) fb.add(sphere, k % 2 ? M.bush : M.bush2, mtx((k - 2.5) * 0.35, 0.45 + (k % 2) * 0.2, (k % 3) * 0.2, 0, [0.55, 0.5, 0.5])); fb.build(o); o.visible = false; root.add(o); fg.bush = o; }
  { const fb = new Batch(), o = new THREE.Group(); fb.add(new THREE.BoxGeometry(0.7, 0.5, 0.5), M.wood, mtx(0, 0.25, 0)); fb.add(new THREE.BoxGeometry(0.5, 0.4, 0.4), M.wood, mtx(0.1, 0.7, 0, 0.3)); fb.build(o); o.visible = false; root.add(o); fg.crate = o; }
  // PLEASE SUBSCRIBE sign on a post (the hold); pivots at its foot so it can fall over
  const sign = new THREE.Group();
  { const bb = new Batch(); bb.add(new THREE.BoxGeometry(1.5, 0.95, 0.06), M.wood, mtx(0, 1.5, -0.02)); bb.add(new THREE.BoxGeometry(0.1, 1.3, 0.1), M.wood, mtx(0, 0.65, -0.08)); bb.build(sign);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.9), new THREE.MeshBasicMaterial({ map: signTex() })); f.position.set(0, 1.5, 0.015); f.layers.set(NOINK); sign.add(f); }
  sign.position.set(...SIGN); sign.visible = false; root.add(sign);
  void M.fire;
  return { groups, fg, sign, tally: tally!, fence };
};
