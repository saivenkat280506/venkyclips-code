# Sound effects + ambience beds of the short as a cue list timed to the picture (tools/audio/short_timeline.py),
# rendered into one stereo SFX stem. Level convention: each EVENT has a naive level (LU vs the voice, max momentary)
# and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not. Copied from the planes story_sfx.py.
# Drydock: lake lapping, spades, court murmur + the divers gag, mallets and saws, the sluice gate and the lake pouring in,
# the gate thud, treadle chain pumps (clack rate follows story.ts pumpOn), the boat creaking onto the beams, drips and
# hammering under the hull, the bath drain, roof hammering, a ding on the question. SFX silent through the subscribe hold.
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, pan, st, place, fades, make_ir, convolve_st, momentary_max,
                 integrated, colored, smooth_noise, modal, phase)
import sfx_gen as G
import short_timeline as T

N = ns(T.DUR)
SFX_DB = -6.0


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send = kind, p, extra, lpf, send
        self.post = None                     # optional post-level envelope fn(x, t0) -> x (beds that follow the picture)
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


# ---------------- generators ----------------
def engine_drone(dur, r, near=1.0, fade_in=1.0):
    """four radial engines idling / taxiing: low firing harmonics, prop beat, exhaust noise"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, f0 in enumerate([46.0, 47.3, 45.2, 48.1]):
        wob = 1 + 0.01 * np.sin(2 * np.pi * r.uniform(0.2, 0.5) * t)
        ph = phase(f0 * wob)
        for h in range(1, 9):
            y += (0.8 / h) * np.sin(h * ph + r.uniform(0, 6.28))
    y *= 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11.5 * t))          # prop chop
    y += 0.5 * lp(colored(n, r, 0.9), 600, 2) * (0.7 + 0.3 * smooth_noise(n, r, 3))
    y = lp(y, 900 + 2500 * near, 2)
    env = np.minimum(1, t / max(fade_in, 0.01)) * np.minimum(1, (dur - t) / 0.4)
    return y * env


def chalk(r, dur=0.16):
    """chalk on aluminium: scratchy band noise with a squeak"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.minimum(1, t / dur)) ** 0.6
    grit = bp(r.standard_normal(n), 2200, 7500, 2) * (0.6 + 0.4 * (np.sin(2 * np.pi * r.uniform(60, 90) * t) > 0))
    sq = np.sin(phase(r.uniform(2600, 3400) * (1 + 0.05 * np.sin(2 * np.pi * 14 * t)))) * 0.25 * np.exp(-((t - dur * 0.5) / (dur * 0.25)) ** 2)
    return fades((grit + sq) * env, 0.002, 0.01)


def pop(r):
    """a soft cartoon pop (ring appearing)"""
    d = 0.09
    t = tt(d)
    return np.sin(phase(900 * (1 + 1.6 * np.exp(-t / 0.012)))) * np.exp(-t / 0.02) * 0.8


def pin(r):
    """push pin into cork board: tiny click + soft thup"""
    d = 0.12
    t = tt(d)
    click = hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0015)
    thup = np.sin(phase(r.uniform(220, 300))) * np.exp(-t / 0.02)
    return click * 0.6 + thup * 0.7


def plate_clank(r, k=0):
    """armour plate dropped on the scale platform: heavy steel slam + ring + springy scale"""
    d = 1.4
    t = tt(d)
    ring = modal(d, [(310 + 20 * k, 1.0, 0.25), (742, 0.6, 0.18), (1290, 0.45, 0.12), (2110, 0.3, 0.07), (3380, 0.18, 0.04)], r)
    slam = np.exp(-t / 0.06) * np.sin(phase(68 * (1 + 0.5 * np.exp(-t / 0.01)))) * 2.0
    hit = bp(r.standard_normal(len(t)), 300, 5000, 1) * np.exp(-t / 0.006)
    spring = np.sin(phase(140 + 40 * np.exp(-t / 0.2))) * np.exp(-t / 0.35) * 0.25 * np.sin(2 * np.pi * 9 * t)
    return fades(ring * 0.6 + slam + hit + spring, 0, 0.1)


def glass_crack(r):
    d = 0.6
    y = np.zeros(ns(d))
    for i in range(14):
        G._place_mono(y, G.clink(r, r.uniform(2500, 7000), 0.1) * r.uniform(0.3, 1.0), i * 0.012 + abs(r.normal(0, 0.02)))
    t = tt(d)
    y += bp(r.standard_normal(len(t)), 2000, 9000, 1) * np.exp(-t / 0.04) * 0.6
    return y


