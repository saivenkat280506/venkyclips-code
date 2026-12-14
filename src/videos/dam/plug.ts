// The hero prop: the sao (埽), a river plug of brushwood and sorghum stalks packed round stones and bound with rope bands.
// One class, built at any length: the giant 60-pace plug (90 m) and the three 20-pace pieces (30 m). Axis = local x, centre at the
// origin, radius PLUG_R. The body is a lumpy bundle (vertices pushed in and out so the ink outline reads as packed brush), stick
// ends fray out of both ends, stones bulge through, rope bands every ~2.4 m with knots, short twigs poke out along the body.
// marks(k) pops two red paint bands at the thirds (Gao's cut lines on the giant; k = 0 hidden .. 1 full, with a pop).
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit, rng } from "./paint";
import { twoTone } from "./shade";
import { PLUG_R } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));

/** brushwood skin: long sticks and pale sorghum stalks running along the bundle, dark gaps, a few stones showing */
const brushHD = () => ctex("brushHD", 1024, 512, (g, r) => {
  g.fillStyle = "#6e5232"; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 900; k++) {
    const y = r() * 512, x = r() * 1024, l = 60 + r() * 260, stalk = r() < 0.3;
    g.strokeStyle = stalk ? jit(r, "#d9bf72", 0.1, 5, 0.15) : jit(r, k % 2 ? "#9a7446" : "#b48a56", 0.12, 6, 0.15);
    g.lineWidth = stalk ? 5 + r() * 3 : 2 + r() * 3.5; g.lineCap = "round";
    const bend = (r() - 0.5) * 10;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + bend, x + l, y + bend * 0.4); g.stroke();
    if (stalk && r() < 0.5) { g.strokeStyle = "rgba(120,90,40,.6)"; g.lineWidth = 2; for (let j = 1; j < 4; j++) { const xx = x + (l * j) / 4; g.beginPath(); g.moveTo(xx, y - 3); g.lineTo(xx, y + 3); g.stroke(); } }
  }
  for (let k = 0; k < 120; k++) { g.strokeStyle = "rgba(40,26,16,.55)"; g.lineWidth = 2; const x = r() * 1024, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 80, y + (r() - 0.5) * 6); g.stroke(); }
  for (let k = 0; k < 26; k++) { // stones caught in the brush
    const x = r() * 1024, y = r() * 512, rx = 14 + r() * 20, ry = 10 + r() * 14;
    g.fillStyle = jit(r, "#9c968a", 0.12, 6, 0.2); g.beginPath(); g.ellipse(x, y, rx, ry, r(), 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.25)"; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.35, ry * 0.3, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(40,30,30,.6)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
    for (let j = 0; j < 4; j++) { g.strokeStyle = jit(r, "#b48a56", 0.1); g.lineWidth = 3; const yy = y + (r() - 0.5) * ry * 2; g.beginPath(); g.moveTo(x - rx * 1.6, yy); g.lineTo(x + rx * 1.6, yy + (r() - 0.5) * 5); g.stroke(); }
  }
});
/** the cut end: hundreds of stick ends (rings + dots) round a stone core */
const endHD = () => ctex("plugEndHD", 512, 512, (g, r) => {
  g.fillStyle = "#4a3622"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 1400; k++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 250, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, rr = 3 + r() * 7, stalk = r() < 0.3;
    g.fillStyle = stalk ? jit(r, "#e2c878", 0.1) : jit(r, "#c09a64", 0.12); g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    g.fillStyle = stalk ? "rgba(140,110,50,.7)" : "rgba(110,80,40,.6)"; g.beginPath(); g.arc(x, y, rr * 0.4, 0, 7); g.fill();
  }
  for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = r() * 150, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 22 + r() * 26;
    g.fillStyle = jit(r, "#a09a8e", 0.12); g.beginPath(); g.ellipse(x, y, s, s * 0.8, r(), 0, 7); g.fill(); g.strokeStyle = "rgba(40,30,30,.7)"; g.lineWidth = 4; g.stroke(); }
});
/** twisted hemp rope */
export const ropeHD = () => ctex("ropeHD", 256, 64, (g) => {
  g.fillStyle = "#c4a46a"; g.fillRect(0, 0, 256, 64);
  for (let x = -64; x < 320; x += 16) { g.strokeStyle = "rgba(90,64,30,.65)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40, 64); g.stroke(); g.strokeStyle = "rgba(255,240,200,.45)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 6, 0); g.lineTo(x + 46, 64); g.stroke(); }
});

let MATS: Record<string, THREE.Material> | null = null;
const mats = () => MATS ?? (MATS = {
  brush: lamb({ map: brushHD() }), end: lamb({ map: endHD() }), rope: lamb({ map: ropeHD() }),
  stick: lamb({ color: "#8a6440" }), stalk: lamb({ color: "#d4b864" }), stone: lamb({ color: "#a29c90" }), red: lamb({ color: "#d8282a", emissive: "#3a0404" }),
});

