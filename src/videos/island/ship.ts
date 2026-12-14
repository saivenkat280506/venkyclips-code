// The hero props at sea: the schooner Peor es Nada (two masts, gaff sails, jib, bowsprit) and a small rowboat (the ship's boat /
// the hunters' boat). Local axes: x along the hull (bow toward +x), y up, z to port. Hulls are lofted from cross sections.
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n);

const planks = (key: string, base: string) => ctex(key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = jit(r, base, 0.08, 5, 0.1); g.fillRect(0, y + 2, 512, 28); g.fillStyle = "rgba(30,16,8,.55)"; g.fillRect(0, y, 512, 3);
    for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(30,16,8,.35)"; g.fillRect(r() * 512, y + 3, 3, 28); } }
});
const canvas = (key: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(120,100,70,.35)"; g.fillRect(x, 0, 2, 256); }
  for (let k = 0; k < 40; k++) { g.fillStyle = jit(r, "#d8c8a4", 0.06, 4, 0.1); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(r() * 256, r() * 256, 30, 14, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
});

/** lofted hull: length L, beam B, depth D; sheer rises toward bow and stern */
const hull = (L: number, B: number, D: number, nx = 24, nr = 9) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const u = i / nx, x = (u - 0.5) * L, e = Math.abs(u - 0.5) * 2;
    const w = (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(e, u > 0.5 ? 1.7 : 2.6)), 0.55) + 0.02;
    const sheer = D * 0.15 * e * e + (u > 0.5 ? D * 0.12 * e * e : 0), keel = -D * (1 - 0.35 * e * e);
    for (let j = 0; j <= nr * 2; j++) {
      const a = (j / (nr * 2)) * Math.PI; // 0 = port sheer, pi/2 = keel, pi = starboard sheer
      const s = Math.sin(a), c = Math.cos(a);
      pos.push(x, sheer + (keel - sheer) * Math.pow(s, 1.6), w * Math.sign(c) * Math.pow(Math.abs(c), 0.45));
      uv.push(u * L / 3, j / (nr * 2));
    }
  }
  const nn = nr * 2 + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nr * 2; j++) { const a = i * nn + j, b = a + nn; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return { geo: g, half: (x: number) => { const u = x / L + 0.5, e = Math.abs(u - 0.5) * 2; return (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(e, u > 0.5 ? 1.7 : 2.6)), 0.55); } };
};
/** a flat deck following the hull outline */
const deck = (L: number, half: (x: number) => number, y: number) => {
  const sh = new THREE.Shape(), n = 24;
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * L * 0.98; const p = [x, -half(x) * 0.95]; if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }
  for (let i = n; i >= 0; i--) { const x = (i / n - 0.5) * L * 0.98; sh.lineTo(x, half(x) * 0.95); }
  const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g;
};
/** a sail as a slightly bellied quad / triangle (points in the x-y plane of the mast, bellied along z) */
const sail = (pts: [number, number][], belly: number) => {
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new THREE.ShapeGeometry(sh, 6); const p = g.attributes.position as THREE.BufferAttribute;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // subdivide by re-triangulating a grid clipped to the shape is overkill: belly the existing vertices by their distance from the edges
  for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - x0) / (x1 - x0 || 1), v = (p.getY(i) - y0) / (y1 - y0 || 1); p.setZ(i, belly * Math.sin(u * Math.PI) * Math.sin(Math.max(0.05, v) * Math.PI * 0.9)); }
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - x0) / 3, (p.getY(i) - y0) / 3);
  g.computeVertexNormals(); return g;
};

