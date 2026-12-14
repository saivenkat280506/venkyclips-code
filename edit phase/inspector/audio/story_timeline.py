# Story part of the sound timeline for inspector (picture-only remake of video 7; voice = the old video's audio).
# SETS = story.ts SETS (line 16 switches factory -> bench at F_NUT16); key times = story.ts wordT (global n-th match).
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["paint", "factory", "factory", "factory", "factory", "factory", "factory", "factory", "factory", "factory",
        "paint", "paint", "paint", "paint", "bench", "bench", "factory", "class", "bench", "factory"]

T_WIPES, T_NUMBER0, T_ROLL, T_PAINTED, T_INSPECTOR = word_t("wipes"), word_t("number"), word_t("roll"), word_t("painted"), word_t("inspector")
T_BAD, T_REPLACED, T_PERSONALLY, T_EVENING, T_NOPART = word_t("bad"), word_t("replaced"), word_t("personally"), word_t("evening"), word_t("no")
T_FIX1, T_INSP1, T_MARCHES, T_NUMBER2 = word_t("fix", 1), word_t("inspector", 1), word_t("marches"), word_t("number", 2)
T_LOOKS, T_TAPS, T_SQUINTS, T_BEST, T_SEEN = word_t("looks"), word_t("taps"), word_t("squints"), word_t("best"), word_t("seen")
T_WAIT, T_TOUCHED, T_REWIND, T_WIPE, T_GOOD = word_t("wait"), word_t("touched"), word_t("rewind"), word_t("wipe"), word_t("good")
T_OFF2, T_PAINT1, T_SWAPPED, T_SWITCH, T_TRACK = word_t("off", 2), word_t("paint", 1), word_t("swapped"), word_t("switch"), word_t("track")
T_SAME, T_WITNESS, T_NUTS, T_SHORT, T_PIPE = word_t("same"), word_t("witness"), word_t("nuts"), word_t("short"), word_t("pipe")
T_SPIN, T_SECOND, T_TOP, T_CHECKS, T_NUT2 = word_t("spin"), word_t("second"), word_t("top"), word_t("checks"), word_t("nut", 2)
T_TEACHER, T_NAME1, T_MAGAZINE, T_MAY = word_t("teacher"), word_t("name", 1), word_t("magazine"), word_t("may")
T_CHECK1, T_NUMBER5 = word_t("check", 1), word_t("number", 5)

F_NUT16 = round(T_NUT2 * FPS) - 8
WIPE0 = (T_WIPES - 0.2, T_NUMBER0 + 0.3)          # paintState line 1: the rag wipes the 12 off
WIPE_BAD = (T_WIPE - 0.1, T_WIPE + 0.9)           # line 12
WIPE_GOOD = (T_OFF2 - 0.2, T_OFF2 + 0.7)
PAINT13 = (T_PAINT1 - 0.1, T_SWAPPED + 0.2)       # line 13 brushes repaint
SWITCH = (T_SWITCH - 0.1, T_TRACK + 0.3)          # cars swapped on the paint track
PIPE = (T_PIPE - 0.3, T_PIPE + 0.4)               # nutsAt pipe
NUT2 = (T_SPIN - 0.1, T_SECOND + 0.4)             # nutsAt second nut spinning on
REWIND = (T_REWIND - 0.15, T_REWIND + 0.05)
TICK = (T_NAME1 - 0.05, T_NAME1 + 0.25)
