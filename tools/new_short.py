"""Scaffold a new short from the planes template (the live example).

python3 tools/new_short.py <name> "<Title>"
  <name>: lower-case id, e.g. lighthouse  (code: src/videos/<name>/, work: edit phase/<name>/)
Does:
  1. copies src/videos/planes -> src/videos/<name> (the engine: Bridge, world, build, paint, ink, lensblur, grade,
     lights, shade, cardshade, toon, cast, rigcast, rig)
  2. renames the composition: PlanesShort -> <Name>Short, PLANES_FRAMES -> <NAME>_FRAMES
  3. replaces the story-specific parts with TODO stubs that compile and render (one "main" set, one camera per line,
     the two example rig characters): story.ts, sets.ts, timing.ts (placeholder until tools/timing.py), the story blocks
     of world.ts (bombers, board, dial, tally, lantern, ladder) and cast.ts stage(); bomber.ts is not copied
  4. registers <Name>Short in src/Root.tsx
  5. creates edit phase/<name>/ with voice/ (script.txt), audio/ (story_timeline/sfx/music stubs), frames/ and
     "title and description.md"
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from common import comp_of  # noqa: E402

TPL = os.path.join(ROOT, "tools", "short_template")
SRC = os.path.join(ROOT, "src", "videos", "planes")


def sub(s, a, b, what):
    if a not in s:
        sys.exit(f"template surgery failed ({what}): planes source changed, update tools/new_short.py")
    return s.replace(a, b, 1)


def cut(s, a, b, what, keep_b=True, repl=""):
    """remove s[a .. b) (b kept) where a, b are unique markers"""
    i, j = s.find(a), s.find(b)
    if i < 0 or j < i:
        sys.exit(f"template surgery failed ({what}): planes source changed, update tools/new_short.py")
    return s[:i] + repl + (s[j:] if keep_b else s[j + len(b):])


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    name, title = sys.argv[1], sys.argv[2]
    if not re.fullmatch(r"[a-z][a-z0-9_]*", name) or name in ("planes", "shared"):
        sys.exit("name must be lower-case letters/digits/_ (and not planes/shared)")
    comp, frames = comp_of(name), name.upper() + "_FRAMES"
    dst = os.path.join(ROOT, "src", "videos", name)
    work = os.path.join(ROOT, "edit phase", name)
    if os.path.exists(dst) or os.path.exists(work):
        sys.exit(f"{dst} or {work} already exists")
    root_tsx = os.path.join(ROOT, "src", "Root.tsx")
    rt = open(root_tsx).read()
    if f'id="{comp}"' in rt:
        sys.exit(f"{comp} is already registered in src/Root.tsx")

    # ---- 1. engine copy (bomber.ts is the planes hero prop: not copied) ----
    shutil.copytree(SRC, dst, ignore=shutil.ignore_patterns("bomber.ts"))
    rd = lambda f: open(os.path.join(dst, f), encoding="utf-8").read()
    wr = lambda f, s: open(os.path.join(dst, f), "w", encoding="utf-8").write(s)

    # ---- 2. composition name ----
    b = rd("Bridge.tsx")
    b = sub(b, "export const PLANES_FRAMES = TOTAL;", f"export const {frames} = TOTAL;", "frames export")
    b = sub(b, "export const PlanesShort: React.FC", f"export const {comp}: React.FC", "component export")
    b = re.sub(r'^// "The Bridge That Fell for a Song".*$', f'// "{title}": our original short in the flat-characters-in-a-3D-toon-world style (from the planes template).', b, count=1, flags=re.M)
    wr("Bridge.tsx", b)

    # ---- 3. story stubs ----
    for f in ("story.ts", "sets.ts"):
        wr(f, open(os.path.join(TPL, "code", f + ".tmpl"), encoding="utf-8").read().replace("__TITLE__", title))
    wr("timing.ts", f'''// PLACEHOLDER until the voice exists: run tools/voice.py {name} then tools/timing.py {name} (overwrites this file).
// [start s, end s, caption text, script line]
export const WORDS: [number, number, string, number][] = [
  [0.00, 0.40, "Replace", 0], [0.40, 0.70, "this", 0], [0.70, 1.20, "hook.", 0],
  [3.00, 3.40, "Then", 1], [3.40, 3.80, "the", 1], [3.80, 4.40, "story.", 1],
];
/** first-word time (s) of each of the 2 script lines */
export const LINE_T = [0.00, 3.00];
export const VOICE_S = 5.00;
/** time (s) of the n-th occurrence (0-based) of a word (lower-case, no punctuation) */
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9+]/g, "");
export const wordT = (word: string, n = 0) => {{ const m = WORDS.filter((x) => norm(x[2]) === norm(word)); return (m[n] ?? m[m.length - 1])[0]; }};
''')

    # world.ts: drop the planes story blocks, keep the engine (sky, sun, light rig, clouds, sets, foreground, cast)
    w = rd("world.ts")
    w = re.sub(r"\A(//[^\n]*\n)+", f"// The whole of \"{title}\" as one three.js scene: sky, sun, clouds, the sets (sets.ts) and the cast (cast.ts).\n"
               "// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).\n"
               "// TODO(story): per-shot animated props go in update() (see src/videos/planes/world.ts: bombers, board, dial, lantern).\n", w, count=1)
    w = re.sub(r'import \{ FPS, SHOTS, camAt,[^\n]*\n', 'import { FPS, SHOTS, camAt, FOREGROUND, ShotDef, SetName } from "./story";\n', w, count=1)
    w = sub(w, 'import { Bomber, HOLES } from "./bomber";\n', "", "bomber import")
    w = sub(w, 'import { buildSets, Sets, DIAL_A } from "./sets";', 'import { buildSets, Sets } from "./sets";', "sets import")
    w = cut(w, "/** per-shot sun override", "type Mats", "SUN_SHOT",
            repl="/** per-shot sun override {az, el} (deg); story.ts ShotDef sunAz/sunEl win if present.\n"
                 " *  TODO(story): e.g. interiors want the key from behind the lens: { 6: { az: 145, el: 38 } } */\n"
                 "const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};\n")
    w = sub(w, "  private hero: Bomber; private plane2: Bomber; private parked: Bomber[] = [];\n", "", "bomber fields")
    w = cut(w, "    const air = this.sets.groups.air;", "    for (const fg of FOREGROUND)", "constructor bombers")
    w = sub(w, "// ---- the five sets + the bombers ----", "// ---- the sets ----", "sets comment")
    w = sub(w, '    this.sets.board.mesh.visible = setName === "ops";\n', "", "board visible")
    w = cut(w, "    // ---- bombers:", "    this.root.updateMatrixWorld(true);", "update bombers")
    w = cut(w, "    // ---- hangar:", "    // ---- cast + effects ----", "update props")
    w = sub(w, "    const chalk2 = this.plane2.world([1.95, 0, -4.4]); chalk2[1] = 0;\n", "", "chalk2")
    w = sub(w, "stage(id, t, { pos: cam.position, right }, { chalk2 })", "stage(id, t, { pos: cam.position, right })", "stage call")
    w = w.replace("(per frame: line 7 cuts from the airfield to the board)", "(per frame: a shot may switch set mid-shot)")
    wr("world.ts", w)

    # cast.ts: keep the card system, stub the per-shot staging
    c = rd("cast.ts")
    c = re.sub(r'import \{ FPS, SHOTS, V3, smooth, clamp01, P,[^\n]*\n', 'import { FPS, SHOTS, V3, smooth, clamp01, P } from "./story";\n', c, count=1)
    c = sub(c, "// ---------------- the planes cast by shot ----------------", "// ---------------- the cast by shot ----------------", "cast comment")
    c = sub(c, "const M_WHO: Who", "// TODO(story): your characters. Who = { i: blink seed, o: toon outfit (side views), okey: cache key, rig: rig Look }\n"
               "// (the rig Look is the VenkyClips character style: see rigcast.ts / rig.ts). These two are the planes examples.\nconst M_WHO: Who", "who")
    c = cut(c, "/** everyone with a face in shot", "export { FPS };", "stage", repl='''/** everyone with a face in shot `id` at time t.
 *  TODO(story): one case per shot, like src/videos/planes/cast.ts. put() = a standing rig card + contact shadow;
 *  expr: neutral smile smile_closed grin laugh shock nervous stern ...; pose: point hold belly chalk ...;
 *  k = pose phase 0..1 (wig(speed) loops it); reaction swaps via at(t, wordTime, before, after) land 2 f early. */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const wig = (sp: number) => (t * sp) % 1;
  switch (id) {
    default: {
      put(cam, t, out, { who: M_WHO, at: P.hero, expr: "smile", pose: "point", k: smooth(t / 0.6) });
      put(cam, t, out, { who: C_WHO, at: P.friend, expr: at(t, 1.0, "neutral", "grin"), k: wig(0.9) });
      break;
    }
  }
  void CREW; void add; void burst; void clamp01;
  return out;
};
''')
    wr("cast.ts", c)

    # ---- 4. Root.tsx ----
    imp = f'import {{ {comp}, {frames} }} from "./videos/{name}/Bridge";\n'
    last = list(re.finditer(r"^import [^\n]*\n", rt, flags=re.M))[-1]
    rt = rt[: last.end()] + imp + rt[last.end():]
    rt = sub(rt, "  </>", f'    <Composition id="{comp}" component={{{comp}}} durationInFrames={{{frames}}} fps={{30}} width={{1080}} height={{1920}} />\n  </>', "Root fragment")
    open(root_tsx, "w").write(rt)

    # ---- 5. work folder ----
    for d in ("voice", "audio", "frames"):
        os.makedirs(os.path.join(work, d))
    open(os.path.join(work, "voice", "script.txt"), "w").write("Replace this hook.\nThen the story.\n")
    for f in os.listdir(os.path.join(TPL, "audio")):
        if f.endswith(".py"):
            shutil.copy(os.path.join(TPL, "audio", f), os.path.join(work, "audio", f))
    open(os.path.join(work, "title and description.md"), "w").write(f"""# {title}

## Title
{title}

## Description
TODO: 2-3 plain sentences in our own words + the source.

Source: TODO

## Tags
TODO
""")
    print(f"""created
  code  src/videos/{name}/   (composition {comp}, registered in src/Root.tsx)
  work  edit phase/{name}/   (voice/script.txt, audio/story_*.py, frames/, title and description.md)
next: write voice/script.txt (one line per shot), then
  .venv-tts/bin/python tools/voice.py {name}
  python3 tools/timing.py {name}
  edit src/videos/{name}/story.ts, sets.ts, cast.ts (TODO markers), check stills:
  node tools/stills.mjs {comp} "edit phase/{name}/frames/s" 30,300,600 0.5""")


if __name__ == "__main__":
    main()
