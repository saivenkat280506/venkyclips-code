# Sound effects + ambience beds of the short as a cue list timed to the picture (tools/audio/short_timeline.py),
# rendered into one stereo SFX stem. Level convention: each EVENT has a naive level (LU vs the voice, max momentary)
# and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not. coweyes: Botswana places, silent 1 s subscribe hold.
import os
import wave
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, pan, st, place, fades, make_ir, convolve_st, momentary_max,
                 integrated, colored, smooth_noise, modal, phase)
import sfx_gen as G
import short_timeline as T

N = ns(T.DUR)
SFX_DB = -6.0
SAMPLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "samples")


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send = kind, p, extra, lpf, send
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


# ---------------- generators ----------------
def chalk(r, dur=0.16):
    """chalk on a green board: scratchy band noise with a squeak"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.minimum(1, t / dur)) ** 0.6
    grit = bp(r.standard_normal(n), 2200, 7500, 2) * (0.6 + 0.4 * (np.sin(2 * np.pi * r.uniform(60, 90) * t) > 0))
    sq = np.sin(phase(r.uniform(2600, 3400) * (1 + 0.05 * np.sin(2 * np.pi * 14 * t)))) * 0.25 * np.exp(-((t - dur * 0.5) / (dur * 0.25)) ** 2)
    return fades((grit + sq) * env, 0.002, 0.01)


def strokes(r, n=3, gap=0.14):
    """tally strokes: n short chalk marks"""
    y = np.zeros(ns(gap * n + 0.1))
    for i in range(n):
        G._place_mono(y, chalk(r, 0.1), i * gap)
    return y


def brush(r, dur=0.32):
    """a loaded brush dragged over hide: wet, soft band noise with a sticky start"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.minimum(1, t / dur)) ** 0.8
    y = bp(r.standard_normal(n), 600, 3800, 1) * (0.75 + 0.25 * smooth_noise(n, r, 30)) * env
    y += G.bubbles(dur, r, 60, 300, 1200, (0.004, 0.012)) * 0.25 * env
    return fades(y, 0.01, 0.03)


def clip(name, a, b, fade=0.06):
    """a cut of a real recording in audio/samples (Wikimedia Commons: cows CC0, lion public domain), mono, peak 0.9"""
    w = wave.open(os.path.join(SAMPLES, name + ".48k.wav"))
    assert w.getframerate() == SR and w.getnchannels() == 1
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    w.close()
    y = x[ns(a):ns(b)].copy()
    return fades(y * (0.9 / np.abs(y).max()), 0.03, fade)


def laugh(r, base=150.0, k=4):
    """'ha ha ha': falling syllables with a breathy onset each"""
    y = np.zeros(ns(k * 0.15 + 0.2))
    for i in range(k):
        d = 0.11
        n = ns(d)
        t = np.arange(n) / SR
        f0 = base * (1.25 - 0.07 * i) * (1 - 0.2 * t / d)
        amp = np.clip(t / 0.015, 0, 1) * np.clip((d - t) / 0.04, 0, 1) * (1 - 0.12 * i)
        x = G.vox(f0, G.vowel_track(n, [(0, "A"), (d, "a")]), amp, r, r.uniform(0.95, 1.05), tilt=1.05, breath=0.4)
        G._place_mono(y, x, i * 0.15)
    return y


