"""Write src/videos/<name>/timing.ts from the voice word timings (the way planes' timing.ts was made).

python3 tools/timing.py <name | voice folder> [timing.ts]
  <name>        -> reads  edit phase/<name>/voice/{words.json, script.txt, voice.wav}
                   writes src/videos/<name>/timing.ts
  <voice folder> -> reads that folder; the timing.ts path is then required.
words.json = [[start s, end s, word], ...] zipped 1:1 with the whitespace tokens of script.txt (one line per shot).
VOICE_S = voice.wav duration (2 decimals). No third-party packages needed.
"""
import json, os, sys, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def cap(t):
    """caption text = the script token without double quotes"""
    return "".join(c for c in t if c not in "\"\u201c\u201d")


def wav_seconds(p):
    with wave.open(p) as w:
        return w.getnframes() / w.getframerate()


def main():
    a = sys.argv[1]
    if os.path.isdir(a):
        vd, name = os.path.abspath(a), None
        if len(sys.argv) < 3: sys.exit("give the timing.ts path when passing a voice folder")
    else:
        name, vd = a, os.path.join(ROOT, "edit phase", a, "voice")
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "src", "videos", name, "timing.ts")
    words = json.load(open(os.path.join(vd, "words.json"), encoding="utf-8"))
    lines = open(os.path.join(vd, "script.txt"), encoding="utf-8").read().strip().split("\n")
    toks = [(t, i) for i, l in enumerate(lines) for t in l.split()]
    if len(toks) != len(words):
        sys.exit(f"words.json has {len(words)} words but script.txt has {len(toks)} tokens: re-run tools/voice.py")
    rel = os.path.relpath(vd, ROOT).replace(os.sep, "/")
    rel = rel[: -len("/voice")] + "/voice" if rel.endswith("/voice") else rel
    L = ["// Generated from " + rel + " (words.json timings zipped 1:1 with script.txt tokens).",
         "// [start s, end s, caption text, script line]",
         "export const WORDS: [number, number, string, number][] = ["]
    for (s, e, _), (t, i) in zip(words, toks):
        L.append(f"  [{s:.2f}, {e:.2f}, {json.dumps(cap(t), ensure_ascii=False)}, {i}],")
    L.append("];")
    first = [next(w[0] for w, (_, i) in zip(words, toks) if i == k) for k in range(len(lines))]
    L.append(f"/** first-word time (s) of each of the {len(lines)} script lines */")
    L.append("export const LINE_T = [" + ", ".join(f"{x:.2f}" for x in first) + "];")
    L.append(f"export const VOICE_S = {wav_seconds(os.path.join(vd, 'voice.wav')):.2f};")
    L.append("/** time (s) of the n-th occurrence (0-based) of a word (lower-case, no punctuation) */")
    L.append('const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9+]/g, "");')
    L.append("export const wordT = (word: string, n = 0) => { const m = WORDS.filter((x) => norm(x[2]) === norm(word)); return (m[n] ?? m[m.length - 1])[0]; };")
    open(out, "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("wrote", out, f"({len(words)} words, {len(lines)} lines)")


if __name__ == "__main__":
    main()
