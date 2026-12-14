// The whole of "Why Japan Eats KFC on Christmas" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
// Story props posed in story(): today's street things (phone board, buckets on the sill), the paper PLEASE SUBSCRIBE banner over the
// takeaway window (unrolls, hangs through the hold, rolls back up), neon + lamp flicker, the TV ad frames, the 1970 tea things vs
// today's dinner, the 5 % pie slice, the fryer oil; held buckets (bucket.ts) posed from cast.ts Stage.held.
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
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, smooth, clamp01, banner, sliceOut, modern, T_KENTUCKY, T_NATION, T_FOUR, FAC_N, WIN, PIE, A } from "./story";
import { WATER_U } from "./water";
import { makeBucket } from "./bucket";
import { drawMascotFace } from "./bucket";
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 5: { az: 150, el: 45 }, 13: { az: 140, el: 40 } };
type Mats = Record<string, THREE.Material>;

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
  private held: Record<string, THREE.Object3D[]> = {}; private protos: Record<string, THREE.Object3D> = {};
  private moon!: THREE.Sprite; private stars!: THREE.Points; private bannerG = new THREE.Group(); private bannerSheet!: THREE.Mesh; private bannerRoll!: THREE.Mesh;
  private tvMaps: THREE.Texture[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light ----
    // sky: 5 colour stops by elevation (textures.md 5.2 #5 + depth.md 2/6.5), written as tone-map-inverted linear values
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), lamp: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.lamp.cloud)) };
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
    const Sg = this.sets.groups.street;
    // hand-held buckets (cast.ts Stage.held kind "bucket" / "bucketTag")
    this.protos.bucket = makeBucket(); this.protos.bucketTag = makeBucket({ tag: true });
    // moon + stars over the street at night
    { this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.0, 2.1, 2.4), fog: false, depthWrite: false }));
      this.moon.position.set(-300, 210, -420); this.moon.scale.setScalar(40); this.moon.layers.set(NOINK); Sg.add(this.moon);
      const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.sin(i * 12.9898) * 43758.5453, v = Math.sin(i * 78.233) * 43758.5453, a = (u - Math.floor(u)) * Math.PI * 2, e = 0.25 + (v - Math.floor(v)) * 1.2; pos[i * 3] = Math.cos(a) * Math.cos(e) * 850; pos[i * 3 + 1] = Math.sin(e) * 850; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 850; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 2.2, sizeAttenuation: false, fog: false })); this.stars.layers.set(NOINK); this.stars.frustumCulled = false; Sg.add(this.stars); }
    // the PLEASE SUBSCRIBE banner: a long paper banner hung from a wooden batten over the takeaway window; it unrolls downward
    // from a roll at the top (sheet scaled from the batten) and rolls back up the same way
    { const tex = ctex("subscribePaper", 1024, 512, (g, r) => {
        g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 1024, 512);
        for (let k = 0; k < 30; k++) { g.strokeStyle = "rgba(180,160,130,.3)"; g.lineWidth = 3; const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + 10, 700, y - 10, 1024, y); g.stroke(); }
        g.fillStyle = "#d4242a"; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        const word = (txt: string, y: number, sz: number, fill: string) => { g.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; let x = 512 - g.measureText(txt).width / 2;
          for (const ch of txt) { const w = g.measureText(ch).width; g.save(); g.translate(x + w / 2, y + (r() - 0.5) * 10); g.rotate((r() - 0.5) * 0.1); g.lineWidth = 18; g.strokeStyle = "#241726"; g.strokeText(ch, 0, 0); g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore(); x += w; } };
        word("PLEASE", 150, 150, "#2c6a3e"); word("SUBSCRIBE", 350, 168, "#d4242a");
        drawMascotFace(g, 90, 140, 100); drawMascotFace(g, 934, 140, 100);
      });
      const W2 = 2.9, H2 = 1.25;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(W2, H2).translate(0, -H2 / 2, 0), twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, W2 + 0.04, 14).rotateZ(Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ color: "#fbf6e8" })));
      const bat = new THREE.Mesh(new THREE.BoxGeometry(W2 + 0.3, 0.08, 0.08), twoTone(new THREE.MeshLambertMaterial({ color: "#6a4a30" })));
      this.bannerSheet = sheet; this.bannerRoll = roll; this.bannerG.add(sheet, roll, bat);
      this.bannerG.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
      this.bannerG.position.set(0, 3.42, FAC_N + 1.42); void WIN; Sg.add(this.bannerG); }
    // the TV ad frames (1974): the Santa-hat chicken with the bucket and the line CHRISTMAS = CHICKEN
    for (let k = 0; k < 3; k++) this.tvMaps.push(ctex(`tvAd${k}`, 512, 384, (g, r) => {
      const gr = g.createRadialGradient(256, 200, 20, 256, 200, 320); gr.addColorStop(0, "#3a6ac8"); gr.addColorStop(1, "#14244a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
      for (let i = 0; i < 40; i++) { const tw = (i + k * 7) % 3 === 0; g.fillStyle = tw ? "#fff6c0" : "rgba(255,255,255,.5)"; g.beginPath(); g.arc(r() * 512, r() * 200, tw ? 4 : 2, 0, 7); g.fill(); }
      // the bucket
      g.save(); g.translate(330, 236); for (let i = -3; i < 3; i++) { g.fillStyle = i % 2 ? "#fbf4e6" : "#d4242a"; g.beginPath(); g.moveTo(i * 16, -50); g.lineTo(i * 16 + 16, -50); g.lineTo(i * 12 + 12, 50); g.lineTo(i * 12, 50); g.fill(); }
      g.lineWidth = 6; g.strokeStyle = "#241726"; g.beginPath(); g.moveTo(-48, -50); g.lineTo(48, -50); g.lineTo(36, 50); g.lineTo(-36, 50); g.closePath(); g.stroke();
      for (const [dx, rr] of [[-26, 20], [0, 26], [26, 20]]) { g.beginPath(); g.arc(dx, -52, rr, Math.PI, 0); g.fillStyle = "#c97f2a"; g.fill(); g.stroke(); } g.restore();
      drawMascotFace(g, 176, 214 - (k === 1 ? 10 : 0), 120);
      g.font = "900 54px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#241726";
      g.strokeText("CHRISTMAS =", 256, 54); g.fillStyle = "#fff6d8"; g.fillText("CHRISTMAS =", 256, 54);
      g.strokeText("CHICKEN!", 256, 340); g.fillStyle = k === 2 ? "#ffd27a" : "#ff6a5a"; g.fillText("CHICKEN!", 256, 340);
      g.font = "900 26px 'Arial Black', Arial"; g.lineWidth = 6; g.strokeText("1974", 456, 160); g.fillStyle = "#fff6d8"; g.fillText("1974", 456, 160);
      g.fillStyle = "rgba(0,0,0,.12)"; for (let y = 0; y < 384; y += 4) g.fillRect(0, y, 512, 2); // scanlines
    }));
    for (const fg of FOREGROUND) {
      const o = this.sets.fg[fg.kind];
      if (!o) continue;
      this.fgs.push({ o, a: fg.a, b: fg.b });
      o.userData.fgs = [...(o.userData.fgs ?? []), fg];
    }
  }
  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  /** the story props for shot id at frame f (pure function of id + f) */
  private story(id: number, f: number, t: number, setName: SetName, light: LightName) {
    const S = this.sets;
    if (setName === "street") {
      const night = light === "night"; this.moon.visible = this.stars.visible = night;
      S.modernSt.visible = modern(id);
      const bn = banner(t), show = (id === 11 || id === 12) && bn.down > 0.01 && bn.up < 0.99;
      this.bannerG.visible = show;
      if (show) { const k = Math.max(0.03, bn.down * (1 - bn.up)); this.bannerSheet.scale.y = k; this.bannerRoll.position.y = -1.25 * k; this.bannerRoll.rotation.x = -k * 18;
        this.bannerG.rotation.z = 0.015 * Math.sin(t * 2.1); }
      S.neon.forEach((m, i) => { const fl = (Math.floor(t * 12) + i * 7) % 37 === 0 ? 0.35 : 1; m.visible = true; m.scale.setScalar(1); (m.material as THREE.Material[]).forEach((mm) => { const bm = mm as THREE.MeshBasicMaterial; if (bm.map) bm.color.setScalar(1.8 * fl); }); });
    }
    if (setName === "home") {
      const today = id >= 14; S.dinner.visible = today; S.tea70.visible = !today;
      const k = Math.floor(t * 3) % 3, scr = S.tvScreen.material as THREE.MeshBasicMaterial;
      const on = id === 9 || id === 10; scr.map = on ? this.tvMaps[k] : null; scr.color.setScalar(on ? 1.25 : 0.08); scr.needsUpdate = true;
    }
    if (setName === "office") {
      const u = sliceOut(t), d = 0.3 * u, bis = 0.05 * Math.PI; // the slice's bisector on the board: (cos, sin) of 0.05 pi
      S.slice.position.set(PIE.x + Math.cos(bis) * d, PIE.y + Math.sin(bis) * d, S.slice.position.z);
      S.pct.visible = u > 0.05; S.pct.scale.setScalar(0.4 + 0.6 * u);
    }
    if (setName === "shop") { (S.oil.material as THREE.MeshBasicMaterial).color.setRGB(1.5 + 0.1 * Math.sin(t * 9), 1.05, 0.35); }
    for (const [i, m] of S.lamps.entries()) m.scale.setScalar(1 + 0.05 * Math.sin(t * 13 + i * 2));
    void smooth; void clamp01; void T_KENTUCKY; void T_NATION; void T_FOUR; void A; void f;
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
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30); // el 7: 2 m cards throw ~16 m shadows, houses much longer
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    void WATER_U;
    // ---- sky, fog (colour = horizon colour, linear fogNear -> fogFar), sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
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
    this.story(id, f, t, setName, s.light);
    this.root.updateMatrixWorld(true);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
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
    const used2: Record<string, number> = {};
    for (const h of st.held) { const kind = h.kind ?? "bucket", list = (this.held[kind] ??= []), i = (used2[kind] = (used2[kind] ?? 0) + 1) - 1;
      while (list.length <= i) { const c = this.protos[kind].clone(); this.root.add(c); list.push(c); }
      const o = list[i]; o.visible = true; o.position.set(...h.pos); o.quaternion.set(...h.q); o.scale.setScalar(h.s); }
    for (const [kind, list] of Object.entries(this.held)) for (let i = used2[kind] ?? 0; i < list.length; i++) list[i].visible = false;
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
