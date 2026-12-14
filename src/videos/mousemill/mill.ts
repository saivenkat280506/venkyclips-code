// Hatton's mouse mill (the hero prop, after the 1886 description: a small box with a treadmill wheel the mouse runs in, the
// wheel turning a spool that winds thread). Real size: wheel radius 0.12 m, axis along local z, front of the mill = +z.
// Also the mouse itself, drawn as a side-profile card (canvas, 600 x 1000 design, feet at y 975, facing right) and the
// PLEASE SUBSCRIBE board (a little painted sign on a post, a set prop the mouse holds up during the 1 s hold).
import * as THREE from "three";
import { Batch, boxGeo, V } from "./build";
import { ctex, jit } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { K } from "./rig";

const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const woodHD = (key: string, col: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 70; k++) { g.fillStyle = jit(r, col, 0.1, 4, 0.1); g.fillRect(0, r() * 256, 256, 1 + r() * 3); }
});
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8) => {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
};

export const WHEEL_R = 0.15, WHEEL_Y = 0.19; // wheel centre above the mill base
const MAT = () => ({
  wood: lamb({ map: woodHD("millWood", "#b07a44") }), dark: lamb({ map: woodHD("millDark", "#6a4226") }),
  brass: twoTone(new THREE.MeshPhongMaterial({ color: "#d9a441", shininess: 60 })), thread: lamb({ color: "#f6f0e0" }),
  spool: lamb({ color: "#c9965a" }), cone: lamb({ color: "#e8e0cc" }),
});
let M: ReturnType<typeof MAT> | null = null;

/** one mill: base, two side frames, the wheel (rungs between two rims), axle, the spool on the front axle end, a cone of
 *  raw thread on the left and the thread running from it through a brass eye onto the spool. Origin = centre of the base. */
export class Mill {
  root = new THREE.Group(); wheel = new THREE.Group(); spool = new THREE.Group(); private wound: THREE.Mesh; private thread: THREE.Mesh;
  constructor(opts: { thread?: boolean } = {}) {
    M = M ?? MAT();
    const b = new Batch();
    b.add(boxGeo(V(-0.23, 0, -0.13), V(0.23, 0.025, 0.13)), M.dark);
    { const z = -0.075; // one back frame only: the front stays open so the mouse is seen (axle cantilevered)
      b.add(boxGeo(V(-0.018, 0.025, z - 0.01), V(0.018, WHEEL_Y + 0.02, z + 0.01)), M.wood);
      b.add(rod(V(-0.17, 0.025, z), V(0, WHEEL_Y, z), 0.008), M.wood); b.add(rod(V(0.17, 0.025, z), V(0, WHEEL_Y, z), 0.008), M.wood);
    }
    b.add(boxGeo(V(-0.19, 0.025, -0.12), V(-0.17, 0.3, -0.1)), M.dark);           // back post with the eye
    b.add(boxGeo(V(0.17, 0.025, -0.12), V(0.19, 0.3, -0.1)), M.dark);
    b.add(boxGeo(V(-0.19, 0.29, -0.12), V(0.19, 0.31, -0.1)), M.dark);            // top bar
    b.build(this.root);
    // wheel
    const w = new Batch();
    for (const z of [-0.04, 0.04]) { const t = new THREE.TorusGeometry(WHEEL_R, 0.007, 6, 40); t.translate(0, 0, z); w.add(t, M.wood); }
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, x = Math.cos(a) * WHEEL_R, y = Math.sin(a) * WHEEL_R; w.add(rod(V(x, y, -0.04), V(x, y, 0.04), 0.0035, 5), M.wood); }
    for (const z of [-0.04]) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; w.add(rod(V(0, 0, z), V(Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, z), 0.004, 5), M.wood); }
    w.add(rod(V(0, 0, -0.09), V(0, 0, 0.13), 0.006), M.brass);
    w.build(this.wheel); this.wheel.position.set(0, WHEEL_Y, 0); this.root.add(this.wheel);
    // spool on the axle in front
    const s = new Batch();
    for (const z of [0, 0.04]) { const d = new THREE.CylinderGeometry(0.03, 0.03, 0.006, 20); d.rotateX(Math.PI / 2); d.translate(0, 0, z); s.add(d, M.spool); }
    const c = new THREE.CylinderGeometry(0.012, 0.012, 0.04, 12); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.02); s.add(c, M.spool);
    s.add(boxGeo(V(-0.003, 0.012, -0.002), V(0.003, 0.03, 0.042)), M.dark); // a mark so the turning shows
    s.build(this.spool);
    this.wound = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(1, 1, 0.034, 20); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.02); return g; })(), M.thread);
    this.spool.add(this.wound); this.spool.position.set(0, WHEEL_Y, 0.1); this.root.add(this.spool);
    // raw-thread cone + the running thread
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 16), M.cone); cone.position.set(-0.19, 0.07, 0.1); this.root.add(cone);
    this.thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 5), M.thread); this.root.add(this.thread);
    this.thread.visible = opts.thread !== false;
  }
  /** angle (rad) of wheel + spool, fill 0..1 of thread on the spool */
  set(angle: number, fill: number) {
    this.wheel.rotation.z = angle; this.spool.rotation.z = angle * 1.6;
    const r = 0.013 + 0.014 * fill; this.wound.scale.set(r, r, 1);
    // thread from the cone tip to the top of the spool (tangent)
    const a = V(-0.19, 0.115, 0.1), b = V(0, WHEEL_Y + r, 0.12), d = b.clone().sub(a), L = d.length();
    this.thread.position.copy(a).addScaledVector(d, 0.5); this.thread.scale.set(1, L, 1);
    this.thread.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
}