def bin_clatter(r):
    d = 1.0
    y = np.zeros(ns(d))
    t = tt(d)
    can = modal(d, [(420, 1.0, 0.3), (980, 0.7, 0.2), (1730, 0.4, 0.12), (2650, 0.25, 0.07)], r) * 0.7
    G._place_mono(y, can, 0.0)
    for i in range(10):
        G._place_mono(y, G.clink(r, r.uniform(900, 3000), 0.12) * r.uniform(0.3, 0.9), 0.02 + i * 0.045 + r.uniform(0, 0.03))
    return y


def scribble(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    env = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 5.5 * t))
    return bp(r.standard_normal(n), 1500, 5000, 2) * env * np.minimum(1, (dur - t) / 0.05) * 0.6


def shimmer(r):
    d = 1.2
    t = tt(d)
    f = r.uniform(2400, 3600)
    return (np.sin(phase(f)) + 0.4 * np.sin(phase(f * 2.01))) * np.exp(-t / 0.35) * (1 - np.exp(-t / 0.01)) * 0.4


def room(dur, r, tick=False):
    n = ns(dur)
    x = st(lp(colored(n, r, 1.0), 400, 2) * 0.5 + bp(colored(n, r, 0.5), 300, 2500, 1) * 0.05)
    if tick:
        for k in range(int(dur)):
            place(x, pan(G.clink(r, 2900, 0.05, 0.4) * 0.5, 0.4), k + 0.13)
    return x


def air_bed(dur, r, drone=0.15):
    n = ns(dur)
    x = G.breeze(dur, r, 0.9, 0.15, 900)
    x += pan(G.bird_chirps(dur, r, 0.35, "sparrow") * 0.07, 0.5)
    x += st(engine_drone(dur, r, 0.0, 2.0) * drone)                # a far bomber running up
    return x


def dusk_bed(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.6, 0.1, 600)
    x += st(G.crickets(dur, r, 4) * 0.05)
    x += st(engine_drone(dur, r, 0.0, 1.5) * 0.12)                 # planes still out there
    return x


def _f(x, fi=0.25, fo=0.35):
    return fades(x, fi, fo)


# ---------------- drydock generators ----------------
def _interp_db(pts, t):
    ts, ds = zip(*pts)
    return 10 ** (np.interp(t, ts, ds) / 20)


def _env(pts):
    return lambda x, t0: x * _interp_db(pts, t0 + np.arange(x.shape[-1]) / SR)[None, :]


