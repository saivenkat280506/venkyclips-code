// The Sun Temple of Modhera, built procedurally after the Blender reference (edit phase/modhera/blender/build.py): the stepped tank
// (kund) with its terraces of small shrines, the torana arch, the pillared hall on its moulded platform, the sanctum (gudha) with the
// tiered spire, the golden Sun god with his ray halo inside; paving, lush grass tufts, leafy trees, palms, far hills, marigold
// garlands, pennants. Painted canvas textures + two-tone shading, Batch-merged (one draw call per material). No model kits.
import * as THREE from "three";
import { Batch, V, addVeg } from "./build";
import { ctex, jit, grassHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, KX0, KX1, KZ, KLEV, KIN, KSTEP, WATER_Y, HALL_X0, HALL_X1, HALL_Y, GUD_X0, GUD_X1, GUD_Y, TORANA_X, SURYA } from "./story";
import { waterMat } from "./water";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const KK = "#241726";

// ---------------- painted textures ----------------
/** sandstone ashlar: courses of ochre blocks, soft mortar, weathering (PLAN.md: #E0A55A lit, #C27F3E mid) */
const ashlarHD = (key: string, base: string, rows = 8, cols = 4) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = "#5a3220"; g.fillRect(0, 0, 1024, 1024); // dark joints
  const h = 1024 / rows;
  for (let j = 0; j < rows; j++) {
    const w = 1024 / cols, off = (j % 2) * w * 0.5;
    for (let i = -1; i <= cols; i++) {
      const x = i * w + off + (r() - 0.5) * 20;
      const bk = jit(r, base, 0.2, 10, 0.2), bx = x + 4, by = j * h + 4, bw = w - 8, bh = h - 8;
      g.fillStyle = bk; g.fillRect(bx, by, bw, bh);
      const gv = g.createLinearGradient(0, by, 0, by + bh); gv.addColorStop(0, "rgba(255,240,200,.22)"); gv.addColorStop(0.2, "rgba(255,240,200,0)"); gv.addColorStop(0.8, "rgba(60,30,20,0)"); gv.addColorStop(1, "rgba(60,30,20,.3)");
      g.fillStyle = gv; g.fillRect(bx, by, bw, bh);
      g.fillStyle = "rgba(255,240,200,.35)"; g.fillRect(bx, by, bw, 3); g.fillRect(bx, by, 3, bh); // worn lit edges
      g.fillStyle = "rgba(50,24,14,.35)"; g.fillRect(bx + bw - 3, by, 3, bh);
      if (r() < 0.35) { g.fillStyle = "rgba(60,30,20,.3)"; g.beginPath(); g.ellipse(bx + r() * bw, by + bh - 4, 10 + r() * 16, 5, 0, 0, 7); g.fill(); } // chipped corner
      for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,240,210" : "110,70,40"},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(x + r() * w, j * h + r() * h, 6 + r() * 22, 3 + r() * 9, r() * 3, 0, 7); g.fill(); }
    }
  }
});
/** a carved frieze band: a row of little niches with figures (read as carving at a distance) */
const friezeHD = () => ctex("friezeHD", 1024, 256, (g, r) => {
  g.fillStyle = "#c88a48"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 8; i++) {
    const x = i * 128;
    g.fillStyle = "#8a5a32"; g.fillRect(x + 14, 30, 100, 196);
    g.fillStyle = jit(r, "#dca05a", 0.08, 4, 0.1); g.beginPath(); g.ellipse(x + 64, 74, 20, 22, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x + 40, 100); g.quadraticCurveTo(x + 64, 92, x + 88, 100); g.lineTo(x + 94, 214); g.lineTo(x + 34, 214); g.closePath(); g.fill();
    g.strokeStyle = "rgba(255,226,170,.6)"; g.lineWidth = 4; g.strokeRect(x + 14, 30, 100, 196);
    g.fillStyle = "#a86a38"; g.fillRect(x, 0, 128, 22); g.fillRect(x, 234, 128, 22);
    g.fillStyle = "rgba(50,24,14,.4)"; g.fillRect(x, 22, 128, 4); g.fillRect(x, 230, 128, 4);
    for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(60,30,18,.45)"; g.fillRect(x + 6 + k * 15, 238, 8, 14); } // dentils
    g.strokeStyle = "rgba(255,226,170,.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 40, 60); g.bezierCurveTo(x + 52, 40, x + 76, 40, x + 88, 60); g.stroke(); // carved arch
    for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,230,180,.4)"; g.beginPath(); g.arc(x + 12 + k * 21, 11, 6, 0, 7); g.fill(); }
  }
});
/** flagstone paving */
const pavingHD = () => ctex("pavingHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#8f6440"; g.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
    const s = 1024 / 6, x = i * s + (j % 2) * s * 0.5;
    for (const ox of [0, -1024]) { g.fillStyle = jit(r, "#d6a466", 0.18, 9, 0.18); g.fillRect(x + ox + 4, j * s + 4, s - 8, s - 8); g.fillStyle = "rgba(255,240,200,.25)"; g.fillRect(x + ox + 4, j * s + 4, s - 8, 3); g.fillStyle = "rgba(50,24,14,.22)"; g.fillRect(x + ox + 4, j * s + s - 7, s - 8, 3); }
  }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,240,210" : "110,70,40"},${0.04 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 8 + r() * 30, 4 + r() * 10, r() * 3, 0, 7); g.fill(); }
});
/** golden, polished metal for the Sun god (PLAN: #FFD27A lit, #F2B33D mid) */
const goldHD = () => ctex("goldHD", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#ffe9a0"); gr.addColorStop(0.5, "#f2b33d"); gr.addColorStop(1, "#c88a2a");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
/** the still tank water: the sunrise sky mirrored (warm band, cool top), lotus-free (pads are geometry) */
const kundWaterHD = (key: string, sky: [string, string, string]) => ctex(key, 512, 512, (g, r) => {
  const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, "#3a93a8"); bg.addColorStop(0.5, "#17687c"); bg.addColorStop(1, "#0c4256");
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 70; k++) { g.fillStyle = k % 2 ? "rgba(120,200,210,.10)" : "rgba(6,40,54,.14)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 90, 8 + r() * 14, 0, 0, 7); g.fill(); }
  const gl = g.createLinearGradient(0, 0, 0, 512); gl.addColorStop(0, "rgba(255,210,160,0)"); gl.addColorStop(0.4, "rgba(255,210,150,.14)"); gl.addColorStop(0.5, "rgba(255,236,190,.42)"); gl.addColorStop(0.6, "rgba(255,210,150,.14)"); gl.addColorStop(1, "rgba(255,210,160,0)");
  g.fillStyle = gl; g.fillRect(0, 0, 512, 512); void sky;
  { const t = g.createLinearGradient(0, 0, 0, 512); t.addColorStop(0, "rgba(120,70,40,.3)"); t.addColorStop(0.16, "rgba(120,70,40,0)"); t.addColorStop(0.84, "rgba(40,30,30,0)"); t.addColorStop(1, "rgba(40,30,30,.35)"); g.fillStyle = t; g.fillRect(0, 0, 512, 512); } // reflected temple + steps at the ends
  for (let k = 0; k < 7; k++) { g.fillStyle = "rgba(255,200,130,.07)"; g.fillRect(40 + k * 66, 0, 18, 70); } // temple column reflections
  { const e = g.createRadialGradient(256, 256, 150, 256, 256, 380); e.addColorStop(0, "rgba(4,30,40,0)"); e.addColorStop(1, "rgba(4,30,40,.6)"); g.fillStyle = e; g.fillRect(0, 0, 512, 512); } // darker edges
  g.lineCap = "round";
  for (let k = 0; k < 260; k++) { const y = r() * 512, x = r() * 512, w = 10 + r() * 40; g.strokeStyle = `rgba(${190 + r() * 50},${225 + r() * 30},${225 + r() * 30},${0.1 + r() * 0.16})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
  for (let k = 0; k < 120; k++) { const y = r() * 512, x = r() * 512, w = 10 + r() * 40; g.strokeStyle = `rgba(10,50,60,${0.12 + r() * 0.2})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
});
/** the Sun god (Surya) as a golden idol: kirita crown, calm closed eyes, earrings + necklace, a lotus in each raised hand, a
 *  dhoti in folds, standing on a lotus base above seven small horses. Dignified, symmetrical, painted in golds with dark-bronze lines. */
const suryaTex = () => ctex("suryaIdol", 512, 1024, (g) => {
  const ink = "#5a2e0a", L = (d: string, f: string | CanvasGradient | null, w = 7) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (w) { g.lineWidth = w; g.lineJoin = "round"; g.strokeStyle = ink; g.stroke(p); } };
  const gold = (x0: number, x1: number) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, "#fff0b0"); gr.addColorStop(0.45, "#f6c24a"); gr.addColorStop(1, "#b8741e"); return gr; };
  // base: lotus throne + seven horses
  L("M60 930L452 930L432 1010L80 1010Z", gold(60, 452)); for (let i = 0; i < 7; i++) { const x = 92 + i * 55; L(`M${x} 1004L${x + 8} 948Q${x + 20} 930 ${x + 34} 944L${x + 40} 1004`, "#e8a838", 5); }
  for (let i = 0; i < 9; i++) { const x = 70 + i * 46; L(`M${x} 930Q${x + 23} 880 ${x + 46} 930Z`, i % 2 ? "#f6c24a" : "#ffe08a", 5); }
  // legs / dhoti
  L("M176 600L336 600L356 900Q256 930 156 900Z", gold(156, 356)); for (const x of [210, 240, 272, 302]) L(`M${x} 610L${x + (x - 256) * 0.15} 900`, null, 4);
  L("M150 894L240 894L236 930L146 930Z", "#f6c24a", 5); L("M272 894L362 894L366 930L276 930Z", "#f6c24a", 5);
  // torso + armour
  L("M168 330Q256 300 344 330L340 610L172 610Z", gold(168, 344)); L("M190 420Q256 460 322 420", null, 6); L("M176 560L336 560L336 612L176 612Z", "#e8a838", 6);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + 0.7 * i / 8); g.beginPath(); g.arc(256 + Math.cos(a) * 70, 330 + Math.sin(a) * 60, 9, 0, 7); g.fillStyle = "#fff4c0"; g.fill(); g.lineWidth = 3; g.strokeStyle = ink; g.stroke(); }
  g.beginPath(); g.arc(256, 400, 16, 0, 7); g.fillStyle = "#e34234"; g.fill(); g.lineWidth = 4; g.strokeStyle = ink; g.stroke();
  // arms raised, a lotus in each hand
  for (const s of [-1, 1]) { const sx = 256 + s * 88;
    L(`M${sx} 340Q${sx + s * 60} 380 ${sx + s * 66} 300L${sx + s * 70} 200`, null, 44); L(`M${sx} 340Q${sx + s * 60} 380 ${sx + s * 66} 300L${sx + s * 70} 200`, null, 32, ) ;
    g.save(); g.lineCap = "round"; g.strokeStyle = "#f6c24a"; g.lineWidth = 30; g.stroke(new Path2D(`M${sx} 340Q${sx + s * 60} 380 ${sx + s * 66} 300L${sx + s * 70} 200`)); g.restore();
    g.beginPath(); g.arc(sx + s * 70, 196, 20, 0, 7); g.fillStyle = "#f6c24a"; g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke();
    const lx = sx + s * 70, ly = 150;
    for (const [a, r] of [[-0.9, 1], [-0.45, 1.1], [0, 1.2], [0.45, 1.1], [0.9, 1]] as [number, number][]) { g.save(); g.translate(lx, ly + 20); g.rotate(a); L(`M0 0Q${-18 * r} ${-30 * r} 0 ${-62 * r}Q${18 * r} ${-30 * r} 0 0Z`, a === 0 ? "#ffd0dc" : "#f7a1b5", 4); g.restore(); }
    g.beginPath(); g.arc(sx + s * 84, 340, 0, 0, 7); }
  // head: calm face, closed eyes, crown
  L("M206 250Q206 196 256 192Q306 196 306 250Q306 306 256 312Q206 306 206 250Z", gold(206, 306)); L("M232 300Q256 318 280 300L276 332L236 332Z", "#e8a838", 5);
  L("M226 246Q238 254 250 246", null, 5); L("M262 246Q274 254 286 246", null, 5); L("M250 262Q256 274 262 262", null, 4); L("M244 286Q256 292 268 286", null, 4);
  g.beginPath(); g.arc(256, 226, 5, 0, 7); g.fillStyle = "#e34234"; g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(256 + s * 54, 274, 12, 0, 7); g.fillStyle = "#ffe08a"; g.fill(); g.lineWidth = 4; g.strokeStyle = ink; g.stroke(); }
  L("M200 212L196 120L226 150L256 70L286 150L316 120L312 212Q256 196 200 212Z", gold(196, 316)); L("M200 212Q256 192 312 212L312 226Q256 208 200 226Z", "#e8a838", 5);
  g.beginPath(); g.arc(256, 150, 13, 0, 7); g.fillStyle = "#e34234"; g.fill(); g.lineWidth = 4; g.strokeStyle = ink; g.stroke();
  // soft highlight down the left (lit) side
  g.globalCompositeOperation = "source-atop"; const hl = g.createLinearGradient(140, 0, 380, 0); hl.addColorStop(0, "rgba(255,255,230,.35)"); hl.addColorStop(0.5, "rgba(255,255,230,0)"); g.fillStyle = hl; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = "source-over";
});
const boardTex = () => ctex("subBoard", 1024, 640, (g) => {
  g.fillStyle = "#f6ead0"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#8a4a22"; g.lineWidth = 36; g.strokeRect(18, 18, 988, 604);
  g.strokeStyle = "#f2c040"; g.lineWidth = 10; g.strokeRect(46, 46, 932, 548);
  for (const [x, y] of [[90, 90], [934, 90], [90, 550], [934, 550]]) { g.fillStyle = "#f28c28"; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = "#e34234"; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
  g.font = "900 150px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  for (const [s, y] of [["PLEASE", 230], ["SUBSCRIBE", 410]] as [string, number][]) { g.lineWidth = 18; g.strokeStyle = KK; g.strokeText(s, 512, y, 900); g.fillStyle = "#e34234"; g.fillText(s, 512, y, 900); }
});
const infoTex = () => ctex("infoBoard", 512, 320, (g) => {
  g.fillStyle = "#2a5a9a"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#f6f2e6"; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296);
  g.fillStyle = "#f6f2e6"; for (let i = 0; i < 6; i++) g.fillRect(50, 60 + i * 40, i % 2 ? 300 : 410, 14);
});

export type Sets = { suryaMat?: THREE.MeshBasicMaterial;  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>; board: THREE.Object3D; beam: THREE.Mesh; beamMat: THREE.ShaderMaterial; halo: THREE.Object3D; haloMat: THREE.MeshBasicMaterial; fence: THREE.Object3D; cord: THREE.Object3D };

const cyl = (r0: number, r1: number, h: number, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n);

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const G = groups.temple;
  const rep = (t: THREE.Texture, x = 1, y = 1) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const grass = lamb({ map: rep(grassHD(), 140, 140), color: "#9ac86a" });
  const M = {
    grass, stone: lamb({ map: ashlarHD("ashlarA", "#e0a55a") }), stone2: lamb({ map: ashlarHD("ashlarB", "#c98a48", 6, 3) }), stone3: lamb({ color: "#b8692f" }),
    frieze: lamb({ map: friezeHD() }), paving: lamb({ map: rep(pavingHD(), 1, 1) }), dark: new THREE.MeshBasicMaterial({ color: "#1a0f14" }),
    gold: twoTone(new THREE.MeshPhongMaterial({ map: goldHD(), specular: "#ffe8a0", shininess: 60, emissive: "#6a3a08" })),
    flag: lamb({ color: "#f28c28", side: THREE.DoubleSide }), mari: lamb({ color: "#ffa41b" }), mari2: lamb({ color: "#ff7f11" }), rose: lamb({ color: "#e34234" }),
    pad: lamb({ color: "#2e7d4f", side: THREE.DoubleSide }), lotus: lamb({ color: "#f7a1b5" }), bark: lamb({ color: "#6a4a32" }),
    palm: lamb({ color: "#3f9a4a", side: THREE.DoubleSide }), palm2: lamb({ color: "#5aae48", side: THREE.DoubleSide }), hill: new THREE.MeshBasicMaterial({ color: "#7fae98" }), hill2: new THREE.MeshBasicMaterial({ color: "#92b8a0" }), hill3: new THREE.MeshBasicMaterial({ color: "#6ea28c" }), canopyD: new THREE.MeshBasicMaterial({ color: "#2f6a3e" }), canopyM: new THREE.MeshBasicMaterial({ color: "#3f8648" }), canopyL: new THREE.MeshBasicMaterial({ color: "#6aa84e" }),
    clay: lamb({ color: "#8a4b2a" }), wood: lamb({ color: "#8a5a32" }), rope: lamb({ color: "#f2e0a0" }), fence: lamb({ color: "#4a7a5a" }),
    tuft: lamb({ color: "#6ab84a" }), tuft2: lamb({ color: "#a2c452" }), tuft3: lamb({ color: "#3f8f4a" }),
    fl1: lamb({ color: "#fff3d8" }), fl2: lamb({ color: "#f5cf3a" }), fl3: lamb({ color: "#f08aa8" }), fl4: lamb({ color: "#b48ae0" }), rock: lamb({ color: "#a39a8c" }), rock2: lamb({ color: "#8b8478" }),
  };
  const b = new Batch();
  const box = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, m: THREE.Material, tile = 2, ry = 0) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    const uv = g.attributes.uv as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
    if (tile) for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const w = ax > 0.5 ? sz : sx, h = ay > 0.5 ? sz : sy; uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile); }
    b.add(g, m, mtx(cx, cy, cz, ry));
  };
  /** a moulded platform (jagati): stacked courses, a frieze band, steps on the east side */
  const platform = (x0: number, x1: number, z0: number, z1: number, h: number, steps = false, sw = 4) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    box(cx, h * 0.12, cz, w + 0.8, h * 0.24, d + 0.8, M.stone3);
    box(cx, h * 0.38, cz, w + 0.4, h * 0.3, d + 0.4, M.stone2);
    box(cx, h * 0.68, cz, w + 0.2, h * 0.3, d + 0.2, M.frieze, h * 1.2);
    box(cx, h * 0.92, cz, w + 0.5, h * 0.16, d + 0.5, M.stone3);
    if (steps) for (let i = 0; i < 6; i++) box(x1 + 0.4 + (5 - i) * 0.32, (i + 0.5) * (h / 6), cz, 0.4 + 0.0, h / 6, sw, M.stone, 1.5);
  };
  /** a small shrine (deri): plinth, pillared cell with a dark door, stepped roof, finial */
  const shrine = (x: number, y: number, z: number, s: number, face = 0) => {
    const q = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, m: THREE.Material) => {
      const c = Math.cos(face), sn = Math.sin(face);
      box(x + (cx * c + cz * sn) * s, y + cy * s, z + (-cx * sn + cz * c) * s, sx * s, sy * s, sz * s, m, 1, face);
    };
    q(0, 0.18, 0, 1.5, 0.36, 1.5, M.stone3); q(0, 0.75, 0, 1.2, 0.8, 1.2, M.stone);
    q(0, 0.68, 0.61, 0.5, 0.62, 0.04, M.dark);
    for (const [px, pz] of [[-0.52, 0.52], [0.52, 0.52]]) q(px, 0.75, pz, 0.16, 0.8, 0.16, M.stone3);
    for (let i = 0; i < 4; i++) q(0, 1.22 + i * 0.2, 0, 1.4 - i * 0.28, 0.2, 1.4 - i * 0.28, i % 2 ? M.stone2 : M.stone);
    b.add(cyl(0.12, 0.02, 0.3, 8), M.gold, mtx(x, y + 2.15 * s, z, 0, [s, s, s]));
  };
  /** a tiered spire (shikhara): stacked tiers that shrink, ribbed corners, amalaka disc + gold kalasha + a saffron pennant */
  const spire = (x: number, y: number, z: number, w: number, h: number, tiers: number) => {
    for (let i = 0; i < tiers; i++) {
      const f = 1 - (i / tiers) * 0.72, th = h / tiers, yy = y + i * th;
      box(x, yy + th * 0.4, z, w * f, th * 0.8, w * f, i % 2 ? M.stone2 : M.stone, 1.6);
      box(x, yy + th * 0.86, z, w * f + 0.3, th * 0.14, w * f + 0.3, M.stone3, 1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(cyl(0.3 * f * w * 0.2, 0.1, th * 0.9, 6), M.stone2, mtx(x + sx * w * f * 0.45, yy + th * 0.45, z + sz * w * f * 0.45));
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(x + sx * w * f * 0.5, yy + th * 0.45, z + sz * w * f * 0.5, sx ? 0.3 : w * f * 0.38, th * 0.7, sz ? 0.3 : w * f * 0.38, M.frieze, th);
    }
    const top = y + h, r = w * 0.22;
    b.add(new THREE.CylinderGeometry(r * 1.2, r * 1.2, r * 0.55, 18), M.stone3, mtx(x, top + r * 0.2, z));
    b.add(new THREE.SphereGeometry(r * 0.55, 12, 8), M.gold, mtx(x, top + r * 0.8, z, 0, [1, 1.3, 1]));
    b.add(cyl(0.05, 0.05, 3.2, 6), M.wood, mtx(x, top + r * 0.6 + 1.6, z));
    const fl = new THREE.BufferGeometry(); fl.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 2.2, -0.4, 0.15, 0, -1.0, 0], 3)); fl.computeVertexNormals();
    b.add(fl, M.flag, mtx(x, top + r * 0.6 + 3.1, z));
  };
  /** an octagonal carved pillar */
  const pillar = (x: number, y: number, z: number, h: number, s = 1) => {
    box(x, y + 0.25 * s, z, 0.85 * s, 0.5 * s, 0.85 * s, M.stone3, 1);
    b.add(cyl(0.34 * s, 0.3 * s, h - 0.9 * s, 8), M.stone, mtx(x, y + 0.5 * s + (h - 0.9 * s) / 2, z));
    for (const t of [0.22, 0.48, 0.72]) { b.add(cyl(0.42 * s, 0.42 * s, 0.16 * s, 8), M.stone3, mtx(x, y + h * t, z)); b.add(cyl(0.38 * s, 0.38 * s, 0.32 * s, 8), M.frieze, mtx(x, y + h * t + 0.24 * s, z)); }
    box(x, y + h - 0.2 * s, z, 0.95 * s, 0.4 * s, 0.95 * s, M.stone3, 1);
    for (const sx of [-1, 1]) box(x + sx * 0.5 * s, y + h - 0.45 * s, z, 0.4 * s, 0.25 * s, 0.4 * s, M.stone2, 1);
  };
  /** marigold garland: a catenary of orange / yellow flower balls with a few red beads */
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const garland = (a: V3, c: V3, sag: number, r = 0.07) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(4, Math.round(L / (r * 1.7)));
    for (let i = 0; i <= n; i++) {
      const u = i / n, y = a[1] + (c[1] - a[1]) * u - sag * 4 * u * (1 - u);
      b.add(sphere, i % 9 === 4 ? M.rose : i % 2 ? M.mari : M.mari2, mtx(a[0] + (c[0] - a[0]) * u, y, a[2] + (c[2] - a[2]) * u, 0, [r, r, r]));
    }
  };

  // ===== ground: grass round a paved court; the tank is a hole in it =====
  const plane = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material, tile = 0) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    if (tile) { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile); }
    b.add(g, m, mtx((x0 + x1) / 2, y, (z0 + z1) / 2));
  };
  const R = 900;
  plane(-R, KX0 - 6, -R, R, -0.02, M.grass); plane(KX1 + 6, R, -R, R, -0.02, M.grass);
  plane(KX0 - 6, KX1 + 6, -R, -KZ - 6, -0.02, M.grass); plane(KX0 - 6, KX1 + 6, KZ + 6, R, -0.02, M.grass);
  // the paved court: round the tank and up to the hall; a ring of paving round the rim
  plane(-18, KX0, -12, 12, 0.0, M.paving, 4); plane(KX1, KX1 + 6, -KZ - 6, KZ + 6, 0.0, M.paving, 4);
  plane(KX0 - 6, KX0, -KZ - 6, -12, 0.0, M.paving, 4); plane(KX0 - 6, KX0, 12, KZ + 6, 0.0, M.paving, 4);
  plane(KX0, KX1, -KZ - 6, -KZ, 0.0, M.paving, 4); plane(KX0, KX1, KZ, KZ + 6, 0.0, M.paving, 4);
  // grass verges between the court and the tank-side lawns
  plane(KX0 - 6, KX0 - 0.0, -KZ - 6, -12.0, 0.005, M.grass); plane(KX0 - 6, KX0, 12, KZ + 6, 0.005, M.grass);

  // ===== the stepped tank (kund) =====
  for (let k = 0; k < KLEV; k++) {
    const x0 = KX0 + k * KIN, x1 = KX1 - k * KIN, z0 = -KZ + k * KIN, z1 = KZ - k * KIN, y = -k * KSTEP, w = KIN, cx = (x0 + x1) / 2, m = k % 2 ? M.stone2 : M.stone;
    box(cx, y - 0.5, z0 + w / 2, x1 - x0, 1.0, w, m); box(cx, y - 0.5, z1 - w / 2, x1 - x0, 1.0, w, m);
    box(x0 + w / 2, y - 0.5, 0, w, 1.0, z1 - z0 - 2 * w, m); box(x1 - w / 2, y - 0.5, 0, w, 1.0, z1 - z0 - 2 * w, m);
    box(cx, y - 0.06, z0 + w, x1 - x0 - 2 * w, 0.1, 0.08, M.stone3, 1); box(cx, y - 0.06, z1 - w, x1 - x0 - 2 * w, 0.1, 0.08, M.stone3, 1);
    if (k === 1 || k === 3 || k === 5) { // geometric flights: little step pyramids on the long sides
      const n = Math.floor((x1 - x0) / 4.2);
      for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; for (const zz of [z0 + w * 0.5, z1 - w * 0.5]) for (let j = 0; j < 3; j++) box(x, y + 0.12 + j * 0.2, zz, 1.9 - j * 0.55, 0.2, w * (0.95 - j * 0.25), j % 2 ? M.stone2 : M.stone3, 1); }
    }
    if (k === 2 || k === 4) { // terraces of small shrines
      const s = k === 4 ? 0.8 : 0.95, n = Math.floor((x1 - x0) / 3.3);
      for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; shrine(x, y, z0 + w * 0.5, s, 0); shrine(x, y, z1 - w * 0.5, s, Math.PI); }
      const m2 = Math.floor((z1 - z0) / 4.0);
      for (let i = 1; i < m2 - 1; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / m2; if (Math.abs(z) < 2.5) continue; shrine(x1 - w * 0.5, y, z, 0.85, -Math.PI / 2); shrine(x0 + w * 0.5, y, z, 0.85, Math.PI / 2); }
    }
  }
  box((KX0 + KX1) / 2, WATER_Y - 1.2, 0, KX1 - KX0 - 2 * (KLEV - 1) * KIN, 1.0, 2 * KZ - 2 * (KLEV - 1) * KIN, M.stone2);
  for (const [x, z] of [[KX0 + 1, -KZ + 1], [KX0 + 1, KZ - 1], [KX1 - 1, -KZ + 1], [KX1 - 1, KZ - 1], [KX1 - 1, 0]] as [number, number][]) shrine(x, 0, z, 1.5, Math.atan2(36 - x, -z) + Math.PI);
  // the water: a mirror of the sunrise sky (water.ts shader: fresnel to the sky colour + the sun glint)
  const wW = KX1 - KX0 - 2 * (KLEV - 1) * KIN + 0.6, wD = 2 * KZ - 2 * (KLEV - 1) * KIN + 0.6;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(wW, wD).rotateX(-Math.PI / 2), waterMat(kundWaterHD("kundWater2", ["#12606b", "#0e4a55", "#ffd8a0"]), 0.6, 1.4));
  water.position.set((KX0 + KX1) / 2, WATER_Y, 0); water.receiveShadow = true; G.add(water);
  // lily pads + lotus flowers (no ink: they read as dots otherwise)
  const nb = new Batch();
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 46), x = (KX0 + KX1) / 2 + Math.cos(a) * rr * wW * 0.46, z = Math.sin(a) * rr * wD * 0.46;
    if (Math.abs(z) < 1.8) continue; // keep the sun's path on the water clear
    const s = 0.3 + ((i * 37) % 10) / 30;
    nb.add(new THREE.CircleGeometry(1, 14, 0.3, Math.PI * 2 - 0.6).rotateX(-Math.PI / 2), M.pad, mtx(x, WATER_Y + 0.02, z, a, [s, 1, s]));
    if (i % 3 === 0) for (let p = 0; p < 6; p++) nb.add(new THREE.ConeGeometry(0.07, 0.22, 5), M.lotus, mtx(x + Math.cos(p) * 0.08, WATER_Y + 0.12, z + Math.sin(p) * 0.08, p, [1, 1, 1], Math.cos(p) * 0.5, Math.sin(p) * 0.5));
  }

  // ===== the torana (ceremonial arch) =====
  for (const s of [-1, 1]) {
    const z = s * 3.2, x = TORANA_X;
    box(x, 0.4, z, 1.3, 0.8, 1.3, M.stone3, 1); b.add(cyl(0.42, 0.38, 6.4, 8), M.stone, mtx(x, 4.0, z));
    for (const t of [1.6, 3.0, 4.4, 5.8]) { b.add(cyl(0.52, 0.52, 0.18, 8), M.stone3, mtx(x, t, z)); b.add(cyl(0.48, 0.48, 0.4, 8), M.frieze, mtx(x, t + 0.3, z)); }
    box(x, 7.4, z, 1.1, 0.5, 1.1, M.stone3, 1);
  }
  for (let i = 0; i < 23; i++) { const a = (Math.PI * i) / 22, r = 3.0; box(TORANA_X, 4.0 + 2.6 * Math.sin(a), r * Math.cos(a), 0.45, 0.42 + 0.12 * (i % 2), 0.42, i % 2 ? M.stone3 : M.stone2, 1, 0); }
  box(TORANA_X, 7.9, 0, 1.0, 0.5, 8.4, M.frieze, 1); box(TORANA_X, 8.3, 0, 1.2, 0.25, 8.8, M.stone3, 1);
  for (let i = 0; i < 9; i++) { box(TORANA_X, 8.75, -3.6 + i * 0.9, 0.6, 0.7, 0.45, M.stone2, 1); b.add(cyl(0.18, 0.04, 0.35, 6), M.stone3, mtx(TORANA_X, 9.25, -3.6 + i * 0.9)); }
  garland([TORANA_X + 0.3, 6.6, -2.9], [TORANA_X + 0.3, 6.6, 2.9], 1.1, 0.08);
  garland([TORANA_X + 0.3, 7.3, -3.2], [TORANA_X + 0.3, 7.3, 3.2], 0.5, 0.07);

  // ===== the pillared hall (sabha mandapa) =====
  platform(HALL_X0, HALL_X1, -6, 6, HALL_Y, true, 4);
  plane(HALL_X0 - 0.2, HALL_X1 + 0.2, -6.1, 6.1, HALL_Y + 0.01, M.paving, 3);
  const top = HALL_Y + 4.6;
  const pts: [number, number][] = [];
  for (const x of [6.0, 8.8, 11.6, 14.4, 16.3]) for (const z of [-5.2, -2.6, 2.6, 5.2]) if (!([8.8, 11.6, 14.4].includes(x) && Math.abs(z) < 3)) pts.push([x, z]);
  for (const x of [8.8, 11.6, 14.4]) pts.push([x, -1.6], [x, 1.6]);
  for (const [x, z] of pts) pillar(x, HALL_Y, z, 4.6);
  const hcx = (HALL_X0 + HALL_X1) / 2 + 0.6;
  box(hcx, top + 0.2, 0, HALL_X1 - HALL_X0 + 1.2, 0.4, 12.0, M.stone3);
  box(hcx, top + 0.65, 0, HALL_X1 - HALL_X0 + 1.0, 0.5, 11.8, M.frieze, 1.2);
  for (let i = 0; i < 6; i++) {
    const f = 1 - i * 0.14;
    box(hcx, top + 1.1 + i * 0.42, 0, (HALL_X1 - HALL_X0 + 1) * f, 0.36, 11.8 * f, i % 2 ? M.stone2 : M.stone);
    for (let k = -3; k <= 3; k++) for (const sz of [-1, 1]) b.add(cyl(0.18, 0.05, 0.3, 6), M.stone3, mtx(hcx + k * 1.6 * f, top + 1.38 + i * 0.42, sz * 5.9 * f));
  }
  b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 16), M.stone3, mtx(hcx, top + 3.8, 0)); b.add(cyl(0.4, 0.1, 0.5, 10), M.gold, mtx(hcx, top + 4.15, 0));
  for (const z of [-5.2, 5.2]) box(hcx, HALL_Y + 0.6, z, HALL_X1 - HALL_X0, 1.2, 0.35, M.frieze, 1.2);
  box(hcx, top - 0.05, 0, HALL_X1 - HALL_X0 + 1.0, 0.1, 11.6, M.stone2);
  // garlands on the hall front + between the inner pillars
  for (const [z0, z1] of [[-5.2, -2.6], [-1.6, 1.6], [2.6, 5.2]] as [number, number][]) garland([16.6, top - 0.5, z0], [16.6, top - 0.5, z1], 0.7, 0.07);
  garland([16.7, top - 0.2, -5.4], [16.7, top - 0.2, 5.4], 1.6, 0.06);
  for (const x of [8.8, 11.6, 14.4]) garland([x, top - 0.4, -1.6], [x, top - 0.4, 1.6], 0.6, 0.06);

  // ===== the sanctum (gudha mandapa) + spire =====
  platform(GUD_X0 - 1.2, GUD_X1 + 3.5, -7.5, 7.5, GUD_Y);
  { const x0 = GUD_X0, x1 = GUD_X1, z0 = -6, z1 = 6, H = 7.5, T = 0.9, cx = (x0 + x1) / 2, y0 = GUD_Y, dw = 1.5, dh = 4.2;
    box(cx, y0 + H / 2, z0 + T / 2, x1 - x0, H, T, M.stone); box(cx, y0 + H / 2, z1 - T / 2, x1 - x0, H, T, M.stone); box(x0 + T / 2, y0 + H / 2, 0, T, H, z1 - z0, M.stone);
    box(x1 - T / 2, y0 + H / 2, (z0 - dw) / 2, T, H, -dw - z0, M.stone); box(x1 - T / 2, y0 + H / 2, (z1 + dw) / 2, T, H, z1 - dw, M.stone);
    box(x1 - T / 2, y0 + dh + (H - dh) / 2, 0, T, H - dh, 2 * dw, M.stone);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) box(x1 + 0.05 + j * 0.12, y0 + dh / 2, s * (dw + 0.15 + j * 0.25), 0.15, dh + 0.3 + j * 0.3, 0.22, j % 2 ? M.stone3 : M.frieze, 1);
    box(x1 + 0.2, y0 + dh + 0.35, 0, 0.35, 0.5, 2 * dw + 1.6, M.frieze, 1);
    box(cx, y0 + 0.05, 0, x1 - x0 - 0.1, 0.1, z1 - z0 - 0.1, M.paving, 2);
    box(cx, y0 + H + 0.2, 0, x1 - x0 + 0.6, 0.4, z1 - z0 + 0.6, M.stone3);
    for (const [t, gg] of [[0.08, 0.3], [0.22, 0.15], [0.5, 0.2], [0.88, 0.3], [0.97, 0.4]] as [number, number][]) {
      box(cx, y0 + H * t, z0 - gg / 2, x1 - x0 + gg, 0.22, gg, M.stone3, 1); box(cx, y0 + H * t, z1 + gg / 2, x1 - x0 + gg, 0.22, gg, M.stone3, 1);
      box(x0 - gg / 2, y0 + H * t, 0, gg, 0.22, z1 - z0 + 2 * gg, M.stone3, 1);
    }
    for (const yy of [0.36, 0.7]) { box(cx, y0 + H * yy, z0 - 0.1, x1 - x0, 1.1, 0.2, M.frieze, 1.1); box(cx, y0 + H * yy, z1 + 0.1, x1 - x0, 1.1, 0.2, M.frieze, 1.1); box(x0 - 0.1, y0 + H * yy, 0, 0.2, 1.1, z1 - z0, M.frieze, 1.1);
      for (const s of [-1, 1]) box(x1 + 0.1, y0 + H * yy, s * (dw + 2.6), 0.2, 1.1, 4.0, M.frieze, 1.1); }
    for (const s of [-1, 1]) { box(cx, y0 + H * 0.5, s * 6.3, 3.2, H * 0.96, 0.6, M.stone); box(x0 - 0.3, y0 + H * 0.5, s * 3.0, 0.6, H * 0.96, 1.6, M.stone); }
    // inside: pillars along the walls, a carved ceiling, the pedestal
    for (const x of [-10.5, -7.0, -3.5, -0.5]) for (const z of [-4.6, 4.6]) pillar(x, y0, z, 6.8, 0.9);
    for (let i = 0; i < 14; i++) box(x0 + 1 + i * 0.95, y0 + 7.0, 0, 0.5, 0.25, 9.8, i % 2 ? M.stone3 : M.frieze, 1);
    // spire over the sanctum + four sub-spires + a front spire over the porch
    spire(cx - 1.2, y0 + H + 0.4, 0, 10, 13, 6);
    for (const s of [-1, 1]) for (const t of [-1, 1]) spire(cx - 1.2 + t * 4.2, y0 + H + 0.4, s * 4.2, 4, 5.5, 4);
    spire(x1 - 0.5, y0 + H + 0.4, 0, 5, 6.5, 4);
    // porch linking hall and sanctum
    for (const s of [-1, 1]) { pillar(x1 + 1.6, y0, s * 2.0, 4.4, 0.75); pillar(x1 + 3.4, y0, s * 2.0, 4.4, 0.75); }
    box(x1 + 2.5, y0 + 4.6, 0, 3.6, 0.5, 5.0, M.frieze, 1);
    garland([x1 + 0.35, y0 + dh + 0.05, -dw - 0.2], [x1 + 0.35, y0 + dh + 0.05, dw + 0.2], 0.55, 0.07);
    garland([x1 + 3.6, y0 + 4.2, -2.0], [x1 + 3.6, y0 + 4.2, 2.0], 0.7, 0.07);
  }
  // the Sun god: pedestal, a standing golden figure (crown, two lotuses raised), the ray halo behind (unlit gold rays, NOINK, glow)
  { const [sx, sy, sz] = SURYA;
    box(sx, sy + 0.45, sz, 1.6, 0.9, 1.8, M.stone3, 1); box(sx + 0.1, sy + 1.0, sz, 1.3, 0.2, 1.5, M.gold, 0);
    const Y = sy + 1.1;
    garland([sx + 0.45, Y + 1.75, sz - 0.42], [sx + 0.45, Y + 1.75, sz + 0.42], 0.55, 0.045);
  }
  const halo = new THREE.Group(); const haloMat = new THREE.MeshBasicMaterial({ map: ctex("suryaHalo", 512, 512, (g) => {
    g.translate(256, 256);
    for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.beginPath(); g.moveTo(-14, 120); g.lineTo(0, 244); g.lineTo(14, 120); g.closePath(); g.fillStyle = i % 2 ? "#ffd27a" : "#f2b33d"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#8a4a12"; g.stroke(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 124, 0, 7); g.fillStyle = "#f2b33d"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#8a4a12"; g.stroke();
    g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fillStyle = "#ffe6a0"; g.fill(); g.beginPath(); g.arc(0, 0, 84, 0, 7); g.lineWidth = 6; g.strokeStyle = "#e09a2a"; g.stroke();
  }), transparent: true, alphaTest: 0.05, color: new THREE.Color(1.6, 1.3, 0.9), side: THREE.DoubleSide });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), haloMat); m.rotation.y = Math.PI / 2; halo.add(m); halo.position.set(SURYA[0] - 0.35, SURYA[1] + 2.9, SURYA[2]); m.layers.set(NOINK); G.add(halo); }

  // the Sun god himself: a painted golden idol (crown, calm face, a lotus in each raised hand, the chariot horses on the base), unlit
  const suryaMat = new THREE.MeshBasicMaterial({ map: suryaTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: new THREE.Color(1.0, 0.92, 0.8) });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.0), suryaMat); m.rotation.y = Math.PI / 2; m.position.set(SURYA[0] - 0.05, SURYA[1] + 1.1 + 1.5, SURYA[2]); m.layers.set(NOINK); m.renderOrder = 1; G.add(m); }
  // ===== lamps (diya stands) in the sanctum + on the hall steps: flames are cast.ts effects =====
  for (const z of [-1.4, 1.4]) { b.add(cyl(0.12, 0.07, 1.0, 8), M.gold, mtx(-8.6, GUD_Y + 0.5, z)); b.add(cyl(0.18, 0.13, 0.1, 12), M.gold, mtx(-8.6, GUD_Y + 1.05, z)); }

  // ===== hills, trees, palms, grass tufts =====
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.2, d = 260 + (i % 3) * 70, r = 70 + (i % 5) * 26;
    b.add(new THREE.SphereGeometry(1, 20, 10), i % 2 ? M.hill : M.hill2, mtx(Math.cos(a) * d, -r * 0.2, Math.sin(a) * d, 0, [r * 1.6, r * (Math.abs(Math.cos(a)) > 0.85 && Math.cos(a) > 0 ? 0.26 : 0.42), r]));
  }
  // layered nearer ridges (darker, fog fades them) + a distant tree line of dark blobs
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.5, d = 150 + (i % 3) * 38, r = 30 + (i % 4) * 12;
    b.add(new THREE.SphereGeometry(1, 16, 8), i % 2 ? M.hill3 : M.hill, mtx(Math.cos(a) * d, -r * 0.55, Math.sin(a) * d, 0, [r * 1.8, r * 0.7, r]));
  }
  for (let i = 0; i < 260; i++) {
    const a = i * 0.0242 + 0.3 * Math.sin(i * 1.7), d = 110 + ((i * 37) % 60), s = 5 + ((i * 53) % 7), j = (i % 3);
    b.add(new THREE.SphereGeometry(1, 8, 6), j === 0 ? M.canopyD : j === 1 ? M.canopyM : M.canopyL, mtx(Math.cos(a) * d, s * 0.55, Math.sin(a) * d, 0, [s * 1.2, s * (0.8 + (i % 4) * 0.15), s * 1.2]));
  }
  const trees: [number, number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, d = 34 + Math.sqrt(i) * 11, x = 18 + Math.cos(a) * d * 1.3, z = Math.sin(a) * d;
    if (x > KX0 - 8 && x < KX1 + 8 && Math.abs(z) < KZ + 8) continue;
    if (x > -20 && x < KX0 && Math.abs(z) < 14) continue;
    trees.push([x, z, i]);
  }
  for (const [x, z, i] of trees) addVeg(b, i % 4 === 0 ? "fat" : i % 5 === 1 ? "tall" : "round", x, -0.02, z, 7 + (i % 6), i * 17, Math.hypot(x - 30, z) > 80 ? 2 : 1);
  /** a coconut palm: a curved segmented trunk, a crown of drooping fronds */
  const palm = (bb: Batch, x: number, z: number, h: number, lean: number, seed: number, y = 0) => {
    let px = x, py = y, pz = z; const n = 7;
    for (let i = 0; i < n; i++) { const u = (i + 1) / n, nx = x + Math.sin(lean) * u * u * h * 0.25, ny = y + u * h, nz = z + Math.cos(lean) * u * u * h * 0.25 * 0.3;
      const dx = nx - px, dy = ny - py, dz = nz - pz, L = Math.hypot(dx, dy, dz);
      const g = cyl(0.24 - u * 0.08, 0.22 - u * 0.08, L * 1.05, 7); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(dx / L, dy / L, dz / L));
      bb.add(g, M.bark, new THREE.Matrix4().compose(V((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2), q, V(1, 1, 1))); px = nx; py = ny; pz = nz; }
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + seed, fr = new THREE.PlaneGeometry(0.9, 3.4, 1, 4);
      const pos = fr.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const v = (pos.getY(i) + 1.7) / 3.4; pos.setX(i, pos.getX(i) * (1 - v * 0.8)); pos.setZ(i, -v * v * 1.5); }
      fr.translate(0, 1.7, 0); fr.computeVertexNormals();
      bb.add(fr, k % 2 ? M.palm : M.palm2, new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.1, a, 0, "YXZ")), V(1, 1, 1))); }
    bb.add(new THREE.SphereGeometry(0.35, 8, 6), M.bark, mtx(px, py - 0.2, pz));
  };
  const palms: [number, number][] = [[-22, -16], [-26, 12], [-8, 18], [4, -16], [12, 17], [58, -22], [60, 20], [18, -24], [40, 26], [44, -27], [-34, -4], [70, 12], [26, 24], [30, -25]];
  palms.forEach(([x, z], i) => palm(b, x, z, 8 + (i % 4) * 1.5, i * 1.3, i));
  /** grass tufts: crossed blade fans, dense on the lawns near the cameras */
  const clump = new THREE.SphereGeometry(1, 7, 5);
  const tuft = (x: number, z: number, s: number, i: number) => { nb.add(clump, i % 3 === 0 ? M.tuft2 : i % 3 === 1 ? M.tuft : M.tuft3, mtx(x, 0.02, z, i * 0.7, [s * 0.5, s * 0.22, s * 0.5])); };
  const rockG = new THREE.DodecahedronGeometry(1, 0);
  let ti = 0;
  for (let i = 0; i < 2600; i++) {
    const x = -30 + ((i * 7919) % 1000) / 1000 * 110, z = -40 + ((i * 104729) % 997) / 997 * 80;
    const onCourt = (x > -18 && x < KX0 && Math.abs(z) < 12) || (x > KX0 - 6 && x < KX1 + 6 && Math.abs(z) < KZ + 6 && !(x < KX0 && Math.abs(z) > 12));
    if (onCourt) continue;
    if (x > 55 && x < 66 && z > -4 && z < 10) continue; // keep the lens clear on line 4
    const jx = (((i * 613) % 100) / 100 - 0.5) * 1.6, jz = (((i * 389) % 100) / 100 - 0.5) * 1.6;
    tuft(x + jx, z + jz, 0.55 + ((i * 31) % 10) / 9, ti++);
  }
  // flower patches (small clusters), bushes and rocks scattered on the lawns, clear of the court and the camera lanes
  for (let p = 0; p < 46; p++) {
    const cx = -30 + ((p * 7727) % 1000) / 1000 * 110, cz = -40 + ((p * 5413) % 997) / 997 * 80;
    const onC = (cx > -20 && cx < KX0 + 2 && Math.abs(cz) < 14) || (cx > KX0 - 8 && cx < KX1 + 8 && Math.abs(cz) < KZ + 8) || (cx > 53 && cx < 68 && cz > -6 && cz < 12);
    if (onC) continue;
    const fm = [M.fl1, M.fl2, M.fl3, M.fl4][p % 4];
    for (let k = 0; k < 14; k++) { const a = k * 2.4, d = 0.15 + ((k * 37) % 10) / 10 * 1.0; nb.add(clump, fm, mtx(cx + Math.cos(a) * d, 0.14, cz + Math.sin(a) * d, 0, [0.09, 0.09, 0.09])); }
    if (p % 3 === 0) addVeg(b, "bush", cx + 2, 0, cz + 1.5, 1.2 + (p % 4) * 0.25, p * 31, 1);
    if (p % 4 === 1) { const rs = 0.35 + (p % 5) * 0.12; b.add(rockG, p % 2 ? M.rock : M.rock2, mtx(cx - 1.6, rs * 0.3, cz - 1, p, [rs * 1.3, rs * 0.7, rs])); }
  }
  // (court-edge pots removed: they sat in camera lanes)
  for (const [x, z] of [[KX0 - 3, -KZ - 3], [KX0 - 3, KZ + 3], [KX1 + 3, -KZ - 3], [KX1 + 3, KZ + 3]] as [number, number][]) {
    b.add(cyl(0.08, 0.06, 6.5, 6), M.wood, mtx(x, 3.25, z)); b.add(new THREE.PlaneGeometry(1.5, 0.9), M.flag, mtx(x + 0.8, 5.9, z));
  }
  b.build(G);
  { const ng = new THREE.Group(); nb.build(ng); ng.traverse((o) => o.layers.set(NOINK)); G.add(ng); }

  // ===== foreground + story props (positioned by world.ts) =====
  const fg: Record<string, THREE.Object3D> = {};
  { const fb = new Batch(), o = new THREE.Group(); // a marigold bush + pot
    fb.add(cyl(0.35, 0.45, 0.6, 12), M.clay, mtx(0, 0.3, 0)); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.15 + (i % 7) * 0.05; fb.add(sphere, i % 3 ? M.mari : M.mari2, mtx(Math.cos(a) * r, 0.65 + (i % 5) * 0.08, Math.sin(a) * r, 0, [0.09, 0.09, 0.09])); }
    fb.add(new THREE.SphereGeometry(0.42, 10, 8), M.tuft3, mtx(0, 0.62, 0, 0, [1, 0.6, 1])); fb.build(o); o.visible = false; G.add(o); fg.marigold = o; }
  { const fb = new Batch(), o = new THREE.Group(); palm(fb, 0, 0, 7.5, 0.6, 3); fb.build(o); o.visible = false; G.add(o); fg.palm = o; }
  // PLEASE SUBSCRIBE board on two posts (the hold), unlit painted face
  const board = new THREE.Group();
  { const bb = new Batch(); bb.add(new THREE.BoxGeometry(2.3, 1.45, 0.08), M.wood, mtx(0, 1.85, 0)); for (const s of [-1, 1]) bb.add(new THREE.BoxGeometry(0.1, 1.3, 0.1), M.wood, mtx(s * 0.95, 0.65, 0)); bb.build(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.36), new THREE.MeshBasicMaterial({ map: boardTex(), color: new THREE.Color(1.05, 1.0, 0.95) })); face.position.set(0, 1.85, 0.05); face.layers.set(NOINK); board.add(face); }
  board.scale.setScalar(0.66); board.visible = false; G.add(board);
  // today: the fence + the blue info board (shot 13)
  const fence = new THREE.Group();
  { const fb = new Batch(); for (let i = 0; i < 30; i++) fb.add(cyl(0.05, 0.05, 1.0, 6), M.fence, mtx(14 + i * 1.8, 0.5, 21.2)); fb.add(new THREE.BoxGeometry(53, 0.06, 0.06), M.fence, mtx(40.1, 0.85, 21.2)); fb.add(new THREE.BoxGeometry(53, 0.06, 0.06), M.fence, mtx(40.1, 0.45, 21.2));
    for (const s of [-1, 1]) fb.add(new THREE.BoxGeometry(0.08, 1.0, 0.08), M.fence, mtx(33.6 + s * 0.7, 0.5, 20.6)); fb.build(fence);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({ map: infoTex() })); f2.position.set(33.6, 1.4, 20.66); f2.rotation.y = Math.PI; f2.layers.set(NOINK); fence.add(f2);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 0.06), M.fence); back.position.set(33.6, 1.4, 20.6); fence.add(back); }
  fence.visible = false; G.add(fence);
  // the sighting cord and stakes along the axis (lines 3-4)
  const cord = new THREE.Group();
  { const cb = new Batch(); for (let x = -14; x <= 60; x += 5) { const y = x > -14 && x < 18 ? (x < 3 ? GUD_Y : HALL_Y) : 0; if (x > KX0 - 0.5 && x < KX1 + 0.5) continue; cb.add(cyl(0.05, 0.03, 1.0, 6), M.wood, mtx(x, y + 0.5, 0)); }
    const L = 74, g = cyl(0.018, 0.018, L, 5); g.rotateZ(Math.PI / 2); cb.add(g, M.rope, mtx(23, 1.6, 0, 0, [1, 1, 1], 0, -0.008));
    cb.build(cord); }
  cord.visible = false; G.add(cord);
  // the sun beam along the axis: a soft additive slab of warm light (NOINK), x-extent set per frame in world.ts
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uX0: { value: -11 }, uX1: { value: 60 }, uK: { value: 0 }, uCol: { value: new THREE.Color(1.0, 0.78, 0.46) } },
    vertexShader: "varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uX0, uX1, uK; uniform vec3 uCol; varying vec3 vW; varying vec2 vUv;
      void main(){ float x = vW.x; if (x < uX0) discard; float head = smoothstep(uX0, uX0 + 3.0, x) * smoothstep(3.0, 12.0, distance(cameraPosition, vW));
        float across = 1.0 - pow(abs(vUv.y * 2.0 - 1.0), 1.6);
        float a = uK * head * across * 0.62 * (0.8 + 0.2 * sin(x * 0.7));
        gl_FragColor = vec4(uCol, clamp(a, 0.0, 1.0)); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.4, 40, 1), beamMat);
  beam.layers.set(NOINK); beam.renderOrder = 4; beam.frustumCulled = false; G.add(beam);
  return { groups, fg, board, beam, beamMat, halo, haloMat, fence, cord };
};
