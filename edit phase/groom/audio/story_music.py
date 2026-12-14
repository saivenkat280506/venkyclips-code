# No background music in this short (user, 11 Dec 2026: mix with tools/audio/run.py --no-music).
# Minimal stub with the API short_mix.py expects: SECTIONS, build(), render(), MUSIC_TARGET, DIPS, TITLE, MUSIC_DESC.
import numpy as np
from dsp import ns
import short_timeline as T

N = ns(T.DUR)
SECTIONS = [("story", 0.0, T.DUR)]
TITLE = "The King's Most Wanted Job Was Wiping His Bottom"
MUSIC_DESC = "none (no background music)"
MUSIC_TARGET = {"story": -40.0}
DIPS = []


class Band:
    def __init__(self):
        self.tr, self.send, self.cues = {}, {}, []


def build():
    return Band()


def render(b, ref=-20.0):
    return np.zeros((2, N)), {}
