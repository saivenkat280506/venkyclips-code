# Telephone building move sound: a 1930 Indianapolis street, the boardroom, under the building on timber and rollers, the office.
# Events mirror story.ts / cast.ts / world.ts. Voice and SFX fully silent through the subscribe hold.
import numpy as np
from dsp import SR, ns, tt, rng, lp, hp, bp, pan, st, place, fades, colored, smooth_noise, modal, phase
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, series, room, rustle, hiss, giggles, thump, ding, render_cues, N)  # noqa: F401


# ---------------- generators ----------------
def mix(*xs):
    """sum signals of different lengths (mono or stereo), padded at the end"""
    xs = [st(x) if np.ndim(x) == 1 else x for x in xs]
    n = max(x.shape[1] for x in xs)
    return sum(np.pad(x, ((0, 0), (0, n - x.shape[1]))) for x in xs)


def murmur(dur, r, people=5, lo=100, hi=200, active=0.6):
    y = np.zeros((2, ns(dur)))
    for k in range(people):
        x = G.babble(dur, r, r.uniform(lo, hi), r.uniform(0.9, 1.1), rate=r.uniform(3.8, 5.0), active=active)
        place(y, pan(x * r.uniform(0.5, 1.0), r.uniform(-0.8, 0.8)), 0.0)
    return y


