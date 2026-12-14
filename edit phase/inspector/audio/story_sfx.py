# Inspector sound: factory line clanking + hum, cars rolling, brush on the number plate, rag wipes, the bad part clank,
# marching boots, tapping, the rewind tape-zip, the cars switched on the paint track, the pipe screwed on and the second
# nut spinning, chalk tick in class, a page flip for the magazine, a ding on the last line. No music.
import numpy as np
from dsp import ns, tt, lp, hp, bp, rng, pan, st, fades, colored, smooth_noise, phase, SR
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, sh, series, room, ding, knock, clank, thump, render_cues, N)  # noqa: F401


def factory_bed(dur, r, busy=1.0):
    n = ns(dur)
    x = st(lp(colored(n, r, 1.3), 220, 2) * 0.7 + np.sin(phase(np.full(n, 60.0))) * 0.05)
    x += series(dur, r, lambda q: clank(q, q.integers(4), 0.8), 0.9 * busy, (-0.8, 0.8), 0.5)[:, :n] * 0.25
    return x + room(dur, r) * 0.3


def rag(r, d=0.8):
    """rag wiping wet paint: soft cloth swishes back and forth"""
    n = ns(d)
    t = np.arange(n) / SR
    env = np.abs(np.sin(2 * np.pi * 2.5 * t)) ** 1.2
    return fades(bp(r.standard_normal(n), 700, 4000, 1) * env * 0.6, 0.02, 0.08)


def brush(r, d=1.0):
    """paint brush strokes on metal"""
    y = np.zeros(ns(d))
    t0 = 0.0
    while t0 < d - 0.2:
        L = r.uniform(0.15, 0.25)
        m = ns(L)
        tl = np.arange(m) / SR
        s = bp(r.standard_normal(m), 1500, 6000, 2) * np.sin(np.pi * tl / L) ** 1.5 * r.uniform(0.6, 1.0)
        G._place_mono(y, s, t0)
        t0 += L + r.uniform(0.04, 0.1)
    return y


def roll(dur, r):
    """a motor car rolling on wooden wheels: rumble + rattle"""
    n = ns(dur)
    y = lp(colored(n, r, 1.4), 300, 2) * 1.2 + G.rattle(dur, r, 14.0) * 0.3 + G.creak(dur, r, 40, 60, scale=0.8) * 0.3
    return fades(y, 0.2, 0.3)


def tape_zip(r, d=0.7):
    """rewind: tape-zip falling then rising chirp"""
    t = tt(d)
    f = 400 + 2600 * (t / d) ** 1.5
    y = np.sign(np.sin(phase(f))) * 0.25 + bp(r.standard_normal(len(t)), 1500, 7000, 1) * 0.3
    y *= np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.05, 0, 1)
    return lp(y, 7000, 2)


def spin(r, d=1.0):
    """a nut spun down a thread: fast metallic ratchet ticks slowing + clink seat"""
    y = np.zeros(ns(d + 0.2))
    tm, rate = 0.0, 28.0
    while tm < d:
        G._place_mono(y, G.clink(r, r.uniform(3500, 5000), 0.03, 0.8) * 0.5, tm)
        tm += 1 / rate
        rate *= 0.985
    G._place_mono(y, G.clink(r, 2600, 0.15), d)
    return y