export class Plug {
  root = new THREE.Group();
  /** the body spins about its own axis (roll) inside root (yaw / position) */
  body = new THREE.Group();
  private markG: THREE.Group[] = [];
  constructor(readonly len: number, seed: number, marks: number[] = []) {
    const M = mats(), r = rng(seed), U = (a: number, b: number) => a + (b - a) * r(), R = PLUG_R;
    this.root.add(this.body);
    const b = new Batch();
    // lumpy core: radius wobbles with angle and length (bulges between the rope bands, pinched at the bands)
    const nL = Math.max(8, Math.round(len / 0.6)), nA = 28;
    const core = new THREE.CylinderGeometry(R, R, len, nA, nL, true);
    const pos = core.attributes.position as THREE.BufferAttribute, uv = core.attributes.uv as THREE.BufferAttribute;
    const band = 2.4, ph = [U(0, 6), U(0, 6), U(0, 6)];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x);
      const pinch = 1 - 0.06 * Math.exp(-((((y + len / 2) % band) - band / 2) ** 2) / 0.02) - 0.0;
      const bulge = 1 + 0.035 * Math.sin(a * 3 + ph[0] + y * 0.7) + 0.03 * Math.sin(a * 7 + ph[1] - y * 1.3) + 0.02 * Math.sin(y * 2.1 + ph[2]);
      const k = (1 - 0.08 * Math.max(0, 1 - (len / 2 - Math.abs(y)) / 0.5)) * pinch * bulge;
      pos.setXYZ(i, x * k, y, z * k); uv.setXY(i, uv.getX(i) * 2, (y / len + 0.5) * (len / 3.2));
    }
    core.computeVertexNormals();
    core.rotateZ(Math.PI / 2); // axis along x
    b.add(core, M.brush);
    // end caps (slightly domed) with the cut-end texture, and frayed sticks / stalks pointing out of each end
    for (const s of [-1, 1]) {
      const cap = new THREE.CircleGeometry(R * 0.97, 28); cap.rotateY((s * Math.PI) / 2); b.add(cap, M.end, new THREE.Matrix4().makeTranslation(s * (len / 2 - 0.02), 0, 0));
      for (let k = 0; k < 46; k++) {
        const a = U(0, 6.283), d = Math.sqrt(r()) * R * 0.92, y = Math.sin(a) * d, z = Math.cos(a) * d, l = U(0.15, 0.75);
        const p0 = V(s * (len / 2 - 0.1), y, z), p1 = V(s * (len / 2 + l), y + U(-0.12, 0.12) + (d > 0.6 ? Math.sin(a) * l * 0.4 : 0), z + U(-0.12, 0.12) + (d > 0.6 ? Math.cos(a) * l * 0.4 : 0));
        b.add(rodGeo(p0, p1, k % 3 ? 0.022 : 0.03), k % 3 ? M.stick : M.stalk);
      }
    }
    // rope bands with a knot on top, and a long lashing rope zig-zagging along the top between them
    const nb = Math.floor(len / band);
    for (let i = 0; i <= nb; i++) {
      const x = -len / 2 + 0.6 + i * ((len - 1.2) / nb);
      const tor = new THREE.TorusGeometry(R * 0.985, 0.075, 6, 32); tor.rotateY(Math.PI / 2);
      b.add(tor, M.rope, new THREE.Matrix4().makeTranslation(x, 0, 0));
      const knot = new THREE.SphereGeometry(0.13, 8, 6); b.add(knot, M.rope, new THREE.Matrix4().compose(V(x, R * 0.97, U(-0.3, 0.3)), new THREE.Quaternion(), V(1, 0.7, 1.3)));
      if (r() < 0.6) b.add(rodGeo(V(x, R * 0.97, 0), V(x + U(-0.25, 0.25), R * 0.97 - U(0.3, 0.6), U(0.4, 0.8)), 0.04), M.rope);
    }
    // stones bulging through the brush, and twigs poking out of the body
    for (let i = 0; i < len * 0.55; i++) {
      const x = U(-len / 2 + 0.8, len / 2 - 0.8), a = U(0, 6.283), s = U(0.2, 0.42);
      b.add(new THREE.DodecahedronGeometry(1, 0), M.stone, new THREE.Matrix4().compose(V(x, Math.sin(a) * R * 0.93, Math.cos(a) * R * 0.93), new THREE.Quaternion().setFromEuler(new THREE.Euler(U(0, 3), U(0, 3), U(0, 3))), V(s, s * 0.75, s * 0.9)));
    }
    for (let i = 0; i < len * 1.2; i++) {
      const x = U(-len / 2 + 0.3, len / 2 - 0.3), a = U(0, 6.283), l = U(0.2, 0.55), p0 = V(x, Math.sin(a) * R * 0.9, Math.cos(a) * R * 0.9);
      const p1 = V(x + U(-0.6, 0.6), Math.sin(a) * (R + l), Math.cos(a) * (R + l));
      b.add(rodGeo(p0, p1, 0.018), i % 4 ? M.stick : M.stalk);
    }
    b.build(this.body);
    // red cut marks (Gao's thirds): wide painted bands, scaled in by marks()
    for (const x of marks) {
      const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.035, R * 1.035, 0.42, 32, 1, true), M.red);
      t.rotation.z = Math.PI / 2; g.add(t); g.position.x = x; g.visible = false; this.body.add(g); this.markG.push(g);
    }
  }
  /** red marks: 0 hidden .. 1 painted (k > 1 overshoots for a pop) */
  marks(k: number, n = 99) { this.markG.forEach((g, i) => { if (i >= n) { g.visible = false; return; } g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), Math.max(0.01, k)); }); }
}
const rodGeo = (a: THREE.Vector3, c: THREE.Vector3, r: number) => {
  const d = new THREE.Vector3().subVectors(c, a), L = d.length();
  const g = new THREE.CylinderGeometry(r * 0.7, r, L, 5); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};
