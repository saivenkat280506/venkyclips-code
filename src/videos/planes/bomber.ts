// Procedural Boeing B-17 Flying Fortress, smooth geometry (lathe fuselage, lofted tapered wings, extruded rounded fin
// and tailplanes, lathe nacelles), painted HD textures (olive-drab top, grey-blue belly, panel lines, rivets, star
// insignia), black 3-blade props with yellow tips, taildragger gear. Bullet holes and chalk rings are decals on the
// NOINK layer, driven from one shared hole list (HOLES) that never touches an engine. The board in the ops room
// plots the same list (plan view), so "every pin lands right where his chalk went".
//
// Local frame: x across (span), y up, z forward (nose +z); origin on the fuselage axis at the main-gear station.
// The `body` group is pitched nose-up (taildragger sit) and lifted so the wheels touch y = 0 of the parent.
import * as THREE from "three";
import { ctex, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

type V3 = [number, number, number];
export const PITCH = THREE.MathUtils.degToRad(9);
export const AXIS_H = 2.75;
const Z_TAIL = -12.4, Z_NOSE = 9.6, Z_TIP = 10.75;
const OLIVE = "#5f6838", BELLY = "#93a1b4";

// ---------------- shape functions ----------------
const sstep = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** fuselage radius along z */
export const fusR = (z: number) => {
  if (z > 6.2) return 1.22 - 0.27 * ((z - 6.2) / (Z_NOSE - 6.2)) ** 1.6;
  if (z > -1.5) return 1.22;
  return 0.3 + 0.92 * sstep(Z_TAIL, -1.5, z) ** 0.75;
};
/** the tail sweeps up: axis offset along z */
export const fusY = (z: number) => 0.62 * (1 - sstep(Z_TAIL + 0.5, -2.0, z));

// wing: span x from root 1.0 to tip 15.8 (per side)
const X0 = 1.0, X1 = 15.8, DIH = Math.tan(THREE.MathUtils.degToRad(4.5));
const chordAt = (x: number) => {
  const c = 5.6 + (2.4 - 5.6) * ((x - X0) / (X1 - X0)), r = 1.3;
  return x > X1 - r ? c * Math.sqrt(Math.max(0.004, 1 - ((x - (X1 - r)) / r) ** 2)) * 0.75 + c * 0.25 * Math.max(0.02, 1 - (x - (X1 - r)) / r) : c;
};
const leAt = (x: number) => 1.95 - 0.14 * (x - X0) - (x > X1 - 1.3 ? 0.35 * ((x - (X1 - 1.3)) / 1.3) ** 2 : 0);
const wingY = (x: number) => -0.62 + (x - X0) * DIH;
const yt = (c: number) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
/** point on the wing surface: x span (abs), c chord 0 = LE .. 1 = TE, top/bottom */
export const wingPt = (x: number, c: number, top: boolean): V3 => {
  const ch = chordAt(x), t = (0.17 - 0.05 * ((x - X0) / (X1 - X0))) * ch;
  const y = wingY(x) + (top ? 1 : -0.55) * t * yt(c) + 0.02 * ch * Math.sin(Math.PI * c);
  return [x, y, leAt(x) - c * ch];
};
export const ENGINES: { x: number; zf: number }[] = [{ x: 4.1, zf: 4.55 }, { x: 8.2, zf: 3.85 }];
const nacY = (x: number) => wingY(x) + 0.12;

// ---------------- holes (shared with the board) ----------------
export type Part = "wingB" | "wingT" | "fus" | "fin" | "tail";
export type Hole = { part: Part; side: number; p: V3; n: V3; r: number; ring: number; k: number; plan: [number, number] };
const nearEngine = (x: number) => ENGINES.some((e) => Math.abs(Math.abs(x) - e.x) < 1.25);
const mkHoles = (): Hole[] => {
  const r = rng(1943), out: Hole[] = [];
  const add = (part: Part, side: number, p: V3, n: V3) => {
    const k = out.length;
    out.push({ part, side, p, n, r: 0.05 + 0.05 * r(), ring: 0.26 + 0.1 * r(), k, plan: [p[0], p[2]] });
  };
  // wings: underside and top, outboard and between the engines, never on a nacelle
  for (let i = 0; out.length < 34 && i < 400; i++) {
    const x = 1.7 + r() * 13.2, c = 0.12 + r() * 0.8, side = r() < 0.5 ? -1 : 1, top = r() < 0.35;
    if (nearEngine(x) || (x > X1 - 0.9)) continue;
    const q = wingPt(x, c, top);
    if (out.some((h) => Math.hypot(h.p[0] - side * q[0], h.p[2] - q[2]) < 0.9 && h.part === (top ? "wingT" : "wingB"))) continue;
    add(top ? "wingT" : "wingB", side, [side * q[0], q[1], q[2]], [side * -DIH * (top ? 1 : -1) * 0.2, top ? 1 : -1, 0]);
  }
  // fuselage: sides and belly, waist to tail
  for (let i = 0; out.length < 52 && i < 400; i++) {
    const z = -10.5 + r() * 15.5, ph = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 1.3), R = fusR(z);
    const p: V3 = [Math.sin(ph) * R, -Math.cos(ph) * R + fusY(z), z];
    if (out.some((h) => h.part === "fus" && Math.hypot(h.p[0] - p[0], h.p[1] - p[1], h.p[2] - p[2]) < 0.8)) continue;
    add("fus", Math.sign(ph), p, [Math.sin(ph), -Math.cos(ph), 0]);
  }
  // fin + tailplanes
  for (const [y, z] of [[2.2, -10.6], [3.3, -11.2], [1.6, -11.6], [2.8, -9.9]] as const) for (const s of [-1, 1]) add("fin", s, [s * 0.2, y + 0.2, z], [s, 0, 0]);
  for (const [x, z] of [[2.0, -10.4], [3.6, -11.0], [4.6, -11.5], [1.2, -11.6], [2.9, -11.9]] as const) for (const s of [-1, 1]) add("tail", s, [s * x, fusY(-11) + 0.13, z], [0, 1, 0]);
  return out;
};
export const HOLES = mkHoles();

