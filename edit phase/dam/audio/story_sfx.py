# Sound effects + ambience beds of the short as a cue list timed to the picture (tools/audio/short_timeline.py),
# rendered into one stereo SFX stem. Level convention: each EVENT has a naive level (LU vs the voice, max momentary)
# and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not. Copied from the planes story_sfx.py.
# Dam: river roar at the breach scaled with the flow, axe chops, laughing officials, the giant plug's roll + splash,
# rope creaks + splashes as each piece drops, the storm door, Shen Kuo's brush; SFX silent through the subscribe hold.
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


# ---------------- dam generators ----------------
def _interp_db(pts, t):
    """piecewise-linear dB curve -> linear gain at times t"""
    ts, ds = zip(*pts)
    return 10 ** (np.interp(t, ts, ds) / 20)


def roar(dur, r):
    """the Yellow River pouring through the breach: deep rumble + white-water hiss + churn (stereo)"""
    n = ns(dur)
    x = G.water_bed(dur, r, close=1.0, slosh_rate=1.5)
    for ch in range(2):
        rum = lp(colored(n, r, 1.6), 220, 2) * (0.8 + 0.2 * smooth_noise(n, r, 1.2)) * 1.4
        hiss = bp(colored(n, r, 0.3), 900, 6000, 1) * (0.7 + 0.3 * smooth_noise(n, r, 2.5)) * 0.35
        x[ch] += rum + hiss
    return x


def axe_chop(r):
    """axe into a bundle of sticks: hard thock + crackle of twigs"""
    d = 0.6
    t = tt(d)
    thock = modal(d, [(r.uniform(180, 230), 1.0, 0.05), (r.uniform(520, 640), 0.7, 0.03), (1450, 0.4, 0.015)], r)
    hit = bp(r.standard_normal(len(t)), 500, 6000, 1) * np.exp(-t / 0.008)
    y = thock * 1.2 + hit * 0.9
    for i in range(7):
        G._place_mono(y, G.clink(r, r.uniform(1200, 3500), 0.05) * r.uniform(0.2, 0.6), 0.004 + abs(r.normal(0, 0.04)))
    return fades(y, 0, 0.05)


def chips(r):
    """wood chips flying and pattering down"""
    d = 0.9
    y = np.zeros(ns(d))
    for i in range(9):
        k = modal(0.08, [(r.uniform(900, 2600), 1.0, 0.01), (r.uniform(3000, 5000), 0.4, 0.005)], r)
        G._place_mono(y, k * r.uniform(0.3, 1.0), 0.15 + abs(r.normal(0.2, 0.18)))
    return y


def laugh(r, base, dur=1.4, rate=5.2):
    """one man laughing: 'ha-ha-ha' pulses on an open vowel, pitch falling"""
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = base * (1.25 - 0.3 * t / dur) * (1 + 0.04 * np.sin(2 * np.pi * 3 * t))
    forms = G.vowel_track(n, [(0, "a"), (dur * 0.5, "A"), (dur, "a")])
    puls = np.clip(np.sin(2 * np.pi * rate * t - r.uniform(0, 1)), 0, 1) ** 0.6
    amp = puls * np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.3, 0, 1) * (1 - 0.4 * t / dur)
    y = G.vox(f0, forms, amp, r, r.uniform(0.95, 1.08), tilt=1.0, breath=0.45)
    return fades(y, 0.002, 0.05)


def officials_laugh(r, dur=1.6, people=4):
    y = np.zeros((2, ns(dur + 0.4)))
    for k in range(people):
        x = laugh(r, r.uniform(95, 150), dur * r.uniform(0.75, 1.0), r.uniform(4.4, 6.0))
        place(y, pan(x * r.uniform(0.6, 1.0), r.uniform(-0.6, 0.6)), r.uniform(0, 0.25))
    return y


def crowd_groan(r, dur=1.2, people=7):
    """workers on the dyke: a falling 'ohhh'"""
    y = np.zeros((2, ns(dur + 0.3)))
    for k in range(people):
        d = dur * r.uniform(0.7, 1.0)
        n = ns(d)
        t = np.arange(n) / SR
        f0 = r.uniform(95, 170) * (1.15 - 0.35 * t / d)
        forms = G.vowel_track(n, [(0, "o"), (d * 0.6, "U"), (d, "u")])
        amp = np.clip(t / 0.08, 0, 1) * np.clip((d - t) / 0.25, 0, 1)
        x = G.vox(f0, forms, amp, r, r.uniform(0.95, 1.1), tilt=1.1, breath=0.3)
        place(y, pan(x * r.uniform(0.5, 1.0), r.uniform(-0.7, 0.7)), r.uniform(0, 0.15))
    return y


