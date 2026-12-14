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

