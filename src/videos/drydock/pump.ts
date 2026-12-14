// The treadle square-pallet chain pump ("dragon-backbone" water wheel, 龍骨水車): an inclined open wooden trough from the pit floor up
// over the north rim. A loop of square pallets on a wooden chain runs UP inside the trough (pushing water ahead of each pallet) and
// back DOWN above it, round a toothed sprocket at each end. The top sprocket sits on a long axle that reaches over the coping to two
// treadle hubs (four pedal spokes each) that the crew tread while leaning on a bar. The lifted water spills off the top end into a
// chute and a plank flume on the ground that carries it to the lake.
// Pose: update(travel, on, level) = chain travel in metres (pure: story.ts pumpTravel), pumping strength 0..1 and the pit level.
import * as THREE from "three";
import { Batch, V } from "./build";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { ctex, jit } from "./paint";
import type { V3 } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const M = () => ({
  trough: lamb({ color: "#9a6a40" }), troughDark: lamb({ color: "#6a4428" }), pallet: lamb({ color: "#c89a5a" }), chain: lamb({ color: "#5a3a22" }),
  wheel: lamb({ color: "#7a5230" }), pedal: lamb({ color: "#d8b070" }), frame: lamb({ color: "#6e4a2c" }), rope: lamb({ color: "#c4a46a" }),
});
let MATS: ReturnType<typeof M> | null = null;
const flowTex = () => ctex("pumpFlow", 128, 512, (g, r) => {
  g.fillStyle = "#7aa89a"; g.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 12; k++) { const x = 6 + k * 10; g.strokeStyle = k % 3 ? "rgba(240,248,244,.9)" : "rgba(70,110,104,.6)"; g.lineWidth = k % 3 ? 5 : 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); g.stroke(); }
  for (let k = 0; k < 60; k++) { g.fillStyle = jit(r, "#f4f8f2", 0.05, 4, 0.1); g.beginPath(); g.ellipse(r() * 128, r() * 512, 3 + r() * 4, 6 + r() * 12, 0, 0, 7); g.fill(); }
});
let FLOW: THREE.Texture | null = null;
const flowMat = () => {
  if (!FLOW) { FLOW = flowTex(); FLOW.wrapS = FLOW.wrapT = THREE.RepeatWrapping; }
  return new THREE.MeshBasicMaterial({ map: FLOW.clone(), transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(0.95, 1.0, 1.0) });
};

