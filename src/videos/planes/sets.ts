// The five places of the planes short, built procedurally in the bridge style (Batch-merged pieces, painted HD canvas
// textures, two-tone shading): the sunny airfield (apron, hangar, tower, parked bombers, crates, drums), the hangar
// with the dial scale, the wood-and-brick ops room with the HITS board, the purple-dusk runway with the tally board,
// and the classroom desk + bin with the phones. Dynamic painted faces (board, dial, tally) are unlit canvases.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch, boxGeo, V } from "./build";
import { ctex, rng, jit, grassHD, planksHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { HOLES, ENGINES, fusR } from "./bomber";
import { SET_AT, SetName, V3, BOARD, BOARD_W, BOARD_H, PIN_WING, PIN_TAIL, PIN_ALL } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters, k = 0.3) => twoTone(new THREE.MeshPhongMaterial(p), k);
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(...s));
const tex = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.anisotropy = 16; c.needsUpdate = true; return c; };

// ---------------- painted textures ----------------
const concreteHD = () => ctex("concreteHD", 2048, 2048, (g, r) => {
  // apron slabs 6 m (texture = 24 m): warm sunlit concrete, tar joints, oil stains, tyre marks
  const W = 2048, s = W / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = jit(r, "#cdb38c", 0.05, 4, 0.12); g.fillRect(i * s, j * s, s, s); }
  for (let k = 0; k < 2600; k++) { g.fillStyle = r() < 0.5 ? "rgba(90,70,50,0.07)" : "rgba(255,250,235,0.08)"; const w = 2 + r() * 7; g.fillRect(r() * W, r() * W, w, w); }
  for (let k = 0; k < 14; k++) {
    const x = r() * W, y = r() * W, rr = 30 + r() * 110, gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, "rgba(60,48,36,0.28)"); gr.addColorStop(1, "rgba(60,48,36,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  g.strokeStyle = "rgba(40,32,26,0.75)"; g.lineWidth = 7;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
  g.strokeStyle = "rgba(255,250,235,0.25)"; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s + 5, 0); g.lineTo(i * s + 5, W); g.stroke(); }
});
const asphaltHD = () => ctex("asphaltHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#6e6a6c"; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 5000; k++) { g.fillStyle = r() < 0.5 ? "rgba(30,28,32,0.15)" : "rgba(230,225,230,0.08)"; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 2 + r() * 3); }
  g.fillStyle = "#e9e3d2"; for (let y = 40; y < 1024; y += 256) g.fillRect(492, y, 40, 150);
});
const corrugatedHD = (key: string, col: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, "rgba(0,0,0,0.16)"); gr.addColorStop(0.5, "rgba(255,255,255,0.1)"); gr.addColorStop(1, "rgba(0,0,0,0.16)"); g.fillStyle = gr; g.fillRect(x, 0, 32, 1024); }
  for (let y = 0; y < 1024; y += 256) { g.fillStyle = "rgba(30,30,30,0.35)"; g.fillRect(0, y, 1024, 4); }
  for (let k = 0; k < 30; k++) { const x = r() * 1024, y = r() * 1024; const gr = g.createLinearGradient(x, y, x, y + 200); gr.addColorStop(0, "rgba(120,70,40,0.18)"); gr.addColorStop(1, "rgba(120,70,40,0)"); g.fillStyle = gr; g.fillRect(x, y, 10 + r() * 20, 200); }
});
const brickHD = () => ctex("brickHD2", 1024, 1024, (g, r) => {
  g.fillStyle = "#8a6a5a"; g.fillRect(0, 0, 1024, 1024);
  const bw = 128, bh = 48;
  for (let row = 0; row * bh < 1024; row++) for (let i = -1; i * bw < 1024; i++) {
    g.fillStyle = jit(r, "#a5553f", 0.12, 6, 0.15); const x = i * bw + (row % 2 ? bw / 2 : 0);
    g.fillRect(x + 4, row * bh + 4, bw - 8, bh - 8);
    g.fillStyle = "rgba(255,230,200,0.08)"; g.fillRect(x + 4, row * bh + 4, bw - 8, 6);
  }
});
const woodWallHD = () => ctex("woodWallHD", 1024, 1024, (g, r) => {
  // horizontal tongue-and-groove boards, warm honey wood
  for (let y = 0; y < 1024; y += 64) {
    g.fillStyle = jit(r, "#c08a52", 0.08, 4, 0.12); g.fillRect(0, y, 1024, 64);
    for (let k = 0; k < 20; k++) { g.strokeStyle = "rgba(110,60,30,0.18)"; g.lineWidth = 2; g.beginPath(); const yy = y + 6 + r() * 52; g.moveTo(0, yy); g.bezierCurveTo(300, yy + 6 * (r() - 0.5), 700, yy + 6 * (r() - 0.5), 1024, yy); g.stroke(); }
    g.fillStyle = "rgba(50,25,10,0.7)"; g.fillRect(0, y, 1024, 4);
    g.fillStyle = "rgba(255,230,190,0.15)"; g.fillRect(0, y + 4, 1024, 3);
  }
});
const plasterHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 600; k++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.05)"; const w = 4 + r() * 30; g.fillRect(r() * 512, r() * 512, w, w * 0.6); }
});
const windowTex = (key: string, sky: [string, string]) => ctex(key, 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(160, 180, 90, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(360, 120, 70, 26, 0, 0, 7); g.fill();
  g.fillStyle = "#5c7a4a"; g.fillRect(0, 400, 512, 112);
  g.strokeStyle = "#3a2618"; g.lineWidth = 22; g.strokeRect(11, 11, 490, 490);
  g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
});
const signTex = (key: string, text: string, bg: string, fg: string, w = 512, h = 192) => ctex(key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.5)}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
});
const hazardTex = () => ctex("hazard", 256, 256, (g) => {
  g.fillStyle = "#f0c032"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#26231f";
  for (let k = -256; k < 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 32, 0); g.lineTo(k + 32 + 256, 256); g.lineTo(k + 256, 256); g.fill(); }
});
const crateTex = () => ctex("crateHD", 512, 512, (g, r) => {
  for (let y = 0; y < 512; y += 85) { g.fillStyle = jit(r, "#b48a55", 0.08); g.fillRect(0, y, 512, 85); g.fillStyle = "rgba(60,35,15,0.6)"; g.fillRect(0, y, 512, 4); }
  g.strokeStyle = "#6a4626"; g.lineWidth = 34; g.strokeRect(17, 17, 478, 478); g.beginPath(); g.moveTo(30, 30); g.lineTo(482, 482); g.stroke();
  g.fillStyle = "#2c2a22"; g.font = "bold 54px Arial"; g.textAlign = "center"; g.fillText("U.S. ARMY", 256, 160);
});
const drumTex = (col: string) => ctex("drum" + col, 512, 256, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 256);
  for (const y of [60, 190]) { g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, y, 512, 8); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y + 8, 512, 4); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(90,60,40,0.15)"; g.fillRect(r() * 512, r() * 256, 4 + r() * 10, 2 + r() * 6); }
  g.fillStyle = "#f1ece0"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("100 OCT", 128, 140);
});
const chalkboardTex = () => ctex("chalkboard", 1024, 640, (g, r) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, 1024, 640);
  for (let k = 0; k < 60; k++) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(r() * 1024, r() * 640, 80 + r() * 200, 20 + r() * 60); }
  g.strokeStyle = "rgba(240,240,230,0.7)"; g.lineWidth = 5; g.font = "bold 70px 'Comic Sans MS', Arial"; g.fillStyle = "rgba(240,240,230,0.75)";
  g.fillText("2 + 2 = 4", 90, 170); g.fillText("x² - 9", 520, 330);
  g.beginPath(); g.moveTo(90, 420); g.bezierCurveTo(300, 330, 500, 560, 900, 430); g.stroke();
});

