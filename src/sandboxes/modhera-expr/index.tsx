// Character sheet for modhera: the builder's + king's reaction faces and full bodies in a few poses.
// ENTRY=src/sandboxes/modhera-expr/index.tsx node tools/stills.mjs ModheraExpr "edit phase/modhera/frames/expr" 0 1
import React, { useEffect, useRef, useState } from "react";
import { registerRoot, Composition, continueRender, delayRender } from "remotion";
import { drawHead, HEAD_BOX, Expr } from "../../videos/modhera/rig";
import { HERO_LOOK, KING_LOOK, B1_LOOK, PRIEST_LOOK, rigFront } from "../../videos/modhera/rigcast";
import { Pen, Pose, Expr as TExpr } from "../../videos/modhera/toon";

const LIST: Expr[] = ["shock", "suspicious", "anger", "shout", "scared", "teary", "joy", "determined"];
const W = 1600, H = 2000;
const Strip: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("draw"));
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#f4a868"); bg.addColorStop(1, "#5a6a9a"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const head = (look: typeof HERO_LOOK, e: Expr, x: number, y: number, w: number) => {
      const cv = document.createElement("canvas"), m = w / 330; cv.width = Math.ceil(HEAD_BOX.w * m); cv.height = Math.ceil(HEAD_BOX.h * m);
      const q = cv.getContext("2d")!; q.setTransform(m, 0, 0, m, 0, 0); drawHead(q, look, e, 0, false, false, e === "teary" ? 0.8 : -1);
      g.drawImage(cv, x - HEAD_BOX.ox * m, y - HEAD_BOX.oy * m);
    };
    g.textAlign = "center"; g.font = "700 30px Arial";
    LIST.forEach((e, i) => { const x = 100 + i * 200; head(i % 2 ? KING_LOOK : HERO_LOOK, e, x, 150, 170); g.fillStyle = "#fff"; g.fillText(e, x, 270); });
    const body = (look: typeof HERO_LOOK, pose: Pose | undefined, expr: TExpr, x: number) => {
      const cv = document.createElement("canvas"); cv.width = 600; cv.height = 1000; const q = cv.getContext("2d")!;
      rigFront(new Pen(q), look, { bodyH: 900 }, { mode: "stand", expr, pose, k: 0, look: 0, blink: 0, facing: 0 } as never);
      g.drawImage(cv, x - 190, 340, 380, 633);
    };
    body(HERO_LOOK, "cheeks", "shock", 200); body(KING_LOOK, "cheer", "shout", 600); body(HERO_LOOK, "point", "determined", 1000); body(B1_LOOK, "namaste", "joy", 1400);

    g.save(); g.translate(0, 680);
    body(KING_LOOK, "hips", "determined", 200); body(PRIEST_LOOK, "namaste", "determined", 600); body(HERO_LOOK, "present", "joy", 1000); body(HERO_LOOK, "brow", "suspicious", 1400);
    g.restore();
    continueRender(h);
  }, [h]);
  return <canvas ref={ref} width={W} height={H} />;
};
registerRoot(() => <Composition id="ModheraExpr" component={Strip} width={W} height={H} fps={30} durationInFrames={1} />);
