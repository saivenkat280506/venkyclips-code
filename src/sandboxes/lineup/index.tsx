// 16:9 lineup of the VenkyClips cast drawn straight from the rig (no three.js): node tools/stills.mjs CastLineup out/lineup_ 0 1
import React, { useEffect, useRef } from "react";
import { registerRoot, Composition, continueRender, delayRender } from "remotion";
import * as P from "../../videos/planes/rig";
import * as Q from "../../videos/paperpot/rig";
import * as D from "../../videos/pagoda/rig";
import { MATH_LOOK, CHIEF_LOOK, crewLook } from "../../videos/planes/rigcast";
import { COOK_LOOK, kingLook, courtLook } from "../../videos/paperpot/rigcast";
import { BUILDER_LOOK, RULER_LOOK, BWIFE_LOOK, ywifeLook, YUHAO_LOOK, SHEN_LOOK } from "../../videos/pagoda/rigcast";

const W = 2560, H = 1440;
type R = typeof P;
type C = { rig: R; look: any; e: string; x: number; row: 0 | 1 | 2; h?: number };
const hero = { c: "#f2a81d", kind: "vest", hat: "cap", hatCol: "#5f8a1f", chops: "#4a2c18" };
const cop = { c: "#2a55c8", kind: "uniform", hat: "peeler", hatCol: "#17306e", beard: "#4a2410" };
const granny = { c: "#d9648a", pat: "dots", kind: "dress", hat: "bonnet", hair: ["#e9e4d8", "bun"] };
const pink = { c: "#d9648a", pat: "dots", kind: "dress", hair: ["#b4602e", "bun"] };
// back row (smaller, higher) and front row, spread so every head and hat is clear of its neighbours
const CAST: C[] = [ // row 0 = far, 1 = middle, 2 = near; two tight clusters, centre kept clear for the title
  { rig: D as any, look: BUILDER_LOOK, e: "grin", x: 180, row: 0 }, { rig: D as any, look: SHEN_LOOK, e: "smug", x: 400, row: 0 }, { rig: Q as any, look: courtLook(2), e: "worry", x: 610, row: 0 },
  { rig: P, look: MATH_LOOK, e: "smug", x: 290, row: 1 }, { rig: D as any, look: YUHAO_LOOK, e: "smug", x: 510, row: 1 },
  { rig: Q as any, look: COOK_LOOK, e: "grin", x: 160, row: 2 }, { rig: P, look: granny, e: "grin", x: 390, row: 2 }, { rig: P, look: hero, e: "shock", x: 610, row: 2, h: 0.84 },
  { rig: Q as any, look: courtLook(4), e: "shock", x: 2050, row: 0 }, { rig: P, look: crewLook(0), e: "grin", x: 2300, row: 0 },
  { rig: P, look: cop, e: "stern", x: 2160, row: 1 }, { rig: Q as any, look: courtLook(0), e: "talk", x: 2390, row: 1 },
  { rig: Q as any, look: kingLook(0, false), e: "grin", x: 1990, row: 2 }, { rig: D as any, look: RULER_LOOK, e: "stern", x: 2210, row: 2 }, { rig: D as any, look: BWIFE_LOOK, e: "talk", x: 2420, row: 2 },
];
const HIP = 226, HEADC = 476, TOP = 593, BODY0 = 566;
const part = (w: number, h: number, m: number, draw: (q: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas"); cv.width = Math.round(w * m); cv.height = Math.round(h * m);
  const q = cv.getContext("2d")!; q.setTransform(m, 0, 0, m, 0, 0); draw(q); return cv;
};
const figure = (g: CanvasRenderingContext2D, c: C, px: number, sole: number) => {
  const s = (px * (c.h ?? 1)) / (c.look.hat ? TOP + 33 : TOP), { rig } = c, m = s * 1.0, y = (hh: number) => sole - hh * s;
  const L = part(rig.LEG_BOX.w, rig.LEG_BOX.h, m, (q) => rig.drawLeg(q, 0));
  for (const j of [0, 1]) g.drawImage(L, c.x + (j ? 32 : -32) * s - rig.LEG_BOX.ox * s, y(HIP) - rig.LEG_BOX.oy * s, rig.LEG_BOX.w * s, rig.LEG_BOX.h * s);
  const B = part(rig.BODY_BOX.w, rig.BODY_BOX.h, m, (q) => rig.drawBody(q, c.look, [-104, 292], [104, 292], false, null));
  g.drawImage(B, c.x - rig.BODY_BOX.ox * s, y(BODY0) - rig.BODY_BOX.oy * s, rig.BODY_BOX.w * s, rig.BODY_BOX.h * s);
  const Hd = part(rig.HEAD_BOX.w, rig.HEAD_BOX.h, m, (q) => rig.drawHead(q, c.look, c.e as any, 0, false, false));
  g.drawImage(Hd, c.x - rig.HEAD_BOX.ox * s, y(HEADC) - rig.HEAD_BOX.oy * s, rig.HEAD_BOX.w * s, rig.HEAD_BOX.h * s);
};
const ROW = [{ px: 400, sole: 930 }, { px: 500, sole: 1140 }, { px: 620, sole: 1370 }];
const barrel = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.save(); g.fillStyle = "#8a5a32"; g.strokeStyle = "#3a2214"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(x - w * 0.42, y - h); g.quadraticCurveTo(x - w * 0.62, y - h / 2, x - w * 0.42, y); g.lineTo(x + w * 0.42, y); g.quadraticCurveTo(x + w * 0.62, y - h / 2, x + w * 0.42, y - h); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#a8743f"; g.beginPath(); g.ellipse(x, y - h, w * 0.42, h * 0.1, 0, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "#4a4a52"; g.lineWidth = 9; for (const f of [0.28, 0.72]) { g.beginPath(); g.ellipse(x, y - h * f, w * (0.5 + 0.1 * Math.sin(f * 3.14)), h * 0.08, 0, 0, Math.PI); g.stroke(); }
  g.restore();
};
const Lineup: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = React.useState(() => delayRender("draw"));
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const sky = g.createLinearGradient(0, 0, 0, 800); sky.addColorStop(0, "#c9a0d8"); sky.addColorStop(0.5, "#f6b98a"); sky.addColorStop(1, "#ffd9a0");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // distant castle wall with an arch, behind the title
    g.fillStyle = "#b99a86"; g.fillRect(740, 430, 1080, 400); g.fillStyle = "#a88672"; for (let i = 0; i < 14; i++) g.fillRect(740 + i * 80, 400, 52, 50);
    g.fillStyle = "#ffcf7a"; g.beginPath(); g.moveTo(1130, 830); g.lineTo(1130, 640); g.quadraticCurveTo(1280, 500, 1430, 640); g.lineTo(1430, 830); g.fill();
    g.fillStyle = "#9a7a6a"; g.fillRect(1020, 250, 160, 200); g.fillStyle = "#c0605a"; g.beginPath(); g.moveTo(1000, 255); g.lineTo(1100, 160); g.lineTo(1200, 255); g.fill();
    // warm village buildings either side
    for (const [x0, x1, c] of [[0, 760, "#8a5a6a"], [1800, 2560, "#7a5a7a"]] as [number, number, string][]) {
      g.fillStyle = c; for (let x = x0; x < x1; x += 190) { const hh = 300 + ((x / 190) % 3) * 70; g.fillRect(x, 700 - hh, 175, hh + 140); g.beginPath(); g.moveTo(x - 8, 700 - hh); g.lineTo(x + 88, 700 - hh - 90); g.lineTo(x + 184, 700 - hh); g.fill();
        g.fillStyle = "rgba(255,214,120,.95)"; g.fillRect(x + 30, 700 - hh + 70, 46, 62); g.fillRect(x + 100, 700 - hh + 70, 46, 62); g.fillStyle = c; } }
    const sun = g.createRadialGradient(W / 2, 700, 30, W / 2, 700, 900); sun.addColorStop(0, "rgba(255,236,170,.75)"); sun.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = sun; g.fillRect(0, 0, W, H);
    // cobbled street, perspective rows
    const gr = g.createLinearGradient(0, 820, 0, H); gr.addColorStop(0, "#caa890"); gr.addColorStop(1, "#8a6a7c"); g.fillStyle = gr; g.fillRect(0, 820, W, 620);
    for (let r = 0; r < 14; r++) { const y = 830 + r * r * 3.1 + r * 14, hh = 14 + r * 5, wd = 40 + r * 16; for (let x = -((r % 2) * wd / 2); x < W; x += wd) { g.fillStyle = (x / wd + r) % 3 ? "rgba(120,86,100,.55)" : "rgba(170,130,120,.55)"; g.strokeStyle = "rgba(60,36,56,.5)"; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 3, y, wd - 6, hh, 8); g.fill(); g.stroke(); } }
    // tree canopy, top-left, and bunting
    for (const [x, y, r, c] of [[100, 40, 250, "#6c9a3a"], [330, 0, 230, "#86b043"], [-30, 220, 200, "#5a8a34"], [560, -40, 190, "#9bc050"], [240, 150, 160, "#a9c95a"]] as [number, number, number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const cols = ["#e8453c", "#f2b233", "#3a7bd5", "#43b581", "#9b5de5"];
    g.strokeStyle = "#3a2214"; g.lineWidth = 5; g.beginPath(); g.moveTo(560, 90); g.quadraticCurveTo(1300, 330, 2560, 40); g.stroke();
    for (let i = 0; i <= 30; i++) { const t = i / 30, x = 560 + t * 2000, y = (1 - t) * (1 - t) * 90 + 2 * (1 - t) * t * 330 + t * t * 40; g.fillStyle = cols[i % 5]; g.beginPath(); g.moveTo(x - 28, y); g.lineTo(x + 28, y - 4); g.lineTo(x, y + 74); g.closePath(); g.fill(); g.stroke(); }
    // figures by depth, far to near, with ground shadows
    for (const row of [0, 1, 2] as const) {
      const { px, sole } = ROW[row];
      g.fillStyle = "rgba(40,16,40,.3)"; for (const c of CAST.filter((c) => c.row === row)) { g.beginPath(); g.ellipse(c.x, sole + 8, px * 0.2, px * 0.034, 0, 0, 7); g.fill(); }
      if (row === 2) { barrel(g, 860, 1330, 200, 230); barrel(g, 1700, 1340, 210, 240); }
      for (const c of CAST.filter((c) => c.row === row)) figure(g, c, px, sole);
    }
    // logo head: the hero, small, above the title
    const hd = part(Q.HEAD_BOX.w, Q.HEAD_BOX.h, 0.6, (q) => P.drawHead(q, hero as any, "grin" as any, 0, false, false));
    g.drawImage(hd, 1280 - P.HEAD_BOX.ox * 0.6, 330 - P.HEAD_BOX.oy * 0.6, P.HEAD_BOX.w * 0.6, P.HEAD_BOX.h * 0.6);
    // title + tagline
    g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "900 210px 'Arial Black', Impact, sans-serif";
    g.lineWidth = 34; g.strokeStyle = "#4a2410"; g.shadowColor = "rgba(40,16,0,.55)"; g.shadowBlur = 30; g.shadowOffsetY = 18; g.strokeText("VenkyClips", 1280, 640);
    g.shadowColor = "transparent"; g.lineWidth = 10; g.strokeStyle = "#d9962a"; g.strokeText("VenkyClips", 1280, 630);
    const tg = g.createLinearGradient(0, 520, 0, 740); tg.addColorStop(0, "#fffdf2"); tg.addColorStop(0.6, "#fff1c2"); tg.addColorStop(1, "#ffd477"); g.fillStyle = tg; g.fillText("VenkyClips", 1280, 630);
    g.font = "800 54px 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif"; const tw = g.measureText("absurd true stories, animated").width;
    g.beginPath(); g.roundRect(1280 - tw / 2 - 50, 790, tw + 100, 92, 46); g.fillStyle = "#ffd23a"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#4a2410"; g.stroke();
    g.fillStyle = "#4a2410"; g.fillText("absurd true stories, animated", 1280, 838);
    g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, 700, W / 2, H / 2, 1600); v.addColorStop(0, "rgba(40,10,40,0)"); v.addColorStop(1, "rgba(40,10,40,.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h)));
  }, []);
  return <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />;
};
const Root: React.FC = () => <Composition id="CastLineup" component={Lineup} durationInFrames={2} fps={30} width={W} height={H} />;
registerRoot(Root);
