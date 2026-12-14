// The places of "She Was Left Alone on an Island for 18 Years", built procedurally (height-field terrain with painted vertex
// colours, displaced rocks, Batch-merged props, painted canvas textures, two-tone shading): the storm shore (rocks, cliffs, the
// headlands), the dunes with the whale-bone hut + the tally bone, the beach (tide-pool rocks, the drying rack, the sand message,
// the swash), the Santa Barbara mission (adobe church, bell tower, arcade, the candle ledge). No model kits, no real photos.
import * as THREE from "three";
import { Batch, V } from "./build";
import { ctex, jit, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { SET_AT, SetName, V3, groundH, ROCKS, rockTopY, HUT, HUT_R, FIRE, TALLY, RACK, MSG, CHURCH, LEDGE, vnoise } from "./story";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
export const mtx = (x: number, y: number, z: number, ry = 0, s: V3 = [1, 1, 1], rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...s));
const wrap = (t: THREE.Texture, rx = 1, ry = 1) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
const cyl = (r: number, h: number, n = 10) => new THREE.CylinderGeometry(r, r, h, n);
const KK = "#241726";
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = KK, lw = 10, maxW?: number, font = "'Arial Black', Arial, sans-serif") => {
  g.font = `900 ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(s, x, y, maxW); } g.fillStyle = fill; g.fillText(s, x, y, maxW);
};

// ---------------- painted textures ----------------
/** a near-white grain (the vertex colours carry the hue): speckles, pebbles, streaks */
const grainTex = (key: string, dark = 0.12) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#f2f0ec"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "70,60,50"},${0.08 + r() * dark})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 8 + r() * 24, r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(60,50,40,${0.1 + r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const rockTex = () => ctex("rockHD", 512, 512, (g, r) => {
  g.fillStyle = "#8a8070"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 120; k++) { g.fillStyle = jit(r, "#7a7262", 0.12, 6, 0.1); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 80, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = "rgba(30,24,20,.5)"; g.lineWidth = 3;
  for (let k = 0; k < 26; k++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (r() - 0.5) * 80; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < 60; k++) { g.fillStyle = "rgba(230,226,210,.5)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 6, 2 + r() * 3, 0, 0, 7); g.fill(); } // barnacles
});
const strawTex = () => ctex("brushHD", 256, 256, (g, r) => {
  g.fillStyle = "#8a7a4a"; g.fillRect(0, 0, 256, 256); g.lineCap = "round";
  for (let k = 0; k < 420; k++) { g.strokeStyle = jit(r, "#a08c56", 0.14, 8, 0.15); g.lineWidth = 2 + r() * 2; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 20, y + 20 + r() * 30); g.stroke(); }
});
const furTex = () => ctex("sealskin", 256, 256, (g, r) => {
  g.fillStyle = "#5a4232"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 600; k++) { g.strokeStyle = jit(r, "#6a5040", 0.15, 6, 0.12); g.lineWidth = 2; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 10); g.stroke(); }
  g.fillStyle = "rgba(140,110,80,.4)"; for (let k = 0; k < 30; k++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 10, 6, 0, 0, 7); g.fill(); }
});
const plasterTex = () => ctex("adobeHD", 512, 512, (g, r) => {
  g.fillStyle = "#efe2c8"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 140; k++) { g.fillStyle = jit(r, "#e6d4b4", 0.06, 4, 0.1); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 20 + r() * 40, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(170,120,80,.35)"; const x = r() * 480, y = r() * 480; g.fillRect(x, y, 40 + r() * 40, 18); } // adobe bricks showing through
});
const tileTex = () => ctex("tilesHD", 512, 512, (g, r) => {
  g.fillStyle = "#a84a32"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) for (let y = 0; y < 512; y += 48) { g.fillStyle = jit(r, "#b85a3a", 0.08, 5, 0.1); g.fillRect(x + 3, y, 26, 44); g.fillStyle = "rgba(60,20,10,.45)"; g.fillRect(x, y + 42, 32, 6); g.fillStyle = "rgba(255,220,180,.3)"; g.fillRect(x + 6, y + 2, 6, 38); }
});
const doorTex = () => ctex("missionDoor", 256, 384, (g, r) => {
  g.fillStyle = "#4a2e1e"; g.fillRect(0, 0, 256, 384); for (let x = 0; x < 256; x += 32) { g.fillStyle = jit(r, "#5a3a26", 0.08, 4, 0.1); g.fillRect(x + 2, 0, 28, 384); }
  g.fillStyle = "#1a1210"; for (const [x, y] of [[40, 60], [216, 60], [40, 320], [216, 320]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  g.lineWidth = 10; g.strokeStyle = KK; g.strokeRect(5, 5, 246, 374);
});
/** the tally on the bone: n scratched strokes in bundles of five (crossed), dark incised lines on pale bone */
export const tallyTex = (n: number) => ctex(`tally${n}`, 256, 512, (g, r) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(190,170,130,.25)"; g.beginPath(); g.ellipse(r() * 256, r() * 512, 30, 10, r(), 0, 7); g.fill(); }
  g.lineCap = "round"; g.strokeStyle = "#3a2a22"; g.lineWidth = 9;
  for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), j = i % 5, row = Math.floor(grp / 2), col = grp % 2, x0 = 40 + col * 110, y0 = 50 + row * 110;
    g.beginPath(); if (j < 4) { g.moveTo(x0 + j * 20, y0); g.lineTo(x0 + j * 20 + 4, y0 + 80); } else { g.moveTo(x0 - 10, y0 + 70); g.lineTo(x0 + 76, y0 + 12); } g.stroke(); }
});
/** PLEASE SUBSCRIBE scratched in the wet sand with a stick; q 0 (crisp) .. 8 (washed away): the grooves fill, blur, then vanish */
export const msgTex = (q: number) => ctex(`sandMsg${q}`, 1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512);
  const u = q / 8; if (u >= 1) return;
  g.save(); g.filter = `blur(${(u * 14).toFixed(1)}px)`; g.globalAlpha = 1 - u * 0.85;
  const draw = (s: string, y: number, size: number) => {
    g.font = `900 ${size}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 26; g.strokeStyle = "rgba(255,246,220,.55)"; g.strokeText(s, 512 + 3, y + 5, 960); // the raised rim of the grooves
    g.lineWidth = 16; g.strokeStyle = "rgba(78,58,34,.92)"; g.strokeText(s, 512, y, 960);           // the grooves
    g.fillStyle = "rgba(120,96,62,.35)"; g.fillText(s, 512, y, 960); };
  draw("PLEASE", 150, 190); draw("SUBSCRIBE", 370, 170);
  g.restore();
});

