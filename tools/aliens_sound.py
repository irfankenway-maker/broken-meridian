# The voices and blows of the living reef and the machines, and the goals of the strikes. All made by code. usage: python3 tools/aliens_sound.py   (writes public/audio/aliens.bin/json; needs numpy, scipy, ffmpeg)
import os; from ear import *
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/audio/aliens')
U = R.uniform
def zero(d): return np.zeros((int(d * SR), 2))
# One bubble: a low note that slides up and is gone.
def bubble(a, d): t = T(d); hz = a * (1 + 1.3 * (t / d) ** 1.6); return np.sin(2 * np.pi * np.cumsum(hz) / SR) * np.sin(np.pi * np.minimum(1, t / d)) ** .7
def wet(d, n, lo=140, hi=520, tail=.2, wide=.6):
    y = zero(d)
    for _ in range(n): q = U(.025, .075); put(y, bubble(U(lo, hi), q), min(d - .08, U(0, tail)), U(.3, 1), U(-wide, wide))
    return y
# Something soft that is hit: a dull thump, and mud.
def flesh(d, a=150, b=50, r=.05, mud=.8): y = zero(d); put(y, thump(d, a, b, r)); put(y, air(min(d, .22), 160, 1100, .002, .035), 0, mud); return y
# A throat: a rough low note through two moving hollows.
def throat(d, a, b, open_=(420, 900), rough=28, shape=None):
    t = T(d); hz = a + (b - a) * t / d; ph = np.cumsum(hz * (1 + .03 * np.sin(2 * np.pi * rough * t))) / SR; x = (2 * (ph % 1) - 1) * (.6 + .4 * np.sin(2 * np.pi * rough * t)) + .25 * noise(d); y = f(x, (open_[0] * .7, open_[0] * 1.35), 'band') + .55 * f(x, (open_[1] * .8, open_[1] * 1.25), 'band') + .5 * f(x, 170); e = np.sin(np.pi * np.minimum(1, t / d)) ** .8 if shape is None else shape(t); return st(y * e)
# Old stone: a few hollow knocks of blocks against blocks.
def block(d, hz, r=.04): t = T(d); y = sum(np.sin(2 * np.pi * hz * m * t + U(0, 6)) * g * np.exp(-t / (r / m ** .7)) for m, g in ((1, 1), (1.83, .5), (2.61, .28), (3.4, .12))); return y + f(noise(d), (300, 1900), 'band') * np.exp(-t / .006) * .8
def rubble(d, n, lo=120, hi=420, tail=.4, wide=.7):
    y = zero(d)
    for i in range(n): put(y, block(.18, U(lo, hi), U(.02, .05)), min(d - .19, abs(R.exponential(tail * .4))), U(.25, 1), U(-wide, wide))
    return y
def dust(d, r, hz=(120, 900)): return st(air(d, *hz, .012, r))
# A machine's inside: a low hum with its fifth, that starts or stops.
def hum(d, a, b, up, r, g=.4): t = T(d); hz = b + (a - b) * np.exp(-3 * t / d); p = 2 * np.pi * np.cumsum(hz) / SR; return st((np.sin(p) + g * np.sin(1.5 * p) + .3 * np.sin(2 * p) + .12 * np.sin(3 * p)) * np.minimum(1, t / up) * np.exp(-np.maximum(0, t - up) / r))
for i in range(3):
    y = flesh(.22, 170 + 20 * i, 60, .035); put(y, wet(.2, 3, 180, 460, .05), .005, .5); save('r_hit', y, .8, 48, 1.6)
    y = flesh(.75, 130 - 12 * i, 42, .09, 1.1); put(y, wet(.7, 16, 130, 520, .32), .01, .7); put(y, dust(.4, .08, (200, 1500)), 0, .5); save('r_burst', y, .9, 56, 2.2)
    y = zero(.3); put(y, block(.3, U(230, 330), .03)); put(y, thump(.3, 140, 60, .03), 0, .8); save('s_hit', y, .75, 48, 1.4)
    y = flesh(1.1, 110, 38, .10, .4); put(y, rubble(1.1, 14, 110, 380, .7), 0, .9); put(y, dust(.9, .2), .03, .5); put(y, hum(.5, 190, 60, .01, .12), 0, .35); save('s_fall', y, .9, 56, 2)