const SPR = 0.24, W_IN = 0.34, DEPTH = 0.32, PITCH = 0.36;
export class ChainPump {
  root = new THREE.Group();
  /** world-space (set-local) outlet lip where the water spills, the intake (foot), the treadle hubs, where the crew stands */
  outlet: V3; intake: V3; hubs: V3[] = []; crew: V3[] = []; chute: V3;
  private body = new THREE.Group(); private pallets: THREE.Mesh[] = []; private wheels: THREE.Group[] = []; private hubG: THREE.Group[] = [];
  private flowIn: THREE.Mesh; private flowOut: THREE.Mesh; private flowFlume: THREE.Mesh; private L: number; private ang: number; private ground: number;
  constructor(foot: V3, top: V3, ground: number, flumeTo: V3) {
    const m = MATS ?? (MATS = M());
    const dx = top[0] - foot[0], dy = top[1] - foot[1], dir = Math.sign(dx) || 1;
    this.L = Math.hypot(dx, dy); this.ang = Math.atan2(dy, Math.abs(dx)); this.ground = ground;
    // body frame: origin at the foot, local +x up the trough, y its normal, z across (world z)
    this.body.position.set(...foot); this.body.rotation.set(0, dir < 0 ? Math.PI : 0, 0); this.body.rotateZ(this.ang);
    this.root.add(this.body);
    const L = this.L, b = new Batch();
    // trough: floor + two sides + cross ribs + legs down to the floor / wall
    b.add(new THREE.BoxGeometry(L, 0.05, W_IN + 0.1).translate(L / 2, 0, 0), m.trough);
    for (const s of [-1, 1]) { b.add(new THREE.BoxGeometry(L, DEPTH, 0.05).translate(L / 2, DEPTH / 2, s * (W_IN / 2 + 0.03)), m.trough); b.add(new THREE.BoxGeometry(L, 0.06, 0.08).translate(L / 2, DEPTH + 0.02, s * (W_IN / 2 + 0.03)), m.troughDark); }
    for (let x = 0.5; x < L - 0.2; x += 1.2) b.add(new THREE.BoxGeometry(0.08, DEPTH + 0.1, W_IN + 0.24).translate(x, DEPTH / 2 - 0.02, 0), m.troughDark);
    // chain guide rails above the trough for the return run
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(L - 0.4, 0.05, 0.04).translate(L / 2, DEPTH + 0.32, s * 0.12), m.troughDark);
    for (let x = 0.8; x < L - 0.4; x += 1.6) for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.04, 0.32, 0.04).translate(x, DEPTH + 0.16, s * (W_IN / 2 + 0.03)), m.troughDark);
    b.build(this.body);
    // the static chain (wooden links shown as a dark band along the loop)
    { const pts: THREE.Vector3[] = []; const n = 80; for (let i = 0; i <= n; i++) { const p = this.loop((i / n) * this.per()); pts.push(V(p.x, p.y, 0)); }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.025, 4, true); const cm = new THREE.Mesh(g, m.chain); this.body.add(cm); }
    // sprockets (toothed wheels) at both ends
    for (const x of [0, L]) { const w = new THREE.Group(), wb = new Batch();
      wb.add(new THREE.CylinderGeometry(SPR * 0.8, SPR * 0.8, 0.12, 14).rotateX(Math.PI / 2), m.wheel);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; wb.add(new THREE.BoxGeometry(0.12, 0.1, 0.16).translate(0, SPR * 0.95, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)), m.pallet); }
      wb.build(w); w.position.set(x, DEPTH + 0.06, 0); this.body.add(w); this.wheels.push(w); }
    // pallets: square boards standing on the chain
    const pg = new THREE.BoxGeometry(0.04, 0.24, W_IN - 0.04); pg.translate(0, 0.12, 0);
    const N = Math.floor(this.per() / PITCH);
    for (let i = 0; i < N; i++) { const p = new THREE.Mesh(pg, m.pallet); p.castShadow = true; this.body.add(p); this.pallets.push(p); }
    // water riding up the trough, the spill sheet off the top end, the flume to the lake
    this.flowIn = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.3, W_IN - 0.02).rotateX(-Math.PI / 2).translate(L / 2, 0.14, 0), flowMat()); this.flowIn.layers.set(NOINK); this.body.add(this.flowIn);
    // world positions (the root sits at the set origin; body carries the transform)
    this.body.updateMatrixWorld(true);
    const wp = (x: number, y: number, z: number) => { const v = this.body.localToWorld(V(x, y, z)); return [v.x, v.y, v.z] as V3; };
    this.outlet = wp(L + 0.12, DEPTH * 0.6, 0); this.intake = wp(0.1, 0.1, 0);
    const ax = this.outlet, side = Math.sign(flumeTo[2] - ax[2]) || 1;
    this.chute = [ax[0], ground + 0.05, ax[2] + side * 1.6];
    // chute: an inclined plank channel from under the outlet over the coping
    { const cb = new Batch(), a = V(ax[0], ax[1] - 0.25, ax[2]), c = V(this.chute[0], this.chute[1] + 0.1, this.chute[2]), d = new THREE.Vector3().subVectors(c, a), l = d.length();
      const g = new THREE.BoxGeometry(0.5, 0.05, l); g.translate(0, 0, l / 2); const q = new THREE.Matrix4().lookAt(V(0, 0, 0), d, V(0, 1, 0)); g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)); g.applyMatrix4(q); g.translate(a.x, a.y, a.z); cb.add(g, m.trough);
      for (const s of [-1, 1]) { const gs = new THREE.BoxGeometry(0.05, 0.18, l); gs.translate(s * 0.27, 0.08, l / 2); gs.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)); gs.applyMatrix4(q); gs.translate(a.x, a.y, a.z); cb.add(gs, m.troughDark); }
      // the flume along the ground to the lake
      const f0 = V(this.chute[0], ground, this.chute[2]), f1 = V(...flumeTo), fl = f0.distanceTo(f1), fq = new THREE.Matrix4().lookAt(V(0, 0, 0), new THREE.Vector3().subVectors(f1, f0), V(0, 1, 0));
      const base = new THREE.BoxGeometry(0.7, 0.06, fl); base.translate(0, 0.03, -fl / 2); base.applyMatrix4(fq); base.translate(f0.x, f0.y, f0.z); cb.add(base, m.trough);
      for (const s of [-1, 1]) { const g2 = new THREE.BoxGeometry(0.05, 0.3, fl); g2.translate(s * 0.36, 0.15, -fl / 2); g2.applyMatrix4(fq); g2.translate(f0.x, f0.y, f0.z); cb.add(g2, m.troughDark); }
      cb.build(this.root);
      const sg = new THREE.PlaneGeometry(0.42, l); sg.rotateX(-Math.PI / 2); sg.translate(0, 0.07, -l / 2); sg.applyMatrix4(q); sg.translate(a.x, a.y, a.z);
      this.flowOut = new THREE.Mesh(sg, flowMat()); this.flowOut.layers.set(NOINK); this.root.add(this.flowOut);
      (this.flowOut.material as THREE.MeshBasicMaterial).map!.repeat.set(1, l / 1.5);
      const ff = new THREE.PlaneGeometry(0.6, fl); ff.rotateX(-Math.PI / 2); ff.translate(0, 0.13, -fl / 2); ff.applyMatrix4(fq); ff.translate(f0.x, f0.y, f0.z);
      this.flowFlume = new THREE.Mesh(ff, flowMat()); this.flowFlume.layers.set(NOINK); this.root.add(this.flowFlume);
      (this.flowFlume.material as THREE.MeshBasicMaterial).map!.repeat.set(1, fl / 2);
    }
    // the treadle axle: from the top sprocket across the coping to two hubs with four pedal spokes each; frame posts + lean bar
    const hubZ = [1.9, 2.6].map((d) => ax[2] + side * d), axY = ax[1] + 0.1, axX = ax[0] - (dir > 0 ? 0.1 : -0.1);
    { const fb = new Batch();
      fb.add(new THREE.CylinderGeometry(0.07, 0.07, Math.abs(hubZ[1] - ax[2]) + 0.6, 10).rotateX(Math.PI / 2), m.wheel, new THREE.Matrix4().makeTranslation(axX, axY, (ax[2] + hubZ[1]) / 2 + side * 0.2));
      for (const z of [ax[2] + side * 0.7, hubZ[1] + side * 0.5]) { fb.add(new THREE.BoxGeometry(0.14, axY - ground + 0.2, 0.14).translate(axX, (axY + ground) / 2 + 0.1, z), m.frame); fb.add(new THREE.BoxGeometry(0.5, 0.12, 0.3).translate(axX, ground + 0.06, z), m.frame); }
      const barX = axX + dir * 0.85; // the lean bar in front of the crew (they face down the trough)
      for (const z of [ax[2] + side * 1.3, hubZ[1] + side * 0.6]) fb.add(new THREE.BoxGeometry(0.1, 1.25, 0.1).translate(barX, ground + 0.62, z), m.frame);
      fb.add(new THREE.CylinderGeometry(0.045, 0.045, Math.abs(hubZ[1] - ax[2]) + 0.2, 8).rotateX(Math.PI / 2), m.frame, new THREE.Matrix4().makeTranslation(barX, ground + 1.15, (ax[2] + side * 1.3 + hubZ[1] + side * 0.6) / 2));
      fb.build(this.root);
      for (const z of hubZ) { const h = new THREE.Group(), hb = new Batch();
        hb.add(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12).rotateX(Math.PI / 2), m.wheel);
        for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2, mm = new THREE.Matrix4().makeRotationZ(a); hb.add(new THREE.BoxGeometry(0.06, 0.62, 0.06).translate(0, 0.31, 0).applyMatrix4(mm), m.frame); hb.add(new THREE.BoxGeometry(0.16, 0.06, 0.3).translate(0, 0.62, 0).applyMatrix4(mm), m.pedal); }
        hb.build(h); h.position.set(axX, axY, z); this.root.add(h); this.hubG.push(h); this.hubs.push([axX, axY, z]);
        this.crew.push([axX - dir * 0.55, ground, z]); }
    }
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.layers.isEnabled(NOINK)) { o.castShadow = true; o.receiveShadow = true; } });
  }
  private per() { return 2 * this.L + 2 * Math.PI * SPR; }
  /** point on the chain loop at arc s (local body coords): up the trough floor, round the top, back down above, round the foot */
  private loop(s: number) {
    const L = this.L, P = this.per(); s = ((s % P) + P) % P; const cy = DEPTH + 0.06;
    if (s < L) return { x: s, y: cy - SPR, a: 0 };
    s -= L; if (s < Math.PI * SPR) { const a = -Math.PI / 2 + s / SPR; return { x: L + Math.cos(a) * SPR, y: cy + Math.sin(a) * SPR, a: a + Math.PI / 2 }; }
    s -= Math.PI * SPR; if (s < L) return { x: L - s, y: cy + SPR, a: Math.PI };
    s -= L; const a = Math.PI / 2 + s / SPR; return { x: Math.cos(a) * SPR, y: cy + Math.sin(a) * SPR, a: a + Math.PI / 2 };
  }
  /** travel = chain metres moved (pure), on = 0..1 pumping, wet = water is reaching the intake */
  update(travel: number, on: number, wet: boolean, t: number) {
    this.pallets.forEach((p, i) => { const q = this.loop(travel + i * PITCH); p.position.set(q.x, q.y, 0); p.rotation.set(0, 0, q.a); });
    for (const w of this.wheels) w.rotation.z = -travel / SPR;
    for (const h of this.hubG) h.rotation.z = -travel / SPR;
    const flowing = on > 0.05 && wet;
    for (const m of [this.flowIn, this.flowOut, this.flowFlume]) { m.visible = flowing; ((m.material as THREE.MeshBasicMaterial).opacity = 0.92 * Math.min(1, on * 1.4)); }
    if (!flowing) return;
    ((this.flowIn.material as THREE.MeshBasicMaterial).map!).offset.set(0, -travel / 1.2);
    ((this.flowFlume.material as THREE.MeshBasicMaterial).map!).offset.set(0, -t * 1.2);
    ((this.flowOut.material as THREE.MeshBasicMaterial).map!).offset.set(0, -t * 2.2);
  }
}