def plug_roll(r, dur):
    """the giant brushwood plug rolling down the bank: heavy rumble, creaking bundles, rattling stones"""
    n = ns(dur)
    t = np.arange(n) / SR
    rum = lp(colored(n, r, 1.5), 180, 2) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.0 * t))) * 1.5
    y = rum + G.creak(dur, r, 60, 110, scale=1.0) * 0.6 + G.rattle(dur, r, 25.0, heavy=True) * 0.4
    return fades(y * np.clip(t / 0.15, 0, 1) ** 0.5, 0.01, 0.05)


def plunk(r, big=1.0):
    """a piece dropping into the gap: thump + splash body (smaller than the giant's)"""
    x = G.splash_big(r)
    return x * (0.6 + 0.4 * big)


def mud_thud(r):
    """piece set down on wet ground: dull heavy thud + squelch"""
    d = 0.9
    t = tt(d)
    thud = np.sin(phase(55 * (1 + 0.4 * np.exp(-t / 0.02)))) * np.exp(-t / 0.15) * 2.0
    sq = bp(r.standard_normal(len(t)), 200, 1800, 1) * np.exp(-t / 0.08) * 0.6
    bub = G.bubbles(d, r, 60 * np.exp(-t / 0.3) + 2, 300, 1500, (0.006, 0.02), np.exp(-t / 0.3)) * 0.5
    return fades(thud + sq + bub, 0, 0.1)


def knock(r):
    """a model piece clacking into place on the study table"""
    d = 0.3
    return modal(d, [(r.uniform(700, 900), 1.0, 0.04), (r.uniform(1800, 2200), 0.5, 0.02)], r)


def storm(dur, r):
    """wind howl + heavy rain outside the farmhouse door"""
    n = ns(dur)
    t = np.arange(n) / SR
    wind = G.breeze(dur, r, 1.0, 0.5, 700)
    howl = np.sin(phase(320 * (1 + 0.25 * smooth_noise(n, r, 0.6)))) * 0.04 * (0.5 + 0.5 * smooth_noise(n, r, 0.4))
    rain = np.zeros((2, n))
    for ch in range(2):
        rain[ch] = G.bubbles(dur, r, 900, 2500, 8000, (0.001, 0.004), rise=(5, 15)) * 0.35 + hp(colored(n, r, 0.2), 2500) * 0.08
    return wind + st(howl) + rain


def brush_paper(r, dur=1.1):
    """ink brush strokes on rice paper: soft swishes, 4 strokes"""
    n = ns(dur)
    y = np.zeros(n)
    t0 = 0.0
    for k in range(4):
        L = r.uniform(0.15, 0.25)
        m = ns(L)
        tl = np.arange(m) / SR
        s = bp(r.standard_normal(m), 1200, 4500, 2) * np.sin(np.pi * tl / L) ** 1.5 * r.uniform(0.6, 1.0)
        G._place_mono(y, s, t0)
        t0 += L + r.uniform(0.05, 0.12)
    return y


def ding(r):
    f0 = 1568.0
    return modal(2.0, [(f0, 1.0, 0.9), (f0 * 2.76, 0.3, 0.3), (f0 * 5.4, 0.1, 0.12)], r)


def farm_bed(dur, r):
    return G.water_bed(dur, r, close=0.5, slosh_rate=0.6) * 0.8 + G.breeze(dur, r, 0.5, 0.12, 700)


def pav_bed(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.7, 0.15, 800) + pan(G.bird_chirps(dur, r, 0.25, "sparrow") * 0.05, 0.4)
    x += st(lp(colored(n, r, 1.5), 300, 2) * 0.25)                 # the breach roaring far below
    return x


def calm_bed(dur, r):
    """the closed dyke: the river flowing quietly past, birds"""
    return G.water_bed(dur, r, close=0.25, slosh_rate=0.4) * 0.6 + pan(G.bird_chirps(dur, r, 0.4, "sparrow") * 0.08, -0.3)


# flow of the breach in dB vs full (story.ts flowAt): full -> louder as the hole tears on "bigger" -> half -> trickle -> silent at "closed"
def flow_db():
    L = T.LAND
    return [(0.0, 0.0), (T.T_HOLE, 0.0), (T.T_BIGGER + 0.35, 4.0), (L[0] - 0.05, 4.0), (L[0] + 0.55, -3.0), (L[1] - 0.05, -3.0),
            (L[1] + 0.55, -15.0), (L[2] - 0.1, -15.0), (L[2] + 0.55, -24.0), (T.T_CLOSED - 0.15, -26.0), (T.T_CLOSED + 0.1, -90.0),
            (T.DUR, -90.0)]


