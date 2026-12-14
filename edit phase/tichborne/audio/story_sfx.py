# Tichborne sound: wind over the field, the hall fire crackling, Roger's burning stick (hiss while alive, fizz-out + smoke
# puff at STICK_DIE), crawling rustle through the grass (lines 8-11, 13, 19 and the hook), the servants' giggles, Roger's gasp,
# the curse sting, flour sacks thumped down on 25 March, the 1796 table knock, a ding on the last line. No music.
import numpy as np
from dsp import ns, tt, lp, rng, pan, st, fades
import sfx_gen as G
import short_timeline as T
from vc_gen import (Cue, _f, sh, series, room, field_bed, crackle, hiss, fizz, rustle, giggles, gasp, thump, puff, ding,
                    knock, render_cues, N)  # noqa: F401


def cues():
    C = []
    R = rng(404)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    S = T
    fin = T.fr(S.F_IN2)

    def bed(name, a, b, gen, lvl, desc):
        d = b - a + 0.3
        add(Cue(max(0.0, a - 0.15), name, desc, lambda d=d, r=rr(): (gen(d, r), 0.0), lvl, "bed", send=0.0))

    # ---- beds
    bed("amb_hook", 0.0, sh(1)[1], lambda d, r: _f(field_bed(d, r, 1.1), 0.02, 0.1), -24, "hook: wind over the field")
    bed("amb_field", sh(2)[0], fin, lambda d, r: _f(field_bed(d, r, 1.0)), -24, "Hampshire: wind, birds")
    bed("amb_hall", fin, sh(5)[1], lambda d, r: _f(crackle(d, r) + room(d, r) * 0.3), -24, "hall: the hearth fire crackling")
    bed("amb_steps", *sh(6), lambda d, r: _f(field_bed(d, r, 0.8)), -26, "manor steps: breeze")
    bed("amb_gate", sh(7)[0], sh(14)[1], lambda d, r: _f(field_bed(d, r, 1.0, 0.4)), -24, "the field: wind over the grass")
    bed("amb_hall", *sh(15), lambda d, r: _f(crackle(d, r, 10) + room(d, r) * 0.3), -25, "the curse by firelight")
    bed("amb_yard", *sh(16), lambda d, r: _f(field_bed(d, r, 0.6, 0.5)), -27, "25 March: the yard")
    bed("amb_hall", *sh(17), lambda d, r: _f(crackle(d, r, 3) * 0.5 + room(d, r) * 0.5), -30, "1796: empty hall, fire nearly out")
    bed("amb_yard", sh(18)[0], T.DUR, lambda d, r: _f(field_bed(d, r, 0.8, 0.5), 0.3, 0.4), -26, "the yard, the field to the end")

    # ---- the burning stick: hook (half-burnt), pulled from the fire, on the steps, the crawl until it dies
    add(Cue(0.0, "torch", "hook: Roger's half-burnt stick hissing in the foreground", lambda r=rr(): (hiss(S.T_HOOK_CUT2, r), 0.0), -15, p=-0.3, send=0.05))
    add(Cue(S.T_PULLS + 0.1, "torch", "the burning stick pulled from the fire: whoosh + hiss", lambda r=rr(): (G.whoosh(0.5, r) * 0.7 + hiss(0.5, r), 0.1), -11, p=0.2))
    add(Cue(sh(6)[0], "torch", "the stick hissing on the steps", lambda r=rr(): (hiss(sh(6)[1] - sh(6)[0], r), 0.0), -20, p=-0.2, send=0.05))
    a10, b12 = sh(10)[0], S.STICK_DIE
    add(Cue(a10, "torch", "the flame shrinking during the crawl", lambda r=rr(), d=b12 - a10: (hiss(d, r, np.linspace(1, 0.35, ns(d))), 0.0), -19, p=0.3, send=0.05))
    add(Cue(S.STICK_DIE, "fizz", "the flame dies: fizz-out + smoke puff", lambda r=rr(): (fizz(r), 0.0), -10))
    # ---- the crawl
    add(Cue(0.05, "rustle", "hook: Mabella crawling through the grass", lambda r=rr(): (rustle(S.T_HOOK_CUT3 - 0.05, r), 0.0), -17, p=0.2))
    add(Cue(S.T_KNEES - 0.3, "knees", "down on her hands and knees", lambda r=rr(): (thump(r, 90, 0.4, 0.9) * 0.7, 0.0), -15))
    c0 = max(S.CRAWL0, sh(9)[0])
    add(Cue(c0, "rustle", "crawling: lines 9-11", lambda r=rr(), d=S.T_DIES11 - c0: (rustle(d, r), 0.0), -17, p=0.1))
    add(Cue(S.T_STREAM - 0.2, "splash", "round the stream: a hand in the water", lambda r=rr(): (G.splash_big(r)[: ns(0.8)] * 0.4, 0.0), -16, p=-0.3))
    add(Cue(sh(19)[0] + 0.2, "rustle", "she crawls past her sign", lambda r=rr(), d=sh(19)[1] - sh(19)[0] - 0.4: (rustle(d, r, 1.1), 0.0), -20))
    # ---- people
    add(Cue(S.T_GIGGLE, "giggle", "the servants giggle", lambda r=rr(): (giggles(r, 1.2, 3), 0.0), -12))
    add(Cue(S.T_NAP + 0.3, "laugh", "'or a nap?' bigger laugh", lambda r=rr(): (giggles(r, 1.0, 3, 150, 230), 0.0), -12))
    add(Cue(S.T_DIES11 + 0.1, "gasp", "Roger's gasp as the flame dies", lambda r=rr(): (gasp(r, 115), 0.0), -12, p=-0.2))
    add(Cue(S.T_HOW12 - 0.25, "gasp", "Roger: 'how did she do that?'", lambda r=rr(): (G.whoa(r, 110, 0.45) * 0.6, 0.0), -16, p=-0.2))
    add(Cue(S.T_CIRCLED, "whoosh", "the loop seen from above", lambda r=rr(): (G.whoosh(0.7, r, 0.4), 0.35), -17))
    add(Cue(S.T_CURSE, "sting", "the curse: fire flares", lambda r=rr(): (G.whoosh(0.8, r, 0.25, 150, 900) + lp(crackle(0.8, r, 30)[0], 4000) * 0.5, 0.15), -12))
    add(Cue(S.T_FLOUR - 0.1, "sacks", "flour sacks thumped down + flour puffs", lambda r=rr(): (series(1.2, r, lambda q: thump(q, 75, 0.5) + puff(q), 2.2), 0.0), -12))
    add(Cue(S.T_STOPS, "knock", "1796: the squire bangs the empty table", lambda r=rr(): (knock(r, 220) + thump(r, 60, 0.3, 0.3), 0.0), -11))
    add(Cue(S.T_START17 + 0.1, "sack", "quietly start again: a sack set down", lambda r=rr(): (thump(r, 80, 0.5) + puff(r) * 0.6, 0.0), -15))
    add(Cue(S.T_CASE + 0.2, "gulp", "just in case: nervous gulp", lambda r=rr(): (G.oof(r, "oh", 140) * 0.5, 0.0), -18))
    add(Cue(S.FLASH, "whoosh", "flash after the hook", lambda r=rr(): (G.whoosh(0.5, r), 0.35), -14))
    add(Cue(S.T_WON + 0.15, "ding", "she still won", lambda r=rr(): (ding(r), 0.0), -14, p=0.1))
    return C


def render(v_ref, on_event=None):
    return render_cues(cues(), v_ref)
