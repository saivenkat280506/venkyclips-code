"""Splice the 1 s silent PLEASE SUBSCRIBE hold between line 11 ("beams.") and line 12 ("Hanging"). Run after voice.py, before timing.py."""
import json, wave
d = "edit phase/drydock/voice/"
w = json.load(open(d + "words.json"))
i = [k for k, x in enumerate(w) if x[2] == "Hanging"][0]
cut = round((w[i - 1][1] + w[i][0]) / 2, 3)
r = wave.open(d + "voice.wav"); p = r.getparams(); fr = r.getframerate(); a = r.readframes(r.getnframes()); r.close()
n = int(cut * fr) * p.sampwidth * p.nchannels
a = a[:n] + b"\0" * (fr * p.sampwidth * p.nchannels) + a[n:]
o = wave.open(d + "voice.wav", "wb"); o.setparams(p); o.writeframes(a); o.close()
for x in w[i:]: x[0] = round(x[0] + 1, 3); x[1] = round(x[1] + 1, 3)
json.dump(w, open(d + "words.json", "w"))
L = json.load(open(d + "lines.json"))
for k, x in enumerate(L):
    if k >= 12: x["t"] = round(x["t"] + 1, 3); x["end"] = round(x["end"] + 1, 3)
json.dump(L, open(d + "lines.json", "w"), indent=0)
print("hold at", cut)
