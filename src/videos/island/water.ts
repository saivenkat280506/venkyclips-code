// Painted water for the Hudson (night): paintWater + the shared water shader (from the drydock short).
import * as THREE from "three";
import { ctex } from "./paint";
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
/** open Pacific (tile 24 m): deep blue-green with white wavelets */
export const seaHD = () => ctex("seaHD", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#1e5a72", lite: "#2e7890", dark: "#123e56", sky: "#8ab0c8", waves: 1100, flecks: 260, skyA: 0.3, crest: "rgba(236,246,250,.8)" }));
/** storm sea: slate green-grey, many whitecaps */
export const stormHD = () => ctex("stormSeaHD", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#2c4650", lite: "#3e5c66", dark: "#1a2e36", sky: "#8a98a4", waves: 1500, flecks: 900, skyA: 0.25, crest: "rgba(240,246,246,.9)" }));
/** sunset sea */
export const duskHD = () => ctex("duskSeaHD", 1024, 1024, (g, r) => paintWater(g, r, 1024, 1024, { base: "#2a3a6a", lite: "#4a5a8a", dark: "#1a2650", sky: "#e8a88a", waves: 900, flecks: 200, skyA: 0.45, crest: "rgba(255,220,190,.8)" }));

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

import { seaH } from "./story";
/** the sea: one animated patch that follows the camera (vertices dense near the camera, sparse far), heights = seaH (world, a pure
 *  function of time), amplitude fading toward the patch edge; a big flat far plane under it reaches the fog */
export class Sea {
  root = new THREE.Group();
  mesh: THREE.Mesh; far: THREE.Mesh;
  maps: Record<string, THREE.Texture>;
  private N = 120; private R = 260; private base: Float32Array;
  constructor() {
    const mk = (t: THREE.Texture) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };
    this.maps = { sea: mk(seaHD()), storm: mk(stormHD()), dusk: mk(duskHD()) };
    const N = this.N, n = N + 1, pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), idx: number[] = [];
    this.base = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, k = j * n + i;
      this.base[k * 2] = Math.sign(u) * Math.abs(u) ** 2.2 * this.R; this.base[k * 2 + 1] = Math.sign(v) * Math.abs(v) ** 2.2 * this.R; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, waterMat(this.maps.sea, 0.75, 1.0)); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    const fg = new THREE.PlaneGeometry(6000, 6000); fg.rotateX(-Math.PI / 2);
    this.far = new THREE.Mesh(fg, waterMat(this.maps.sea, 0.75, 1.0)); this.far.position.y = -0.35; this.far.receiveShadow = true;
    this.root.add(this.mesh, this.far);
  }
  update(t: number, storm: number, cx: number, cz: number, map: "sea" | "storm" | "dusk") {
    const N = this.N, n = N + 1, R = this.R, g = this.mesh.geometry, p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    const ox = Math.round(cx / 4) * 4, oz = Math.round(cz / 4) * 4, tile = 24;
    for (let k = 0; k < n * n; k++) {
      const x = ox + this.base[k * 2], z = oz + this.base[k * 2 + 1], d = Math.hypot(this.base[k * 2], this.base[k * 2 + 1]) / R;
      const fade = 1 - smooth01((d - 0.45) / 0.5);
      p.setXYZ(k, x, fade > 0 ? seaH(x, z, t, storm) * fade : -0.35 * (1 - fade), z);
      uv.setXY(k, x / tile + t * 0.01, z / tile);
    }
    p.needsUpdate = true; uv.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    const tex = this.maps[map];
    for (const m of [this.mesh, this.far]) { const mat = m.material as THREE.ShaderMaterial; mat.uniforms.map.value = tex; mat.uniforms.uvT.value.set(1, 1, 0, 0); }
    (this.far.material as THREE.ShaderMaterial).uniforms.uvT.value.set(6000 / tile, 6000 / tile, 0, 0);
    this.far.position.x = ox; this.far.position.z = oz;
  }
}
const smooth01 = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
