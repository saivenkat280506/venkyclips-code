// The hero prop: the half-built wooden pagoda of Brahma Heaven Temple (three storeys of bare fresh timber on a stone
// plinth). Built once per instance (site, skyline copy, Yu Hao's table model); world.ts poses it every frame with
// set({ sway, tiles, boards, slosh }):
//   sway   - lean of the storeys (pagodaMath TH), the storeys are nested groups so the top bends the most
//   tiles  - 0..1 grey tile rows laid course by course on the three eaves (outer edge first), then the top roof + finial
//   boards - 0..1 floorboards laid on the two upper floors, back to front (drawRange over sorted merged geometry)
//   slosh  - tilt of the tea in the little bowl on the second floor (the silent gag)
//   box    - 0..1 glowing "closed box" outline on each storey (line 15 diagram)
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { PL, SH, HW, TH, NJ, NB, joistX } from "./pagodaMath";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const phong = (p: THREE.MeshPhongMaterialParameters) => twoTone(new THREE.MeshPhongMaterial(p));

// ---------------- painted textures ----------------
/** fresh-cut timber: pale honey with long grain streaks and a few knots */
export const timberHD = (key = "timberHD", base = "#b8683a") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 140; k++) {
    const x = r() * 512; g.strokeStyle = jit(r, k % 3 ? "#9a4e2a" : "#c87a48", 0.08, 4, 0.1); g.lineWidth = 1 + r() * 3;
    g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y / 60 + k) * 4, y); g.stroke();
  }
  for (let k = 0; k < 6; k++) { const x = r() * 512, y = r() * 512; g.fillStyle = "#9a6a3c"; g.beginPath(); g.ellipse(x, y, 7, 12, 0, 0, 7); g.fill(); g.strokeStyle = "#b47e4a"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 13, 22, 0, 0, 7); g.stroke(); }
});
/** grey clay roof tiles: vertical channels with round cover tiles and course lines */
export const tileHD = () => ctex("tileHD", 512, 512, (g, r) => {
  g.fillStyle = "#5c6672"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    g.fillStyle = "#47505c"; g.fillRect(x, 0, 8, 512);
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = jit(r, "#76808c", 0.07, 3, 0.1); g.fillRect(x + 12, y + 4, 16, 58);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x + 14, y + 6, 4, 50);
      g.fillStyle = "rgba(20,24,34,.35)"; g.fillRect(x + 8, y + 58, 24, 6);
    }
  }
});
const plankTex = () => ctex("boardHD", 512, 128, (g, r) => {
  g.fillStyle = "#c08a52"; g.fillRect(0, 0, 512, 128);
  for (let k = 0; k < 40; k++) { const y = r() * 128; g.strokeStyle = jit(r, "#a87440", 0.1, 4, 0.1); g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 50 + k) * 3); g.stroke(); }
  g.fillStyle = "#3a2418"; for (const x of [18, 494]) for (const y of [30, 98]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } // nail heads
});

const M = (() => {
  let m: Record<string, THREE.Material> | null = null;
  return () => m ?? (m = {
    post: lamb({ map: timberHD("postHD", "#9e4a28") }), beam: lamb({ map: timberHD() }), joist: lamb({ map: timberHD("joistHD", "#b0603a") }),
    stone: lamb({ map: ctex("plinthHD", 512, 512, (g, r) => {
      g.fillStyle = "#b9b2a4"; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -64 : 0; x < 512; x += 128) { g.fillStyle = jit(r, "#bdb5a6", 0.07, 4, 0.12); g.fillRect(x + 3, y + 3, 122, 58); }
    }) }),
    tile: lamb({ map: tileHD(), side: THREE.DoubleSide }), ridge: lamb({ color: "#3e4652" }), board: lamb({ map: plankTex() }),
    gold: phong({ color: "#e0b040", specular: "#fff2b0", shininess: 60 }), bamboo: lamb({ color: "#5e5a34" }), rope: lamb({ color: "#7a5a3a" }),
    red: lamb({ color: "#a8362c" }), bowl: phong({ color: "#e8e4d6", specular: "#ffffff", shininess: 50 }), tea: lamb({ color: "#9a7a2a" }),
  });
})();

const mx = (x: number, y: number, z: number, ry = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, "YXZ")), V(...s));
/** a round-ish beam from a to b (8-sided cylinder) */
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};

/** one eave skirt, rows emitted outer edge first (so a drawRange lays the tiles course by course from the drip edge up).
 *  inner half width w at yIn, outer half width wo at yOut, corners turned up by `lift` */
