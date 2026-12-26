# The powers of the three classes, what they do to the enemies, blows with the hand, small finds and holding Down to equip. All made here from nothing. usage: python powers_sound.py OUT
# Storm is thunder with a dry crackle, fire is a deep breath that catches, gravity is a low note that bends. None of them rings.
import sys; from ear import *
D3, F3, G3, A3, C4, D4, F4, A4 = 146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 440
new = lambda d: np.zeros((int(d * SR), 2))
def tone(d, hz, r, a=.004, parts=((1, 1), (2, .3), (3, .1))): t = T(d); return sum(np.sin(2 * np.pi * hz * m * t) * g * np.exp(-t / (r / m ** .6)) for m, g in parts) * np.minimum(1, t / a)
def chord(d, L, r, a=.02, gap=0, wide=.5):
    y = new(d)
    for i, hz in enumerate(L): put(y, tone(d - i * gap, hz, r, a, ((1, 1), (2.005, .25), (3.01, .08), (.5, .3))), i * gap, 1 / len(L), wide * ((i % 2) * 2 - 1) * (i / max(1, len(L) - 1)))
    return y
# A drum in the chest whose overtones a phone still plays.
def blow(d, a, b, r, drive=3.): t = T(d); x = np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t / .02)) / SR) * np.minimum(1, t / .001) * np.exp(-t / r) * np.clip((d - t) / .04, 0, 1); return st(f(np.tanh(x * drive) / np.tanh(drive), 1400))
def wide(d, lo, hi): return np.stack([f(noise(d), (lo, hi), 'band') for _ in (0, 1)], 1)
def roll(d, r, lo=50, hi=380, a=.02): t = T(d); x = wide(d, lo, hi); return x / abs(x).max() * (np.minimum(1, t / a) * np.exp(-t / r) * np.clip((d - t) / .1, 0, 1))[:, None]
# Current: short dry snaps, close together at first and then fewer.
def crackle(d, n, lo=700, hi=3200, close=.3):
    y = new(d)
    for _ in range(n): q = R.uniform(.004, .014); put(y, f(noise(q * 3), (lo * R.uniform(.7, 1.2), hi * R.uniform(.7, 1.1)), 'band') * np.exp(-T(q * 3) / (q * .5)), min(d - .05, abs(R.exponential(d * close))), R.uniform(.25, 1), R.uniform(-.8, .8))
    return y
# Fire: low noise that flutters.
def flame(d, a, r, lo=70, hi=900):
    t = T(d); k = f(np.abs(noise(d)), 14); k = k / k.max(); x = wide(d, lo, hi) * (.35 + .9 * k)[:, None]; return x / abs(x).max() * (np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / r) * np.clip((d - t) / .1, 0, 1))[:, None]
def gust(d, path, a, r): t = T(d); x = np.stack([move(noise(d), path) for _ in (0, 1)], 1); return x / abs(x).max() * (np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / r) * np.clip((d - t) / .06, 0, 1))[:, None]
def bend(d, hz, r, a=.004): t = T(d); u = t / d; h = np.interp(u, np.linspace(0, 1, len(hz)), hz); p = 2 * np.pi * np.cumsum(h) / SR; return st(np.tanh(1.6 * (np.sin(p) + .35 * np.sin(2 * p) + .12 * np.sin(3 * p)))) * (np.minimum(1, t / a) * np.exp(-t / r) * np.clip((d - t) / .06, 0, 1))[:, None]
# Small speakers play next to nothing below 200 Hz, so every deep sound gets a dull upper part, 220 to 560 Hz, made from itself.
def loud(x): n = int(.05 * SR); return np.sqrt(max((x[i:i + n] ** 2).mean() for i in range(0, max(1, len(x) - n), n)))
keep = save
def save(name, y, peak=.9, br=64, soft=1., part=.42, **k):
    y = st(np.asarray(y, float)); y = y / (abs(y).max() + 1e-9); u = f(f(np.tanh(y * 5) + .5 * abs(y), 560, 'low', 2), 220, 'high', 2)
    if not k and part: y = y + u * part * loud(y) / (loud(u) + 1e-9)
    keep(name, y, peak, br, soft, **k)
# --- Strider: storm ---
for i in range(3): y = new(.5); put(y, gust(.42, lambda u: 500 + 2600 * np.sin(np.pi * u) ** 2, .05, .10), 0, .8); put(y, blow(.25, 190, 70, .06), .02, .7); put(y, crackle(.35, 14), .02, .35); save('dodge', y, .85, 72, 1.6)
for i in range(2):
    y = new(2.2); put(y, st(f(noise(.05), (400, 3600), 'band') * np.exp(-T(.05) / .010)), 0, 1.5); put(y, blow(.6, 170, 40, .16), 0, 1.6); put(y, roll(2.1, .45), .03, 1.1); put(y, crackle(1.4, 46, close=.28), .02, .55); save('storm', hall(y, 1.2, 1800, .2), .95, 80, 2.2)