export type Ship = { root: THREE.Group; sails: THREE.Object3D[]; deckY: number };
/** the schooner, ~22 m on deck */
export const buildSchooner = (): Ship => {
  const root = new THREE.Group(), b = new Batch();
  const L = 22, B = 6.2, D = 3.2;
  const hullM = lamb({ map: (() => { const t = planks("schHull", "#3a2a22").clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; })(), side: THREE.DoubleSide });
  const deckM = lamb({ map: (() => { const t = planks("schDeck", "#b08a5a").clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); t.needsUpdate = true; return t; })(), side: THREE.DoubleSide });
  const wood = lamb({ color: "#6a4a30" }), dark = lamb({ color: "#2a2020" }), white = lamb({ color: "#e8e0cc" }), red = lamb({ color: "#a8322a" });
  const sailM = lamb({ map: canvas("schSail"), side: THREE.DoubleSide });
  const h = hull(L, B, D); b.add(h.geo, hullM);
  // a painted cream band along the sheer and a red boot top
  const band = hull(L * 1.002, B * 1.01, D * 0.22); b.add(band.geo, white, mtx(0, 0.05, 0));
  b.add(deck(L, h.half, 0.15), deckM);
  // bulwark rail
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) { const x0 = (i / 20 - 0.5) * L * 0.95, x1 = ((i + 1) / 20 - 0.5) * L * 0.95; const z0 = s * h.half(x0) * 0.96, z1 = s * h.half(x1) * 0.96;
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); b.add(new THREE.BoxGeometry(len + 0.05, 0.12, 0.12), wood, mtx((x0 + x1) / 2, 0.75, (z0 + z1) / 2, a)); if (i % 2 === 0) b.add(new THREE.BoxGeometry(0.1, 0.6, 0.1), wood, mtx(x0, 0.45, z0)); }
  // cabin trunk aft, hatch, wheel
  b.add(new THREE.BoxGeometry(4, 0.8, 2.6), lamb({ color: "#8a6a48" }), mtx(-5.5, 0.55, 0)); b.add(new THREE.BoxGeometry(4.2, 0.12, 2.8), dark, mtx(-5.5, 0.98, 0));
  b.add(new THREE.BoxGeometry(1.6, 0.4, 1.6), lamb({ color: "#7a5a3a" }), mtx(2.5, 0.35, 0));
  b.add(new THREE.TorusGeometry(0.45, 0.05, 6, 16), wood, mtx(-8.6, 1.2, 0, Math.PI / 2)); b.add(cyl(0.08, 0.08, 1.0), wood, mtx(-8.6, 0.6, 0));
  // masts, booms, gaffs, bowsprit
  const fore = 4.2, main = -2.6, mh = 19;
  for (const mx of [fore, main]) { b.add(cyl(0.22, 0.14, mh, 10), wood, mtx(mx, mh / 2, 0)); b.add(cyl(0.12, 0.1, 0.5, 8), dark, mtx(mx, mh + 0.2, 0)); }
  b.add(cyl(0.18, 0.08, 9, 8), wood, mtx(L / 2 + 3, 1.0, 0, 0, [1, 1, 1], 0, -Math.PI / 2 + 0.18));
  // rigging: shrouds + stays as thin dark cylinders
  const rope = (a: THREE.Vector3, c: THREE.Vector3) => { const d = c.clone().sub(a), l = d.length(); const g = cyl(0.025, 0.025, l, 4); g.applyMatrix4(new THREE.Matrix4().lookAt(V(0, 0, 0), d, V(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); b.add(g, dark); };
  for (const mx of [fore, main]) for (const s of [-1, 1]) for (const dx of [-0.6, 0.4]) rope(V(mx, mh * 0.88, 0), V(mx + dx, 0.75, s * h.half(mx + dx) * 0.95));
  rope(V(fore, mh * 0.95, 0), V(L / 2 + 7, 1.8, 0)); rope(V(main, mh * 0.95, 0), V(fore, mh * 0.6, 0)); rope(V(main, mh * 0.9, 0), V(-L / 2, 1.2, 0));
  b.build(root);
  // sails (separate meshes so the storm can reef them): fore + main gaff sails, the jib
  const sails: THREE.Object3D[] = [];
  const addSail = (geo: THREE.BufferGeometry, x: number) => { const m = new THREE.Mesh(geo, sailM); m.position.set(x, 0, 0); m.castShadow = true; m.receiveShadow = true; root.add(m); sails.push(m); return m; };
  addSail(sail([[0, 2.2], [-6.4, 2.0], [-6.0, 13.5], [0, 16.5]], 0.9), main);
  addSail(sail([[0, 2.2], [-5.6, 2.0], [-5.2, 12.5], [0, 15.5]], 0.8), fore);
  addSail(sail([[0.2, 1.8], [L / 2 + 6.4 - fore, 1.8], [0.2, 16.5]], 0.7), fore);
  // booms + gaffs
  const sp = new Batch();
  for (const [mx, bl, gl, gy] of [[main, 6.6, 6.2, 16.5], [fore, 5.8, 5.4, 15.5]] as [number, number, number, number][]) {
    sp.add(cyl(0.1, 0.08, bl, 6), wood, mtx(mx - bl / 2, 2.1, 0, 0, [1, 1, 1], 0, Math.PI / 2));
    sp.add(cyl(0.09, 0.07, gl, 6), wood, mtx(mx - gl / 2 * Math.cos(0.45), gy - gl / 2 * Math.sin(0.45), 0, 0, [1, 1, 1], 0, Math.PI / 2 - 0.45)); }
  sp.add(new THREE.BoxGeometry(1.4, 0.9, 0.05), red, mtx(main, mh - 0.2, 0.3)); // a small red pennant
  sp.build(root);
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { root, sails, deckY: 0.15 };
};

/** a small open rowboat ~4.6 m, thwarts, two oars resting out */
export const buildRowboat = (col = "#6a4a32"): THREE.Group => {
  const root = new THREE.Group(), b = new Batch();
  const L = 4.6, B = 1.5, D = 0.6;
  const h = hull(L, B, D, 16, 6);
  b.add(h.geo, lamb({ map: (() => { const t = planks("rowHull" + col, col).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; })(), side: THREE.DoubleSide }));
  const wood = lamb({ color: "#9a7448" });
  for (const x of [-1.2, 0, 1.0]) b.add(new THREE.BoxGeometry(0.22, 0.05, h.half(x) * 1.9), wood, mtx(x, -0.12, 0));
  for (const s of [-1, 1]) { b.add(cyl(0.035, 0.035, 2.6, 6), wood, mtx(0.1, 0.0, s * 1.4, 0, [1, 1, 1], s * 1.25, 0)); b.add(new THREE.BoxGeometry(0.5, 0.03, 0.14), wood, mtx(0.1, -0.28, s * 2.5)); }
  b.build(root);
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return root;
};
