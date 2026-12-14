# Chimp and baby sound: a 1931 Florida nursery, porch and lawn, study and playroom.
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

def hoot(r, base=380, n_=3):
    """chimp 'ooh-ooh': short rising U calls"""
    y = np.zeros(ns(0.24 * n_ + 0.2))
    for k in range(n_):
        d = 0.18
        n = ns(d)
        t = np.arange(n) / SR
        f0 = base * (1 + 0.12 * k) * (1 + 0.35 * t / d)
        amp = np.clip(t / 0.02, 0, 1) * np.clip((d - t) / 0.05, 0, 1)
        x = G.vox(f0, G.vowel_track(n, [(0, "U"), (d, "U")]), amp, r, 1.1, tilt=1.0, breath=0.3)
        a = ns(k * 0.24)
        y[a:a + n] += x
    return y


def splat(r):
    t = tt(0.3)
    return fades(lp(r.standard_normal(len(t)), 1800, 2) * np.exp(-t / 0.05) + np.sin(phase(130)) * np.exp(-t / 0.04), 0.002, 0.05)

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
    bed("amb_nursery", 0.0, sh(4)[0], lambda d, r: _f(room(d, r), 0.02, 0.1), -31, "nursery room tone")
    bed("amb_porch", *sh(4), lambda d, r: _f(field_bed(d, r, 0.6, 0.6)), -27, "Florida porch: breeze, birds")
    bed("amb_study", sh(5)[0], sh(7)[0], lambda d, r: _f(mix(room(d, r), clicks(r, d, 2.0, 1500) * 0.2)[:, :ns(d)]), -30, "study: clock")
    bed("amb_porch2", sh(7)[0], sh(9)[0], lambda d, r: _f(field_bed(d, r, 0.6, 0.6)), -27, "porch")
    bed("amb_nursery2", sh(9)[0], sh(11)[0], lambda d, r: _f(room(d, r)), -31, "nursery")
    bed("amb_lawn", sh(11)[0], sh(13)[0], lambda d, r: _f(field_bed(d, r, 0.8, 0.8)), -27, "porch + lawn")
    bed("amb_play", sh(13)[0], sh(17)[0], lambda d, r: _f(room(d, r)), -31, "playroom")
    bed("amb_study2", *sh(17), lambda d, r: _f(mix(room(d, r), clicks(r, d, 2.0, 1500) * 0.2)[:, :ns(d)]), -30, "study")
    bed("amb_nursery3", *sh(18), lambda d, r: _f(room(d, r)), -31, "nursery")
    bed("amb_study3", *sh(19), lambda d, r: _f(mix(room(d, r), clicks(r, d, 2.0, 1500) * 0.2)[:, :ns(d)]), -30, "study")
    bed("amb_nursery4", sh(20)[0], T.DUR, lambda d, r: _f(room(d, r), 0.2, 0.4), -31, "back in the nursery")
    # ---- events
    ev(0.05, "spoon", "hook: spoon taps the high-chair tray", lambda r: series(0.7, r, lambda q: G.clink(q, 1900, 0.2), 4.0), -18, -0.2)
    ev(S.T_CHIMP0, "hoot", "Gua hoots", hoot, -16, -0.3)
    ev(S.T_FLICK, "flick", "Gua flicks the mush", lambda r: G.whoosh(0.3, r, 0.7, 700, 4000), -15)
    ev(S.T_SPLAT, "splat", "mush hits the glasses", splat, -12)
    ev(S.T_SPLAT + 0.25, "giggle", "baby giggle", giggle, -18, 0.4)
    ev(sh(4)[0], "whoosh", "flash after the hook", lambda r: G.whoosh(0.5, r), -15)
    ev(S.T_QUESTION, "qpop", "the question mark pops", lambda r: pop(r), -15)
    ev(S.T_HUMAN2, "chalk", "chalk taps the board", lambda r: clicks(r, 0.6, 7.0, 2200), -18, -0.3)
    ev(sh(7)[0] + 0.15, "steps", "Gua arrives with a tiny suitcase", lambda r: series(0.9, r, lambda q: knock(q, 450), 4.5, (-0.3, 0.3)), -19)
    ev(S.T_DONALD3, "giggle2", "the babies meet", lambda r: giggle(r, 0.8, 460), -18, 0.2)
    ev(S.T_CLOTHES, "ping", "matching clothes", lambda r: twinkle(r, 3), -19)
    ev(S.T_SAME2, "bowls", "two spoons on identical bowls", lambda r: series(1.0, r, lambda q: G.clink(q, q.uniform(1700, 2300), 0.2), 5.0), -20)
    ev(S.T_BIT, "chomp", "a snap: who bit the mailman", lambda r: mix(knock(r, 900), splat(r) * 0.4), -16, -0.2)
    ev(S.T_MAILMAN + 0.45, "giggles", "both babies giggle in the playpen", lambda r: giggles(r, 0.7, 2, 380, 500), -17, -0.3)
    ev(sh(12)[0] + 0.05, "stopwatch", "Kellogg's stopwatch ticks", lambda r: clicks(r, 1.3, 6.0, 3000), -20, 0.3)
    ev(S.T_WINNING, "hoot2", "Gua gets there first", lambda r: hoot(r, 420, 2), -18, -0.2)
    ev(S.T_USES, "cup", "cup and spoon on the table", lambda r: G.clink(r, 1500, 0.35), -17, -0.2)
    ev(S.HOLD_B + 0.14, "blocks", "Gua swipes the block tower (after the hold)", lambda r: series(0.6, r, lambda q: knock(q, q.uniform(500, 1100)), 18.0, jitter=0.5), -13)
    ev(S.T_TALK, "cupword", "the CUP! bubble pops", lambda r: pop(r), -14, 0.2)
    ev(sh(17)[0] + 0.05, "door", "Luella bursts in", lambda r: mix(thump(r, 130, 0.35, 0.6), creak(r, 0.4, 150) * 0.4), -15, -0.3)
    ev(S.T_HAPPENS, "pen", "the pen drops", lambda r: series(0.35, r, lambda q: knock(q, 1600), 8.0), -18, 0.2)
    ev(S.T_COPYING - 0.1, "copy", "Donald hoots like a chimp", lambda r: hoot(r, 450, 3), -15, 0.2)
    ev(S.T_STOP, "book", "the notebook shuts", lambda r: mix(thump(r, 150, 0.3, 0.7), rustle(0.25, r, 6.0) * 0.5), -15)
    ev(S.T_BABY10 + 0.35, "qding", "question ding", ding, -14, 0.1)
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