for i in range(2):
    y = flesh(.34, 210, 64, .05, .9); put(y, wet(.32, 7, 260, 700, .10), 0, .9); put(y, throat(.2, 150, 110, (500, 1100), 40), .02, .5); save('r_core', y, .9, 48, 1.9)
    y = zero(.42); put(y, block(.3, 190 + 30 * i, .05)); put(y, hum(.4, 330, 165, .003, .08), 0, .9); put(y, thump(.3, 160, 55, .05), 0, .9); save('s_core', y, .9, 48, 1.8)
    y = throat(.55, 92 + 14 * i, 70, (380, 820), 34); put(y, wet(.5, 6, 160, 380, .35), 0, .35); save('r_growl', y, .8, 48, 1.8)
    y = zero(.4); put(y, thump(.3, 95, 40, .06)); put(y, block(.25, 130, .05), .01, .5); put(y, dust(.3, .05), 0, .4); save('s_step', y, .85, 48, 1.5)
y = flesh(1.6, 96, 30, .22, 1.2); put(y, wet(1.6, 40, 100, 460, .9, .9), .02, .8); put(y, throat(1.0, 88, 46, (320, 700), 22), 0, .8); save('r_big', hall(y, 1.6, 2600, .25), .95, 72, 2.2)
y = zero(.9); t = T(.9); put(y, st(f(noise(.9), (160, 700), 'band') * (t / .9) ** 1.5), 0, .9); [put(y, bubble(150 + 320 * k / 11, .07), .06 * k + .08, .25 + .05 * k, U(-.4, .4)) for k in range(12)]; put(y, throat(.9, 70, 150, (360, 760), 30, lambda t: (t / .9) ** 1.4), 0, .7); save('r_swell', y, .8, 56, 1.6, keep=True)
y = flesh(1.0, 120, 34, .13, 1.4); put(y, wet(1.0, 26, 120, 520, .5, .9), 0, .8); put(y, dust(.9, .16, (150, 1800)), 0, .9); save('r_pop', hall(y, 1.0, 2600, .18), .95, 64, 2.4)
y = zero(.4); put(y, thump(.3, 230, 80, .04)); put(y, wet(.35, 6, 240, 620, .08), 0, .9); put(y, air(.3, 300, 1500, .01, .06), 0, .5); save('r_spit', y, .8, 48, 1.7)
y = flesh(.9, 120, 60, .04, .8); t = T(.9); put(y, st(f(noise(.9), (700, 2400), 'band') * np.exp(-t / .28) * (.6 + .4 * np.sin(2 * np.pi * 17 * t))), .02, .42); put(y, wet(.9, 14, 200, 600, .6), .02, .4); save('r_pool', y, .7, 48, 1.4)
y = zero(.4); put(y, move(noise(.4), lambda k: 300 + 2200 * np.sin(np.pi * min(1, k * 2)) ** 2) * env(.4, .10, .06), 0, .9); put(y, thump(.3, 180, 60, .03), .13, .7); save('r_lash', y, .8, 48, 1.6)
y = flesh(.6, 150, 50, .07, .9); put(y, throat(.5, 130, 82, (460, 900), 38), .03, .9); put(y, wet(.5, 6, 160, 420, .3), .05, .5); save('r_grab', y, .85, 48, 1.9)
y = throat(2.1, 58, 47, (260, 560), 9); put(y, throat(2.0, 87, 70, (330, 700), 11), .08, .55, .3); put(y, wet(2.0, 12, 90, 240, 1.5), .1, .3); save('r_call', hall(y, 2.0, 2200, .4), .9, 64, 1.6)
y = zero(.8); put(y, move(noise(.8), lambda k: 180 + 900 * np.sin(np.pi * k) ** 2) * np.sin(np.pi * np.minimum(1, T(.8) / .8)), 0, 1); put(y, throat(.7, 66, 52, (240, 500), 16), .03, .5); save('r_sweep', y, .8, 56, 1.5)
y = flesh(1.2, 100, 36, .14, .7); put(y, wet(1.1, 14, 110, 420, .6), 0, .7); put(y, throat(.9, 60, 110, (300, 820), 20), .1, .8); save('r_open', y, .85, 56, 1.8)
y = zero(1.4); put(y, thump(.5, 80, 34, .15)); put(y, rubble(1.3, 26, 80, 330, .8, .9), .01, .9); put(y, dust(1.2, .3), .05, .6); put(y, hum(1.3, 170, 38, .01, .4), 0, .7); save('s_big', hall(y, 1.6, 2600, .22), .95, 72, 2.2)
y = zero(1.1); put(y, rubble(1.1, 12, 100, 300, .5), 0, .9); put(y, thump(.5, 105, 38, .12)); put(y, hum(.8, 210, 70, .005, .2), 0, .6); save('s_part', hall(y, 1.0, 2600, .2), .95, 64, 2.2)
y = hum(1.0, 62, 196, .9, .05, .5); t = T(1.0); y = y * (.7 + .3 * np.sin(2 * np.pi * (6 + 16 * t) * t))[:, None]; put(y, st(f(noise(1.0), (200, 900), 'band') * (t ** 2)), 0, .4); save('s_charge', y, .75, 56, 1.4, keep=True)
y = zero(.12); put(y, block(.12, 330, .03)); put(y, hum(.12, 392, 392, .004, .04), 0, .6); save('s_lock', y, .6, 40, 1.2)
y = zero(1.0); put(y, thump(.4, 170, 40, .10)); put(y, hum(.9, 300, 98, .002, .20, .7), 0, 1); put(y, st(f(noise(.9), (150, 1500), 'band') * np.exp(-T(.9) / .13)), 0, .9); save('s_ray', hall(y, 1.4, 2600, .24), .98, 64, 2.4)
y = hum(.6, 147, 196, .12, .16, .6); put(y, block(.15, 294, .03), .02, .3); save('s_mend', y, .55, 40, 1.2)
y = zero(.5); put(y, thump(.4, 130, 44, .07)); put(y, block(.3, 150, .06), 0, .9); put(y, dust(.3, .05), 0, .5); save('s_bash', y, .9, 48, 2)
y = zero(.9); put(y, rubble(.7, 7, 90, 220, .35), 0, .6); put(y, hum(.8, 70, 98, .3, .2, .5), 0, .8); save('s_wake', y, .7, 48, 1.4)
def horn(d, a): t = T(d); p = 2 * np.pi * np.cumsum(a * (1 - .06 * np.exp(-t / .07))) / SR; x = sum(np.sin(k * p) / k ** 1.25 for k in range(1, 9)); return st(f(x, 700) * np.minimum(1, t / .09) * np.minimum(1, (d - t) / .4))
y = horn(1.8, 73.4); put(y, horn(1.6, 110), .1, .6, -.3); put(y, horn(1.5, 55), .05, .7, .3); save('s_horn', hall(y, 2.2, 1800, .35), .9, 64, 1.5)
y = hum(.5, 220, 294, .03, .12, .6); put(y, block(.2, 220, .04), 0, .5); save('g_lift', y, .65, 40, 1.3)
y = zero(1.1); put(y, thump(.4, 120, 50, .08)); put(y, block(.3, 170, .05), 0, .7); [put(y, hum(.8, h, h, .02, .22, .5), .05 + .09 * k, .5) for k, h in enumerate((147, 220, 294))]; save('g_set', hall(y, 1.0, 2400, .2), .75, 48, 1.4)
y = zero(2.4); t = T(2.4); put(y, st(f(noise(2.4), (30, 180), 'band') * (t / 2.4) ** 1.2 * (.7 + .3 * np.sin(2 * np.pi * 7 * t))), 0, 1.4); put(y, rubble(2.2, 16, 80, 260, 2.4), 0, .35); save('g_quake', y, .85, 56, 1.8, keep=True)
report(); pack(OUT)
