// Test strip of the island hero's reaction faces on one head, big and at thumbnail size:
// ENTRY=src/sandboxes/island-expr/index.tsx node tools/stills.mjs IslandExpr "edit phase/island/frames/expr" 0 1
import React, { useEffect, useRef, useState } from "react";
import { registerRoot, Composition, continueRender, delayRender } from "remotion";
import { drawHead, HEAD_BOX, Expr } from "../../videos/island/rig";
import { HERO_LOOK } from "../../videos/island/rigcast";

const LIST: Expr[] = ["shock", "suspicious", "anger", "shout", "scared", "teary", "joy", "determined"];
const W = 1600, H = 1100;
const Strip: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("draw"));
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.fillStyle = "#6a7484"; g.fillRect(0, 0, W, H);
    const head = (e: Expr, x: number, y: number, w: number) => {
      const cv = document.createElement("canvas"), m = w / 330; cv.width = Math.ceil(HEAD_BOX.w * m); cv.height = Math.ceil(HEAD_BOX.h * m);
      const q = cv.getContext("2d")!; q.setTransform(m, 0, 0, m, 0, 0); drawHead(q, HERO_LOOK, e, 0, false, false, e === "teary" ? 0.8 : -1);
      g.drawImage(cv, x - HEAD_BOX.ox * m, y - HEAD_BOX.oy * m);
    };
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 34px Arial";
    LIST.forEach((e, i) => { const x = 200 + (i % 4) * 400, y = 230 + Math.floor(i / 4) * 390; head(e, x, y, 340); g.fillStyle = "#fff"; g.fillText(e, x, y + 180); head(e, 100 + i * 200, 960, 130); });
    continueRender(h);
  }, [h]);
  return <canvas ref={ref} width={W} height={H} />;
};
registerRoot(() => <Composition id="IslandExpr" component={Strip} width={W} height={H} fps={30} durationInFrames={1} />);
