# Story part of the sound timeline for groom: the set of every line (= story.ts CUTS), key word times
# (wl(line, word) = story.ts wl) and the picture shots. HOLD_A / HOLD_B = story.ts T_HOLD0 / T_HOLD1 (voice and SFX silent).
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS
SETS = ["gallery", "hall", "privy", "privy", "gallery", "gallery", "privy", "hall", "treasury", "gallery", "gallery"]
HOLD_A, HOLD_B = 24.716, 25.716


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def F(t):
    return math.floor(t * FPS + 0.5)


T_HELP = wl(0, "helping")
T_BRINGS = wl(2, "brings")
T_GROOM1 = wl(1, "groom")
T_BOX, T_CLOTHS, T_BASIN, T_TOWEL = wl(2, "box,"), wl(2, "cloths,"), wl(2, "basin"), wl(2, "towel.")
T_EATS, T_COMES, T_END = wl(3, "eats,"), wl(3, "comes"), wl(3, "end.")
T_PEAKED, T_BATH = wl(4, "peaked..."), wl(4, "bathroom?")
T_SECRET5, T_NOBODY, T_CLOSER = wl(5, "secret."), wl(5, "nobody"), wl(5, "closer")
T_TALKS, T_HEARS = wl(6, "talks."), wl(6, "hears")
T_FEARED, T_POWERFUL = wl(7, "feared,"), wl(7, "powerful.")
T_HENRY, T_GROOM8, T_HELPS, T_MONEY = wl(8, "henry"), wl(8, "groom"), wl(8, "helps"), wl(8, "money.")
T_CENT, T_UNTIL, T_ENDED = wl(9, "centuries,"), wl(9, "until"), wl(9, "ended")
T_POWER10 = wl(10, "power?")
T_UNROLL, T_ROLLUP = T_POWERFUL - 0.1, HOLD_B - 0.04      # story.ts (roll-up starts inside the hold)

# story.ts CUTS; CUT[i] = start of shot i (1-based)
_cuts = [0, F(1.2), A[1], F(T_GROOM1) - 8, A[2], F(T_BRINGS) - 2, A[3], F(T_COMES) - 4, A[4], A[5], F(T_NOBODY) - 2, A[6], F(T_HEARS) - 2, A[7], F(T_GROOM8) - 2, A[9], F(T_UNTIL) - 2, A[10]] + [TOTAL]
CUT = {i + 1: fr(f) for i, f in enumerate(_cuts)}


def shot(i):
    return CUT[i], CUT[i + 1]
