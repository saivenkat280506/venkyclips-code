# Story part of the sound timeline for drydock: the set of every shot (= story.ts SETS) and the key word times the cues hit
# (wl(line, word) = story.ts wl). HOLD_A / HOLD_B = the 1 s silent PLEASE SUBSCRIBE hold (story.ts T_HOLD0/T_HOLD1):
# voice (spliced silence, voice/add_hold.py) and SFX silent; no music in this short.
# story.ts TOTAL = ceil((VOICE_S + 0.5) * FPS) (0.5 s tail, not the generic 0.8 s): TOTAL / DUR are overridden here.
import math
from short_timeline import FPS, word_t, fr, A, LINE_T, WORDS, VOICE_S, _norm  # noqa: F401

TOTAL = math.ceil(round((VOICE_S + 0.5) * FPS, 6))
DUR = TOTAL / FPS

SETS = ["dock", "dock", "under", "dock", "court", "court", "dock", "dock", "dock", "dock", "dock", "dock", "dock", "dock", "bath",
        "dock", "dock", "dock"]
HOLD_A, HOLD_B = 37.67, 38.67


def wl(line, word, n=0):
    m = [w["s"] for w in WORDS if w["line"] == line and _norm(w["w"]) == _norm(word)]
    if not m:
        raise KeyError(f"no word {word} on line {line}")
    return m[min(n, len(m) - 1)]


def sf(t):
    return round(t * FPS)


T_DIG0, T_BIG0, T_SIT0, T_AIR0 = wl(0, "digging"), wl(0, "big"), wl(0, "sit"), wl(0, "air.")
T_CHINA, T_DRAGON1 = wl(1, "china,"), wl(1, "dragon")
T_BOTTOMS, T_ROT = wl(2, "bottoms"), wl(2, "rot")
T_HOW, T_NEVER, T_LAKE3 = wl(3, "how"), wl(3, "never"), wl(3, "lake?")
T_COURT, T_SEND, T_DIVERS, T_WITH4, T_HAMMERS = wl(4, "court"), wl(4, "send"), wl(4, "divers!"), wl(4, "with"), wl(4, "hammers?")
T_UNDERW, T_GOOD, T_LUCK = wl(4, "under"), wl(4, "good"), wl(4, "luck.")
T_THEN5, T_QUIET, T_IDEA = wl(5, "then"), wl(5, "quiet"), wl(5, "idea.")
T_DIG6, T_WHOLE6 = wl(6, "dig"), wl(6, "whole")
T_ROWS, T_POSTS, T_HEAVY, T_BEAMS7, T_TOP7 = wl(7, "rows"), wl(7, "posts,"), wl(7, "heavy"), wl(7, "beams"), wl(7, "top.")
T_OPEN8, T_PIT8, T_POUR = wl(8, "open"), wl(8, "pit,"), wl(8, "pour")
T_FLOATS9, T_CLOSE, T_GATE = wl(9, "floats"), wl(9, "close"), wl(9, "gate.")
T_TURN, T_PUMP, T_DRY10 = wl(10, "turn"), wl(10, "pump"), wl(10, "dry.")
T_SINKS, T_SETTLES, T_BEAMS11 = wl(11, "sinks"), wl(11, "settles"), wl(11, "beams.")
T_HANG, T_CARP, T_UNDERN = wl(12, "hanging"), wl(12, "carpenters"), wl(12, "underneath.")
T_WHY, T_TAKE, T_CATCH = wl(13, "why"), wl(13, "take"), wl(13, "catch")
T_PULLING, T_PLUG, T_TOY = wl(14, "pulling"), wl(14, "plug"), wl(14, "toy")
T_LET, T_BACK, T_OUT, T_FLOATS15 = wl(15, "let"), wl(15, "back"), wl(15, "out"), wl(15, "floats.")
T_ROOF, T_PIT16, T_GARAGE = wl(16, "roof"), wl(16, "pit."), wl(16, "garage.")
T_GENIUS, T_BATHTUB, T_FOLLOW = wl(17, "genius,"), wl(17, "bathtub?"), wl(17, "follow")

# story.ts frames / event times
F_HOOK_B, F_HOOK_C = sf(T_BIG0) - 2, sf(T_SIT0) - 8          # hook: close on the dragon head, flash-forward under the belly
F_DIVER = sf(T_WITH4) - 4                                     # court -> the diver gag under the lake
GATE_UP = (T_OPEN8 - 0.05, T_PIT8 + 0.15)                     # gateK line 8: planks hauled up
POUR = (T_PIT8, fr(A[9]) + 0.15)                              # pitLevel line 8: the lake pours in
GATE_DOWN = (T_CLOSE - 0.1, T_GATE + 0.12)                    # gateK line 9: planks drop, thud at the end
BOAT_IN = (fr(A[9]) - 0.2, T_CLOSE - 0.2)                     # boatPose line 9: glides in
PUMP_ON = (T_TURN - 0.25, T_TURN + 0.4)                       # pumpOn line 10 ramp up
PUMP_DOWN = (HOLD_A - 0.4, HOLD_A + 0.3)                       # pumpOn line 11: 1 -> 0.15 into the hold
LAND = T_SETTLES                                              # boat lands on the beams (pitLevel passes LAND_LEVEL)
PLANK_UP0, PLANK_DROP = HOLD_A - 0.45, HOLD_B - 0.12          # the PLEASE SUBSCRIBE plank
PLANK_HIT = HOLD_B + 0.13                                     # it tips and drops out of view before the cut at A[12] (38.87)
REPAIR = (T_HANG, fr(A[13]))                                  # repairK line 12: hammering
DRAIN = (T_TAKE - 0.1, T_CATCH + 0.05)                        # line 13 replay drain; caught on "catch"
PLUG_OUT = T_PULLING + 0.05
BATH_DRAIN = (T_PULLING + 0.35, T_TOY + 0.6)
REFILL = (T_LET + 0.1, T_OUT + 0.2)                           # line 15 the lake back in
ROOF = (fr(A[16]) + 0.1, T_PIT16 + 0.1)                       # line 16 roof built
