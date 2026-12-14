// Stills of any composition at chosen frames (bundles once, GPU via ANGLE, JPEG q88).
// usage: node tools/stills.mjs <CompositionId> <outPrefix> <frame,frame,...> [scale=0.5]
//   writes <outPrefix><frame>.jpg. Run from the project root.
// env: REMOTION_TMP (bundle temp dir, each bundle copies public/), ENTRY (default src/index.ts, e.g. a sandbox entry),
//      CHROME (browser path), GL (default angle), LOGALL=1 (all browser logs), PROPS='{"post":{"ink":false}}' (inputProps).
import fs from "node:fs";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.TMPDIR = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [id, prefix, frames, scale = "0.5"] = process.argv.slice(2);
if (!id || !prefix || !frames) { console.error("usage: node tools/stills.mjs <CompositionId> <outPrefix> <frame,frame,...> [scale]"); process.exit(2); }
const browserExecutable = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chromiumOptions = { gl: process.env.GL || "angle" };
const inputProps = process.env.PROPS ? JSON.parse(process.env.PROPS) : {};
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.ENTRY || process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions, inputProps });
const onBrowserLog = (l) => { if (process.env.LOGALL || l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale),
    browserExecutable, chromiumOptions, inputProps, timeoutInMilliseconds: 180000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