// ---------------- painted textures ----------------
const rivets = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, step: number, col: string) => {
  const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step));
  g.fillStyle = col;
  for (let i = 0; i <= n; i++) { const u = i / n; g.beginPath(); g.arc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1.6, 0, 7); g.fill(); }
};
const panelLine = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 2.2, a = 0.42) => {
  g.strokeStyle = `rgba(28,26,20,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = "rgba(255,255,240,0.08)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 + 1.5, y0 + 1.5); g.lineTo(x1 + 1.5, y1 + 1.5); g.stroke();
};
/** weathered paint: soft mottling + faint streaks */
const weather = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, dark = "rgba(30,32,15,0.06)", light = "rgba(255,255,220,0.05)") => {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rr = 20 + r() * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, r() < 0.5 ? dark : light); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
};
const star = (g: CanvasRenderingContext2D, x: number, y: number, R: number, sx = 1) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  g.fillStyle = "#e9e7dd"; g.fillRect(-R * 1.9, -R * 0.32, R * 3.8, R * 0.64);
  g.fillStyle = "#2f4a86"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.fillStyle = "#f1efe6"; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? R * 0.38 : R * 0.95; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill();
  g.restore();
};
/** fuselage: u = around (0 bottom, .25 +x side, .5 top, .75 -x side), v = along z (canvas y 0 = nose) */
const fuselageTex = () => ctex("b17fus", 2048, 2048, (g, r) => {
  const W = 2048, H = 2048, Y = (z: number) => ((Z_NOSE - z) / (Z_NOSE - Z_TAIL)) * H;
  g.fillStyle = OLIVE; g.fillRect(0, 0, W, H);
  // belly band (u 0..~.2 and .8..1) with a soft demarcation
  for (const [a, b] of [[0, 0.2], [0.8, 1.0]]) {
    g.fillStyle = BELLY; g.fillRect(a * W, 0, (b - a) * W, H);
  }
  for (const e of [0.2, 0.8]) { const gr = g.createLinearGradient(e * W - 14, 0, e * W + 14, 0); gr.addColorStop(0, e < 0.5 ? BELLY : OLIVE); gr.addColorStop(1, e < 0.5 ? OLIVE : BELLY); g.fillStyle = gr; g.fillRect(e * W - 14, 0, 28, H); }
  weather(g, r, W, H, 260);
  // frames (rings around) every ~0.9 m and stringers along
  for (let z = Z_TAIL + 0.6; z < Z_NOSE - 0.3; z += 0.9) { const y = Y(z); panelLine(g, 0, y, W, y); rivets(g, 0, y + 6, W, y + 6, 14, "rgba(30,30,20,0.35)"); }
  for (let u = 0.0625; u < 1; u += 0.125) panelLine(g, u * W, 0, u * W, H, 1.6, 0.25);
  // windows: cockpit side panes, nav windows, radio hatch, waist windows, tail gunner glass
  const win = (u: number, z0: number, z1: number, h: number, col = "#2c3f5c") => {
    const x = u * W, y0 = Y(z1), y1 = Y(z0);
    g.fillStyle = "#1c1c18"; g.fillRect(x - h / 2 - 5, y0 - 5, h + 10, y1 - y0 + 10);
    const gr = g.createLinearGradient(x - h / 2, y0, x + h / 2, y1); gr.addColorStop(0, "#9fc7e0"); gr.addColorStop(0.45, col); gr.addColorStop(1, "#18243a");
    g.fillStyle = gr; g.fillRect(x - h / 2, y0, h, y1 - y0);
  };
  for (const s of [0.25, 0.75]) {
    win(s + (s < 0.5 ? 0.11 : -0.11), 6.6, 7.6, 90); // cockpit side
    win(s + (s < 0.5 ? 0.06 : -0.06), 8.0, 8.7, 60); // navigator
    win(s, -4.6, -3.2, 110); // waist window
    star(g, s * W, Y(-6.4), 70, s < 0.5 ? 1 : -1);
  }
  win(0.5, 0.5, 1.3, 70); // radio-room hatch
  // tail number band on the fin is on the fin texture; here a yellow-ringed fuselage access door
  g.strokeStyle = "rgba(25,25,18,0.6)"; g.lineWidth = 3; g.strokeRect(0.3 * W - 40, Y(-7.6), 80, 120);
  // exhaust staining near the wing root (behind the inner nacelles)
  for (const s of [0.27, 0.73]) { const gr = g.createLinearGradient(0, Y(1.5), 0, Y(-3)); gr.addColorStop(0, "rgba(20,18,15,0.22)"); gr.addColorStop(1, "rgba(20,18,15,0)"); g.fillStyle = gr; g.fillRect(s * W - 60, Y(1.5), 120, Y(-3) - Y(1.5)); }
});
const wingTex = (top: boolean) => ctex(top ? "b17wingT" : "b17wingB", 2048, 1024, (g, r) => {
  // u = span 0 (root) .. 1 (tip) across the width, v = chord 0 (LE, canvas bottom) .. 1 (TE, canvas top)
  const W = 2048, H = 1024;
  g.fillStyle = top ? OLIVE : BELLY; g.fillRect(0, 0, W, H);
  weather(g, r, W, H, 200, top ? "rgba(30,32,15,0.07)" : "rgba(20,30,45,0.06)");
  // spanwise spars + stringers, chordwise ribs
  for (const v of [0.12, 0.25, 0.4, 0.55, 0.7]) { const y = H - v * H; panelLine(g, 0, y, W, y); rivets(g, 0, y - 6, W, y - 6, 13, "rgba(30,30,25,0.33)"); }
  for (let u = 0.04; u < 1; u += 0.055) { const x = u * W; panelLine(g, x, 0, x, H, 1.8, 0.3); rivets(g, x + 6, 0, x + 6, H, 13, "rgba(30,30,25,0.25)"); }
  // flaps (inboard) and ailerons (outboard): a heavier hinge line at 75 % chord
  g.strokeStyle = "rgba(20,20,15,0.6)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0.02 * W, H - 0.76 * H); g.lineTo(0.55 * W, H - 0.76 * H); g.stroke();
  g.beginPath(); g.moveTo(0.58 * W, H - 0.72 * H); g.lineTo(0.95 * W, H - 0.72 * H); g.stroke();
  for (const u of [0.02, 0.55, 0.58, 0.95]) { g.beginPath(); g.moveTo(u * W, H); g.lineTo(u * W, H - 0.78 * H); g.stroke(); }
  if (top) star(g, 0.72 * W, H - 0.42 * H, 120);
  else { star(g, 0.72 * W, H - 0.42 * H, 120); g.fillStyle = "rgba(15,15,15,0.2)"; g.fillRect(0, H - 0.08 * H, W, 0.08 * H); }
});
const cowlTex = () => ctex("b17cowl", 1024, 512, (g, r) => {
  const W = 1024, H = 512; // u around, v along (canvas y 0 = front)
  g.fillStyle = OLIVE; g.fillRect(0, 0, W, H);
  g.fillStyle = BELLY; g.fillRect(0, 0, 0.2 * W, H); g.fillRect(0.8 * W, 0, 0.2 * W, H);
  weather(g, r, W, H, 60);
  g.fillStyle = "rgba(20,20,15,0.85)"; g.fillRect(0, 0, W, 0.035 * H); // front lip shadow line
  for (const v of [0.18, 0.34]) panelLine(g, 0, v * H, W, v * H, 3, 0.55); // cowl ring + gills line
  for (let u = 0; u < 1; u += 1 / 16) panelLine(g, u * W, 0.34 * H, u * W, 0.42 * H, 3, 0.5); // cowl flaps
  // exhaust stain streak on the underside
  const gr = g.createLinearGradient(0, 0.4 * H, 0, H); gr.addColorStop(0, "rgba(25,20,15,0.35)"); gr.addColorStop(1, "rgba(25,20,15,0)");
  g.fillStyle = gr; g.fillRect(0.02 * W, 0.4 * H, 0.12 * W, 0.6 * H);
});
const finTex = () => ctex("b17fin", 1024, 512, (g, r) => {
  // mapped over z in [-13, -1] (u) and y in [0, 6] (v), see finGeo()
  const W = 1024, H = 512, U = (z: number) => ((z + 13) / 12) * W, Vy = (y: number) => H - (y / 6) * H;
  g.fillStyle = OLIVE; g.fillRect(0, 0, W, H);
  weather(g, r, W, H, 80);
  // rudder hinge
  g.strokeStyle = "rgba(20,20,15,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(U(-11.65), Vy(0.6)); g.lineTo(U(-11.15), Vy(4.6)); g.stroke();
  for (let y = 0.8; y < 4.6; y += 0.45) panelLine(g, U(-12.5), Vy(y), U(-8.5), Vy(y), 1.6, 0.3);
  // tail number (period-style, ours)
  g.fillStyle = "#e8d44a"; g.font = "bold 64px Arial"; g.textAlign = "center"; g.fillText("2-3157", U(-10.4), Vy(2.55));
  g.fillStyle = "#e8d44a"; g.fillRect(U(-11.0) - 45, Vy(3.75) - 40, 90, 80);
  g.fillStyle = "#2a2a22"; g.font = "bold 66px Arial"; g.fillText("W", U(-11.0), Vy(3.75) + 23);
});
const glassTex = () => ctex("b17glass", 512, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#d9f0fa"); gr.addColorStop(0.5, "#8fc2dc"); gr.addColorStop(1, "#4f7f9e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#3a3f35"; g.lineWidth = 9;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo((i * 512) / 8, 0); g.lineTo((i * 512) / 8, 512); g.stroke(); }
  for (const y of [120, 300, 440]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(60, 40, 30, 200);
});
const tireTex = () => ctex("b17tire", 256, 64, (g) => {
  g.fillStyle = "#2b2b2e"; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = "#1a1a1c"; g.lineWidth = 3; for (let x = 0; x < 256; x += 12) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 6, 54); g.stroke(); }
});
const holeTex = () => ctex("b17hole", 256, 256, (g, r) => {
  // a torn bullet hole: dark centre, jagged petals of bent metal, a lighter scorched rim
  const c = 128;
  g.fillStyle = "rgba(70,62,50,0.55)"; g.beginPath();
  for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, rr = 92 + 18 * Math.sin(i * 2.3) + 10 * r(); g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); }
  g.fill();
  g.fillStyle = "#b9b6a6"; g.beginPath();
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, rr = (i % 2 ? 58 : 82) + 8 * r(); g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); }
  g.fill();
  g.fillStyle = "#0d0c0b"; g.beginPath();
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, rr = (i % 2 ? 44 : 64) + 6 * r(); g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); }
  g.fill();
});
export const chalkTex = () => ctex("chalkRing", 512, 512, (g, r) => {
  // hand-drawn chalk ring: several overlapping strokes, slightly open, grainy
  g.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.55 + 0.15 * k})`; g.lineWidth = 26 - 4 * k;
    g.beginPath();
    const a0 = -0.6 + 0.3 * r(), sweep = Math.PI * 2 * (1.04 + 0.04 * r());
    for (let i = 0; i <= 64; i++) {
      const a = a0 + (i / 64) * sweep, rr = 196 + 12 * Math.sin(a * 2 + k) + 6 * r();
      g.lineTo(256 + Math.cos(a) * rr * 1.05, 256 + Math.sin(a) * rr);
    }
    g.stroke();
  }
  // grain: punch tiny gaps
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + 0.5 * r()})`; g.fillRect(r() * 512, r() * 512, 2 + 3 * r(), 2 + 3 * r()); }
  g.globalCompositeOperation = "source-over";
});

// ---------------- geometry (shared by every bomber) ----------------
const mat = (map: THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}) => {
  map.anisotropy = 16;
  return twoTone(new THREE.MeshLambertMaterial({ map, ...extra }));
};
let G: ReturnType<typeof makeGeo> | null = null;
const makeGeo = () => {
  // fuselage lathe: points from tail to nose (evenly in z so v is linear in z), 64 radial segments
  const N = 90, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= N; i++) { const z = Z_TAIL + ((Z_NOSE - Z_TAIL) * i) / N; pts.push(new THREE.Vector2(i === 0 ? 0.001 : fusR(z), z)); }
  const fus = new THREE.LatheGeometry(pts, 64);
  fus.rotateX(Math.PI / 2); // lathe y -> world z ... (rotateX(+90): y -> z, z -> -y)
  bend(fus);
  // glass nose cone
  const np: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, z = Z_NOSE + (Z_TIP - Z_NOSE) * Math.sin((u * Math.PI) / 2); np.push(new THREE.Vector2(Math.max(0.001, fusR(Z_NOSE) * Math.cos((u * Math.PI) / 2)), z)); }
  np.reverse();
  const nose = new THREE.LatheGeometry(np.reverse(), 48); nose.rotateX(Math.PI / 2);
  // wings (both sides): top + bottom lofts
  const wing = (side: number, top: boolean) => {
    const NS = 40, NC = 26, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NS; i++) {
      const s = i / NS, x = X0 + (X1 - X0) * (1 - (1 - s) ** 1.0);
      for (let j = 0; j <= NC; j++) {
        const c = 0.5 - 0.5 * Math.cos((Math.PI * j) / NC); // cosine spacing: dense at LE / TE
        const p = wingPt(x, c, top);
        pos.push(side * p[0], p[1], p[2]); uv.push((x - X0) / (X1 - X0), c);
      }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NC; j++) {
      const a = i * (NC + 1) + j, b = a + NC + 1;
      const flip = (side > 0) !== top;
      if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // nacelle lathe (one, placed 4x): front lip at z = 0, back along -z
  const nac: THREE.Vector2[] = [];
  const nr = (d: number) => (d < 0.06 ? 0.56 + 0.2 * Math.sqrt(d / 0.06) : d < 1.5 ? 0.78 : d < 4.2 ? 0.78 - 0.3 * sstep(1.5, 4.2, d) : 0.48 * Math.max(0.02, 1 - (d - 4.2) / 1.4));
  for (let i = 0; i <= 60; i++) { const d = (5.6 * i) / 60; nac.push(new THREE.Vector2(Math.max(0.001, nr(d)), -d)); }
  const nacelle = new THREE.LatheGeometry(nac, 48); nacelle.rotateX(Math.PI / 2);
  // engine face (dark, inside the lip) + hub
  const face = new THREE.CircleGeometry(0.58, 40); face.translate(0, 0, -0.08);
  const hubPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) { const u = i / 12; hubPts.push(new THREE.Vector2(Math.max(0.001, 0.26 * Math.cos((u * Math.PI) / 2)), 0.42 * Math.sin((u * Math.PI) / 2))); }
  const hub = new THREE.LatheGeometry(hubPts, 24); hub.rotateX(Math.PI / 2);
  // prop blade: paddle shape along -y (blade 0 points down); the tip piece is separate (yellow)
  const bladeShape = (y0: number, y1: number) => {
    const s = new THREE.Shape(), w = (y: number) => 0.13 + 0.07 * Math.sin(Math.PI * Math.min(1, y / 1.75));
    s.moveTo(-w(y0), -y0);
    for (let i = 0; i <= 10; i++) { const y = y0 + ((y1 - y0) * i) / 10; s.lineTo(-w(y), -y); }
    if (y1 >= 1.78) s.quadraticCurveTo(0, -1.92, w(y1), -y1); else s.lineTo(w(y1), -y1);
    for (let i = 10; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / 10; s.lineTo(w(y), -y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -0.025);
    return g;
  };
  const blade = bladeShape(0.15, 1.52), tip = bladeShape(1.52, 1.8);
  // fin: rounded tall fin + long low dorsal fillet (shape in z/y, extruded across x)
  const top = (z: number) => fusY(z) + fusR(z);
  const fs = new THREE.Shape();
  fs.moveTo(-1.2, top(-1.2) - 0.1);
  fs.splineThru([new THREE.Vector2(-4, top(-4) + 0.18), new THREE.Vector2(-6.6, top(-6.6) + 0.55), new THREE.Vector2(-8.3, top(-8.3) + 1.35),
    new THREE.Vector2(-9.25, 3.4), new THREE.Vector2(-9.8, 4.35), new THREE.Vector2(-10.45, 4.85), new THREE.Vector2(-11.2, 4.9),
    new THREE.Vector2(-11.75, 4.55), new THREE.Vector2(-12.05, 3.6), new THREE.Vector2(-12.3, 2.2), new THREE.Vector2(-12.55, 1.0)]);
  fs.lineTo(-12.2, 0.35); fs.lineTo(-1.2, 0.35); fs.closePath();
  const fin = new THREE.ExtrudeGeometry(fs, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 3, curveSegments: 32 });
  fin.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0.1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  // tailplanes: one shape across both sides (plan x/z), extruded in y
  const ts = new THREE.Shape(), half: [number, number][] = [[0, -9.1], [1.6, -9.4], [3.4, -9.95], [4.8, -10.55], [5.5, -11.05], [5.65, -11.5], [5.4, -11.95], [4.6, -12.15], [2.6, -12.25], [0.6, -12.35]];
  ts.moveTo(0, -9.1);
  ts.splineThru(half.slice(1).map(([x, z]) => new THREE.Vector2(x, z)));
  ts.lineTo(0, -12.45);
  ts.splineThru([...half].reverse().slice(1, -1).map(([x, z]) => new THREE.Vector2(-x, z)).concat([new THREE.Vector2(0, -9.1)]));
  const tail = new THREE.ExtrudeGeometry(ts, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 24 });
  tail.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, fusY(-11) + 0.06, 0, 1, 0, 0, 0, 0, 0, 1));
  // canopy hump + top turret bubble + tail gunner glass
  const canopy = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2); canopy.scale(0.72, 0.42, 1.25); canopy.translate(0, fusR(7) - 0.12, 7.0);
  const turret = new THREE.SphereGeometry(0.46, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2); turret.translate(0, fusR(5.2) - 0.05, 5.2);
  const tailGlass = new THREE.SphereGeometry(0.34, 24, 12); tailGlass.scale(0.9, 0.9, 1.4); tailGlass.translate(0, fusY(-12.2) + 0.05, -12.25);
  // gear: tire lathe (rounded section), hub, strut
  const tp: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; tp.push(new THREE.Vector2(0.52 + 0.2 * Math.cos(a), 0.17 * Math.sin(a))); }
  const tire = new THREE.LatheGeometry(tp, 40); tire.rotateZ(Math.PI / 2);
  const whub = new THREE.CylinderGeometry(0.34, 0.34, 0.3, 28); whub.rotateZ(Math.PI / 2);
  const strut = new THREE.CylinderGeometry(0.09, 0.09, 1, 12);
  const gun = new THREE.CylinderGeometry(0.03, 0.035, 1.2, 8); gun.rotateX(Math.PI / 2);
  return { fus, nose, wingT: [wing(1, true), wing(-1, true)], wingB: [wing(1, false), wing(-1, false)], nacelle, face, hub, blade, tip, fin, tail, canopy, turret, tailGlass, tire, whub, strut, gun };
};
/** move lathe verts by the tail upsweep, keep normals smooth */
function bend(g: THREE.BufferGeometry) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + fusY(p.getZ(i)));
  g.computeVertexNormals();
}

let M: Record<string, THREE.Material> | null = null;
const mats = () => {
  if (M) return M;
  const glass = twoTone(new THREE.MeshPhongMaterial({ map: glassTex(), specular: "#ffffff", shininess: 80 }), 0.4);
  M = {
    fus: mat(fuselageTex()), wingT: mat(wingTex(true)), wingB: mat(wingTex(false)), cowl: mat(cowlTex()),
    fin: (() => { const t = finTex(); t.repeat.set(1 / 12, 1 / 6); t.offset.set(13 / 12, 0); return mat(t); })(),
    glass, face: twoTone(new THREE.MeshLambertMaterial({ color: "#2a2724" })),
    blade: twoTone(new THREE.MeshPhongMaterial({ color: "#1b1b1d", specular: "#555555", shininess: 40 }), 0.3),
    tip: twoTone(new THREE.MeshLambertMaterial({ color: "#f2c230" })),
    hub: twoTone(new THREE.MeshPhongMaterial({ color: "#26262a", specular: "#777777", shininess: 50 }), 0.3),
    tire: mat(tireTex()), metal: twoTone(new THREE.MeshPhongMaterial({ color: "#8b8f95", specular: "#cccccc", shininess: 50 }), 0.3),
  };
  return M;
};

// ---------------- one bomber ----------------
export type RingState = (h: Hole) => { s: number; glow: number };
export class Bomber {
  root = new THREE.Group();   // placed on the ground (x, z, yaw); y = 0 at the wheels
  body = new THREE.Group();   // pitched airframe
  props: THREE.Group[] = [];
  private rings: { h: Hole; m: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private holes: THREE.Mesh[] = [];
  constructor(o: { holes?: boolean; rings?: boolean } = {}) {
    if (!G) G = makeGeo();
    const g = G, m = mats(), B = this.body;
    const add = (geo: THREE.BufferGeometry, mm: THREE.Material, parent: THREE.Object3D = B, at?: V3) => {
      const mesh = new THREE.Mesh(geo, mm); mesh.castShadow = true; mesh.receiveShadow = true;
      if (at) mesh.position.set(...at);
      parent.add(mesh); return mesh;
    };
    add(g.fus, m.fus); add(g.nose, m.glass);
    for (const w of g.wingT) add(w, m.wingT);
    for (const w of g.wingB) add(w, m.wingB);
    add(g.fin, m.fin); add(g.tail, m.fin);
    add(g.canopy, m.glass); add(g.turret, m.glass); add(g.tailGlass, m.glass);
    // guns: nose cheek, top turret twins, tail twins
    for (const [x, y, z, l] of [[0.25, fusR(5.2) + 0.22, 5.9, 1.0], [-0.25, fusR(5.2) + 0.22, 5.9, 1.0], [0.12, fusY(-12.4) + 0.05, -12.9, 0.9], [-0.12, fusY(-12.4) + 0.05, -12.9, 0.9], [0, -0.15, Z_TIP + 0.3, 0.7]] as const) {
      const gm = add(g.gun, m.hub, B, [x, y, z]); gm.scale.set(1, 1, l);
    }
    for (const e of ENGINES) for (const s of [-1, 1]) {
      const at: V3 = [s * e.x, nacY(e.x), e.zf];
      add(g.nacelle, m.cowl, B, at);
      add(g.face, m.face, B, at);
      const prop = new THREE.Group(); prop.position.set(at[0], at[1], at[2] + 0.12);
      add(g.hub, m.hub, prop);
      for (let k = 0; k < 3; k++) {
        const bl = new THREE.Group(); bl.rotation.z = (k * 2 * Math.PI) / 3; prop.add(bl);
        add(g.blade, m.blade, bl).rotation.y = 0.35; add(g.tip, m.tip, bl).rotation.y = 0.35;
      }
      B.add(prop); this.props.push(prop);
    }
    // gear in airframe space: main legs under the inner nacelles, tail wheel
    for (const s of [-1, 1]) {
      const x = s * ENGINES[0].x, zw = 0.35;
      const wheelLocal = this.groundToLocal([x, 0.72, zw]);
      add(g.tire, m.tire, B, wheelLocal).rotation.x = -PITCH * 0; add(g.whub, m.metal, B, wheelLocal);
      const top: V3 = [x, nacY(ENGINES[0].x) - 0.5, zw];
      const st = add(g.strut, m.metal, B);
      st.position.set(x + 0.32 * s, (top[1] + wheelLocal[1]) / 2, (top[2] + wheelLocal[2]) / 2); st.scale.set(1, Math.abs(top[1] - wheelLocal[1]), 1);
    }
    const tw = this.groundToLocal([0, 0.3, -9.0]);
    const tt = add(g.tire, m.tire, B, tw); tt.scale.setScalar(0.42);
    const ts = add(g.strut, m.metal, B); ts.position.set(0, (tw[1] + fusY(-9) - fusR(-9) * 0.7) / 2, tw[2]); ts.scale.set(0.7, Math.abs(fusY(-9) - fusR(-9) * 0.7 - tw[1]), 0.7);
    B.rotation.x = -PITCH; B.position.y = AXIS_H;
    this.root.add(B);
    // decals
    if (o.holes) {
      const ht = holeTex(), hm = new THREE.MeshBasicMaterial({ map: ht, transparent: true, alphaTest: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const ct = chalkTex();
      for (const h of HOLES) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hm);
        this.place(d, h, 0.012, h.r * 2.6); d.layers.set(NOINK); d.renderOrder = 2; B.add(d); this.holes.push(d);
        if (o.rings) {
          const rm = new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, color: 0xffffff });
          const rmesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rm);
          this.place(rmesh, h, 0.02, h.ring * 2); rmesh.layers.set(NOINK); rmesh.renderOrder = 3; B.add(rmesh);
          this.rings.push({ h, m: rmesh, mat: rm });
        }
      }
    }
  }
  private place(mesh: THREE.Mesh, h: Hole, lift: number, size: number) {
    const n = new THREE.Vector3(...h.n).normalize();
    mesh.position.set(h.p[0] + n.x * lift, h.p[1] + n.y * lift, h.p[2] + n.z * lift);
    mesh.lookAt(mesh.position.clone().add(n));
    mesh.scale.setScalar(size); mesh.userData.size = size;
  }
  /** world point under the parent (y up from the ground) -> airframe-local point */
  groundToLocal(p: V3): V3 {
    const y = p[1] - AXIS_H, c = Math.cos(PITCH), s = Math.sin(PITCH);
    // body = Rx(-PITCH): local -> parent is y' = y c + z s, z' = -y s + z c; invert
    return [p[0], y * c - p[2] * s, y * s + p[2] * c];
  }
  /** airframe-local point -> parent (root) space */
  localToRoot(p: V3): V3 {
    const c = Math.cos(PITCH), s = Math.sin(PITCH);
    return [p[0], AXIS_H + p[1] * c + p[2] * s, -p[1] * s + p[2] * c];
  }
  /** world position of a local point, after the root is placed */
  world(p: V3): V3 {
    const v = new THREE.Vector3(...this.localToRoot(p)).applyMatrix4(this.root.matrixWorld);
    return [v.x, v.y, v.z];
  }
  setRings(fn: RingState | null) {
    for (const r of this.rings) {
      const st = fn ? fn(r.h) : { s: 0, glow: 0 };
      r.m.visible = st.s > 0.01;
      r.m.scale.setScalar(r.m.userData.size * st.s);
      r.mat.color.setScalar(1 + 2.2 * st.glow);
    }
  }
  setHoles(on: boolean) { for (const h of this.holes) h.visible = on; }
  spin(angle: number, idle = false) { this.props.forEach((p, i) => { p.rotation.z = angle * (i % 2 ? -1 : 1) + (idle ? i * 0.7 : 0); }); }
}
/** the engine prop/cowl front centre of engine k (0 inner, 1 outer) on side s, in airframe-local space */
export const engineFront = (k: number, s: number): V3 => [s * ENGINES[k].x, nacY(ENGINES[k].x), ENGINES[k].zf];
