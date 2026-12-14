// The moving water of the breach, all a pure function of (shot, frame) through story.ts flowAt / sillAt / travel:
//   river - the wide muddy Yellow River north of the dyke (y RIVER_Y), streaks scrolling downstream (+x) at a steady pace
//   mouth - the foam fan sucked into the breach mouth (opacity and scroll speed follow the flow)
//   jet   - the torrent through the gap: a height field rebuilt every frame from the sill height (river level -> over the stack ->
//           down to the flood), a standing wave where it slams into the pond, width shrinking to a trickle as the pieces go in,
//           its foam streaks scrolled by the integrated jet speed so the texture never jumps backward when the flow drops
//   pond  - the flood over the fields south of the dyke, drifting outward slowly with the flow
import * as THREE from "three";
import { ctex, jit } from "./paint";
import { RIVER_Y, POND_Y, STACK_Z, flowAt, sillAt, gapW, travel, storyT, FPS, smooth } from "./story";


/** painted water: soft mottles + sky-reflection bands (blurred), then crescent wavelets (light crest over a dark trough) */
const paintWater = (g: CanvasRenderingContext2D, r: () => number, W: number, H: number, o: { base: string; lite: string; dark: string; sky: string; waves: number; flecks: number; skyA: number }) => {
  g.fillStyle = o.base; g.fillRect(0, 0, W, H);
  g.save(); g.filter = "blur(18px)";
  for (let k = 0; k < 70; k++) { g.fillStyle = k % 2 ? o.lite : o.dark; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(r() * W, r() * H, 60 + r() * 160, 18 + r() * 40, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 26; k++) { g.fillStyle = o.sky; g.globalAlpha = o.skyA; g.beginPath(); g.ellipse(r() * W, r() * H, 180 + r() * 260, 10 + r() * 18, 0, 0, 7); g.fill(); }
  g.restore(); g.globalAlpha = 1; g.lineCap = "round";
  for (let k = 0; k < o.waves; k++) {
    const x = r() * W, y = r() * H, l = 10 + r() * 22, a = (r() - 0.5) * 0.25;
    g.save(); g.translate(x, y); g.rotate(a);
    g.strokeStyle = "rgba(60,40,22,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(-l, 3); g.quadraticCurveTo(0, -3, l, 3); g.stroke();
    g.strokeStyle = "rgba(240,228,200,.7)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -7, l, 0); g.stroke();
    g.restore();
  }
  for (let k = 0; k < o.flecks; k++) { g.fillStyle = "rgba(250,242,222,.85)"; g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 6, 1.5 + r() * 2, 0, 0, 7); g.fill(); }
};
/** muddy river (tile 40 m): flow is along u (+x) */
const riverHD = () => ctex("riverHD2", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#7c5a34", lite: "#9a7848", dark: "#5e4226", sky: "#a8b8c4", waves: 900, flecks: 120, skyA: 0.25 }));
/** torrent: mostly churned cream-white water with silty ropes along the flow (v) */
const jetHD = () => ctex("jetHD3", 512, 1024, (g, r) => {
  g.fillStyle = "#8a653c"; g.fillRect(0, 0, 512, 1024);
  g.lineCap = "round";
  for (let k = 0; k < 14; k++) { const x = 20 + k * 36 + (r() - 0.5) * 14; g.strokeStyle = k % 3 ? "rgba(236,222,190,.9)" : "rgba(110,80,46,.7)"; g.lineWidth = k % 3 ? 9 : 6;
    g.beginPath(); g.moveTo(x, -20); g.bezierCurveTo(x + 14, 340, x - 14, 680, x, 1044); g.stroke(); }
});
/** flood over the fields: calmer, more sky in it */
export const pondHD = () => ctex("pondHD2", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#806040", lite: "#9a7c54", dark: "#634a30", sky: "#b0c0ca", waves: 420, flecks: 160, skyA: 0.3 }));
/** the foam fan at the breach mouth (alpha): soft curved streaks drawn in toward the bottom centre */
const mouthTex = () => ctex("mouthFoam2", 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512); g.lineCap = "round";
  for (let k = 0; k < 120; k++) {
    const a = (r() - 0.5) * 2.6, d0 = 120 + r() * 380, d1 = d0 - 40 - r() * 90, bend = (r() - 0.5) * 0.3;
    const x0 = 256 + Math.sin(a) * d0, y0 = 512 - Math.cos(a) * d0, x1 = 256 + Math.sin(a * 0.85 + bend) * d1, y1 = 512 - Math.cos(a * 0.85 + bend) * d1;
    g.strokeStyle = `rgba(250,240,218,${0.25 + r() * 0.35})`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 20 * bend * 10, (y0 + y1) / 2, x1, y1); g.stroke();
  }
  g.save(); g.filter = "blur(14px)"; const gr = g.createRadialGradient(256, 512, 30, 256, 512, 220); gr.addColorStop(0, "rgba(250,240,218,.8)"); gr.addColorStop(1, "rgba(250,240,218,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.restore();
});

