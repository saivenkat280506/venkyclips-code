// The water of the dry dock, all a pure function of (shot, frame) through story.ts pitLevel / gateK / wetTop:
//   lake  - Jinming Lake west of the embankment (y 0, x < GATE_X), gently scrolling wavelets
//   pit   - the water inside the gate (pit + inner channel, a T-shaped sheet at pitLevel), slightly see-through so the submerged
//           posts and beams show as dark shapes; it stays on ink layer 0 so the ink pass draws the line where it meets the walls,
//           posts and hull (the waterline)
//   foam  - a pale foam band along the walls and a ring round every post at the current level (only while the level is inside
//           the pit), so the waterline reads on every timber it crosses
//   wet   - a dark wet stain on the walls and posts from the floor up to the highest level reached, so the mark stays after draining
//   jet   - the lake pouring over the gate sill and dropping into the pit while the gate is open and the pit is low
import * as THREE from "three";
import { ctex, jit } from "./paint";
import { NOINK } from "./ink";
import { LAKE_Y, FLOOR_Y, SILL_Y, PIT_X, PIT_Z, GATE_X, CHAN_Z, ROWS, POST_Z, BEAM_TOP, BEAM_H, PAD_H, FPS, pitLevel, gateK, postsK } from "./story";

/** painted water: soft mottles + sky-reflection bands (blurred), then crescent wavelets (light crest over a dark trough) */
export const paintWater = (g: CanvasRenderingContext2D, r: () => number, W: number, H: number, o: { base: string; lite: string; dark: string; sky: string; waves: number; flecks: number; skyA: number; crest?: string }) => {
  g.fillStyle = o.base; g.fillRect(0, 0, W, H);
  g.save(); g.filter = "blur(18px)";
  for (let k = 0; k < 70; k++) { g.fillStyle = k % 2 ? o.lite : o.dark; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(r() * W, r() * H, 60 + r() * 160, 18 + r() * 40, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 26; k++) { g.fillStyle = o.sky; g.globalAlpha = o.skyA; g.beginPath(); g.ellipse(r() * W, r() * H, 180 + r() * 260, 10 + r() * 18, 0, 0, 7); g.fill(); }
  g.restore(); g.globalAlpha = 1; g.lineCap = "round";
  for (let k = 0; k < o.waves; k++) {
    const x = r() * W, y = r() * H, l = 10 + r() * 22, a = (r() - 0.5) * 0.25;
    g.save(); g.translate(x, y); g.rotate(a);
    g.strokeStyle = "rgba(20,40,50,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-l, 3); g.quadraticCurveTo(0, -3, l, 3); g.stroke();
    g.strokeStyle = o.crest ?? "rgba(236,244,240,.7)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -7, l, 0); g.stroke();
    g.restore();
  }
  for (let k = 0; k < o.flecks; k++) { g.fillStyle = "rgba(246,250,246,.85)"; g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 6, 1.5 + r() * 2, 0, 0, 7); g.fill(); }
};
/** Jinming Lake (tile 30 m): green-blue */
export const lakeHD = () => ctex("lakeHD", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#4f8c8a", lite: "#6aa6a0", dark: "#3a7072", sky: "#bcd8e0", waves: 900, flecks: 140, skyA: 0.3 }));
/** the pit water: the same lake, a little silted from the dig */
const pitHD = () => ctex("pitWaterHD", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#5a8a74", lite: "#74a088", dark: "#446e5c", sky: "#c4d8d0", waves: 520, flecks: 90, skyA: 0.25 }));
/** the gate torrent: churned cream water with darker ropes along the flow (v) */
const jetHD = () => ctex("dockJetHD", 512, 1024, (g, r) => {
  g.fillStyle = "#6a9c8c"; g.fillRect(0, 0, 512, 1024);
  g.lineCap = "round";
  for (let k = 0; k < 16; k++) { const x = 16 + k * 32 + (r() - 0.5) * 12; g.strokeStyle = k % 3 ? "rgba(236,244,236,.92)" : "rgba(60,100,96,.7)"; g.lineWidth = k % 3 ? 9 : 6;
    g.beginPath(); g.moveTo(x, -20); g.bezierCurveTo(x + 14, 340, x - 14, 680, x, 1044); g.stroke(); }
  for (let k = 0; k < 200; k++) { g.fillStyle = jit(r, "#f2f6ee", 0.05, 4, 0.1); g.beginPath(); g.ellipse(r() * 512, r() * 1024, 4 + r() * 8, 8 + r() * 20, 0, 0, 7); g.fill(); }
});
/** foam band (alpha): a broken creamy line */
const foamTex = () => ctex("foamBand", 512, 32, (g, r) => {
  g.clearRect(0, 0, 512, 32);
  for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(244,248,240,${0.5 + r() * 0.45})`; g.beginPath(); g.ellipse(r() * 512, 10 + r() * 12, 6 + r() * 16, 3 + r() * 4, 0, 0, 7); g.fill(); }
});

/** shared water look: painted map, sky reflection by fresnel, sun glints; set from world.ts every frame (light preset) */
export const WATER_U = {
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 0.95, 0.85) }, uSky: { value: new THREE.Color(0.8, 0.85, 0.9) },
  uLit: { value: new THREE.Vector3(1.2, 1.1, 0.95) }, uShade: { value: new THREE.Vector3(0.5, 0.5, 0.65) },
};
export const waterMat = (map: THREE.Texture, refl: number, gloss: number, side: THREE.Side = THREE.FrontSide, alpha = 1) => new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, uvT: { value: new THREE.Vector4(1, 1, 0, 0) }, uRefl: { value: refl }, uGloss: { value: gloss }, uAlpha: { value: alpha }, ...WATER_U },
  vertexShader: `varying vec2 vUv; varying vec3 vW; varying vec3 vN; uniform vec4 uvT;
    #include <fog_pars_vertex>
    void main(){ vUv = uv * uvT.xy + uvT.zw; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform sampler2D map; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uLit; uniform vec3 uShade; uniform float uRefl; uniform float uGloss; uniform float uAlpha;
    varying vec2 vUv; varying vec3 vW; varying vec3 vN;
    #include <fog_pars_fragment>
    void main(){ vec3 base = texture2D(map, vUv).rgb; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
      float l = dot(base, vec3(0.299, 0.587, 0.114));
      vec3 col = base * mix(uShade, uLit, 0.35 + 0.65 * max(dot(N, uSun), 0.0));
      float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
      col = mix(col, uSky, clamp(fr * uRefl * (1.2 - l), 0.0, 0.85));
      vec3 R = reflect(-uSun, N); float sp = pow(max(dot(R, V), 0.0), 60.0) * uGloss;
      col += uSunCol * sp * (0.4 + 1.2 * l);
      gl_FragColor = vec4(col, mix(uAlpha, 1.0, fr));
      #include <fog_fragment>
    }`,
  fog: true, side, transparent: alpha < 1,
});
export const setT = (m: THREE.Material, t: THREE.Texture) => { (m as THREE.ShaderMaterial).uniforms.uvT.value.set(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y); };

/** the highest pit level reached up to (shot, t): what the walls and posts stay dark up to */
export const wetTop = (id: number, t: number) => {
  if (id === 1) return t > 2.9 ? LAKE_Y : null;
  if (id < 9) return null;
  if (id === 9) return pitLevel(9, t);
  return LAKE_Y;
};

const NX = 14, NZ = 30;
export class DockWater {
  root = new THREE.Group();
  lake: THREE.Mesh; pit: THREE.Mesh; jet: THREE.Mesh; foam: THREE.Group; wet: THREE.Group;
  private lMap: THREE.Texture; private pMap: THREE.Texture; private jMap: THREE.Texture;
  private foamWalls: THREE.Mesh[] = []; private foamPosts: THREE.Mesh[] = []; private wetWalls: THREE.Mesh[] = []; private wetPosts: THREE.Mesh[] = [];
  constructor() {
    this.lMap = lakeHD().clone(); this.lMap.wrapS = this.lMap.wrapT = THREE.RepeatWrapping; this.lMap.needsUpdate = true;
    // the lake: everything west of the gate (the embankment and the far shores cover the rest)
    const lg = new THREE.PlaneGeometry(1400, 1400); lg.rotateX(-Math.PI / 2); lg.translate(GATE_X - 700, 0, 0);
    { const uv = lg.attributes.uv as THREE.BufferAttribute, p = lg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 30, p.getZ(i) / 30); }
    this.lake = new THREE.Mesh(lg, waterMat(this.lMap, 0.8, 1.2)); this.lake.position.y = LAKE_Y; this.lake.receiveShadow = true;
    // the pit water: pit rectangle + inner channel to the gate
    this.pMap = pitHD().clone(); this.pMap.wrapS = this.pMap.wrapT = THREE.RepeatWrapping; this.pMap.needsUpdate = true;
    const sh = new THREE.Shape(); sh.moveTo(-PIT_X, -PIT_Z); sh.lineTo(PIT_X, -PIT_Z); sh.lineTo(PIT_X, PIT_Z); sh.lineTo(-PIT_X, PIT_Z); sh.lineTo(-PIT_X, CHAN_Z); sh.lineTo(GATE_X, CHAN_Z); sh.lineTo(GATE_X, -CHAN_Z); sh.lineTo(-PIT_X, -CHAN_Z); sh.closePath();
    const pg = new THREE.ShapeGeometry(sh); pg.rotateX(-Math.PI / 2);
    { const uv = pg.attributes.uv as THREE.BufferAttribute, p = pg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 7, p.getZ(i) / 7); }
    pg.computeVertexNormals(); if (pg.attributes.normal.getY(0) < 0) { const ix = pg.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } pg.computeVertexNormals(); }
    this.pit = new THREE.Mesh(pg, waterMat(this.pMap, 0.7, 1.0, THREE.FrontSide, 0.72)); this.pit.receiveShadow = true; this.pit.renderOrder = 3;
    // the torrent over the sill
    this.jMap = jetHD().clone(); this.jMap.wrapS = this.jMap.wrapT = THREE.RepeatWrapping; this.jMap.needsUpdate = true;
    const jg = new THREE.BufferGeometry(), n = (NX + 1) * (NZ + 1), idx: number[] = [];
    jg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); jg.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    jg.setIndex(idx);
    this.jet = new THREE.Mesh(jg, waterMat(this.jMap, 0.5, 0.8, THREE.DoubleSide)); this.jet.frustumCulled = false; this.jet.renderOrder = 4;
    // foam: a band along the four walls + rings round the posts (NOINK, see-through)
    this.foam = new THREE.Group(); const fm = new THREE.MeshBasicMaterial({ map: foamTex(), transparent: true, depthWrite: false, opacity: 0.95, color: new THREE.Color(1.05, 1.05, 1.02) });
    for (const [x, z, len, ry] of [[0, -PIT_Z + 0.18, 2 * PIT_X, 0], [0, PIT_Z - 0.18, 2 * PIT_X, Math.PI], [PIT_X - 0.18, 0, 2 * PIT_Z, -Math.PI / 2], [-PIT_X + 0.18, 0, 2 * PIT_Z, Math.PI / 2]] as [number, number, number, number][]) {
      const g = new THREE.PlaneGeometry(len, 0.4); g.rotateX(-Math.PI / 2); g.rotateY(ry); const m = new THREE.Mesh(g, fm); m.position.set(x, 0, z); m.layers.set(NOINK); m.renderOrder = 5; this.foam.add(m); this.foamWalls.push(m); }
    const ring = new THREE.RingGeometry(0.2, 0.46, 20); ring.rotateX(-Math.PI / 2);
    const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 1.02, 0.98), transparent: true, opacity: 0.75, depthWrite: false });
    for (const x of ROWS) for (const s of [-1, 1]) { const m = new THREE.Mesh(ring, rm); m.position.set(x, 0, s * POST_Z); m.layers.set(NOINK); m.renderOrder = 5; this.foam.add(m); this.foamPosts.push(m); }
    // wet stains: dark see-through skins just inside the walls and around each post, scaled up to the wet line
    this.wet = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({ color: "#1e1a12", transparent: true, opacity: 0.38, depthWrite: false });
    for (const [x, z, len, ry] of [[0, -PIT_Z + 0.03, 2 * PIT_X, 0], [0, PIT_Z - 0.03, 2 * PIT_X, Math.PI], [PIT_X - 0.03, 0, 2 * PIT_Z, -Math.PI / 2], [-PIT_X + 0.03, 0, 2 * PIT_Z, Math.PI / 2]] as [number, number, number, number][]) {
      const g = new THREE.PlaneGeometry(len, 1); g.translate(0, 0.5, 0); g.rotateY(ry); const m = new THREE.Mesh(g, wm); m.position.set(x, FLOOR_Y, z); m.layers.set(NOINK); this.wet.add(m); this.wetWalls.push(m); }
    const sleeve = new THREE.BoxGeometry(0.36, 1, 0.36); sleeve.translate(0, 0.5, 0);
    for (const x of ROWS) for (const s of [-1, 1]) { const m = new THREE.Mesh(sleeve, wm); m.position.set(x, FLOOR_Y, s * POST_Z); m.layers.set(NOINK); this.wet.add(m); this.wetPosts.push(m); }
    this.root.add(this.lake, this.pit, this.jet, this.foam, this.wet);
  }
  /** surface height of the torrent at x (from the lake at the gate over the sill lip at x -22 down to the pit level) */
  static jetY(x: number, lvl: number) {
    const lip = SILL_Y + 0.55 * (LAKE_Y - SILL_Y); // critical depth over the sill
    if (x < -PIT_X) return LAKE_Y + (lip - LAKE_Y) * ((x - GATE_X) / (GATE_X + PIT_X) * -1) ** 1.5 * 1;
    const u = Math.min(1, (x + PIT_X) / 2.6); return Math.max(lvl + 0.03, lip + (lvl - lip) * u * u);
  }
  update(id: number, f: number) {
    const t = f / FPS, lvl = pitLevel(id, t), gk = gateK(id, t), wt = wetTop(id, t), pk = postsK(id, t);
    this.lMap.offset.set(t * 0.05 / 30, t * 0.02 / 30); setT(this.lake.material as THREE.Material, this.lMap);
    this.pMap.offset.set(-t * 0.03 / 7, gk > 0.05 && lvl < LAKE_Y - 0.1 ? -t * 0.4 / 7 : 0); setT(this.pit.material as THREE.Material, this.pMap);
    const wetFloor = lvl > FLOOR_Y + 0.03;
    this.pit.visible = wetFloor; this.pit.position.y = lvl;
    // waterline foam: walls whenever the pit holds water; post rings while the level is on the posts (floor .. beam underside)
    this.foam.visible = wetFloor && lvl < LAKE_Y + 0.5;
    for (const m of this.foamWalls) m.position.y = lvl + 0.02;
    const onPosts = pk >= 1 && lvl > FLOOR_Y + 0.05 && lvl < BEAM_TOP - PAD_H - BEAM_H;
    for (const m of this.foamPosts) { m.visible = onPosts; m.position.y = lvl + 0.02; m.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + m.position.x)); }
    // wet stains up to the wet line
    this.wet.visible = wt !== null;
    if (wt !== null) { const h = Math.max(0.01, wt - FLOOR_Y); for (const m of this.wetWalls) m.scale.y = h; for (const m of this.wetPosts) { m.scale.y = Math.min(h, BEAM_TOP - PAD_H - BEAM_H - FLOOR_Y); m.visible = pk >= 1; } }
    // the torrent: while the gate is open and the pit is well below the lake
    const head = LAKE_Y - lvl, on = gk > 0.05 && head > 0.25;
    this.jet.visible = on;
    if (!on) return;
    const pos = this.jet.geometry.attributes.position as THREE.BufferAttribute, uv = this.jet.geometry.attributes.uv as THREE.BufferAttribute;
    const w = (CHAN_Z - 0.3) * Math.min(1, gk * 1.3), x0 = GATE_X + 0.3, x1 = -PIT_X + 4.0;
    for (let j = 0; j <= NZ; j++) {
      const x = x0 + ((x1 - x0) * j) / NZ, y0 = DockWater.jetY(x, lvl);
      for (let i = 0; i <= NX; i++) {
        const u = i / NX, z = (u * 2 - 1) * w * (1 + Math.max(0, x + PIT_X) * 0.08), k = j * (NX + 1) + i;
        const chop = x > -PIT_X ? 0.12 * Math.sin(z * 1.7 + x * 2 - t * 11) * Math.min(1, head / 2) : 0.04 * Math.sin(z * 2 + t * 6);
        pos.setXYZ(k, x, y0 + chop + (i === 0 || i === NX ? -0.04 : 0.03), z);
        uv.setXY(k, z / 8, (x - t * 7) / 10);
      }
    }
    pos.needsUpdate = true; uv.needsUpdate = true; this.jet.geometry.computeVertexNormals(); this.jet.geometry.computeBoundingSphere();
  }
}
