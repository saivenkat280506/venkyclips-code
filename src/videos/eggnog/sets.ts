// The places of "The Eggnog That Started a Riot at West Point", built procedurally (Batch-merged pieces, painted canvas textures,
// two-tone shading). No model kits.
//   hall  - the North Barracks room by lamplight: plank floor, whitewashed stone walls, ceiling beams; the punch table with a white
//           cloth and red runner, the giant pewter eggnog bowl (froth surface, ladle), candles, mugs and jugs (posed by world.ts);
//           the stone fireplace with its fire (back wall right), the open door to the dark corridor (back wall left, a wreath),
//           two small-paned windows on the right wall over the snowy night (one pane gets smashed), wall oil lamps, three bunks
//           and a musket rack on the left wall, a garland with red bows, a wall clock (hands posed by world.ts), chairs
//   river - the Hudson by night: the West Point bank (snow, rocks, pines, the cliffs) with the stone North Barracks (lit windows,
//           door, NO SPIRITS notice, the climbing window and a barrel), the boat landing with its lantern; the river; the far bank
//           with the tavern (lit windows, TAVERN sign, chimney) and its jetty; moon and stars (world.ts)
//   court - the court-martial room by day: plank floor, plaster walls with a wainscot, tall windows, the long table with green
//           baize, papers, inkwell and candlesticks, a flag, a portrait; the door on the right wall to a dim corridor
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, stoneHD, planksHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, TABLE_Y, BOWL_R, BOWL_Y, NOG_Y, HALL, DOOR_X, FIRE_X, WIN_Z, WIN_Y0, WIN_Y1, BANK, WEST_X, EAST_X, CT_TABLE_Y, CT_DOOR_Z, CT_X1 } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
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
const rect = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  return g;
};
/** a gabled roof (ridge along x) over a box x0..x1, z0..z1 from eave height y, rise h, overhang o */
const gable = (b: Batch, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, h: number, o: number, snow?: THREE.Material) => {
  const zc = (z0 + z1) / 2, hw = (z1 - z0) / 2 + o, L = x1 - x0 + 2 * o, sl = Math.hypot(hw, h), a = Math.atan2(h, hw);
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(L, 0.22, sl); g.rotateX(s * a); g.translate((x0 + x1) / 2, y + h / 2, zc + (s * hw) / 2);
    b.add(g, snow ?? m);
  }
  const tri = new THREE.Shape([new THREE.Vector2(-hw + o, 0), new THREE.Vector2(hw - o, 0), new THREE.Vector2(0, h)]);
  for (const x of [x0, x1]) { const g = new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - 0.1, y, zc); b.add(g, m); }
};