/** shared water look: painted map, sky reflection by fresnel, sun glints; set from world.ts every frame (light preset) */
export const WATER_U = {
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 0.95, 0.85) }, uSky: { value: new THREE.Color(0.8, 0.85, 0.9) },
  uLit: { value: new THREE.Vector3(1.2, 1.1, 0.95) }, uShade: { value: new THREE.Vector3(0.5, 0.5, 0.65) },
};
export const waterMat = (map: THREE.Texture, refl: number, gloss: number, side: THREE.Side = THREE.FrontSide) => new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, uvT: { value: new THREE.Vector4(1, 1, 0, 0) }, uRefl: { value: refl }, uGloss: { value: gloss }, ...WATER_U },
  vertexShader: `varying vec2 vUv; varying vec3 vW; varying vec3 vN; uniform vec4 uvT;
    #include <fog_pars_vertex>
    void main(){ vUv = uv * uvT.xy + uvT.zw; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform sampler2D map; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uLit; uniform vec3 uShade; uniform float uRefl; uniform float uGloss;
    varying vec2 vUv; varying vec3 vW; varying vec3 vN;
    #include <fog_pars_fragment>
    void main(){ vec3 base = texture2D(map, vUv).rgb; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
      float l = dot(base, vec3(0.299, 0.587, 0.114));
      vec3 col = base * mix(uShade, uLit, 0.35 + 0.65 * max(dot(N, uSun), 0.0));
      float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
      col = mix(col, uSky, clamp(fr * uRefl * (1.2 - l), 0.0, 0.85));
      vec3 R = reflect(-uSun, N); float sp = pow(max(dot(R, V), 0.0), 60.0) * uGloss;
      col += uSunCol * sp * (0.4 + 1.2 * l);
      gl_FragColor = vec4(col, 1.0);
      #include <fog_fragment>
    }`,
  fog: true, side,
});
export const setT = (m: THREE.Material, t: THREE.Texture) => { (m as THREE.ShaderMaterial).uniforms.uvT.value.set(t.repeat.x, t.repeat.y, t.offset.x, t.offset.y); };

const NX = 18, NZ = 56, Z0 = -12, Z1 = 22;

