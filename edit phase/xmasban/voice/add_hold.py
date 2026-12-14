"""Splice the 1 s silent PLEASE SUBSCRIBE hold between script lines HOLD_AFTER and HOLD_AFTER+1.
Run after tools/voice.py, then tools/timing.py. The cut sits in the gap between the two lines (lines.json),
never inside a word (word times from whisper can be off by 0.5 s)."""
import json, wave
d = "edit phase/xmasban/voice/"
HOLD_AFTER = 7                      # line 7 ("...prosecuted.") | hold | line 8 ("In sixteen eighty one...")
L = json.load(open(d + "lines.json"))
cut = round((L[HOLD_AFTER]["end"] + L[HOLD_AFTER + 1]["t"]) / 2, 3)
w = json.load(open(d + "words.json"))
r = wave.open(d + "voice.wav"); p = r.getparams(); fr = r.getframerate(); a = r.readframes(r.getnframes()); r.close()
n = int(cut * fr) * p.sampwidth * p.nchannels
a = a[:n] + b"\0" * (fr * p.sampwidth * p.nchannels) + a[n:]
o = wave.open(d + "voice.wav", "wb"); o.setparams(p); o.writeframes(a); o.close()
first = sum(1 for k in range(HOLD_AFTER + 1) for _ in L[k]["text"].split())   # first word of the next line
w[first][0] = max(w[first][0], L[HOLD_AFTER + 1]["t"])
for x in w[first:]: x[0] = round(x[0] + 1, 3); x[1] = round(x[1] + 1, 3)
json.dump(w, open(d + "words.json", "w"))
for k, x in enumerate(L):
    if k > HOLD_AFTER: x["t"] = round(x["t"] + 1, 3); x["end"] = round(x["end"] + 1, 3)
json.dump(L, open(d + "lines.json", "w"), indent=0)
print("hold at", cut)
