# Original score for "He Hired Mice to Run His Factory": a jaunty little D-mixolydian reel on plucks + music box over a drone,
# woodblock pulse like tiny feet; it keeps going through the 1 s subscribe hold (music bed stays), stops dead on the
# narrator's "Okay, no." (record scratch in the SFX), comes back for the jawbones and resolves on D.
import numpy as np
from dsp import ns, rng, pan, place, make_ir, convolve_st, integrated, hp
import instruments as I
import short_timeline as T

N = ns(T.DUR)
Q = 0.5                                  # quarter note at 120 bpm
F = I.m2f
R = rng(1825)


def _r():
    return rng(int(R.integers(1 << 30)))


# D mixolydian reel phrase: (bar, beat, quarters, midi)
PHRASE = [
    (1, 0, .5, 74), (1, .5, .5, 76), (1, 1, .5, 78), (1, 1.5, .5, 74), (1, 2, .5, 81), (1, 2.5, .5, 78), (1, 3, 1, 76),
    (2, 0, .5, 72), (2, .5, .5, 74), (2, 1, .5, 76), (2, 1.5, .5, 72), (2, 2, .5, 79), (2, 2.5, .5, 76), (2, 3, 1, 74),
    (3, 0, .5, 74), (3, .5, .5, 78), (3, 1, .5, 81), (3, 1.5, .5, 83), (3, 2, .5, 84), (3, 2.5, .5, 81), (3, 3, 1, 78),
    (4, 0, .5, 79), (4, .5, .5, 76), (4, 1, .5, 72), (4, 1.5, .5, 76), (4, 2, 1.5, 74), (4, 3.5, .5, 69),
]
CH = [(38, 45, [62, 66, 69]), (36, 43, [60, 64, 67]), (38, 45, [62, 66, 69]), (36, 43, [60, 64, 67])]
SECTIONS = [("hook", 0.0, T.FLASH), ("story", T.FLASH, T.LINE_T[10]), ("dream", T.LINE_T[10], T.LINE_T[13]), ("end", T.LINE_T[13], T.DUR)]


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


def zither(b, t0, bars, vel=0.55, transpose=0):
    for (bar, beat, d, m) in PHRASE:
        if bar not in bars:
            continue
        t = t0 + bars.index(bar) * 4 * Q + beat * Q
        b.add("pluck", I.pluck(F(m + transpose), vel * R.uniform(0.9, 1.05), _r(), dur=1.2, bright=0.7, pos=0.12), t, -0.25)
        if d >= 1:
            b.add("pluck", I.pluck(F(m + transpose - 12), vel * 0.5, _r(), dur=1.0, bright=0.6), t + 0.03, 0.2)


def woodblock(b, t0, t1, vel=0.3):
    t = t0
    while t < t1:
        b.add("tick", I.pluck(F(84), vel, _r(), dur=0.06, bright=0.95), t, 0.35)
        t += Q


def build():
    """reel on plucks + music box over a drone, woodblock pulse; through the hold; stop on "Okay"; back for the end"""
    b = Band()
    for name, send in [("vibes", 0.25), ("glock", 0.22), ("musicbox", 0.26), ("pluck", 0.2), ("brush", 0.1), ("tick", 0.12),
                       ("pad", 0.28), ("stab", 0.16), ("timpani", 0.2), ("cymbal", 0.18), ("triangle", 0.25)]:
        b.track(name, send)
    bar = 4 * Q
    zither(b, 0.0, [1], 0.5)
    b.add("timpani", I.timpani(F(38), 0.7, _r()), T.FLASH, -0.1)
    b.add("cymbal", I.cymbal(0.4, _r(), bright=0.5), T.FLASH, 0.1)
    b.cues.append((0.0, "hook: reel motif"))
    t = T.FLASH + 0.2
    stop = T.T_OKAY - 0.08
    n = int((stop - t) / bar)
    woodblock(b, t, t + n * bar, 0.28)
    for k in range(0, n, 4):
        zither(b, t + k * bar, [1, 2, 3, 4][: max(1, min(4, n - k))], 0.5)
        phrase(b, t + k * bar, [1, 2, 3, 4][: max(1, min(4, n - k))], 0.35, inst="musicbox", p=0.25)
    bass(b, t, n, 0.6)
    for k in range(n):
        root, fifth, ch = CH[k % 4]
        pad(b, t + k * bar, t + (k + 1) * bar, [root + 12] + ch, 0.25)
    b.cues.append((t, "story: reel + woodblock + drone, runs straight through the 1 s subscribe hold"))
    b.add("timpani", I.timpani(F(38), 0.8, _r(), dur=1.2), T.T_TEN2, 0.0)
    b.add("cymbal", I.cymbal(0.5, _r(), bright=0.6), T.T_RICHEST, 0.1)
    b.cues.append((stop, "dead stop for \"Okay, no.\""))
    t3 = T.LINE_T[13] - 0.05
    n3 = int((T.DUR - t3) / bar) + 1
    woodblock(b, t3, T.DUR - 0.6, 0.2)
    zither(b, t3, [3, 4, 1, 2][:n3], 0.45)
    pad(b, t3, T.DUR, [50, 62, 66, 69, 74], 0.35)
    b.add("glock", I.glock(F(86), 0.5, _r()), T.T_WOULD, 0.2)
    b.add("triangle", I.triangle(0.5, _r()), T.T_WHALE, 0.3)
    b.cues.append((t3, "end: reel back for the jawbones, resolves on D"))
    end = np.ones(N)
    a = ns(T.DUR - 0.5)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b


TARGET = {"vibes": 0.0, "glock": -3.0, "musicbox": -1.5, "pluck": 0.0, "brush": -12.0, "tick": -10.0, "pad": -5.0,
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
TITLE = "He Hired Mice to Run His Factory"
MUSIC_DESC = "original D-mixolydian reel, plucks + music box + drone, 120 bpm"
MUSIC_TARGET = {"hook": -9.5, "story": -10.5, "dream": -10.0, "end": -9.5}     # LU under the voice per section (after the -3 dB speech duck)
DIPS = []                                          # [(a s, b s, dB)] rides