// ---------------- the board (HITS) ----------------
type Pin = { x: number; z: number };
const inWing = (x: number, z: number) => {
  const ax = Math.abs(x); if (ax < 1.2 || ax > 15.3) return false;
  const le = 1.95 - 0.14 * (ax - 1), ch = 5.6 + (2.4 - 5.6) * ((ax - 1) / 14.8);
  return z < le - 0.15 && z > le - ch + 0.15;
};
const nearEng = (x: number, z: number) => ENGINES.some((e) => Math.abs(Math.abs(x) - e.x) < 1.15 && z > -3.6);
const inFus = (x: number, z: number) => z > -12 && z < 6.5 && Math.abs(x) < fusR(z) * 0.85;
const inTail = (x: number, z: number) => z < -9.4 && z > -12.2 && Math.abs(x) < 5.3 - (z < -11.6 ? 4 * (-11.6 - z) : 0) && Math.abs(x) > 0.5;
/** pins: the first wave mirrors the chalked holes on the wings, then the tail, then everywhere but the engines */
export const PINS: Pin[] = (() => {
  const r = rng(77), out: Pin[] = [];
  for (const h of HOLES) if (h.part === "wingB" || h.part === "wingT") out.push({ x: h.plan[0], z: h.plan[1] });
  while (out.length < PIN_WING) { const x = (r() * 2 - 1) * 15, z = 2 - r() * 6; if (inWing(x, z) && !nearEng(x, z)) out.push({ x, z }); }
  while (out.length < PIN_TAIL) { const x = (r() * 2 - 1) * 5.4, z = -9.4 - r() * 2.9; if (inTail(x, z) || (Math.abs(x) < 0.5 && inFus(x, z))) out.push({ x, z }); }
  for (const h of HOLES) if (h.part === "fus") out.push({ x: h.plan[0], z: h.plan[1] });
  while (out.length < PIN_ALL) {
    const x = (r() * 2 - 1) * 15.5, z = 7 - r() * 19.5;
    if ((inWing(x, z) || inFus(x, z) || inTail(x, z)) && !nearEng(x, z) && !(z > 4.5 && Math.abs(x) < 1.3)) out.push({ x, z });
  }
  return out;
})();
const BW = 2048, BH = Math.round((2048 * BOARD_H) / BOARD_W);
/** plan (x, z) -> board canvas px (matches story.boardPt) */
const bpx = (x: number, z: number): [number, number] => [BW / 2 + (x / 34) * BW * 0.94, BH / 2 - ((z + 0.9) / 24.5) * BH * 0.9];
const planOutline = (g: CanvasRenderingContext2D) => {
  const S = (BW * 0.94) / 34;
  g.lineJoin = "round"; g.lineCap = "round";
  // wings
  g.beginPath();
  const wpts: [number, number][] = [];
  for (let i = 0; i <= 30; i++) { const ax = 1 + (14.8 * i) / 30; wpts.push([ax, 1.95 - 0.14 * (ax - 1)]); }
  for (let i = 30; i >= 0; i--) { const ax = 1 + (14.8 * i) / 30, ch = 5.6 + (2.4 - 5.6) * ((ax - 1) / 14.8); wpts.push([ax, 1.95 - 0.14 * (ax - 1) - ch]); }
  for (const s of [-1, 1]) { g.moveTo(...bpx(s * wpts[0][0], wpts[0][1])); for (const [x, z] of wpts) g.lineTo(...bpx(s * x, z)); g.closePath(); }
  // tailplanes
  for (const s of [-1, 1]) { const tp: [number, number][] = [[0.5, -9.2], [3.4, -9.95], [5.5, -11.05], [5.6, -11.6], [4.6, -12.15], [0.5, -12.3]]; g.moveTo(...bpx(s * tp[0][0], tp[0][1])); for (const [x, z] of tp) g.lineTo(...bpx(s * x, z)); g.closePath(); }
  g.fillStyle = "rgba(60,80,120,0.06)"; g.fill(); g.strokeStyle = "#2b3a5e"; g.lineWidth = 7; g.stroke();
  // fuselage
  g.beginPath();
  for (let i = 0; i <= 60; i++) { const z = 10.7 - (23.1 * i) / 60; g.lineTo(...bpx(fusR(Math.min(9.6, z)) * (z > 9.6 ? Math.cos(((z - 9.6) / 1.15) * 1.4) : 1), z)); }
  for (let i = 60; i >= 0; i--) { const z = 10.7 - (23.1 * i) / 60; g.lineTo(...bpx(-fusR(Math.min(9.6, z)) * (z > 9.6 ? Math.cos(((z - 9.6) / 1.15) * 1.4) : 1), z)); }
  g.closePath(); g.fillStyle = "rgba(240,236,222,1)"; g.fill(); g.strokeStyle = "#2b3a5e"; g.lineWidth = 7; g.stroke();
  // engines (nacelles) + props
  for (const e of ENGINES) for (const s of [-1, 1]) {
    const [cx, cy] = bpx(s * e.x, e.zf - 2.2);
    g.beginPath(); g.ellipse(cx, cy, 0.78 * S, 2.6 * S, 0, 0, 7); g.fillStyle = "#f0ece0"; g.fill(); g.lineWidth = 6; g.stroke();
    const [px, py] = bpx(s * e.x, e.zf + 0.25); g.beginPath(); g.moveTo(px - 1.8 * S, py); g.lineTo(px + 1.8 * S, py); g.lineWidth = 5; g.stroke();
  }
  // fin seen from above + centre line
  g.beginPath(); g.moveTo(...bpx(0, -1.5)); g.lineTo(...bpx(0, -12.5)); g.lineWidth = 4; g.setLineDash([18, 12]); g.stroke(); g.setLineDash([]);
};
export type BoardState = { n: number; tail: number; hl: number };
export class Board {
  mesh: THREE.Mesh; private cv: HTMLCanvasElement; private t: THREE.CanvasTexture; private key = "";
  constructor(parent: THREE.Object3D) {
    this.cv = document.createElement("canvas"); this.cv.width = BW; this.cv.height = BH;
    this.t = new THREE.CanvasTexture(this.cv); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 16;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), new THREE.MeshBasicMaterial({ map: this.t, color: new THREE.Color(0.93, 0.9, 0.86) }));
    this.mesh.position.set(...BOARD); this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  set(s: BoardState) {
    const key = `${s.n}|${Math.round(s.tail * 20)}|${Math.round(s.hl * 20)}`;
    if (key === this.key) return;
    this.key = key;
    const g = this.cv.getContext("2d")!, r = rng(5);
    // paper + faint grid
    g.fillStyle = "#f1ead6"; g.fillRect(0, 0, BW, BH);
    for (let k = 0; k < 400; k++) { g.fillStyle = "rgba(150,120,80,0.04)"; g.fillRect(r() * BW, r() * BH, 30 + r() * 80, 20 + r() * 40); }
    g.strokeStyle = "rgba(90,120,170,0.16)"; g.lineWidth = 2;
    for (let x = 0; x < BW; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, BH); g.stroke(); }
    for (let y = 0; y < BH; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); }
    planOutline(g);
    // the paper tail turning red
    if (s.tail > 0) {
      g.save(); g.globalAlpha = 0.75 * s.tail; g.fillStyle = "#d6372e";
      for (const sd of [-1, 1]) { const tp: [number, number][] = [[0.3, -9.2], [3.4, -9.95], [5.5, -11.05], [5.6, -11.6], [4.6, -12.15], [0.3, -12.3]]; g.beginPath(); for (const [x, z] of tp) g.lineTo(...bpx(sd * x, z)); g.closePath(); g.fill(); }
      g.beginPath(); for (let z = -8.6; z >= -12.4; z -= 0.2) g.lineTo(...bpx(fusR(z), z)); for (let z = -12.4; z <= -8.6; z += 0.2) g.lineTo(...bpx(-fusR(z), z)); g.closePath(); g.fill();
      g.restore();
    }
    // title + counter
    g.fillStyle = "#2b3a5e"; g.font = "bold 150px 'Arial Black', Arial"; g.textAlign = "left"; g.fillText("HITS", 70, 175);
    g.font = "bold 46px Arial"; g.fillText("B-17  RETURNED AIRCRAFT", 76, 240);
    g.fillStyle = "#1e1e22"; g.fillRect(BW - 420, 60, 350, 150);
    g.fillStyle = "#ffd25a"; g.font = "bold 120px 'Courier New', monospace"; g.textAlign = "center";
    g.fillText(s.n >= PIN_ALL ? "400+" : String(s.n).padStart(3, "0"), BW - 245, 180);
    // pins: shadow, red head, highlight
    for (let i = 0; i < s.n && i < PINS.length; i++) {
      const [x, y] = bpx(PINS[i].x, PINS[i].z), j = (rng(i + 9)() - 0.5) * 6;
      g.fillStyle = "rgba(40,20,20,0.35)"; g.beginPath(); g.arc(x + 7, y + 8, 12, 0, 7); g.fill();
      g.fillStyle = "#cf2a24"; g.beginPath(); g.arc(x + j, y, 13, 0, 7); g.fill();
      g.fillStyle = "#ff8a7a"; g.beginPath(); g.arc(x + j - 4, y - 4, 4.5, 0, 7); g.fill();
    }
    // the empty engine spots, ringed in pencil (line 11)
    if (s.hl > 0) {
      g.save(); g.globalAlpha = s.hl; g.strokeStyle = "#2b3a5e"; g.lineWidth = 8; g.setLineDash([26, 16]);
      for (const e of ENGINES) for (const sd of [-1, 1]) { const [cx, cy] = bpx(sd * e.x, e.zf - 1.4); g.beginPath(); g.ellipse(cx, cy, 70, 120, 0, 0, 7); g.stroke(); }
      g.setLineDash([]); g.font = "bold 90px Arial"; g.fillStyle = "#2b3a5e"; g.textAlign = "center";
      for (const sd of [-1, 1]) { const [cx, cy] = bpx(sd * 6.15, 7.2); g.fillText("?", cx, cy); }
      g.restore();
    }
    this.t.needsUpdate = true;
  }
}

