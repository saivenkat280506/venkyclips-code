# Story part of the sound timeline for tichborne (picture-only remake of video 4; voice = the old video's audio).
# SETS = story.ts SETS (line 1 switches field -> hall at F_IN2); key word times = story.ts wl(); no subscribe hold.
# story.ts TOTAL = ceil((VOICE_S + 0.8) * FPS) = the generic short_timeline TOTAL.
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, _norm  # noqa: F401

SETS = ["field", "field", "hall", "hall", "hall", "field", "field", "field", "field", "field", "field", "field", "field", "field",
        "hall", "field", "hall", "field", "field"]


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


T_CRAWLED, T_LADY1, T_SICK, T_BREAD, T_POOR2 = wl(0, "crawled"), wl(1, "lady"), wl(1, "sick"), wl(2, "bread"), wl(2, "poor")
T_ROGER3, T_NOT3, T_PULLS, T_STICK, T_FIRE4 = wl(3, "roger"), wl(3, "not"), wl(4, "pulls"), wl(4, "stick"), wl(4, "fire")
T_WALK5, T_OUT5, T_GIGGLE, T_CANT, T_IS6, T_NAP = wl(5, "walk"), wl(5, "out"), wl(6, "giggle"), wl(6, "can't"), wl(6, "is"), wl(6, "nap")
T_DOWN7, T_KNEES, T_CRAWL8, T_SHORTER, T_KEEPS = wl(7, "down"), wl(7, "knees"), wl(8, "crawl"), wl(9, "shorter"), wl(9, "keeps")
T_OAK, T_STREAM, T_GATE, T_DIES11, T_CIRCLED, T_ACRES = wl(10, "oak"), wl(10, "stream"), wl(10, "gate"), wl(11, "dies"), wl(11, "circled"), wl(11, "acres")
T_STARES, T_HOW12, T_WALK13, T_NEVER13, T_WHAT13 = wl(12, "stares"), wl(12, "how"), wl(13, "walk"), wl(13, "never"), wl(13, "what")
T_CURSE, T_STOP14, T_DIES14, T_MARCH, T_FLOUR = wl(14, "curse"), wl(14, "stop"), wl(14, "dies"), wl(15, "march"), wl(15, "flour")
T_1796, T_STOPS, T_1830, T_START17, T_CASE = wl(16, "six"), wl(16, "stops"), wl(17, "thirties"), wl(17, "start"), wl(17, "case")
T_CRAWLS, T_STOOD, T_WON = wl(18, "crawls"), wl(18, "stood"), wl(18, "won")

F_IN2 = round(T_LADY1 * FPS) - 6                 # line 1: field wide -> inside the hall
T_HOOK_CUT2, T_HOOK_CUT3 = 1.3, (round(2.68 * FPS) - 4) / FPS   # hook: macro on her face, then high wide
STICK_DIE = T_DIES11 - 0.05                      # story.ts stickAt: alive until here, then smoke
CRAWL0 = T_CRAWL8 - 0.6                          # crawlU starts
