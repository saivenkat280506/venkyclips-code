# Story part of the sound timeline for eggnog: the set of every line (= story.ts sets per line), the key word times
# (wl(line, word) = story.ts wl) and the 17 picture shots (story.ts CUTS). HOLD_A / HOLD_B = the 1 s silent PLEASE
# SUBSCRIBE hold (story.ts T_HOLD0/T_HOLD1): voice (spliced silence) and SFX silent; no music in this short.
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS) (0.5 s tail): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS

# one per script line (line 0 hook in the hall ... line 10 the question in the hall)
SETS = ["hall", "river", "hall", "river", "hall", "hall", "hall", "river", "court", "hall", "hall"]
HOLD_A, HOLD_B = 26.38, 27.38


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return round(t * FPS)


T_WHISKEY0, T_EGGNOG0 = wl(0, "whiskey"), wl(0, "eggnog.")
T_WEST, T_ALCOHOL, T_BANNED, T_PLAIN = wl(1, "west"), wl(1, "alcohol"), wl(1, "banned,"), wl(1, "plain.")
T_REFUSE, T_GUARD, T_ROW, T_RIVER = wl(2, "refuse."), wl(2, "guard"), wl(2, "row"), wl(2, "river.")
T_COME, T_GALLONS, T_WHISKEY3, T_ANOTHER, T_RUM = wl(3, "come"), wl(3, "gallons"), wl(3, "whiskey."), wl(3, "another"), wl(3, "rum.")
T_ROCKET, T_FUEL = wl(4, "rocket"), wl(4, "fuel?")
T_XMAS, T_PARTY5, T_QUIETLY = wl(5, "christmas"), wl(5, "party"), wl(5, "quietly.")
T_FOUR, T_YELLING, T_SMASHING, T_WINDOWS, T_CHASING, T_OFFICERS = (wl(6, "four"), wl(6, "yelling,"), wl(6, "smashing"),
                                                                   wl(6, "windows,"), wl(6, "chasing"), wl(6, "officers."))
T_SEVENTY, T_BLAMED, T_TWENTY, T_COURT = wl(7, "seventy"), wl(7, "blamed."), wl(7, "twenty"), wl(7, "court-martial.")
T_JEFF, T_DAVIS, T_FUTURE, T_PRES = wl(8, "jefferson"), wl(8, "davis,"), wl(8, "future"), wl(8, "president.")
T_LESSON, T_NEVER9, T_EGG = wl(9, "lesson"), wl(9, "never"), wl(9, "egg")
T_WOULD, T_PARTY10, T_FOLLOW = wl(10, "would"), wl(10, "party?"), wl(10, "follow")

# story.ts shots (CUTS), frames -> seconds; CUT[i] = start of shot i (1-based), CUT[18] = end
_cuts = [0, A[1], F(T_ALCOHOL) - 4, A[2], F(T_GUARD) - 4, A[3], F(T_ANOTHER) - 3, A[4], A[5], A[6],
         F(T_SMASHING) - 3, F(T_CHASING) - 3, A[7], F(T_TWENTY) - 3, F(T_COURT) + 6, A[9], A[10], TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]


# story.ts / cast.ts event times
T_HIT = T_WINDOWS + 0.04                       # chair hits the pane (story.ts T_HIT)
T_BANNER_UP = HOLD_A - 0.55                    # banner raised before the hold
T_DROP = LINE_T[8] - 0.12                      # banner let go (line 8); Davis shows at T_DROP + 0.12
F_HOOK_B = F(T_WHISKEY0) - 6                   # hook: close on the pour