def gasp(r, dur=0.42):
    """sharp in-breath with a little rising 'ah'"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / (dur * 0.7), 0, 1) ** 1.5 * np.clip((dur - t) / 0.05, 0, 1)
    air = bp(r.standard_normal(n), 900, 4500, 1) * env
    f0 = np.linspace(190, 300, n)
    voice = G.vox(f0, G.vowel_track(n, [(0, "er"), (dur, "a")]), env, r, 1.0, tilt=1.2, breath=0.8)
    return air * 1.5 + voice * 0.5


def dust_puff(r, dur=0.35):
    """a cow gone: soft 'poof' of dust"""
    t = tt(dur)
    env = (1 - np.exp(-t / 0.008)) * np.exp(-t / 0.09)
    y = lp(r.standard_normal(len(t)), 1800, 2) * env
    y += np.sin(phase(150 * np.exp(-t / 0.2) + 50)) * np.exp(-t / 0.05) * 0.6
    return fades(y, 0.002, 0.05)


SIGN_PRE = 0.3


def sign_fall(r):
    """the wooden sign tips (creak + swish, SIGN_PRE s) and lands flat with its dust"""
    hit = lp(G.hammer_hit(r, 0.8), 2500, 1)
    G._place_mono(hit, dust_puff(r) * 0.8, 0.02)
    y = np.zeros(ns(SIGN_PRE) + len(hit))
    cr = G.creak(SIGN_PRE, r, 60, 150)
    sw = G.whoosh(SIGN_PRE, r, peak=0.26, f_lo=250, f_hi=1400, tail=0.05)
    G._place_mono(y, cr / np.abs(cr).max() * np.abs(hit).max() * 0.25, 0.0)
    G._place_mono(y, sw / np.abs(sw).max() * np.abs(hit).max() * 0.2, 0.0)
    G._place_mono(y, hit, SIGN_PRE)
    return y


def ping(r):
    d = 1.0
    t = tt(d)
    return (np.sin(phase(1568.0 + 0 * t)) + 0.35 * np.sin(phase(3136.0 + 0 * t))) * np.exp(-t / 0.25) * (1 - np.exp(-t / 0.004))


def place_bed(place_, dur, r):
    """one ambience per place; crickets only in the night kraal"""
    if place_ == "night":
        return G.breeze(dur, r, 0.35, 0.08, 500) + st(G.crickets(dur, r, 4) * 0.12)
    wind, gust, bright, birds, kind = {"kraal": (0.55, 0.15, 800, 0.25, "sparrow"), "savanna": (0.9, 0.2, 1100, 0.15, "blackbird"),
                                       "field": (0.8, 0.18, 950, 0.35, "sparrow"), "camp": (0.45, 0.12, 700, 0.2, "sparrow")}[place_]
    return G.breeze(dur, r, wind, gust, bright) + pan(G.bird_chirps(dur, r, birds, kind) * 0.07, 0.4)


# ---------------- cue list ----------------
# Cue(t, name, desc, gen -> (audio, anchor s), naive LU vs voice, kind "event"|"bed", p=pan, extra=dB offset)
def cues():
    C = []
    R = rng(1943)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    A = lambda i: T.fr(T.A[i])
    cut = lambda t: T.fr(round(t * T.FPS) - 2)
    # ambience spans follow the story.ts CUTS (some lines change place mid-line); none inside the hold
    spans = [("kraal", 0.0, A(2)), ("savanna", A(2), A(4)), ("night", A(4), cut(T.T_BY)), ("field", cut(T.T_BY), A(5)),
             ("savanna", A(5), A(6)), ("kraal", A(6), A(10)), ("field", A(10), A(11)), ("savanna", A(11), cut(T.T_AND11)),
             ("camp", cut(T.T_AND11), T.T_HOLD0), ("field", T.T_HOLD1, cut(T.T_FIFTEEN)), ("camp", cut(T.T_FIFTEEN), A(14)),
             ("savanna", A(14), A(15)), ("kraal", A(15), T.DUR)]
    for s, a, b in spans:
        a0 = a if a == T.T_HOLD1 else max(0.0, a - 0.15)
        b0 = b if b == T.T_HOLD0 else b + 0.15
        add(Cue(a0, f"amb_{s}", f"{s} ambience bed", lambda s=s, d=b0 - a0, r=rr(): (_f(place_bed(s, d, r), 0.15, 0.2), 0.0),
                -27 if s == "night" else -29, "bed", send=0.0))

    def ev(t, name, desc, fn, naive, p=0.0, anchor=0.0, **kw):
        add(Cue(t, name, desc, lambda r=rr(): (fn(r), anchor), naive, p=p, **kw))

    ev(0.62, "brush_dab", "hook: the brush dabs the painted eye", lambda r: brush(r, 0.28), -10, 0.2)
    ev(1.0, "gasp", "punch to the farmer's shocked face", gasp, -9, -0.3)
    ev(2.56, "moo_hook", "the cow has swung its head round", lambda r: clip("cow_vezo", 0.17, 0.98), -7, 0.1)
    ev(T.T_END + 0.36, "laugh", "the farmers laugh: wrong end", laugh, -8, -0.3)
    ev(T.T_LIONS + 0.18, "growl_lions", "Lions.", lambda r: clip("lion", 0.40, 1.75, 0.3), -6, -0.2)
    ev(T.T_PAINTS, "brush_eye1", "first giant eye", lambda r: brush(r, 0.4), -9, -0.2)
    ev(T.T_GIANT, "brush_eye2", "second giant eye", lambda r: brush(r, 0.4), -9, 0.2)
    ev(T.T_BREAKFAST + 0.64, "laugh_smug", "smug farmer chuckle", lambda r: laugh(r, 125.0, 3), -10, -0.35)
    ev(T.T_KEEPS, "chalk_count", "he keeps count: tally strokes", strokes, -10, 0.25)
    for i, dt in enumerate([-0.6, -0.1, 0.35]):
        ev(T.T_DISAPPEAR + dt, f"dust_puff{i + 1}", "a plain cow vanishes", dust_puff, -9, [-0.4, 0.0, 0.4][i])
    ev(T.T_FIFTEEN - 0.07, "chalk_15", "board: 15 of 835", strokes, -9, -0.1)
    ev(T.T_FOUR - 0.07, "chalk_4", "board: 4 of 543", strokes, -9, 0.0)
    ev(T.T_NOT - 0.07, "chalk_0", "board: 0 of 683", lambda r: strokes(r, 1), -8, 0.1)
    ev(T.T_WHEN - 0.68, "growl_stalk", "the lion stalks through the grass", lambda r: clip("lion", 7.35, 8.65, 0.25), -10, 0.0)
    ev(T.T_GIVES + 0.42, "growl_giveup", "the lion grumbles and turns away", lambda r: clip("lion", 5.60, 6.45, 0.3), -10, 0.3)
    ev(T.T_FIRST + 0.5, "ping", "question ping", ping, -11, 0.0, send=0.25)
    ev(49.42, "moo_loop", "loop back to the hook cow", lambda r: clip("cow_antefasy", 0.58, 1.22), -8, 0.1)
    return C


def _f(x, fi=0.25, fo=0.35):
    return fades(x, fi, fo)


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
    gate = np.ones(N)                                      # the hold is silent (beds, tails) until the sign tips
    a, b, c = ns(T.T_HOLD0 - 0.08), ns(T.T_HOLD0), ns(T.T_HOLD1)
    gate[a:b] = np.linspace(1, 0, b - a)
    gate[b:c] = 0.0
    out *= gate[None, :]
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
