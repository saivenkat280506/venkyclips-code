// The places of "A Mailman Tripped on a Rock and Built a Palace", built procedurally in the planes / bridge style: Batch-merged pieces (one draw call per
// material), painted HD canvas textures (ctex + rng + jit from paint.ts), two-tone shading (twoTone from shade.ts).
// No model kits. Dynamic painted faces (boards, dials, signs) are unlit canvases on the NOINK layer.
// TODO(story): replace the stub "main" set (a lawn, a path and a small painted house) with the story's places.
// See src/videos/planes/sets.ts for five full worked sets (airfield, hangar, ops room, dusk runway, classroom).
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit, grassHD } from "./paint";
import { twoTone } from "./shade";
import { SET_AT, SetName, V3 } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(...s));

// ---------------- painted textures (example) ----------------
const plasterHD = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = jit(r, col, 0.06, 4, 0.1); const w = 3 + r() * 10; g.fillRect(r() * 512, r() * 512, w, w); }
});
const pathHD = () => ctex("pathHD", 512, 512, (g, r) => {
  g.fillStyle = "#cdb38c"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 160; k++) { g.fillStyle = jit(r, "#b89c74", 0.08, 6, 0.12); g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 26, 8 + r() * 18, r() * 3, 0, 7); g.fill(); }
});

export type Sets = { groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D> };

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const grass = lamb({ map: grassHD() }); grass.map!.repeat.set(60, 60); grass.map!.wrapS = grass.map!.wrapT = THREE.RepeatWrapping; grass.map!.needsUpdate = true;
  const M = { grass, path: lamb({ map: pathHD() }), wall: lamb({ map: plasterHD("plasterStub", "#e7dcc3") }), roof: lamb({ color: "#b4553a" }),
    trim: lamb({ color: "#5a3a22" }), door: lamb({ color: "#3f6a8a" }) };
  const fg: Record<string, THREE.Object3D> = {};

  // ===== main (stub) =====
  {
    const b = new Batch(), G = groups.main;
    const ground = new THREE.PlaneGeometry(1600, 1600); ground.rotateX(-Math.PI / 2); b.add(ground, M.grass);
    const path = new THREE.PlaneGeometry(2.2, 40); path.rotateX(-Math.PI / 2); b.add(path, M.path, mtx(0, 0.01, -10));
    b.add(boxGeo(V(-3, 0, -9), V(3, 3.2, -5), 2), M.wall);                            // house body
    const roof = new THREE.ConeGeometry(4.6, 2.4, 4); roof.rotateY(Math.PI / 4); b.add(roof, M.roof, mtx(0, 4.4, -7, 0, [1, 1, 0.72]));
    b.add(boxGeo(V(-0.55, 0, -5.02), V(0.55, 2.1, -4.92)), M.door);
    b.add(boxGeo(V(-0.7, 2.1, -5.05), V(0.7, 2.25, -4.9)), M.trim);
    b.build(G);
  }
  return { groups, fg };
};
