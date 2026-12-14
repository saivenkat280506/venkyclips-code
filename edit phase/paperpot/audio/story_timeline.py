# Story-specific part of the sound timeline: the set of every shot (= story.ts SETS, one per script line) and the
# key word times the cues hit. Imported by tools/audio/short_timeline.py (FPS, word_t, fr, A, LINE_T, FLASH, DUR ...).
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["yard", "kitchen", "square", "kitchen", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard", "yard",
        "kitchen", "yard", "kitchen", "hall", "square", "yard"]
T_PAPER0 = word_t("paper"); T_KITCHEN = word_t("kitchen"); T_WHY = word_t("why"); T_STATUE = word_t("statue"); T_NOSE = word_t("nose")
T_SHEET = word_t("sheet"); T_FOLDS = word_t("folds"); T_FILLS = word_t("fills")
T_LAUGHS = word_t("laughs"); T_SLIPS = word_t("slips"); T_DRAGS = word_t("drags"); T_CHAIR = word_t("chair")
T_BURNED = word_t("burned"); T_TOAST = word_t("toast"); T_BLACK = word_t("black"); T_STOPS = word_t("stops")
T_LITTLE = word_t("little"); T_BIG = word_t("big"); T_BOILING = word_t("boiling", 1)
T_WITCH = word_t("witchcraft"); T_GRABS = word_t("grabs"); T_WHOOSH = word_t("whoosh"); T_BROWS = word_t("eyebrows")
T_EXCUSE = word_t("excuse"); T_HAPPY = word_t("happy"); T_HOTTER = word_t("hotter"); T_STEAL = word_t("stealing")
T_BALLOON = word_t("balloon"); T_CANDLE = word_t("candle"); T_TASTES = word_t("tastes"); T_SECONDS = word_t("seconds")
T_CHARGES = word_t("charges"); T_NOSE2 = word_t("nose", 1); T_WOULD = word_t("would", 1); T_FOLLOW = word_t("follow")
