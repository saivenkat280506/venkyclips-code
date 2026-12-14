# Groom of the Stool sound: a Tudor gallery, great hall, privy chamber, treasury and a 1901 study. Nothing bodily is ever sounded.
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

def fanfare(r):
    """short herald's trumpet call"""
    y = np.zeros(ns(1.2))
    for tm, f, d in ((0.0, 392.0, 0.14), (0.16, 523.25, 0.14), (0.32, 659.25, 0.7)):
        t = tt(d)
        x = fades(sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 2, 3, 4, 5)), 0.02, 0.08)
        a = ns(tm)
        y[a:a + len(x)] += x * 0.4
    return y


def coins(r, d=1.0):
    return series(d, r, lambda q: G.clink(q, q.uniform(3500, 6000), 0.12), 9.0, jitter=0.5)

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
    bed("amb_gallery", 0.0, sh(3)[0], lambda d, r: _f(mix(room(d, r), murmur(d, r, 6, 100, 200, 0.7) * 0.4)[:, :ns(d)], 0.02, 0.1), -26, "gallery: nobles muttering")
    bed("amb_hall", *sh(3), lambda d, r: _f(mix(room(d, r), murmur(d, r, 3, 100, 180, 0.3) * 0.2)[:, :ns(d)]), -30, "great hall")
    bed("amb_privy", sh(4)[0], sh(9)[0], lambda d, r: _f(mix(room(d, r), crackle(d, r, 5) * 0.12)[:, :ns(d)]), -31, "privy chamber: candles")
    bed("amb_gallery2", sh(9)[0], sh(11)[0], lambda d, r: _f(room(d, r)), -30, "quiet gallery")
    bed("amb_privy2", sh(11)[0], sh(13)[0], lambda d, r: _f(mix(room(d, r), crackle(d, r, 5) * 0.12)[:, :ns(d)]), -31, "privy chamber")
    bed("amb_hall2", sh(13)[0], sh(15)[0], lambda d, r: _f(mix(room(d, r), murmur(d, r, 4, 100, 190, 0.4) * 0.25)[:, :ns(d)]), -29, "great hall")
    bed("amb_treasury", *sh(15), lambda d, r: _f(mix(room(d, r), crackle(d, r, 6) * 0.15)[:, :ns(d)]), -30, "stone strongroom: candles")
    bed("amb_gallery3", *sh(16), lambda d, r: _f(room(d, r)), -30, "gallery, years passing")
    bed("amb_office", *sh(17), lambda d, r: _f(mix(room(d, r), clicks(r, d, 2.0, 1500) * 0.2)[:, :ns(d)]), -30, "1901 study: clock")
    bed("amb_gallery4", sh(18)[0], T.DUR, lambda d, r: _f(mix(room(d, r), murmur(d, r, 6, 100, 200, 0.7) * 0.4)[:, :ns(d)], 0.2, 0.4), -27, "back at the door")
    # ---- events
    ev(0.05, "scuffle", "hook: nobles shove at the door", lambda r: mix(rustle(1.0, r, 5.0), series(1.0, r, lambda q: thump(q, 120, 0.3, 0.5), 4.0)), -16, 0.2)
    ev(S.T_HELP, "shimmer", "the golden basin and roll sparkle", twinkle, -20, -0.2)
    ev(sh(3)[0], "whoosh", "flash after the hook", lambda r: G.whoosh(0.5, r), -15)
    ev(sh(3)[0] + 0.15, "fanfare", "the herald's trumpet in the hall", fanfare, -18, 0.3)
    ev(S.T_GROOM1, "present", "the velvet box is presented", lambda r: ding(r, 1318.0), -16)
    ev(S.T_CLOTHS, "cloth", "cloths shaken out", lambda r: rustle(0.5, r, 5.0), -17)
    ev(S.T_BASIN, "basin", "basin clink", lambda r: G.clink(r, 1100, 0.6), -16, 0.2)
    ev(S.T_TOWEL, "towel", "towel pat", lambda r: puff(r, 0.3), -17)
    ev(S.T_EATS, "chomp", "the king bites the drumstick", lambda r: series(0.6, r, lambda q: puff(q, 0.12), 4.0), -17, -0.3)
    ev(S.T_EATS + 0.3, "quill", "the Groom's quill scratches", lambda r: rustle(0.9, r, 8.0), -21, 0.3)
    ev(S.T_END, "gasp", "the doctor's magnifier: a gasp", lambda r: gasp(r, 110), -16)
    ev(S.T_BATH + 0.35, "plop", "the Groom sags: a droopy slide", lambda r: G.whoosh(0.4, r, 0.7, 200, 900), -18)
    ev(sh(10)[0] + 0.1, "creak", "ears to the privy door: hinge creak", lambda r: creak(r, 0.8, 130), -20, -0.3)
    ev(S.T_SECRET5, "whisper", "a secret whispered", whisper, -18, -0.3)
    ev(S.T_CLOSER, "step", "the Groom at the king's shoulder", lambda r: G.boot(r, 0.5), -18, 0.2)
    ev(S.T_TALKS - 0.3, "bubble", "the king's speech bubble pops", lambda r: pop(r), -16, 0.2)
    ev(S.T_HEARS, "whispers", "whispers fly into his ear", lambda r: mix(whisper(r, 1.3), whisper(r, 1.3)), -17)
    ev(S.T_FEARED, "gasp2", "nobles back away", lambda r: mix(gasp(r, 130), gasp(r, 160) * 0.8), -16, -0.2)
    ev(S.T_UNROLL, "unroll", "the proclamation unrolls (before the hold)", lambda r: unroll(r, 0.45), -14, 0.2)
    ev(S.HOLD_B + 0.02, "rollup", "the proclamation snaps shut (after the hold)", lambda r: unroll(r, 0.3), -15, 0.2)
    ev(S.T_HELPS, "abacus", "abacus beads", lambda r: clicks(r, 0.7, 10.0, 1100), -18, -0.2)
    ev(S.T_MONEY - 0.1, "coins", "coins drop into the stacks", lambda r: coins(r, 0.9), -16, 0.2)
    ev(S.LINE_T[9] + 0.1, "years", "the year board flips through the centuries", lambda r: clicks(r, S.T_UNTIL - S.LINE_T[9], 9.0, 800), -18)
    ev(S.T_ENDED + 0.02, "stamp", "ABOLISHED stamp", lambda r: mix(thump(r, 80, 0.6, 1.0), knock(r, 500) * 0.6), -11)
    ev(S.T_POWER10 + 0.4, "qding", "question ding", ding, -14, 0.1)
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