def door_db():
    """storm.ts doorAt: the storm gets quieter as the door closes a crack at a time"""
    steps = [(t, v) for t, v in zip(T.DOOR_STEPS, [0.72, 0.52, 0.34, 0.16, 0.0])]
    pts, a = [(0.0, 0.95)], 0.95
    for ts, v in steps:
        pts += [(ts - 0.05, a), (ts + 0.22, v)]
        a = v
    return [(t, 20 * np.log10(0.08 + 0.92 * v)) for t, v in pts] + [(T.DUR, 20 * np.log10(0.08))]


def _env(pts):
    return lambda x, t0: x * _interp_db(pts, t0 + np.arange(x.shape[-1]) / SR)[None, :]


# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1048)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    # ambience beds, one per run of shots on the same place; shot 2 switches dyke -> farm at F_FARM1, the end shot is the closed dyke
    spans = []
    for i, (a, b, s) in sorted(T.SHOTS.items()):
        a, b = T.fr(a), T.fr(b)
        if i == 2: spans += [("dyke", a, S.F_FARM1), ("farm", S.F_FARM1, b)]
        elif i == 17: spans.append(("calm", a, b))
        else: spans.append((s, a, b))
    runs = []
    for s, a, b in spans:
        if runs and runs[-1][0] == s: runs[-1][2] = b
        else: runs.append([s, a, b])
    for s, a, b in runs:
        dur = b - a + 0.3
        post = None
        if s == "dyke":
            g = lambda d=dur, r=rr(): (_f(roar(d, r), 0.05, 0.2), 0.0); lvl = -20; post = _env(flow_db())
        elif s == "farm":
            g = lambda d=dur, r=rr(): (_f(farm_bed(d, r)), 0.0); lvl = -25
        elif s == "pav":
            g = lambda d=dur, r=rr(): (_f(pav_bed(d, r)), 0.0); lvl = -27
        elif s == "storm":
            g = lambda d=dur, r=rr(): (_f(storm(d, r), 0.15, 0.3), 0.0); lvl = -19; post = _env(door_db())
        elif s == "study":
            g = lambda d=dur, r=rr(): (_f(room(d, r) + pan(G.bird_chirps(d, r, 0.2, "sparrow") * 0.04, 0.5)), 0.0); lvl = -31
        else:
            g = lambda d=dur, r=rr(): (_f(calm_bed(d, r), 0.4, 0.4), 0.0); lvl = -29
        c = Cue(max(0.0, a - 0.15), f"amb_{s}", f"{s} ambience bed" + (" (scaled with the flow)" if s == "dyke" else ""), g, lvl, "bed", send=0.0)
        c.post = post
        add(c)
    # whoosh on the flash and every change of place
    add(Cue(S.FLASH, "whoosh", "hook flash", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -13))
    add(Cue(S.F_FARM1, "whoosh", "cut to the drowned farms", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -16))
    for i in sorted(T.SHOTS)[2:]:
        if T.SHOTS[i][2] != T.SHOTS[i - 1][2] or i == 3:          # shot 2 ends on the farm
            add(Cue(T.fr(T.SHOTS[i][0]), "whoosh", f"cut to {T.SHOTS[i][2]} (shot {i})", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -16))
    # hook: two axe chops into the giant plug, chips fly
    for k, h in enumerate(S.CHOPS):
        add(Cue(h, "chop", f"hook: axe chop {k + 1}", lambda r=rr(): (axe_chop(r), 0.0), -7, p=-0.1))
        add(Cue(h + 0.02, "chips", "wood chips fly", lambda r=rr(): (chips(r), 0.0), -16, p=0.3))
        add(Cue(h - 0.2, "swish", "axe swing", lambda r=rr(): (G.whoosh(0.22, r, 0.8), 0.18), -17))
    add(Cue(S.T_CREWS + 0.1, "creak", "crews haul ropes on the plug", lambda r=rr(): (G.creak(0.7, r, 90, 140), 0.0), -16, p=0.3))
    add(Cue(S.T_SIXTY + 0.2, "stones", "stone baskets dumped into the plug", lambda r=rr(): (G.rattle(0.6, r, 40.0, heavy=True), 0.0), -17, p=-0.3))
    # line 5: the officials laugh, then roar at "teaspoons"
    add(Cue(S.T_LAUGH + 0.3, "laugh", "officials laugh", lambda r=rr(): (officials_laugh(r, 1.3, 3), 0.0), -12))
    add(Cue(S.T_TEASPOONS + 0.55, "laugh", "officials roar at 'teaspoons'", lambda r=rr(): (officials_laugh(r, 1.7, 5), 0.0), -9))
    # line 6-7: the giant plug rolls off the crest, big splash, river carries it off, the hole tears, the crew groans
    add(Cue(S.T_ROLL0, "roll", "the giant plug rolls down the bank", lambda r=rr(): (plug_roll(r, S.T_SPLASH - S.T_ROLL0 + 0.1), 0.0), -8))
    add(Cue(S.T_SPLASH, "splash", "giant plug hits the river", lambda r=rr(): (G.splash_big(r), 0.0), -4))
    add(Cue(S.T_TWIG, "creak", "the plug spins away like a twig", lambda r=rr(): (G.creak(0.6, r, 70, 100), 0.0), -18, p=0.5))
    add(Cue(S.T_BIGGER, "collapse", "the dyke shoulder slumps into the torrent", lambda r=rr(): (mud_thud(r), 0.0), -9))
    add(Cue(S.T_BIGGER + 0.15, "groan", "crew groans", lambda r=rr(): (crowd_groan(r), 0.0), -12))
    # line 8: Guo's hat flies off
    add(Cue(S.T_JOB - 0.15, "whoosh", "Guo's hat whooshes off", lambda r=rr(): (G.whoosh(0.4, r, 0.2, 600, 3500), 0.2), -10, p=0.3))
    # lines 9-11: the pieces on their ropes
    add(Cue(S.LAND[0] - 1.0, "ropes", "rope creaks: piece 1 swings over", lambda r=rr(): (G.creak(0.8, r, 100, 160), 0.0), -14, p=-0.2))
    add(Cue(S.LAND[0], "splash", "piece 1 drops in", lambda r=rr(): (plunk(r, 1.0), 0.0), -6))
    add(Cue(S.LAND[1] - 1.0, "ropes", "rope creaks: piece 2", lambda r=rr(): (G.creak(0.8, r, 110, 170), 0.0), -14, p=0.2))
    add(Cue(S.LAND[1], "splash", "piece 2 drops in", lambda r=rr(): (plunk(r, 0.6), 0.0), -8))
    add(Cue(S.BANNER_UP0, "pop", "the PLEASE SUBSCRIBE banner pops up (before the hold)", lambda r=rr(): (pop(r), 0.0), -14))
    add(Cue(S.HOLD_B + 0.02, "gust", "gust blows the banner away (after the hold)", lambda r=rr(): (G.whoosh(0.6, r, 0.15), 0.1), -11))
    add(Cue(S.HOLD_B + 0.1, "flutter", "banner flaps off", lambda r=rr(): (G.flag_flutter(0.7, r), 0.0), -16, p=0.4))
    add(Cue(S.LAND[2] - 1.3, "ropes", "rope creaks: piece 3 lowered slowly", lambda r=rr(): (G.creak(1.3, r, 80, 120), 0.0), -14))
    add(Cue(S.LAND[2], "thud", "piece 3 sets down on almost dry ground", lambda r=rr(): (mud_thud(r), 0.0), -10))
    # line 13 in the study: the model pieces clack into place
    for k, t in enumerate(S.LAND14):
        add(Cue(t, "knock", f"model piece {k + 1} clacks in", lambda r=rr(): (knock(r), 0.0), -15, p=0.1 * (k - 1)))
    # line 14: the storm door closes a crack at a time, latch at "time"
    add(Cue(S.T_SHUT - 0.05, "creak", "storm door creaks shut", lambda r=rr(): (G.creak(1.5, r, 70, 120), 0.0), -15, p=-0.2))
    add(Cue(S.T_TIME + 0.15, "latch", "door thuds shut", lambda r=rr(): (G.push_thump(r), 0.0), -10))
    # line 15: Shen Kuo's brush on paper, line 16: the question ding
    add(Cue(S.T_WROTE + 0.05, "brush", "Shen Kuo's brush on paper", lambda r=rr(): (brush_paper(r), 0.0), -14, p=0.15))
    add(Cue(S.T_WOULD + 0.1, "ding", "question ding", lambda r=rr(): (ding(r), 0.0), -13, p=0.1))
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
