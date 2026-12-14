// The 1904 motor car (hero prop): a red runabout on four big spoked wheels, brass lamps and radiator, a tall seat whose
// side carries the painted number plate (unlit NOINK canvas, one texture per plate state). Front = +x. One Car per
// placed car; world.ts poses them (position, plate, bent rear wheel, disguise).
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import type { Plate } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));

const plates = new Map<string, THREE.Texture>();
/** the painted plate: cream board, black serif number shown up to `reveal` (0..1, left to right) with a wet smear at the edge */
export const plateTex = (p: Plate) => {
  const r = Math.round(p.reveal * 12) / 12, key = `${p.txt}|${r}`;
  let t = plates.get(key);
  if (t) return t;
  t = ctex("plate" + key, 512, 384, (g) => {
    g.fillStyle = "#241726"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#f6ecd2"; g.fillRect(22, 22, 468, 340);
    g.strokeStyle = "#b8902e"; g.lineWidth = 10; g.strokeRect(40, 40, 432, 304);
    if (r > 0) {
      g.save(); g.beginPath(); g.rect(0, 0, 60 + 400 * r, 384); g.clip();
      g.fillStyle = "#1a1418"; g.font = "900 250px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(p.txt, 256, 205);
      g.restore();
    }
    if (r > 0 && r < 1) { // wet smear / rag streaks at the edge
      const x = 60 + 400 * r;
      for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(40,30,40,${0.12 + 0.05 * (i % 3)})`; g.beginPath(); g.ellipse(x + 10 + i * 9, 90 + i * 34, 30, 10, 0.3, 0, 7); g.fill(); }
    }
  });
  plates.set(key, t);
  return t;
};
const disguiseTex = () => ctex("disguise", 512, 256, (g) => {
  const K = "#241726"; g.lineJoin = g.lineCap = "round";
  for (const x of [150, 362]) { g.beginPath(); g.arc(x, 90, 70, 0, 7); g.fillStyle = "rgba(220,240,255,.85)"; g.fill(); g.lineWidth = 18; g.strokeStyle = K; g.stroke(); g.beginPath(); g.arc(x + 8, 96, 22, 0, 7); g.fillStyle = K; g.fill(); }
  g.beginPath(); g.moveTo(220, 84); g.quadraticCurveTo(256, 60, 292, 84); g.lineWidth = 16; g.stroke();
  g.beginPath(); g.moveTo(256, 150); g.bezierCurveTo(200, 140, 120, 150, 70, 210); g.bezierCurveTo(130, 190, 200, 200, 256, 180);
  g.bezierCurveTo(312, 200, 382, 190, 442, 210); g.bezierCurveTo(392, 150, 312, 140, 256, 150); g.fillStyle = "#3a2418"; g.fill(); g.lineWidth = 10; g.stroke();
});

export type CarCol = { body: string; trim: string };
export class Car {
  root = new THREE.Group(); plate: THREE.MeshBasicMaterial; front: THREE.MeshBasicMaterial; bent: THREE.Object3D; broken!: THREE.Object3D; wheel: THREE.Object3D;
  disguise: THREE.Mesh; private key = "";
  constructor(parent: THREE.Object3D, col: CarCol) {
    const b = new Batch();
    const M = { body: lamb({ color: col.body }), trim: lamb({ color: col.trim }), seat: lamb({ color: "#2a2228" }), black: lamb({ color: "#1f1a22" }),
      brass: phong({ color: "#e0aa3c", specular: "#fff2c0", shininess: 70 }), spoke: lamb({ color: "#e8c04a" }), tyre: lamb({ color: "#2a2428" }) };
    b.add(boxGeo(V(-1.25, 0.5, -0.5), V(1.2, 0.78, 0.5)), M.body);                // chassis tub
    b.add(boxGeo(V(-1.25, 0.76, -0.52), V(1.2, 0.82, 0.52)), M.trim);             // rail
    b.add(boxGeo(V(0.45, 0.78, -0.42), V(1.18, 1.08, 0.42)), M.body);             // bonnet
    b.add(boxGeo(V(1.12, 0.6, -0.4), V(1.26, 1.14, 0.4)), M.brass);               // radiator
    b.add(boxGeo(V(-1.12, 0.78, -0.5), V(-0.3, 0.98, 0.5)), M.seat);              // seat cushion
    b.add(boxGeo(V(-1.2, 0.78, -0.55), V(-1.0, 1.48, 0.55)), M.body);             // tall seat back (plate side)
    b.add(boxGeo(V(-1.0, 0.78, 0.48), V(-0.28, 1.4, 0.55)), M.body);              // side panel under the plate
    b.add(boxGeo(V(-1.0, 0.78, -0.55), V(-0.28, 1.4, -0.48)), M.body);
    const stem = new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8); b.add(stem, M.black, mtx(0.15, 1.12, 0.1, 0, [1, 1, 1], 0, 0.5));
    b.add(new THREE.TorusGeometry(0.17, 0.025, 6, 20), M.black, mtx(-0.02, 1.42, 0.1, 0, [1, 1, 1], 0, Math.PI / 2 + 0.5));
    for (const z of [-0.36, 0.36]) { b.add(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 12).rotateZ(Math.PI / 2), M.brass, mtx(1.28, 1.2, z)); }
    for (const x of [-0.85, 0.85]) b.add(boxGeo(V(x - 0.48, 0.86, 0.56), V(x + 0.48, 0.9, 0.66)), M.black);   // mudguards
    b.add(boxGeo(V(-0.38, 0.32, 0.55), V(0.38, 0.36, 0.7)), M.black);           // running board
    b.build(this.root);
    // wheels (each its own group so the bad car's rear wheel can bend)
    const wheel = () => {
      const g = new THREE.Group(), w = new Batch();
      w.add(new THREE.TorusGeometry(0.4, 0.05, 8, 28), M.tyre); w.add(new THREE.TorusGeometry(0.34, 0.025, 6, 28), M.spoke);
      for (let i = 0; i < 12; i++) w.add(boxGeo(V(-0.015, 0, -0.012), V(0.015, 0.34, 0.012)), M.spoke, mtx(0, 0, 0, 0, [1, 1, 1], 0, (i / 12) * Math.PI * 2));
      w.add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12).rotateX(Math.PI / 2), M.brass);
      w.build(g); return g;
    };
    const ws: THREE.Object3D[] = [];
    for (const x of [-0.85, 0.85]) for (const z of [-0.62, 0.62]) { const w = wheel(); w.position.set(x, 0.42, z); this.root.add(w); ws.push(w); }
    this.bent = ws[1]; this.wheel = ws[3];
    // the broken rear wheel: a buckled oval rim, a kinked tyre, snapped and splayed spokes (swapped in for ws[1] when bent)
    {
      const g = new THREE.Group(), w = new Batch();
      w.add(new THREE.TorusGeometry(0.4, 0.055, 8, 28), M.tyre, mtx(0, 0, 0, 0, [1.08, 0.74, 1], 0, 0.5));
      w.add(new THREE.TorusGeometry(0.34, 0.03, 6, 28, Math.PI * 1.55), M.spoke, mtx(0, 0, 0, 0, [1.1, 0.72, 1], 0.25, 0.9));
      const ang = [0, 0.5, 1.1, 1.5, 2.3, 2.9, 3.4, 4.4, 5.0, 5.7];
      ang.forEach((a, i) => { const L = i % 3 === 1 ? 0.18 : 0.3; w.add(boxGeo(V(-0.02, 0, -0.015), V(0.02, L, 0.015)), M.spoke, mtx(0, 0, i % 2 ? 0.05 : -0.04, 0, [1, 1, 1], (i % 2 ? 0.35 : -0.3), a + (i % 3 === 1 ? 0.45 : 0))); });
      w.add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12).rotateX(Math.PI / 2), M.brass);
      w.build(g); g.position.set(-0.85, 0.36, 0.66); g.visible = false; this.root.add(g); this.broken = g;
    }
    const mk = (w: number, h: number) => { const m = new THREE.MeshBasicMaterial({ map: plateTex({ txt: "", reveal: 0 }), fog: false, toneMapped: true }); const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.layers.set(NOINK); this.root.add(me); return [m, me] as const; };
    const [pm, pe] = mk(0.6, 0.45); pe.position.set(-0.64, 1.12, 0.565); this.plate = pm;
    const [fm, fe] = mk(0.34, 0.25); fe.position.set(1.265, 0.86, 0); fe.rotation.y = Math.PI / 2; this.front = fm;
    this.disguise = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: disguiseTex(), transparent: true, alphaTest: 0.3, fog: false }));
    this.disguise.layers.set(NOINK); this.disguise.position.set(1.275, 1.0, 0); this.disguise.rotation.y = Math.PI / 2; this.disguise.visible = false; this.root.add(this.disguise);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.mask !== 0) o.castShadow = true; });
    parent.add(this.root);
  }
  set(o: { x: number; z: number; plate: Plate; bent: boolean; disguise?: number; spin?: number }) {
    this.root.position.set(o.x, 0, o.z);
    const k = `${o.plate.txt}|${Math.round(o.plate.reveal * 12)}`;
    if (k !== this.key) { this.key = k; const t = plateTex(o.plate); this.plate.map = t; this.front.map = t; this.plate.needsUpdate = this.front.needsUpdate = true; }
    this.bent.visible = !o.bent; this.bent.rotation.set(0, 0, o.spin ?? 0);
    this.broken.visible = o.bent; this.broken.rotation.set(0.22, 0.32, (o.spin ?? 0) + 0.15);
    const d = o.disguise ?? 0; this.disguise.visible = d > 0.01; this.disguise.scale.setScalar(Math.max(0.01, d));
  }
}