/** terrain-conforming swash: a sheet of shallow water + a foam front that runs up the sand (uFront = local z of the front) */
export const SWASH_U = { uFront: { value: -5 }, uTime: { value: 0 }, uFoam: { value: new THREE.Color(1, 1, 1) }, uWater: { value: new THREE.Color(0.3, 0.55, 0.62) } };
const swashMat = () => new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...SWASH_U },
  vertexShader: `varying vec3 vL; #include <fog_pars_vertex>
    void main(){ vL = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`.replace("varying vec3 vL; #include", "varying vec3 vL;\n#include"),
  fragmentShader: `uniform float uFront; uniform float uTime; uniform vec3 uFoam; uniform vec3 uWater; varying vec3 vL;
    #include <fog_pars_fragment>
    void main(){ float wob = 0.18 * sin(vL.x * 1.7 + uTime * 1.3) + 0.1 * sin(vL.x * 4.1 - uTime * 2.0);
      float d = (uFront + wob) - vL.z; if (d < 0.0) discard;
      float edge = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.25, 0.7, d));
      float lace = step(0.55, fract(sin(floor(vL.x * 9.0) * 12.9 + floor(vL.z * 9.0) * 78.2) * 43758.5)) * (1.0 - smoothstep(0.6, 1.6, d));
      vec3 c = mix(uWater, uFoam, clamp(edge + 0.5 * lace, 0.0, 1.0));
      gl_FragColor = vec4(c, clamp(0.55 + 0.45 * edge, 0.0, 0.95));
      #include <fog_fragment>
    }`,
  transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});

