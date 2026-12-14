# Story part of the sound timeline: the set of every shot (= story.ts SETS) and the key word times the cues hit.
# HOLD_A / HOLD_B = the 1 s silent PLEASE SUBSCRIBE hold (story.ts T_HOLD0/T_HOLD1): voice and SFX silent, music bed stays.
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS  # noqa: F401

SETS = ["dyke", "dyke", "dyke", "dyke", "dyke", "pav", "dyke", "dyke", "pav", "dyke", "dyke", "dyke", "study", "study", "storm",
        "study", "dyke"]
HOLD_A, HOLD_B = 39.97, 40.97
F_FARM1 = (round(word_t("burst") * FPS) - 8) / FPS     # line 1 cuts from the breach aerial to the drowned hamlet

T_THREE0 = word_t("three"); T_BURST = word_t("burst"); T_CREWS = word_t("crews"); T_SIXTY = word_t("sixty")
T_SHAKES = word_t("shakes"); T_NEVER = word_t("never"); T_CUT4 = word_t("cut", 1); T_SINK4 = word_t("sink")
T_LAUGH = word_t("laugh"); T_TEASPOONS = word_t("teaspoons"); T_SINKS = word_t("sinks"); T_ANYWAY = word_t("anyway")
T_CARRIES = word_t("carries"); T_TWIG = word_t("twig"); T_HOLE = word_t("hole"); T_BIGGER = word_t("bigger")
T_LOSES = word_t("loses"); T_JOB = word_t("job"); T_BOSS = word_t("boss")
T_DOWN9 = word_t("down"); T_POURS = word_t("pours"); T_HALF = word_t("half")
T_DROPS = word_t("drops"); T_NOW10 = word_t("now"); T_TRICKLE = word_t("trickle")
T_THIRD = word_t("third"); T_IN11 = [w["s"] for w in WORDS if w["line"] == 11 and w["w"] == "in"][0]
T_DRY = word_t("dry"); T_CLOSED = word_t("closed"); T_HOLE2 = word_t("hole", 1)
T_THE_HOLE = [w["s"] for w in WORDS if w["line"] == 11 and w["w"] == "The"][-1]   # "The hole is closed": music stops before it
T_WHY = word_t("why", 1); T_FLOATS = word_t("floats")
T_EACH = word_t("each"); T_FIGHTS13 = word_t("fights", 1); T_THROUGH = word_t("through")
T_SHUT = word_t("shutting"); T_DOOR = word_t("door"); T_STORM = word_t("storm"); T_CRACK = word_t("crack"); T_TIME = word_t("time")
T_SHEN = word_t("shen"); T_WROTE = word_t("wrote"); T_NAME = word_t("name")
T_WOULD = word_t("would"); T_HIM = word_t("him"); T_FOLLOW = word_t("follow")

# story.ts event times
CHOPS = [1.2, T_THREE0 + 0.02]                         # hook axe strikes
T_ROLL0, T_SPLASH, T_DRIFT = T_SINKS + 0.1, T_ANYWAY + 0.05, T_CARRIES - 0.25
LAND = [T_DOWN9 + 0.05, T_DROPS + 0.2, T_IN11 + 0.35]  # the three pieces land (piece 3 lowered over 1.3 s)
LAND14 = [T_EACH + 0.25, T_FIGHTS13 + 0.1, T_THROUGH - 0.1]
BANNER_UP0, BANNER_GUST = HOLD_A - 0.45, HOLD_B - 0.12
DOOR_STEPS = [T_SHUT, T_DOOR, T_STORM, T_CRACK, T_TIME]
