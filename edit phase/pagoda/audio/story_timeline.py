# Story part of the sound timeline: the set of every shot (= story.ts SETS) and the key word times the cues hit.
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["yu", "site", "site", "site", "site", "site", "site", "site", "yu", "lane", "yu", "yu", "yu", "yu", "site", "site",
        "study", "study", "study", "site"]
T_GOLD = word_t("gold"); T_WOBBLY = word_t("wobbly"); T_STEP = word_t("step"); T_SWAY = word_t("sway"); T_DANCE = word_t("dance")
T_TILES = word_t("tiles", 1); T_BASKET = word_t("basket"); T_BASKET2 = word_t("basket", 1); T_WOBBLES = word_t("wobbles")
T_BOSS = word_t("boss"); T_YU = word_t("yu"); T_HAIRPIN = word_t("hairpin"); T_LAUGHS = word_t("laughs"); T_EASY = word_t("easy")
T_BOARDS = word_t("boards"); T_NAIL = word_t("nail"); T_TIGHT = word_t("tight"); T_HAIRPIN2 = word_t("hairpin", 1)
T_H = [word_t("hammer", k) for k in range(3)]; T_STILL = word_t("still"); T_BOX = word_t("box"); T_TWISTS = word_t("twists")
T_TAPE = word_t("tape"); T_FIGHTS = word_t("fights"); T_SIX = word_t("six"); T_HOLD = word_t("hold"); T_STOMPS = word_t("stomps")
T_WROTE = word_t("wrote"); T_WOULD = word_t("would")