// ---------------- the dial scale (hangar) ----------------
const dialTex = () => ctex("dialFace", 1024, 1024, (g) => {
  g.fillStyle = "#f4efe0"; g.beginPath(); g.arc(512, 512, 500, 0, 7); g.fill();
  g.strokeStyle = "#2a2a2a"; g.lineWidth = 26; g.beginPath(); g.arc(512, 512, 488, 0, 7); g.stroke();
  // red zone
  g.strokeStyle = "#d33a2c"; g.lineWidth = 60; g.beginPath(); g.arc(512, 512, 400, -Math.PI / 2 + 1.6 * Math.PI * 0.8, -Math.PI / 2 + 1.6 * Math.PI, false); g.stroke();
  g.fillStyle = "#222"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 64px Arial";
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 - 0.8 * Math.PI + (i / 40) * 1.6 * Math.PI, big = i % 5 === 0;
    g.lineWidth = big ? 10 : 5; g.strokeStyle = "#222";
    g.beginPath(); g.moveTo(512 + Math.cos(a) * 440, 512 + Math.sin(a) * 440); g.lineTo(512 + Math.cos(a) * (big ? 370 : 400), 512 + Math.sin(a) * (big ? 370 : 400)); g.stroke();
    if (big) g.fillText(String(i * 25), 512 + Math.cos(a) * 300, 512 + Math.sin(a) * 300);
  }
  g.font = "bold 56px Arial"; g.fillText("LBS", 512, 700);
});
export const DIAL_A = (u: number) => -0.8 * Math.PI + u * 1.6 * Math.PI; // needle angle for 0..1 of full scale

