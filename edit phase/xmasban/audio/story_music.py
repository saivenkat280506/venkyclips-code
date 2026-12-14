# Original score for the short (TODO(story)), synthesized with instruments.py. Copied from the planes
# story_music.py: Band, phrase/bass/brushes/ticks/pad helpers and render() are reusable as they are.
import numpy as np
from dsp import ns, rng, pan, place, make_ir, convolve_st, integrated, hp
import instruments as I
import short_timeline as T

N = ns(T.DUR)
Q = 0.6                                  # quarter note at 100 bpm
F = I.m2f
R = rng(1943)


def _r():
    return rng(int(R.integers(1 << 30)))


# 4-bar tiptoe phrase (bar, beat, quarters, midi) and its chords
PHRASE = [
    (1, 0, .5, 74), (1, .5, .5, 77), (1, 1, .5, 81), (1, 1.5, .5, 80), (1, 2, 1, 81), (1, 3.5, .5, 74),
    (2, 0, .5, 76), (2, .5, .5, 77), (2, 1, .5, 79), (2, 1.5, .5, 77), (2, 2, 1, 76), (2, 3, 1, 73),
    (3, 0, .5, 70), (3, .5, .5, 74), (3, 1, .5, 77), (3, 1.5, .5, 76), (3, 2, .5, 74), (3, 2.5, .5, 70), (3, 3, 1, 74),
    (4, 0, .5, 73), (4, .5, .5, 76), (4, 1, .5, 79), (4, 1.5, .5, 76), (4, 2, 1.5, 73), (4, 3.5, .5, 69),
]
CH = [(38, 45, [62, 65, 69]), (33, 40, [61, 64, 67]), (34, 41, [62, 65, 70]), (33, 40, [61, 64, 67])]   # Dm A7 Bb A7

# TODO(story): music sections (name, start s, end s); MUSIC_TARGET below sets each one's level under the voice
SECTIONS = [("hook", 0.0, T.FLASH), ("story", T.FLASH, T.DUR)] if T.FLASH > 0 else [("story", 0.0, T.DUR)]


class Band:
    def __init__(self):
        self.tr, self.send, self.cues = {}, {}, []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0):
        if t >= T.DUR:
            return
        place(self.track(name, 0.15), pan(x, p) if np.ndim(x) == 1 else x, t, g)


def phrase(b, t0, bars, vel=0.6, inst="vibes", transpose=0, p=-0.25, gate=0.35):
    for (bar, beat, d, m) in PHRASE:
        if bar not in bars:
            continue
        t = t0 + (bars.index(bar)) * 4 * Q + beat * Q
        if inst == "vibes":
            x = I.vibes(F(m + transpose), vel * R.uniform(0.9, 1.05), _r(), dur=max(0.8, d * Q + 0.5), damp=d * Q * gate + 0.12, trem_depth=0.12)
        elif inst == "glock":
            x = I.glock(F(m + transpose + 12), vel * R.uniform(0.9, 1.05), _r(), dur=0.9)
        else:
            x = I.musicbox(F(m + transpose), vel * R.uniform(0.9, 1.05), _r(), dur=1.0)
        b.add(inst, x, t, p)


def bass(b, t0, bars, vel=0.75, walk=True):
    for k in range(bars):
        root, fifth, _ = CH[k % 4]
        tb = t0 + k * 4 * Q
        b.add("pluck", I.pluck(F(root), vel, _r(), dur=0.45, bright=0.45), tb, -0.1)
        b.add("pluck", I.pluck(F(fifth), vel * 0.8, _r(), dur=0.4, bright=0.45), tb + 2 * Q, -0.1)
        if walk:
            b.add("pluck", I.pluck(F(root + 12), vel * 0.55, _r(), dur=0.3, bright=0.5), tb + 1 * Q, -0.1)
            nxt = CH[(k + 1) % 4][0]
            b.add("pluck", I.pluck(F(nxt + 1 if nxt < root else nxt - 1), vel * 0.6, _r(), dur=0.3, bright=0.5), tb + 3.5 * Q, -0.1)


def brushes(b, t0, bars, vel=0.35):
    for k in range(bars * 4):
        t = t0 + k * Q
        b.add("brush", I.brush(vel if k % 2 else vel * 0.6, _r(), dur=0.3), t, 0.15)


def ticks(b, t0, t1, vel=0.3):
    t = t0
    while t < t1:
        b.add("tick", I.pluck(F(96), vel, _r(), dur=0.08, bright=0.9), t, 0.35)
        b.add("tick", I.pluck(F(91), vel * 0.7, _r(), dur=0.08, bright=0.9), t + Q / 2, 0.35)
        t += Q


def pad(b, t0, t1, ms, vel=0.4, att=0.4):
    b.add("pad", I.pad([F(m) for m in ms], t1 - t0, vel, _r(), att=att, rel=0.8), t0, 0.0)


def build():
    """TODO(story): score the story like the planes build() (hook button on the flash, a section per place, stops and
    hits on key words). Stub: the tiptoe march (pizzicato walk + brushes + vibes phrase) from the flash to the end."""
    b = Band()
    for name, send in [("vibes", 0.25), ("glock", 0.22), ("musicbox", 0.26), ("pluck", 0.16), ("brush", 0.1), ("tick", 0.12),
                       ("pad", 0.28), ("stab", 0.16), ("timpani", 0.2), ("cymbal", 0.18), ("triangle", 0.25)]:
        b.track(name, send)
        b.send[name] = send
    bar = 4 * Q
    if T.FLASH > 0:
        bass(b, 0.0, 2, 0.7)
        phrase(b, 0.0, [1, 2], 0.5, "glock")
        b.add("timpani", I.timpani(F(38), 0.6, _r()), T.FLASH, -0.1)
        b.cues.append((0.0, "hook: glock motif over pizzicato"))
    t = T.FLASH + 0.35 if T.FLASH > 0 else 0.0
    n = max(1, int((T.DUR - 0.5 - t) / bar))
    bass(b, t, n, 0.72)
    brushes(b, t, n, 0.3)
    for k in range(0, n, 4):
        phrase(b, t + k * bar, [1, 2, 3, 4][: max(1, min(4, n - k))], 0.55, "vibes")
    b.cues.append((t, "story: pizzicato walk, brushes, vibes tiptoe phrase"))
    end = np.ones(N)
    a = ns(T.DUR - 0.5)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b


TARGET = {"vibes": 0.0, "glock": -3.0, "musicbox": -1.5, "pluck": -1.0, "brush": -12.0, "tick": -10.0, "pad": -5.0,
          "stab": -3.0, "timpani": -4.0, "cymbal": -11.0, "triangle": -14.0}


def render(b, ref=-20.0):
    hall = make_ir(1.3, 7, pre=0.016, hf=1.4)
    dry, wet = np.zeros((2, N)), np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = 10 ** ((ref + TARGET.get(k, -6) - L) / 20)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet.mean(0), hall)
    return hp(out, 30, 2), levels


# ---- mix settings read by tools/audio/short_mix.py (moved here from planes_mix.py) ----
TITLE = "TODO title"
MUSIC_DESC = "original tiptoe score, D minor, 100 bpm"
MUSIC_TARGET = {"hook": -9.5, "story": -10.0}     # LU under the voice per section (after the -3 dB speech duck)
DIPS = []                                          # [(a s, b s, dB)] rides