// ---------------- the PLEASE SUBSCRIBE board ----------------
const subTex = () => ctex("subscribeBoard", 512, 320, (g, r) => {
  g.fillStyle = "#f6ecd2"; g.fillRect(0, 0, 512, 320);
  for (let k = 0; k < 300; k++) { g.fillStyle = jit(r, "#efe2c0", 0.05, 3, 0.1); g.fillRect(r() * 512, r() * 320, 4, 4); }
  g.strokeStyle = "#6a4226"; g.lineWidth = 26; g.strokeRect(13, 13, 486, 294);
  g.textAlign = "center"; g.fillStyle = "#c42a24"; g.font = "900 78px 'Arial Black', Arial";
  g.fillText("PLEASE", 256, 132); g.fillText("SUBSCRIBE", 256, 230);
  g.fillStyle = "#241726"; g.beginPath(); g.moveTo(232, 252); g.lineTo(232, 292); g.lineTo(268, 272); g.closePath(); g.fill();
});
/** board 0.22 x 0.14 m on a 0.2 m post; origin = foot of the post */
export const makeBoard = () => {
  M = M ?? MAT();
  const root = new THREE.Group(), b = new Batch();
  b.add(boxGeo(V(-0.007, 0, -0.007), V(0.007, 0.21, 0.007)), M.dark);
  b.add(boxGeo(V(-0.118, 0.17, -0.012), V(0.118, 0.32, -0.004)), M.wood);
  b.build(root);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1375), new THREE.MeshBasicMaterial({ map: subTex(), fog: false }));
  face.position.set(0, 0.245, -0.003); face.layers.set(NOINK); root.add(face);
  return root;
};

