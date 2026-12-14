# Pigeons sound: sea + the ship (wash, hull hum, wind), wing-flutter bursts whenever the flock takes off, coos, the biplane
# props, the yard cranes creaking, the quartermaster's lantern and net swoosh, the cat's meow, the officer's snore. No music.
import numpy as np
from dsp import ns, tt, lp, hp, bp, rng, pan, st, fades, colored, smooth_noise, phase, SR, modal
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, sh, series, room, ding, knock, thump, render_cues, N)  # noqa: F401


def sea_bed(dur, r, close=0.6, hum=0.15):
    n = ns(dur)
    x = G.water_bed(dur, r, close=close, slosh_rate=0.5) * 0.8 + G.breeze(dur, r, 0.9, 0.2, 800)
    return x + st(lp(colored(n, r, 1.5), 120, 2) * hum * 3)


def yard_bed(dur, r):
    n = ns(dur)
    x = G.breeze(dur, r, 0.6, 0.15, 800) + st(lp(colored(n, r, 1.4), 250, 2) * 0.3)
    return x + series(dur, r, lambda q: G.hammer_hit(q, 0.6), 0.5, (-0.9, 0.9), 0.6)[:, :n] * 0.08


def flap(r):
    d = 0.06
    t = tt(d)
    return bp(r.standard_normal(len(t)), 500, 4000, 1) * np.sin(np.pi * t / d) ** 2


def flutter(dur, r, birds=12, rate=9.0):
    """a flock taking off: many wings clapping then fading away"""
    y = np.zeros((2, ns(dur + 0.3)))
    for b in range(birds):
        tm, p, a = r.uniform(0, 0.3), r.uniform(-0.8, 0.8), r.uniform(0.4, 1.0)
        while tm < dur:
            g = a * max(0.0, 1 - tm / dur) ** 1.5
            place_ = pan(flap(r) * g, p)
            k = ns(tm)
            y[:, k:k + place_.shape[1]] += place_
            tm += 1 / (rate * r.uniform(0.85, 1.15))
    return y


def coo(r, base=None):
    """'roo-coo-coo': low voiced 'u' with pitch hump"""
    base = base or r.uniform(180, 240)
    d = 0.9
    n = ns(d)
    t = np.arange(n) / SR
    f0 = base * (1 + 0.25 * np.exp(-((t - 0.2) / 0.1) ** 2) + 0.15 * np.exp(-((t - 0.6) / 0.1) ** 2))
    amp = np.clip(np.sin(np.pi * np.clip(t / 0.4, 0, 1)), 0, 1) * (t < 0.4) + np.clip(np.sin(np.pi * np.clip((t - 0.45) / 0.4, 0, 1)), 0, 1) * (t >= 0.45) * 0.8
    y = G.vox(f0, G.vowel_track(n, [(0, "u"), (d, "u")]), amp, r, 1.0, tilt=1.6, breath=0.15, fmax=2000)
    return fades(lp(y, 1500, 2), 0.01, 0.05)


def coos(dur, r, k=3):
    y = np.zeros((2, ns(dur + 1.0)))
    for i in range(k):
        x = pan(coo(r), r.uniform(-0.7, 0.7))
        s = ns(r.uniform(0, max(dur - 0.9, 0.05)))
        y[:, s:s + x.shape[1]] += x * r.uniform(0.5, 1.0)
    return y


def prop_drone(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for h in range(1, 7):
        y += np.sin(h * phase(np.full(n, 55.0)) + r.uniform(0, 6)) / h
    y *= 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 18 * t))
    y += lp(colored(n, r, 0.9), 900, 2) * 0.5
    return fades(y, 0.4, 0.4)


def swoosh(r, d=0.5):
    return G.whoosh(d, r, 0.3, 250, 1500)


def lantern(r):
    """lantern lifted: wire-handle squeak + glass clink"""
    return G.creak(0.4, r, 400, 600) * 0.4 + np.pad(G.clink(r, 3200, 0.12), (0, ns(0.4) - ns(0.12)))


