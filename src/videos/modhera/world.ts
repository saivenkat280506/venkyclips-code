// The whole of "The Indian Temple Built to Catch a Sunrise" as one three.js scene: sunrise sky (with a glow round the sun), sun disc,
// halo + soft god rays, clouds, the temple set (sets.ts) and the cast (cast.ts). update(id, f, camera) poses everything for shot `id`
// at frame f (pure function of id + f). Story props posed in story(): the sun beam along the axis (lines 0, 8-10), the Sun god's
// glow, the sighting cord + stakes (lines 3-4), the PLEASE SUBSCRIBE board through the 1 s hold (it tips over as line 8 starts),
// today's fence + info board (line 10).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, V } from "./build";
import { ctex, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, clamp01, sunDirAt, beamAt, sunElAt, SURYA, P, BASE, T_HOLD0, T_HOLD1, F } from "./story";
import { WATER_U } from "./water";
import { buildSets, Sets } from "./sets";

// ---------------- assets ----------------
const KENNEY = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree_cone", "tree-high-round", "tree", "plant_bushLarge", "plant_bushDetailed",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass", "lily_large", "lantern", "cart", "stall-red",
  "stall-green", "stall-bench", "banner-red", "banner-green", "windmill", "canoe"];
// Kenney packs are not shipped with this project: the kit is optional and empty, every set is built procedurally.
export const loadKit = () => Promise.resolve({} as Kit);
void KENNEY; void GLTFLoader; void staticFile;

/** sun disc (solid, soft rim) and the flat golden halo (lighting.md 6 / depth.md 6.4: r50 13-26 % of the frame width) */
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** per-shot sun override {az, el} (deg); story.ts ShotDef sunAz/sunEl win if present.
 *  TODO(story): e.g. interiors want the key from behind the lens: { 6: { az: 145, el: 38 } } */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};
