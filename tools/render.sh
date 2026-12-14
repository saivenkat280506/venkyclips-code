#!/bin/bash
# Final 1440x2560 render of a short + sound mux + frame-by-frame QA.
#   bash tools/render.sh <name> [CompositionId]
# Defaults: composition = tools/common.py comp_of(<name>) (planes -> PlanesShort), work folder = edit phase/<name>/,
# mix = <work>/audio/mix.wav. Overrides: WORK=<folder> MIX=<wav> COMP=<id>.
# Writes <work>/render_silent.mp4, <work>/render.mp4 (video + mix) and <work>/qa/ (report + 2 s contact sheets).
# One render at a time. Needs Chrome + ffmpeg; bundles go to REMOTION_TMP.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
NAME="${1:?usage: bash tools/render.sh <name> [CompositionId]}"
COMP="${2:-${COMP:-$(python3 -c "import sys;sys.path.insert(0,'tools');from common import comp_of;print(comp_of('$NAME'))")}}"
WORK="${WORK:-$ROOT/edit phase/$NAME}"
MIX="${MIX:-$WORK/audio/mix.wav}"
TS="$ROOT/src/videos/$NAME/timing.ts"
[ -f "$MIX" ] || { echo "no mix at $MIX: run tools/audio/run.py $NAME first"; exit 1; }
export REMOTION_TMP="${REMOTION_TMP:-$ROOT/out/remotion-tmp}"
mkdir -p "$REMOTION_TMP"; export TEMP="$REMOTION_TMP" TMP="$REMOTION_TMP" TMPDIR="$REMOTION_TMP"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

npx remotion render src/index.ts "$COMP" "$WORK/render_silent.mp4" --codec h264 --crf 16 \
  --scale 1.3333333333333333 --gl angle --browser-executable "$CHROME"
ffmpeg -y -v error -i "$WORK/render_silent.mp4" -i "$MIX" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -shortest \
  "$WORK/render.mp4"

# shots.json for the QA, read from the story.ts exports themselves (SHOTS, several per line in multi-shot stories;
# XFADE keyed by incoming shot id; FLASH_AT = the 4-frame white flash after the hook): bundle story.ts with esbuild, run it in node.
QA_MJS="$REMOTION_TMP/qa_story_$NAME.mjs"
if node_modules/.bin/esbuild "$ROOT/src/videos/$NAME/story.ts" --bundle --platform=node --format=esm --log-level=error --outfile="$QA_MJS" &&
   node -e '
const [mjs, out] = process.argv.slice(1);
import(mjs).then((m) => {
  const shots = m.SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b })), by = Object.fromEntries(shots.map((s) => [s.id, s]));
  const meta = { shots, xfade: Object.entries(m.XFADE ?? {}).filter(([i]) => by[i]).map(([i, x]) => [by[i].a - Math.floor(x / 2), by[i].a + Math.floor(x / 2)]) };
  const fl = m.FLASH_AT ?? (shots.length > 1 ? shots[1].a : undefined);
  if (fl !== undefined && shots.length > 1) meta.flash = [fl, fl + 4];
  require("fs").writeFileSync(out, JSON.stringify(meta));
});' "$QA_MJS" "$WORK/qa_shots.json"; then
  echo "qa_shots.json from story.ts SHOTS"
else
# fallback (one shot per line): cuts = timing.ts LINE_T (A[]: 2 frames before each line's first word)
python3 - "$TS" "$WORK/qa_shots.json" "$ROOT/src/videos/$NAME/story.ts" <<'PY'
import re, sys, json
s = open(sys.argv[1]).read()
lt = [float(x) for x in re.search(r"LINE_T = \[([^\]]*)\]", s).group(1).split(",")]
vs = float(re.search(r"VOICE_S = ([0-9.]+)", s).group(1))
tot = -(-int(round((vs + 0.8) * 30 * 1000)) // 1000)
A = [0 if i == 0 else round(t * 30) - 2 for i, t in enumerate(lt)]
shots = [{"id": i, "a": a, "b": A[i + 1] if i + 1 < len(A) else tot} for i, a in enumerate(A)]
meta = {"shots": shots}
xf = re.search(r"XFADE[^=]*=\s*\{([^}]*)\}", open(sys.argv[3]).read())          # crossfades: {incoming shot id: frames}
pairs = [tuple(int(v) for v in kv.split(":")) for kv in xf.group(1).split(",") if ":" in kv] if xf else []
meta["xfade"] = [[A[i - 1] - x // 2, A[i - 1] + x // 2] for i, x in pairs]
if len(A) > 1: meta["flash"] = [A[1], A[1] + 4]
json.dump(meta, open(sys.argv[2], "w"))
PY
fi
python3 tools/short_qa.py "$WORK/render.mp4" "$WORK/qa" "$WORK/qa_shots.json"
echo "done: $WORK/render.mp4  (QA: $WORK/qa)"
