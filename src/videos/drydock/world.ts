// The whole of "The Boat That Sat on Beams in the Air" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).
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
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { SET_AT, FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName, smooth, clamp01, storyT, digY, postsK, gateK, pitLevel, boatPose, repairK, roofK, pumpOn, pumpTravel, plankAt, bathLevel, plugOut, toyY,
  ROWS, FLOOR_Y, GROUND_Y, LAKE_Y, PIT_Z, MOOR_X, TUB_R, HAND_Y, P, A, F_HOOK_C } from "./story";
import { DockWater, WATER_U, waterMat, lakeHD, setT, wetTop } from "./water";
import { Boat } from "./boat";
import { ChainPump } from "./pump";
import { PUMPS } from "./cast";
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 5: { az: 150, el: 40 }, 6: { az: 150, el: 40 }, 15: { az: 145, el: 40 }, 3: { az: 160, el: 70 }, 13: { az: 150, el: 68 }, 1: { az: 120, el: 62 } };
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
  private water = new DockWater();
  private boat = new Boat(); private fleet: THREE.Object3D[] = []; private underBoat!: THREE.Object3D; private toy!: THREE.Object3D;
  private pumps: ChainPump[] = [];
  private plank = new THREE.Group(); private skiff = new THREE.Group();
  private bathWater!: THREE.Mesh; private plug!: THREE.Mesh; private arm = new THREE.Group();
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
    const D = this.sets.groups.dock;
    D.add(this.water.root, this.boat.root);
    // the rest of the fleet on the lake (clones share the geometry; no new planks)
    for (const [x, z, yaw] of [[-112, -34, 0.5], [-128, 58, -0.7]] as [number, number, number][]) { const c = this.boat.root.clone(); c.position.set(x, LAKE_Y - 1.6, z); c.rotation.y = yaw; D.add(c); this.fleet.push(c); }
    // the three treadle chain pumps on the north wall (foot on the pit floor, top over the rim), flumes to the lake
    for (const x0 of [-12, 0, 12]) { const pm = new ChainPump([x0 + 8.2, FLOOR_Y + 0.18, PIT_Z - 0.62], [x0, GROUND_Y + 0.45, PIT_Z - 0.62], GROUND_Y, [-30.5, GROUND_Y, PIT_Z + 1.6 + 2.2]); D.add(pm.root); this.pumps.push(pm);
      PUMPS.push({ crew: pm.crew, outlet: pm.outlet, chute: pm.chute }); }
    // the PLEASE SUBSCRIBE plank: a long new hull plank, freshly painted
    { const tex = ctex("subscribePlank", 1024, 256, (g) => {
        g.fillStyle = "#e6c48a"; g.fillRect(0, 0, 1024, 256);
        for (let k = 0; k < 40; k++) { g.strokeStyle = "rgba(170,120,70,.4)"; g.lineWidth = 2; const y = (k * 37) % 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(340, y + 6, 680, y - 6, 1024, y); g.stroke(); }
        g.fillStyle = "#c8262a"; g.fillRect(24, 22, 976, 212); g.strokeStyle = "#f3c545"; g.lineWidth = 10; g.strokeRect(36, 34, 952, 188);
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        for (const [txt, y, sz] of [["PLEASE", 82, 70], ["SUBSCRIBE", 166, 92]] as [string, number, number][]) { g.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; g.lineWidth = 14; g.strokeStyle = "#241726"; g.strokeText(txt, 512, y); g.fillStyle = "#fff6d8"; g.fillText(txt, 512, y); }
      });
      const wood = twoTone(new THREE.MeshLambertMaterial({ color: "#d8b070" }));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), twoTone(new THREE.MeshLambertMaterial({ map: tex }))); face.position.z = 0.051;
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.12, 0.1), wood);
      this.plank.add(body, face); this.plank.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); this.plank.visible = false; D.add(this.plank); }
    // the carpenter's skiff beside the moored boat
    { const b = new THREE.Group(), wm = twoTone(new THREE.MeshLambertMaterial({ color: "#8a6040" })), wd = twoTone(new THREE.MeshLambertMaterial({ color: "#5a3a24" }));
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 4.4, 14, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), wm); hull.scale.set(1, 0.55, 1); hull.material.side = THREE.DoubleSide; b.add(hull);
      for (const x of [-1.2, 0, 1.2]) { const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 1.3), wd); s2.position.set(x, -0.02, 0); b.add(s2); }
      const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 6), wd); oar.position.set(-1.6, 0.2, 0.6); oar.rotation.set(0.3, 0, 1.2); b.add(oar);
      b.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      b.position.set(P.skiff[0], LAKE_Y + 0.12, P.skiff[2]); b.rotation.y = 0.1; D.add(b); this.skiff = b; }
    // under the lake: a boat hull from below
    { this.underBoat = this.boat.root.clone(); this.underBoat.position.set(0, LAKE_Y - 1.6, 0); this.sets.groups.under.add(this.underBoat); }
    // the bath: water disc, the toy dragon boat (1:64), the plug, your forearm and hand coming in over the rim
    { const B = this.sets.groups.bath, tub = this.sets.tub;
      const lm = lakeHD().clone(); lm.wrapS = lm.wrapT = THREE.RepeatWrapping; lm.repeat.set(2, 2); lm.needsUpdate = true;
      this.bathWater = new THREE.Mesh(new THREE.CircleGeometry(TUB_R - 0.03, 48).rotateX(-Math.PI / 2), waterMat(lm, 0.9, 1.4, THREE.FrontSide, 0.62)); this.bathWater.renderOrder = 3; tub.add(this.bathWater);
      this.toy = this.boat.root.clone(); this.toy.scale.setScalar(1 / 64); tub.add(this.toy);
      this.plug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.08, 14), twoTone(new THREE.MeshLambertMaterial({ color: "#6a4428" }))); tub.add(this.plug);
      const sleeve = twoTone(new THREE.MeshLambertMaterial({ color: "#3e5a8e" })), skin = twoTone(new THREE.MeshLambertMaterial({ color: "#c8803e" }));
      const hand = new THREE.Vector3(0.02, HAND_Y - 0.035, 0.0), wrist = new THREE.Vector3(0.1, HAND_Y, 0.3), rim = new THREE.Vector3(0.2, 0.7, TUB_R + 0.05), elbow = new THREE.Vector3(0.32, 0.86, 1.05);
      const seg = (a: THREE.Vector3, b2: THREE.Vector3, r: number, m: THREE.Material, r2 = r) => { const d = new THREE.Vector3().subVectors(b2, a), L = d.length(), g = new THREE.CylinderGeometry(r2, r, L, 14); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); const mm = new THREE.Mesh(g, m); this.arm.add(mm); };
      seg(rim, wrist, 0.05, skin, 0.042); seg(elbow, rim, 0.075, sleeve, 0.07); seg(new THREE.Vector3(0.38, 1.0, 1.6), elbow, 0.08, sleeve, 0.076);
      { const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 18), sleeve); cuff.position.copy(rim).lerp(elbow, 0.02); cuff.lookAt(elbow); this.arm.add(cuff); }
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), skin); palm.scale.set(1.0, 0.38, 1.25); palm.position.copy(hand).add(new THREE.Vector3(0.02, 0, 0.12)); this.arm.add(palm);
      seg(new THREE.Vector3(hand.x + 0.04, hand.y, hand.z + 0.2), wrist, 0.035, skin, 0.04);
      for (let i = 0; i < 4; i++) { const x = hand.x - 0.03 + i * 0.026, z0 = hand.z + 0.06; seg(new THREE.Vector3(x, hand.y + 0.004, z0), new THREE.Vector3(x - 0.004, hand.y + 0.016, z0 - 0.09 + Math.abs(i - 1.5) * 0.012), 0.012, skin, 0.011); }
      seg(new THREE.Vector3(hand.x + 0.07, hand.y, hand.z + 0.13), new THREE.Vector3(hand.x + 0.1, hand.y + 0.03, hand.z + 0.05), 0.014, skin, 0.012);
      this.arm.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      tub.add(this.arm); void B; }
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
  private story(id: number, f: number, t: number, setName: SetName) {
    const dock = setName === "dock", T = storyT(id, t); void T;
    // water: lake, pit level, foam, wet stains, the gate torrent
    this.water.root.visible = dock; if (dock) this.water.update(id, f);
    const lvl = pitLevel(id, t), wt = wetTop(id, t);
    // the earth still to dig
    const dy = digY(id, t), fill = this.sets.fill; fill.visible = dock && dy !== null && dy > FLOOR_Y + 0.05;
    if (fill.visible) { fill.position.set(0, dy!, 0); fill.scale.set(1, dy! - FLOOR_Y, 1); }
    // posts rise row by row (lowered in from above), then the beams drop on
    const pk = postsK(id, t);
    this.sets.rows.forEach((r, i) => { const n = ROWS.length, up = clamp01(pk * n * 1.0 - i), bk = clamp01((pk - 1) * n * 1.15 - i);
      r.posts.visible = dock && up > 0; r.posts.position.y = 5.5 * (1 - smooth(up)) ** 2;
      r.beam.visible = dock && bk > 0; r.beam.position.y = 4.0 * (1 - bk) ** 2; });
    this.sets.girts.visible = dock && pk >= 1.6;
    // the sluice planks
    this.sets.gate.position.y = 3.15 * gateK(id, t);
    // puddles on the drained floor
    this.sets.puddles.visible = dock && wt !== null && lvl < FLOOR_Y + 0.06;
    // the boat (on the lake or in the dock) and its new planks
    const bp = boatPose(id, t);
    this.boat.root.visible = dock;
    this.boat.root.position.set(bp.x, bp.y, bp.z); this.boat.root.rotation.set(bp.roll, bp.yaw, bp.pitch, "YXZ");
    this.boat.planks(repairK(id, t));
    for (const [i, c] of this.fleet.entries()) { c.position.y = LAKE_Y - 1.6 + 0.04 * Math.sin(t * 1.2 + i); c.rotation.z = 0.01 * Math.sin(t * 0.8 + i * 2); }
    // the skiff bobs
    this.skiff.position.y = LAKE_Y + 0.12 + 0.03 * Math.sin(t * 2.1); this.skiff.rotation.z = 0.03 * Math.sin(t * 1.7);
    // pumps
    const on = pumpOn(id, t), trav = on > 0 ? pumpTravel(id, f) : 0;
    for (const pm of this.pumps) pm.update(trav, on, lvl > FLOOR_Y + 0.25, t);
    // the PLEASE SUBSCRIBE plank: two carpenters lift it over their heads on the south rim for the hold, then let it slide into the pit
    { const pk2 = plankAt(t), show = dock && id === 12 && pk2.up > 0.01 && pk2.drop < 1.2; this.plank.visible = show;
      if (show) { const [a, b2] = P.plankMen, cx = (a[0] + b2[0]) / 2, z = a[2] + 0.18, y0 = GROUND_Y + 1.3 + 1.2 * pk2.up, d = pk2.drop;
        // let go: it tips forward over the rim, slides and drops into the pit
        const tip = clamp01(d / 0.25), fall = Math.max(0, d - 0.18);
        this.plank.position.set(cx, y0 - 0.6 * tip - 4.9 * fall * fall, z + 0.9 * tip + 1.2 * fall); this.plank.rotation.set(-0.15 - 1.1 * tip - 1.5 * fall, Math.PI, 0.04 * Math.sin(t * 3) * (1 - tip)); } }
    // the garage roof: columns rise, then the roof comes down onto them
    { const rk = roofK(id, t), cu = clamp01(rk / 0.45), tu = clamp01((rk - 0.45) / 0.55);
      this.sets.roof.cols.visible = dock && rk > 0; this.sets.roof.cols.scale.y = Math.max(0.01, smooth(cu));
      this.sets.roof.top.visible = dock && tu > 0; this.sets.roof.top.position.y = 9 * (1 - smooth(tu)); }
    // under the lake: the hull floats overhead
    if (setName === "under") { this.underBoat.position.y = LAKE_Y - 1.6 + 0.03 * Math.sin(t * 1.3); this.underBoat.rotation.z = 0.008 * Math.sin(t); }
    // the bath
    if (setName === "bath") {
      const lv = bathLevel(t); this.bathWater.position.y = lv; this.bathWater.visible = lv > 0.07;
      const ty = toyY(t); this.toy.position.set(0.0, ty, 0.07); this.toy.rotation.set(0.02 * Math.sin(t * 2), 0.5 + 0.05 * Math.sin(t * 0.7), ty > HAND_Y + 0.005 ? 0.03 * Math.sin(t * 1.6) : 0.02);
      const u = plugOut(t); this.plug.position.set(0, 0.07 + u * (Math.max(0, lv - 0.04) + 0.35), 0);
      ((this.bathWater.material as THREE.ShaderMaterial).uniforms.uvT.value as THREE.Vector4).set(2, 2, t * 0.02, u > 0.5 ? t * 0.1 : 0);
    }
    for (const [i, m] of this.sets.lamps.entries()) { const mt = m.material as THREE.MeshLambertMaterial; if (mt.emissiveIntensity !== undefined) mt.emissiveIntensity = 1.1 + 0.15 * Math.sin(t * 5 + i); m.scale.y = (m.userData.sy ?? (m.userData.sy = m.scale.y)) * (1 + 0.08 * Math.sin(t * 13 + i * 2)); }
    void MOOR_X; void A; void F_HOOK_C; void setT;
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
    if (setName === "under") { untone("#7cc4bc", this.fog.color); this.fog.near = 0; this.fog.far = 30; }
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
    this.story(id, f, t, setName);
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
