# Sound effects + ambience beds of the short as a cue list timed to the picture (tools/audio/short_timeline.py),
# rendered into one stereo SFX stem. Level convention: each EVENT has a naive level (LU vs the voice, max momentary)
# and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not. Copied from the planes story_sfx.py.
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


# ---------------- cue list ----------------
def wheel_bed(dur, r, rate=2.6):
    """the mouse wheel: tiny paw patter + a squeak every turn + a thin thread whirr"""
    n = ns(dur)
    y = G.rattle(dur, r, 22.0) * 0.35
    turn = 2 * np.pi / rate
    k = 0.15
    while k < dur - 0.2:
        G._place_mono(y, G.creak(0.16, r, 380, 520, scale=0.5) * 0.6, k)
        k += turn
    t = np.arange(n) / SR
    y += bp(r.standard_normal(n), 1800, 4200, 2) * 0.05 * (0.7 + 0.3 * np.sin(2 * np.pi * 6 * t))
    return fades(y, 0.05, 0.1)


def bell(r, f0=392.0):
    d = 2.6
    return modal(d, [(f0, 1.0, 1.4), (f0 * 2.0, 0.5, 0.9), (f0 * 2.4, 0.4, 0.7), (f0 * 3.0, 0.3, 0.5), (f0 * 4.1, 0.2, 0.3)], r)


def coin(r):
    return G.clink(r, r.uniform(3200, 4200), 0.25) + 0.6 * G.clink(r, r.uniform(5200, 6200), 0.25)


def coin_shower(r, n=18, d=1.4):
    y = np.zeros(ns(d))
    for i in range(n):
        G._place_mono(y, coin(r) * r.uniform(0.3, 1.0), abs(r.normal(0.35, 0.3)))
    return y


def scratch(r):
    """record scratch for the fake-out ("Okay, no.")"""
    d = 0.45
    t = tt(d)
    f = 900 * (1 + 0.8 * np.sin(2 * np.pi * 3.2 * t))
    return bp(r.standard_normal(len(t)), 600, 4000, 2) * 0.5 * np.exp(-t / 0.25) + np.sin(phase(f)) * 0.25 * np.exp(-t / 0.15)


def boing(r):
    d = 0.5
    t = tt(d)
    return np.sin(phase(220 * (1 + 0.6 * np.exp(-t / 0.08)) * (1 + 0.08 * np.sin(2 * np.pi * 14 * t)))) * np.exp(-t / 0.18)


def street_bed(dur, r):
    x = G.breeze(dur, r, 0.6, 0.12, 800)
    x += pan(G.bird_chirps(dur, r, 0.3, "sparrow") * 0.07, -0.3)
    return x


def loom_bed(dur, r):
    n = ns(dur)
    y = np.zeros(n)
    k = 0.2
    while k < dur - 0.3:
        G._place_mono(y, G.creak(0.22, r, 140, 200) * 0.5, k); G._place_mono(y, G.clink(r, 900, 0.08) * 0.3, k + 0.3); k += 0.75
    return st(y) + room(dur, r) * 0.6


