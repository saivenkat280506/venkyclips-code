# Story-specific part of the sound timeline (TODO(story)): the set of every shot (= story.ts SETS, one per script
# line) and the key word times the cues hit. Imported by tools/audio/short_timeline.py, which supplies FPS, word_t,
# fr, A (cut frames), LINE_T, FLASH, DUR ... See recreation/planes that never came back/audio/story_timeline.py.
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["courtyard", "court", "sanctum", "worksite", "axis", "kund", "mandapa", "sanctum", "sunrise", "sunrise", "monument", "kund"]
T_HOLD_A, T_HOLD_B = 21.46, 22.46
T_CORD = word_t("finger")
T_SUN = word_t("sun", 1)
T_RAYS = word_t("rays")