for i in range(4): y = new(.28); put(y, crackle(.24, 9, 600, 3000, .2), 0, .8); put(y, blow(.14, 210, 95, .03), 0, .5); put(y, st(f(noise(.03), (500, 2800), 'band') * np.exp(-T(.03) / .006)), 0, .9); save('zap', y, .75, 56, 1.6)
for i in range(2): y = new(.4); put(y, gust(.36, lambda u: 700 + 1500 * np.sin(np.pi * u), .05, .08), 0, .9); put(y, crackle(.3, 8), 0, .25); put(y, blow(.14, 170, 90, .03), 0, .35); save('fling', y, .7, 56, 1.3)
for i in range(2): y = new(.4); put(y, blow(.3, 230, 62, .06), 0, 1.2); put(y, st(f(noise(.05), (700, 3400), 'band') * np.exp(-T(.05) / .009)), 0, 1.1); put(y, crackle(.36, 12), .01, .4); put(y, glass(.3, 5, (.7, 1.2), .02, .1), 0, .35); save('bladehit', y, .9, 64, 1.9)
y = new(.24); put(y, st(f(noise(.03), (500, 2400), 'band') * np.exp(-T(.03) / .006)), 0, 1); put(y, blow(.2, 190, 100, .04), 0, .8); save('caught', y, .7, 56, 1.5)
y = new(3.4); put(y, gust(.5, lambda u: 200 + 900 * u ** 2, .42, .05), 0, .5); put(y, st(f(noise(.08), (300, 3800), 'band') * np.exp(-T(.08) / .014)), .46, 2.); put(y, blow(1.1, 150, 32, .30, 4), .46, 2.); put(y, roll(2.8, .75), .5, 1.5); put(y, crackle(1.8, 60, close=.3), .46, .6); put(y, chord(2., (D3 / 2, A3 / 2, D3), .6, .03), .5, .8); save('callstorm', hall(y, 2., 2000, .3), .98, 88, 2.2)
# --- Bulwark: fire ---
y = new(1.3); put(y, blow(.5, 60, 118, .16), 0, 1.3); put(y, gust(1.1, lambda u: 260 + 900 * np.sin(np.pi * min(1, u * 1.4)), .16, .25), 0, .7); put(y, chord(1.1, (D3 / 2, A3 / 2, D3), .32, .03), .05, .9); save('wallup', hall(y, .9, 1800, .2), .85, 72, 1.7)
for i in range(3): y = new(.3); put(y, blow(.24, 240 - 20 * i, 105, .05), 0, 1); put(y, st(air(.12, 400, 1700, .001, .02)), 0, .5); save('wallhit', y, .6, 48, 1.5)
y = new(1.); put(y, gust(.9, lambda u: 1500 * (1 - u) + 160, .02, .22), 0, .9); put(y, bend(.6, (150, 70, 48), .16), 0, .7); save('wallend', y, .7, 64, 1.4)
for i in range(3): y = new(.9); put(y, flame(.85, .05, .22), 0, 1.1); put(y, blow(.35, 130, 58, .10), .03, 1.); put(y, crackle(.7, 9, 400, 1500), .08, .2); save('ignite', y, .85, 64, 1.8)
y = new(.6); put(y, gust(.55, lambda u: 260 + 1300 * u, .12, .20), 0, .9); put(y, flame(.55, .05, .2), 0, .6); put(y, blow(.2, 140, 62, .06), 0, .8); save('ramming', y, .8, 64, 1.5)
for i in range(2): y = new(1.1); put(y, blow(.6, 200, 40, .14, 4), 0, 1.8); put(y, st(f(noise(.06), (250, 2600), 'band') * np.exp(-T(.06) / .012)), 0, 1.6); put(y, roll(1., .20), .02, .8); put(y, glass(.6, 12, (.8, 1.6), .06, .3), .01, .4); save('rammed', y, .97, 72, 2.4)
y = new(1.6); put(y, flame(1.5, .16, .34), 0, 1.2); put(y, blow(.8, 60, 105, .3), .1, 1.4); put(y, chord(1.3, (D3 / 2, F3 / 2, A3 / 2), .4, .08), .1, .8); save('fistsup', hall(y, 1.2, 1800, .22), .9, 80, 1.8)
for i in range(2): y = new(.8); put(y, gust(.7, lambda u: 300 + 1100 * np.sin(np.pi * u), .10, .24), 0, .9); put(y, flame(.7, .06, .25), 0, .7); put(y, blow(.25, 160, 74, .07), 0, .8); save('leapt', y, .8, 64, 1.5)
for i in range(2): y = new(2.4); put(y, blow(1., 170, 28, .30, 4.5), 0, 2.2); put(y, st(f(noise(.1), (120, 2400), 'band') * np.exp(-T(.1) / .02)), 0, 1.8); put(y, roll(2.2, .5, 40, 300), .02, 1.4); put(y, flame(1.6, .05, .4), .04, 1.); [put(y, st(f(noise(.05), (250, 1300), 'band') * np.exp(-T(.05) / .012)), .22 + .11 * k + .05 * R.random(), .28 * .84 ** k, (R.random() - .5) * 1.4) for k in range(9)]; save('crash', hall(y, 1.5, 1600, .25), .99, 88, 2.6)
# --- Beacon: gravity and light ---
y = new(1.8); put(y, chord(1.7, (D3, A3, D4, F4), .55, .10, .06), 0, 1.5); put(y, gust(1.2, lambda u: 260 + 900 * np.sin(np.pi * u), .25, .3), 0, .35); put(y, blow(.4, 90, 130, .12), 0, .5); save('circle', hall(y, 1.5, 2400, .3), .75, 72, 1.3)
y = new(1.2); put(y, bend(1.1, (52, 190, 90, 46), .30), 0, 1.4); put(y, blow(.6, 170, 44, .15), .04, 1.4); put(y, gust(1., lambda u: 1700 * (1 - u) ** 2 + 120, .02, .22), .03, .9); save('push', hall(y, 1., 1700, .2), .95, 72, 2.)
y = new(1.8); put(y, bend(1.7, (230, 120, 62, 44, 40), .60, .03), 0, 1.2); put(y, gust(1.6, lambda u: 1500 * (1 - u) ** 1.5 + 130, .10, .45), 0, .7); put(y, blow(.5, 150, 42, .14), 0, 1.1); save('well', hall(y, 1.2, 1500, .25), .88, 72, 1.7)
y = new(1.1); put(y, gust(.34, lambda u: 200 + 1500 * u ** 2, .30, .04), 0, .6); put(y, blow(.7, 200, 36, .18, 4), .32, 1.8); put(y, roll(.75, .2), .33, .8); save('wellend', y, .93, 72, 2.1)
y = new(2.); put(y, bend(1.9, (40, 58, 84, 110, 116), 1.4, .4), 0, 1.1); put(y, chord(1.8, (D3 / 2, A3 / 2, D3, F3), .8, .25), .1, 1.1); put(y, gust(1.7, lambda u: 160 + 900 * u, .8, .5), 0, .5); put(y, blow(.5, 140, 48, .15), 0, .9); save('sunup', hall(y, 1.6, 1700, .3), .9, 80, 1.6)
y = new(3.2); put(y, gust(.4, lambda u: 160 + 1500 * u ** 2, .36, .04), 0, .7); put(y, blow(1.3, 160, 27, .38, 4.5), .38, 2.4); put(y, st(f(noise(.12), (120, 2600), 'band') * np.exp(-T(.12) / .024)), .38, 1.8); put(y, roll(2.7, .62, 40, 320), .4, 1.6); put(y, chord(2.2, (D3 / 2, A3 / 2, D3), .7, .02), .4, .9); save('sunend', hall(y, 2., 1700, .3), .99, 88, 2.5)
# Loops: they come round without a seam, because every wave in them fits a whole number of times.
def ring(d, fn): y = np.stack([fn(T(d), c) for c in (0, 1.3)], 1); return y
def air_loop(d, lo, hi, x=.5): L = [f(R.standard_normal(int((d + x) * SR)), (lo, hi), 'band') for _ in (0, 1)]; y = np.stack(L, 1); n = int(x * SR); w = np.linspace(0, 1, n)[:, None]; z = y[:int(d * SR)].copy(); z[:n] = z[:n] * w ** .5 + y[int(d * SR):][:n] * (1 - w) ** .5; return z / abs(z).max()
d = 3.; k = lambda t, n, c: .5 + .5 * np.sin(2 * np.pi * n / d * t + c)
save('burnloop', air_loop(d, 70, 760) * ((.45 + .3 * k(T(d), 17, 0) + .25 * k(T(d), 29, 2)) * (.7 + .3 * k(T(d), 5, 1)))[:, None], .6, 48, keep=True)
save('sunloop', ring(d, lambda t, c: sum(np.sin(2 * np.pi * h * t + p * c) * g for h, p, g in ((55, 1, .8), (55 + 1 / 3, 2, .6), (110, 3, .45), (165, 1, .2))) * (.75 + .25 * k(t, 12, c))) + .5 * air_loop(d, 90, 600), .6, 48, keep=True)
save('stormloop', ring(d, lambda t, c: np.tanh(1.5 * (np.sin(2 * np.pi * 100 * t + c) + .5 * np.sin(2 * np.pi * 150 * t))) * (.35 + .4 * k(t, 23, c) + .25 * k(t, 41, 1))) * .5 + .7 * air_loop(d, 300, 1500) * (k(T(d), 31, 0) ** 3)[:, None], .5, 48, keep=True)
save('circleloop', ring(d, lambda t, c: sum(np.sin(2 * np.pi * h * t + p * c) * g for h, p, g in ((147, 1, .5), (147 + 2 / 3, 2, .4), (220, 3, .3), (293 + 1 / 3, 1, .12))) * (.7 + .3 * k(t, 3, c))), .4, 48, keep=True)
save('welloop', ring(d, lambda t, c: np.sin(2 * np.pi * 46 * t + 2.2 * np.sin(2 * np.pi * 4 / d * t + c)) + .5 * np.sin(2 * np.pi * 92 * t + c)) + .6 * air_loop(d, 110, 520) * (.4 + .6 * k(T(d), 6, 0))[:, None], .6, 48, keep=True)
# --- Hits you feel ---
for i in range(3): y = new(.3); put(y, gust(.2, lambda u: 500 + 1200 * u, .05, .05), 0, .6); put(y, blow(.12, 150, 80, .03), 0, .3); save('swing', y, .5, 48)
for i in range(3): y = new(.45); put(y, blow(.36, 220 - 14 * i, 48, .08, 4), 0, 1.6); put(y, st(f(noise(.05), (200, 2200), 'band') * np.exp(-T(.05) / .010)), 0, 1.4); put(y, glass(.3, 4, (.9, 1.5), .02, .1), 0, .3); save('punch', y, .95, 64, 2.2)
for i in range(4): y = new(.24); put(y, blow(.2, 200 - 12 * i, 72, .038, 3.4), 0, 1); put(y, st(f(noise(.03), (180, 1100), 'band') * np.exp(-T(.03) / .008)), 0, .6); save('thump', y, .85, 48, 1.8)
for i in range(3): y = new(.8); put(y, blow(.6, 180, 40, .13, 4), 0, 1.4); put(y, roll(.75, .16, 50, 420), .01, .8); save('fall', y, .92, 64, 2.)
for i in range(3): y = new(.6); put(y, blow(.2, 210, 84, .04), 0, .8); put(y, st(f(noise(.04), (500, 3000), 'band') * np.exp(-T(.04) / .008)), 0, 1.2); put(y, glass(.55, 14, (.7, 1.5), .05, .3), .01, .8); save('limb', y, .8, 64, 1.7)
# --- Small finds, and holding Down to equip ---
for i in range(3): save('bitglass', st(thump(.10, 300 + 40 * i, 210, .02) + .5 * tone(.10, (D4, F4, A4)[i], .03)), .4, 40)
y = new(.4); put(y, tone(.35, A3, .09, .01), 0, .8); put(y, tone(.3, D4, .09, .01), .05, .7); save('bitheal', y, .5, 48); y = new(.35); put(y, crackle(.2, 6), 0, .3); put(y, tone(.3, F3, .08, .006), 0, .8); put(y, blow(.12, 160, 90, .03), 0, .4); save('bitspark', y, .5, 48)
y = new(.62); t = T(.6); put(y, st(np.sin(2 * np.pi * np.cumsum(96 + 120 * (t / .6) ** 1.5) / SR) * (t / .6) ** .8 * np.clip((.6 - t) / .02, 0, 1)), 0, .8); put(y, gust(.6, lambda u: 200 + 700 * u, .5, .05), 0, .25); save('holding', y, .5, 48)
y = new(.5); put(y, tone(.4, A3, .08), 0, .7); put(y, tone(.4, D3, .10), .07, .8); put(y, gust(.4, lambda u: 900 * (1 - u) + 200, .02, .08), 0, .3); save('undo', y, .6, 48)
y = new(2.2); put(y, chord(2., (D3, A3, D4, F4), .7, .03, .05), 0, 1.5); put(y, blow(.6, 110, 48, .16), 0, 1.); save('laid', hall(y, 1.8, 2400, .32), .8, 72, 1.4)
report(); pack(sys.argv[1])