const eaveGeo = (w: number, wo: number, yIn: number, yOut: number, rows: number, segs: number, lift: number) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const pt = (side: number, s: number, u: number): [number, number, number] => {
    const half = w + (wo - w) * u, a = s * half;
    const y = yIn + (yOut - yIn) * u - 0.22 * Math.sin(Math.PI * u) * (1 - 0.6 * s * s) + lift * u * u * Math.abs(s) ** 6;
    return side === 0 ? [a, y, half] : side === 1 ? [half, y, -a] : side === 2 ? [-a, y, -half] : [-half, y, a];
  };
  for (let r = 0; r < rows; r++) {
    const u1 = 1 - r / rows, u0 = 1 - (r + 1) / rows;
    for (let side = 0; side < 4; side++) {
      const base = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const s = -1 + (2 * i) / segs;
        for (const u of [u0, u1]) { pos.push(...pt(side, s, u)); uv.push((s * (w + (wo - w) * u)) / 1.1, u * (wo - w) / 0.9); }
      }
      for (let i = 0; i < segs; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return { g, perRow: 4 * segs * 6, pt };
};

type Reveal = { mesh: THREE.Mesh; per: number; n: number };

export class Pagoda {
  root = new THREE.Group();
  storeys: THREE.Group[] = [];
  private tiles: Reveal[] = [];          // eave 0, 1, 2 (rows), in order
  private ridges: THREE.Object3D[] = [];
  private cap: THREE.Group;
  private boards: Reveal[] = [];
  private tea: THREE.Mesh; bowl: THREE.Group;
  private boxes: THREE.Mesh[] = [];
  private key = "";

  constructor(opts: { scaffold?: boolean; ladder?: boolean } = {}) {
    const m = M();
    // plinth + steps (not swaying)
    {
      const b = new Batch();
      b.add(boxGeo(V(-4.3, 0, -4.3), V(4.3, PL, 4.3), 1.2), m.stone);
      for (let i = 0; i < 3; i++) b.add(boxGeo(V(-1.4, 0, 4.3), V(1.4, PL - i * 0.18, 4.3 + 0.38 * (3 - i)), 1.2), m.stone);
      b.build(this.root);
    }
    let parent: THREE.Object3D = this.root;
    for (let k = 0; k < 3; k++) {
      const G = new THREE.Group(); G.position.set(0, k === 0 ? PL : SH, 0); parent.add(G); this.storeys.push(G); parent = G;
      const w = HW[k], b = new Batch();
      // posts: corners + two per side
      const xs = [-w, -w / 3, w / 3, w];
      for (const x of xs) for (const z of xs) if (Math.abs(x) === w || Math.abs(z) === w) b.add(new THREE.CylinderGeometry(0.15, 0.17, SH, 10), m.post, mx(x, SH / 2, z));
      // ring beam at the top, sill beam at the bottom, brackets on every post top
      for (const [y0, y1] of [[SH - 0.38, SH - 0.06], [0.0, 0.22]] as const) {
        b.add(boxGeo(V(-w - 0.12, y0, w - 0.14), V(w + 0.12, y1, w + 0.14)), m.beam); b.add(boxGeo(V(-w - 0.12, y0, -w - 0.14), V(w + 0.12, y1, -w + 0.14)), m.beam);
        b.add(boxGeo(V(-w - 0.14, y0, -w), V(-w + 0.14, y1, w)), m.beam); b.add(boxGeo(V(w - 0.14, y0, -w), V(w + 0.14, y1, w)), m.beam);
      }
      for (const x of xs) for (const z of xs) if (Math.abs(x) === w || Math.abs(z) === w) {
        b.add(boxGeo(V(x - 0.2, SH - 0.06, z - 0.2), V(x + 0.2, SH + 0.16, z + 0.2)), m.beam);
        const ox = Math.abs(x) === w ? Math.sign(x) : 0, oz = Math.abs(z) === w ? Math.sign(z) : 0;
        b.add(boxGeo(V(x - 0.09 + Math.min(0, ox) * 0.7, SH + 0.16, z - 0.09 + Math.min(0, oz) * 0.7), V(x + 0.09 + Math.max(0, ox) * 0.7, SH + 0.32, z + 0.09 + Math.max(0, oz) * 0.7)), m.beam);
      }
      // bare rafters fanning out over the eave
      for (let side = 0; side < 4; side++) for (let i = 0; i <= 6; i++) {
        const s = -1 + i / 3, yaw = side * (Math.PI / 2), along = s * w;
        const a = new THREE.Vector3(along, SH + 0.3, w - 0.5).applyAxisAngle(V(0, 1, 0), yaw), c = new THREE.Vector3(along * (1 + 0.5 / w * 1.5), SH - 0.35 + 0.25 * Math.abs(s) ** 6, w + 1.45).applyAxisAngle(V(0, 1, 0), yaw);
        b.add(rod(a, c, 0.06, 6), m.beam);
      }
      // floor joists + cross beams (floors of storey 1 and 2)
      if (k > 0) {
        for (let i = 0; i < NJ; i++) { const x = joistX(k, i); b.add(boxGeo(V(x - 0.08, -0.24, -w), V(x + 0.08, 0, w)), m.joist); }
        b.add(boxGeo(V(-w, -0.42, -0.1), V(w, -0.24, 0.1)), m.beam);
        // railing between the posts
        for (let side = 0; side < 4; side++) {
          const yaw = side * (Math.PI / 2);
          b.add(boxGeo(V(-w, 0.92, w - 0.05), V(w, 1.02, w + 0.05)).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw)), m.beam);
          for (let i = 1; i < 12; i++) { const x = -w + (i * 2 * w) / 12; if (Math.abs(Math.abs(x) - w / 3) < 0.1) continue; b.add(boxGeo(V(x - 0.03, 0, w - 0.03), V(x + 0.03, 0.92, w + 0.03)).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw)), m.beam); }
        }
      }
      // a lattice panel on the back of each storey (the first wall going up)
      for (let i = 0; i < 9; i++) b.add(boxGeo(V(-w / 3 + (i * 2 * w) / 3 / 8 - 0.025, 0.2, -w - 0.02), V(-w / 3 + (i * 2 * w) / 3 / 8 + 0.025, SH - 0.4, -w + 0.04)), m.beam);
      for (let i = 0; i < 6; i++) b.add(boxGeo(V(-w / 3, 0.3 + i * 0.45, -w - 0.02), V(w / 3, 0.35 + i * 0.45, -w + 0.04)), m.beam);
      if (k === 2 && opts.scaffold) { // bamboo scaffold around the unfinished top storey
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(rod(V(sx * (w + 0.8), -1.4, sz * (w + 0.8)), V(sx * (w + 0.8), SH + 1.3, sz * (w + 0.8)), 0.06), m.bamboo);
        for (const y of [0.1, 1.4, 2.6]) for (let side = 0; side < 4; side++) {
          const yaw = side * (Math.PI / 2), a = new THREE.Vector3(-(w + 0.9), y, w + 0.8).applyAxisAngle(V(0, 1, 0), yaw), c = new THREE.Vector3(w + 0.9, y + 0.05, w + 0.8).applyAxisAngle(V(0, 1, 0), yaw);
          b.add(rod(a, c, 0.045), m.bamboo);
        }
              }
      if (k === 0 && opts.ladder) { // a long ladder up the front right to the second floor
        const x0 = 1.9, z0 = w + 1.9, z1 = w + 0.15;
        for (const dx of [-0.28, 0.28]) b.add(rod(V(x0 + dx, -PL, z0), V(x0 + dx, SH + 0.9, z1), 0.05), m.bamboo);
        for (let i = 1; i < 12; i++) { const u = i / 12; b.add(rod(V(x0 - 0.28, -PL + u * (SH + 1.45), z0 + (z1 - z0) * u), V(x0 + 0.28, -PL + u * (SH + 1.45), z0 + (z1 - z0) * u), 0.03), m.bamboo); }
      }
      b.build(G);
      // ---- tiles (eave rows, outer edge first) + hip ridges ----
      const rows = 6, e = eaveGeo(w, w + 1.6, SH + 0.42, SH - 0.38, rows, 10, 0.55);
      const tm = new THREE.Mesh(e.g, m.tile); tm.castShadow = tm.receiveShadow = true; G.add(tm);
      this.tiles.push({ mesh: tm, per: e.perRow, n: rows });
      const rb = new Batch();
      for (let side = 0; side < 4; side++) {
        const pts = [0, 0.35, 0.7, 1].map((u) => V(...e.pt(side, 1, u)).add(V(0, 0.06, 0)));
        for (let i = 0; i < 3; i++) rb.add(rod(pts[i], pts[i + 1], 0.09, 8), m.ridge);
        rb.add(new THREE.ConeGeometry(0.1, 0.42, 8), m.ridge, new THREE.Matrix4().compose(pts[3].clone().add(V(0, 0.12, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)), V(1, 1, 1)));
      }
      const rm = new THREE.Group(); rb.build(rm); G.add(rm); this.ridges.push(rm);
      // ---- floorboards (storey 1, 2), back to front ----
      if (k > 0) {
        const parts: THREE.BufferGeometry[] = [];
        const bw = (2 * w) / NB;
        for (let i = 0; i < NB; i++) { const z = -w + i * bw; parts.push(boxGeo(V(-w - 0.05, 0, z + 0.01), V(w + 0.05, 0.05, z + bw - 0.01))); }
        const bm = new THREE.Mesh(mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p), false), m.board);
        bm.castShadow = bm.receiveShadow = true; G.add(bm);
        this.boards.push({ mesh: bm, per: (parts[0].index ? parts[0].index.count : parts[0].attributes.position.count), n: NB });
      }
      // ---- the glowing box outline of this storey (line 15) ----
      {
        const W = w + 0.2, y0 = 0.02, y1 = SH + 0.05, parts: THREE.BufferGeometry[] = [];
        const c = [V(-W, 0, -W), V(W, 0, -W), V(W, 0, W), V(-W, 0, W)];
        for (let i = 0; i < 4; i++) {
          const a = c[i], d = c[(i + 1) % 4];
          parts.push(rod(a.clone().setY(y0), d.clone().setY(y0), 0.1, 6), rod(a.clone().setY(y1), d.clone().setY(y1), 0.1, 6), rod(a.clone().setY(y0), a.clone().setY(y1), 0.1, 6));
        }
        const bx = new THREE.Mesh(mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p), false),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.45), transparent: true, depthTest: false, fog: false }));
        bx.layers.set(NOINK); bx.renderOrder = 8; bx.visible = false; G.add(bx); this.boxes.push(bx);
      }
    }
    // ---- the top roof + gold finial (after the last eave) ----
    this.cap = new THREE.Group();
    {
      const w = HW[2], b = new Batch();
      const cone = new THREE.ConeGeometry(w * Math.SQRT2 + 0.05, 2.3, 4, 1, true); cone.rotateY(Math.PI / 4);
      b.add(cone, m.tile, mx(0, SH + 0.42 + 1.15, 0));
      b.add(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 8), m.gold, mx(0, SH + 2.6 + 1.0, 0));
      for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(0.34 - i * 0.045, 0.05, 6, 16).rotateX(Math.PI / 2), m.gold, mx(0, SH + 2.9 + i * 0.36, 0));
      b.add(new THREE.SphereGeometry(0.2, 12, 10), m.gold, mx(0, SH + 4.95, 0));
      b.build(this.cap);
    }
    this.storeys[2].add(this.cap);
    // ---- the tea bowl on a joist of the second floor ----
    this.bowl = new THREE.Group();
    {
      const pts = [[0, 0], [0.07, 0.0], [0.1, 0.03], [0.12, 0.08], [0.115, 0.085], [0.09, 0.03], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
      const bw = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m.bowl); bw.castShadow = true; this.bowl.add(bw);
      this.tea = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20).rotateX(-Math.PI / 2), m.tea); this.tea.position.y = 0.06; this.bowl.add(this.tea);
      this.bowl.position.set(joistX(1, 5), 0, 0.9); this.storeys[1].add(this.bowl);
    }
  }

  set(o: { sway: number; tiles: number; boards: number; slosh?: number; box?: number }) {
    for (let k = 0; k < 3; k++) this.storeys[k].rotation.z = o.sway * TH[k];
    const key = `${Math.round(o.tiles * 200)}|${Math.round(o.boards * 200)}`;
    if (key !== this.key) {
      this.key = key;
      // tiles: 3 eaves x 6 rows, then 20 % of the budget for the top roof
      const rowsAll = this.tiles.reduce((a, t) => a + t.n, 0), shown = Math.floor(Math.min(1, o.tiles / 0.85) * rowsAll + 1e-6);
      let left = shown;
      this.tiles.forEach((t, i) => {
        const n = Math.max(0, Math.min(t.n, left)); left -= t.n;
        t.mesh.geometry.setDrawRange(0, n * t.per); t.mesh.visible = n > 0;
        this.ridges[i].visible = n >= t.n;
      });
      const cu = Math.max(0, (o.tiles - 0.85) / 0.15);
      this.cap.visible = cu > 0; this.cap.scale.set(1, Math.max(0.001, Math.min(1, cu)), 1);
      for (const bd of this.boards) {
        const n = Math.floor(o.boards * bd.n + 1e-6);
        bd.mesh.geometry.setDrawRange(0, n * bd.per); bd.mesh.visible = n > 0;
      }
    }
    // tea: tilts the other way from the lean, amplified (sloshing); flat when the floor is still
    const sl = o.slosh ?? 0;
    this.tea.rotation.set(sl * 0.6, 0, -sl);
    this.tea.position.y = 0.06 + Math.abs(sl) * 0.01;
    const bx = o.box ?? 0;
    this.boxes.forEach((b, i) => { b.visible = bx > 0; (b.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(1, bx * 3 - i)); });
  }
}
