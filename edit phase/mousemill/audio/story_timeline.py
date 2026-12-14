# Story part of the sound timeline: the set of every shot (= story.ts SETS) and the key word times the cues hit.
# HOLD_A / HOLD_B = the 1 s silent PLEASE SUBSCRIBE hold (story.ts): voice and SFX silent, music bed stays.
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["shop", "shop", "street", "weaver", "shop", "street", "street", "shop", "shop", "shop", "shop", "church", "church", "street",
        "cottage", "cottage"]
HOLD_A, HOLD_B = 30.25, 31.25
T_MICE = word_t("mice"); T_MOUSE1 = word_t("mouse"); T_NO0 = word_t("no"); T_TWO = word_t("two"); T_WEAVERS = word_t("weavers")
T_MILL = word_t("mill"); T_RUNS = word_t("runs", 1); T_WHEEL = word_t("wheel"); T_THREAD2 = word_t("thread", 1); T_WINDS = word_t("winds")
T_LETTER = word_t("letter"); T_HUNDRED2 = word_t("hundred", 1); T_SUNDAYS = word_t("sundays"); T_SCAND = word_t("scandalous")
T_MILES = word_t("miles"); T_TIRED = word_t("tired"); T_FRIDGE = word_t("fridge"); T_HALFP = word_t("halfpenny"); T_OATMEAL = word_t("oatmeal")
T_SUMS = word_t("sums"); T_SIX = word_t("six"); T_YEAR = word_t("year"); T_BIGGER = word_t("bigger"); T_HUGE = word_t("huge")
T_CHURCH = word_t("church"); T_TEN2 = word_t("ten", 1); T_RICHEST = word_t("richest"); T_OKAY = word_t("okay"); T_NO1 = word_t("no", 1)
T_NEVER = word_t("never"); T_STIR = word_t("stir"); T_WHALE = word_t("whale"); T_WOULD = word_t("would"); T_FOLLOW = word_t("follow")
F_SWAT = (A[10] + 3) / FPS          # story.ts F_SWAT: the board is swatted away
F_MILL3 = (round(T_MILL * FPS) - 6) / FPS; F_CHURCH10 = (round(T_HUGE * FPS) - 8) / FPS; F_WHALE13 = (round(T_WHALE * FPS) - 8) / FPS
