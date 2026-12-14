// The whole of "They Moved a Building Without Dropping a Call" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
// Story props posed in story(): the building's pose from the move day (story.ts bldAt, a pure function of time), its rollers
// spinning with the distance moved, the jack levers ratcheting, the PLEASE SUBSCRIBE bedsheet banner on its south wall (flaps through
// the hold, torn off by a gust and tumbling to the street), the calendar pages + the clock hands (time-lapse), the blueprint
// unrolling and the model turning in the boardroom, the crib's moving top + rollers, the office window's street sliding by and
// the switchboard lamps.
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
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, smooth, clamp01, prog, A, bldAt, dayAt, poseOfDay, bannerFall, unroll, rollerIn, BW, FL, RAIL_Z, T_MOVE3, T_TEAR, DAYS } from "./story";
import { LINE_T } from "./timing";
import { WATER_U } from "./water";
import { buildSets, Sets, calTex } from "./sets";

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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 118, el: 36 }, 3: { az: 115, el: 36 }, 4: { az: 120, el: 38 }, 11: { az: 120, el: 34 }, 12: { az: 118, el: 36 }, 15: { az: 140, el: 14 }, 16: { az: 140, el: 16 }, 17: { az: 140, el: 14 }, 5: { az: 150, el: 40 }, 6: { az: 150, el: 40 }, 7: { az: 150, el: 40 }, 13: { az: 145, el: 38 }, 14: { az: 145, el: 38 }, 10: { az: 70, el: 42 } };
type Mats = Record<string, THREE.Material>;
/** a jack lever pumping: pushed down over 0.7 s, swung back over 0.4 s (rad) */
const ratchet = (t: number) => { const u = ((t / 1.1) % 1 + 1) % 1; return u < 0.64 ? 0.9 * smooth(u / 0.64) - 0.45 : 0.45 - 0.9 * smooth((u - 0.64) / 0.36); };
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
  private bannerG = new THREE.Group(); private bannerSheet!: THREE.Mesh; private calMaps: THREE.Texture[] = [];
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
    // the PLEASE SUBSCRIBE banner: a painted bedsheet tied across the ground-floor piers of the building's local -x wall
    // (it faces south after the turn); a child of the building so it rides along. Pivot at its top edge.
    { const tex = ctex("subscribeSheet", 1024, 608, (g, r) => {
        g.fillStyle = "#f8f2e2"; g.fillRect(0, 0, 1024, 608);
        for (let k = 0; k < 26; k++) { g.strokeStyle = "rgba(170,150,120,.28)"; g.lineWidth = 4; const x = r() * 1024; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, 200, x - 20, 400, x + 6, 608); g.stroke(); }
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        const word = (txt: string, y: number, sz: number, fill: string) => { g.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; let x = 512 - g.measureText(txt).width / 2;
          for (const ch of txt) { const w = g.measureText(ch).width; g.save(); g.translate(x + w / 2, y + (r() - 0.5) * 12); g.rotate((r() - 0.5) * 0.12); g.lineWidth = 16; g.strokeStyle = "#241726"; g.strokeText(ch, 0, 0); g.fillStyle = fill; g.fillText(ch, 0, 0); g.restore(); x += w; } };
        word("PLEASE", 170, 210, "#1e4a9a"); word("SUBSCRIBE", 420, 172, "#d4242a");
        for (let k = 0; k < 18; k++) { g.fillStyle = "rgba(212,36,42,.85)"; g.beginPath(); g.arc(420 + r() * 200, 520 + r() * 50, 4 + r() * 6, 0, 7); g.fill(); } // paint drips
      });
      const W2 = 6.2, H2 = 3.7;
      const geo = new THREE.PlaneGeometry(W2, H2, 24, 6).translate(0, -H2 / 2, 0);
      const sheet = new THREE.Mesh(geo, twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
      sheet.castShadow = true; this.bannerSheet = sheet; this.bannerG.add(sheet);
      this.bannerG.rotation.order = "YXZ";
      this.sets.bld.add(this.bannerG); }
    for (let d = 0; d <= DAYS + 1; d++) this.calMaps.push(calTex(d));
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
    const S = this.sets, D = dayAt(t);
    if (setName === "street") {
      // the building: pose from the move day; rollers spin with the ground covered (slide + the turn's arc at the crib edge)
      const b = bldAt(t), p0 = poseOfDay(D);
      S.bld.position.set(b.x, 0, b.z); S.bld.rotation.set(0, b.yaw, 0);
      const moved = -p0.dx + p0.yaw * 9;
      for (const r of S.bldRollers) r.rotation.z = moved / 0.21;
      S.bldLevers.forEach((l, i) => { l.rotation.z = ratchet(t + i * 0.37); });
      // the calendar page + the clock (time-lapse: the hands spin with the day)
      const page = this.calMaps[Math.min(DAYS + 1, Math.floor((D * (DAYS + 1)) / DAYS + 1e-6))];
      for (const m of S.calMats) if (m.map !== page) { m.map = page; m.needsUpdate = true; }
      S.hands[0].rotation.z = -D * Math.PI * 4 - 1.2; S.hands[1].rotation.z = -D * Math.PI * 48 - 0.3;
      // the banner: up from the start of line 7, flaps through the hold, torn off by a gust and tumbling down
      const u = bannerFall(t), show = t > LINE_T[7] - 0.2 && t < T_TEAR + 2.4;
      this.bannerG.visible = show;
      if (show) {
        const flap = 0.05 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 8.1 + 1);
        const pos = this.bannerSheet.geometry.attributes.position as THREE.BufferAttribute, base = (this.bannerSheet.userData.base ??= Float32Array.from(pos.array as Float32Array)) as Float32Array;
        for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pos.setZ(i, (0.12 + 0.5 * u) * Math.sin(x * 0.9 + t * 6.0) * (-y / 3.7) + 0.06 * Math.sin(x * 2.1 - t * 4)); }
        pos.needsUpdate = true;
        if (u <= 0) { this.bannerG.position.set(-BW - 0.45, FL(1) + 0.1, 0); this.bannerG.rotation.set(flap, -Math.PI / 2, 0); }
        else { // falls outward (local -x) and down, tipping over, then lies on the pavement
          const k = Math.min(1, u * 1.15), y = FL(1) + 0.1 - (FL(1) + 0.1 - 0.06) * k * k;
          this.bannerG.position.set(-BW - 0.45 - 1.2 * k, y, 0.6 * Math.sin(k * 3)); this.bannerG.rotation.set(-(Math.PI / 2 - 0.05) * smooth(k * 1.15) + flap * (1 - k), -Math.PI / 2 + 0.5 * k, 0.3 * Math.sin(k * 7) * (1 - k));
        }
      }
    }
    if (setName === "board") {
      S.blueprint.scale.x = Math.max(0.03, id >= 6 ? (id === 6 ? unroll(t) : 1) : 0.03); S.blueprint.visible = id >= 6;
      const turn = id >= 6 ? smooth(prog(t, T_MOVE3 - 0.15, T_MOVE3 + 0.55)) : 0;
      S.model.rotation.y = (Math.PI / 2) * turn; S.model.position.x = 1.55 - 0.25 * smooth(prog(t, T_MOVE3 + 0.3, T_MOVE3 + 0.9)) * (id >= 6 ? 1 : 0);
    }
    if (setName === "crib") {
      const tau = t - A[5] / FPS, v = 0.16, top = -v * tau;
      S.cribTop.position.x = top;
      const span = 26 * 1.8; for (const r of S.cribRollers) { let x = r.userData.x0 + top / 2; x = ((x + 30) % span + span) % span - 30; r.position.x = x; r.rotation.z = -top / 2 / 0.24; }
      const k = rollerIn(t); S.newRoller.position.set(-1.6, 0.36, RAIL_Z[2] + 3.2 * (1 - k)); S.newRoller.rotation.z = 0; S.newRoller.rotation.y = 0;
      S.cribLevers.forEach((l, i) => { l.rotation.x = ratchet(t + i * 0.5); });
    }
    if (setName === "inside") {
      S.strip.offset.x = -0.045 * t;
      S.swLamps.forEach((m, i) => { const on = hash(i * 7 + Math.floor(t * 2.6 + i * 0.37)) > 0.55; (m.material as THREE.MeshBasicMaterial).color.setRGB(on ? 3.0 : 0.35, on ? 2.2 : 0.28, on ? 0.8 : 0.2); });
      const page = this.calMaps[Math.min(DAYS + 1, Math.floor((D * (DAYS + 1)) / DAYS + 1e-6))]; for (const m of S.calMats) if (m.map !== page) { m.map = page; m.needsUpdate = true; }
    }
    for (const [i, m] of S.lamps.entries()) m.scale.setScalar(1 + 0.04 * Math.sin(t * 13 + i * 2));
    void clamp01; void f; void light;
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
