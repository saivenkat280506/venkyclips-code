# Eggnog sound: barracks fire crackle + room tone (hall), winter wind + river at night, the tavern murmur across the water,
# snow crunch on the parade ground, a court room. Events mirror story.ts / cast.ts: the jug pouring into the bowl, the flash,
# the officer hammering NO SPIRITS, the ladle dripping back, the guard's lantern, oars, the jug handoff, the window climb,
# the 'rocket fuel' gasp + fizz, the quiet party murmur, 4 am: clock chimes 4, yelling, a mug smashed, the chair through
# the window (glass + shards), running feet and the officer's yelp; the parade drum, the gavel, the banner thud revealing
# Davis + a sly sting, the morning-after groan, a mug clink + ding on the question. SFX silent through the subscribe hold.
import numpy as np
from dsp import SR, ns, tt, rng, lp, hp, bp, pan, st, place, fades, colored, smooth_noise, modal, phase
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, series, room, crackle, fizz, giggles, gasp, thump, ding, knock, render_cues, N)  # noqa: F401


# ---------------- eggnog generators ----------------
def mix(*xs):
    """sum signals of different lengths (mono or stereo), padded at the end"""
    xs = [st(x) if np.ndim(x) == 1 else x for x in xs]
    n = max(x.shape[1] for x in xs)
    return sum(np.pad(x, ((0, 0), (0, n - x.shape[1]))) for x in xs)


def hall_bed(dur, r, fire=1.0):
    return room(dur, r) * 0.6 + crackle(dur, r, 10) * 0.5 * fire


def night_bed(dur, r, water=0.6):
    """winter wind over the Hudson + the river lapping"""
    return G.breeze(dur, r, 1.0, 0.3, 700) + G.water_bed(dur, r, close=water, slosh_rate=0.4) * 0.5


def murmur(dur, r, people=5, lo=100, hi=170, active=0.6):
    y = np.zeros((2, ns(dur)))
    for k in range(people):
        x = G.babble(dur, r, r.uniform(lo, hi), r.uniform(0.9, 1.1), rate=r.uniform(3.8, 5.0), active=active)
        place(y, pan(x * r.uniform(0.5, 1.0), r.uniform(-0.8, 0.8)), 0.0)
    return y


def crunch(r):
    """one boot in snow"""
    d = 0.25
    t = tt(d)
    return bp(r.standard_normal(len(t)), 400, 4000, 1) * np.exp(-t / 0.06) * (0.6 + 0.4 * (r.random(len(t)) > 0.7)) + lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.03)


def snow_bed(dur, r):
    return mix(G.breeze(dur, r, 0.8, 0.2, 800), series(dur, r, crunch, 3.0, jitter=0.5)[:, :ns(dur)] * 0.25)


def pour(dur, r):
    """liquid glugging from a jug into a bowl: pulsed bubbly stream + splatter"""
    n = ns(dur)
    t = np.arange(n) / SR
    pul = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 3.2 * t + smooth_noise(n, r, 1.0)))
    y = G.bubbles(dur, r, 160 * pul, 300, 1600, (0.006, 0.025), pul, rise=(3, 9)) + bp(colored(n, r, 0.4), 700, 5000, 1) * pul * 0.35
    return fades(y, 0.05, 0.2)


def drip(r):
    d = 0.2
    t = tt(d)
    return np.sin(phase(900 * (1 + 0.8 * t / d))) * np.exp(-t / 0.03) * 0.7