/** soft god rays round the sun: long faint streaks fanning out (additive, NOINK) */
const raysTex = () => ctex("godRays", 512, 512, (g, r) => {
  g.translate(256, 256);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r() * 0.2, w = 0.03 + r() * 0.05, al = 0.12 + r() * 0.2;
    const gr = g.createRadialGradient(0, 0, 20, 0, 0, 256); gr.addColorStop(0, `rgba(255,236,200,${al})`); gr.addColorStop(1, "rgba(255,236,200,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 256, a - w, a + w); g.closePath(); g.fill(); }
});
/** the Sun god's glow (soft radial, additive) */
const glowTex = () => ctex("suryaGlow", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 126); gr.addColorStop(0, "rgba(255,220,150,.9)"); gr.addColorStop(0.35, "rgba(255,190,100,.45)"); gr.addColorStop(1, "rgba(255,170,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
type Mats = Record<string, THREE.Material>;
const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private sets: Sets;
  private rays: THREE.Sprite; private glow: THREE.Sprite; private beam2: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light ----
    // sky: 5 colour stops by elevation (textures.md 5.2 #5 + depth.md 2/6.5), written as tone-map-inverted linear values
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() }, sd: { value: new THREE.Vector3(1, 0, 0) }, gc: { value: new THREE.Color(0, 0, 0) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4, sd, gc; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          float k = max(dot(normalize(vP), sd), 0.0);
          c += gc * (0.28 * pow(k, 6.0) + 0.9 * pow(k, 60.0)) * (1.0 - 0.6 * smoothstep(0.0, 0.7, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTex(), color: new THREE.Color(0.8, 0.68, 0.5), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.3, 1.0, 0.7), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5; this.rays.renderOrder = -0.4; this.glow.renderOrder = 6;
    for (const m of [this.sunDisc, this.sunHalo, this.rays, this.glow]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = Object.fromEntries((Object.keys(LOOK) as LightName[]).map((n) => [n, [0, 1, 2, 3].map((k) => cloudHD(k, LOOK[n].cloud))])) as unknown as Record<LightName, THREE.Texture[]>;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- the sets ----
    this.sets = buildSets(R);
    this.beam2 = new THREE.Mesh(this.sets.beam.geometry, this.sets.beamMat); this.beam2.layers.set(NOINK); this.beam2.renderOrder = 4; this.beam2.frustumCulled = false; this.sets.groups.temple.add(this.beam2);
    for (const fg of FOREGROUND) {
      const o = this.sets.fg[fg.kind];
      if (!o) continue;
      this.fgs.push({ o, a: fg.a, b: fg.b });
      o.userData.fgs = [...(o.userData.fgs ?? []), fg];
    }
  }
  /** the WORLD sun of shot id at time t (story.ts sunDirAt: low in the east, rising on line 8) */
  private shotSun(id: number, t: number) { return V(...sunDirAt(id, t)); }
  private camSun(id: number, s: ShotDef, L: LightPreset) { void id; void s; void L; void SUN_SHOT; void this.sunCache; }

  /** the story props for shot id at frame f (pure function of id + f) */
  private story(id: number, f: number, t: number, setName: SetName, light: LightName, cam: THREE.PerspectiveCamera, sunDir: THREE.Vector3) {
    const S = this.sets;
    // the sun beam along the axis: from the east, low, ending where the light has reached (beamAt)
    const bm = beamAt(id, t), el = Math.atan2(sunDir.y, Math.hypot(sunDir.x, sunDir.z));
    const x0 = Math.max(bm.x, SURYA[0] - 0.4), y0 = SURYA[1] + 2.6, xe = 64, cx = (x0 + xe) / 2, len = xe - x0;
    for (const m of [S.beam, this.beam2]) { m.visible = bm.k > 0.01 && light === "dawn"; m.position.set(cx, y0 + Math.tan(el) * (cx - SURYA[0]), 0); m.scale.set(len / 80, 1, 1); }
    S.beam.rotation.set(0, 0, el); this.beam2.rotation.set(Math.PI / 2, 0, el, "ZYX");
    S.beamMat.uniforms.uX0.value = x0; S.beamMat.uniforms.uX1.value = xe; S.beamMat.uniforms.uK.value = bm.k * (id === 11 ? 4.4 : id === 12 ? 1.6 : 1);
    for (const m of [S.beam, this.beam2]) m.scale.y = id === 11 ? 2.2 : 1;
    // the Sun god glows once the beam reaches him
    const lit = bm.k * clamp01((SURYA[0] + 3.5 - bm.x) / 3.5), gk = 0.25 + 0.75 * lit;
    S.haloMat.color.setRGB(1.0 + 0.5 * gk, 0.82 + 0.35 * gk, 0.58 + 0.15 * gk);
    this.glow.visible = gk > 0.3; this.glow.position.set(SURYA[0] + 0.6, SURYA[1] + 2.9, SURYA[2]); this.glow.scale.setScalar(2.6 + 2.2 * lit);
    (this.glow.material as THREE.SpriteMaterial).opacity = 0.25 + 0.4 * lit;
    // the sighting cord + stakes (lines 3-4)
    S.cord.visible = id === 5 || id === 6;
    // today's fence + info board
    S.fence.visible = id === 13;
    // PLEASE SUBSCRIBE board: stands during the hold, tips over backwards as line 8 begins
    const hb = id === 9 && t >= T_HOLD0 - 0.1;
    S.board.visible = hb;
    if (hb) { const u = clamp01((t - (T_HOLD1 - 0.4)) / 0.3); S.board.position.set(...P.board); S.board.rotation.set(-(Math.PI / 2) * u * u, BASE.holdAz, 0, "YXZ"); }
    void f; void setName; void cam; void F;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], setName: SetName = s.set(f);
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK); // sky, clouds, smoke and sun sprites live on the no-ink layer but are still rendered
    // ---- light rig (lighting.md 9.4): camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, t);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden" || s.light === "dawn") Rr = Math.max(Rr, 34); // low sun: long shadows
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    WATER_U.uSun.value.copy(sunDir); untone(L.sunCol, WATER_U.uSunCol.value as THREE.Color); untone(K.sky.c[2], WATER_U.uSky.value as THREE.Color);
    WATER_U.uLit.value.set(...L.lit); WATER_U.uShade.value.set(...K.water.shade);
    const bk = 0;
    // before sunrise (line 8): the world waits in blue shade, then warms as the disc clears the horizon
    if (id === 10) { const u = clamp01((sunElAt(id, t) + 1.2) / 3.2); TONE.uLitCol.value.lerp(new THREE.Vector3(...L.shade).multiplyScalar(1.6), 1 - u); }
    // ---- sky, fog (colour = horizon colour, linear fogNear -> fogFar), sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); if (bk > 0) (su["c" + i].value as THREE.Color).lerp(new THREE.Color(0.75, 0.8, 1.0), 0.6 * bk); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    (su.sd.value as THREE.Vector3).copy(sunDir); untone(s.light === "dawn" ? "#ff9a50" : s.light === "golden" ? "#9a7a5c" : "#000000", su.gc.value as THREE.Color);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; if (bk > 0) this.fog.color.lerp(new THREE.Color(0.7, 0.75, 0.95), 0.5 * bk);
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || s.light === "dawn";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(s.light === "dawn" ? 3.2 : 1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(s.light === "dawn" ? 1.6 : 0.22);
      // below the horizon on line 8: the disc sinks behind the far hills (depth test), the rays fade in as it rises
      const el = sunElAt(id, t), rk = s.light === "dawn" ? clamp01((el + 0.5) / 2.5) : 0.09;
      if (id === 10) { const dir = new THREE.Vector3(...sunDirAt(id, t)); const e2 = THREE.MathUtils.degToRad(el); dir.set(Math.cos(e2) * dir.x / Math.hypot(dir.x, dir.z), Math.sin(e2), Math.cos(e2) * dir.z / Math.hypot(dir.x, dir.z)); this.sunDisc.position.copy(cam.position).addScaledVector(dir, 900); this.sunHalo.position.copy(this.sunDisc.position); }
      this.rays.visible = rk > 0.02; this.rays.position.copy(this.sunDisc.position); this.rays.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(40)));
      (this.rays.material as THREE.SpriteMaterial).opacity = rk; this.rays.material.rotation = t * 0.02;
    } else this.rays.visible = false;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- which set is on (per frame: a shot may switch set mid-shot) ----
    for (const [n, g] of Object.entries(this.sets.groups)) g.visible = n === setName;
    // ---- foreground framing objects: inside their frames AND their own shot (so a crossfade layer never shows them) ----
    for (const o of Object.values(this.sets.fg)) o.visible = false;
    for (const fg of FOREGROUND) if (f >= fg.a && f < fg.b && fg.a < s.b && fg.b > s.a) {
      const o = this.sets.fg[fg.kind]; if (!o) continue;
      o.visible = true; o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.scale.setScalar(fg.s ?? 1);
    }
    this.story(id, f, t, setName, s.light, cam, sunDir);
    this.root.updateMatrixWorld(true);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" || s.light === "dawn" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.wide ?? 1), sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint); // legacy emissive card until the CHAR agent's cardShade lands
      a.mesh.castShadow = L.actorShadow; // day: soft contact blobs instead
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    const sa = new THREE.Vector3(), sb = new THREE.Vector3(), xa = new THREE.Vector3(), za = new THREE.Vector3(), ya = new THREE.Vector3(), bm = new THREE.Matrix4();
    for (const p of st.fx) {
      if (p.seg) {
        sa.set(p.x, p.y, p.z); sb.set(...p.seg); const Ls = sa.distanceTo(sb); this.v.addVectors(sa, sb).multiplyScalar(0.5);
        if (!this.frustum.intersectsSphere(this.sph.set(this.v, Ls / 2 + p.h))) continue;
        const e = this.fx(fi++); e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e.use(!!p.soft); e.mesh.visible = true;
        xa.subVectors(sb, sa).normalize(); za.subVectors(cam.position, this.v).normalize(); za.addScaledVector(xa, -za.dot(xa)).normalize(); ya.crossVectors(za, xa);
        bm.makeBasis(xa, ya, za); e.mesh.quaternion.setFromRotationMatrix(bm); e.mesh.position.copy(this.v); e.mesh.scale.set(Ls, p.h, 1);
        fused.push(e); continue;
      }
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }

}