def meow(r):
    d = 0.7
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 520 * (1 + 0.35 * np.sin(np.pi * t / d))
    amp = np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.15, 0, 1)
    y = G.vox(f0, G.vowel_track(n, [(0, "i"), (0.15, "e"), (0.4, "a"), (d, "u")]), amp, r, 1.5, tilt=1.0, breath=0.2)
    return fades(y, 0.005, 0.05)


def snore(r, d=2.2):
    """one snore in + whistle out"""
    n = ns(d)
    t = np.arange(n) / SR
    inn = (t < 1.1) * np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 1.5
    rasp = lp(r.standard_normal(n), 900, 2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 32 * t))) * inn
    out = (t >= 1.2) * np.sin(np.pi * np.clip((t - 1.2) / 0.9, 0, 1)) ** 2
    wh = np.sin(phase(np.full(n, 900.0) * (1 - 0.2 * np.clip((t - 1.2) / 0.9, 0, 1)))) * out * 0.15 + bp(r.standard_normal(n), 500, 3000, 1) * out * 0.2
    return fades(rasp + wh, 0.02, 0.1)


def cues():
    C = []
    R = rng(808)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    fn = T.fr(S.F_NORF9)

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    # ---- beds
    bed("amb_sea", 0.0, sh(3)[1], lambda d, r: _f(sea_bed(d, r), 0.02, 0.2), -24, "at sea on the Langley: wash, wind, hull hum")
    bed("amb_yard", *sh(4), lambda d, r: _f(yard_bed(d, r) + coos(d, r, 2)[:, :ns(d)] * 0.4), -25, "Norfolk shipyard")
    bed("amb_sea", sh(5)[0], fn, lambda d, r: _f(sea_bed(d, r, 0.5)), -25, "at sea")
    bed("amb_yard", fn, sh(10)[1], lambda d, r: _f(yard_bed(d, r)), -26, "Norfolk: the yard")
    bed("amb_sea", *sh(11), lambda d, r: _f(sea_bed(d, r, 0.4)), -27, "the ship: 'where is home?'")
    bed("amb_yard", *sh(12), lambda d, r: _f(yard_bed(d, r)), -27, "the yard")
    bed("amb_night", *sh(13), lambda d, r: _f(G.breeze(d, r, 0.5, 0.1, 600) + st(G.crickets(d, r, 3) * 0.05)), -29, "the yard after dark")
    bed("amb_chart", *sh(14), lambda d, r: _f(room(d, r)), -31, "the chart room")
    bed("amb_street", *sh(15), lambda d, r: _f(G.breeze(d, r, 0.5, 0.1, 900) + pan(G.bird_chirps(d, r, 0.4) * 0.06, 0.4)), -28, "the street")
    bed("amb_yard", *sh(16), lambda d, r: _f(sea_bed(d, r, 0.3, 0.3)), -26, "the Langley sails off")
    bed("amb_sea", sh(17)[0], T.DUR, lambda d, r: _f(sea_bed(d, r, 0.3, 0.2), 0.3, 0.4), -27, "the stern, the quarters")

    # ---- events
    add(Cue(0.0, "flutter", "hook: the whole flock bursts out", lambda r=rr(): (flutter(2.2, r, 18), 0.0), -10))
    add(Cue(1.0, "flutter", "hook: the ledge birds follow", lambda r=rr(): (flutter(1.2, r, 8), 0.0), -15, p=0.3))
    add(Cue(S.FLASH, "whoosh", "flash after the hook", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    add(Cue(S.T_AMERICA - 0.5, "prop", "biplane prop starts on the deck", lambda r=rr(): (prop_drone(sh(2)[1] - S.T_AMERICA + 0.5, r), 0.0), -18, p=-0.3))
    add(Cue(S.T_PIGEON2, "coo", "the carrier's own birds coo", lambda r=rr(): (coos(1.6, r, 3), 0.0), -15))
    add(Cue(S.T_TRAIN, "flutter", "training round the cranes", lambda r=rr(): (flutter(1.5, r, 10, 8), 0.0), -15))
    add(Cue(S.T_GUNS, "clank", "between the big guns", lambda r=rr(): (G.clink(r, 900, 0.6) * 0.8, 0.0), -16))
    add(Cue(S.T_BEST, "coo", "best cabin on the ship: smug coo", lambda r=rr(): (coo(r, 200), 0.0), -14))
    add(Cue(S.T_RELEASED - 0.1, "flutter", "the whole flock released", lambda r=rr(): (flutter(2.0, r, 16), 0.0), -10))
    add(Cue(S.T_WHERE7, "tick", "quick question", lambda r=rr(): (knock(r, 1200), 0.0), -16))
    add(Cue(S.T_STRAIGHT, "whoosh", "they fly straight back to Norfolk", lambda r=rr(): (G.whoosh(0.8, r) + flutter(0.8, r, 6)[:, : ns(0.8)].mean(0), 0.2), -13))
    add(Cue(S.T_SETTLE - 0.2, "flutter", "settling on the cranes: landing flaps", lambda r=rr(): (flutter(1.0, r, 10, 11), 0.0), -15, p=0.3))
    add(Cue(S.T_CRANES, "creak", "the shipyard crane creaks", lambda r=rr(): (G.creak(1.4, r, 40, 70, scale=1.2), 0.0), -13, p=-0.3))
    add(Cue(S.T_NOT10, "coo", "'Not here.' a far coo", lambda r=rr(): (coo(r) * 0.6, 0.0), -19, p=0.4))
    add(Cue(S.PLANE_IN[0], "plane", "the quartermaster flown in", lambda r=rr(): (prop_drone(S.PLANE_IN[1] - S.PLANE_IN[0] + 0.8, r), 0.0), -14, p=-0.4))
    add(Cue(S.T_DARK - 0.2, "lantern", "after dark: the lantern", lambda r=rr(): (lantern(r), 0.0), -15))
    add(Cue(S.NET, "net", "the net swooshes down", lambda r=rr(): (swoosh(r, 0.5), 0.3), -11))
    add(Cue(S.NET + 0.3, "flutter", "caught birds flapping in the net", lambda r=rr(): (flutter(0.8, r, 6, 12), 0.0), -15))
    add(Cue(S.T_SHIP13 + 0.2, "slide", "the chart ship slides out to sea", lambda r=rr(): (G.creak(0.8, r, 200, 300) * 0.3 + G.whoosh(0.8, r, 0.5) * 0.4, 0.0), -18))
    add(Cue(S.T_CAT + 0.1, "meow", "the cat", lambda r=rr(): (meow(r), 0.0), -13, p=-0.2))
    add(Cue(S.SAIL[0], "horn", "the Langley sails off: ship horn", lambda r=rr(): (lp(st(np.sin(phase(np.full(ns(1.4), 110.0))) + 0.5 * np.sin(phase(np.full(ns(1.4), 165.0))))[0], 800) * np.clip(np.linspace(0, 1.4, ns(1.4)) / 0.1, 0, 1) * np.clip((1.4 - np.linspace(0, 1.4, ns(1.4))) / 0.3, 0, 1), 0.0), -15))
    add(Cue(S.SIGN[0], "sign", "the sign flips to EXECUTIVE OFFICER", lambda r=rr(): (knock(r, 600), 0.0), -14))
    add(Cue(S.T_SLEEPS, "snore", "the officer snores in the pigeon house", lambda r=rr(): (snore(r), 0.0), -13))
    add(Cue(S.T_CLEANED + 0.3, "coo", "hope they cleaned it: a coo", lambda r=rr(): (coo(r), 0.0), -14, p=0.3))
    return C


def render(v_ref, on_event=None):
    return render_cues(cues(), v_ref)
