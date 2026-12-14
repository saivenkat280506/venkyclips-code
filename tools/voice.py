"""Voice B narration + word timings for a short.

.venv-tts/bin/python tools/voice.py <name | voice folder> [--words-only]
  <name> -> edit phase/<name>/voice/   (needs script.txt there: one line per shot; optional say.json for hard names)
Writes into that folder:
  voice.wav   kokoro voice B (0.4 am_liam + 0.35 am_eric + 0.25 am_echo, speed 1.12), 24 kHz mono, 0.12 s between lines
  lines.json  [{t, end, text}] per script line
  voice.json  whisper (base.en, .venv/bin/whisper) word-level transcript of voice.wav
  words.json  [[start, end, word], ...] = whisper times aligned 1:1 to the script tokens (spelled as in the script)
--words-only skips the TTS and re-aligns an existing (e.g. hand-recorded) voice.wav. Hand-fix words.json if needed,
then run tools/timing.py <name>.
"""
import sys, os, json, re, difflib, subprocess

os.environ.setdefault("HF_HUB_OFFLINE", "1")          # kokoro weights are cached locally; set to 0 to re-download
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
a = sys.argv[1]
d = os.path.abspath(a) if os.path.isdir(a) else os.path.join(ROOT, "edit phase", a, "voice")
words_only = "--words-only" in sys.argv
LINES = open(d + "/script.txt", encoding="utf-8").read().strip().split("\n")

if not words_only:
    import espeakng_loader
    E2 = os.path.join(ROOT, "tools/espeak-ng-data")
    espeakng_loader.get_data_path = lambda: E2
    from kokoro import KPipeline
    import soundfile as sf, numpy as np
    p = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M"); out = []; t = 0; L = []
    VB = .4 * p.load_single_voice("am_liam") + .35 * p.load_single_voice("am_eric") + .25 * p.load_single_voice("am_echo")
    SAY = json.load(open(d + "/say.json")) if os.path.exists(d + "/say.json") else {}   # {"Pepys":"pˈips"} fixes hard names
    def say(x):
        for k, v in SAY.items(): x = x.replace(k, f"[{k}](/{v}/)")
        return x
    for s in LINES:
        au = np.concatenate([np.asarray(x.audio) for x in p(say(s), voice=VB, speed=1.12)])
        i = np.where(abs(au) > .01)[0]; au = au[max(0, i[0] - 600):i[-1] + 1400]; g = np.zeros(int(24000 * .12))
        L.append(dict(t=round(t, 3), end=round(t + len(au) / 24000, 3), text=s)); out += [au, g]; t += (len(au) + len(g)) / 24000
    sf.write(d + "/voice.wav", np.concatenate(out), 24000); json.dump(L, open(d + "/lines.json", "w"), indent=0)
    for i, x in enumerate(L): print(i, x["t"], x["end"], x["text"][:60])

# ---- word timings: whisper word timestamps aligned to the script spelling ----
r = subprocess.run([ROOT + "/.venv/bin/whisper", d + "/voice.wav", "--model", "base.en", "--word_timestamps", "True",
                    "--output_format", "json", "--output_dir", d], capture_output=True, text=True)
if r.returncode: sys.exit("whisper failed:\n" + r.stderr[-2000:])
j = json.load(open(d + "/voice.json"))
W = [[w["start"], w["end"], w["word"].strip()] for s in j["segments"] for w in s["words"]]
T = [x for l in LINES for x in l.split()]
n = lambda x: re.sub(r"\W", "", x.lower()); res = []
for op, a0, b0, c, e in difflib.SequenceMatcher(None, [n(w[2]) for w in W], [n(t) for t in T], autojunk=False).get_opcodes():
    if op == "equal": res += [[W[a0 + i][0], W[a0 + i][1], T[c + i]] for i in range(b0 - a0)]
    elif e > c:
        t0 = W[a0][0] if b0 > a0 else (res[-1][1] if res else 0); t1 = W[b0 - 1][1] if b0 > a0 else W[min(a0, len(W) - 1)][0]
        res += [[t0 + (t1 - t0) * i / (e - c), t0 + (t1 - t0) * (i + 1) / (e - c), T[c + i]] for i in range(e - c)]
    if op != "equal": print(op, [w[2] for w in W[a0:b0]], T[c:e])
assert [x[2] for x in res] == T
res = [[round(s, 2), round(e, 2), t] for s, e, t in res]
json.dump(res, open(d + "/words.json", "w"))
print("wrote", d + "/voice.wav, voice.json, words.json", f"({len(res)} words)")
