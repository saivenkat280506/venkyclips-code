# Story part of the sound timeline for chimp: the set of every line (= story.ts CUTS), key word times
# (wl(line, word) = story.ts wl) and the picture shots. HOLD_A / HOLD_B = story.ts T_HOLD0 / T_HOLD1 (voice and SFX silent).
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS
SETS = ["nursery", "porch", "study", "porch", "nursery", "porch", "porch", "playroom", "study", "study", "nursery"]
HOLD_A, HOLD_B = 23.592, 24.592


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return math.floor(t * FPS + 0.5)


T_CHIMP0 = wl(0, "chimp")
T_PSYCH, T_QUESTION = wl(1, "psychologist"), wl(1, "question.")
T_HUMAN2 = wl(2, "human,")
T_MOVES, T_DONALD3 = wl(3, "moves"), wl(3, "donald.")
T_CLOTHES, T_SAME2, T_SISTER = wl(4, "clothes."), wl(4, "same", 1), wl(4, "sister.")
T_BIT, T_MAILMAN = wl(5, "bit"), wl(5, "mailman?")
T_WINNING, T_USES, T_SPOON, T_FIRST = wl(6, "winning."), wl(6, "uses"), wl(6, "spoon"), wl(6, "first.")
T_WORDS, T_TALK, T_GUA7, T_CANT = wl(7, "words."), wl(7, "talk."), wl(7, "gua"), wl(7, "can't.")
T_HAPPENS, T_DONALD8, T_COPYING = wl(8, "happens."), wl(8, "donald"), wl(8, "copying")
T_STOP = wl(9, "stop")
T_WON, T_BABY10 = wl(10, "won?"), wl(10, "baby?")
T_FLICK, T_SPLAT = 3.05, 3.3
T_KNOCK = HOLD_B + 0.02

# story.ts CUTS; CUT[i] = start of shot i (1-based)
_cuts = [0, F(1.2), F(2.75), A[1], F(T_PSYCH) - 4, A[2], A[3], F(T_DONALD3) - 10, A[4], F(T_SAME2) - 2, A[5], A[6], F(T_USES) - 3, F(T_FIRST) + 4, F(T_WORDS) - 2, F(T_GUA7) - 3, A[8], F(T_DONALD8) - 2, A[9], A[10]] + [TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]