def screw(r, d=0.7):
    """pipe screwed onto the nut: grinding thread"""
    n = ns(d)
    t = np.arange(n) / SR
    return fades(bp(r.standard_normal(n), 2000, 6000, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * 0.6, 0.02, 0.05)


def chalk(r, d=0.25):
    n = ns(d)
    t = np.arange(n) / SR
    grit = bp(r.standard_normal(n), 2200, 7500, 2) * (0.6 + 0.4 * (np.sin(2 * np.pi * 75 * t) > 0))
    return fades(grit * np.sin(np.pi * t / d) ** 0.6, 0.002, 0.01)


def page(r, d=0.5):
    t = tt(d)
    return bp(r.standard_normal(len(t)), 1000, 6000, 1) * np.exp(-((t - 0.15) / 0.08) ** 2) * 0.8


def cues():
    C = []
    R = rng(707)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    fn = T.fr(S.F_NUT16)

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    # ---- beds
    bed("amb_paint", *sh(1), lambda d, r: _f(room(d, r) + factory_bed(d, r, 0.3) * 0.4, 0.02, 0.1), -28, "hook: paint shop at night")
    bed("amb_factory", sh(2)[0], sh(5)[1], lambda d, r: _f(factory_bed(d, r)), -24, "factory line: clanks + hum")
    bed("amb_evening", *sh(6), lambda d, r: _f(room(d, r) + factory_bed(d, r, 0.2) * 0.3), -29, "evening, quiet factory")
    bed("amb_evening", *sh(7), lambda d, r: _f(room(d, r)), -30, "the crew thinking")
    bed("amb_factory", sh(8)[0], sh(10)[1], lambda d, r: _f(factory_bed(d, r, 0.6)), -26, "next morning on the line")
    bed("amb_paint", sh(11)[0], sh(14)[1], lambda d, r: _f(room(d, r) + factory_bed(d, r, 0.3) * 0.4), -28, "paint shop at night")
    bed("amb_bench", sh(15)[0], sh(16)[1], lambda d, r: _f(room(d, r) + factory_bed(d, r, 0.4) * 0.5), -28, "the bench")
    bed("amb_factory", sh(17)[0], fn, lambda d, r: _f(factory_bed(d, r, 0.6)), -27, "the inspector checks the number")
    bed("amb_bench", fn, sh(17)[1], lambda d, r: _f(room(d, r)), -30, "the nut, not the bolt")
    bed("amb_class", *sh(18), lambda d, r: _f(room(d, r) + pan(G.bird_chirps(d, r, 0.3) * 0.04, 0.6)), -30, "classroom")
    bed("amb_bench", *sh(19), lambda d, r: _f(room(d, r)), -30, "the magazine")
    bed("amb_factory", sh(20)[0], T.DUR, lambda d, r: _f(factory_bed(d, r, 0.5), 0.3, 0.4), -27, "the line to the end")

    # ---- events
    add(Cue(S.WIPE0[0], "rag", "hook: the rag wipes the number off", lambda r=rr(): (rag(r, S.WIPE0[1] - S.WIPE0[0]), 0.0), -12))
    add(Cue(S.FLASH, "whoosh", "flash after the hook", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    add(Cue(S.T_ROLL - 0.2, "roll", "cars roll down the line", lambda r=rr(): (roll(2.2, r), 0.0), -13, p=0.3))
    add(Cue(S.T_PAINTED - 0.2, "brush", "a number painted on", lambda r=rr(): (brush(r, 1.3), 0.0), -15))
    add(Cue(S.T_BAD, "clank", "the bad part: clank", lambda r=rr(): (clank(r, 2, 1.0), 0.0), -10))
    add(Cue(S.T_PERSONALLY, "knock", "'Personally.' a firm knock on the bonnet", lambda r=rr(): (knock(r, 500), 0.0), -13))
    add(Cue(S.T_MARCHES - 0.1, "boots", "the inspector marches up", lambda r=rr(): (series(S.T_NUMBER2 - S.T_MARCHES + 0.3, r, lambda q: G.boot(q, 0.8), 2.6, (-0.2, 0.2), 0.05), 0.0), -14))
    add(Cue(S.T_TAPS, "tap", "he taps the part", lambda r=rr(): (series(0.5, r, lambda q: knock(q, 1400), 6.0, (0, 0), 0.1), 0.0), -12))
    add(Cue(S.T_SQUINTS, "squint", "he squints: tiny squeak", lambda r=rr(): (G.creak(0.3, r, 300, 500) * 0.5, 0.0), -19))
    add(Cue(S.T_BEST + 0.1, "ding", "'best replacement job': ding", lambda r=rr(): (ding(r, 2093.0) * 0.8, 0.0), -16))
    add(Cue(S.T_WAIT, "scratch", "'Wait.' record stop", lambda r=rr(): (tape_zip(r, 0.35)[::-1].copy(), 0.0), -14))
    add(Cue(S.REWIND[0], "rewind", "REWIND: tape-zip", lambda r=rr(): (tape_zip(r, 0.8), 0.0), -11))
    add(Cue(S.WIPE_BAD[0], "rag", "wipe the bad car's number", lambda r=rr(): (rag(r, S.WIPE_BAD[1] - S.WIPE_BAD[0]), 0.0), -13, p=-0.3))
    add(Cue(S.WIPE_GOOD[0], "rag", "and the good car's", lambda r=rr(): (rag(r, S.WIPE_GOOD[1] - S.WIPE_GOOD[0]), 0.0), -14, p=0.3))
    add(Cue(S.PAINT13[0], "brush", "paint them back on, swapped", lambda r=rr(): (brush(r, S.PAINT13[1] - S.PAINT13[0]), 0.0), -14))
    add(Cue(S.SWITCH[0], "roll", "the two cars switched on the paint track", lambda r=rr(): (roll(S.SWITCH[1] - S.SWITCH[0] + 0.4, r), 0.0), -13))
    add(Cue(S.T_WITNESS - 0.25, "pop", "witness protection: disguise pops on", lambda r=rr(): (G.whoosh(0.35, r, 0.2, 800, 3000) * 0.6, 0.2), -15))
    add(Cue(S.T_SHORT, "clink", "bolts too short: clink", lambda r=rr(): (G.clink(r, 2400, 0.3), 0.0), -15))
    add(Cue(S.PIPE[0], "screw", "pipe screwed onto the nut", lambda r=rr(): (screw(r, S.PIPE[1] - S.PIPE[0] + 0.2), 0.0), -14))
    add(Cue(S.NUT2[0], "spin", "the second nut spins down on top", lambda r=rr(): (spin(r, S.NUT2[1] - S.NUT2[0]), 0.0), -11))
    add(Cue(S.TICK[0], "chalk", "the teacher's tick", lambda r=rr(): (chalk(r, S.TICK[1] - S.TICK[0]), 0.0), -14))
    add(Cue(S.T_MAGAZINE - 0.1, "page", "magazine page flip", lambda r=rr(): (page(r), 0.0), -15))
    add(Cue(S.T_NUMBER5 + 0.2, "ding", "check the number", lambda r=rr(): (ding(r), 0.0), -14, p=0.1))
    return C


def render(v_ref, on_event=None):
    return render_cues(cues(), v_ref)
