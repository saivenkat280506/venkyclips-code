# Shared cue machinery + extra generators for the picture-only remakes (tichborne, inspector, pigeons), 11 Dec 2026.
# Cue / render() as in drydock/audio/story_sfx.py (no subscribe hold in these scripts, so no gate).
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
        self.post = None
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _f(x, fi=0.25, fo=0.35):
    return fades(x, fi, fo)


def sh(i):
    """start / end time (s) of shot i (1-based, = story.ts shot id)"""
    a, b, _ = T.SHOTS[i]
    return T.fr(a), T.fr(b)


def series(dur, r, gen, rate, pans=(-0.6, 0.6), jitter=0.2, start=0.0):
    y = np.zeros((2, ns(dur + 1.0)))
    tm = start
    while tm < dur:
        place(y, pan(gen(r) * r.uniform(0.6, 1.0), r.uniform(*pans)), tm)
        tm += 1 / rate * r.uniform(1 - jitter, 1 + jitter)
    return y


def room(dur, r):
    n = ns(dur)
    return st(lp(colored(n, r, 1.0), 400, 2) * 0.5 + bp(colored(n, r, 0.5), 300, 2500, 1) * 0.05)


def field_bed(dur, r, wind=1.0, birds=0.35):
    x = G.breeze(dur, r, wind, 0.3, 900)
    return x + pan(G.bird_chirps(dur, r, birds, "sparrow") * 0.06, 0.4)


def crackle(dur, r, density=14.0):
    """open fire: low roar + random pops and snaps"""
    n = ns(dur)
    y = lp(colored(n, r, 1.2), 500, 2) * (0.7 + 0.3 * smooth_noise(n, r, 2.0)) * 0.6
    tm = 0.0
    while tm < dur - 0.05:
        L = ns(0.03)
        k = ns(tm)
        if k + L < n:
            tl = np.arange(L) / SR
            y[k:k + L] += bp(r.standard_normal(L), r.uniform(1200, 5000), 9000, 1) * np.exp(-tl / r.uniform(0.002, 0.008)) * r.uniform(0.3, 1.5)
        tm += r.exponential(1 / density)
    return st(y)


def hiss(dur, r, env=None):
    """a burning torch: breathy flame roar + small crackles"""
    n = ns(dur)
    y = bp(colored(n, r, 0.6), 300, 3500, 1) * (0.7 + 0.3 * smooth_noise(n, r, 4.0))
    y = y + crackle(dur, r, 9)[0] * 0.5
    if env is not None:
        y = y * env
    return fades(y, 0.05, 0.1)


def fizz(r, d=1.4):
    """flame dying: hiss falling to nothing, a last sputter, a soft smoke puff"""
    t = tt(d)
    n = len(t)
    y = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.35) * 0.8
    y += bp(r.standard_normal(n), 400, 1500, 1) * np.exp(-((t - 0.45) / 0.06) ** 2) * 0.6
    y += lp(r.standard_normal(n), 700, 2) * np.exp(-np.abs(t - 0.6) / 0.25) * 0.4
    return fades(y, 0.005, 0.2)


def rustle(dur, r, rate=1.3):
    """crawling through grass: knees and hands brushing, a swish per step"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.abs(np.sin(np.pi * rate * t)) ** 2
    y = bp(r.standard_normal(n), 1500, 7000, 2) * env * 0.5 + lp(r.standard_normal(n), 500, 2) * env ** 3 * 0.3
    return fades(y, 0.05, 0.1)


def laugh(r, base, dur=1.4, rate=5.2):
    """one person laughing: 'ha-ha-ha' pulses on an open vowel, pitch falling (dam/audio)"""
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = base * (1.25 - 0.3 * t / dur) * (1 + 0.04 * np.sin(2 * np.pi * 3 * t))
    forms = G.vowel_track(n, [(0, "a"), (dur * 0.5, "A"), (dur, "a")])
    puls = np.clip(np.sin(2 * np.pi * rate * t - r.uniform(0, 1)), 0, 1) ** 0.6
    amp = puls * np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.3, 0, 1) * (1 - 0.4 * t / dur)
    y = G.vox(f0, forms, amp, r, r.uniform(0.95, 1.08), tilt=1.0, breath=0.45)
    return fades(y, 0.002, 0.05)


def giggles(r, dur=1.4, people=3, lo=170, hi=260):
    y = np.zeros((2, ns(dur + 0.4)))
    for k in range(people):
        x = laugh(r, r.uniform(lo, hi), dur * r.uniform(0.7, 1.0), r.uniform(6.0, 7.5))
        place(y, pan(x * r.uniform(0.6, 1.0), r.uniform(-0.6, 0.6)), r.uniform(0, 0.25))
    return y


def gasp(r, base=120):
    """a sharp inhaled 'hah!': breath noise through an 'a' formant + a short voiced edge"""
    d = 0.32
    t = tt(d)
    n = len(t)
    env = np.clip(t / 0.04, 0, 1) * np.exp(-np.maximum(t - 0.08, 0) / 0.08)
    br = peq(bp(r.standard_normal(n), 600, 5000, 1), 1100, 6, 1.5) * env
    f0 = base * (1.5 - 0.3 * t / d)
    v = G.vox(f0, G.vowel_track(n, [(0, "a"), (d, "A")]), env * 0.4, r, 1.0, tilt=1.1, breath=0.6)
    return fades(br + v * 0.5, 0.002, 0.03)


def thump(r, f=70, d=0.6, grit=0.5):
    """a sack / heavy soft object set down"""
    t = tt(d)
    y = np.sin(phase(f * (1 + 0.4 * np.exp(-t / 0.02)))) * np.exp(-t / 0.08) * 1.6
    y += bp(r.standard_normal(len(t)), 300, 3000, 1) * np.exp(-t / 0.04) * grit
    return fades(y, 0, 0.1)


def puff(r, d=0.5):
    """flour puff: soft airy burst"""
    t = tt(d)
    return bp(r.standard_normal(len(t)), 800, 6000, 1) * np.exp(-t / 0.12) * np.clip(t / 0.01, 0, 1) * 0.6


def ding(r, f0=1568.0):
    return modal(2.0, [(f0, 1.0, 0.9), (f0 * 2.76, 0.3, 0.3), (f0 * 5.4, 0.1, 0.12)], r)


def knock(r, f=800):
    return modal(0.3, [(r.uniform(f * 0.9, f * 1.1), 1.0, 0.04), (r.uniform(f * 2.2, f * 2.6), 0.5, 0.02)], r)


def clank(r, k=0, d=1.0):
    """steel clank with ring"""
    t = tt(d)
    ring = modal(d, [(310 + 40 * k, 1.0, 0.2), (742, 0.6, 0.14), (1290, 0.45, 0.1), (2110, 0.3, 0.06)], r)
    hit = bp(r.standard_normal(len(t)), 300, 5000, 1) * np.exp(-t / 0.006)
    return fades(ring * 0.6 + hit + np.exp(-t / 0.05) * np.sin(phase(80)) * 0.8, 0, 0.1)


def render_cues(C, v_ref):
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
    return out, C
