// The whole of "The Worker Who Cut a Dam Into Three" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
// Story props posed in update(): the river / torrent / flood (water.ts), the giant plug and the three pieces (plug.ts), the two gap
// lips falling in, the PLEASE SUBSCRIBE banner (raised, then torn off by a gust), the storm door, Shen Kuo's scroll, the drowned hamlet's water.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Kit, V } from "./build";
import { ctex, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { Pen } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, storyT, giantAt, pieceY, GIANT_HOME, CUT_MARKS, HOOK_MARK, GIANT_LEN, PIECE_LEN, STACK_Z, T_THREE4, T_HOLE, bannerAt, P, doorAt, T_WROTE, T_NAME, smooth, clamp01, at } from "./story";
import { Water, WATER_U, waterMat, pondHD, setT } from "./water";
import { Plug } from "./plug";
import { LINE_T } from "./timing";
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 128, el: 34 }, 2: { az: 125, el: 40 }, 3: { az: 120, el: 34 }, 4: { az: 130, el: 34 }, 5: { az: 120, el: 34 }, 7: { az: 120, el: 34 }, 8: { az: 120, el: 38 },
  10: { az: 125, el: 36 }, 11: { az: 125, el: 36 }, 12: { az: 125, el: 36 }, 13: { az: 110, el: 30 }, 14: { az: 125, el: 36 }, 15: { az: 150, el: 30 }, 16: { az: 150, el: 40 }, 17: { az: 145, el: 11 } };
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
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private sets: Sets;
  private water = new Water();
  private giant = new Plug(GIANT_LEN, 7, [...CUT_MARKS, HOOK_MARK].map((x) => x - GIANT_HOME[0]));
  private pieces = [new Plug(PIECE_LEN, 21), new Plug(PIECE_LEN, 33), new Plug(PIECE_LEN, 45)];
  private banner = new THREE.Group(); private cloth!: THREE.Mesh; private poles: THREE.Mesh[] = [];
  private farmWater!: THREE.Mesh; private farmMap!: THREE.Texture; private debris: THREE.Group[] = [];
  private scrollU = -1; private board!: THREE.Mesh; private bCv!: HTMLCanvasElement; private bTex!: THREE.CanvasTexture; private bKey = "";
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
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
    { this.bCv = document.createElement("canvas"); this.bCv.width = 1024; this.bCv.height = 640; this.bTex = new THREE.CanvasTexture(this.bCv); this.bTex.colorSpace = THREE.SRGBColorSpace;
      this.board = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.62), new THREE.MeshBasicMaterial({ map: this.bTex }) /* unlit: the chalkboard stays green under the study light */); this.board.position.set(0.05, 1.75, -2.55); this.sets.groups.study.add(this.board);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.82, 0.06), twoTone(new THREE.MeshLambertMaterial({ color: "#5a3a24" }))); fr.position.set(0.05, 1.75, -2.6); this.sets.groups.study.add(fr); this.board.userData.fr = fr; }
    const D = this.sets.groups.dyke;
    D.add(this.water.root, this.giant.root, ...this.pieces.map((p) => p.root), this.banner);
    for (const pc of this.pieces) for (const m of [pc.root]) m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // the PLEASE SUBSCRIBE banner: red cloth on two bamboo poles, painted letters
    {
      const tex = ctex("subscribeBanner", 1024, 300, (g) => {
        g.fillStyle = "#c8262a"; g.fillRect(0, 0, 1024, 300);
        g.fillStyle = "#8a1418"; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 6, 300);
        g.strokeStyle = "#f3c545"; g.lineWidth = 14; g.strokeRect(14, 14, 996, 272);
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        for (const [txt, y, sz] of [["PLEASE", 96, 108], ["SUBSCRIBE", 214, 132]] as [string, number, number][]) {
          g.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; g.lineWidth = 18; g.strokeStyle = "#241726"; g.strokeText(txt, 512, y); g.fillStyle = "#fff6d8"; g.fillText(txt, 512, y);
        }
      });
      const cg = new THREE.PlaneGeometry(4.0, 1.25, 16, 4);
      this.cloth = new THREE.Mesh(cg, twoTone(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
      this.cloth.userData.base = Float32Array.from(cg.attributes.position.array as Float32Array);
      this.banner.add(this.cloth);
      for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 3.4, 8), twoTone(new THREE.MeshLambertMaterial({ color: "#a8a856" }))); this.banner.add(m); this.poles.push(m); }
      this.banner.visible = false;
    }
    // the drowned hamlet's flood: moving muddy water, floating baskets and straw
    {
      this.farmMap = pondHD().clone(); this.farmMap.wrapS = this.farmMap.wrapT = THREE.RepeatWrapping; this.farmMap.repeat.set(400 / 22, 400 / 22); this.farmMap.needsUpdate = true;
      const fg = new THREE.PlaneGeometry(400, 400); fg.rotateX(-Math.PI / 2);
      this.farmWater = new THREE.Mesh(fg, waterMat(this.farmMap, 1.1, 1.4)); this.farmWater.position.set(0, -0.25, 0); this.farmWater.receiveShadow = true;
      this.sets.groups.farm.add(this.farmWater);
      const wv = twoTone(new THREE.MeshLambertMaterial({ color: "#c49a5a" })), st = twoTone(new THREE.MeshLambertMaterial({ color: "#d8b868" }));
      for (let i = 0; i < 5; i++) { const g = new THREE.Group(); const m = i % 2 ? new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.45, 12), wv) : new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 8).rotateZ(Math.PI / 2), st); g.add(m); this.sets.groups.farm.add(g); this.debris.push(g); }
    }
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
  private story(id: number, f: number, t: number, setName: SetName, cam: THREE.PerspectiveCamera) {
    const dyke = setName === "dyke", T = storyT(id, t);
    // water
    this.water.root.visible = dyke; if (dyke) this.water.update(id, f);
    // the giant plug: on the crest until line 6, rolled in and carried off (lines 6-7, replayed in line 12), gone after
    const gShown = dyke && (id <= 8 || id === 13);
    this.giant.root.visible = gShown;
    if (gShown) {
      const g = giantAt(T); this.giant.root.position.set(...g.p); this.giant.root.rotation.set(g.pitch, g.yaw, 0); this.giant.body.rotation.x = g.roll;
      this.giant.root.visible = g.p[0] < 520;
      this.giant.marks(id === 1 || id >= 6 ? 1 : id === 5 ? (t < T_THREE4 - 0.05 ? 0 : 1 + 0.25 * Math.max(0, 1 - (t - T_THREE4) * 4)) : 0, id === 1 ? 99 : CUT_MARKS.length);
    }
    // the three pieces
    this.pieces.forEach((pc, i) => { const y = dyke ? pieceY(id, i, T) : null; pc.root.visible = y !== null;
      if (y !== null) { pc.root.position.set(0, y, STACK_Z + (i === 1 ? 0.12 : i === 2 ? -0.1 : 0)); pc.root.rotation.set(0, (i - 1) * 0.015, 0.012 * Math.sin(t * 2 + i) * (y > 0.5 ? 1 : 0)); pc.body.rotation.x = i * 1.7; } });
    // the gap lips (|x| 10..12.5) slump into the torrent on "bigger"
    for (const lg of this.sets.lips) {
      const s = lg.userData.s as number, u = id < 8 || id === 13 ? 0 : id > 8 ? 1 : smooth((t - T_HOLE - 0.1) / 0.75);
      lg.visible = dyke && u < 0.98;
      const px = s * 7.5, py = -6, m = new THREE.Matrix4().makeTranslation(px, py - 2.5 * u * u, 0).multiply(new THREE.Matrix4().makeRotationZ(s * 0.9 * u * u)).multiply(new THREE.Matrix4().makeTranslation(-px, -py, 0));
      lg.matrixAutoUpdate = false; lg.matrix.copy(m); lg.matrixWorldNeedsUpdate = true;
    }
    // the PLEASE SUBSCRIBE banner across the east shoulder (lines 10-11): raised for the silent hold, then the gust takes it
    {
      const B = bannerAt(t), show = dyke && (id === 11 || id === 12) && B.up > 0.01 && B.fly < 2.4;
      this.banner.visible = show;
      if (show) {
        const [a, b] = P.ban, x0 = a[0] + 0.45, x1 = b[0] - 0.45, cx = (x0 + x1) / 2, z = a[2] - 0.15, lift = -1.6 * (1 - B.up);
        const fl = B.fly, pos = this.cloth.geometry.attributes.position as THREE.BufferAttribute, base = this.cloth.userData.base as Float32Array;
        for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = (x + 2) / 4;
          const wave = (0.08 + 0.9 * Math.min(1, fl)) * Math.sin(u * 7 - t * (6 + 6 * Math.min(1, fl)) + y) * (fl > 0 ? 1 : Math.sin(u * Math.PI));
          pos.setXYZ(i, x * (1 - 0.15 * Math.min(1, fl)), y + (fl > 0 ? 0.3 * Math.sin(u * 5 + t * 9) * Math.min(1, fl) : 0), wave * 0.25); }
        pos.needsUpdate = true; this.cloth.geometry.computeVertexNormals();
        this.cloth.position.set(cx + 2.5 * fl * fl, 2.55 + lift + 4.2 * fl * fl + 1.2 * fl, z - 3.5 * fl * fl);
        this.cloth.rotation.set(0.6 * fl, 0.0, -0.5 * Math.sin(fl * 3) * Math.min(1, fl));
        this.poles.forEach((m, j) => { const px = j ? x1 : x0, fall = clamp01(fl / 0.7), ang = (j ? -1 : 1) * 1.35 * fall * fall;
          m.position.set(px + (j ? -1 : 1) * 1.4 * Math.sin(ang) * (j ? -1 : 1), 1.7 * Math.cos(ang) + lift * (1 - fall), z); m.rotation.set(0, 0, ang); });
      }
    }
    // storm door + study scroll + hamlet water
    this.sets.door.rotation.y = -doorAt(t) * 1.25;
    this.board.visible = setName === "study" && (id === 13 || id === 14); if (this.board.visible) this.drawBoard(id, t);
    if (setName === "study") this.scroll(id === 16 ? clamp01((t - T_WROTE + 0.1) / (T_NAME + 0.3 - T_WROTE)) : 1);
    if (setName === "farm") { this.farmMap.offset.set(-t * 0.9 / 22, 0); setT(this.farmWater.material as THREE.Material, this.farmMap);
      this.debris.forEach((g, i) => { const x = -14 + ((t * 0.9 + i * 7) % 30), z = -2 - i * 2.4; g.position.set(...at("farm", x, -0.25 + 0.05 * Math.sin(t * 2 + i), z).map((v, k) => v - [900, 0, 0][k]) as [number, number, number]); g.rotation.set(0.1 * Math.sin(t + i), t * 0.4 + i, 0.08 * Math.cos(t * 1.3 + i)); }); }
    for (const [i, m] of this.sets.lamps.entries()) { const mt = m.material as THREE.MeshLambertMaterial; if (mt.emissiveIntensity !== undefined) mt.emissiveIntensity = 1.2 + 0.15 * Math.sin(t * 5 + i); m.scale.y = (m.userData.sy ?? (m.userData.sy = m.scale.y)) * (1 + 0.08 * Math.sin(t * 13 + i * 2)); }
    void cam;
  }
  /** Gao's chalk cross-section: line 12 the long plug floating on the whole river; line 13 short pieces stacking, the flow arrows shrinking */
  private drawBoard(id: number, t: number) {
    const u = id === 13 ? clamp01((t - 44.7) / 2.4) : clamp01((t - 47.3) / 2.2), key = `${id}|${Math.round(u * 24)}`; (this.board.userData.fr as THREE.Mesh).visible = true;
    if (key === this.bKey) return; this.bKey = key; const g = this.bCv.getContext("2d")!, uq = Math.round(u * 24) / 24;
    g.fillStyle = "#2f4a3a"; g.fillRect(0, 0, 1024, 640); g.strokeStyle = "#f2efe4"; g.fillStyle = "#f2efe4"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round";
    g.beginPath(); g.moveTo(40, 520); g.lineTo(380, 520); g.lineTo(420, 600); g.lineTo(620, 600); g.lineTo(660, 520); g.lineTo(990, 520); g.stroke(); // the bank and the notch
    g.font = "900 52px 'Arial Black', Arial"; g.textAlign = "center";
    const arrow = (x: number, y: number, len: number, w: number) => { if (len < 8) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke(); g.beginPath(); g.moveTo(x + len + w * 1.6, y); g.lineTo(x + len - w, y - w * 1.4); g.lineTo(x + len - w, y + w * 1.4); g.closePath(); g.fill(); };
    const plug = (x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); for (let k = -w + 30; k < w; k += 40) { g.beginPath(); g.moveTo(x + k, y - h); g.lineTo(x + k, y + h); g.stroke(); } g.fillStyle = "#f2efe4"; };
    if (id === 13) {
      for (let i = 0; i < 4; i++) arrow(60, 300 + i * 55, 300 * Math.min(1, uq * 2), 10);
      const lift = 120 * clamp01(uq * 2 - 0.8); plug(560, 470 - lift, 380, 46, "#d9a640");
      if (uq > 0.6) { g.fillText("WHOLE RIVER", 360, 260); g.fillText("FLOATS", 740, 360 - lift); g.beginPath(); g.moveTo(800, 400 - lift); g.lineTo(800, 330 - lift - 40); g.stroke(); }
    } else {
      const n = Math.min(3, Math.floor(uq * 3.6));
      for (let i = 0; i < n; i++) plug(520, 560 - i * 62, 90, 30, "#d9a640");
      const flow = [1, 0.55, 0.12, 0][n];
      for (let i = 0; i < 3; i++) if (flow > 0) arrow(80, 380 + i * 55, 300 * flow, 4 + 10 * flow);
      g.fillText(["", "HALF", "TRICKLE", "SHUT"][n], 520, 300);
    }
    this.bTex.needsUpdate = true;
  }
  /** Shen Kuo's scroll: his notes, and the worker's name 高超 brushed in column by column (u = 0..1) */
  private scroll(u: number) {
    const uq = Math.round(u * 40) / 40; if (uq === this.scrollU) return; this.scrollU = uq;
    const { cv, tex } = this.sets.scroll, g = cv.getContext("2d")!;
    g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, 768, 432);
    g.fillStyle = "#1a1414"; const r = (i: number) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
    for (let c = 0; c < 7; c++) for (let k = 0; k < 9; k++) { const x = 160 - c * 22 + 520, y = 28 + k * 40; if (x > 720 || x < 560) continue; g.save(); g.translate(x, y); g.rotate((r(c * 9 + k) - 0.5) * 1.4); g.fillRect(-8, -2, 12 + r(k + c) * 6, 4); g.restore(); }
    for (let c = 0; c < 5; c++) for (let k = 0; k < 9; k++) { const x = 120 - c * 22, y = 28 + k * 40; g.save(); g.translate(x, y); g.rotate((r(c * 7 + k + 50) - 0.5) * 1.4); g.fillRect(-8, -2, 12 + r(k + c + 9) * 6, 4); g.restore(); }
    g.font = "900 150px 'Songti SC','STSong','PingFang SC',serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [ch, i] of [["高", 0], ["超", 1]] as [string, number][]) { const v = clamp01(uq * 2 - i); if (v <= 0) continue;
      g.save(); g.beginPath(); g.rect(300, 20 + i * 200, 200, 190 * v); g.clip(); g.fillStyle = "#141010"; g.fillText(ch, 400, 115 + i * 200); g.restore(); }
    tex.needsUpdate = true;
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
    this.story(id, f, t, setName, cam);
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