export class Water {
  root = new THREE.Group();
  river: THREE.Mesh; jet: THREE.Mesh; pond: THREE.Mesh; mouth: THREE.Mesh;
  private rMap: THREE.Texture; private jMap: THREE.Texture; private pMap: THREE.Texture; private mMap: THREE.Texture;
  constructor() {
    this.rMap = riverHD().clone(); this.rMap.wrapS = this.rMap.wrapT = THREE.RepeatWrapping; this.rMap.repeat.set(1400 / 40, 400 / 40); this.rMap.needsUpdate = true;
    const rg = new THREE.PlaneGeometry(1400, 400, 1, 1); rg.rotateX(-Math.PI / 2);
    this.river = new THREE.Mesh(rg, waterMat(this.rMap, 0.7, 1.0)); this.river.position.set(0, RIVER_Y, -4 - 200); this.river.receiveShadow = true;
    this.pMap = pondHD().clone(); this.pMap.wrapS = this.pMap.wrapT = THREE.RepeatWrapping; this.pMap.repeat.set(400 / 26, 260 / 26); this.pMap.needsUpdate = true;
    // the flood: a fan spreading from the breach over the fields (wavy edges), uv in metres / 26
    const fan: [number, number][] = [[-12.6, 9], [-20, 18], [-34, 30], [-52, 44], [-70, 58], [-96, 80], [-128, 104], [-150, 140], [-170, 200], [-190, 300], [190, 300], [170, 200], [150, 140], [124, 104], [94, 80], [68, 58], [50, 44], [32, 30], [20, 18], [12.6, 9]];
    const sh = new THREE.Shape(); fan.forEach(([x, z], i) => (i ? sh.lineTo(x + 3 * Math.sin(z * 0.3), z) : sh.moveTo(x, z)));
    const pg = new THREE.ShapeGeometry(sh); const pp = pg.attributes.position as THREE.BufferAttribute, pu = pg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getY(i); pp.setXYZ(i, x, 0, z); pu.setXY(i, x / 26, z / 26); }
    pg.computeVertexNormals(); if (pg.attributes.normal.getY(0) < 0) { const ix = pg.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } pg.computeVertexNormals(); }
    this.pMap.repeat.set(1, 1);
    this.pond = new THREE.Mesh(pg, waterMat(this.pMap, 0.8, 1.2)); this.pond.position.set(0, POND_Y, 0); this.pond.receiveShadow = true;
    this.mMap = mouthTex();
    const mg = new THREE.PlaneGeometry(34, 26); mg.rotateX(-Math.PI / 2);
    this.mouth = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: this.mMap, transparent: true, depthWrite: false, opacity: 0.9, color: new THREE.Color(0.95, 0.9, 0.8) }));
    this.mouth.position.set(0, RIVER_Y + 0.03, -4 - 15); this.mouth.renderOrder = 2;
    this.jMap = jetHD().clone(); this.jMap.wrapS = this.jMap.wrapT = THREE.RepeatWrapping; this.jMap.needsUpdate = true;
    const jg = new THREE.BufferGeometry(), n = (NX + 1) * (NZ + 1), idx: number[] = [];
    jg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    jg.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    jg.setIndex(idx);
    this.jet = new THREE.Mesh(jg, waterMat(this.jMap, 0.5, 0.8, THREE.DoubleSide)); this.jet.frustumCulled = false; this.jet.receiveShadow = true;
    this.root.add(this.river, this.pond, this.mouth, this.jet);
  }
  /** jet surface height at z for sill s and flow (also used by cast.ts to put foam / splashes on the water) */
  static surf(z: number, s: number, flow: number) {
    const head = Math.max(0, RIVER_Y - s), hc = s + 0.62 * head;
    if (z < STACK_Z) return RIVER_Y + (hc - RIVER_Y) * smooth((z - Z0) / (STACK_Z - Z0));
    const u = Math.min(1, Math.max(0, z - STACK_Z - 0.6) / 3.4), fall = u * u; // the sheet spills over the lip and drops to the pool
    return Math.max(POND_Y + 0.04, hc + (POND_Y - hc) * fall) - Math.max(0, z - 15) * 0.06;
  }
  /** half width of the jet at z (full gap near the stack, a narrow trickle when the flow is small, a fan over the fields) */
  static half(z: number, gw: number, flow: number) {
    const w = Math.min(1, 0.08 + 0.92 * Math.min(1, flow) ** 0.9);
    return (gw - 0.25) * w * (1 + Math.max(0, z - 9) / 10);
  }
  update(id: number, f: number) {
    const t = storyT(id, f / FPS), flow = flowAt(id, t), s = sillAt(id, t), gw = gapW(id, t);
    this.rMap.offset.set(-(f / FPS) * 1.6 / 40, 0);
    this.pMap.offset.set(0, -(f / FPS) * 0.12 * Math.min(1, flow + 0.15) / 26);
    const mo = this.mouth.material as THREE.MeshBasicMaterial; mo.opacity = 0.85 * Math.min(1, flow * 1.4); this.mouth.visible = flow > 0.01;
    this.mMap.offset.set(0, -(travel(id, f) * 0.35) / 30);
    setT(this.river.material as THREE.Material, this.rMap); setT(this.pond.material as THREE.Material, this.pMap);
    this.jet.visible = flow > 0.002;
    if (!this.jet.visible) return;
    const pos = this.jet.geometry.attributes.position as THREE.BufferAttribute, uv = this.jet.geometry.attributes.uv as THREE.BufferAttribute;
    const d = travel(id, f), tt = f / FPS;
    for (let j = 0; j <= NZ; j++) {
      const z = Z0 + ((Z1 - Z0) * j) / NZ, y0 = Water.surf(z, s, flow), hw = Water.half(z, gw, flow);
      for (let i = 0; i <= NX; i++) {
        const u = i / NX, x = (u * 2 - 1) * hw, k = j * (NX + 1) + i;
        const chop = z > STACK_Z - 1 && z < 16 ? 0.16 * Math.min(1, flow) * Math.sin(x * 1.7 + z * 0.9 - tt * 9) * Math.sin(z * 1.3 + tt * 5 + x) : 0;
        const edge = 1 - 0.25 * Math.abs(u * 2 - 1) ** 4; // the jet crowns in the middle
        pos.setXYZ(k, x, (y0 - POND_Y) * edge + POND_Y + chop + (i === 0 || i === NX ? -0.05 : 0.04), z);
        uv.setXY(k, x / 9, (z - d) / 14);
      }
    }
    pos.needsUpdate = true; uv.needsUpdate = true; this.jet.geometry.computeVertexNormals();
    (this.jet.material as THREE.ShaderMaterial).uniforms.uvT.value.set(1, 1, 0, 0);
  }
}