// ---------------- painted textures ----------------
const whitewashHD = () => ctex("hallWhitewash", 1024, 1024, (g, r) => {
  g.fillStyle = "#b8ab98"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) { let x = (y / 128) % 2 ? -100 : 0;
    while (x < 1024) { const w = 200 + r() * 140; g.fillStyle = jit(r, "#e8dfcc", 0.05, 4, 0.1); g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, 116, 18); g.fill();
      g.fillStyle = "rgba(255,255,250,.3)"; g.fillRect(x + 14, y + 8, w - 28, 6); x += w; } }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(150,130,100,.12)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 40 + r() * 90, 30 + r() * 60, 0, 0, 7); g.fill(); }
});
const plasterHD = () => ctex("courtPlaster", 512, 512, (g, r) => {
  g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 90; k++) { g.fillStyle = jit(r, "#ddd2b8", 0.05, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 20 + r() * 40, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
});
const snowHD = () => ctex("snowHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e8eef8"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 260; k++) { g.fillStyle = jit(r, k % 3 ? "#dfe6f4" : "#f6f8fc", 0.04, 6, 0.1); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 30 + r() * 90, 10 + r() * 30, (r() - 0.5) * 0.4, 0, 7); g.fill(); }
  for (let k = 0; k < 140; k++) { g.strokeStyle = "rgba(160,176,214,.45)"; g.lineWidth = 3; const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 8, x + 60 + r() * 40, y); g.stroke(); }
  for (let k = 0; k < 400; k++) { g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1.5 + r() * 2.5, 0, 7); g.fill(); }
});
const rockHD = () => ctex("cliffRock", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a5866"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 120; k++) { const x = r() * 1024, y = r() * 1024, w = 80 + r() * 160, h = 40 + r() * 90; g.fillStyle = jit(r, "#78768a", 0.12, 6, 0.15); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h * 0.2); g.lineTo(x + w * 0.9, y + h); g.lineTo(x - w * 0.1, y + h * 0.8); g.closePath(); g.fill();
    g.strokeStyle = "rgba(30,28,40,.5)"; g.lineWidth = 4; g.stroke(); g.fillStyle = "rgba(236,242,252,.85)"; g.fillRect(x, y - 4, w * 0.8, 9); }
});
const clothHD = () => ctex("tableCloth", 512, 512, (g, r) => {
  g.fillStyle = "#f2eee4"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 30; k++) { g.strokeStyle = "rgba(180,170,150,.25)"; g.lineWidth = 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y); g.stroke(); }
});
const baizeHD = () => ctex("baize", 256, 256, (g, r) => { g.fillStyle = "#2e6a44"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 400; k++) { g.fillStyle = jit(r, "#2e6a44", 0.12, 4, 0.1); g.fillRect(r() * 256, r() * 256, 3, 3); } });
const clapHD = () => ctex("clapboard", 512, 512, (g, r) => {
  g.fillStyle = "#3a2418"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 42) { g.fillStyle = jit(r, "#8a5a3a", 0.08, 5, 0.12); g.fillRect(0, y, 512, 36); g.fillStyle = "rgba(255,230,200,.2)"; g.fillRect(0, y, 512, 4); }
});
/** the nog surface: cream with froth islands and nutmeg specks */
const nogHD = () => ctex("nogSurface", 512, 512, (g, r) => {
  g.fillStyle = "#f2deaa"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 70; k++) { g.fillStyle = jit(r, "#fff8e4", 0.03, 4, 0.1); g.beginPath(); g.ellipse(r() * 512, r() * 512, 14 + r() * 40, 10 + r() * 26, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 60; k++) { g.strokeStyle = "rgba(200,160,90,.5)"; g.lineWidth = 3; g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 14, 0, 4); g.stroke(); }
  for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.6 ? "#8a4a1e" : "#5a2e12"; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 2.5, 0, 7); g.fill(); }
});
const signTex = (key: string, w: number, h: number, bg: string, lines: [string, number, string][]) => ctex(key, w, h, (g, r) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 30; k++) { g.strokeStyle = "rgba(120,90,50,.25)"; g.lineWidth = 2; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 8); g.stroke(); }
  g.strokeStyle = "#241726"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [txt, y, f] of lines) { g.font = f; g.fillStyle = "#241726"; g.fillText(txt, w / 2, y); }
});
/** night window glass: deep blue with snow falling outside and a glint; broken = a jagged hole and a few shards left */
export const paneTex = (broken: boolean) => ctex(broken ? "paneBroken" : "pane", 256, 256, (g, r) => {
  g.fillStyle = "rgba(60,90,150,0.55)"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(220,235,255,.75)"; g.lineWidth = 10; g.beginPath(); g.moveTo(40, 230); g.lineTo(200, 30); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(90, 240); g.lineTo(240, 60); g.stroke();
  if (broken) {
    g.globalCompositeOperation = "destination-out"; g.beginPath(); const n = 14;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = (i % 2 ? 60 : 118) + r() * 20; const x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill(); g.globalCompositeOperation = "source-over";
    g.strokeStyle = "rgba(240,250,255,.95)"; g.lineWidth = 4; g.stroke();
  }
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  /** hall: the bowl group (bowl, nog surface, ladle) for tipping, the hit pane (intact / broken), clock hands, jugs + mugs on the
   *  table, the chairs (upright / knocked over), the fire flames */
  bowl: THREE.Group; paneOk: THREE.Mesh; paneBroken: THREE.Mesh; clock: { h: THREE.Object3D; m: THREE.Object3D }; tableJugs: THREE.Group;
  chairs: THREE.Group; wreck: THREE.Group; flames: THREE.Mesh[];
  /** river: chimney tops (for smoke), the lantern flames */
  chimneys: V3[]; lamps: THREE.Mesh[];
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [], flames: THREE.Mesh[] = [], chimneys: V3[] = [];
  const planks = planksHD();
  const M = {
    floor: lamb({ map: rep(planks, 1, 1), color: "#a8826a" }),
    wash: lamb({ map: rep(whitewashHD(), 1, 1) }),
    granite: lamb({ map: stoneHD("barrackStone", ["#9a96a2", "#8e8a98", "#a4a0ac", "#86828e"], "#5a5664") }),
    hearth: lamb({ map: stoneHD("hearthStone", ["#8a7a6a", "#9a8876", "#7a6c5e", "#a49280"], "#4a3e34") }),
    beam: lamb({ color: "#5a3a26" }), wood: lamb({ color: "#8a5a36" }), woodDark: lamb({ color: "#4a2e1e" }), woodLight: lamb({ color: "#b8865a" }),
    cloth: lamb({ map: clothHD() }), runner: lamb({ color: "#b8282e" }),
    pewter: phong({ color: "#b8bcc8", shininess: 60, specular: "#ffffff" }), pewterDark: phong({ color: "#8a8e9a", shininess: 40 }),
    nog: new THREE.MeshLambertMaterial({ map: nogHD(), emissive: "#3a2a10" }), froth: new THREE.MeshLambertMaterial({ color: "#fff6e0", emissive: "#6a5a40" }),
    jug: lamb({ color: "#e8dcc0" }), jugTop: lamb({ color: "#8a5a32" }),
    iron: phong({ color: "#3a3a44", shininess: 30 }), blanket: lamb({ color: "#6a6e7e" }), pillow: lamb({ color: "#f0ece0" }),
    garland: lamb({ color: "#2e6a3a" }), bow: lamb({ color: "#d8282e" }), brass: phong({ color: "#e0b040", shininess: 70, specular: "#fff2c0" }),
    snow: lamb({ map: rep(snowHD(), 1, 1), color: "#ffffff" }), snowFlat: lamb({ color: "#eef2fa" }),
    rock: lamb({ map: rockHD() }), pine: lamb({ color: "#244a3a" }), pineDark: lamb({ color: "#1a3a2e" }),
    roof: lamb({ color: "#4a4a5a" }), clap: lamb({ map: clapHD() }),
    plaster: lamb({ map: rep(plasterHD(), 1, 1) }), wainscot: lamb({ color: "#7a5236" }), baize: lamb({ map: baizeHD() }),
    paper: lamb({ color: "#f4eedc" }), black: lamb({ color: "#1c1a22" }), blueCoat: lamb({ color: "#2c4a8c" }),
    dark: new THREE.MeshBasicMaterial({ color: "#0c0a12" }),
  };
  M.floor.map!.repeat.set(0.5, 0.5);
  const winGlow = glow(2.2, 1.45, 0.62), winDim = glow(1.1, 0.62, 0.3), flameM = glow(3.4, 2.0, 0.7), nightOut = glow(0.1, 0.14, 0.3), dayOut = glow(1.6, 1.7, 1.8);
  const flameMesh = (p: THREE.Object3D, x: number, y: number, z: number, s = 1, list = lamps) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035 * s, 10, 8), flameM); f.scale.set(1, 1.9, 1); f.position.set(x, y, z); f.layers.set(NOINK); p.add(f); list.push(f); return f;
  };
  const jugGeo = (() => { const pts = [[0, 0], [0.11, 0.0], [0.15, 0.08], [0.16, 0.18], [0.13, 0.27], [0.06, 0.31], [0.045, 0.36], [0.055, 0.38], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(pts, 16); })();
  const mugGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.13, 12);
  const jug = (b: Batch, x: number, y: number, z: number, s = 1, ry = 0) => { b.add(jugGeo, M.jug, mtx(x, y, z, ry, [s, s, s])); b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16), M.jugTop, mtx(x, y + 0.22 * s, z, 0, [s, s, s])); b.add(new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI), M.jugTop, mtx(x + 0.13 * s, y + 0.28 * s, z, ry, [s, s, s], 0, -1.2)); };

  // ===================== hall =====================
  {
    const H = groups.hall, b = new Batch(), { x0, x1, z0, z1, h } = HALL, T = 0.4;
    b.add(rect(x0, x1, z0, z1, 0, 4), M.floor);
    // walls with holes (door in the back wall, windows in the right wall)
    b.add(bx(x0 - T, 0, z0 - T, DOOR_X - 0.65, h, z0, 3), M.wash); b.add(bx(DOOR_X + 0.65, 0, z0 - T, x1 + T, h, z0, 3), M.wash); b.add(bx(DOOR_X - 0.65, 2.35, z0 - T, DOOR_X + 0.65, h, z0, 3), M.wash);
    b.add(bx(x0 - T, 0, z0, x0, h, z1, 3), M.wash); b.add(bx(x0 - T, 0, z1, x1 + T, h, z1 + T, 3), M.wash);
    { const zs = [z0, WIN_Z[0] - 0.65, WIN_Z[0] + 0.65, WIN_Z[1] - 0.65, WIN_Z[1] + 0.65, z1];
      for (let i = 0; i < zs.length - 1; i += 2) b.add(bx(x1, 0, zs[i], x1 + T, h, zs[i + 1], 3), M.wash);
      for (const wz of WIN_Z) { b.add(bx(x1, 0, wz - 0.65, x1 + T, WIN_Y0, wz + 0.65, 3), M.wash); b.add(bx(x1, WIN_Y1, wz - 0.65, x1 + T, h, wz + 0.65, 3), M.wash);
        // frame, sill, mullions; the night outside
        b.add(bx(x1 - 0.1, WIN_Y0 - 0.08, wz - 0.75, x1 + 0.05, WIN_Y0, wz + 0.75), M.woodLight);
        for (const dz of [-0.62, 0, 0.62]) b.add(bx(x1 + 0.12, WIN_Y0, wz + dz - 0.035, x1 + 0.2, WIN_Y1, wz + dz + 0.035), M.woodLight);
        for (const y of [WIN_Y0, WIN_Y0 + 0.5, WIN_Y0 + 1.0, WIN_Y1 - 0.04]) b.add(bx(x1 + 0.12, y - 0.03, wz - 0.62, x1 + 0.2, y + 0.04, wz + 0.62), M.woodLight);
        const out = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), nightOut); out.position.set(x1 + 1.6, 1.8, wz); out.rotation.y = -Math.PI / 2; out.layers.set(NOINK); H.add(out);
        for (let k = 0; k < 2; k++) { const s2 = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), M.snowFlat); s2.scale.set(0.8, 0.5, 1.2); s2.position.set(x1 + 1.0, 0.85 + k * 0.1, wz - 0.4 + k * 0.8); H.add(s2); } } }
    // window panes (glass, alpha): every pane of both windows; the lower middle pane of window 0 swaps to broken
    const glass = (broken: boolean) => new THREE.MeshBasicMaterial({ map: paneTex(broken), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    let paneOk!: THREE.Mesh, paneBroken!: THREE.Mesh;
    for (const [wi, wz] of WIN_Z.entries()) for (const dz of [-0.31, 0.31]) for (const r0 of [0, 1, 2]) {
      const y = WIN_Y0 + 0.25 + r0 * 0.5, hit = wi === 0 && dz < 0 && r0 === 1;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.46), glass(false)); m.position.set(x1 + 0.16, y, wz + dz); m.rotation.y = -Math.PI / 2; m.layers.set(NOINK); H.add(m);
      if (hit) { paneOk = m; paneBroken = new THREE.Mesh(m.geometry, glass(true)); paneBroken.position.copy(m.position); paneBroken.rotation.copy(m.rotation); paneBroken.layers.set(NOINK); paneBroken.visible = false; H.add(paneBroken); }
    }
    // ceiling + beams
    { const c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshLambertMaterial({ map: rep(planks, 3, 3), color: "#8a6a50", emissive: "#4a2e1e" })); c.rotation.x = Math.PI / 2; c.position.set(0, h, 0); H.add(c);
      for (let x = x0 + 1; x < x1; x += 2.2) b.add(bx(x - 0.14, h - 0.3, z0, x + 0.14, h, z1), M.beam); }
    // door: frame, the open leaf, the corridor beyond (dark), a wreath
    b.add(bx(DOOR_X - 0.75, 0, z0 - 0.02, DOOR_X - 0.62, 2.45, z0 + 0.08), M.woodDark); b.add(bx(DOOR_X + 0.62, 0, z0 - 0.02, DOOR_X + 0.75, 2.45, z0 + 0.08), M.woodDark); b.add(bx(DOOR_X - 0.75, 2.35, z0 - 0.02, DOOR_X + 0.75, 2.5, z0 + 0.08), M.woodDark);
    b.add(bx(0, 0, 0, 0.06, 2.3, 1.2), M.wood, mtx(DOOR_X - 0.6, 0, z0 + 0.02, -0.9));
    b.add(bx(DOOR_X - 1.6, 0, z0 - 4.5, DOOR_X + 1.6, 0.02, z0 - T), M.floor); b.add(bx(DOOR_X - 1.8, 0, z0 - 4.7, DOOR_X - 1.6, 2.8, z0 - T), M.wash); b.add(bx(DOOR_X + 1.6, 0, z0 - 4.7, DOOR_X + 1.8, 2.8, z0 - T), M.wash);
    { const back = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.05, 0.1) })); back.position.set(DOOR_X, 1.5, z0 - 4.5); H.add(back);
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), M.dark); cl.rotation.x = Math.PI / 2; cl.position.set(DOOR_X, 2.8, z0 - 2.4); H.add(cl); }
    b.add(new THREE.TorusGeometry(0.22, 0.07, 8, 20), M.garland, mtx(DOOR_X + 0.95, 1.9, z0 + 0.06)); b.add(new THREE.SphereGeometry(0.06, 8, 6), M.bow, mtx(DOOR_X + 0.95, 1.68, z0 + 0.1));
    // fireplace: stone surround, firebox, mantel, logs; the flames are posed by world.ts
    { const fx = FIRE_X;
      b.add(bx(fx - 1.1, 0, z0, fx - 0.6, 1.4, z0 + 0.5, 1.5), M.hearth); b.add(bx(fx + 0.6, 0, z0, fx + 1.1, 1.4, z0 + 0.5, 1.5), M.hearth); b.add(bx(fx - 1.1, 1.05, z0, fx + 1.1, 1.4, z0 + 0.5, 1.5), M.hearth);
      b.add(bx(fx - 1.3, 1.4, z0, fx + 1.3, 1.52, z0 + 0.6), M.woodDark); b.add(bx(fx - 0.9, 1.52, z0, fx + 0.9, h, z0 + 0.35, 1.5), M.hearth);
      b.add(bx(fx - 1.2, 0, z0 + 0.5, fx + 1.2, 0.06, z0 + 1.1, 1.5), M.hearth);
      const fb = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.08, 0.03, 0.02) })); fb.position.set(fx, 0.52, z0 + 0.06); H.add(fb);
      for (const [dx, a] of [[-0.2, 0.3], [0.15, -0.25], [0, 0.05]] as [number, number][]) b.add(rod(V(fx + dx - 0.3 * Math.cos(a), 0.12, z0 + 0.35 - 0.3 * Math.sin(a)), V(fx + dx + 0.3 * Math.cos(a), 0.14, z0 + 0.35 + 0.3 * Math.sin(a)), 0.06), M.woodDark);
      for (let i = 0; i < 5; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12 - i * 0.01, 0.5, 8), i % 2 ? glow(3.6, 1.6, 0.4) : glow(3.8, 2.6, 0.9)); fl.position.set(fx - 0.3 + i * 0.15, 0.4, z0 + 0.35); fl.layers.set(NOINK); H.add(fl); flames.push(fl); }
      // garland along the mantel + stockings
      for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.11, 8, 6), M.garland, mtx(fx - 1.15 + i * 0.46, 1.5, z0 + 0.58, 0, [1.4, 0.8, 1]));
      for (const dx of [-0.7, 0.1, 0.8]) b.add(new THREE.SphereGeometry(0.05, 8, 6), M.bow, mtx(fx + dx, 1.48, z0 + 0.66)); }
    // garland swags under the ceiling on the back and right walls, red bows
    const swag = (a: THREE.Vector3, c: THREE.Vector3, sag: number) => { const m = a.clone().lerp(c, 0.5); m.y -= sag; const cur = new THREE.QuadraticBezierCurve3(a, m, c); b.add(new THREE.TubeGeometry(cur, 16, 0.07, 6), M.garland); b.add(new THREE.SphereGeometry(0.08, 8, 6), M.bow, mtx(a.x, a.y, a.z)); };
    for (let x = x0 + 0.5; x < x1 - 1; x += 2.2) swag(V(x, h - 0.45, z0 + 0.12), V(x + 2.2, h - 0.45, z0 + 0.12), 0.45);
    for (let z = z0 + 0.5; z < z1 - 1; z += 2.4) swag(V(x1 - 0.12, h - 0.45, z), V(x1 - 0.12, h - 0.45, z + 2.4), 0.45);
    // wall oil lamps (bracket, glass, flame)
    for (const [x, z, ry] of [[-6.85, -3, Math.PI / 2], [-6.85, 2.5, Math.PI / 2], [6.85, -0.5, -Math.PI / 2], [-0.9, -5.85, 0], [6.85, 4.2, -Math.PI / 2]] as [number, number, number][]) {
      const dx = Math.sin(ry) * 0.18, dz = Math.cos(ry) * 0.18;
      b.add(bx(-0.04, -0.1, -0.04, 0.04, 0.1, 0.18), M.brass, mtx(x, 2.05, z, ry)); b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 10), M.brass, mtx(x + dx, 2.0, z + dz));
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), glow(1.6, 1.15, 0.55)); gl.scale.set(1, 1.3, 1); gl.position.set(x + dx, 2.18, z + dz); gl.layers.set(NOINK); H.add(gl); lamps.push(gl); }
    // three bunks along the left wall: iron frame, grey blanket, pillow; a musket rack by the door
    for (const z of [-3.4, -0.4, 2.6]) { b.add(bx(x0, 0.42, z - 0.5, x0 + 2.0, 0.6, z + 0.5), M.blanket); b.add(bx(x0 + 0.15, 0.6, z - 0.35, x0 + 0.6, 0.72, z + 0.35), M.pillow);
      for (const [dx, dz] of [[0.05, -0.5], [1.95, -0.5], [0.05, 0.5], [1.95, 0.5]]) b.add(rod(V(x0 + dx, 0, z + dz), V(x0 + dx, dx < 1 ? 0.95 : 0.7, z + dz), 0.03), M.iron);
      b.add(rod(V(x0 + 0.05, 0.9, z - 0.5), V(x0 + 0.05, 0.9, z + 0.5), 0.03), M.iron); }
    b.add(bx(x0, 0.0, -5.6, x0 + 0.25, 0.1, -4.6), M.woodDark); b.add(bx(x0, 1.5, -5.6, x0 + 0.25, 1.6, -4.6), M.woodDark);
    for (let i = 0; i < 4; i++) { const z = -5.5 + i * 0.27; b.add(rod(V(x0 + 0.15, 0.08, z), V(x0 + 0.15, 1.75, z), 0.022), M.woodDark); b.add(rod(V(x0 + 0.15, 1.55, z), V(x0 + 0.15, 1.95, z), 0.012), M.iron); }
    // the table: legs, top, white cloth with a red runner
    b.add(bx(-1.3, TABLE_Y - 0.06, -0.68, 1.3, TABLE_Y, 0.68), M.cloth); b.add(bx(-1.32, TABLE_Y - 0.3, -0.7, 1.32, TABLE_Y - 0.05, 0.7), M.cloth);
    b.add(bx(-1.31, TABLE_Y, -0.25, 1.31, TABLE_Y + 0.005, 0.25), M.runner);
    for (const [x, z] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) b.add(bx(x - 0.05, 0, z - 0.05, x + 0.05, TABLE_Y - 0.3, z + 0.05), M.woodDark);
    // candles on the table
    for (const [x, z] of [[-1.0, -0.4], [1.05, 0.35]] as [number, number][]) { b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.05, 10), M.brass, mtx(x, TABLE_Y + 0.025, z)); b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), M.pillow, mtx(x, TABLE_Y + 0.17, z)); flameMesh(H, x, TABLE_Y + 0.33, z, 1.2); }
    b.build(H);
    H.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material === M.wash || m.material === M.beam || m.material === M.hearth || m.material === M.woodLight)) m.castShadow = false; });
    // the clock on the back wall (case + face; hands posed by world.ts)
    const clockG = new THREE.Group(); clockG.position.set(-0.9, 2.95, z0 + 0.08); H.add(clockG);
    { const cb = new Batch(); cb.add(bx(-0.36, -0.42, 0, 0.36, 0.42, 0.16), M.woodDark); cb.build(clockG);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), lamb({ map: ctex("clockFace", 256, 256, (g) => { g.fillStyle = "#f4ecd6"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#241726"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.fillStyle = "#241726"; g.font = "900 30px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(["I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i - 1], 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); } }) }));
      face.position.z = 0.17; clockG.add(face); }
    const hand = (L: number, w: number) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.02), M.black); m.position.y = L / 2 - 0.03; g.add(m); g.position.z = 0.19; clockG.add(g); return g; };
    const clock = { h: hand(0.17, 0.035), m: hand(0.25, 0.022) };
    // the bowl (tips over in the morning): pewter lathe on a foot, the nog surface, froth lumps on the rim, the ladle
    const bowl = new THREE.Group(); bowl.position.set(0, BOWL_Y, 0); H.add(bowl);
    { const bb = new Batch();
      const prof = [[0, -0.14], [0.2, -0.14], [0.16, -0.06], [0.22, 0.0], [0.42, 0.08], [0.53, 0.22], [BOWL_R, 0.36], [BOWL_R - 0.03, 0.37], [0.5, 0.22], [0.38, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
      bb.add(new THREE.LatheGeometry(prof, 40), M.pewter);
      bb.add(new THREE.TorusGeometry(BOWL_R - 0.01, 0.025, 8, 48).rotateX(Math.PI / 2), M.pewterDark, mtx(0, 0.37, 0));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + 0.2, r2 = BOWL_R - 0.07 - (i % 3) * 0.05; bb.add(new THREE.SphereGeometry(0.035 + (i % 4) * 0.008, 10, 8), M.froth, mtx(Math.cos(a) * r2, NOG_Y - BOWL_Y + 0.005, Math.sin(a) * r2, 0, [1.3, 0.6, 1.1])); }
      bb.add(rod(V(-0.12, NOG_Y - BOWL_Y - 0.05, 0.12), V(-0.62, NOG_Y - BOWL_Y + 0.32, 0.36), 0.018), M.pewter);
      bb.add(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.pewter, mtx(-0.12, NOG_Y - BOWL_Y + 0.02, 0.12));
      bb.build(bowl);
      const s = new THREE.Mesh(new THREE.CircleGeometry(BOWL_R - 0.03, 40).rotateX(-Math.PI / 2), M.nog); s.position.y = NOG_Y - BOWL_Y; s.receiveShadow = true; bowl.add(s); bowl.userData.surface = s; }
    // jugs and mugs on the table (from the party on)
    const tableJugs = new THREE.Group(); H.add(tableJugs);
    { const tb = new Batch(); jug(tb, -0.85, TABLE_Y, 0.25, 1, 0.4); jug(tb, 0.82, TABLE_Y, -0.3, 1.1, -0.6); jug(tb, 1.0, TABLE_Y, 0.15, 0.9, 1.2);
      for (const [x, z] of [[-0.55, 0.45], [-0.3, -0.5], [0.6, 0.48], [0.4, -0.55], [-1.1, 0.0]] as [number, number][]) tb.add(mugGeo, M.pewter, mtx(x, TABLE_Y + 0.065, z));
      tb.build(tableJugs); }
    // chairs (upright for the party; knocked over by morning) and the morning wreck (broken railing spindles, a fallen jug, egg shells)
    const chairs = new THREE.Group(), wreck = new THREE.Group(); H.add(chairs, wreck);
    const chair = (b2: Batch) => { b2.add(bx(-0.22, 0.44, -0.22, 0.22, 0.5, 0.22), M.wood); for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) b2.add(bx(x - 0.03, 0, z - 0.03, x + 0.03, 0.44, z + 0.03), M.wood); for (const x of [-0.19, 0.19]) b2.add(bx(x - 0.03, 0.5, -0.22, x + 0.03, 1.0, -0.16), M.wood); b2.add(bx(-0.2, 0.82, -0.22, 0.2, 0.94, -0.17), M.wood); };
    { const placed: [number, number, number][] = [[-2.0, 1.6, 0.6], [2.3, -1.9, -0.4], [-2.8, -1.8, 2.4], [2.9, 1.7, 3.6]];
      for (const [x, z, ry] of placed) { const c = new THREE.Group(), cb = new Batch(); chair(cb); cb.build(c); c.position.set(x, 0, z); c.rotation.y = ry; c.userData.home = [x, z, ry]; chairs.add(c); }
      const wb = new Batch(); for (let i = 0; i < 5; i++) wb.add(rod(V(-1.6 + i * 0.3, 0.03, 1.8 + (i % 2) * 0.3), V(-1.2 + i * 0.32, 0.03, 2.4 - (i % 3) * 0.2), 0.03), M.woodLight);
      wb.add(jugGeo, M.jug, mtx(1.6, 0.16, 0.9, 0, [1, 1, 1], 0, Math.PI / 2)); wb.add(rect(0.3, 1.6, -0.2, 1.4, 0.012, 1), M.froth);
      for (const [x, z] of [[-0.6, 1.1], [-0.4, 1.25]]) wb.add(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.pillow, mtx(x, 0, z, 0, [1, 1.3, 1]));
      wb.build(wreck); }

    // ===================== river =====================
    const R = groups.river, rb = new Batch();
    // banks (snow), edges sloping into the water, the far hills and cliffs
    rb.add(bx(-420, -2, -420, WEST_X, BANK, 420), M.snow); rb.add(bx(EAST_X, -2, -420, 420, BANK, 420), M.snow);
    rb.add(rect(-420, 420, -420, 420, -1.5, 8), lamb({ color: "#1a2a4a" }));
    for (let i = 0; i < 40; i++) { const z = -200 + i * 10 + Math.sin(i * 7) * 3; rb.add(new THREE.DodecahedronGeometry(1, 0), M.rock, mtx(WEST_X + 0.5 + Math.sin(i * 3.1) * 0.8, BANK - 0.5, z, i, [1.6 + (i % 3) * 0.6, 1.0, 1.4])); rb.add(new THREE.SphereGeometry(1, 10, 6), M.snowFlat, mtx(WEST_X - 1.5, BANK, z + 4, 0, [2.6, 0.5, 3.4]));
      rb.add(new THREE.DodecahedronGeometry(1, 0), M.rock, mtx(EAST_X - 0.5 - Math.sin(i * 2.3) * 0.8, BANK - 0.5, z + 3, i, [1.6 + (i % 3) * 0.5, 1.0, 1.4])); }
    // cliffs: big faceted rock masses with snow on top (behind West Point, up and down river, and the far highlands)
    const cliff = (x: number, z: number, sx: number, sy: number, sz: number, ry: number) => { rb.add(new THREE.DodecahedronGeometry(1, 1), M.rock, mtx(x, sy * 0.35, z, ry, [sx, sy, sz])); rb.add(new THREE.DodecahedronGeometry(1, 1), M.snowFlat, mtx(x, sy * 0.35 + sy * 0.55, z, ry + 0.3, [sx * 0.8, sy * 0.35, sz * 0.8])); };
    for (const [x, z, sx, sy, sz, ry] of [[-120, -60, 50, 40, 40, 0.3], [-150, 20, 60, 52, 50, 1.1], [-90, -120, 40, 34, 30, 0.7], [-60, -170, 40, 30, 40, 2], [-100, 90, 50, 38, 40, 0.5], [180, -60, 70, 60, 60, 0.2], [200, 80, 80, 70, 60, 1.4], [140, -200, 60, 50, 50, 0.8], [-40, -260, 50, 44, 50, 0.4], [120, 220, 70, 56, 50, 1.0]] as number[][]) cliff(x, z, sx, sy, sz, ry);
    // snowy pines
    const pine = (b2: Batch, x: number, y: number, z: number, hgt: number) => { b2.add(rod(V(x, y, z), V(x, y + hgt * 0.25, z), hgt * 0.04), M.woodDark);
      for (let k = 0; k < 3; k++) { const yy = y + hgt * (0.2 + k * 0.25), r2 = hgt * (0.32 - k * 0.08); b2.add(new THREE.ConeGeometry(r2, hgt * 0.4, 9), k % 2 ? M.pine : M.pineDark, mtx(x, yy + hgt * 0.2, z)); b2.add(new THREE.ConeGeometry(r2 * 0.7, hgt * 0.16, 9), M.snowFlat, mtx(x, yy + hgt * 0.32, z, 0.3)); } };
    for (let i = 0; i < 70; i++) { const s = Math.sin(i * 12.9898) * 43758.5453, u = s - Math.floor(s), s2 = Math.sin(i * 78.233) * 43758.5453, v = s2 - Math.floor(s2);
      const west = i % 2 === 0, x = west ? -36 - u * 70 : EAST_X + 8 + u * 60, z = -150 + v * 300; if (west && x < -50 && x > -82 && z > -48 && z < 8) continue; if (!west && x < 96 && z > -4 && z < 26) continue;
      pine(rb, x, BANK, z, 6 + u * 7); }
    // the North Barracks: stone block, snowy roof, chimneys, a grid of windows (most lit), the door with steps, a lamp, the notice
    { const bx0 = -78, bx1 = -55, bz0 = -44, bz1 = 4, H2 = 11;
      rb.add(bx(bx0, BANK, bz0, bx1, BANK + H2, bz1, 4), M.granite); gable(rb, M.granite, bx0, bx1, bz0, bz1, BANK + H2, 4, 0.6, M.snowFlat);
      for (const z of [-36, -20, -4]) { rb.add(bx(-68, BANK + H2, z - 0.8, -65, BANK + H2 + 5.5, z + 0.8, 2), M.granite); chimneys.push([-66.5, BANK + H2 + 5.6, z]); }
      for (let fl = 0; fl < 3; fl++) for (let z = bz0 + 2.2; z < bz1 - 1; z += 3.2) { if (fl === 0 && Math.abs(z + 20) < 2) continue;
        const y = BANK + 1.6 + fl * 3.3, lit = ((fl * 7 + Math.round(z)) % 5) !== 0, climb = fl === 0 && Math.abs(z + 25.2) < 1.2;
        rb.add(bx(bx1 - 0.05, y - 0.1, z - 0.7, bx1 + 0.12, y + 1.75, z + 0.7), M.woodLight);
        rb.add(new THREE.PlaneGeometry(1.2, 1.6), climb ? winGlow : lit ? winGlow : winDim, mtx(bx1 + 0.14, y + 0.82, z, Math.PI / 2));
        if (!climb) { rb.add(bx(bx1 + 0.14, y + 0.78, z - 0.6, bx1 + 0.18, y + 0.86, z + 0.6), M.woodLight); rb.add(bx(bx1 + 0.14, y, z - 0.03, bx1 + 0.18, y + 1.65, z + 0.03), M.woodLight); }
        rb.add(bx(bx1, y - 0.18, z - 0.8, bx1 + 0.35, y - 0.06, z + 0.8), M.snowFlat); }
      // the door, steps, lamp
      rb.add(bx(bx1 - 0.05, BANK, -21.0, bx1 + 0.12, BANK + 2.6, -19.0), M.woodDark); rb.add(bx(bx1 + 0.12, BANK + 0.05, -20.7, bx1 + 0.18, BANK + 2.4, -19.3), M.wood);
      for (let i = 0; i < 3; i++) rb.add(bx(bx1, BANK + i * 0.0, -21.4 - i * 0.0, bx1 + 1.2 - i * 0.35, BANK + 0.12 + i * 0.12, -18.6), M.granite);
      rb.add(new THREE.TorusGeometry(0.3, 0.09, 8, 20), M.garland, mtx(bx1 + 0.2, BANK + 1.9, -20, Math.PI / 2));
      // the NO SPIRITS notice board beside the door (its text is on the canvas)
      rb.add(bx(bx1 + 0.12, BANK + 1.5, -18.55, bx1 + 0.2, BANK + 2.45, -17.25), M.woodDark);
      rb.add(new THREE.PlaneGeometry(1.15, 0.8), lamb({ map: signTex("noSpirits", 512, 360, "#efe2c0", [["NO SPIRITS", 110, "900 82px Georgia, serif"], ["IN THE", 196, "900 52px Georgia, serif"], ["EGGNOG", 268, "900 74px Georgia, serif"], ["- BY ORDER -", 330, "italic 700 34px Georgia, serif"]]) }), mtx(bx1 + 0.21, BANK + 1.98, -17.9, Math.PI / 2));
      // the barrel under the climbing window, the parade ground is the snow in front
      rb.add(new THREE.CylinderGeometry(0.32, 0.36, 0.62, 14), M.wood, mtx(-54.35, BANK + 0.31, -25.2)); rb.add(new THREE.TorusGeometry(0.34, 0.02, 6, 20).rotateX(Math.PI / 2), M.iron, mtx(-54.35, BANK + 0.5, -25.2));
      rb.add(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 14), M.snowFlat, mtx(-54.35, BANK + 0.64, -25.2));
      // a flagpole with the flag
      rb.add(rod(V(-44, BANK, -30), V(-44, BANK + 14, -30), 0.1), M.woodLight);
      rb.add(new THREE.PlaneGeometry(3.4, 2), lamb({ map: ctex("flag1826", 340, 200, (g) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#c8282e"; g.fillRect(0, i * 200 / 13, 340, 200 / 13 + 1); } g.fillStyle = "#2a3a7a"; g.fillRect(0, 0, 150, 108); g.fillStyle = "#fff"; for (let k = 0; k < 24; k++) { g.beginPath(); g.arc(14 + (k % 6) * 24, 12 + Math.floor(k / 6) * 26, 5, 0, 7); g.fill(); } }), side: THREE.DoubleSide }), mtx(-42.3, BANK + 12.9, -30)); }
    // the landing: dock planks on posts, a lantern post at the end
    { rb.add(bx(WEST_X - 1, 0.5, -2.6, WEST_X + 8.5, 0.62, 0.2, 2), M.woodLight);
      for (const x of [WEST_X, WEST_X + 4, WEST_X + 8]) for (const z of [-2.5, 0.1]) rb.add(rod(V(x, -1.5, z), V(x, 0.9, z), 0.12), M.woodDark);
      rb.add(rod(V(WEST_X + 8.2, 0.62, -2.4), V(WEST_X + 8.2, 2.6, -2.4), 0.06), M.woodDark); rb.add(bx(WEST_X + 8.1, 2.5, -2.4, WEST_X + 8.6, 2.56, -2.34), M.woodDark);
      rb.add(new THREE.BoxGeometry(0.2, 0.28, 0.2), M.black, mtx(WEST_X + 8.55, 2.32, -2.37)); flameMesh(R, WEST_X + 8.55, 2.3, -2.37, 2.4);
      rb.add(rect(WEST_X - 1, WEST_X + 8.5, -2.6, 0.2, 0.625, 2), M.snowFlat); }
    // the far bank: the tavern (clapboard, snowy roof, lit windows, door, chimney, sign) and its jetty
    { const tx0 = EAST_X + 9, tx1 = EAST_X + 17, tz0 = 4, tz1 = 18, H3 = 6;
      rb.add(bx(tx0, BANK, tz0, tx1, BANK + H3, tz1, 3), M.clap); gable(rb, M.clap, tx0, tx1, tz0, tz1, BANK + H3, 3.2, 0.5, M.snowFlat);
      rb.add(bx(tx1 - 3, BANK, tz1 - 3, tx1 - 1.6, BANK + H3 + 4.6, tz1 - 1.6, 2), M.hearth); chimneys.push([tx1 - 2.3, BANK + H3 + 4.7, tz1 - 2.3]);
      for (const [y, z] of [[BANK + 1.4, 6.6], [BANK + 1.4, 15.2], [BANK + 4.2, 7.4], [BANK + 4.2, 11.0], [BANK + 4.2, 14.6]]) { rb.add(new THREE.PlaneGeometry(1.1, 1.3), winGlow, mtx(tx0 - 0.03, y + 0.65, z, -Math.PI / 2)); for (const [y0, y1, z0, z1] of [[y - 0.08, y + 0.02, z - 0.66, z + 0.66], [y + 1.3, y + 1.4, z - 0.66, z + 0.66], [y - 0.08, y + 1.4, z - 0.66, z - 0.56], [y - 0.08, y + 1.4, z + 0.56, z + 0.66], [y + 0.6, y + 0.7, z - 0.56, z + 0.56], [y, y + 1.3, z - 0.04, z + 0.04]]) rb.add(bx(tx0 - 0.16, y0, z0, tx0, y1, z1), M.woodLight); }
      rb.add(new THREE.PlaneGeometry(1.3, 2.3), winGlow, mtx(tx0 - 0.02, BANK + 1.15, 11, -Math.PI / 2)); rb.add(bx(tx0 - 0.14, BANK, 10.2, tx0, BANK + 2.5, 11.8), M.woodDark);
      rb.add(rod(V(tx0 - 0.1, BANK + 3.3, 9.4), V(tx0 - 1.6, BANK + 3.3, 9.4), 0.05), M.iron);
      rb.add(new THREE.PlaneGeometry(1.6, 0.9), lamb({ map: signTex("tavernSign", 512, 288, "#2a4a3a", [["TAVERN", 150, "900 96px Georgia, serif"]]), side: THREE.DoubleSide }), mtx(tx0 - 0.9, BANK + 2.75, 9.4, Math.PI / 2));
      for (const [x, z] of [[tx0 - 2.4, 8.2], [tx0 - 2.4, 13.8]] as [number, number][]) { rb.add(rod(V(x, BANK, z), V(x, BANK + 1.8, z), 0.05), M.woodDark); flameMesh(R, x, BANK + 1.9, z, 2.4); }
      // jetty
      rb.add(bx(EAST_X - 8, 0.5, 9.4, EAST_X + 0.5, 0.62, 11.2, 2), M.woodLight); rb.add(rect(EAST_X - 8, EAST_X + 0.5, 9.4, 11.2, 0.625, 2), M.snowFlat);
      for (const x of [EAST_X - 7.8, EAST_X - 4, EAST_X]) for (const z of [9.4, 11.2]) rb.add(rod(V(x, -1.5, z), V(x, 0.95, z), 0.12), M.woodDark);
      for (const [x, z] of [[EAST_X - 2.4, 10.6], [EAST_X - 1.6, 9.9]]) rb.add(new THREE.CylinderGeometry(0.3, 0.34, 0.6, 14), M.wood, mtx(x, 0.92, z));
      jug(rb, EAST_X - 3.2, 0.62, 9.8, 1.2, 0.3); }
    rb.build(R);

    // ===================== court =====================
    const C = groups.court, cb = new Batch(), cx0 = -6, cx1 = CT_X1, cz0 = -5, cz1 = 6, ch = 4.2;
    cb.add(rect(cx0, cx1, cz0, cz1, 0, 4), M.floor);
    cb.add(bx(cx0 - T, 0, cz0 - T, cx1 + T, ch, cz0, 3), M.plaster); cb.add(bx(cx0 - T, 0, cz0, cx0, ch, cz1, 3), M.plaster); cb.add(bx(cx0 - T, 0, cz1, cx1 + T, ch, cz1 + T, 3), M.plaster);
    cb.add(bx(cx1, 0, cz0, cx1 + T, ch, CT_DOOR_Z - 0.7, 3), M.plaster); cb.add(bx(cx1, 0, CT_DOOR_Z + 0.7, cx1 + T, ch, cz1, 3), M.plaster); cb.add(bx(cx1, 2.5, CT_DOOR_Z - 0.7, cx1 + T, ch, CT_DOOR_Z + 0.7, 3), M.plaster);
    // wainscot on every wall, a cornice
    cb.add(bx(cx0, 0, cz0, cx1, 1.0, cz0 + 0.05), M.wainscot); cb.add(bx(cx0, 0, cz0, cx0 + 0.05, 1.0, cz1), M.wainscot);
    cb.add(bx(cx1 - 0.05, 0, cz0, cx1, 1.0, CT_DOOR_Z - 0.8), M.wainscot); cb.add(bx(cx1 - 0.05, 0, CT_DOOR_Z + 0.8, cx1, 1.0, cz1), M.wainscot);
    cb.add(bx(cx0, ch - 0.25, cz0, cx1, ch, cz0 + 0.15), M.woodLight);
    // door frame on the right wall, the corridor beyond (dim)
    cb.add(bx(cx1 - 0.06, 0, CT_DOOR_Z - 0.82, cx1 + 0.12, 2.6, CT_DOOR_Z - 0.68), M.woodDark); cb.add(bx(cx1 - 0.06, 0, CT_DOOR_Z + 0.68, cx1 + 0.12, 2.6, CT_DOOR_Z + 0.82), M.woodDark); cb.add(bx(cx1 - 0.06, 2.5, CT_DOOR_Z - 0.82, cx1 + 0.12, 2.65, CT_DOOR_Z + 0.82), M.woodDark);
    cb.add(bx(cx1 + T, 0, CT_DOOR_Z - 1.5, cx1 + 3.2, 0.02, CT_DOOR_Z + 1.5), M.floor); cb.add(bx(cx1 + 3.2, 0, CT_DOOR_Z - 2, cx1 + 3.5, ch, CT_DOOR_Z + 2, 3), M.plaster);
    cb.add(bx(cx1 + T, 0, CT_DOOR_Z - 1.7, cx1 + 3.2, ch, CT_DOOR_Z - 1.5, 3), M.plaster); cb.add(bx(cx1 + T, 0, CT_DOOR_Z + 1.5, cx1 + 3.2, ch, CT_DOOR_Z + 1.7, 3), M.plaster);
    cb.add(bx(cx1 + T, ch - 0.1, CT_DOOR_Z - 1.6, cx1 + 3.2, ch, CT_DOOR_Z + 1.6), M.wainscot);
    // tall windows in the back wall (daylight)
    for (const x of [-4.2, 4.2]) { cb.add(new THREE.PlaneGeometry(1.4, 2.4), dayOut, mtx(x, 2.2, cz0 + 0.02)); cb.add(bx(x - 0.8, 0.95, cz0, x + 0.8, 1.0, cz0 + 0.2), M.woodLight);
      for (const dx of [-0.7, 0, 0.7]) cb.add(bx(x + dx - 0.04, 1.0, cz0, x + dx + 0.04, 3.4, cz0 + 0.1), M.woodLight); for (const y of [1.0, 1.8, 2.6, 3.4]) cb.add(bx(x - 0.7, y - 0.04, cz0, x + 0.7, y + 0.04, cz0 + 0.1), M.woodLight); }
    // the long table with green baize, papers, inkwell + quill, candlesticks, books
    cb.add(bx(-3.2, CT_TABLE_Y - 0.06, -2.6, 3.2, CT_TABLE_Y, -1.8), M.baize); cb.add(bx(-3.22, 0.25, -2.62, 3.22, CT_TABLE_Y - 0.05, -1.78), M.baize);
    for (const [x, z] of [[-1.8, -2.1], [0.1, -2.15], [1.7, -2.05], [2.6, -2.3]] as [number, number][]) cb.add(bx(x - 0.22, CT_TABLE_Y, z - 0.15, x + 0.22, CT_TABLE_Y + 0.01, z + 0.15), M.paper, mtx(0, 0, 0, 0));
    cb.add(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), M.black, mtx(0.6, CT_TABLE_Y + 0.04, -2.0)); cb.add(rod(V(0.6, CT_TABLE_Y + 0.06, -2.0), V(0.72, CT_TABLE_Y + 0.36, -2.1), 0.012), M.paper);
    for (const x of [-2.8, 2.9]) { cb.add(new THREE.CylinderGeometry(0.06, 0.09, 0.3, 10), M.brass, mtx(x, CT_TABLE_Y + 0.15, -2.2)); cb.add(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), M.pillow, mtx(x, CT_TABLE_Y + 0.4, -2.2)); }
    for (let i = 0; i < 3; i++) cb.add(bx(-2.6, CT_TABLE_Y + i * 0.06, -2.5, -2.2, CT_TABLE_Y + i * 0.06 + 0.055, -2.2), i % 2 ? M.runner : M.woodDark);
    // the judges' dais behind the table
    cb.add(bx(-3.4, 0, -4.2, 3.4, 0.35, -2.62), M.wainscot);
    // the flag on its pole in the corner, a portrait on the back wall
    cb.add(rod(V(-5.2, 0, -4.2), V(-5.2, 3.4, -4.2), 0.04), M.woodLight); cb.add(new THREE.SphereGeometry(0.08, 8, 6), M.brass, mtx(-5.2, 3.45, -4.2));
    cb.add(new THREE.PlaneGeometry(1.4, 0.85), lamb({ map: ctex("flag1826", 340, 200, () => void 0), side: THREE.DoubleSide }), mtx(-4.5, 2.95, -4.2, 0.2));
    cb.add(bx(-0.75, 2.0, cz0, 0.75, 3.7, cz0 + 0.08), M.brass); cb.add(new THREE.PlaneGeometry(1.25, 1.45), lamb({ map: ctex("portrait", 256, 300, (g) => { g.fillStyle = "#3a2e2a"; g.fillRect(0, 0, 256, 300); g.fillStyle = "#e8c8a8"; g.beginPath(); g.ellipse(128, 120, 50, 62, 0, 0, 7); g.fill(); g.fillStyle = "#f0ece4"; g.beginPath(); g.ellipse(128, 76, 62, 36, 0, Math.PI, 0); g.fill(); g.fillStyle = "#1c2c5a"; g.beginPath(); g.moveTo(40, 300); g.lineTo(70, 200); g.lineTo(186, 200); g.lineTo(216, 300); g.fill(); g.fillStyle = "#f4f0e6"; g.fillRect(118, 186, 20, 40); }) }), mtx(0, 2.85, cz0 + 0.09));
    cb.build(C);
    C.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material === M.plaster || m.material === M.wainscot)) m.castShadow = false; });
    // ===================== foreground framing props =====================
    const mk = (name: string, fill: (b2: Batch) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
    mk("pine", (b2) => pine(b2, 0, 0, 0, 7));
    mk("barrels", (b2) => { for (const [x, z] of [[0, 0], [0.75, 0.3], [0.3, -0.7]] as [number, number][]) { b2.add(new THREE.CylinderGeometry(0.32, 0.36, 0.8, 14), M.wood, mtx(x, 0.4, z)); b2.add(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 14), M.snowFlat, mtx(x, 0.82, z)); } jug(b2, 0.4, 0.0, 0.6, 1.1); });
    mk("mugs", (b2) => { b2.add(bx(-0.5, 0.8, -0.35, 0.5, 0.86, 0.35), M.woodDark); for (const [x, z] of [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]]) b2.add(bx(x - 0.04, 0, z - 0.04, x + 0.04, 0.8, z + 0.04), M.woodDark);
      for (const [x, z] of [[-0.25, 0], [0.05, 0.15], [0.3, -0.1]] as [number, number][]) b2.add(mugGeo, M.pewter, mtx(x, 0.925, z)); jug(b2, -0.05, 0.86, -0.2, 0.9); });
    // the cast pieces shared with world.ts
    return { groups, fg, bowl, paneOk, paneBroken, clock, tableJugs, chairs, wreck, flames, chimneys, lamps };
  }
};
export const _unused = [EAST_X, BOWL_R];
