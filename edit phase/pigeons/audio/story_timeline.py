# Story part of the sound timeline for pigeons (picture-only remake of video 8; voice = the old video's audio).
# SETS = story.ts SETS (line 9 switches deck -> yard at F_NORF9); key word times = story.ts wl(); no subscribe hold.
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, _norm  # noqa: F401

SETS = ["deck", "deck", "deck", "yard", "deck", "deck", "deck", "deck", "deck", "yard",
        "deck", "yard", "yard", "chart", "street", "yard", "deck", "quarters"]


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


T_FLOCK, T_NOT0, T_LANGLEY, T_AMERICA, T_OWN = wl(0, "flock"), wl(0, "not"), wl(1, "langley"), wl(1, "america's"), wl(2, "own")
T_PIGEON2, T_NORFOLK3, T_TRAIN, T_HOUSE4, T_GUNS, T_BETWEEN = wl(2, "pigeon"), wl(3, "norfolk"), wl(3, "train"), wl(4, "house"), wl(4, "guns"), wl(4, "between")
T_SEA5, T_RENT, T_BEST, T_TANGIER, T_RELEASED, T_HOME6 = wl(5, "sea"), wl(5, "rent"), wl(5, "best"), wl(6, "tangier"), wl(6, "released"), wl(6, "home")
T_QUICK, T_WHERE7, T_NORFOLK8, T_STRAIGHT, T_SETTLE, T_CRANES = wl(7, "quick"), wl(7, "where"), wl(8, "norfolk"), wl(8, "straight"), wl(9, "settle"), wl(9, "cranes")
T_SIR, T_GOOD, T_NOT10, T_QM, T_FLOWN, T_FETCH = wl(10, "sir"), wl(10, "good"), wl(10, "not"), wl(11, "quartermaster"), wl(11, "flown"), wl(11, "fetch")
T_DARK, T_CATCH12, T_PLACE, T_SHIP13, T_NEVER13 = wl(12, "dark"), wl(12, "catch"), wl(13, "place"), wl(13, "ship"), wl(13, "never")
T_CAT, T_WALKING, T_OLD, T_NEVER15, T_SEA15 = wl(14, "cat"), wl(14, "walking"), wl(14, "old"), wl(15, "never"), wl(15, "sea")
T_STERN16, T_EXEC, T_SLEEPS, T_PHOUSE, T_HOPE, T_CLEANED = wl(16, "stern"), wl(16, "executive"), wl(17, "sleeps"), wl(17, "house"), wl(17, "hope"), wl(17, "cleaned")

F_NORF9 = round(T_NORFOLK8 * FPS) - 6
PLANE_IN = (LINE_T[11] - 0.2, T_FETCH - 0.3)     # planeAt line 12: biplane flies in and lands
SAIL = (LINE_T[15] - 0.3, LINE_T[16] + 0.2)      # shipSailX line 16
SIGN = (T_EXEC - 0.15, T_EXEC + 0.05)            # signAt line 17
NET = T_CATCH12 - 0.3                            # line 13: lantern -> net