def traffic(dur, r, cars=0.25):
    """distant traffic: a low rumble plus cars passing (slow swells of low-passed noise)"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.0), 180) * 0.5
    env = np.zeros(n)
    tm = r.uniform(0, 2)
    while tm < dur:
        env += np.exp(-((t - tm) / r.uniform(0.8, 1.4)) ** 2)
        tm += r.exponential(1 / cars)
    y += lp(colored(n, r, 0.6), 700) * env
    return st(y)


def street_bed(dur, r, today=True):
    """snowy street: wind, a crowd murmur and distant traffic (busier today than in 1970)"""
    return mix(G.breeze(dur, r, 0.7, 0.2, 800),
               murmur(dur, r, 8 if today else 3, 100, 210, 0.7 if today else 0.4) * (0.45 if today else 0.25),
               traffic(dur, r, 0.5 if today else 0.12) * (0.5 if today else 0.3))


def sizzle(dur, r):
    """fryer oil: dense tiny pops over a hiss"""
    n = ns(dur)
    y = hp(colored(n, r, 0.2), 2500) * 0.25 * (1 + 0.2 * smooth_noise(n, r, 2.0))
    y += G.bubbles(dur, r, 120, 1500, 6000, (0.002, 0.008)) * 0.6
    return y


def bell(r, f0=2093.0):
    """shop door bell: two small bells jingling"""
    y = np.zeros(ns(1.4))
    for k in range(4):
        x = modal(1.0, [(f0 * r.uniform(0.98, 1.02), 1.0, 0.4), (f0 * 2.4, 0.4, 0.2), (f0 * 3.9, 0.2, 0.1)], r)
        a = ns(k * 0.07)
        y[a:a + len(x)] += x * (1 - 0.2 * k)
    return y


def chime2(r):
    """door chime: ding-dong"""
    y = np.zeros(ns(2.0))
    for tm, f in ((0.0, 659.0), (0.4, 523.0)):
        x = modal(1.5, [(f, 1.0, 0.7), (f * 2.0, 0.3, 0.4), (f * 3.0, 0.1, 0.2)], r)
        a = ns(tm)
        y[a:a + len(x)] += x
    return y


def hmm(r):
    """doubtful 'hmm?' rising at the end"""
    d = 0.8
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 120 * (1 + 0.25 * np.clip((t - 0.45) / 0.3, 0, 1))
    amp = np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.15, 0, 1)
    return G.vox(f0, G.vowel_track(n, [(0, "U"), (d, "U")]), amp, r, 1.0, tilt=1.3, breath=0.2)


def static(d, r):
    """TV static: bright noise, crackly"""
    n = ns(d)
    y = bp(r.standard_normal(n), 1500, 9000, 1) * (0.7 + 0.3 * (r.random(n) > 0.97))
    return fades(y, 0.01, 0.15)


def jingle(r):
    """short synth sting (a 1970s TV ad jingle hint, not a music bed): bright square-ish arpeggio up to a held note"""
    y = np.zeros(ns(1.3))
    for k, (tm, f) in enumerate(((0.0, 523.25), (0.12, 659.25), (0.24, 783.99), (0.36, 1046.5))):
        d = 0.9 if k == 3 else 0.14
        t = tt(d)
        x = sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 3, 5, 7)) * np.exp(-t / (0.4 if k == 3 else 0.08))
        x = fades(x, 0.004, 0.03)
        a = ns(tm)
        y[a:a + len(x)] += x * 0.5
    return y


def twinkle(r, k=6):
    y = np.zeros(ns(0.25 * k + 0.6))
    for i in range(k):
        x = modal(0.5, [(r.uniform(3000, 5200), 1.0, 0.15), (r.uniform(6500, 8000), 0.3, 0.06)], r)
        a = ns(i * 0.22 + r.uniform(0, 0.08))
        y[a:a + len(x)] += x * r.uniform(0.5, 1.0)
    return y


def pop(r):
    d = 0.15
    t = tt(d)
    return np.sin(phase(600 * (1 + 2 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03)


def bucket_hand(r):
    """paper bucket handed over: card thud + paper crinkle"""
    return mix(thump(r, 140, 0.4, 0.5) * 0.6, rustle(0.6, r, 4.0) * 0.6)


def unroll(r, d=0.5):
    """paper banner unrolling / rolling: a fast paper rustle under a soft swish"""
    return mix(rustle(d, r, 7.0), G.whoosh(d, r, 0.3, 800, 4000) * 0.4)


def clinks(dur, r, rate=1.2):
    return series(dur, r, lambda q: G.clink(q, q.uniform(1800, 3200), 0.2) * 0.6, rate, jitter=0.4)



from vc_gen import laugh, clank, crackle, field_bed, gasp, puff, knock  # noqa: E402


def whisper(r, d=0.9):
    """breathy unvoiced whispering"""
    n = ns(d)
    t = np.arange(n) / SR
    env = np.abs(np.sin(np.pi * 4.5 * t)) ** 1.5 * np.clip((d - t) / 0.2, 0, 1)
    return fades(bp(r.standard_normal(n), 1800, 6000, 1) * env, 0.02, 0.1)


def click(r, f=1800):
    return modal(0.15, [(f * r.uniform(0.9, 1.1), 1.0, 0.012), (f * 2.3, 0.4, 0.008)], r)


def clicks(r, d, rate, f=1800):
    return series(d, r, lambda q: click(q, f), rate, jitter=0.25)


def creak(r, d=1.0, f=90):
    """heavy timber / steel creaking under load: stick-slip pulses through wood resonances"""
    n = ns(d)
    t = np.arange(n) / SR
    saw = (phase(f * (1 + 0.3 * smooth_noise(n, r, 5.0))) / (2 * np.pi)) % 1.0
    y = bp(saw - 0.5, 200, 1600, 2) * (0.6 + 0.4 * smooth_noise(n, r, 3.0))
    return fades(y, 0.1, 0.25)


def grind(r, d=1.0):
    """steel rollers grinding along a rail"""
    n = ns(d)
    t = np.arange(n) / SR
    y = bp(colored(n, r, 0.8), 80, 900, 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t))
    return fades(y, 0.08, 0.2)


def giggle(r, d=0.8, base=420):
    return laugh(r, base, d, 7.0)

def bell_ring(r, d=0.8):
    """candlestick-phone bell: fast double-bell trill"""
    y = np.zeros(ns(d + 0.4))
    for k in range(int(d * 16)):
        x = modal(0.3, [(1400 if k % 2 else 1750, 1.0, 0.09), (3900, 0.3, 0.04)], r)
        a = ns(k / 16)
        y[a:a + len(x)] += x[: len(y) - a]
    return y


def twang(r):
    return modal(1.0, [(196, 1.0, 0.35), (392, 0.5, 0.2), (611, 0.25, 0.12)], r)

# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1930)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    sh = S.shot

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    def ev(t, name, desc, gen, lvl, p=0.0):
        add(Cue(t, name, desc, lambda r=rr(): (gen(r), 0.0), lvl, p=p))

    # ---- ambience beds
    bed("amb_street", 0.0, sh(4)[0], lambda d, r: _f(street_bed(d, r, True), 0.02, 0.1), -26, "the street: wind, crowd, traffic")
    bed("amb_street30", *sh(4), lambda d, r: _f(street_bed(d, r, False)), -26, "1930 street before the move")
    bed("amb_board", sh(5)[0], sh(8)[0], lambda d, r: _f(room(d, r)), -32, "boardroom room tone")
    bed("amb_crib", sh(8)[0], sh(10)[0], lambda d, r: _f(mix(room(d, r), grind(r, d) * 0.4)[:, :ns(d)]), -28, "under the building: low rumble")
    bed("amb_street30", sh(10)[0], sh(13)[0], lambda d, r: _f(street_bed(d, r, False)), -27, "street during the move")
    bed("amb_office", sh(13)[0], sh(15)[0], lambda d, r: _f(mix(room(d, r), clicks(r, d, 6.0, 2400) * 0.12)[:, :ns(d)]), -28, "switchboard / office with typing")
    bed("amb_evening", sh(15)[0], T.DUR, lambda d, r: _f(street_bed(d, r, False), 0.2, 0.4), -28, "evening street")
    # ---- events
    ev(0.05, "creak", "hook: the lifted building creaks on its crib", lambda r: creak(r, 1.3, 70), -15)
    ev(S.T_BUILDING0 + 0.05, "jack", "close: screw jack + rollers grind", lambda r: mix(clank(r), grind(r, 0.9) * 0.8), -16, -0.2)
    ev(S.T_PEOPLE, "phone", "a phone rings in the window", lambda r: bell_ring(r, 0.6), -20, 0.3)
    ev(sh(4)[0], "whoosh", "flash after the hook", lambda r: G.whoosh(0.5, r), -15)
    ev(S.T_KNOCK, "knock", "the chairman taps DEMOLISH?", lambda r: series(0.45, r, lambda q: knock(q, 700), 6.0, (0.1, 0.3), 0.05), -15)
    ev(S.T_DOWN2, "thud", "knock it down", lambda r: thump(r, 70, 0.7, 0.9), -14)
    ev(S.T_ARCH - 0.1, "unroll", "the blueprint unrolls", lambda r: unroll(r, 0.55), -15, 0.2)
    ev(S.T_WHY - 0.3, "ding", "the idea bulb", lambda r: ding(r, 1760.0), -13, 0.2)
    ev(S.T_MOVE3 - 0.1, "slide", "the model turns", lambda r: G.whoosh(0.5, r, 0.25, 500, 2500), -17, 0.2)
    ev(S.T_MOVE4 + 0.1, "bubble", "the skateboard thought bubble pops", lambda r: pop(r), -14)
    ev(S.T_SKATE + 0.45, "laugh", "the board laughs", lambda r: giggles(r, 0.6, 3, 110, 180), -17, -0.3)
    ev(S.T_SLIDE - 0.2, "roller", "a roller is pushed in", lambda r: grind(r, 0.9), -15)
    ev(S.T_JACKS, "jacks", "jacks clank", lambda r: series(0.8, r, lambda q: clank(q, 1, 0.5), 2.6), -17)
    ev(sh(10)[0], "clock", "time-lapse: the clock and calendar race", lambda r: clicks(r, 1.4, 9.0, 2600), -20, 0.4)
    ev(S.T_TURNS, "turn", "the building groans as it turns", lambda r: creak(r, 1.2, 55), -15)
    ev(S.T_SLIDES, "slide_west", "sliding west on its rollers", lambda r: grind(r, 1.1), -15, -0.3)
    ev(S.T_SNAIL, "snail", "the snail slides ahead", lambda r: G.whoosh(0.6, r, 0.5, 200, 900), -21, -0.2)
    ev(S.HOLD_B + 0.02, "gust", "a gust tears the banner off (after the hold)", lambda r: mix(G.whoosh(0.7, r, 0.3, 400, 3000), rustle(0.9, r, 8.0)), -16)
    ev(S.T_TEAR + 1.13, "flop", "the banner lands on the pavement", lambda r: mix(thump(r, 110, 0.4, 0.6) * 0.6, rustle(0.4, r, 6.0)), -17, -0.3)
    ev(S.T_CABLES, "twang", "the slack cables swing", twang, -17, 0.3)
    ev(S.T_FIVE8, "plugs", "operators plug lines at the switchboard", lambda r: clicks(r, 1.2, 5.0, 1200), -18)
    ev(S.T_STOPS + 0.05, "stop", "the building stops with a heavy thud", lambda r: mix(thump(r, 55, 0.9, 0.7), creak(r, 0.5, 60) * 0.4), -13)
    ev(S.T_STOPS + 0.25, "cheer", "the crowd cheers", lambda r: giggles(r, 0.9, 6, 180, 300), -19)
    ev(S.T_SIXTY, "callout", "the 1/64 inch ruler callout", lambda r: ding(r, 2093.0), -16, 0.2)
    ev(S.T_INSIDE11 + 0.4, "qding", "question ding", ding, -14, 0.1)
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
