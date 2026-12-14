// The hero prop of "The Cook Who Boiled Soup in Paper": a big folded paper pot (square base + four flared trapezoid
// sides hinged at the base, so it can fold up from a flat cross-shaped sheet), the broth inside, bubbles, steam, and
// the char line. The char is a painted canvas overlay (unlit MeshBasicMaterial, NOINK) on the outside AND inside of
// every side: black from the rim down to depth `char` (0 = none, 1 = exactly the soup line, where it stops).
// Also the fire (logs, stones, flickering flame sprites that bloom) and a loose flame burst (the whoosh).
// Everything is a pure function of the values passed to set() each frame.
import * as THREE from "three";
import { ctex, rng, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const frac = (x: number) => x - Math.floor(x);
const hh = (i: number, s = 0) => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);

// ---------------- textures ----------------
const paperHD = () => ctex("paperHD2", 512, 512, (g, r) => {
  // off-white folded paper: fibres, vertical pleats with a soft shadow, diagonal corner folds, a turned-down cuff at the rim
  g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 1200; k++) { g.fillStyle = jit(r, "#f1ecdf", 0.04, 4, 0.08); const w = 2 + r() * 5; g.fillRect(r() * 512, r() * 512, w, w); }
  for (const x of [96, 200, 312, 416]) {
    const gr = g.createLinearGradient(x - 22, 0, x + 6, 0); gr.addColorStop(0, "rgba(120,110,140,0)"); gr.addColorStop(1, "rgba(120,110,140,.28)");
    g.fillStyle = gr; g.fillRect(x - 22, 60, 28, 452); g.strokeStyle = "rgba(90,80,100,.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 6, 60); g.lineTo(x + 6, 512); g.stroke();
  }
  g.strokeStyle = "rgba(90,80,100,.6)"; g.lineWidth = 4; // corner folds: from each bottom corner up to the rim
  g.beginPath(); g.moveTo(0, 512); g.lineTo(70, 60); g.moveTo(512, 512); g.lineTo(442, 60); g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 56);                            // cuff
  g.fillStyle = "rgba(90,80,100,.35)"; g.fillRect(0, 56, 512, 10);
  g.strokeStyle = "rgba(60,50,70,.8)"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 57); g.lineTo(512, 57); g.stroke();
});
const brothHD = () => ctex("brothHD2", 512, 512, (g, r) => {
  g.fillStyle = "#f0a830"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, "#ffc85a", 0.08, 6, 0.1); g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 20, 5 + r() * 12, r() * 3, 0, 7); g.fill(); }
  g.lineWidth = 5; g.strokeStyle = "#3a2010";
  for (let k = 0; k < 18; k++) { const x = 30 + r() * 452, y = 30 + r() * 452; g.fillStyle = "#ff7a1e"; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#ffb060"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  for (let k = 0; k < 16; k++) { const x = 30 + r() * 452, y = 30 + r() * 452; g.fillStyle = "#4fae3a"; g.beginPath(); g.ellipse(x, y, 20, 9, r() * 3, 0, 7); g.fill(); g.stroke(); }
  for (let k = 0; k < 10; k++) { const x = 30 + r() * 452, y = 30 + r() * 452; g.fillStyle = "#fff1c8"; g.beginPath(); g.rect(x, y, 22, 22); g.fill(); g.stroke(); }
});
const steamTex = () => ctex("steamSoft", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const glowTex = () => ctex("emberGlow", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, "rgba(255,170,80,1)"); gr.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
/** 12 flame frames: three nested tongues (red, orange, yellow-white) with a wobbling outline */
export const FLAMES = Array.from({ length: 12 }, (_, i) => ctex(`flame${i}`, 128, 256, (g) => {
  const r = rng(77 + i * 13);
  const tongue = (sc: number, col: string) => {
    g.beginPath(); g.moveTo(64 - 54 * sc, 250);
    const n = 9;
    for (let k = 0; k <= n; k++) { const u = k / n, y = 250 - u * 240 * sc, w = 54 * sc * Math.sin((1 - u) * Math.PI * 0.6 + 0.3) * (1 - u * 0.85); g.lineTo(64 - w + (r() - 0.5) * 14 * sc + Math.sin(u * 6 + i) * 10 * u, y); }
    for (let k = n; k >= 0; k--) { const u = k / n, y = 250 - u * 240 * sc, w = 54 * sc * Math.sin((1 - u) * Math.PI * 0.6 + 0.3) * (1 - u * 0.85); g.lineTo(64 + w + (r() - 0.5) * 14 * sc + Math.sin(u * 6 + i) * 10 * u, y); }
    g.closePath(); g.fillStyle = col; g.fill();
  };
  tongue(1, "#d22a14"); tongue(0.85, "#ff5a1a"); tongue(0.68, "#ff9a22"); tongue(0.48, "#ffd84a"); tongue(0.26, "#fffbe8");
}));

/** a flame sprite anchored at its base; colour > 1 so it blooms */
export const flameSprite = (k = 2.2) => {
  const m = new THREE.SpriteMaterial({ map: FLAMES[0], color: new THREE.Color(k, k * 0.85, k * 0.7), transparent: true, depthWrite: false, fog: false });
  const s = new THREE.Sprite(m); s.center.set(0.5, 0); s.layers.set(NOINK);
  return s;
};

// ---------------- the pot ----------------
export type PotState = { fold: number; fill: number; char: number; scorch?: number; boil: number; steam: number; t: number };
export class PaperPot {
  root = new THREE.Group();
  readonly w: number; readonly L: number; readonly flare: number; readonly hs: number;
  private pivots: THREE.Group[] = []; private fins: THREE.Group[] = []; private veg: THREE.Mesh[] = [];
  private soup: THREE.Mesh; private bubbles: THREE.Mesh[] = []; private steam: THREE.Sprite[] = [];
  marker = false;
  private cv: HTMLCanvasElement; private ctex: THREE.CanvasTexture; private key = "";
  constructor(w = 0.8, L = 0.72, flare = 0.2, hs = 0.5) {
    this.w = w; this.L = L; this.flare = flare; this.hs = hs;
    const paper = lamb({ map: paperHD(), side: THREE.DoubleSide, color: "#eef2ff" });
    this.cv = document.createElement("canvas"); this.cv.width = 256; this.cv.height = 256;
    this.ctex = new THREE.CanvasTexture(this.cv); this.ctex.colorSpace = THREE.SRGBColorSpace;
    const charMat = new THREE.MeshBasicMaterial({ map: this.ctex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const d = L * Math.sin(flare) * 1.0, hw = w / 2;
    const geo = new THREE.BufferGeometry();
    // trapezoid in pivot space: bottom edge on x, slant length L along +y
    const tw = hw + L * Math.sin(flare);
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-hw, 0, 0, hw, 0, 0, tw, L, 0, -hw, 0, 0, tw, L, 0, -tw, L, 0], 3));
    const u = (x: number) => 0.5 + x / (2 * tw);
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([u(-hw), 0, u(hw), 0, 1, 1, u(-hw), 0, 1, 1, 0, 1], 2));
    geo.computeVertexNormals();
    void d;
    for (let i = 0; i < 4; i++) {
      const yaw = (i * Math.PI) / 2, p = new THREE.Group();
      p.position.set(Math.sin(yaw) * hw, 0, Math.cos(yaw) * hw); p.rotation.set(0, yaw, 0, "YXZ");
      const m = new THREE.Mesh(geo, paper); m.castShadow = true; m.receiveShadow = true; p.add(m);
      for (const off of [0.004, -0.004]) { const c = new THREE.Mesh(geo, charMat); c.position.z = off; c.layers.set(NOINK); p.add(c); }
      this.root.add(p); this.pivots.push(p);
    }
    // folded corner gussets: a flat triangular flap standing out along each corner edge (the origami box corner)
    const H = L * Math.cos(flare), fin = new THREE.BufferGeometry(), e = 0.11;
    fin.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, tw - hw, H, 0, tw - hw + e, H, 0], 3)); fin.computeVertexNormals();
    fin.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 1, 1, 0.8], 2));
    for (let i = 0; i < 4; i++) {
      const g2 = new THREE.Group(), yaw = Math.PI / 4 + (i * Math.PI) / 2, m = new THREE.Mesh(fin, paper);
      g2.position.set(Math.sin(yaw) * hw * Math.SQRT2, 0, Math.cos(yaw) * hw * Math.SQRT2); g2.rotation.y = yaw - Math.PI / 2;
      m.scale.x = Math.SQRT2; g2.add(m); this.root.add(g2); this.fins.push(g2);
    }
    const base = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), paper); base.position.y = 0.002; base.receiveShadow = true; this.root.add(base);
    const broth = lamb({ map: brothHD() });
    this.soup = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), broth); this.root.add(this.soup);
    const vm = [lamb({ color: "#ff7a1e" }), lamb({ color: "#4fae3a" }), lamb({ color: "#fff1c8" })];
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(i % 3 === 2 ? new THREE.BoxGeometry(0.06, 0.03, 0.06) : new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12), vm[i % 3]); this.veg.push(m); this.root.add(m); }
    const bub = lamb({ color: "#ffe6a8" }), bg = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(bg, bub); this.bubbles.push(b); this.root.add(b); }
    const sm = steamTex();
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sm, transparent: true, depthWrite: false, fog: false, color: "#ffffff" }));
      s.layers.set(NOINK); this.steam.push(s); this.root.add(s);
    }
  }
  /** v (0 bottom .. 1 rim, along the slant) of the soup line */
  get vSoup() { return this.hs / (this.L * Math.cos(this.flare)); }
  private paint(char: number, scorch: number, creeping: boolean, t: number) {
    const key = `${this.marker ? 1 : 0}|${Math.round(char * 200)}|${Math.round(scorch * 20)}|${creeping ? Math.floor(t * 10) : 0}`;
    if (key === this.key) return;
    this.key = key;
    const g = this.cv.getContext("2d")!, W = 256, Hh = 256;
    g.clearRect(0, 0, W, Hh);
    const vEdge = 1 - char * (1 - this.vSoup), yEdge = (1 - vEdge) * Hh;
    const r = rng(9);
    const rag = (x: number) => Math.sin(x * 0.11) * 3 + Math.sin(x * 0.37 + 1) * 2;
    if (char > 0.003) {
      const band = (dy: number, col: string) => {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0);
        for (let x = W; x >= 0; x -= 8) g.lineTo(x, Math.max(0, Math.min(yEdge + dy + rag(x) * (char < 0.999 ? 1 : 0.5), Hh)));
        g.closePath(); g.fillStyle = col; g.fill();
      };
      // burnt band: a wide toasted-brown edge, then dark char with ash flecks toward the rim
      band(16, "rgba(196,130,60,.65)"); band(9, "#8a4a1e"); band(3, "#3a2416"); band(-4, "#241812");
      g.fillStyle = "rgba(120,110,100,.35)"; for (let k = 0; k < 60; k++) { const y = r() * Math.max(1, yEdge - 8); g.fillRect(r() * W, y, 4 + r() * 8, 2); }
      if (creeping) for (let x = 4; x < W; x += 10) { g.fillStyle = r() < 0.6 ? "#ff8a2a" : "#ffd25a"; g.fillRect(x + r() * 4, yEdge + rag(x) - 2, 5, 3); }
    }
    if (char > 0.003 || this.marker) { // the soup level: a dashed blue line on the paper where the char will stop
      const ys = (1 - this.vSoup) * Hh;
      g.strokeStyle = "rgba(40,110,220,.9)"; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(0, ys + 6); g.lineTo(W, ys + 6); g.stroke(); g.setLineDash([]);
    }
    if (scorch > 0.01) { // the hook: a small brown singe low on the paper where the flare licked it
      const gr = g.createRadialGradient(W * 0.6, Hh * 0.78, 4, W * 0.6, Hh * 0.78, 110 * scorch);
      gr.addColorStop(0, "rgba(70,36,14,.9)"); gr.addColorStop(0.6, "rgba(140,80,30,.6)"); gr.addColorStop(1, "rgba(160,110,50,0)");
      g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    }
    this.ctex.needsUpdate = true;
  }
  set(s: PotState) {
    const tilt = Math.PI / 2 + (this.flare - Math.PI / 2) * s.fold;
    for (const p of this.pivots) p.rotation.x = tilt;
    for (const fn of this.fins) fn.visible = s.fold > 0.97;
    this.paint(s.char, s.scorch ?? 0, s.char > 0.01 && s.char < 0.995, s.t);
    const lvl = this.hs * s.fill, side = this.w + 2 * lvl * Math.tan(this.flare) - 0.01;
    this.soup.visible = s.fill > 0.01 && s.fold > 0.95;
    this.soup.position.y = lvl; this.soup.scale.set(side, 1, side);
    this.veg.forEach((m, i) => { m.visible = this.soup.visible; m.position.set((hh(i, 8) - 0.5) * side * 0.8 + 0.02 * Math.sin(s.t * 1.7 + i), lvl + 0.008, (hh(i, 9) - 0.5) * side * 0.8 + 0.02 * Math.cos(s.t * 1.3 + i)); m.rotation.y = i + s.t * 0.3; });
    const n = Math.round(this.bubbles.length * Math.min(1, s.boil * 1.2));
    this.bubbles.forEach((b, i) => {
      const per = 0.45 + 0.6 * hh(i, 1), u = frac(s.t / per + hh(i, 2));
      const big = s.boil > 0.6 && i % 3 === 0 ? 2.1 : 1;
      const rad = 1.6 * (0.018 + 0.03 * hh(i, 3)) * big * Math.sin(u * Math.PI) * Math.min(1, s.boil * 1.5);
      b.visible = this.soup.visible && i < n && rad > 0.003;
      b.position.set((hh(i, 4) - 0.5) * side * 0.85, lvl - 0.01, (hh(i, 5) - 0.5) * side * 0.85); b.scale.set(rad, rad * 0.8, rad);
    });
    this.steam.forEach((m, i) => {
      const u = frac(s.t / 2.2 + i / this.steam.length), mat = m.material as THREE.SpriteMaterial;
      m.visible = s.steam > 0.01 && this.soup.visible;
      m.position.set((hh(i, 6) - 0.5) * 0.5 + Math.sin(s.t * 1.3 + i) * 0.08 * u, lvl + 0.1 + u * 1.3, (hh(i, 7) - 0.5) * 0.4);
      m.scale.setScalar(0.35 + u * 0.7); mat.opacity = s.steam * 0.55 * Math.sin(u * Math.PI);
    });
  }
}