export type Sets = {
  groups: Record<SetName, THREE.Group>; fg: Record<string, THREE.Object3D>;
  lamps: THREE.Mesh[];
  /** the tally bone face (world.ts swaps its map) */
  tallyMat: THREE.MeshLambertMaterial;
  /** the sand message (beach) + the swash sheet */
  msgMat: THREE.MeshBasicMaterial; swash: THREE.Mesh;
};

/** height-field terrain of a set: w x d metres centred at (cx, cz), cell size c; vertex colours from colour(x, y, z, slope) */
const terrain = (s: SetName, cx: number, cz: number, w: number, d: number, c: number, colour: (x: number, y: number, z: number, slope: number) => string, mat: THREE.Material) => {
  const nx = Math.round(w / c), nz = Math.round(d / c), g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, col = new Float32Array(p.count * 3), cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundH(s, x, z)); uv.setXY(i, x / 6, z / 6); }
  g.computeVertexNormals(); const nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { cc.set(colour(p.getX(i), p.getY(i), p.getZ(i), 1 - nrm.getY(i))); cc.convertSRGBToLinear(); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; return m;
};
/** a displaced rock (icosphere), flat-topped at local y top, bottom sunk to y bot */
const rockGeo = (r: number, top: number, bot: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position as THREE.BufferAttribute, R = rng(seed);
  const ph = [R() * 10, R() * 10, R() * 10];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.22 * Math.sin(x * 3.1 + ph[0]) * Math.cos(z * 2.7 + ph[1]) + 0.12 * Math.sin(y * 5.3 + ph[2]) + 0.08 * (vnoise(x * 4 + ph[0], z * 4 + y * 3) - 0.5);
    const yy = (y * 0.5 + 0.5); // 0 bottom .. 1 top
    p.setXYZ(i, x * r * n, Math.min(top, bot + (top - bot) * Math.pow(yy, 0.8) * (1 + 0.15 * (n - 1)) * 1.08), z * r * n * 0.9); }
  g.computeVertexNormals(); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 3, p.getY(i) / 3);
  return g;
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const names = Object.keys(SET_AT) as SetName[];
  const groups = Object.fromEntries(names.map((n) => { const g = new THREE.Group(); g.position.set(...SET_AT[n]); root.add(g); return [n, g]; })) as Record<SetName, THREE.Group>;
  const fg: Record<string, THREE.Object3D> = {};
  const lamps: THREE.Mesh[] = [];
  const ground = lamb({ map: wrap(grainTex("grain")), vertexColors: true });
  const M = {
    rock: lamb({ map: wrap(rockTex()) }), bone: lamb({ color: "#ece2c6" }), brush: lamb({ map: wrap(strawTex(), 2, 2), side: THREE.DoubleSide }), fur: lamb({ map: wrap(furTex(), 2, 2), side: THREE.DoubleSide }),
    scrub: lamb({ color: "#7a8a5a" }), scrub2: lamb({ color: "#9a9a64" }), grassBlade: lamb({ color: "#a8a060" }), drift: lamb({ color: "#a89a84" }), stone: lamb({ color: "#7a7468" }),
    char: lamb({ color: "#2a2220" }), wood: lamb({ color: "#6a4a30" }), blubber: lamb({ color: "#f0d8b8" }), kelp: lamb({ color: "#5a5a22" }), kelpD: lamb({ color: "#3e4218" }),
    adobe: lamb({ map: wrap(plasterTex(), 2, 2) }), tile: lamb({ map: wrap(tileTex(), 3, 2) }), door: lamb({ map: doorTex() }), dark: lamb({ color: "#2a1e1a" }), bronze: lamb({ color: "#8a6a32" }),
    agave: lamb({ color: "#6a8a7a" }), wax: lamb({ color: "#f6eedc" }), dirt: lamb({ color: "#b89a70" }),
  };
  const rocks = (b: Batch, s: SetName) => ROCKS[s].forEach(([x, z, r], i) => { const top = rockTopY(s, i), bot = Math.min(groundH(s, x, z), top - 0.6) - 1.2; b.add(rockGeo(r, top, bot, 17 + i * 7 + s.length), M.rock, mtx(x, 0, z, i * 1.3)); });
  const scatter = (b: Batch, s: SetName, n: number, seed: number, x0: number, x1: number, z0: number, z1: number, ok: (x: number, y: number, z: number) => boolean, kind: "scrub" | "grass" | "agave") => {
    const R = rng(seed);
    for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), y = groundH(s, x, z); if (!ok(x, y, z)) continue; const sc = 0.5 + R() * 0.8;
      if (kind === "scrub") { b.add(new THREE.IcosahedronGeometry(0.55, 1), R() < 0.5 ? M.scrub : M.scrub2, mtx(x, y + 0.2 * sc, z, R() * 6, [sc * 1.3, sc * 0.75, sc * 1.1])); b.add(new THREE.IcosahedronGeometry(0.4, 1), M.scrub, mtx(x + 0.35 * sc, y + 0.3 * sc, z + 0.2, 0, [sc, sc * 0.8, sc])); }
      else if (kind === "grass") { for (let k = 0; k < 5; k++) { const cg = new THREE.ConeGeometry(0.035, 0.6 * sc, 3); cg.translate(0, 0.3 * sc, 0); b.add(cg, M.grassBlade, mtx(x + (R() - 0.5) * 0.3, y, z + (R() - 0.5) * 0.3, 0, [1, 1, 1], (R() - 0.5) * 0.6, (R() - 0.5) * 0.6)); } }
      else { for (let k = 0; k < 9; k++) { const cg = new THREE.ConeGeometry(0.09, 1.0 * sc, 4); cg.scale(1, 1, 0.3); cg.translate(0, 0.5 * sc, 0); b.add(cg, M.agave, mtx(x, y, z, k * 0.7, [1, 1, 1], 0.5 + 0.2 * (k % 3), 0)); } } }
  };

  // ===================== shore (storm rocks, cliffs, headlands) =====================
  {
    const G = groups.shore, b = new Batch();
    G.add(terrain("shore", 0, -10, 260, 240, 1.6, (x, y, z, sl) => (y > 14 && sl < 0.35 ? (vnoise(x * 0.2, z * 0.2) > 0.5 ? "#8a9250" : "#9a9a5c") : y < 0.6 ? "#4a4842" : sl > 0.45 ? "#7c7264" : "#948a76"), ground));
    rocks(b, "shore");
    scatter(b, "shore", 260, 3, -120, 120, -90, 100, (x, y) => y > 15 && vnoise(x * 0.3, y) > 0.35, "scrub");
    // washed-up kelp + drift on the shelf
    for (let i = 0; i < 10; i++) b.add(new THREE.TorusGeometry(0.35 + (i % 3) * 0.1, 0.05, 4, 10, 4), M.kelp, mtx(-5 + i * 1.3, groundH("shore", -5 + i * 1.3, 3 + (i % 3)) + 0.05, 3 + (i % 3), i, [1, 1, 1], Math.PI / 2));
    b.add(cyl(0.12, 3.2, 7), M.drift, mtx(-2.2, groundH("shore", -2.2, 3.2) + 0.12, 3.2, 0.4, [1, 1, 1], 0, Math.PI / 2));
    b.build(G);
  }

  // ===================== hut (dunes, whale-bone hut, fire, tally bone) =====================
  let tallyMat!: THREE.MeshLambertMaterial;
  {
    const G = groups.hut, b = new Batch();
    G.add(terrain("hut", 0, -10, 220, 220, 2, (x, y, z, sl) => (y < -5.2 ? "#b8a878" : vnoise(x * 0.25, z * 0.25) > 0.62 ? "#9aa070" : sl > 0.3 ? "#c4ac80" : "#dcc898"), ground));
    rocks(b, "hut");
    scatter(b, "hut", 420, 5, -60, 60, -14, 60, (x, y, z) => Math.hypot(x - HUT[0], z - HUT[2]) > 4.5 && Math.hypot(x - 1, z - 4) > 3.5 && vnoise(x * 0.4, z * 0.4) > 0.4, "scrub");
    scatter(b, "hut", 500, 6, -40, 40, -14, 40, (x, y, z) => Math.hypot(x - HUT[0], z - HUT[2]) > 3.2 && Math.hypot(x - 1, z - 3) > 2.6, "grass");
    // the whale-bone hut: 9 rib arches from a ring to the crown, brush bundles + sealskins over the back, the doorway toward +z
    const [hx, , hz] = HUT, gy = groundH("hut", hx, hz), R = HUT_R, top = 2.5;
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 1.7 + Math.PI / 2; // skip the front (+z) sector
      const p0 = V(hx + Math.cos(a) * R, gy - 0.1, hz + Math.sin(a) * R), p2 = V(hx + Math.cos(a) * 0.25, gy + top, hz + Math.sin(a) * 0.25), p1 = V(hx + Math.cos(a) * R * 1.02, gy + top * 0.75, hz + Math.sin(a) * R * 1.02);
      const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 14, 0.09 - 0.02 * (i % 2), 7); b.add(tube, M.bone); }
    // two big jaw-bone ribs framing the door
    for (const s of [-1, 1]) { const p0 = V(hx + s * 0.75, gy - 0.1, hz + R * 0.85), p1 = V(hx + s * 0.95, gy + 2.2, hz + R * 0.7), p2 = V(hx + s * 0.1, gy + 2.7, hz + R * 0.2); b.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 14, 0.12, 8), M.bone); }
    // covering: a dome of brush (open at the front), sealskin patches over it
    { const dg = new THREE.SphereGeometry(R * 0.98, 20, 10, Math.PI * 0.68, Math.PI * 1.64, 0, Math.PI / 2); dg.scale(1, top / R, 1); b.add(dg, M.brush, mtx(hx, gy - 0.05, hz, 0)); }
    for (const [a, el, w] of [[-2.2, 0.5, 1.1], [-1.2, 0.35, 1.3], [0.2, 0.55, 1.0], [-0.4, 0.95, 0.9], [-1.8, 1.0, 0.8]] as [number, number, number][]) {
      const pg = new THREE.SphereGeometry(R * 1.01, 6, 4, a + Math.PI / 2, w, el, 0.5); pg.scale(1, top / R, 1); b.add(pg, M.fur, mtx(hx, gy - 0.05, hz)); }
    // brush tufts poking out along the hem
    for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.8 + (i / 15) * Math.PI * 1.6 + Math.PI / 2, cg = new THREE.ConeGeometry(0.25, 0.9, 5); cg.translate(0, 0.45, 0); b.add(cg, M.brush, mtx(hx + Math.cos(a) * R * 1.02, gy - 0.1, hz + Math.sin(a) * R * 1.02, a, [1, 1, 1], Math.cos(a) * 0.4, -Math.sin(a) * 0.4)); }
    // a whale vertebra as a seat, the fire ring, a basket, a pile of abalone shells
    b.add(cyl(0.32, 0.3, 14), M.bone, mtx(0.6, groundH("hut", 0.6, 1.0) + 0.1, 1.0 - 0.45));
    { const [fx, , fz] = FIRE, fy = groundH("hut", fx, fz); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(new THREE.IcosahedronGeometry(0.13, 0), M.stone, mtx(fx + Math.cos(a) * 0.42, fy + 0.06, fz + Math.sin(a) * 0.42, i)); }
      for (let i = 0; i < 4; i++) b.add(cyl(0.05, 0.7, 6), M.char, mtx(fx, fy + 0.08, fz, i * 0.8, [1, 1, 1], 0, Math.PI / 2 - 0.2)); }
    for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), lamb({ color: i % 2 ? "#9a5a4a" : "#8a6a8a" }), mtx(-1.6 + (i % 3) * 0.2, groundH("hut", -1.6, 1.6) + 0.02, 1.6 + Math.floor(i / 3) * 0.2, i, [1, 0.45, 0.75]));
    // the tally bone: a tall flat whale scapula stuck in the sand
    { const [tx, , tz] = TALLY, ty = groundH("hut", tx, tz); const sg = new THREE.CylinderGeometry(0.45, 0.2, 1.7, 12); sg.scale(1, 1, 0.22); b.add(sg, M.bone, mtx(tx, ty + 0.85, tz, 0.25));
      tallyMat = lamb({ map: tallyTex(1) }); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.24), tallyMat); face.position.set(tx + 0.025, ty + 0.92, tz + 0.105); face.rotation.y = 0.25; G.add(face); }
    // a drying line of feathers + skins between two poles
    for (const x of [-4.8, -2.4]) b.add(cyl(0.05, 1.8, 6), M.wood, mtx(x, groundH("hut", x, -1.0) + 0.9, -1.0));
    b.build(G);
  }

  // ===================== beach (sand, tide-pool rocks, drying rack, message, swash) =====================
  let msgMat!: THREE.MeshBasicMaterial, swash!: THREE.Mesh;
  {
    const G = groups.beach, b = new Batch();
    G.add(terrain("beach", 0, -10, 240, 240, 1.4, (x, y, z, sl) => (sl > 0.4 ? "#857a6a" : y < 0.35 ? "#b49a6a" : y < 0.6 ? "#c8ae7a" : z > 13 && vnoise(x * 0.3, z * 0.3) > 0.5 ? "#a8a46c" : "#e2cc98"), ground));
    rocks(b, "beach");
    scatter(b, "beach", 400, 7, -40, 40, 12, 60, (x, y) => y > 2 && vnoise(x * 0.5, y) > 0.3, "scrub");
    scatter(b, "beach", 400, 8, -30, 30, 9, 40, () => true, "grass");
    // kelp in the tide pools + on the strand line
    for (let i = 0; i < 14; i++) { const x = -8 + i * 1.2, z = 1.0 + Math.sin(i * 1.7) * 0.8; b.add(new THREE.TorusGeometry(0.3 + (i % 3) * 0.12, 0.05, 4, 10, 4.2), i % 2 ? M.kelp : M.kelpD, mtx(x, groundH("beach", x, z) + 0.04, z, i * 0.9, [1, 1, 1], Math.PI / 2)); }
    // the drying rack: two forked sticks, a crossbar, slabs of seal blubber hanging
    { const [rx, , rz] = RACK, ry = groundH("beach", rx, rz); for (const s of [-1, 1]) { b.add(cyl(0.05, 1.7, 6), M.wood, mtx(rx + s * 0.9, ry + 0.85, rz, 0, [1, 1, 1], 0, s * 0.06)); }
      b.add(cyl(0.04, 2.0, 6), M.wood, mtx(rx, ry + 1.65, rz, 0, [1, 1, 1], 0, Math.PI / 2));
      for (let i = 0; i < 5; i++) { const x = rx - 0.7 + i * 0.35; b.add(new THREE.BoxGeometry(0.22, 0.5 + (i % 2) * 0.15, 0.04), M.blubber, mtx(x, ry + 1.35 - (i % 2) * 0.07, rz, (i % 3) * 0.2)); } }
    // the stick lying by the message
    b.add(cyl(0.025, 1.3, 6), M.drift, mtx(MSG[0] + 2.0, groundH("beach", MSG[0] + 2.0, MSG[2] + 0.5) + 0.03, MSG[2] + 0.5, 0.5, [1, 1, 1], 0, Math.PI / 2));
    b.build(G);
    // the message: a terrain-conforming plane on the wet sand (unlit, so it reads; NOINK)
    { const w = 2.0, d = 1.3, g = new THREE.PlaneGeometry(w, d, 24, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + MSG[0], z = p.getZ(i) + MSG[2]; p.setXYZ(i, x, groundH("beach", x, z) + 0.015, z); }
      msgMat = new THREE.MeshBasicMaterial({ map: msgTex(0), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const m = new THREE.Mesh(g, msgMat); m.layers.set(NOINK); m.renderOrder = 2; G.add(m); }
    // the swash sheet over the lower beach
    { const g = new THREE.PlaneGeometry(30, 9, 60, 36); g.rotateX(-Math.PI / 2); g.translate(0, 0, -3.5); const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.max(groundH("beach", x, z), -0.25) + 0.03); }
      swash = new THREE.Mesh(g, swashMat()); swash.layers.set(NOINK); swash.renderOrder = 3; G.add(swash); }
  }

  // ===================== mission (Santa Barbara: adobe church, tower, arcade, candle ledge) =====================
  {
    const G = groups.mission, b = new Batch();
    G.add(terrain("mission", 0, 0, 220, 220, 2, (x, y, z, sl) => (y < -3.8 ? "#c8b080" : vnoise(x * 0.3, z * 0.3) > 0.6 ? "#a8a070" : sl > 0.3 ? "#a88a60" : "#cfb084"), ground));
    scatter(b, "mission", 160, 9, -40, 40, -40, 40, (x, y, z) => Math.abs(x) > 7 || z > 6 || z < -16, "scrub");
    scatter(b, "mission", 12, 10, -9, 9, 1, 9, (x, y, z) => Math.abs(x - LEDGE[0]) > 1.4 && Math.abs(x) > 2, "agave");
    const [cx, , cz] = CHURCH, gy = groundH("mission", cx, cz) - 0.2;
    // nave: plastered adobe box, gable front with a pediment, red tile roof
    b.add(new THREE.BoxGeometry(9, 7, 14), M.adobe, mtx(cx, gy + 3.5, cz - 7));
    { const sh = new THREE.Shape(); sh.moveTo(-4.8, 0); sh.lineTo(4.8, 0); sh.lineTo(0, 2.6); sh.closePath(); const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }); b.add(pg, M.adobe, mtx(cx, gy + 7, cz - 0.3)); }
    for (const s of [-1, 1]) { const rg = new THREE.BoxGeometry(5.6, 0.2, 14.6); b.add(rg, M.tile, mtx(cx + s * 2.4, gy + 8.3, cz - 7, 0, [1, 1, 1], 0, -s * 0.5)); }
    b.add(new THREE.BoxGeometry(2.2, 3.4, 0.2), M.door, mtx(cx, gy + 1.7, cz + 0.05)); { const ag = new THREE.CylinderGeometry(1.1, 1.1, 0.2, 16, 1, false, 0, Math.PI); ag.rotateX(Math.PI / 2); ag.rotateZ(Math.PI / 2); b.add(ag, M.dark, mtx(cx, gy + 3.4, cz + 0.05, 0, [1, 1, 1], 0, -Math.PI / 2)); }
    b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 16), M.dark, mtx(cx, gy + 5.6, cz + 0.05, 0, [1, 1, 1], Math.PI / 2)); // the choir window
    for (const [x, y, w, h] of [[0, 10.2, 0.16, 1.2], [0, 10.4, 0.7, 0.14]] as [number, number, number, number][]) b.add(new THREE.BoxGeometry(w, h, 0.16), M.dark, mtx(cx + x, gy + y, cz - 0.1));
    // bell tower (right): two stages with arched openings + bronze bells, a dome
    { const tx = cx + 6.2, tz = cz - 1.5; b.add(new THREE.BoxGeometry(3.4, 7.5, 3.4), M.adobe, mtx(tx, gy + 3.75, tz)); b.add(new THREE.BoxGeometry(2.8, 3.2, 2.8), M.adobe, mtx(tx, gy + 9.1, tz));
      for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.7, 1.6, 0.1), M.dark, mtx(tx + s * 0.7, gy + 9.2, tz + 1.42));
      for (const s of [-1, 1]) { const bl = new THREE.LatheGeometry([[0, 0], [0.32, 0], [0.28, 0.1], [0.2, 0.45], [0.1, 0.55], [0, 0.56]].map(([r, y]) => new THREE.Vector2(r, y)), 14); b.add(bl, M.bronze, mtx(tx + s * 0.7, gy + 8.7, tz + 1.3)); }
      b.add(new THREE.SphereGeometry(1.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.adobe, mtx(tx, gy + 10.7, tz)); b.add(new THREE.BoxGeometry(0.12, 1.0, 0.12), M.dark, mtx(tx, gy + 12.4, tz)); b.add(new THREE.BoxGeometry(0.55, 0.12, 0.12), M.dark, mtx(tx, gy + 12.6, tz)); }
    // the arcade (left): piers + round arches, a tiled lean-to roof
    { const ax0 = cx - 5.4, az = cz + 0.4; for (let i = 0; i < 5; i++) { const x = ax0 - i * 2.6; b.add(new THREE.BoxGeometry(0.7, 2.8, 0.7), M.adobe, mtx(x, gy + 1.4, az));
        if (i < 4) { const ag = new THREE.TorusGeometry(0.95, 0.3, 4, 10, Math.PI); b.add(ag, M.adobe, mtx(x - 1.3, gy + 2.8, az)); } }
      b.add(new THREE.BoxGeometry(12, 0.8, 0.8), M.adobe, mtx(ax0 - 5.2, gy + 3.9, az)); b.add(new THREE.BoxGeometry(12.4, 0.18, 4), M.tile, mtx(ax0 - 5.2, gy + 4.6, az - 1.8, 0, [1, 1, 1], -0.25));
      b.add(new THREE.BoxGeometry(12, 4.2, 0.5), M.adobe, mtx(ax0 - 5.2, gy + 2.1, az - 3.8)); }
    // the low adobe wall with the candle ledge (toward the sea, +z), the candle in a clay holder
    { const [lx, ly, lz] = LEDGE, wy = groundH("mission", lx, lz); b.add(new THREE.BoxGeometry(6, ly, 0.6), M.adobe, mtx(lx, wy + ly / 2 - 0.04, lz)); b.add(new THREE.BoxGeometry(6.2, 0.1, 0.75), M.adobe, mtx(lx, wy + ly, lz));
      b.add(cyl(0.09, 0.06, 12), lamb({ color: "#9a5a3a" }), mtx(lx, wy + ly + 0.08, lz)); b.add(cyl(0.035, 0.26, 12), M.wax, mtx(lx, wy + ly + 0.24, lz)); }
    b.build(G);
  }

  // ===================== foreground framing props =====================
  const mk = (name: string, fill: (b2: Batch) => void) => { const g = new THREE.Group(), b2 = new Batch(); fill(b2); b2.build(g); g.visible = false; root.add(g); fg[name] = g; };
  mk("scrub", (b2) => { for (let k = 0; k < 5; k++) b2.add(new THREE.IcosahedronGeometry(0.45, 1), k % 2 ? M.scrub : M.scrub2, mtx(Math.cos(k * 2.3) * 0.5, 0.35 + (k % 2) * 0.2, Math.sin(k * 2.3) * 0.4, k, [1.2, 0.8, 1])); });
  mk("kelp", (b2) => { for (let k = 0; k < 7; k++) b2.add(new THREE.TorusGeometry(0.3 + k * 0.05, 0.05, 4, 10, 4), k % 2 ? M.kelp : M.kelpD, mtx(Math.cos(k) * 0.4, 0.05, Math.sin(k) * 0.3, k, [1, 1, 1], Math.PI / 2)); for (let k = 0; k < 5; k++) b2.add(new THREE.SphereGeometry(0.06, 8, 6), M.kelp, mtx(Math.cos(k * 1.3) * 0.5, 0.06, Math.sin(k * 1.3) * 0.4)); });
  mk("agave", (b2) => { for (let k = 0; k < 11; k++) { const cg = new THREE.ConeGeometry(0.12, 1.4, 4); cg.scale(1, 1, 0.3); cg.translate(0, 0.7, 0); b2.add(cg, M.agave, mtx(0, 0, 0, k * 0.6, [1, 1, 1], 0.45 + 0.25 * (k % 3), 0)); } });

  void txt; void lamps;
  return { groups, fg, lamps, tallyMat, msgMat, swash };
};
