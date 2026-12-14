# Story part of the sound timeline for kfcjapan: the set of every line (= story.ts sets per line), the key word times
# (wl(line, word) = story.ts wl) and the 15 picture shots (story.ts CUTS). HOLD_A / HOLD_B = the 1 s silent PLEASE
# SUBSCRIBE hold (story.ts T_HOLD0/T_HOLD1): voice (spliced silence) and SFX silent; no music in this short.
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS) (0.5 s tail): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS

# one per script line (line 0 hook in today's queue ... line 10 the question back in the queue)
SETS = ["street", "street", "street", "shop", "shop", "home", "street", "street", "office", "home", "street"]
HOLD_A, HOLD_B = 24.16, 25.16


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return round(t * FPS)


T_CHICKEN0, T_MONTHS, T_JUST = wl(0, "chicken"), wl(0, "months"), wl(0, "just")
T_SEVENTY, T_NEW, T_AND1, T_TURKEY = wl(1, "seventy."), wl(1, "new"), wl(1, "and"), wl(1, "turkey.")
T_OKAWARA, T_FIRST, T_HE, T_IDEA = wl(2, "okawara"), wl(2, "first"), wl(2, "he"), wl(2, "idea.")
T_BARREL, T_PARTY = wl(3, "barrel"), wl(3, "party")
T_DINNER, T_BUCKET4 = wl(4, "dinner..."), wl(4, "bucket?")
T_WORKS, T_FOUR, T_NATION, T_KENTUCKY = wl(5, "works."), wl(5, "four,"), wl(5, "nationwide:"), wl(5, "kentucky")
T_EVE, T_LINES, T_TWO, T_HOURS = wl(6, "eve,"), wl(6, "lines"), wl(6, "two"), wl(6, "hours.")
T_EVEN, T_BOSSES, T_HAND, T_BUCKETS7 = wl(7, "even"), wl(7, "bosses"), wl(7, "hand"), wl(7, "buckets.")
T_FIVE, T_PERCENT, T_SALES = wl(8, "five"), wl(8, "percent"), wl(8, "sales.")
T_AD, T_FAMILY, T_TRADITION = wl(9, "ad,"), wl(9, "family"), wl(9, "tradition.")
T_WHATS, T_LIVE, T_FOLLOW = wl(10, "what's"), wl(10, "live?"), wl(10, "follow")

# story.ts shots (CUTS), frames -> seconds; CUT[i] = start of shot i (1-based), CUT[16] = end
_cuts = [0, F(T_CHICKEN0) - 6, F(T_JUST) - 4, A[1], F(T_AND1) - 3, A[2], A[3], A[4], A[5], F(T_KENTUCKY) - 4,
         A[6], F(T_HAND) - 4, A[8], A[9], A[10], TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]


# story.ts / cast.ts event times
T_BANNER_DOWN = T_TWO - 0.1                    # paper banner unrolls (story.ts banner())
T_ROLL = LINE_T[7] - 0.12                      # banner rolls back up; bosses step out at T_ROLL + 0.15 (bossOut)
T_BULB = T_IDEA - 0.35                         # idea bulb pops over Okawara (cast.ts case 6)
T_LIFT = T_BARREL - 0.4                        # barrel lifted (cast.ts case 7)
T_SLICE = T_FIVE - 0.08                        # the 5 % slice slides out (story.ts sliceOut)