// ---------------- the fire ----------------
export class Fire {
  root = new THREE.Group();
  private flames: THREE.Sprite[] = [];
  private glow: THREE.Mesh;
  constructor(r = 0.62) {
    const stone = lamb({ color: "#8f8a84" }), log = lamb({ color: "#6a4228" }), ash = lamb({ color: "#3a302c" });
    const ashM = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), ash); ashM.position.y = 0.01; this.root.add(ashM);
    const sg = new THREE.DodecahedronGeometry(0.13, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, m = new THREE.Mesh(sg, stone); m.position.set(Math.cos(a) * (r + 0.05), 0.08, Math.sin(a) * (r + 0.05)); m.rotation.set(i, i * 2, 0); m.scale.set(1.1, 0.8, 1); m.castShadow = true; this.root.add(m); }
    const lg = new THREE.CylinderGeometry(0.06, 0.07, r * 1.7, 8).rotateZ(Math.PI / 2);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(lg, log); m.position.y = 0.08 + i * 0.03; m.rotation.y = (i * Math.PI) / 3 + 0.3; this.root.add(m); }
    // three supports the pot sits on (stacked stones)
    const tall = new THREE.CylinderGeometry(0.08, 0.11, 0.42, 7);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, m = new THREE.Mesh(tall, stone); m.position.set(Math.cos(a) * 0.36, 0.21, Math.sin(a) * 0.36); m.castShadow = true; this.root.add(m); }
    for (let i = 0; i < 9; i++) { const f = flameSprite(); this.flames.push(f); this.root.add(f); }
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.glow.layers.set(NOINK); this.glow.position.y = 0.02; this.glow.scale.setScalar(r * 3.4); this.root.add(this.glow);
  }
  /** h = max flame top (m above the logs); flare 0..1 = a tongue reaching out toward +z (the hook) */
  set(f: number, h = 0.36, flare = 0) {
    this.flames.forEach((s, i) => {
      const a = (i / this.flames.length) * Math.PI * 2 + 0.4, rr = i % 3 === 0 ? 0.12 : 0.42;
      (s.material as THREE.SpriteMaterial).map = FLAMES[(f + i * 5) % 12];
      const fl = 0.8 + 0.25 * Math.sin(f * 0.7 + i * 1.9) + 0.12 * Math.sin(f * 1.9 + i);
      const fh = h * fl * (i % 3 === 0 ? 1.15 : 0.85) * (1 + flare * (i % 2 ? 1.1 : 0.4));
      s.position.set(Math.cos(a) * rr + (i % 2 ? flare * 0.12 : 0), 0.08, Math.sin(a) * rr + flare * 0.15);
      s.scale.set(fh * 0.55, fh, 1);
    });
  }
}
