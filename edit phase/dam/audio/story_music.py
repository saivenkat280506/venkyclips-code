# Original score for "The Worker Who Cut a Dam Into Three": a light comic D-major-pentatonic tune on a guzheng-like pluck
# (grace-note slides) over open-fifth plucked drones, woodblock + temple-block pulse. Runs through the 1 s subscribe hold
# (music bed stays), stops dead before "The hole is closed.", comes back softly on "Why?" and resolves on a D chord.
import numpy as np
from dsp import ns, rng, pan, place, make_ir, convolve_st, integrated, hp
import instruments as I
import short_timeline as T

N = ns(T.DUR)
Q = 60 / 108                             # quarter note at 108 bpm
F = I.m2f
R = rng(1048)


def _r():
    return rng(int(R.integers(1 << 30)))


# D major pentatonic (D E F# A B) "plum blossom" phrase on a guzheng-like pluck: (bar, beat, quarters, midi)
PHRASE = [
    (1, 0, .5, 74), (1, .5, .5, 76), (1, 1, 1, 78), (1, 2, .5, 81), (1, 2.5, .5, 78), (1, 3, 1, 76),
    (2, 0, .5, 74), (2, .5, .5, 71), (2, 1, 1, 69), (2, 2, .5, 71), (2, 2.5, .5, 74), (2, 3, 1, 76),
    (3, 0, .5, 81), (3, .5, .5, 83), (3, 1, 1, 81), (3, 2, .5, 78), (3, 2.5, .5, 76), (3, 3, 1, 78),
    (4, 0, .5, 76), (4, .5, .5, 74), (4, 1, .5, 71), (4, 1.5, .5, 69), (4, 2, 1.5, 74), (4, 3.5, .5, 69),
]
CH = [(38, 45), (33, 40), (35, 42), (33, 40)]          # D, A, B(m), A drones (open fifths, no thirds = pentatonic colour)
T_STOP = T.T_THE_HOLE - 0.12                           # dead stop before "The hole is closed."
T_BACK = T.T_WHY - 0.05
SECTIONS = [("hook", 0.0, T.FLASH), ("story", T.FLASH, T_STOP), ("reveal", T_STOP, T_BACK), ("end", T_BACK, T.DUR)]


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


def zither(b, t0, bars, vel=0.55, transpose=0, grace=True):
    """the tune on the guzheng-like pluck; long notes get a grace note from below (the slide)"""
    for (bar, beat, d, m) in PHRASE:
        if bar not in bars:
            continue
        t = t0 + bars.index(bar) * 4 * Q + beat * Q
        if grace and d >= 1:
            b.add("pluck", I.pluck(F(m + transpose - 2), vel * 0.45, _r(), dur=0.2, bright=0.75, pos=0.1), t - 0.06, -0.25)
        b.add("pluck", I.pluck(F(m + transpose), vel * R.uniform(0.9, 1.05), _r(), dur=1.3, bright=0.72, pos=0.1), t, -0.25)


def drones(b, t0, bars, vel=0.6):
    for k in range(bars):
        root, fifth = CH[k % 4]
        tb = t0 + k * 4 * Q
        b.add("bass", I.pluck(F(root), vel, _r(), dur=1.0, bright=0.4), tb, 0.1)
        b.add("bass", I.pluck(F(fifth), vel * 0.7, _r(), dur=0.8, bright=0.4), tb + 2 * Q, 0.1)
        b.add("bass", I.pluck(F(root + 12), vel * 0.5, _r(), dur=0.5, bright=0.5), tb + 3 * Q, 0.1)


def blocks(b, t0, t1, vel=0.3):
    """woodblock on every beat, temple block on the off-beat of 2 and 4"""
    t, k = t0, 0
    while t < t1:
        b.add("tick", I.pluck(F(84), vel * (1.0 if k % 2 == 0 else 0.75), _r(), dur=0.06, bright=0.95), t, 0.35)
        if k % 2 == 1:
            b.add("block", I.pluck(F(72), vel * 0.8, _r(), dur=0.09, bright=0.9), t + Q / 2, -0.35)
        t += Q
        k += 1


