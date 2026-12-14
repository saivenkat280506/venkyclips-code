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
# TODO(story): the planes generators above (chalk, pop, pin, plate_clank, glass_crack, bin_clatter, scribble, shimmer,
# room, air_bed, dusk_bed, engine_drone) and sfx_gen.py (G.whoosh, G.creak, G.hammer_hit, ...) are the palette.
# Cue(t, name, desc, gen -> (audio, anchor s), naive LU vs voice, kind "event"|"bed", p=pan, extra=dB offset)
def site_bed(dur, r):
    x = G.breeze(dur, r, 0.8, 0.15, 900)
    x += pan(G.bird_chirps(dur, r, 0.3, "sparrow") * 0.08, 0.4)
    return x


def cues():
    C = []
    R = rng(918)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    runs = []
    for i, (a, b, s) in sorted(T.SHOTS.items()):
        if runs and runs[-1][0] == s:
            runs[-1][2] = T.fr(b)
        else:
            runs.append([s, T.fr(a), T.fr(b)])
    for s, a, b in runs:
        dur = b - a + 0.3
        if s == "lane":
            g = lambda d=dur, r=rr(): (_f(G.breeze(d, r, 0.6, 0.1, 600) + st(G.crickets(d, r, 3) * 0.05)), 0.0)
        elif s == "study":
            g = lambda d=dur, r=rr(): (_f(room(d, r)), 0.0)
        else:
            g = lambda d=dur, r=rr(): (_f(site_bed(d, r)), 0.0)
        add(Cue(max(0.0, a - 0.15), f"amb_{s}", f"{s} ambience bed", g, -28, "bed", send=0.0))
    for i in sorted(T.SHOTS)[1:]:
        a, _, s = T.SHOTS[i]
        if i == 2 or s != T.SHOTS[i - 1][2]:
            add(Cue(T.fr(a), "whoosh", f"cut into shot {i}", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    S = T
    add(Cue(S.T_GOLD, "shimmer", "gold hairpin glint", lambda r=rr(): (shimmer(r), 0.0), -12, p=0.2))
    for t0, nm in [(S.T_WOBBLY, "wobbly"), (S.T_STEP, "step"), (S.T_SWAY, "sway"), (S.T_DANCE, "dance"), (S.T_WOBBLES, "wobbles")]:
        add(Cue(t0, "creak", f"timber creak on {nm}", lambda r=rr(): (G.creak(0.9, r), 0.0), -11, p=-0.2))
    for t0 in [S.T_TILES, S.T_BASKET, S.T_BASKET2]:
        add(Cue(t0 + 0.1, "tiles", "basket of tiles set down", lambda r=rr(): (G.rattle(0.5, r, 40), 0.0), -13, p=0.3))
    add(Cue(S.T_BOSS, "stomp", "angry boss stomp", lambda r=rr(): (G.boot(r, 1.0), 0.0), -12))
    add(Cue(S.T_HAIRPIN, "shimmer", "hairpin handed over", lambda r=rr(): (shimmer(r), 0.0), -12, p=-0.2))
    add(Cue(S.T_LAUGHS, "laugh", "Yu Hao laughs", lambda r=rr(): (G.oof(r, "oof"), 0.0), -14))
    for t0 in [S.T_NAIL, S.T_TIGHT]:
        add(Cue(t0, "tap", "tap on the model", lambda r=rr(): (G.hammer_hit(r, 0.4), 0.0), -13))
    add(Cue(S.T_HAIRPIN2 + 0.1, "bite", "she bites the gold (silent gag)", lambda r=rr(): (G.clink(r, 3200, 0.1), 0.0), -12, p=0.3))
    for t0 in S.T_H:
        add(Cue(t0, "hammer", "hammer on floorboard", lambda r=rr(): (G.hammer_hit(r, 1.0), 0.0), -8))
    add(Cue(S.T_STILL, "pop", "dead still", lambda r=rr(): (pop(r), 0.0), -14))
    add(Cue(S.T_TWISTS, "creak", "cardboard twists", lambda r=rr(): (G.creak(0.8, r, 200, 300), 0.0), -14))
    add(Cue(S.T_TAPE + 0.2, "tape", "tape strip", lambda r=rr(): (scribble(0.35, r), 0.0), -14))
    add(Cue(S.T_FIGHTS, "thump", "box fights back", lambda r=rr(): (G.push_thump(r), 0.0), -12))
    add(Cue(S.T_SIX, "pop", "six faces fly apart", lambda r=rr(): (pop(r), 0.0), -13))
    add(Cue(S.T_HOLD, "pop", "faces snap together", lambda r=rr(): (pop(r), 0.0), -13))
    for d in (-0.6, 0.0):
        add(Cue(S.T_STOMPS + d, "stomp", "ruler stomps on boards", lambda r=rr(): (G.boot(r, 1.2), 0.0), -9))
    add(Cue(S.T_WROTE, "scribble", "brush on paper", lambda r=rr(): (scribble(0.8, r), 0.0), -16))
    return C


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
    return out, C