def _sm(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


def _prog(t, a, b):
    return np.clip((t - a) / (b - a), 0, 1)


def spade(r):
    """spade into wet earth: grit scrape, dull chunk, a clod thrown"""
    d = 0.7
    t = tt(d)
    n = len(t)
    scrape = bp(r.standard_normal(n), 900, 5000, 2) * np.exp(-t / 0.06) * 0.7
    chunk = np.sin(phase(r.uniform(90, 130) * (1 + 0.4 * np.exp(-t / 0.01)))) * np.exp(-t / 0.05) * 1.2
    clod = lp(r.standard_normal(n), 600, 2) * np.exp(-np.maximum(t - 0.38, 0) / 0.04) * (t > 0.38) * 0.9
    return fades(scrape + chunk + clod, 0.002, 0.05)


def spades(dur, r, rate=1.6, diggers=4):
    y = np.zeros((2, ns(dur)))
    for k in range(diggers):
        tm, p = r.uniform(0, 0.6), r.uniform(-0.7, 0.7)
        while tm < dur - 0.7:
            place(y, pan(spade(r) * r.uniform(0.4, 1.0), p), tm)
            tm += 1 / rate * r.uniform(0.85, 1.2)
    return y


def lake_bed(dur, r, close=0.4, birds=0.3):
    x = G.water_bed(dur, r, close=close, slosh_rate=0.5) * 0.7 + G.breeze(dur, r, 0.6, 0.12, 800)
    return x + pan(G.bird_chirps(dur, r, birds, "sparrow") * 0.06, 0.4)


def under_bed(dur, r):
    """under the lake: muffled rumble + slow bubbles"""
    n = ns(dur)
    x = st(lp(colored(n, r, 1.5), 250, 2) * (0.8 + 0.2 * smooth_noise(n, r, 0.6)))
    for ch in range(2):
        x[ch] += lp(G.bubbles(dur, r, 6, 200, 1200, (0.01, 0.04)), 1500, 2) * 0.8
    return x


def murmur(dur, r, people=6):
    """the court arguing: overlapping far voices in a hall"""
    y = np.zeros((2, ns(dur)))
    for k in range(people):
        x = G.babble(dur, r, r.uniform(95, 170), r.uniform(0.9, 1.1), rate=r.uniform(3.8, 5.0), active=0.8)
        place(y, pan(x * r.uniform(0.5, 1.0), r.uniform(-0.8, 0.8)), 0.0)
    return y + room(dur, r) * 0.3


def bonk(r):
    """hammer under water: dull muffled clonk"""
    d = 0.5
    t = tt(d)
    y = modal(d, [(r.uniform(150, 200), 1.0, 0.08), (r.uniform(420, 520), 0.5, 0.04)], r)
    return lp(y + np.exp(-t / 0.03) * np.sin(phase(70)) * 0.8, 700, 2)


def bubble_burst(r, d=0.9):
    t = tt(d)
    return G.bubbles(d, r, 400 * np.exp(-t / 0.3) + 10, 250, 1800, (0.008, 0.03), np.exp(-t / 0.5), rise=(6, 18))


def mallet(r):
    """wooden mallet driving a post: thock + post thump"""
    d = 0.5
    t = tt(d)
    th = modal(d, [(r.uniform(260, 330), 1.0, 0.06), (r.uniform(700, 820), 0.6, 0.03), (1600, 0.3, 0.015)], r)
    hit = bp(r.standard_normal(len(t)), 500, 5000, 1) * np.exp(-t / 0.005)
    post = np.exp(-t / 0.07) * np.sin(phase(75 * (1 + 0.3 * np.exp(-t / 0.01)))) * 1.1
    return fades(th + hit * 0.8 + post, 0, 0.05)


def series(dur, r, gen, rate, pans=(-0.6, 0.6), jitter=0.2, start=0.0):
    y = np.zeros((2, ns(dur + 1.0)))
    tm = start
    while tm < dur:
        place(y, pan(gen(r) * r.uniform(0.6, 1.0), r.uniform(*pans)), tm)
        tm += 1 / rate * r.uniform(1 - jitter, 1 + jitter)
    return y


def saw(dur, r, rate=2.6):
    """hand saw through a beam: push/pull strokes of rasping noise"""
    n = ns(dur)
    t = np.arange(n) / SR
    stroke = np.abs(np.sin(np.pi * rate * t)) ** 1.5
    pitch = 1 + 0.3 * np.sign(np.sin(2 * np.pi * rate / 2 * t))
    y = bp(r.standard_normal(n), 1800, 6500, 2) * stroke * 0.7 + np.sin(phase(r.uniform(180, 220) * pitch * (1 + 3 * np.abs(np.sin(2 * np.pi * 37 * t))))) * stroke * 0.08
    return fades(y, 0.03, 0.08)


def beam_thud(r):
    d = 0.9
    t = tt(d)
    y = modal(d, [(120, 1.0, 0.15), (310, 0.6, 0.08), (700, 0.3, 0.04)], r) + np.exp(-t / 0.12) * np.sin(phase(55)) * 1.6
    return fades(y + bp(r.standard_normal(len(t)), 300, 4000, 1) * np.exp(-t / 0.01) * 0.6, 0, 0.1)


def gate_creak(r, dur):
    """sluice planks hauled up: wooden creak + rope/windlass ratchet"""
    y = G.creak(dur, r, 60, 120, scale=1.0) * 0.8
    y += G.rattle(dur, r, 9.0) * 0.25
    return fades(y, 0.05, 0.1)


def pour(dur, r, peak=0.5):
    """the lake rushing through the gate into the pit: roar that swells then eases (peak = fraction of dur)"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / (peak * dur), 0, 1) ** 0.5 * np.clip((dur - t) / ((1 - peak) * dur), 0.15, 1)
    x = G.water_bed(dur, r, close=1.0, slosh_rate=2.0)
    for ch in range(2):
        x[ch] += bp(colored(n, r, 0.4), 400, 6000, 1) * 0.5 + lp(colored(n, r, 1.6), 200, 2) * 1.0
    return x * env[None, :]


def clack(r):
    """one wooden pallet of the chain pump clacking over the sprocket"""
    d = 0.12
    return modal(d, [(r.uniform(900, 1200), 1.0, 0.015), (r.uniform(2200, 2800), 0.5, 0.008), (400, 0.4, 0.02)], r)


def pump_bed(t0, t1, r):
    """three treadle chain pumps: clacks at a rate that follows story.ts pumpOn, plus water spilling at the outlets"""
    dur = t1 - t0
    n = ns(dur)
    ts = t0 + np.arange(n) / SR
    on = np.where(ts < T.A[11] / T.FPS, _sm(_prog(ts, *T.PUMP_ON)), 1 - _sm(_prog(ts, *T.PUMP_DOWN)) * 0.85)
    y = np.zeros((2, n + ns(0.2)))
    for k, p in enumerate((-0.5, 0.0, 0.5)):
        ph = np.cumsum(on * 5.5 * r.uniform(0.92, 1.08)) / SR + r.uniform(0, 1)
        hits = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
        for h in hits:
            place(y, pan(clack(r) * r.uniform(0.6, 1.0) * on[h] ** 0.5, p), h / SR)
        wood = G.creak(dur, r, 30, 50, scale=0.6) * on * 0.25
        place(y, pan(wood, p), 0.0)
    spill = np.zeros((2, n))
    for ch in range(2):
        spill[ch] = (bp(colored(n, r, 0.5), 500, 5000, 1) * 0.6 + G.bubbles(dur, r, 120, 400, 2500, (0.004, 0.02)) * 0.8) * on ** 1.5
    y[:, :n] += spill
    return fades(y, 0.05, 0.2)


def boat_creak(r, dur=1.6):
    """the hull taking its weight on the beams: long low creak + wooden thump"""
    y = G.creak(dur, r, 40, 80, scale=1.2) * 0.9
    t = tt(dur)
    y += np.exp(-np.maximum(t - 0.5, 0) / 0.15) * (t > 0.5) * np.sin(phase(60)) * 1.2
    return fades(y, 0.05, 0.2)


def drips(dur, r, rate=4.0):
    x = np.zeros((2, ns(dur)))
    for ch in range(2):
        x[ch] = G.bubbles(dur, r, rate, 1500, 4200, (0.004, 0.012), rise=(10, 30))
    return x


def tap_hammer(r):
    """carpenter's hammer nailing a plank: nail tink + wood knock"""
    return G.hammer_hit(r, 0.8)


def gurgle(dur, r):
    """bath drain: swirling gurgle, rising glug pulses, a final slurp"""
    n = ns(dur)
    t = np.arange(n) / SR
    pul = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 2.2 * t + 2 * smooth_noise(n, r, 1.0)))
    y = G.bubbles(dur, r, 90 * pul + 10, 150, 900, (0.01, 0.04), pul, rise=(2, 8)) * 1.2
    y += lp(colored(n, r, 1.2), 400, 2) * pul * 0.3
    slurp = np.sin(phase(300 + 500 * _prog(t, dur - 0.4, dur))) * np.exp(-np.abs(t - dur + 0.2) / 0.08) * 0.5
    return fades(y + slurp, 0.05, 0.15)