// ---------------- the tally board (dusk) ----------------
export class Tally {
  mesh: THREE.Mesh; private cv: HTMLCanvasElement; private t: THREE.CanvasTexture; private key = "";
  constructor(parent: THREE.Object3D, pos: V3, yaw: number) {
    this.cv = document.createElement("canvas"); this.cv.width = 1024; this.cv.height = 768;
    this.t = new THREE.CanvasTexture(this.cv); this.t.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.125), new THREE.MeshBasicMaterial({ map: this.t, color: new THREE.Color(0.8, 0.78, 0.92) }));
    this.mesh.position.set(...pos); this.mesh.rotation.y = yaw; this.mesh.layers.set(NOINK); parent.add(this.mesh);
  }
  set(home: number, nine: number) {
    const key = `${home}|${Math.round(nine * 10)}`;
    if (key === this.key) return;
    this.key = key;
    const g = this.cv.getContext("2d")!, r = rng(3);
    g.fillStyle = "#26352f"; g.fillRect(0, 0, 1024, 768);
    for (let k = 0; k < 50; k++) { g.fillStyle = "rgba(255,255,255,0.035)"; g.fillRect(r() * 1024, r() * 768, 100 + r() * 200, 30 + r() * 60); }
    g.strokeStyle = "#7a5634"; g.lineWidth = 40; g.strokeRect(20, 20, 984, 728);
    g.fillStyle = "rgba(245,245,235,0.92)"; g.font = "bold 74px Arial"; g.textAlign = "left";
    g.fillText("DUE BACK", 90, 160); g.fillText("HOME", 90, 470);
    g.font = "bold 190px Arial"; g.fillText("12", 640, 230);
    // tally marks (gates of five)
    g.strokeStyle = "rgba(245,245,235,0.92)"; g.lineWidth = 16; g.lineCap = "round";
    for (let i = 0; i < home; i++) {
      const gate = Math.floor(i / 5), k = i % 5, x0 = 90 + gate * 250;
      g.beginPath();
      if (k < 4) { g.moveTo(x0 + k * 46, 530); g.lineTo(x0 + k * 46 + 6, 680); } else { g.moveTo(x0 - 20, 640); g.lineTo(x0 + 175, 560); }
      g.stroke();
    }
    if (nine > 0) {
      g.globalAlpha = nine; g.font = "bold 220px Arial"; g.fillStyle = "#ffd25a"; g.fillText("9", 700, 680);
      g.strokeStyle = "#ffd25a"; g.lineWidth = 12; g.beginPath(); g.ellipse(762, 600, 120, 130, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    this.t.needsUpdate = true;
  }
}

// ---------------- phones ----------------
const phoneScreen = (kind: "ok" | "crack" | "crack2") => ctex("phone_" + kind, 256, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 256, 512); gr.addColorStop(0, "#2a3c66"); gr.addColorStop(1, "#141a2e");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(255,255,255,0.14)"; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) g.fillRect(28 + i * 54, 60 + j * 70, 38, 38);
  if (kind !== "ok") {
    const cx = kind === "crack" ? 90 + r() * 60 : 170, cy = kind === "crack" ? 140 : 380;
    g.strokeStyle = "rgba(240,248,255,0.95)"; g.lineWidth = 3.5;
    for (let k = 0; k < 11; k++) {
      let x = cx, y = cy, a = (k / 11) * Math.PI * 2 + r() * 0.4; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 7; s++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * (20 + r() * 30); y += Math.sin(a) * (20 + r() * 30); g.lineTo(x, y); }
      g.stroke();
    }
    g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(cx, cy, 14 + k * 9, r() * 6, r() * 6 + 1.2); g.stroke(); }
  }
});