def oar(r):
    """oar blade in and pulled: plunk + swish + drips"""
    d = 0.9
    t = tt(d)
    y = np.sin(phase(r.uniform(180, 240) * (1 + 1.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) * 0.6
    y += bp(r.standard_normal(len(t)), 500, 4000, 1) * np.exp(-((t - 0.25) / 0.15) ** 2) * 0.5
    y += G.bubbles(d, r, 20, 800, 3000, (0.004, 0.012))
    return fades(y, 0.002, 0.1)


def lantern(r, d=1.0):
    """the guard's lantern swinging on its iron bail: squeaks + a rattle"""
    return mix(G.creak(d, r, 5, 8, scale=0.4) * 0.6, G.rattle(d, r, 6.0) * 0.4)


def stone_jug(r):
    """stoneware jug set down in the boat: hollow knock + slosh"""
    n = ns(0.5)
    k = np.pad(knock(r, 300), (0, n))[:n]
    return k + thump(r, 90, 0.5, 0.3)[:n] * 0.6 + G.bubbles(0.5, r, 30, 300, 1200, (0.01, 0.03))[:n] * 0.3


def shatter(r, d=1.6, big=1.0):
    """glass breaking: crack transient + many bright clinks falling off"""
    y = np.zeros(ns(d))
    t = tt(d)
    y += hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.02) * 1.2 * big
    y += np.exp(-t / 0.05) * np.sin(phase(110)) * 0.6 * big
    k = 0
    while k < 60 * big:
        tm = r.exponential(0.18)
        if tm < d - 0.15:
            place_mono = G.clink(r, None, 0.12) * r.uniform(0.2, 0.8) * np.exp(-tm / 0.5)
            a = ns(tm)
            y[a:a + len(place_mono)] += place_mono[: len(y) - a]
        k += 1
    return fades(y, 0, 0.1)


def chime(r, f0=523.0):
    return modal(1.6, [(f0, 1.0, 0.8), (f0 * 2.0, 0.4, 0.5), (f0 * 3.01, 0.25, 0.3), (f0 * 4.2, 0.1, 0.15)], r)


def chimes(r, k=4, gap=0.5):
    y = np.zeros(ns(gap * (k - 1) + 1.6))
    for i in range(k):
        x = chime(r)
        a = ns(gap * i)
        y[a:a + len(x)] += x
    return y


def footsteps(dur, r, rate=6.0):
    return series(dur, r, lambda rr: G.boot(rr, 1.0), rate, jitter=0.15)


def drum(r):
    """snare tap on a parade drum"""
    d = 0.4
    t = tt(d)
    y = modal(d, [(190, 1.0, 0.06), (330, 0.4, 0.04)], r) + bp(r.standard_normal(len(t)), 2000, 8000, 1) * np.exp(-t / 0.08) * 0.8
    return fades(y, 0, 0.05)


def gavel(r):
    d = 0.6
    t = tt(d)
    y = modal(d, [(r.uniform(380, 450), 1.0, 0.05), (r.uniform(900, 1050), 0.5, 0.03)], r) + np.exp(-t / 0.06) * np.sin(phase(90)) * 1.0
    return fades(y + bp(r.standard_normal(len(t)), 600, 5000, 1) * np.exp(-t / 0.004) * 0.8, 0, 0.05)


def sting(r):
    """sly sting: two plucked low notes, then a sneaky muted high one"""
    y = np.zeros(ns(1.4))
    for tm, f, a in ((0.0, 147.0, 1.0), (0.22, 139.0, 0.9), (0.55, 587.0, 0.5)):
        x = modal(0.8, [(f, 1.0, 0.25), (f * 2, 0.4, 0.15), (f * 3, 0.2, 0.08)], r) * a
        k = ns(tm)
        y[k:k + len(x)] += x
    return fades(y, 0, 0.2)


def mug_smash(r):
    """pottery mug smashed on the floor: thud + ceramic crack + shards"""
    return mix(thump(r, 120, 0.5, 0.8) * 0.7, shatter(r, 0.5, 0.35))


def mug_clink(r):
    return mix(modal(0.6, [(r.uniform(1100, 1300), 1.0, 0.12), (r.uniform(2700, 3100), 0.4, 0.05)], r), G.clink(r, 2400, 0.3) * 0.5)


def groan(r):
    """hungover 'ughhh': long falling voiced moan"""
    d = 1.1
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 105 * (1.15 - 0.3 * t / d)
    amp = np.clip(t / 0.1, 0, 1) * np.clip((d - t) / 0.3, 0, 1)
    return G.vox(f0, G.vowel_track(n, [(0, "U"), (d * 0.5, "A"), (d, "er")]), amp, r, 1.0, tilt=1.1, breath=0.4)


# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1826)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    sh = S.shot

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    # ---- ambience beds
    bed("amb_hall", *sh(1), lambda d, r: _f(hall_bed(d, r), 0.02, 0.1), -27, "hook: barracks fire crackle, room")
    bed("amb_night", sh(2)[0], sh(4)[0], lambda d, r: _f(night_bed(d, r, 0.4)), -24, "winter wind + river at night")
    bed("amb_hall", *sh(4), lambda d, r: _f(hall_bed(d, r)), -28, "hall: fire crackle")
    bed("amb_night", sh(5)[0], sh(8)[0], lambda d, r: _f(night_bed(d, r, 0.9)), -24, "the river at night")
    bed("amb_tavern", *sh(6), lambda d, r: _f(murmur(d, r, 5, 95, 160, 0.7) * 0.35 + G.breeze(d, r, 0.5, 0.2, 600)), -28, "tavern murmur across the jetty")
    bed("amb_hall", *sh(8), lambda d, r: _f(hall_bed(d, r)), -28, "hall: fire crackle")
    bed("amb_party", *sh(9), lambda d, r: _f(hall_bed(d, r) + murmur(d, r, 6, 100, 160, 0.5) * 0.5), -25, "quiet party murmur + fire")
    bed("amb_riot", sh(10)[0], sh(13)[0], lambda d, r: _f(hall_bed(d, r, 0.6) + murmur(d, r, 8, 120, 200, 0.85)), -21, "4 am: rowdy room")
    bed("amb_snow", *sh(13), lambda d, r: _f(snow_bed(d, r)), -26, "parade ground: wind + snow crunch")
    bed("amb_court", sh(14)[0], sh(16)[0], lambda d, r: _f(room(d, r) + murmur(d, r, 3, 100, 140, 0.3) * 0.15), -32, "court room tone")
    bed("amb_morning", *sh(16), lambda d, r: _f(room(d, r) + G.bird_chirps(d, r, 0.3, "sparrow")[None, :] * 0.03), -31, "morning after: quiet room")
    bed("amb_hall", sh(17)[0], T.DUR, lambda d, r: _f(hall_bed(d, r), 0.2, 0.4), -27, "the question: fire crackle")
    # ---- events
    add(Cue(0.0, "pour", "hook: the jug glugs into the bowl", lambda r=rr(): (pour(sh(1)[1] - 0.1, r), 0.0), -14, p=-0.1, send=0.05))
    add(Cue(S.FLASH, "whoosh", "flash after the hook", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    # hammer strikes where cast.ts wig(1.7) wraps (t * 1.7 integer)
    for k in range(int(sh(3)[0] * 1.7) + 1, int(sh(3)[1] * 1.7) + 1):
        if sh(3)[0] + 0.1 < k / 1.7 < sh(3)[1] - 0.1:
            add(Cue(k / 1.7, "hammer", "officer nails up NO SPIRITS (strike)", lambda r=rr(): (G.hammer_hit(r, 0.8), 0.0), -12, p=-0.2))
    add(Cue(sh(4)[0] + 0.2, "drip", "ladle poured back: drips into the bowl", lambda r=rr(): (series(sh(4)[1] - sh(4)[0] - 0.4, r, drip, 3.6, jitter=0.4), 0.0), -17))
    add(Cue(sh(5)[0] + 0.1, "lantern", "the guard waves his lantern", lambda r=rr(): (lantern(r, S.T_ROW - sh(5)[0] - 0.2), 0.0), -18, p=0.3))
    # oars enter the water when story.ts oarIn phase (row = 1.1 * u, + 0.08 for the 2nd pair) passes 0.25
    u0 = sh(5)[0]
    for k in range(0, 12):
        for i, pp in ((0, -0.3), (1, 0.3)):
            tm = u0 + (k + 0.25 - 0.08 * i) / 1.1
            if S.T_ROW - 0.15 < tm < sh(5)[1] - 0.2:
                add(Cue(tm, "oar", "oar dips into the dark river", lambda r=rr(): (oar(r), 0.0), -15, p=pp))
    add(Cue(S.T_GALLONS, "jug", "jugs handed down into the boat", lambda r=rr(): (series(1.0, r, stone_jug, 2.0), 0.0), -12))
    add(Cue(sh(7)[0] + 0.2, "climb", "climbing in at the window: creak + scuffle", lambda r=rr(): (mix(G.creak(1.0, r, 40, 70, scale=0.9) * 0.7, series(0.8, r, lambda q: G.boot(q, 0.5), 3.0) * 0.5), 0.0), -15, p=0.3))
    add(Cue(S.T_ROCKET + 0.05, "gasp", "rocket: the taster gasps", lambda r=rr(): (gasp(r, 130), 0.0), -10))
    add(Cue(S.T_ROCKET + 0.2, "fizz", "fumes fizz off the ladle", lambda r=rr(): (fizz(r, 1.4), 0.0), -15, p=0.15))
    add(Cue(sh(10)[0] + 0.05, "clock", "the clock chimes four", lambda r=rr(): (chimes(r, 4, 0.42), 0.0), -14, p=-0.3))
    add(Cue(S.T_YELLING, "yell", "cadets yelling", lambda r=rr(): (mix(giggles(r, 1.3, 3, 140, 220), pan(G.whoa(r) * 0.8, 0.2)), 0.0), -10))
    t_mug = next(19.3 + 0.79 + 1.1 * k for k in range(-20, 20) if 19.3 + 0.79 + 1.1 * k > S.T_YELLING)  # cast.ts thrown(): lands ~0.79 s into each 1.1 s throw
    add(Cue(t_mug, "smash", "a thrown mug smashes", lambda r=rr(): (mug_smash(r), 0.0), -12, p=0.4))
    add(Cue(S.T_HIT - 0.3, "swing", "chair swung", lambda r=rr(): (G.whoosh(0.35, r, 0.25), 0.0), -16, p=0.3))
    add(Cue(S.T_HIT, "glass", "chair hits the window: thud + glass shatter + shards tinkle", lambda r=rr(): (mix(shatter(r, 1.6, 1.0), G.wood_crack(r) * 0.5), 0.0), -7, p=0.35))
    add(Cue(sh(12)[0] + 0.05, "feet", "running footsteps", lambda r=rr(): (footsteps(sh(12)[1] - sh(12)[0] - 0.2, r), 0.0), -14))
    add(Cue(S.T_CHASING + 0.25, "yelp", "the officer yelps", lambda r=rr(): (G.oof(r, "ow", 190), 0.0), -10, p=-0.1))
    add(Cue(S.T_BLAMED - 0.1, "drum", "parade drum taps", lambda r=rr(): (series(0.5, r, drum, 4.5, pans=(-0.1, 0.1), jitter=0.05), 0.0), -13))
    add(Cue(S.T_TWENTY + 0.05, "gavel", "court gavel", lambda r=rr(): (series(0.5, r, gavel, 3.0, pans=(0.0, 0.0), jitter=0.05), 0.0), -10))
    add(Cue(S.T_BANNER_UP, "lift", "PLEASE SUBSCRIBE banner raised (before the hold)", lambda r=rr(): (G.whoosh(0.4, r, 0.2) * 0.6, 0.0), -19))
    add(Cue(S.T_DROP + 0.55, "thud", "banner hits the floor revealing Davis", lambda r=rr(): (thump(r, 80, 0.6, 0.6), 0.0), -11))
    add(Cue(S.T_JEFF - 0.05, "sting", "sly sting on Davis", lambda r=rr(): (sting(r), 0.0), -13))
    add(Cue(S.T_LESSON + 0.05, "groan", "morning-after groan", lambda r=rr(): (groan(r), 0.0), -12))
    add(Cue(S.T_WOULD + 0.1, "clink", "mug raised: clink", lambda r=rr(): (mug_clink(r), 0.0), -14))
    add(Cue(S.T_PARTY10 + 0.1, "ding", "question ding", lambda r=rr(): (ding(r), 0.0), -14, p=0.1))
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
