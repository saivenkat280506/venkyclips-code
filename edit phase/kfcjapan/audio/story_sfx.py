# KFC Japan sound: a snowy Tokyo shopping street (wind, crowd murmur, distant traffic; 1970s sparse vs today busy),
# the shop (fryer sizzle + room), a supermarket aisle, a 1970s living room, today's office, today's family dinner.
# Events mirror story.ts / cast.ts: the flash after the hook, the shop bell, the idea bulb ding, the barrel lift whoosh +
# steam hiss, the doubter's 'hmm', the TV static + a short synth jingle sting, the paper banner unrolling before the
# subscribe hold and rolling up after it, the door chime + footsteps of the bosses, the bucket handoff, the pie slice
# slide + pop on "five", dinner chatter + clinks, cake sparkles, a ding on the question. SFX silent through the hold.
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


# ---------------- cue list ----------------
def cues():
    C = []
    R = rng(1970)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    sh = S.shot

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    # ---- ambience beds
    bed("amb_street", 0.0, sh(4)[0], lambda d, r: _f(street_bed(d, r, True), 0.02, 0.1), -25, "today: snowy street, crowd, traffic")
    bed("amb_street70", *sh(4), lambda d, r: _f(street_bed(d, r, False)), -27, "1970: quieter street at dusk")
    bed("amb_market", *sh(5), lambda d, r: _f(mix(room(d, r), murmur(d, r, 3, 100, 180, 0.3) * 0.2)[:, :ns(d)]), -30, "supermarket aisle")
    bed("amb_street70", *sh(6), lambda d, r: _f(street_bed(d, r, False)), -27, "1970: street by the little shop")
    bed("amb_shop", sh(7)[0], sh(9)[0], lambda d, r: _f(mix(room(d, r) * 0.5, sizzle(d, r) * 0.8)[:, :ns(d)]), -26, "shop: fryer sizzle")
    bed("amb_home70", sh(9)[0], sh(11)[0], lambda d, r: _f(room(d, r)), -32, "1974 living room")
    bed("amb_street", sh(11)[0], sh(13)[0], lambda d, r: _f(street_bed(d, r, True)), -24, "today: the two-hour line")
    bed("amb_office", *sh(13), lambda d, r: _f(room(d, r)), -32, "office room tone")
    bed("amb_dinner", *sh(14), lambda d, r: _f(mix(room(d, r) * 0.5, murmur(d, r, 4, 110, 260, 0.6) * 0.5, clinks(d, r))[:, :ns(d)]), -26, "family dinner chatter + clinks")
    bed("amb_street", sh(15)[0], T.DUR, lambda d, r: _f(street_bed(d, r, True), 0.2, 0.4), -26, "back in the queue")
    # ---- events
    add(Cue(sh(1)[0] + 0.15, "crinkle", "hook: mum hugs the paper bucket", lambda r=rr(): (rustle(0.8, r, 3.0), 0.0), -20, p=0.1))
    add(Cue(S.FLASH, "whoosh", "flash after the hook", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    add(Cue(S.T_TURKEY + 0.1, "hmm_shrug", "expat shrugs at the empty TURKEY bay", lambda r=rr(): (rustle(0.4, r, 3.0), 0.0), -20, p=-0.3))
    add(Cue(sh(6)[0] + 0.2, "bell", "shop bell on Okawara's door", lambda r=rr(): (bell(r), 0.0), -16, p=0.3))
    add(Cue(S.T_BULB, "ding", "the idea bulb pops", lambda r=rr(): (ding(r, 1760.0), 0.0), -12, p=-0.2))
    add(Cue(S.T_LIFT, "lift", "barrel lifted up", lambda r=rr(): (G.whoosh(0.45, r, 0.25), 0.0), -15))
    add(Cue(S.T_BARREL + 0.05, "steam", "steam hisses off the barrel", lambda r=rr(): (hiss(1.2, r), 0.0), -18, p=0.2))
    add(Cue(S.T_BUCKET4 + 0.3, "hmm", "the doubter: 'hmm?'", lambda r=rr(): (hmm(r), 0.0), -12, p=0.15))
    add(Cue(sh(9)[0] + 0.05, "static", "the TV comes on: static", lambda r=rr(): (static(0.6, r), 0.0), -18, p=0.4))
    add(Cue(S.T_KENTUCKY - 0.05, "jingle", "short synth jingle sting on the ad", lambda r=rr(): (jingle(r), 0.0), -14, p=0.3))
    add(Cue(S.T_BANNER_DOWN, "unroll", "paper banner unrolls over the window", lambda r=rr(): (unroll(r, 0.5), 0.0), -15))
    add(Cue(max(S.T_ROLL, S.HOLD_B + 0.02), "rollup", "banner rolls back up (after the hold)", lambda r=rr(): (unroll(r, 0.5), 0.0), -16))
    add(Cue(S.T_ROLL + 0.12, "chime", "door chime: the bosses come out", lambda r=rr(): (chime2(r), 0.0), -16, p=0.3))
    add(Cue(S.T_ROLL + 0.2, "steps", "the bosses' footsteps", lambda r=rr(): (series(0.7, r, lambda q: G.boot(q, 0.5), 4.0), 0.0), -18, p=0.3))
    add(Cue(S.T_HAND, "handoff", "a boss hands over a bucket", lambda r=rr(): (bucket_hand(r), 0.0), -14))
    add(Cue(S.T_BUCKETS7, "handoff2", "another bucket handed over", lambda r=rr(): (bucket_hand(r), 0.0), -17, p=-0.3))
    add(Cue(S.T_SLICE, "slide", "pie slice slides out", lambda r=rr(): (G.whoosh(0.35, r, 0.2, 600, 3000), 0.0), -16))
    add(Cue(S.T_FIVE + 0.3, "pop", "pie slice pops", lambda r=rr(): (pop(r), 0.0), -13))
    add(Cue(sh(14)[0] + 0.4, "twinkle", "sparkles on the cake", lambda r=rr(): (twinkle(r), 0.0), -18, p=0.2))
    add(Cue(S.T_FAMILY, "laugh", "family laughs at dinner", lambda r=rr(): (giggles(r, 1.0, 3, 160, 280), 0.0), -15))
    add(Cue(S.T_LIVE + 0.1, "qding", "question ding", lambda r=rr(): (ding(r), 0.0), -14, p=0.1))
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
