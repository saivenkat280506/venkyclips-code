# Modhera dawn: birds, wind, kund water, footsteps, cord and stone work, lamps, and the sunrise reveal.
# No music. Voice and every effect are silent through the one-second subscribe hold.
import numpy as np
from dsp import SR, ns, tt, rng, lp, bp, pan, st, place, fades, modal, phase, colored
import sfx_gen as G
import short_timeline as T
from vc_gen import Cue, _f, series, thump, knock, ding, render_cues

SFX_DB = -6.0
HOLD_A, HOLD_B = 21.46, 22.46


def shimmer(r, dur=1.8):
    """A soft airy rise with a few warm, resonant high partials; a one-shot effect, not a score."""
    n = ns(dur); t = np.arange(n) / SR
    air = bp(colored(n, r, 0.45), 700, 6200, 1) * np.clip(t / 0.35, 0, 1) * np.exp(-np.maximum(t - 1.1, 0) / 0.85)
    bell = modal(dur, [(1046.5, 0.24, 1.1), (1568.0, 0.18, 0.85), (2093.0, 0.08, 0.6)], r)
    env = np.clip(t / 0.08, 0, 1) * np.exp(-np.maximum(t - 0.45, 0) / 1.2)
    return fades((air * 0.35 + bell * env * 0.28), 0.01, 0.35)


def twang(r):
    d = 0.65; t = tt(d)
    f = 420 * np.exp(-t * 1.8) + 135
    y = np.sin(phase(f)) * np.exp(-t / 0.18) + bp(r.standard_normal(len(t)), 900, 4200, 1) * np.exp(-t / 0.05) * 0.3
    return fades(y, 0.002, 0.16)


def pebble_steps(r, count=3, gap=0.42):
    y = np.zeros(ns(count * gap + 0.5))
    for i in range(count):
        x = thump(r, 95 + i * 8, 0.23, 0.22)
        k = ns(i * gap); y[k:k+len(x)] += x * (0.65 if i % 2 else 0.8)
    return fades(y, 0.01, 0.16)


def cues():
    C, R = [], rng(20201220)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    def bed(name, start, end, gen, level, desc, fi=0.6, fo=0.6):
        if start < HOLD_A:
            a, b = max(0, start), min(end, HOLD_A)
            if b > a: add(Cue(a, name+'_a', desc, lambda d=b-a, r=rr(): (_f(gen(d, r), fi, fo), 0.0), level + 8.0, 'bed', send=0.0))
        if end > HOLD_B:
            a, b = max(start, HOLD_B), end
            if b > a: add(Cue(a, name+'_b', desc, lambda d=b-a, r=rr(): (_f(gen(d, r), fi, fo), 0.0), level + 8.0, 'bed', send=0.0))

    def ev(t, name, desc, gen, level, p=0.0):
        add(Cue(t, name, desc, lambda r=rr(): (gen(r), 0.0), level + 8.0, p=p, send=0.06))

    # Morning atmosphere: temple garden birds, soft air and the kund's still water.
    bed('dawn_birds', 0.0, T.DUR, lambda d,r: G.bird_chirps(d,r,0.42,'sparrow')*0.16, -28, 'sparse birds in the temple garden')
    bed('breeze', 0.0, T.DUR, lambda d,r: G.breeze(d,r,0.22,0.28,700), -31, 'soft dawn wind through trees')
    bed('kund_water', 14.9, 18.9, lambda d,r: G.water_bed(d,r,close=0.18,slosh_rate=0.24), -32, 'quiet water in the stepped kund')
    bed('temple_air', 17.7, 21.46, lambda d,r: lp(colored(ns(d),r,0.9),650,2)*0.06, -35, 'soft interior air and shrine resonance', fi=0.25, fo=0.2)
    bed('temple_air_after', 22.46, 29.45, lambda d,r: lp(colored(ns(d),r,0.9),650,2)*0.05, -35, 'quiet stone hall ambience', fi=0.25, fo=0.3)

    # Small physical cues, timed to the described actions.
    ev(0.03, 'sunrise_shimmer_hook', 'first light catches the shrine', shimmer, -17, 0.05)
    ev(2.73, 'royal_courtyard_steps', 'soft steps enter the temple court', pebble_steps, -18, -0.15)
    ev(6.43, 'architect_steps', 'builders move toward the inner shrine', pebble_steps, -19, 0.2)
    ev(8.52, 'small_bell', 'a gentle bell near the Sun shrine', lambda r: ding(r, 1244.5), -22, -0.1)
    ev(9.76, 'cord_twang', 'the measuring cord pulls taut', twang, -17, 0.05)
    ev(11.77, 'low_stone_note', 'one low resonant stone note', lambda r: modal(1.25,[(174.6,0.45,0.55),(261.6,0.22,0.35),(349.2,0.12,0.25)],r), -22, 0.1)
    ev(12.67, 'stake_one', 'a wooden stake taps into the ground', lambda r: knock(r,420), -19, -0.2)
    ev(13.19, 'stake_two', 'the line is checked against a second stake', lambda r: knock(r,560), -20, 0.2)
    ev(14.26, 'alignment_chime', 'the eastward line settles into place', lambda r: ding(r,932.3), -24, 0.0)
    ev(15.16, 'kund_lap', 'a small ripple travels across the water', lambda r: G.water_splash(0.8,r) if hasattr(G,'water_splash') else G.water_bed(0.8,r,0.08,0.2), -22, -0.25)
    ev(17.72, 'pillared_hall_steps', 'footsteps pass between carved pillars', pebble_steps, -19, 0.15)
    ev(19.66, 'lamp_lighting', 'a lamp is lit in the inner hall', lambda r: G.whoosh(0.6,r,0.12,700,3600,0.6,0.12,0.06), -24, 0.1)
    ev(22.53, 'equinox_bell', 'the equinox sunrise begins', lambda r: ding(r,1046.5), -21, 0.0)
    ev(24.72, 'sunrise_warm_swell', 'the sun reaches the temple axis', shimmer, -14, 0.0)
    ev(26.55, 'rays_cross_water', 'golden rays travel across the kund and into the shrine', lambda r: G.whoosh(1.4,r,0.22,240,3200,0.75,0.35,0.18), -17, -0.05)
    ev(28.83, 'shrine_bell', 'the first light reaches the sanctum', lambda r: ding(r,1568), -19, 0.08)
    ev(29.48, 'modern_day_steps', 'visitors walk through the protected monument', pebble_steps, -22, -0.2)
    ev(33.39, 'closing_question', 'a single soft bell under the question', lambda r: ding(r,880), -26, 0.0)
    return C


def _gate(out):
    a, b, f = ns(HOLD_A), ns(HOLD_B), ns(0.012)
    g = np.ones(out.shape[1]); g[a:b] = 0.0
    g[a-f:a] = np.linspace(1,0,f); g[b:b+f] = np.linspace(0,1,f)
    return out * g[None,:]


def render(v_ref):
    out, C = render_cues(cues(), v_ref)
    return _gate(out), C