def cues():
    C = []
    R = rng(1825)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    # ambience beds, one per run of shots in the same place; mid-shot place switches follow story.ts
    spans = []
    for i, (a, b, s) in sorted(T.SHOTS.items()):
        a, b = T.fr(a), T.fr(b)
        if i == 4: spans += [("weaver", a, S.F_MILL3), ("shop", S.F_MILL3, b)]
        elif i == 11: spans += [("shop", a, S.F_CHURCH10), ("church", S.F_CHURCH10, b)]
        elif i == 14: spans += [("street", a, S.F_WHALE13), ("cottage", S.F_WHALE13, b)]
        else: spans.append((s, a, b))
    runs = []
    for s, a, b in spans:
        if runs and runs[-1][0] == s: runs[-1][2] = b
        else: runs.append([s, a, b])
    for s, a, b in runs:
        dur = b - a + 0.3
        if s == "shop":
            g = lambda d=dur, r=rr(): (_f(st(wheel_bed(d, r)) + room(d, r) * 0.5, 0.1, 0.2), 0.0); lvl = -24
        elif s == "weaver":
            g = lambda d=dur, r=rr(): (_f(loom_bed(d, r)), 0.0); lvl = -26
        elif s == "church":
            g = lambda d=dur, r=rr(): (_f(room(d, r)), 0.0); lvl = -30
        elif s == "cottage":
            g = lambda d=dur, r=rr(): (_f(G.breeze(d, r, 0.5, 0.1, 600) + st(G.crickets(d, r, 3) * 0.05)), 0.0); lvl = -28
        else:
            g = lambda d=dur, r=rr(): (_f(street_bed(d, r)), 0.0); lvl = -28
        add(Cue(max(0.0, a - 0.15), f"amb_{s}", f"{s} ambience bed", g, lvl, "bed", send=0.0))
    for t0, nm in [(S.fr(S.A[2]), "street"), (S.fr(S.A[3]), "weaver"), (S.F_MILL3, "mill"), (S.fr(S.A[5]), "street"), (S.fr(S.A[7]), "shop"),
                   (S.F_CHURCH10, "church"), (S.F_WHALE13, "cottage")]:
        add(Cue(t0, "whoosh", f"cut to {nm}", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -15))
    add(Cue(0.05, "squeak", "hook: the wheel squeaks as the mouse runs", lambda r=rr(): (G.creak(0.35, r, 420, 600, scale=0.6), 0.0), -12, p=0.1))
    add(Cue(S.T_MICE, "pop", "close-up on the mouse", lambda r=rr(): (pop(r), 0.0), -15))
    add(Cue(S.T_TWO - 0.03, "boing", "surprise: the second mouse pops in", lambda r=rr(): (boing(r), 0.0), -9, p=0.3))
    add(Cue(S.T_TWO + 0.02, "pop", "second mouse pop", lambda r=rr(): (pop(r), 0.0), -12, p=0.3))
    add(Cue(S.T_MILL + 0.05, "hammer", "Hatton hammers the mill", lambda r=rr(): (G.hammer_hit(r, 0.5), 0.0), -13))
    add(Cue(S.T_MILL + 0.45, "hammer", "Hatton hammers the mill", lambda r=rr(): (G.hammer_hit(r, 0.5), 0.0), -14))
    add(Cue(S.T_WHEEL, "squeak", "the wheel turns", lambda r=rr(): (G.creak(0.4, r, 380, 520, scale=0.6), 0.0), -12))
    add(Cue(S.T_WINDS, "whirr", "thread winds onto the spool", lambda r=rr(): (scribble(0.7, r), 0.0), -15, p=-0.2))
    add(Cue(S.T_LETTER, "paper", "newspaper rustle", lambda r=rr(): (scribble(0.4, r), 0.0), -15))
    add(Cue(S.T_HUNDRED2, "chalk", "tally board", lambda r=rr(): (chalk(r, 0.3), 0.0), -14))
    for k in range(3):
        add(Cue(S.T_SUNDAYS + 0.1 + k * 0.7, "bell", "Sunday church bell", lambda r=rr(): (bell(r), 0.0), -12 - 2 * k, p=0.2))
    add(Cue(S.T_SCAND, "gasp", "the minister gasps", lambda r=rr(): (G.whoa(r), 0.0), -12))
    add(Cue(S.T_MILES, "chalk", "miles board", lambda r=rr(): (chalk(r, 0.25), 0.0), -15))
    add(Cue(S.T_TIRED, "pant", "tired mouse squeak", lambda r=rr(): (G.creak(0.25, r, 600, 800, scale=0.5), 0.0), -13))
    add(Cue(S.T_HALFP, "coin", "halfpenny on the table", lambda r=rr(): (coin(r), 0.0), -11, p=-0.2))
    add(Cue(S.T_OATMEAL, "spoon", "oatmeal spoon tap", lambda r=rr(): (G.clink(r, 1400, 0.12), 0.0), -14))
    add(Cue(S.T_SIX, "chalk", "chalk sums", lambda r=rr(): (chalk(r, 0.3), 0.0), -14))
    add(Cue(S.HOLD_A - 0.22, "pop", "the board pops up (before the silent hold)", lambda r=rr(): (pop(r), 0.0), -13))
    add(Cue(S.F_SWAT + 0.02, "swat", "Hatton swats the board away (after the hold)", lambda r=rr(): (G.whoosh(0.45, r, 0.15), 0.15), -10))
    add(Cue(S.F_SWAT + 0.3, "clatter", "board clatters off", lambda r=rr(): (bin_clatter(r), 0.0), -15, p=0.5))
    add(Cue(S.T_TEN2, "crowd", "spectators cheer", lambda r=rr(): (G.applause(1.6, r), 0.0), -12))
    add(Cue(S.T_RICHEST, "coins", "coin shower", lambda r=rr(): (coin_shower(r), 0.0), -12))
    add(Cue(S.T_OKAY - 0.05, "scratch", "record scratch: the narrator corrects himself", lambda r=rr(): (scratch(r), 0.0), -9))
    add(Cue(S.T_STIR, "crowd", "a stir in the street", lambda r=rr(): (G.babble(1.2, r, 180, 1.0), 0.0), -16))
    add(Cue(S.T_WHALE, "creak", "the jawbones creak", lambda r=rr(): (G.creak(0.8, r, 80, 120), 0.0), -13))
    add(Cue(S.T_WOULD + 0.1, "pop", "question card pops", lambda r=rr(): (pop(r), 0.0), -13))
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
        c.measured = (momentary_max(x) if c.kind == "event" else integrated(x)) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    hall = make_ir(0.9, 77, pre=0.01, hf=1.6)
    out += 0.5 * convolve_st(send, hall)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return _gate(out), C
