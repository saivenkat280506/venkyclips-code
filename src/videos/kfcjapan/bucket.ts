// The hero prop: a GENERIC fried-chicken party bucket (no brand artwork): red-and-white stripes, a cream band with the word
// CHICKEN and a little Santa-hat chicken, a rolled rim, a heap of golden fried pieces and drumsticks on top; optional
// RESERVED tag on a string ("ORDERED IN OCTOBER"). Origin = the bucket's centre; front (the band) faces +z.
import * as THREE from "three";
import { ctex } from "./paint";
import { twoTone } from "./shade";

export const BUCKET_H = 0.28, BUCKET_R0 = 0.115, BUCKET_R1 = 0.16;
const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const KK = "#241726";

/** a small Santa-hat chicken face (the mascot) drawn at (x, y), size s (px) */
export const drawMascotFace = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineJoin = g.lineCap = "round";
  const P = (d: string, f: string | null, w = 6) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (w) { g.lineWidth = w; g.strokeStyle = KK; g.stroke(p); } };
  P("M-44 10C-50 -40 50 -40 44 10C44 46 -44 46 -44 10Z", "#fbf6ec");             // head
  P("M-8 30L22 22L-6 12Z", "#f2a51e");                                             // beak
  P("M-6 36Q-14 52 -2 56Q8 50 0 36Z", "#e0262a", 4);                               // wattle
  g.fillStyle = KK; g.beginPath(); g.arc(-14, 4, 6, 0, 7); g.arc(14, 4, 6, 0, 7); g.fill();
  P("M-40 -14Q-30 -66 20 -70Q60 -66 70 -30Q74 -14 64 -6Q58 -36 34 -40Q36 -24 40 -14Q0 -26 -40 -14Z", "#e0262a"); // Santa hat
  P("M-46 -18Q0 -34 46 -16L44 -4Q0 -20 -44 -4Z", "#fbf6ec", 5); g.beginPath(); g.arc(66, -4, 11, 0, 7); g.fillStyle = "#fbf6ec"; g.fill(); g.lineWidth = 5; g.strokeStyle = KK; g.stroke();
  g.restore();
};
const stripeTex = () => ctex("bucketStripes", 1024, 512, (g) => {
  const n = 14, w = 1024 / n;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? "#fbf4e6" : "#d4242a"; g.fillRect(i * w, 0, w + 1, 512); }
  g.fillStyle = "rgba(255,255,255,.12)"; for (let i = 0; i < n; i += 2) g.fillRect(i * w + 6, 0, 8, 512);
  // the cream band, centred on u = 0 (the front): drawn at both edges so it wraps
  for (const cx of [0, 1024]) {
    g.fillStyle = "#fbf4e6"; g.beginPath(); g.roundRect(cx - 190, 120, 380, 300, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = KK; g.stroke();
    drawMascotFace(g, cx, 205, 110);
    g.font = "900 82px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 10; g.strokeStyle = KK; g.strokeText("CHICKEN", cx, 345); g.fillStyle = "#d4242a"; g.fillText("CHICKEN", cx, 345);
  }
  g.fillStyle = KK; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 502, 1024, 10);
});
const crumbTex = () => ctex("crumb", 256, 256, (g, r) => {
  g.fillStyle = "#e8a040"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 260; k++) { g.fillStyle = ["#f4c060", "#c8782a", "#ffd88a", "#b0601c"][k % 4]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
});
const tagTex = () => ctex("reservedTag", 512, 320, (g) => {
  g.fillStyle = "#fbf1d6"; g.beginPath(); g.roundRect(6, 6, 500, 308, 26); g.fill(); g.lineWidth = 12; g.strokeStyle = KK; g.stroke();
  g.beginPath(); g.arc(60, 160, 20, 0, 7); g.fillStyle = "#c8b890"; g.fill(); g.lineWidth = 6; g.stroke();
  g.save(); g.translate(290, 118); g.rotate(-0.08); g.lineWidth = 9; g.strokeStyle = "#d4242a"; g.strokeRect(-178, -54, 356, 108);
  g.font = "900 86px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#d4242a"; g.fillText("RESERVED", 0, 4, 330); g.restore();
  g.font = "900 40px 'Arial Black', Arial, sans-serif"; g.fillStyle = KK; g.textAlign = "center"; g.fillText("ORDERED IN", 290, 218); g.fillText("OCTOBER", 290, 270);
});

let mats: Record<string, THREE.Material> | null = null;
const M = () => (mats ??= {
  body: lamb({ map: stripeTex() }), inner: lamb({ color: "#f0e6d0", side: THREE.BackSide }), rim: lamb({ color: "#fbf4e6" }),
  crumb: lamb({ map: crumbTex(), emissive: "#6a3a0c" }), bone: lamb({ color: "#f4ead6" }), tag: lamb({ map: tagTex(), side: THREE.DoubleSide }), str: lamb({ color: "#8a6a40" }),
});

/** a bucket group (origin at the centre); tag = the RESERVED tag, food = the heap on top */
export const makeBucket = (o: { tag?: boolean; food?: boolean } = {}) => {
  const m = M(), g = new THREE.Group(), h = BUCKET_H;
  const pts = [new THREE.Vector2(0, -h / 2), new THREE.Vector2(BUCKET_R0, -h / 2), new THREE.Vector2(BUCKET_R1, h / 2)];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m.body); g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(BUCKET_R1, 0.012, 8, 40), m.rim); rim.rotation.x = Math.PI / 2; rim.position.y = h / 2; g.add(rim);
  if (o.food !== false) {
    const lump = new THREE.SphereGeometry(1, 14, 10);
    const pieces: [number, number, number, number, number][] = [[-0.06, 0.02, 0.03, 0.075, 0.3], [0.06, 0.02, -0.02, 0.07, 1.2], [0.0, 0.05, -0.06, 0.07, 2.0], [0.02, 0.04, 0.07, 0.065, 0.7], [-0.04, 0.07, -0.02, 0.06, 2.6]];
    for (const [x, y, z, r, a] of pieces) { const p = new THREE.Mesh(lump, m.crumb); p.scale.set(r * 1.15, r * 0.8, r); p.rotation.set(a, a * 1.7, 0); p.position.set(x, h / 2 + y, z); g.add(p); }
    for (const [x, z, a] of [[0.09, 0.05, -0.8], [-0.1, -0.04, 0.9]] as [number, number, number][]) { // drumsticks poking out
      const d = new THREE.Group(); const meat = new THREE.Mesh(lump, m.crumb); meat.scale.set(0.05, 0.075, 0.05); d.add(meat);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), m.bone); bone.position.y = 0.1; d.add(bone);
      for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), m.bone); k.position.set(s * 0.012, 0.145, 0); d.add(k); }
      d.position.set(x, h / 2 + 0.06, z); d.rotation.z = a; g.add(d);
    }
  }
  if (o.tag) { // the tag hangs off the rim, front right, on a short string
    const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), m.tag); tg.position.set(0.1, 0.045, BUCKET_R1 * 0.86 + 0.03); tg.rotation.set(-0.08, 0.25, -0.12); g.add(tg);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 4), m.str); s.position.set(0.04, h / 2 - 0.01, BUCKET_R1 * 0.9 + 0.02); s.rotation.z = 0.7; g.add(s);
  }
  g.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  return g;
};
