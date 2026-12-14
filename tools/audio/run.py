"""Sound for a short: timeline -> sfx -> music -> mix, all synthesized (numpy/scipy), voice gain-only.

python3 tools/audio/run.py <name | work folder> [--out DIR] [--fresh]
  <name> -> work folder edit phase/<name>/   (needs voice/{voice.wav, words.json, script.txt})
The story's own cues are read from <work>/audio/:
  story_timeline.py  SETS (set per shot, = story.ts) + key word times (T_* via word_t), flash, drops ...
  story_sfx.py       cues() = ambience beds + events; render()
  story_music.py     SECTIONS, build(), render(), MUSIC_TARGET, DIPS, TITLE, MUSIC_DESC
Generic machinery in tools/audio/: short_timeline.py (A, LINE_T, SHOTS, DUR from words.json, as story.ts does),
short_mix.py (duck, section levels, -15 LUFS master, -1.2 dBTP limiter, cue sheet), dsp / sfx_gen / instruments.
Writes <out> (default <work>/audio/): mix.wav (48 kHz stereo 24-bit), stem_voice/music/sfx.wav, cues.md, _cache/.
--fresh clears <out>/_cache first (do it after ANY timing or cue change).
Python: .venv/bin/python (numpy + scipy).
"""
import os, sys, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
a = args[0]
work = os.path.abspath(a) if os.path.isdir(a) else os.path.join(ROOT, "edit phase", a)
if not os.path.isdir(os.path.join(work, "audio")):
    sys.exit(f"no audio/ folder with story_*.py in {work}")
os.environ["SHORT_WORK"] = work
if "--no-music" in sys.argv:                 # mute the music bed (user, 11 Dec 2026)
    os.environ["NO_MUSIC"] = "1"
if "--out" in sys.argv:
    os.environ["SHORT_OUT"] = os.path.abspath(sys.argv[sys.argv.index("--out") + 1])
out = os.environ.get("SHORT_OUT") or os.path.join(work, "audio")
# never overwrite a cue sheet / mix this tool did not write (e.g. the planes repo files in its audio/ folder)
if os.path.exists(os.path.join(out, "cues.md")) and not os.path.exists(os.path.join(out, ".short_mix")):
    sys.exit(f"{out} has a cues.md not written by tools/audio: pass --out <dir> (planes: write to a scratch folder)")
os.makedirs(out, exist_ok=True)
open(os.path.join(out, ".short_mix"), "w").write("written by tools/audio/run.py\n")
if "--fresh" in sys.argv and os.path.isdir(os.path.join(out, "_cache")):
    shutil.rmtree(os.path.join(out, "_cache"))
# generic modules first, then the story's cue modules
sys.path[:0] = [HERE, os.path.join(work, "audio")]
import short_mix  # noqa: E402
short_mix.main()