// ---------------- the mouse (canvas card) ----------------
const P = (g: CanvasRenderingContext2D, d: string, f: string | null, w = 8, col = K) => {
  const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (w) { g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.strokeStyle = col; g.stroke(p); }
};
const E = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, f: string, w = 7, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = f; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = K; g.stroke(); }
};
const FUR = "#9c8c82", BELLY = "#e6d8cc", PINK = "#eea6a0";
export type MouseMode = "run" | "stand" | "sign" | "sit";
/** ph = run phase 0..7, tired = sweat drops + droopy eye */
export const drawMouse = (g: CanvasRenderingContext2D, mode: MouseMode, ph: number, tired = false) => {
  g.save();
  if (mode === "run") {
    const s = Math.sin((ph / 8) * Math.PI * 2), c = Math.cos((ph / 8) * Math.PI * 2), bob = 10 * Math.abs(s);
    P(g, `M150 ${880 - bob}C70 ${860 - bob} 40 ${930 + 20 * c} 0 ${900 + 30 * c}`, null, 12, PINK); P(g, `M150 ${880 - bob}C70 ${860 - bob} 40 ${930 + 20 * c} 0 ${900 + 30 * c}`, null, 3);
    for (const [x0, sg] of [[200, 1], [410, -1]] as [number, number][]) { // far legs first
      const dx = 46 * s * sg; P(g, `M${x0} ${900 - bob}L${x0 + dx * 0.6 - 10} 962`, null, 18, "#7a6a62"); E(g, x0 + dx * 0.6 - 4, 966, 20, 9, PINK, 5);
    }
    E(g, 290, 870 - bob, 160, 84, FUR, 9, -0.06); E(g, 300, 905 - bob, 110, 40, BELLY, 0, -0.06);
    E(g, 440, 830 - bob, 84, 64, FUR, 9, 0.25);
    P(g, `M500 ${812 - bob}Q560 ${838 - bob} 572 ${860 - bob}Q540 ${872 - bob} 488 ${872 - bob}Z`, FUR, 8); E(g, 572, 858 - bob, 13, 12, PINK, 5);
    E(g, 400, 770 - bob, 46, 54, FUR, 8, -0.3); E(g, 402, 774 - bob, 30, 36, PINK, 0, -0.3);
    E(g, 470, 816 - bob, tired ? 11 : 13, tired ? 7 : 14, "#141018", 0); E(g, 474, 811 - bob, 4, 4, "#ffffff", 0);
    if (tired) P(g, `M452 ${804 - bob}L490 ${800 - bob}`, null, 6);
    for (const dy of [-6, 6]) P(g, `M552 ${858 - bob + dy}L620 ${846 - bob + dy * 3}`, null, 3);
    for (const [x0, sg] of [[230, -1], [440, 1]] as [number, number][]) { // near legs
      const dx = 50 * s * sg; P(g, `M${x0} ${905 - bob}L${x0 + dx - 6} 965`, null, 20, FUR); P(g, `M${x0} ${905 - bob}L${x0 + dx - 6} 965`, null, 4); E(g, x0 + dx, 966, 22, 10, PINK, 5);
    }
    if (tired) for (const [x, y] of [[360, 760], [330, 730]]) P(g, `M${x} ${y - bob}Q${x - 14} ${y + 24 - bob} ${x} ${y + 30 - bob}Q${x + 14} ${y + 24 - bob} ${x} ${y - bob}Z`, "#9fd4ff", 4);
  } else {
    // upright, side-on, facing right; "sign": both paws up at x 430 (the post sits there in 3D)
    const up = mode === "sign";
    P(g, "M250 950C150 960 120 990 40 960", null, 12, PINK); P(g, "M250 950C150 960 120 990 40 960", null, 3);
    E(g, 300, 830, 92, 140, FUR, 9); E(g, 330, 850, 50, 100, BELLY, 0);
    E(g, 260, 960, 44, 16, PINK, 6); E(g, 350, 962, 44, 16, PINK, 6);
    E(g, 330, 650, 84, 70, FUR, 9, 0.15);
    P(g, "M390 630Q450 650 466 676Q430 690 380 690Z", FUR, 8); E(g, 466, 674, 13, 12, PINK, 5);
    E(g, 290, 590, 50, 58, FUR, 8, -0.2); E(g, 292, 594, 32, 38, PINK, 0, -0.2);
    E(g, 380, 636, 14, 15, "#141018", 0); E(g, 384, 630, 5, 5, "#ffffff", 0);
    for (const dy of [-6, 6]) P(g, `M446 ${674 + dy}L520 ${662 + dy * 3}`, null, 3);
    if (up) { P(g, "M330 760Q400 740 440 700", null, 22, FUR); P(g, "M330 760Q400 740 440 700", null, 4); E(g, 446, 696, 18, 16, PINK, 5);
      P(g, "M320 800Q400 800 440 760", null, 22, FUR); P(g, "M320 800Q400 800 440 760", null, 4); E(g, 446, 756, 18, 16, PINK, 5); }
    else { P(g, "M340 760Q390 800 380 840", null, 20, FUR); P(g, "M340 760Q390 800 380 840", null, 4); E(g, 382, 846, 16, 14, PINK, 5); }
  }
  g.restore();
};
/** design units -> metres for the mouse card: run mouse spans ~620 units, make it ~0.11 m nose to rump */
export const MOUSE_SCALE = 0.18 / (420 * 0.00216);
