# Story part of the sound timeline for bellmove: the set of every line (= story.ts CUTS), key word times
# (wl(line, word) = story.ts wl) and the picture shots. HOLD_A / HOLD_B = story.ts T_HOLD0 / T_HOLD1 (voice and SFX silent).
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS
SETS = ["street", "street", "board", "board", "board", "crib", "street", "street", "street", "inside", "street", "street"]
HOLD_A, HOLD_B = 25.703, 26.703


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return math.floor(t * FPS + 0.5)


T_BUILDING0, T_PEOPLE = wl(0, "building"), wl(0, "people")
T_KNOCK, T_DOWN2 = wl(2, "knock"), wl(2, "down")
T_ARCH, T_WHY, T_MOVE3 = wl(3, "architects"), wl(3, "why"), wl(3, "move")
T_MOVE4, T_SKATE = wl(4, "move"), wl(4, "skateboard?")
T_SLIDE, T_JACKS, T_EIGHTEEN = wl(5, "slide"), wl(5, "jacks"), wl(5, "eighteen")
T_TURNS, T_SLIDES = wl(6, "turns"), wl(6, "slides")
T_SNAIL, T_RACE = wl(7, "snail"), wl(7, "race.")
T_PHONES8, T_CABLES, T_FIVE8 = wl(8, "phones"), wl(8, "cables"), wl(8, "five")
T_TELL = wl(9, "tell")
T_STOPS, T_SIXTY = wl(10, "stops"), wl(10, "sixty-fourth")
T_INSIDE11, T_FOLLOW = wl(11, "inside?"), wl(11, "follow")
T_TEAR = HOLD_B - 0.12                         # story.ts T_TEAR (inside the hold: its sound starts after HOLD_B)

# story.ts CUTS; CUT[i] = start of shot i (1-based)
_cuts = [0, F(T_BUILDING0) - 2, F(T_PEOPLE) - 5, A[1], A[2], A[3], A[4], A[5], F(T_EIGHTEEN) - 4, A[6], A[7], A[8], F(T_FIVE8) - 4, A[9], A[10], F(T_SIXTY) - 4, A[11]] + [TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]