def gliss(b, t, ms, step=0.035, vel=0.4):
    for k, m in enumerate(ms):
        b.add("pluck", I.pluck(F(m), vel, _r(), dur=0.6, bright=0.8, pos=0.1), t + k * step, -0.2)


PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]


def build():
    """pentatonic tune + drones + blocks from the flash; through the hold; stop before the reveal; soft return; D chord"""
    b = Band()
    for name, send in [("pluck", 0.22), ("bass", 0.15), ("tick", 0.12), ("block", 0.14), ("pad", 0.28), ("glock", 0.22),
                       ("timpani", 0.2), ("triangle", 0.25)]:
        b.track(name, send)
    bar = 4 * Q
    zither(b, 0.0, [1], 0.5)
    gliss(b, T.FLASH - 0.4, PENTA, 0.035, 0.35)
    b.add("timpani", I.timpani(F(38), 0.6, _r()), T.FLASH, -0.1)
    b.cues.append((0.0, "hook: pentatonic motif, upward guzheng sweep into the flash"))
    t = T.FLASH + 0.2
    n = int((T_STOP - t) / bar)
    tune_end = t + n * bar
    blocks(b, t, T_STOP, 0.28)
    for k in range(0, n, 4):
        zither(b, t + k * bar, [1, 2, 3, 4][: max(1, min(4, n - k))], 0.5)
    drones(b, t, n + 1, 0.55)
    if tune_end < T_STOP - 0.3:                              # fill the last partial bar with the motif
        zither(b, tune_end, [1], 0.45)
    pad(b, t, T_STOP, [50, 57, 62, 69], 0.2, att=1.0)
    b.cues.append((t, "story: tune + drones + wood/temple blocks, runs straight through the 1 s subscribe hold"))
    b.add("triangle", I.triangle(0.4, _r()), T.T_TEASPOONS + 0.1, 0.3)
    gliss(b, T.T_BIGGER, PENTA[::-1][:8], 0.05, 0.3)
    b.cues.append((T.T_BIGGER, "downward sweep: the hole gets bigger"))
    stop = np.ones(N)
    a = ns(T_STOP)
    stop[a:] = 0.0
    stop[a - ns(0.06):a] = np.linspace(1, 0, ns(0.06))
    for k in b.tr:
        b.tr[k] *= stop[None, :]
    b.cues.append((T_STOP, 'dead stop before "The hole is closed."'))
    t3 = T_BACK
    n3 = int((T.DUR - 2.5 - t3) / bar)
    for k, bb in enumerate([3, 4, 1, 2, 3, 4][:n3]):
        zither(b, t3 + k * bar, [bb], 0.38)
    blocks(b, t3 + 2 * bar, T.DUR - 3.0, 0.18)
    drones(b, t3, n3, 0.4)
    tf = t3 + n3 * bar
    b.add("bass", I.pluck(F(38), 0.6, _r(), dur=2.5, bright=0.4), tf, 0.1)
    for k, m in enumerate([62, 66, 69, 74, 78]):
        b.add("pluck", I.pluck(F(m), 0.4, _r(), dur=2.5, bright=0.6, pos=0.1), tf + 0.04 * k, -0.2)
    pad(b, tf, T.DUR, [50, 62, 66, 69, 74], 0.3, att=0.3)
    b.add("glock", I.glock(F(86), 0.45, _r()), tf, 0.2)
    b.cues.append((t3, "end: soft return on \"Why?\", resolves on a D major chord"))
    end = np.ones(N)
    a = ns(T.DUR - 0.5)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b


TARGET = {"pluck": 0.0, "bass": -4.0, "tick": -10.0, "block": -11.0, "pad": -9.0, "glock": -6.0, "timpani": -5.0, "triangle": -14.0}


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
TITLE = "The Worker Who Cut a Dam Into Three"
MUSIC_DESC = "original light comic D-major-pentatonic tune, guzheng-like pluck + wood/temple blocks, 108 bpm"
MUSIC_TARGET = {"hook": -9.5, "story": -10.5, "reveal": -40.0, "end": -10.0}     # LU under the voice per section (after the -3 dB speech duck); reveal = music stopped (only the reverb tail, kept down)
DIPS = []                                          # [(a s, b s, dB)] rides
