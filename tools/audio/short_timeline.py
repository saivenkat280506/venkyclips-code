# Picture timeline of a short, mirrored (read-only) from src/videos/<name>/story.ts + timing.ts: one shot per script
# line, each cut 2 frames before its first word (story.ts A[]); event times from <work>/voice/words.json.
# Generic part only. The story's own names (SETS = set per shot, key word times, flash, drops...) live in
# <work>/audio/story_timeline.py, which is imported at the bottom and re-exported, so cue code can use T.T_HEAVY etc.
import json
import os
import wave

FPS = 30
WORK = os.environ["SHORT_WORK"]                       # set by tools/audio/run.py
_w = json.load(open(os.path.join(WORK, "voice", "words.json"), encoding="utf-8"))
_lines = open(os.path.join(WORK, "voice", "script.txt"), encoding="utf-8").read().strip().split("\n")
with wave.open(os.path.join(WORK, "voice", "voice.wav")) as _wv:
    VOICE_S = round(_wv.getnframes() / _wv.getframerate(), 2)   # = timing.ts VOICE_S
TOTAL = int(-(-(VOICE_S + 0.8) * FPS // 1))          # ceil, = story.ts TOTAL
DUR = TOTAL / FPS
fr = lambda f: f / FPS

TOK, LINE_OF = [], []
for i, l in enumerate(_lines):
    for t in l.split():
        TOK.append(t)
        LINE_OF.append(i)
assert len(TOK) == len(_w), "words.json does not match script.txt: re-run tools/voice.py"
WORDS = [dict(s=a, e=b, w=t, line=l) for (a, b, _), t, l in zip(_w, TOK, LINE_OF)]
LINE_T = []
for i in range(len(_lines)):
    LINE_T.append(next(w["s"] for w in WORDS if w["line"] == i))


def _norm(s):
    return "".join(c for c in s.lower() if c.isalnum() or c == "+")


def word_t(word, n=0):
    m = [w["s"] for w in WORDS if _norm(w["w"]) == _norm(word)]
    return m[n] if n < len(m) else m[-1]


A = [0 if i == 0 else round(t * FPS) - 2 for i, t in enumerate(LINE_T)]
FLASH = fr(A[1]) if len(A) > 1 else 0.0               # white flash after the hook (story.ts FLASH_AT = A[1])


def shot_t(i):
    a, b, _ = SHOTS[i]
    return fr(a), fr(b)


from story_timeline import *                           # noqa: E402,F401,F403  (SETS + the story's key times)
import story_timeline as _st                           # noqa: E402
SETS = getattr(_st, "SETS", ["main"] * len(A))
SHOTS = {i + 1: (A[i], A[i + 1] if i + 1 < len(A) else TOTAL, SETS[i]) for i in range(len(A))}
