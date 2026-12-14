# Lone woman of San Nicolas Island: storm, surf, rowing, hut wind and fire, the wave on the sand message, a mission bell,
# a candle and sunset. Events mirror story.ts / cast.ts. Quiet and plain from line 8 on (no comic sounds near her death).
# Voice and SFX fully silent through the subscribe hold.
import numpy as np
from dsp import SR, ns, tt, rng, lp, hp, bp, pan, st, place, fades, colored, smooth_noise, modal, phase
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, series, rustle, thump, knock, crackle, render_cues, N)  # noqa: F401


# ---------------- generators ----------------
def mix(*xs):
    """sum signals of different lengths (mono or stereo), padded at the end"""
    xs = [st(x) if np.ndim(x) == 1 else x for x in xs]
    n = max(x.shape[1] for x in xs)
    return sum(np.pad(x, ((0, 0), (0, n - x.shape[1]))) for x in xs)


def rain(dur, r):
    n = ns(dur)
    y = bp(colored(n, r, 0.3), 1200, 8000, 1) * (0.8 + 0.2 * smooth_noise(n, r, 1.5))
    return st(y + G.bubbles(dur, r, 90, 1800, 5000, (0.002, 0.006)) * 0.25)


def surf(dur, r, period=4.2):
    """swell breaking and drawing back: noise under slow asymmetric envelopes, over a low rumble"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.full(n, 0.18)
    tm = r.uniform(-1.0, 0.8)
    while tm < dur:
        d = t - tm
        env += np.where(d < 0, np.exp(-(d / 0.45) ** 2), np.exp(-d / 1.1))
        tm += period * r.uniform(0.75, 1.25)
    y = bp(colored(n, r, 0.5), 250, 4500, 1) * env + lp(colored(n, r, 1.1), 220, 2) * 0.5
    return st(y)


def storm(dur, r):
    return mix(rain(dur, r) * 0.8, surf(dur, r, 2.8), G.breeze(dur, r, 1.3, 0.5, 1100))


def gull(r, calls=3):
    y = np.zeros(ns(0.34 * calls + 0.3))
    for k in range(calls):
        d = 0.28 - 0.03 * k
        t = tt(d)
        f = r.uniform(1350, 1550) * (1 + 0.35 * np.sin(np.pi * np.minimum(1, t / d * 1.4)) - 0.25 * t / d)
        ph = phase(f)
        x = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.7
        a = ns(k * 0.34)
        y[a:a + len(x)] += x * (1 - 0.2 * k)
    return y


def shore(dur, r, gulls=0.2):
    x = mix(surf(dur, r), G.breeze(dur, r, 0.5, 0.2, 900) * 0.6)[:, :ns(dur)]
    place(x, pan(series(dur, r, gull, gulls, start=r.uniform(0.3, 1.5))[0] * 0.12, r.uniform(-0.5, 0.5)), 0.0)
    return x


def hut_air(dur, r, fire=1.0, night=False):
    x = mix(G.breeze(dur, r, 0.9, 0.45, 650), crackle(dur, r, 9) * 0.45 * fire)
    if night:
        x = mix(x, G.crickets(dur, r, 3) * 0.05)
    return x[:, :ns(dur)]


def evening(dur, r):
    return mix(G.breeze(dur, r, 0.5, 0.15, 600), surf(dur, r, 5.5) * 0.25, G.crickets(dur, r, 2) * 0.02)[:, :ns(dur)]


def thunder(r, d=2.2):
    t = tt(d)
    n = len(t)
    crack = bp(r.standard_normal(n), 400, 5000, 1) * np.exp(-t / 0.08)
    roll = lp(colored(n, r, 1.3), 260, 2) * np.exp(-t / 0.7) * (1 + 0.6 * smooth_noise(n, r, 7.0)) * 4.0
    return fades(crack * 0.7 + roll, 0.004, 0.4)


def oars(r, strokes=3, gap=0.62):
    """rowing: rowlock creak, blade dipping in"""
    y = np.zeros(ns(gap * strokes + 0.6))
    for k in range(strokes):
        for x, at in ((G.creak(0.22, r, 90, 140) * 0.35, k * gap), (bp(r.standard_normal(ns(0.3)), 500, 3500, 1) * np.sin(np.pi * np.linspace(0, 1, ns(0.3))) ** 2 * 0.5, k * gap + 0.2)):
            a = ns(at)
            x = np.asarray(x)[: len(y) - a]
            y[a:a + len(x)] += x / (np.abs(x).max() + 1e-9) * (0.5 if at == k * gap else 1.0)
    return y


def wash(r):
    """one wave running up over the sand message and drawing back"""
    d = 1.5
    t = tt(d)
    n = len(t)
    env = np.clip(t / 0.3, 0, 1) ** 2 * np.exp(-np.maximum(t - 0.35, 0) / 0.45)
    y = bp(r.standard_normal(n), 300, 6000, 1) * env + lp(colored(n, r, 1.0), 250, 2) * env * 0.8
    y += G.bubbles(d, r, 120, 900, 3500, (0.003, 0.01)) * np.clip((t - 0.4) / 0.2, 0, 1) * np.exp(-np.maximum(t - 0.6, 0) / 0.4) * 0.4
    return fades(y, 0.02, 0.3)


def bark(r):
    """seal bark: two short rough 'arf's"""
    y = np.zeros(ns(0.7))
    for k, at in enumerate((0.0, 0.3)):
        d = 0.2
        n = ns(d)
        t = np.arange(n) / SR
        amp = np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.08, 0, 1)
        x = G.vox(230 * (1 - 0.25 * t / d), G.vowel_track(n, [(0, "A"), (d, "U")]), amp, r, 0.9, tilt=1.0, breath=0.5, jitter=0.05)
        a = ns(at)
        y[a:a + n] += x * (1 - 0.3 * k)
    return y


def scratches(r, d=1.4):
    """tally marks cut into bone"""
    return series(d, r, lambda q: fades(bp(q.standard_normal(ns(0.09)), 1800, 6000, 1), 0.01, 0.03), 6.0, (-0.1, 0.1))


def steps(r, d=1.2):
    """feet in sand"""
    return series(d, r, lambda q: fades(lp(q.standard_normal(ns(0.18)), 1400, 2) * np.exp(-tt(0.18) / 0.05), 0.01, 0.04), 3.2, (-0.3, 0.3))


def bell(r, f0=392.0):
    """distant mission bell, one soft stroke"""
    d = 3.0
    return fades(modal(d, [(f0 * 0.5, 0.4, 1.8), (f0, 1.0, 1.3), (f0 * 1.19, 0.5, 1.0), (f0 * 1.5, 0.3, 0.8), (f0 * 2.0, 0.35, 0.6), (f0 * 2.74, 0.15, 0.3)], r), 0.008, 0.8)


def gutter(r, d=1.4):
    """candle flame fluttering low"""
    n = ns(d)
    y = lp(colored(n, r, 0.8), 900, 2) * np.clip(0.6 + 0.8 * smooth_noise(n, r, 9.0), 0, None)
    return fades(y, 0.25, 0.6)


def chord(r):
    """soft open fifth for the closing question"""
    return fades(modal(1.8, [(440.0, 1.0, 0.8), (659.3, 0.7, 0.7), (880.0, 0.25, 0.4)], r), 0.05, 0.4)


# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1835)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    sh = T.shot

    def bed(name, a, b, gen, lvl, desc, fi=0.25, fo=0.35, pre=0.15, post=0.15):
        a0, d = max(0.0, a - pre), b + post - max(0.0, a - pre)
        add(Cue(a0, name, desc, lambda d=d, r=rr(): (_f(gen(d, r), fi, fo), 0.0), lvl, "bed", send=0.0))

    def ev(t, name, desc, gen, lvl, p=0.0):
        add(Cue(t, name, desc, lambda r=rr(): (gen(r), 0.0), lvl, p=p))

    # ---- ambience beds
    bed("amb_storm", 0.0, sh(3)[1], storm, -24, "hook storm: rain, surf, wind", fi=0.02)
    bed("amb_island", sh(4)[0], sh(5)[0], lambda d, r: shore(d, r, 0.6), -26, "San Nicolas: surf and gulls")
    bed("amb_beach", *sh(5), shore, -27, "beach: surf, gulls")
    bed("amb_storm2", sh(6)[0], sh(8)[0], storm, -23, "the storm hits")
    bed("amb_after", *sh(8), storm, -29, "storm easing under her line")
    bed("amb_pools", *sh(9), shore, -26, "tide pools: surf, gulls")
    bed("amb_hut", *sh(10), hut_air, -27, "hut: wind and fire", post=0.13)
    bed("amb_sew", *sh(11), lambda d, r: hut_air(d, r, 1.6), -27, "by the fire", post=0.13)
    bed("amb_night", *sh(12), lambda d, r: hut_air(d, r, 0.4, True), -28, "years pass: wind, crickets", post=0.13)
    bed("amb_1853", sh(13)[0], T.HOLD_A, shore, -27, "1853 beach: surf, gulls", fo=0.05, post=0.0)
    bed("amb_wash", T.HOLD_B, sh(16)[0], shore, -28, "beach after the hold", fi=0.3, pre=0.0)
    bed("amb_found", *sh(16), lambda d, r: hut_air(d, r, 0.7), -28, "found at the hut: wind, fire")
    bed("amb_mission", sh(17)[0], sh(19)[0], evening, -30, "Santa Barbara evening air", post=0.17)
    bed("amb_candle", *sh(19), evening, -33, "quiet sunset at the candle", post=0.17)
    bed("amb_sunset", sh(20)[0], T.DUR, lambda d, r: shore(d, r, 0.25), -28, "her rock at sunset: surf", fo=0.4)
    # ---- events
    ev(T.BOLTS[0], "thunder1", "lightning behind the schooner", thunder, -13, 0.2)
    ev(T.CUT[4], "whoosh", "flash after the hook", lambda r: G.whoosh(0.5, r), -16)
    ev(T.CUT[5] + 0.3, "oars", "the ship's boat rows her people out", lambda r: oars(r, 3), -17, -0.3)
    ev(T.BOLTS[1], "thunder2", "the storm hits", thunder, -13, -0.2)
    ev(T.T_PANICKED, "timbers", "the schooner's timbers strain", lambda r: G.creak(1.1, r, 70, 150), -18, 0.2)
    ev(T.BOLTS[2], "thunder3", "far thunder", lambda r: lp(thunder(r), 1200, 1), -18, 0.4)
    ev(T.T_SHELLFISH, "shell", "shell knocked on rock", lambda r: series(0.5, r, lambda q: knock(q, 1100), 5.0, (-0.1, 0.1)), -19, -0.2)
    ev(T.T_SEAL, "seal", "a sea lion barks", bark, -18, 0.45)
    ev(T.T_WHALE, "bone", "hollow whale bone knock", lambda r: mix(knock(r, 320), thump(r, 110, 0.4, 0.2) * 0.5), -18, 0.1)
    ev(T.T_SEWS, "feathers", "feather rustle while she sews", lambda r: rustle(1.3, r, 2.2), -20)
    ev(T.CUT[12] + 0.05, "tally", "tally marks on the bone", lambda r: scratches(r, T.T_THREE - T.CUT[12]), -19, -0.35)
    ev(T.CUT[13] + 0.05, "rowing", "the hunters row in", lambda r: oars(r, 3, 0.55), -16, 0.1)
    ev(25.35, "ground", "the hull slides onto sand", lambda r: fades(lp(colored(ns(0.6), r, 0.8), 800, 2), 0.05, 0.3), -18)
    ev(T.T_FOOT, "prints", "footprints: a low soft hit", lambda r: thump(r, 90, 0.7, 0.2), -17)
    ev(T.T_WASH, "wash", "a wave washes the sand message away", wash, -11)
    ev(T.CUT[16] + 0.05, "steps", "the hunters walk up to her", lambda r: steps(r, 1.0), -20, 0.2)
    ev(T.T_BAPTIZED, "bell", "one distant mission bell", bell, -20, 0.25)
    ev(T.T_DIES, "candle", "the candle gutters", gutter, -26)
    ev(T.T_ALONE10, "question", "soft closing tone", chord, -20)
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
    out, C = render_cues(cues(), v_ref)
    return _gate(out), C
