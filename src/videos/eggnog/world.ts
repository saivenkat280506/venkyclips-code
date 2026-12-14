// The whole of "The Eggnog That Started a Riot at West Point" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
// Story props posed in story(): the dock water (water.ts: lake, pit level, waterline foam, wet stains, gate torrent), the earth still
// to dig, the posts and beams rows, the sluice planks, the dragon boat (boat.ts) and its fleet, the new planks, the three treadle chain
// pumps (pump.ts), the PLEASE SUBSCRIBE plank, the garage roof, the skiff, the bath (water, toy boat, plug, your hand and arm).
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
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, smooth, clamp01, windowBroken, banner, boatPose, clockAt, oarAngles, ROWLOCK_X, OAR_L, P,
  TABLE_Y, BOWL_Y, WEST_X, EAST_X, CT_DOOR_Z, CT_X1 } from "./story";
import { WATER_U, waterMat, riverHD } from "./water";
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 14: { az: 150, el: 40 }, 15: { az: 140, el: 36 }, 16: { az: 150, el: 40 } };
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
  private river!: THREE.Mesh; private boat = new THREE.Group(); private oars: THREE.Group[] = []; private boatJugs = new THREE.Group();
  private jugs: THREE.Object3D[] = []; private jugProto!: THREE.Object3D; private chairs: THREE.Object3D[] = []; private chairProto!: THREE.Object3D;
  private moon!: THREE.Sprite; private stars!: THREE.Points; private bannerG = new THREE.Group();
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
    const Rg = this.sets.groups.river, Cg = this.sets.groups.court;
    // the Hudson: one painted water sheet between the banks
    this.river = new THREE.Mesh(new THREE.PlaneGeometry(EAST_X - WEST_X + 6, 840).rotateX(-Math.PI / 2), waterMat(riverHD(), 0.7, 1.4));
    this.river.position.set((WEST_X + EAST_X) / 2, 0, 0); this.river.receiveShadow = true; Rg.add(this.river);
    // the rowboat: an open hull, thwarts, gunwales, two pairs of oars (posed), a lantern on the bow, jugs (the return trip)
    { const b = this.boat, wm = twoTone(new THREE.MeshLambertMaterial({ color: "#7a4a2c", side: THREE.DoubleSide })), wd = twoTone(new THREE.MeshLambertMaterial({ color: "#4a2c1a" })), wl = twoTone(new THREE.MeshLambertMaterial({ color: "#c8925a" }));
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 4.6, 16, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), wm); hull.scale.set(1, 0.62, 1); hull.position.y = 0.55; b.add(hull);
      for (const s2 of [-1, 1]) { const bow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI, Math.PI / 2, Math.PI / 2), wm); bow.scale.set(0.9, 0.62, 1); bow.rotation.y = s2 > 0 ? Math.PI / 2 : -Math.PI / 2; bow.position.set(s2 * 2.3, 0.55, 0); b.add(bow); }
      for (const s2 of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 0.1), wl); g.position.set(0, 0.57, s2 * 0.82); b.add(g); }
      for (const x of [-1.6, ...ROWLOCK_X.map((v) => v - 0.25)]) { const th = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.6), wl); th.position.set(x, 0.42, 0); b.add(th); }
      const fl = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 1.0), wd); fl.position.y = 0.06; b.add(fl);
      for (const [i, x] of ROWLOCK_X.entries()) for (const s2 of [-1, 1]) { const p2 = new THREE.Group(); p2.position.set(x, 0.55, s2 * 0.72); p2.userData = { i, s: s2 };
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, OAR_L, 6).rotateX(Math.PI / 2), wl); sh.position.z = s2 * OAR_L / 2; p2.add(sh);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.7), wl); bl.position.z = s2 * (OAR_L - 0.35); p2.add(bl); b.add(p2); this.oars.push(p2); }
      const lan = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), wd); lan.position.set(2.45, 0.85, 0); b.add(lan);
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 0.8) })); lf.position.set(2.45, 0.85, 0); lf.layers.set(NOINK); b.add(lf);
      const jm = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dcc0" })), jt = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a32" }));
      for (const [x, z] of [[-1.3, 0.3], [-1.05, -0.25], [-1.6, -0.1]]) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), jm); j.scale.set(1, 1.15, 1); j.position.set(x, 0.28, z); const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 12), jt); t2.position.set(x, 0.36, z); const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8), jt); n2.position.set(x, 0.5, z); this.boatJugs.add(j, t2, n2); }
      b.add(this.boatJugs);
      b.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); Rg.add(b); }
    // the 3D jug for pours (hand props from cast.ts Stage.held): stoneware lathe, brown shoulder and neck, handle, XXX
    { const g = new THREE.Group(), jm = twoTone(new THREE.MeshLambertMaterial({ color: "#e8dcc0" })), jt = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a32" }));
      const pts = [[0, 0], [0.11, 0.0], [0.15, 0.08], [0.16, 0.18], [0.13, 0.27], [0.06, 0.31], [0.045, 0.36], [0.055, 0.38], [0, 0.38]].map(([x, y]) => new THREE.Vector2(x, y));
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), jm); body.position.y = -0.19; g.add(body);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.162, 0.1, 18), jt); sh.position.y = 0.04; g.add(sh);
      const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.08, 12), jt); nk.position.y = 0.16; g.add(nk);
      const hd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12, Math.PI), jt); hd.rotation.z = -Math.PI / 2; hd.position.set(0.13, 0.07, 0); g.add(hd);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: ctex("xxxLabel", 128, 64, (c) => { c.fillStyle = "#e8dcc0"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#3a2418"; c.font = "900 46px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("XXX", 64, 34); }) }));
      lab.position.set(0, -0.06, 0.158); g.add(lab);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); this.jugProto = g; }
    // the swung chair (hand prop): seat, four legs, back; centred on the seat, legs along -y
    { const g = new THREE.Group(), wm = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a36" }));
      const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), wm); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; g.add(m); };
      add(-0.22, -0.03, -0.22, 0.22, 0.03, 0.22); for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) add(x - 0.03, -0.45, z - 0.03, x + 0.03, 0, z + 0.03);
      for (const x of [-0.19, 0.19]) add(x - 0.03, 0, -0.22, x + 0.03, 0.5, -0.16); add(-0.2, 0.32, -0.22, 0.2, 0.44, -0.17); this.chairProto = g; }
    // moon + stars (night only)
    { this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.0, 2.1, 2.4), fog: false, depthWrite: false }));
      this.moon.position.set(-430, 118, -360); this.moon.scale.setScalar(44); this.moon.layers.set(NOINK); Rg.add(this.moon);
      const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.sin(i * 12.9898) * 43758.5453, v = Math.sin(i * 78.233) * 43758.5453, a = (u - Math.floor(u)) * Math.PI * 2, e = 0.08 + (v - Math.floor(v)) * 1.3; pos[i * 3] = Math.cos(a) * Math.cos(e) * 850; pos[i * 3 + 1] = Math.sin(e) * 850; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 850; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 2.2, sizeAttenuation: false, fog: false })); this.stars.layers.set(NOINK); this.stars.frustumCulled = false; Rg.add(this.stars); }
    // the PLEASE SUBSCRIBE banner: a hand-painted bedsheet on two poles (court door)
    { const tex = ctex("subscribeBanner", 1024, 448, (g, r) => {
        g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 1024, 448);
        for (let k = 0; k < 24; k++) { g.strokeStyle = "rgba(170,150,120,.35)"; g.lineWidth = 3; const x = r() * 1024; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, 150, x - 20, 300, x + 10, 448); g.stroke(); }
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        const word = (txt: string, y: number, sz: number) => { let x = 512 - g.measureText(txt).width / 2; g.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; const w0 = g.measureText(txt).width; x = 512 - w0 / 2;
          for (const ch of txt) { const w = g.measureText(ch).width; g.save(); g.translate(x + w / 2, y + (r() - 0.5) * 14); g.rotate((r() - 0.5) * 0.14); g.lineWidth = 16; g.strokeStyle = "#241726"; g.strokeText(ch, 0, 0); g.fillStyle = "#d8282e"; g.fillText(ch, 0, 0); g.restore(); x += w; } };
        word("PLEASE", 122, 128); word("SUBSCRIBE", 316, 150);
        for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(216,40,46,.8)"; g.beginPath(); g.ellipse(120 + r() * 800, 210 + r() * 40, 5, 9, 0, 0, 7); g.fill(); }
      });
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.95, 8, 1), twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
      { const p2 = cloth.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p2.count; i++) p2.setZ(i, 0.06 * Math.sin(p2.getX(i) * 2.4)); cloth.geometry.computeVertexNormals(); }
      const pm = twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a36" }));
      for (const s2 of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), pm); pole.position.set(s2 * 1.08, -0.45, 0); this.bannerG.add(pole); }
      this.bannerG.add(cloth); this.bannerG.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); this.bannerG.rotation.y = -Math.PI / 2; Cg.add(this.bannerG); }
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
    if (setName === "hall") {
      const morning = id === 16, party = id >= 8 && id !== 16;
      S.paneOk.visible = !windowBroken(id, t); S.paneBroken.visible = !S.paneOk.visible;
      const hr = clockAt(id, t); S.clock.h.rotation.z = -((hr % 12) / 12) * Math.PI * 2; S.clock.m.rotation.z = -(hr % 1) * Math.PI * 2;
      S.flames.forEach((m, i) => { m.scale.set(1 + 0.15 * Math.sin(t * 17 + i), 1 + 0.35 * Math.sin(t * 11 + i * 2.3) + 0.15 * Math.sin(t * 23 + i), 1); m.visible = !morning; });
      S.tableJugs.visible = party; S.wreck.visible = morning;
      // the bowl: on the table; tipped on its side by morning
      const bw = S.bowl; if (morning) { bw.position.set(0.45, TABLE_Y + 0.3, 0.1); bw.rotation.set(0, 0.4, -1.75); } else { bw.position.set(0, BOWL_Y, 0); bw.rotation.set(0, 0, 0); }
      (bw.userData.surface as THREE.Mesh).visible = !morning;
      // chairs: knocked over in the riot and the morning after
      S.chairs.children.forEach((c, i) => { const [x, z, ry] = c.userData.home as number[]; const over = id >= 10 && id <= 16 && i % 2 === 0; c.position.set(x + (over ? 0.3 : 0), over ? 0.22 : 0, z); c.rotation.set(over ? -Math.PI / 2 : 0, ry, 0); });
    }
    if (setName === "river") {
      const night = light === "night"; this.moon.visible = this.stars.visible = night;
      const bp = boatPose(id, t); this.boat.visible = bp.on; this.boat.position.set(bp.x, 0.04 * Math.sin(t * 1.7), bp.z); this.boat.rotation.set(0.02 * Math.sin(t * 1.3), bp.yaw, 0.015 * Math.sin(t * 1.1), "YXZ");
      for (const o of this.oars) { const { i, s: sd } = o.userData as { i: number; s: number }; const a = id === 5 ? oarAngles(bp.row, i) : { sweep: 0.25, lift: 0.35 }; o.rotation.set(sd * -(a.lift + 0.3), sd * a.sweep, 0, "YXZ"); }
      this.boatJugs.visible = id === 6;
      ((this.river.material as THREE.ShaderMaterial).uniforms.uvT.value as THREE.Vector4).set((EAST_X - WEST_X + 6) / 26, 840 / 26, t * 0.004, t * 0.012);
    }
    if (setName === "court") {
      const bn = banner(t), show = id === 15 && bn.up > 0.01 && bn.drop < 1.4; this.bannerG.visible = show;
      if (show) { const [a, b2] = P.bannerMen, cz = (a[2] + b2[2]) / 2 - CT_DOOR_Z * 0 - (SHOTS[0] ? 0 : 0), d = bn.drop, fall = Math.min(1, d / 0.55);
        const y = 1.55 + 0.95 * bn.up - 2.4 * fall * fall, tip = 1.35 * fall;
        this.bannerG.position.set(a[0] - 1400 + 0.12 - 0.2 * fall, Math.max(0.05, y), cz - 0); this.bannerG.rotation.set(0, -Math.PI / 2, 0); this.bannerG.rotateX(-tip); }
    }
    for (const [i, m] of S.lamps.entries()) m.scale.setScalar(1 + 0.08 * Math.sin(t * 13 + i * 2));
    void smooth; void clamp01; void CT_X1;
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
    WATER_U.uSun.value.copy(sunDir); WATER_U.uSunCol.value.set(L.sunCol); untone(K.sky.c[1], WATER_U.uSky.value);
    WATER_U.uLit.value.set(...L.lit).multiplyScalar(0.62); WATER_U.uShade.value.set(...L.shade).multiplyScalar(1.3);
    if (s.light === "night") WATER_U.uSunCol.value.setRGB(0.9, 1.0, 1.3);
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
    let nj = 0, nc = 0;
    for (const h of st.held) { const chair = h.kind === "chair", list = chair ? this.chairs : this.jugs, i = chair ? nc++ : nj++;
      while (list.length <= i) { const c = (chair ? this.chairProto : this.jugProto).clone(); this.root.add(c); list.push(c); }
      const o = list[i]; o.visible = true; o.position.set(...h.pos); o.quaternion.set(...h.q); o.scale.setScalar(h.s); }
    for (let i = nj; i < this.jugs.length; i++) this.jugs[i].visible = false;
    for (let i = nc; i < this.chairs.length; i++) this.chairs[i].visible = false;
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
