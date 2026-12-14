# Story-specific part of the sound timeline (TODO(story)): the set of every shot (= story.ts SETS, one per script
# line) and the key word times the cues hit. Imported by tools/audio/short_timeline.py, which supplies FPS, word_t,
# fr, A (cut frames), LINE_T, FLASH, DUR ... See recreation/planes that never came back/audio/story_timeline.py.
from short_timeline import FPS, word_t, fr, A, LINE_T  # noqa: F401

SETS = ["main"] * len(A)          # TODO(story): e.g. ["air", "air", "hangar", ...]
# TODO(story): key words, e.g. T_BANG = word_t("bang"); T_TWO = word_t("two", 1)
