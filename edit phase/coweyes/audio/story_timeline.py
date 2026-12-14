# Story-specific part of the sound timeline (TODO(story)): the set of every shot (= story.ts SETS, one per script
# line) and the key word times the cues hit. Imported by tools/audio/short_timeline.py, which supplies FPS, word_t,
# fr, A (cut frames), LINE_T, FLASH, DUR ... See recreation/planes that never came back/audio/story_timeline.py.
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["kraal", "kraal", "savanna", "savanna", "kraal", "savanna", "kraal", "kraal", "kraal", "kraal",
        "field", "savanna", "field", "camp", "savanna", "kraal", "kraal"]

# key words (word_t counts across the whole script)
T_END = word_t("end")
T_LIONS = word_t("lions")
T_NIGHT = word_t("night")
T_BY = word_t("by")
T_PAINTS = word_t("paints")
T_TWO = word_t("two")
T_GIANT = word_t("giant")
T_BREAKFAST = word_t("breakfast")
T_AND11 = word_t("and", 3)
T_KEEPS = word_t("keeps")
T_DISAPPEAR = word_t("disappearing")
T_FIFTEEN = word_t("fifteen")
T_FOUR = word_t("four", 1)
T_NOT = word_t("not")
T_WHEN = word_t("when")
T_SEEN = word_t("seen")
T_GIVES = word_t("gives")
T_FIRST = word_t("first")
T_HOLD0, T_HOLD1 = 34.125, 35.125          # story.ts: the 1 s silent PLEASE SUBSCRIBE hold
