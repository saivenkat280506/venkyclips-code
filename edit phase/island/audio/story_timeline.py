# Story part of the sound timeline for island: the set of every line, key word times (wl(line, word) = story.ts wl) and
# the 20 picture shots (= story.ts CUTS). HOLD_A / HOLD_B = story.ts T_HOLD0 / T_HOLD1 (voice and SFX silent).
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS
SETS = ["shore", "shore", "shore", "shore", "beach", "hut", "hut", "hut", "beach", "mission", "shore"]
HOLD_A, HOLD_B = 26.667, 27.667


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return math.floor(t * FPS + 0.5)


T_STORM, T_PANICKED = wl(2, "storm"), wl(2, "panicked")
T_SHELLFISH, T_SEAL = wl(4, "shellfish"), wl(4, "seal")
T_WHALE = wl(5, "whale")
T_SEWS, T_FEATHERS = wl(6, "sews"), wl(6, "feathers.")
T_THREE, T_HUNTERS, T_HUMAN, T_FOOT = wl(7, "three,"), wl(7, "hunter's"), wl(7, "human"), wl(7, "footprints.")
T_BAPTIZED, T_DIES = wl(9, "baptized"), wl(9, "dies")
T_ALONE10 = wl(10, "alone?")
T_WASH = HOLD_B + 0.02
BOLTS = [2.95, T_STORM + 0.02, 10.6]

# story.ts CUTS; CUT[i] = start of shot i (1-based)
_cuts = [0, F(1.2), F(2.9) - 2, A[1], F(wl(1, "schooner")) - 4, A[2], F(wl(2, "she")) - 3, A[3], A[4], A[5], A[6], A[7],
         F(T_HUNTERS) - 4, F(T_HUMAN) - 4, F(HOLD_A), F(28.3), F(wl(8, "but")) - 2, A[9], F(wl(9, "she")) - 3, A[10], TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]