def plug_pop(r):
    d = 0.25
    t = tt(d)
    return np.sin(phase(500 * (1 + 1.2 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) + lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.02) * 0.5


def bath_bed(dur, r):
    n = ns(dur)
    return room(dur, r) + st(G.bubbles(dur, r, 2, 600, 2000, (0.005, 0.02)) * 0.3) + st(lp(colored(n, r, 0.8), 1500) * 0.02)


def ding(r):
    f0 = 1568.0
    return modal(2.0, [(f0, 1.0, 0.9), (f0 * 2.76, 0.3, 0.3), (f0 * 5.4, 0.1, 0.12)], r)


# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1313)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    sh = lambda i: (T.fr(T.SHOTS[i][0]), T.fr(T.SHOTS[i][1]))
    fC, fD = T.fr(S.F_HOOK_C), T.fr(S.F_DIVER)

    def bed(name, a, b, gen, lvl, desc, post=None):
        d = b - a + 0.3
        c = Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0)
        c.post = post
        add(c)

    # ---- ambience beds (one per place / beat)
    bed("amb_hook", 0.0, fC, lambda d, r: _f(lake_bed(d, r, 0.3), 0.02, 0.1) + spades(d, r, 1.8, 5) * 0.9, -21, "hook: lake lapping + digging spades")
    bed("amb_belly", fC, sh(1)[1], lambda d, r: _f(drips(d, r, 6) + room(d, r) * 0.4, 0.05, 0.1), -27, "hook flash-forward under the hull: drips")
    bed("amb_lake", *sh(2), lambda d, r: _f(lake_bed(d, r, 0.5)), -24, "lake lapping, the dragon fleet")
    bed("amb_under", *sh(3), lambda d, r: _f(under_bed(d, r)), -24, "under the lake: muffled rumble, bubbles")
    bed("amb_lake", *sh(4), lambda d, r: _f(lake_bed(d, r, 0.5)), -24, "lake lapping")
    bed("amb_court", sh(5)[0], fD, lambda d, r: _f(murmur(d, r, 7), 0.1, 0.1), -22, "the court arguing")
    bed("amb_diver", fD, sh(5)[1], lambda d, r: _f(under_bed(d, r), 0.05, 0.15), -23, "divers gag: under the lake")
    bed("amb_court", *sh(6), lambda d, r: _f(murmur(d, r, 4), 0.2, 0.3), -28, "court murmur, quieter")
    bed("amb_dig", *sh(7), lambda d, r: _f(lake_bed(d, r, 0.2) * 0.6 + spades(d, r, 2.6, 6)), -21, "time-lapse dig: many spades")
    bed("amb_dock", sh(8)[0], sh(11)[0], lambda d, r: _f(lake_bed(d, r, 0.35)), -27, "dock: lake lapping, breeze")
    bed("amb_dock", sh(11)[0], S.HOLD_B, lambda d, r: _f(lake_bed(d, r, 0.2, 0.2)), -30, "dock under the pumps")
    bed("amb_repair", S.HOLD_B, sh(13)[1], lambda d, r: _f(drips(d, r, 5) + G.breeze(d, r, 0.5, 0.1, 700)), -27, "under the hull: drips")
    bed("amb_dock", *sh(14), lambda d, r: _f(lake_bed(d, r, 0.35)), -27, "replay: the pit")
    bed("amb_bath", *sh(15), lambda d, r: _f(bath_bed(d, r)), -31, "bathroom")
    bed("amb_lake", sh(16)[0], T.DUR, lambda d, r: _f(lake_bed(d, r, 0.45, 0.4), 0.3, 0.4), -26, "lake lapping to the end")
    # pumps: bed whose clack rate and spill follow pumpOn (lines 10-11), into the hold
    add(Cue(S.PUMP_ON[0] - 0.1, "pumps", "treadle chain pumps clack + water spills (rate follows pumpOn)",
            lambda r=rr(): (pump_bed(S.PUMP_ON[0] - 0.1, S.HOLD_A + 0.35, r), 0.0), -22, "bed", send=0.05))
    # ---- events
    add(Cue(fC + 0.12, "hammer", "hook beat 2: hammering under the hull", lambda r=rr(): (series(1.2, r, tap_hammer, 3.2), 0.0), -11, p=0.2))
    add(Cue(S.FLASH, "whoosh", "flash", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -13))
    add(Cue(S.T_ROT + 0.1, "rot", "rotten planks creak and crumble", lambda r=rr(): (lp(G.creak(0.8, r, 50, 90) + bubble_burst(r, 0.8), 1800, 2), 0.0), -15))
    add(Cue(S.T_DIVERS + 0.05, "splash", "divers! (the diver jumps in)", lambda r=rr(): (G.splash_big(r) * 0.6, 0.0), -10, p=0.2))
    add(Cue(S.T_HAMMERS + 0.1, "bonk", "under water: useless hammer bonks", lambda r=rr(): (series(1.0, r, bonk, 3.0), 0.0), -12))
    add(Cue(S.T_GOOD, "bubbles", "good luck: a big bubble burst", lambda r=rr(): (bubble_burst(r, 1.1), 0.0), -13))
    add(Cue(S.T_ROWS - 0.3, "mallets", "posts driven in, row by row", lambda r=rr(): (series(S.T_POSTS - S.T_ROWS + 0.6, r, mallet, 4.0), 0.0), -12))
    add(Cue(S.T_POSTS + 0.3, "saw", "saw through a beam", lambda r=rr(): (saw(S.T_HEAVY - S.T_POSTS + 0.3, r), 0.0), -17, p=-0.4))
    add(Cue(S.T_TOP7 - 0.1, "thud", "heavy beams drop on top", lambda r=rr(): (beam_thud(r), 0.0), -10))
    add(Cue(S.GATE_UP[0], "gate", "sluice gate planks hauled up", lambda r=rr(): (gate_creak(r, S.GATE_UP[1] - S.GATE_UP[0]), 0.0), -13, p=-0.3))
    add(Cue(S.POUR[0], "pour", "the lake pours into the pit", lambda r=rr(): (pour(S.POUR[1] - S.POUR[0] + 1.6, r, 0.25), 0.0), -11, send=0.05))
    add(Cue(S.BOAT_IN[0], "creak", "the boat glides in", lambda r=rr(): (G.creak(S.BOAT_IN[1] - S.BOAT_IN[0], r, 60, 100, scale=1.1) * 0.6, 0.0), -18))
    add(Cue(S.GATE_DOWN[1], "thud", "gate thuds shut", lambda r=rr(): (beam_thud(r) + G.splash_big(r)[: ns(0.9)] * 0.3, 0.0), -8))
    add(Cue(S.LAND, "settle", "the boat settles onto the beams", lambda r=rr(): (boat_creak(r), 0.0), -10))
    add(Cue(S.PLANK_UP0, "lift", "PLEASE SUBSCRIBE plank lifted (before the hold)", lambda r=rr(): (G.creak(0.35, r, 120, 180) * 0.5 + G.whoosh(0.35, r, 0.2) * 0.5, 0.15), -17))
    add(Cue(S.HOLD_B + 0.01, "plank", "plank slides off the rim and clatters down (after the hold, before the cut)",
            lambda r=rr(): (np.pad(G.whoosh(0.3, r, 0.3) * 0.6, (0, ns(1.0)))[: ns(1.0)] + np.pad(beam_thud(r) * 0.8, (ns(S.PLANK_HIT - S.HOLD_B - 0.01), 0))[: ns(1.0)], 0.0), -11))
    add(Cue(S.REPAIR[0] + 0.5, "hammer", "carpenters hammering under the hull", lambda r=rr(): (series(S.REPAIR[1] - S.REPAIR[0] - 0.8, r, tap_hammer, 2.5, jitter=0.35), 0.0), -13))
    add(Cue(S.DRAIN[0], "drain", "replay: the water drains away", lambda r=rr(): (pour(S.DRAIN[1] - S.DRAIN[0], r, 0.3) * 0.6, 0.0), -16))
    add(Cue(S.T_CATCH, "catch", "the beams catch it", lambda r=rr(): (boat_creak(r, 1.0), 0.45), -10))
    add(Cue(S.PLUG_OUT + 0.25, "pop", "plug pulled", lambda r=rr(): (plug_pop(r), 0.0), -14))
    add(Cue(S.BATH_DRAIN[0], "gurgle", "bath drain gurgles", lambda r=rr(): (gurgle(S.BATH_DRAIN[1] - S.BATH_DRAIN[0], r), 0.0), -14))
    add(Cue(S.REFILL[0] - 0.2, "pour", "the lake back in", lambda r=rr(): (pour(S.REFILL[1] - S.REFILL[0] + 0.5, r, 0.3) * 0.7, 0.0), -15))
    add(Cue(S.ROOF[0], "roof", "roof hammering", lambda r=rr(): (series(S.ROOF[1] - S.ROOF[0], r, tap_hammer, 3.5), 0.0), -14))
    add(Cue(S.T_BATHTUB + 0.1, "ding", "question ding", lambda r=rr(): (ding(r), 0.0), -13, p=0.1))
    return C


def _gate(out):
    """the 1 s subscribe hold: SFX fully silent from HOLD_A to HOLD_B (10 ms fades), after the reverb"""
    a, b, f = ns(T.HOLD_A), ns(T.HOLD_B), ns(0.01)
    g = np.ones(out.shape[1])
    g[a:b] = 0.0
    g[a - f:a] = np.linspace(1, 0, f)
    g[b:b + f] = np.linspace(0, 1, f)
    return out * g[None, :]


def render(v_ref, on_event=None):
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        t0 = c.t - anchor
        if c.post:
            x = c.post(x, t0)
        c.measured = (momentary_max(x) if c.kind == "event" else integrated(x)) - v_ref
        place(out, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    hall = make_ir(0.9, 77, pre=0.01, hf=1.6)
    out += 0.5 * convolve_st(send, hall)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return _gate(out), C