// ---------------- sets ----------------
export type Sets = {
  groups: Record<SetName, THREE.Group>; board: Board; tally: Tally; needle: THREE.Object3D; plates: THREE.Mesh[];
  lantern: THREE.Mesh; lanternHalo: THREE.Sprite; fg: Record<string, THREE.Object3D>; ladder: THREE.Group; taxiDust: THREE.Mesh[];
};
const halo = () => ctex("halo", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const treeClump = (b: Batch, m: THREE.Material, trunk: THREE.Material, x: number, z: number, s: number, r: () => number) => {
  b.add(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 3 * s, 8), trunk, mtx(x, 1.5 * s, z));
  for (let k = 0; k < 4; k++) { const g = new THREE.IcosahedronGeometry((1.9 + r() * 0.8) * s, 1); b.add(g, m, mtx(x + (r() - 0.5) * 2.2 * s, (3.6 + r() * 1.6) * s, z + (r() - 0.5) * 2.2 * s)); }
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const groups = Object.fromEntries((["air", "hangar", "ops", "dusk", "class"] as SetName[]).map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const r = rng(11);
  const M = {
    concrete: lamb({ map: tex(concreteHD(), 1, 1) }), grass: lamb({ map: tex(grassHD(), 1, 1) }),
    hangarWall: lamb({ map: corrugatedHD("corrOlive", "#8c8f6a") }), hangarRoof: lamb({ map: corrugatedHD("corrGrey", "#9a9a92") }),
    dark: lamb({ color: "#2c2a28" }), brick: lamb({ map: brickHD() }), cream: lamb({ map: plasterHD("plasterCream", "#e7dcc3") }),
    wood: lamb({ map: woodWallHD() }), floor: lamb({ map: planksHD() }), trim: lamb({ color: "#5a3a22" }), white: lamb({ color: "#efe9dc" }),
    olive: lamb({ color: "#6b7244" }), metal: phong({ color: "#8d9298", specular: "#aaaaaa", shininess: 40 }), steelDark: phong({ color: "#3f4348", specular: "#888888", shininess: 50 }),
    leaf: lamb({ color: "#6f9a4a" }), leaf2: lamb({ color: "#5d8a40" }), trunk: lamb({ color: "#6a4a30" }), hazard: lamb({ map: hazardTex() }),
    crate: lamb({ map: crateTex() }), drumR: lamb({ map: drumTex("#b2442e") }), drumO: lamb({ map: drumTex("#5f6a3a") }),
    yellow: lamb({ color: "#e8b830" }), asphalt: lamb({ map: tex(asphaltHD(), 1, 6) }), duskGrass: lamb({ color: "#6a7a55" }),
    green: lamb({ map: chalkboardTex() }), desk: lamb({ map: tex(woodWallHD(), 0.5, 0.5) }), plate: phong({ color: "#5a5e62", specular: "#999999", shininess: 30 }),
  };
  M.concrete.map!.repeat.set(10, 10); M.grass.map!.repeat.set(60, 60); M.floor.map!.repeat.set(3, 3);
  for (const m of [M.concrete, M.grass, M.floor]) m.map!.needsUpdate = true;
  const fg: Record<string, THREE.Object3D> = {};

  // ===== airfield =====
  {
    const b = new Batch(), G = groups.air;
    const ground = new THREE.PlaneGeometry(1600, 1600); ground.rotateX(-Math.PI / 2);
    b.add(ground, M.grass);
    const apron = new THREE.PlaneGeometry(240, 240); apron.rotateX(-Math.PI / 2);
    b.add(apron, M.concrete, mtx(-20, 0.01, -40));
    // hangar: corrugated arched shed facing +z, open dark doorway with hazard posts
    const hz = -82, hw = 64, hd = 44, hh = 14;
    b.add(boxGeo(V(-hw / 2, 0, hz - hd), V(-hw / 2 + 1, hh, hz), 8), M.hangarWall);
    b.add(boxGeo(V(hw / 2 - 1, 0, hz - hd), V(hw / 2, hh, hz), 8), M.hangarWall);
    b.add(boxGeo(V(-hw / 2, 0, hz - hd), V(hw / 2, hh, hz - hd + 1), 8), M.hangarWall);
    const roof = new THREE.CylinderGeometry(hw / 2 + 0.5, hw / 2 + 0.5, hd + 1, 48, 1, true, -Math.PI / 2, Math.PI); roof.rotateX(Math.PI / 2); roof.scale(1, 0.32, 1);
    b.add(roof, M.hangarRoof, mtx(0, hh, hz - hd / 2));
    const gable = new THREE.CircleGeometry(hw / 2 + 0.5, 48, 0, Math.PI); gable.scale(1, 0.32, 1);
    b.add(gable, M.hangarWall, mtx(0, hh, hz + 0.3));
    b.add(boxGeo(V(-hw / 2 + 1, 0, hz - hd + 1), V(hw / 2 - 1, 0.02, hz), 0), M.dark);
    b.add(boxGeo(V(-hw / 2 + 1, hh - 1.4, hz - 0.6), V(hw / 2 - 1, hh, hz + 0.2), 4), M.hangarWall);
    for (const x of [-hw / 2 + 1, hw / 2 - 2]) b.add(boxGeo(V(x, 0, hz - 0.6), V(x + 1, hh, hz + 0.4), 1), M.hazard);
    const inner = new THREE.PlaneGeometry(hw - 2, hh); b.add(inner, M.dark, mtx(0, hh / 2, hz - hd + 1.2));
    // control tower: brick block with a glazed cab and railing
    const tx = 52, tz = -34;
    b.add(boxGeo(V(tx - 5, 0, tz - 5), V(tx + 5, 7, tz + 5), 4), M.brick);
    b.add(boxGeo(V(tx - 5.4, 7, tz - 5.4), V(tx + 5.4, 7.4, tz + 5.4)), M.white);
    b.add(boxGeo(V(tx - 3.5, 7.4, tz - 3.5), V(tx + 3.5, 10.4, tz + 3.5)), M.cream);
    b.add(boxGeo(V(tx - 3.9, 10.4, tz - 3.9), V(tx + 3.9, 10.8, tz + 3.9)), M.white);
    const winT = lamb({ map: windowTex("towerWin", ["#bfe0f5", "#7fb0d8"]) });
    for (const [dx, dz, ry] of [[0, 3.52, 0], [3.52, 0, Math.PI / 2], [-3.52, 0, -Math.PI / 2]] as const) { const w = new THREE.PlaneGeometry(5.6, 2.2); b.add(w, winT, mtx(tx + dx, 8.9, tz + dz, ry)); }
    const winB = lamb({ map: windowTex("towerWinB", ["#a8cbe6", "#6d9cc6"]) });
    for (const x of [-2.5, 2.5]) { const w = new THREE.PlaneGeometry(1.8, 1.6); b.add(w, winB, mtx(tx + x, 4.2, tz + 5.03)); }
    for (let k = -5; k <= 5; k += 1.25) for (const s of [-1, 1]) b.add(boxGeo(V(tx + k - 0.04, 7.4, tz + s * 5.3 - 0.04), V(tx + k + 0.04, 8.4, tz + s * 5.3 + 0.04)), M.white);
    // windsock mast
    b.add(new THREE.CylinderGeometry(0.08, 0.1, 9, 8), M.white, mtx(30, 4.5, -10));
    const sock = new THREE.ConeGeometry(0.6, 3.2, 16, 1, true); sock.rotateZ(Math.PI / 2); b.add(sock, lamb({ color: "#e8673a", side: THREE.DoubleSide }), mtx(31.6, 8.6, -10, 0.4));
    // tree lines + a far low hill
    for (let i = 0; i < 46; i++) { const a = -2.6 + (i / 46) * 2.2 * Math.PI * 0.45, d = 170 + r() * 50; treeClump(b, i % 2 ? M.leaf : M.leaf2, M.trunk, Math.cos(a) * d * 1.4, -Math.abs(Math.sin(a)) * d - 40, 1.6 + r() * 0.9, r); }
    for (let i = 0; i < 18; i++) treeClump(b, i % 2 ? M.leaf : M.leaf2, M.trunk, 120 + r() * 60, -20 + i * 9 + r() * 4, 1.4 + r() * 0.8, r);
    for (let i = 0; i < 18; i++) treeClump(b, i % 2 ? M.leaf : M.leaf2, M.trunk, -150 - r() * 50, -30 + i * 10 + r() * 4, 1.4 + r() * 0.8, r);
    // ground clutter near the hero bomber: drums, crates, chocks, a plate trolley, a toolbox, fuel bowser
    const drum = new THREE.CylinderGeometry(0.3, 0.3, 0.88, 28);
    for (const [x, z, m] of [[-7.5, 4.5, M.drumR], [-8.2, 4.0, M.drumO], [-7.7, 3.4, M.drumR], [12.5, 9.5, M.drumO], [-30.5, -3.5, M.drumR], [-29.8, -2.9, M.drumO]] as const) b.add(drum, m, mtx(x, 0.44, z, r() * 3));
    const crate = new THREE.BoxGeometry(1, 1, 1);
    for (const [x, z, s, ry] of [[-6.5, -6, 1.1, 0.2], [-6.4, -4.8, 0.9, 0.5], [-6.6, -5.5, 0.8, 0.1], [13, -4, 1.2, 0.3], [-26, 6, 1, 0.6]] as const) b.add(crate, M.crate, mtx(x, (s / 2) * (x === -6.6 ? 2.6 : 1), z, ry, [s, s, s]));
    const chock = new THREE.BoxGeometry(0.5, 0.32, 0.36);
    for (const s of [-1, 1]) for (const dz of [-0.9, 1.5]) b.add(chock, M.yellow, mtx(s * 4.1, 0.16, 0.35 + dz));
    // fuel bowser (olive truck block) behind the plane
    b.add(boxGeo(V(-16, 0.6, -14), V(-10, 2.9, -11.6), 2), M.olive);
    b.add(boxGeo(V(-18.2, 0.6, -14), V(-16, 2.4, -11.6), 2), M.olive);
    const tw = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 20); tw.rotateX(Math.PI / 2);
    for (const x of [-17, -14.5, -11.2]) for (const z of [-14.1, -11.5]) b.add(tw, M.dark, mtx(x, 0.55, z));
    b.build(G);
    // foreground props (toggled per frame)
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; };
    const chockFg = new THREE.Group(); chockFg.add(mk(new THREE.BoxGeometry(0.6, 0.36, 0.42).translate(0, 0.18, 0), M.yellow)); fg.chock = chockFg;
    const tb = new THREE.Group(); tb.add(mk(new THREE.BoxGeometry(0.62, 0.3, 0.3).translate(0, 0.15, 0), lamb({ color: "#b43a2c" }))); tb.add(mk(new THREE.BoxGeometry(0.3, 0.06, 0.04).translate(0, 0.36, 0), M.dark)); fg.toolbox = tb;
    const dr = new THREE.Group(); dr.add(mk(drum.clone().translate(0, 0.44, 0), M.drumR)); fg.drum = dr;
    for (const o of [chockFg, tb, dr]) { o.visible = false; root.add(o); }
  }
  // ladder at the hero engine (line 17): A-frame step ladder
  const ladder = new THREE.Group();
  {
    const wood = lamb({ color: "#c98a4a" }), add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => { const m = new THREE.Mesh(g, wood); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; m.receiveShadow = true; ladder.add(m); };
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.08, 2.5, 0.1), s * 0.32, 1.2, 0.25, -0.18); add(new THREE.BoxGeometry(0.06, 2.45, 0.08), s * 0.3, 1.18, -0.22, 0.2); }
    for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(0.7, 0.05, 0.16), 0, 0.3 + k * 0.38, 0.47 - k * 0.075);
    add(new THREE.BoxGeometry(0.72, 0.07, 0.4), 0, 2.4, 0.02);
    ladder.visible = false; root.add(ladder);
  }

  // ===== hangar interior (line 5): dial scale with armour plates =====
  let needle: THREE.Object3D, plates: THREE.Mesh[] = [];
  {
    const b = new Batch(), G = groups.hangar;
    const fl = new THREE.PlaneGeometry(40, 40); fl.rotateX(-Math.PI / 2); b.add(fl, M.concrete);
    b.add(boxGeo(V(-20, 0, -7), V(20, 12, -6.6), 4), M.hangarWall); // back wall
    const door = new THREE.PlaneGeometry(9, 7); b.add(door, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.3, 1.2), fog: false }), mtx(-7.5, 3.5, -6.55));
    b.add(boxGeo(V(-12.2, 0, -6.55), V(-11.9, 7.2, -6.3)), M.hazard); b.add(boxGeo(V(-3.1, 0, -6.55), V(-2.8, 7.2, -6.3)), M.hazard);
    b.add(boxGeo(V(-20, 0, -7), V(-19.6, 12, 12), 4), M.hangarWall); b.add(boxGeo(V(9, 0, -7), V(9.4, 12, 12), 4), M.hangarWall);
    // roof trusses (beams across, open roof)
    for (let z = -6; z < 8; z += 3) b.add(boxGeo(V(-20, 9, z - 0.15), V(9.4, 9.35, z + 0.15)), M.steelDark);
    // the scale: platform, column, round dial
    b.add(boxGeo(V(-1.4, 0, -2.6), V(1.0, 0.22, -0.6)), M.steelDark);
    b.add(boxGeo(V(-1.32, 0.22, -2.52), V(0.92, 0.26, -0.68)), M.metal);
    b.add(boxGeo(V(-0.32, 0, -3.05), V(0.12, 1.9, -2.7)), M.steelDark);
    const rim = new THREE.CylinderGeometry(0.72, 0.72, 0.16, 48); rim.rotateX(Math.PI / 2); b.add(rim, M.steelDark, mtx(-0.1, 2.35, -2.86));
    // crates + spare plates leaning on the wall, a work bench
    for (const [x, z] of [[4.5, -5.5], [5.6, -5.4], [5.0, -4.3]] as const) b.add(new THREE.BoxGeometry(1, 1, 1), M.crate, mtx(x, 0.5, z, r()));
    for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.9, 1.3, 0.06), M.plate, mtx(2.6 + k * 0.12, 0.65, -6.3 + k * 0.1, 0));
    b.add(boxGeo(V(-6.5, 0.9, -6.4), V(-3.6, 1.0, -5.4)), M.desk); for (const x of [-6.4, -3.7]) b.add(boxGeo(V(x, 0, -6.3), V(x + 0.1, 0.9, -5.5)), M.steelDark);
    b.build(G);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.66, 64), new THREE.MeshBasicMaterial({ map: dialTex(), color: new THREE.Color(0.95, 0.93, 0.88) }));
    face.position.set(-0.1, 2.35, -2.77); face.layers.set(NOINK); G.add(face);
    const nd = new THREE.Group(); nd.position.set(-0.1, 2.35, -2.74);
    const needleM = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.012).translate(0, 0.24, 0), new THREE.MeshBasicMaterial({ color: "#c8261e" }));
    const hubM = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: "#222" })); hubM.position.z = 0.01;
    nd.add(needleM, hubM); nd.traverse((o) => o.layers.set(NOINK)); G.add(nd); needle = nd;
    const pg = new THREE.BoxGeometry(1.3, 0.09, 0.9);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(pg, M.plate); m.castShadow = true; m.receiveShadow = true; m.position.set(-0.2, 0.31 + k * 0.1, -1.6); m.rotation.y = (r() - 0.5) * 0.25; G.add(m); plates.push(m); }
    const fgc = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), M.crate); fgc.castShadow = true; fgc.visible = false; root.add(fgc); fg.crate = fgc;
  }

  // ===== ops room (lines 6-11): brick + wood wall, window, board, clock, desk, hanging lamp =====
  let board: Board;
  {
    const b = new Batch(), G = groups.ops;
    const fl = new THREE.PlaneGeometry(14, 12); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor, mtx(0, 0, 0));
    b.add(boxGeo(V(-7, 0, -4.4), V(7, 1.1, -4.0), 2), M.brick);              // brick dado
    b.add(boxGeo(V(-7, 1.1, -4.3), V(7, 4.2, -4.0), 3), M.wood);             // plank wall
    b.add(boxGeo(V(-7, 1.06, -4.0), V(7, 1.16, -3.92)), M.trim);             // dado rail
    b.add(boxGeo(V(-7, 0, -4.4), V(-6.6, 4.2, 6), 3), M.wood);               // left wall
    b.add(boxGeo(V(6.6, 0, -4.4), V(7, 4.2, 6), 3), M.wood);                 // right wall
    b.add(boxGeo(V(-7, 4.2, -4.4), V(7, 4.5, 6)), M.trim);                   // ceiling beam line (open above)
    for (let x = -6; x <= 6; x += 2) b.add(boxGeo(V(x - 0.12, 4.0, -4.4), V(x + 0.12, 4.3, 6)), M.trim);
    // window right of the board
    const win = new THREE.PlaneGeometry(1.5, 1.4); b.add(win, new THREE.MeshBasicMaterial({ map: windowTex("opsWin", ["#cfe6f6", "#8dbbe0"]), color: new THREE.Color(1.15, 1.12, 1.05) }), mtx(3.6, 2.35, -3.98));
    b.add(boxGeo(V(2.75, 1.55, -4.0), V(4.45, 1.66, -3.82)), M.trim);
    // board frame + cork border
    b.add(boxGeo(V(-BOARD_W / 2 - 0.12, BOARD[1] - BOARD_H / 2 - 0.12, -4.0), V(BOARD_W / 2 + 0.12, BOARD[1] + BOARD_H / 2 + 0.12, -3.9)), M.trim);
    // filing cabinet, desk with a lamp, chair, stack of papers
    b.add(boxGeo(V(-6.4, 0, -3.9), V(-5.6, 1.4, -3.2)), M.olive);
    for (let k = 0; k < 3; k++) b.add(boxGeo(V(-6.3, 0.2 + k * 0.42, -3.19), V(-5.7, 0.5 + k * 0.42, -3.15)), M.steelDark);
    b.add(boxGeo(V(2.6, 0.78, -3.8), V(4.8, 0.86, -2.8)), M.desk);
    for (const [x, z] of [[2.7, -3.7], [4.7, -3.7], [2.7, -2.9], [4.7, -2.9]] as const) b.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.78, z + 0.05)), M.trim);
    b.add(boxGeo(V(3.0, 0.86, -3.5), V(3.5, 0.96, -3.1)), M.white);
    b.add(new THREE.CylinderGeometry(0.12, 0.16, 0.05, 20), M.steelDark, mtx(4.3, 0.885, -3.5));
    b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), M.steelDark, mtx(4.3, 1.1, -3.5));
    b.build(G);
    // wall clock (unlit face) and the hanging lamps (emissive bulbs for bloom)
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.26, 40), new THREE.MeshBasicMaterial({ map: ctex("clock", 256, 256, (g) => {
      g.fillStyle = "#f3ede0"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = "#2a2018"; g.lineWidth = 12; g.stroke();
      g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.lineTo(128 + Math.cos(a) * 115, 128 + Math.sin(a) * 115); g.stroke(); }
      g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(184, 140); g.stroke();
    }) }));
    clock.position.set(-2.55, 3.35, -3.97); clock.layers.set(NOINK); G.add(clock);
    for (const x of [-2.2, 2.2]) {
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 28, 1, true), lamb({ color: "#3c5a44", side: THREE.DoubleSide })); shade.position.set(x, 3.55, -1.2); G.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, 1.8) })); bulb.position.set(x, 3.43, -1.2); bulb.layers.set(NOINK); G.add(bulb);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 6), M.dark); cord.position.set(x, 4.1, -1.2); G.add(cord);
    }
    board = new Board(root);
    const lamp = new THREE.Group();
    { const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8).translate(0, 0.8, 0), M.steelDark), m2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 24, 1, true).translate(0, 1.65, 0), lamb({ color: "#3c5a44", side: THREE.DoubleSide })); lamp.add(m1, m2); }
    lamp.visible = false; root.add(lamp); fg.lamp = lamp;
  }

  // ===== dusk runway (line 12) =====
  let tally: Tally, lantern: THREE.Mesh, lanternHalo: THREE.Sprite;
  {
    const b = new Batch(), G = groups.dusk;
    const gr = new THREE.PlaneGeometry(1600, 1600); gr.rotateX(-Math.PI / 2); b.add(gr, M.duskGrass);
    const rw = new THREE.PlaneGeometry(30, 600); rw.rotateX(-Math.PI / 2); b.add(rw, M.asphalt, mtx(-9, 0.01, -260));
    // runway edge lights (emissive, bloom)
    const lightM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 1.1) });
    for (let z = 8; z > -400; z -= 18) for (const x of [-24.5, 6.5]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lightM); m.position.set(x, 0.25, z); m.layers.set(NOINK); G.add(m); }
    // far hangars + a parked silhouette line
    for (const [x, z, w] of [[60, -180, 50], [-90, -220, 60], [140, -260, 40]] as const) {
      b.add(boxGeo(V(x - w / 2, 0, z - 20), V(x + w / 2, 10, z)), M.hangarWall);
      const rf = new THREE.CylinderGeometry(w / 2, w / 2, 20, 32, 1, true, -Math.PI / 2, Math.PI); rf.rotateX(Math.PI / 2); rf.scale(1, 0.3, 1); b.add(rf, M.hangarRoof, mtx(x, 10, z - 10));
    }
    for (let i = 0; i < 30; i++) treeClump(b, M.leaf2, M.trunk, -200 + i * 15 + r() * 6, -320 - r() * 40, 1.8, r);
    // the tally easel
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.07, 2.1, 0.07), M.trim, mtx(-0.6 + s * 0.62, 1.0, -0.95, 0));
    b.add(new THREE.BoxGeometry(0.07, 2.0, 0.07), M.trim, mtx(-0.6, 0.95, -1.45, 0).multiply(new THREE.Matrix4().makeRotationX(-0.35)));
    b.add(boxGeo(V(-1.4, 0.7, -0.98), V(0.2, 1.88, -0.92)), M.trim);
    b.build(G);
    tally = new Tally(G, [-0.6, 1.29, -0.9], 0.0);
    // lantern glow at the chief's raised hand: an HDR sprite (bloom) placed by world.ts
    lantern = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 1.8) }));
    lantern.layers.set(NOINK); root.add(lantern);
    lanternHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: new THREE.Color(1.6, 1.0, 0.45), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    lanternHalo.layers.set(NOINK); root.add(lanternHalo);
  }

  // ===== classroom (lines 13-14): desk with phones, the bin =====
  {
    const b = new Batch(), G = groups.class;
    const fl = new THREE.PlaneGeometry(14, 10); fl.rotateX(-Math.PI / 2); b.add(fl, M.floor);
    b.add(boxGeo(V(-7, 0, -3.2), V(7, 4, -2.9), 3), M.cream);
    b.add(boxGeo(V(-7, 0, -3.0), V(7, 1.0, -2.85), 2), M.wood);
    const cb = new THREE.PlaneGeometry(3.6, 1.6); b.add(cb, M.green, mtx(-0.6, 2.25, -2.84));
    b.add(boxGeo(V(-2.5, 1.38, -2.85), V(1.3, 1.45, -2.7)), M.trim);
    // desk
    b.add(boxGeo(V(-1.0, 0.74, -0.85), V(1.0, 0.8, 0.35)), M.desk);
    for (const [x, z] of [[-0.92, -0.78], [0.92, -0.78], [-0.92, 0.28], [0.92, 0.28]] as const) b.add(boxGeo(V(x - 0.04, 0, z - 0.04), V(x + 0.04, 0.74, z + 0.04)), M.steelDark);
    // bin: open lathe can at (2.7, 0, -0.6)
    const bp: THREE.Vector2[] = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.27, 0), new THREE.Vector2(0.33, 0.7), new THREE.Vector2(0.35, 0.72), new THREE.Vector2(0.31, 0.72), new THREE.Vector2(0.29, 0.05)];
    const bin = new THREE.LatheGeometry(bp, 40);
    b.add(bin, phong({ color: "#6f7a84", specular: "#bbbbbb", shininess: 40, side: THREE.DoubleSide }), mtx(2.7, 0, -0.6));
    b.build(G);
    // phones: rounded slabs with painted screens (cracked / ok), on the desk; snapped halves in the bin
    const body = new RoundedBoxGeometry(0.075, 0.012, 0.15, 3, 0.008), scr = new THREE.PlaneGeometry(0.066, 0.135); scr.rotateX(-Math.PI / 2);
    const caseM = phong({ color: "#2a2c33", specular: "#888888", shininess: 60 });
    const lay: [number, number, number, "ok" | "crack" | "crack2"][] = [[-0.55, -0.3, 0.3, "crack"], [-0.25, -0.05, -0.2, "crack2"], [0.05, -0.4, 0.15, "ok"], [0.32, -0.12, -0.35, "crack"], [0.6, -0.42, 0.25, "crack2"], [-0.7, 0.05, -0.1, "ok"], [0.45, 0.12, 0.5, "crack"]];
    for (const [x, z, ry, k] of lay) {
      const ph = new THREE.Group(); ph.position.set(x * 0.9, 0.806, z * 0.9 - 0.3); ph.rotation.y = ry; ph.scale.setScalar(2.4);
      const m = new THREE.Mesh(body, caseM); m.castShadow = true; ph.add(m);
      const s = new THREE.Mesh(scr, new THREE.MeshBasicMaterial({ map: phoneScreen(k), color: new THREE.Color(0.85, 0.85, 0.9) })); s.position.y = 0.0065; s.layers.set(NOINK); ph.add(s);
      G.add(ph);
    }
    const half = new RoundedBoxGeometry(0.075, 0.012, 0.075, 3, 0.008);
    for (let i = 0; i < 9; i++) {
      const ph = new THREE.Group(); ph.position.set(2.7 + (r() - 0.5) * 0.36, 0.6 + i * 0.03 + r() * 0.06, -0.6 + (r() - 0.5) * 0.36);
      ph.rotation.set(r() * 1.4 - 0.7, r() * 6, r() * 1.4 - 0.7); ph.scale.setScalar(1.7);
      for (const sd of [-1, 1]) {
        const hm = new THREE.Mesh(half, caseM); hm.position.set(0.01 * sd, 0.004 * sd, sd * 0.045); hm.rotation.x = sd * 0.35; ph.add(hm);
        const s = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.066).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: phoneScreen("crack2"), color: new THREE.Color(0.8, 0.8, 0.85) }));
        s.position.copy(hm.position).add(V(0, 0.0065, 0)); s.rotation.x = sd * 0.35; s.layers.set(NOINK); ph.add(s);
      }
      G.add(ph);
    }
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 20), lamb({ color: "#d9d4c8" })); mug.position.set(0.85, 0.855, 0.05); G.add(mug);
  }
  return { groups, board, tally, needle: needle!, plates, lantern, lanternHalo, fg, ladder, taxiDust: [] };
};
void cloudHD;
