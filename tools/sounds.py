# Every other sound, made here from nothing: glass, light, bending time, finds, steps, air. usage: python sounds.py OUT
import sys; from ear import *
n2 = lambda *a: sum(a)
def tone(d, hz, r, a=.004, parts=((1, 1), (2, .3), (3, .1))): t = T(d); return sum(np.sin(2 * np.pi * hz * m * t) * g * np.exp(-t / (r / m ** .6)) for m, g in parts) * np.minimum(1, t / a)
def chord(d, L, r, a=.02, gap=0, wide=.5):
    y = np.zeros((int(d * SR), 2))
    for i, hz in enumerate(L): put(y, tone(d - i * gap, hz, r, a, ((1, 1), (2.005, .25), (3.01, .08), (.5, .3))), i * gap, 1 / len(L), wide * ((i % 2) * 2 - 1) * (i / max(1, len(L) - 1)))
    return y
D3, F3, G3, A3, C4, D4, E4, F4, A4, C5, D5 = 146.8, 174.6, 196, 220, 261.6, 293.7, 329.6, 349.2, 440, 523.3, 587.3
# --- Glass and light ---
for i in range(5):  # a bullet on glass: a dry crack
    y = np.zeros((int(.22 * SR), 2)); put(y, st(f(noise(.05), (700, 4200), 'band') * np.exp(-T(.05) / .006))); [put(y, shard(R.uniform(.7, 1.5), .15), R.uniform(0, .05), .5 * R.uniform(.4, 1), R.uniform(-.5, .5)) for _ in range(4)]; put(y, thump(.08, 260, 140, .02), 0, .5); save('crack', y, .8, 56, 1.8)
for i in range(4):  # a bullet in the light: deep, warm, round. This is the sound of doing it right
    hz = (D4, F4, D4 * 1.06, F4 * .94)[i]; y = np.zeros((int(.34 * SR), 2)); put(y, thump(.2, 230, 82, .05), 0, 1.1); put(y, tone(.3, hz, .075, .002), 0, .75); put(y, tone(.3, hz * 1.5, .05, .002), .012, .4); put(y, st(air(.12, 900, 3600, .001, .012)), 0, 1.3); put(y, glass(.2, 4, (.6, 1.1), .02, .08), 0, .5); save('ember', y, .9, 64, 1.8)
def burst(big, d, n, low):
    y = np.zeros((int(d * SR), 2)); k = noise(.3); put(y, st(f(k, (500, 5200), 'band') * np.exp(-T(.3) / (.022 * big))), 0, 1.5); put(y, glass(d, int(n * .55), (.6 * big, 1.9 * big), .035 * big, d * .5), 0, 1.6); put(y, glass(d, int(n * .45), (.35, .8), .12 * big, d * .8), .03, .62); put(y, thump(.5, 190 / big, low, .10 * big), 0, 1.6); put(y, st(move(noise(d) * np.exp(-T(d) / (d * .22)), lambda u: 2600 * (1 - u) ** 2 + 200)), 0, .5); return y
for i in range(4): y = burst(1, .95, 46, 52); put(y, chord(.7, (D3, A3, D4), .16, .004), 0, 1.5); save('shatter', hall(y, .7, 3000, .16), .95, 88, 2.4)
for i in range(3): y = burst(1.35, 1.3, 70, 42); put(y, chord(.9, (D3 / 2, A3, F4), .2, .004), 0, 1.6); save('bigshatter', hall(y, .9, 3000, .2), .97, 88, 2.8)
y = np.zeros((int(4.4 * SR), 2)); [put(y, burst(1.7 - .2 * i, 2.2, 80, 34), a, g) for i, (a, g) in enumerate(((0, .5), (.42, .55), (.7, .6), (1.05, 1.2)))]; put(y, chord(3, (D3 / 2, A3 / 2, D3, F3, A3), 1.1, .03, .02), 1.05, 2.2); save('bossbreak', hall(y, 2, 2600, .3), .98, 104, 2.6)
for i in range(4): save('chip', glass(.4, 7, (.5, 1.2), .05, .25), .6, 48)
for i in range(2): y = burst(1.15, .8, 34, 60); put(y, tone(.5, 98, .12), 0, 1.6); save('pane', y, .9, 72, 2)
for i in range(3): y = np.zeros((int(.3 * SR), 2)); put(y, st(air(.2, 500, 2800, .001, .02)), 0, 1.3); put(y, glass(.28, 7, (.5, 1), .03, .15), 0, .5); put(y, thump(.15, 160, 70, .035), 0, .9); save('smash', y, .75, 56, 1.6)
# --- Bullets on stone and soil ---
for i in range(4): y = np.zeros((int(.22 * SR), 2)); put(y, st(air(.12, 600 + 150 * i, 3400, .0008, .012)), 0, 1.2); put(y, thump(.09, 320, 150, .018), 0, .7); [put(y, f(noise(.02), 1800 + 300 * i) * np.exp(-T(.02) / .003), R.uniform(.03, .15), R.uniform(.1, .3), R.uniform(-.6, .6)) for _ in range(5)]; save('stone', y, .7, 48, 1.4)
for i in range(3): save('soil', st(air(.16, 120, 900, .001, .026) + .6 * thump(.16, 170, 70, .03)), .7, 48, 1.3)
for i in range(3): d = .24; t = T(d) / d; save('whiz', np.stack([f(noise(d), (500 + 200 * i, 1900), 'band') * np.exp(-((t - c) / .16) ** 2) for c in (.4, .56)], 1), .6, 48)
# --- The hunters ---
for i in range(3): y = np.zeros((int(.42 * SR), 2)); put(y, sweep(.3, 520 + 60 * i, 120, 6) * env(.3, .003, .06), 0, 1); put(y, st(air(.25, 400, 2200, .002, .04)), 0, .6); put(y, glass(.3, 4, (.8, 1.4), .02, .1), 0, .3); save('bolt', y, .8, 56, 1.8)
for name, d, a, b in (('charge', .5, 110, 330), ('bigcharge', 1.25, 70, 300)): t = T(d) / d; hz = a * (b / a) ** (t ** 1.4); p = 2 * np.pi * np.cumsum(hz) / SR; y = (np.sin(p) + .5 * np.sin(2.01 * p) + .25 * np.sin(3.02 * p)) * t ** 1.3 * (1 - .4 * np.sin(2 * np.pi * (6 + 22 * t) * t * d)); y = st(f(y, 1500)) + st(f(noise(d), (300, 1600), 'band') * t ** 3 * .4); y[-600:] *= np.linspace(1, 0, 600)[:, None]; save(name, y, .7, 56, 1.4)
for i in range(3): y = np.zeros((int(.7 * SR), 2)); put(y, st(move(noise(.6) * np.sin(np.pi * T(.6) / .6) ** 1.5, lambda u: 300 + 1500 * np.sin(np.pi * u))), 0, .8); put(y, glass(.6, 10, (.6, 1.3), .1, .5), 0, .3); save('leap', y, .7, 56)
y = np.zeros((int(1.1 * SR), 2)); g = glass(1., 34, (.4, 1.3), .22, .85)[::-1]; put(y, g * np.linspace(.1, 1, len(g))[:, None] ** 2, 0, 1); put(y, sweep(1., 70, 170, 2) * np.linspace(0, 1, SR) ** 2, 0, .8); put(y, thump(.1, 200, 90, .03), 1., .9); save('form', y, .7, 64)
for i in range(2): y = np.zeros((int(.35 * SR), 2)); put(y, thump(.3, 150, 60, .06), 0, 1.2); put(y, st(air(.2, 300, 1800, .001, .03)), 0, .8); save('bash', y, .85, 56, 2)
for i in range(2): y = np.zeros((int(.9 * SR), 2)); t = T(.8); put(y, f(np.sign(np.sin(2 * np.pi * (62 + 14 * i) * t + 3 * np.sin(2 * np.pi * 11 * t))), 420) * np.sin(np.pi * t / .8) ** .8, 0, .9); put(y, glass(.8, 12, (1., 2.), .2, .6), 0, .4); save('rear', y, .8, 64, 1.6)
y = np.zeros((int(1.5 * SR), 2)); put(y, thump(1., 120, 30, .26), 0, 2.4); put(y, st(move(noise(1.3) * np.exp(-T(1.3) / .22), lambda u: 1900 * (1 - u) ** 2 + 90)), 0, 1.4); put(y, glass(1., 26, (.8, 1.8), .1, .6), .02, .4); save('slam', hall(y, 1.1, 1800, .2), .98, 80, 2.6)
t = T(2.2); v = sum(f(np.sign(np.sin(2 * np.pi * hz * t * (1 - .05 * t) + 2 * np.sin(2 * np.pi * 5.5 * t))), (c * .8, c * 1.25), 'band') for hz, c in ((55, 300), (55.7, 620), (82.5, 480), (110, 900))); v *= np.minimum(1, t / .12) * np.clip((2.2 - t) / 1.1, 0, 1); y = st(v); put(y, glass(2., 40, (1., 2.4), .3, 1.6), 0, .8); put(y, thump(.8, 90, 34, .25), 0, 1.5); save('roar', hall(y, 1.6, 2000, .3), .92, 88, 2)
t = T(1.6); save('hum', hall(chord(1.6, (D3, D3 * 1.003, A3), .5, .25), 1, 1800, .4), .5, 56)
y = st(f(noise(.9), (200, 1100), 'band') * np.sin(np.pi * T(.9) / .9) ** 2); put(y, glass(.8, 14, (.7, 1.4), .3, .7), 0, .3); save('skate', y, .5, 48)
y = np.zeros((int(1.2 * SR), 2)); put(y, chord(1.1, (D3, F3, C4), .3, .12, .06), 0, 1.6); put(y, glass(1.1, 20, (.6, 1.4), .3, .9)[::-1], 0, .25); save('mend', y, .65, 64)
# --- You ---
for i in range(5): y = np.zeros((int(.2 * SR), 2)); put(y, thump(.1, 130 + 8 * i, 62, .022), 0, 1); put(y, st(air(.12, 260, 1500 + 120 * i, .002, .018)), .004, .55); put(y, st(air(.08, 700, 2600, .004, .012)), .05, .16); save('step', y, .5, 40)
for i in range(2): save('jump', st(f(noise(.24), (220, 1200), 'band') * env(.24, .02, .05)), .5, 40)
y = np.zeros((int(.4 * SR), 2)); put(y, sweep(.34, 170, 420, 3) * env(.34, .01, .07), 0, .8); put(y, st(air(.34, 300, 1700, .01, .07)), 0, .8); save('jump2', y, .6, 48)
for i in range(2): save('land', st(thump(.24, 125, 48, .05) + air(.24, 200, 1300, .002, .035) * .7), .75, 48, 1.4)
save('slide', st(f(noise(.7), (180, 1400), 'band') * env(.7, .03, .2)), .5, 48)
for i in range(2):  # skipping a moment ahead: air folds shut, then you are there
    y = np.zeros((int(.52 * SR), 2)); w = noise(.2) * (T(.2) / .2) ** 2; put(y, st(move(w, lambda u: 500 + 3200 * u)), 0, .8); put(y, sweep(.2, 90, 420, 1) * (T(.2) / .2) ** 1.5, 0, .7); put(y, thump(.3, 210, 58, .07), .17, 1.4); put(y, st(move(noise(.32) * np.exp(-T(.32) / .07), lambda u: 2600 * (1 - u) + 200)), .17, .9); put(y, tone(.3, D4 * (1 + .12 * i), .06), .17, .3); save('dash', y, .9, 72, 1.6)
save('lob', st(f(noise(.3), (260, 1300), 'band') * env(.3, .04, .07) + .5 * sweep(.3, 300, 160) * env(.3, .02, .06)), .6, 48)
y = np.zeros((int(1.5 * SR), 2)); put(y, thump(.9, 160, 38, .2), 0, 1.7); put(y, chord(1.4, (D3, A3, D3 * 1.01, F3), .45, .02), 0, 1.6); w = move(noise(1.4) * np.exp(-T(1.4) / .35), lambda u: 2400 * (1 - u) ** 3 + 160); put(y, st(w), 0, .8); save('field', hall(y, 1.2, 1800, .3), .92, 80, 1.8)
d = 4.; t = T(d); y = np.stack([sum(np.sin(2 * np.pi * h * t + p) * g for h, p, g in ((73.5, c, .8), (110, 1 + c, .5), (146.5, 2 * c, .35), (220, c, .1))) * (.8 + .2 * np.sin(2 * np.pi * .5 * t + c)) for c in (0, 1.1)], 1); save('fieldloop', y, .5, 48, keep=True)
y = np.zeros((int(1.3 * SR), 2)); r = glass(1., 40, (.5, 1.4), .15, .9)[::-1]; put(y, r * np.linspace(.2, 1, len(r))[:, None], 0, .5); t = T(1.); put(y, np.sin(2 * np.pi * np.cumsum(90 + 260 * t ** 2 + 24 * np.sign(np.sin(2 * np.pi * 14 * t))) / SR) * t ** .6, 0, .7); [put(y, st(f(noise(.03), (500, 2400), 'band') * np.exp(-T(.03) / .005)), a, .8 * (1 - .4 * a)) for a in np.cumsum(np.linspace(.12, .03, 13))]; put(y, thump(.3, 180, 55, .08), 1., 1.6); save('rewind', y, .9, 80, 1.7)
y = np.zeros((int(1.9 * SR), 2)); put(y, st(move(noise(1.4) * np.exp(-T(1.4) / .3), lambda u: 5200 * (1 - u) ** 5 + 60)), 0, 1.2); put(y, sweep(1.6, 330, 28, 3) * np.exp(-T(1.6) / .55), 0, 1.6); put(y, thump(.8, 110, 30, .25), .06, 1.8); put(y, st(f(noise(.04), (600, 2200), 'band') * np.exp(-T(.04) / .006)), .02, 1.3); save('stop', y, .98, 88, 2)
d = 2.; y = np.zeros((int(d * SR), 2)); t = T(d); y += st(np.sin(2 * np.pi * 55 * t) * .30 + np.sin(2 * np.pi * 82.5 * t) * .16)
for i, a in enumerate((0, .5, 1., 1.5)): put(y, st(f(noise(.05), (500 if i % 2 else 750, 1700), 'band') * np.exp(-T(.05) / .007)), a + .01, .9, (-.3, .3)[i % 2]); put(y, tone(.1, (196, 247)[(i + 1) % 2], .02), a + .01, .35)
save('stoploop', y, .6, 56, keep=True)
y = np.zeros((int(1.6 * SR), 2)); w = noise(.16) * (T(.16) / .16) ** 2; put(y, st(f(w, 2600)), 0, .7); put(y, thump(1.2, 170, 30, .3), .16, 2.4); put(y, st(move(noise(1.2) * np.exp(-T(1.2) / .2), lambda u: 5200 * (1 - u) ** 2 + 120)), .16, 1.4); save('resume', hall(y, 1, 2200, .2), .99, 88, 2.6)
for i in range(3): save('hurt', st(thump(.26, 150 - 12 * i, 52, .06) * 1.2 + air(.26, 240, 1500, .001, .03)), .85, 48, 1.8)
y = np.zeros((int(.7 * SR), 2)); put(y, st(air(.5, 300, 2600, .001, .05)), 0, 1.1); put(y, sweep(.6, 520, 90, 5) * np.exp(-T(.6) / .14), 0, .9); put(y, thump(.3, 140, 50, .08), 0, 1.1); save('shieldbreak', y, .85, 64, 1.7)
y = chord(1.1, (D3, A3, D4), .35, .2, .09); put(y, sweep(.9, 110, 300, 1) * np.sin(np.pi * T(.9) / .9), 0, .22); save('refill', y, .42, 48)
y = np.zeros((int(.7 * SR), 2)); [put(y, thump(.22, 82, 42, .06), a, g) for a, g in ((0, 1), (.17, .75))]; save('heart', y, .8, 40)
y = np.zeros((int(1.9 * SR), 2)); put(y, sweep(1.8, 240, 40, 2) * np.exp(-T(1.8) / .8), 0, 1); put(y, thump(.6, 100, 34, .2), 0, 1.8); [put(y, thump(.2, 88, 44, .05), a, 1) for a in (.5, 1., 1.4)]; save('brink', y, .9, 64, 1.5)
y = np.zeros((int(2.2 * SR), 2)); put(y, thump(1.2, 110, 26, .4), 0, 2); put(y, chord(2., (D3 / 2, F3 / 2 * 1.0, A3 / 2 * .944), .7, .03), 0, 1.4); put(y, glass(1.4, 22, (1., 2.), .15, 1.), 0, .3); save('dead', hall(y, 1.6, 1500, .35), .9, 72, 1.6)
y = np.zeros((int(1.4 * SR), 2)); put(y, chord(1.3, (D3, A3, E4), .4, .15, .08), 0, 1.4); put(y, st(move(noise(.6) * (T(.6) / .6) ** 2, lambda u: 300 + 1800 * u)), 0, .3); save('back', y, .7, 64)
# --- Finds: every rarity says more than the one before it ---
save('drop0', st(thump(.16, 210, 120, .03) + .4 * tone(.16, 196, .04)), .5, 40)
y = np.zeros((int(.5 * SR), 2)); put(y, thump(.2, 200, 110, .03), 0, .8); put(y, tone(.45, D4, .1), .02, .55); save('drop1', y, .55, 48)
y = np.zeros((int(.9 * SR), 2)); put(y, thump(.2, 190, 90, .04), 0, 1); put(y, chord(.8, (D4, A4 * .5, F4), .2, .006, .05), .02, 1.2); save('drop2', hall(y, .8, 2600, .22), .65, 56)
y = np.zeros((int(1.7 * SR), 2)); put(y, thump(.5, 150, 48, .12), 0, 1.6); put(y, chord(1.5, (D3, A3, D4, F4, A4), .42, .008, .06), .03, 2.); save('drop3', hall(y, 1.4, 2800, .3), .8, 72, 1.4)
y = np.zeros((int(4.2 * SR), 2)); put(y, st(move(noise(.7) * (T(.7) / .7) ** 3, lambda u: 300 + 2400 * u)), 0, .8); put(y, sweep(.7, 60, 220, 1) * (T(.7) / .7) ** 2, 0, .9); put(y, thump(1.4, 140, 30, .4), .7, 2.6); put(y, chord(3.4, (D3 / 2, D3, A3, D4, F4 * 1.0595, A4, E4), 1.1, .01, .045, .8), .72, 3.2); put(y, chord(2.2, (G3, D4, A3 * 1.122, D5 * .5), .8, .06, .07), 1.7, 1.2); save('drop4', hall(y, 2.6, 3000, .42), .95, 104, 1.6)
for i in range(2): y = np.zeros((int(.4 * SR), 2)); put(y, tone(.3, (D4, E4)[i], .07), 0, .8); put(y, tone(.3, (A4, A4)[i], .07), .06, .7); put(y, st(air(.2, 300, 1600, .02, .04)), 0, .4); save('got', y, .5, 48)
y = np.zeros((int(2.6 * SR), 2)); [put(y, chord(1.8, c, .55, .01, .02), a, g) for c, a, g in (((D3, A3, D4), 0, 1.2), ((F3, C4, F4), .22, 1.2), ((G3, D4, A4), .44, 1.6))]; put(y, thump(.8, 120, 36, .2), .44, 1.6); save('got4', hall(y, 2, 2800, .35), .85, 88, 1.4)
y = np.zeros((int(1.9 * SR), 2)); put(y, st(f(noise(.05), (400, 2200), 'band') * np.exp(-T(.05) / .008)), 0, 1.4); put(y, thump(.3, 130, 60, .06), .02, 1.2); put(y, st(move(noise(1.) * np.sin(np.pi * T(1.)) ** .7, lambda u: 300 + 1300 * u)), .1, .6); put(y, st(f(np.sign(sweep(.6, 40, 62, 1)), 300) * np.sin(np.pi * T(.6) / .6)), .08, .6); put(y, chord(1.3, (D3, A3, D4, A4 * .75), .35, .03, .07), .5, 1.4); save('open', hall(y, 1.1, 2400, .25), .85, 80, 1.5)
y = np.zeros((int(1.1 * SR), 2)); put(y, st(f(noise(.35), (240, 1100), 'band') * (T(.35) / .35) ** 2), 0, .5); put(y, thump(.6, 120, 38, .13), .35, 2.2); put(y, st(air(.4, 200, 1400, .002, .06)), .35, 1); save('chest', y, .9, 64, 1.8)
y = np.zeros((int(2.4 * SR), 2)); put(y, st(move(noise(2.2) * np.sin(np.pi * np.minimum(1, T(2.2) / 2.2)) ** .6, lambda u: 1700 * (1 - u) + 150)), 0, .7); put(y, sweep(2.2, 210, 55, 2) * np.sin(np.pi * T(2.2) / 2.2) ** .5, 0, .7); put(y, chord(2., (D3, A3, D4), .7, .2, .1), .2, 1); save('veil', hall(y, 1.3, 2000, .3), .75, 72)
# --- Moments ---
def hit(d, L, r): y = np.zeros((int(d * SR), 2)); put(y, thump(1., 95, 32, .28), 0, 2.2); put(y, st(f(noise(.25), 420) * np.exp(-T(.25) / .05)), 0, 1.6); put(y, chord(d - .1, L, r, .03), 0, 1.5); return hall(y, 1.8, 1800, .32)
save('enter', hit(2.4, (D3 / 2, A3 / 2, D3), .6), .85, 80, 1.7); save('wave', hit(1.6, (D3 / 2, D3), .35), .7, 64, 1.5)
y = np.zeros((int(3. * SR), 2)); [put(y, chord(2.4, c, .7, .02, .03), a, 1.3) for c, a in (((D3, A3, D4), 0), ((F3, C4, F4), .3), ((A3, D4, A4), .6))]; put(y, thump(.9, 100, 34, .25), 0, 1.5); save('clear', hall(y, 2, 2600, .35), .8, 88, 1.4)
y = np.zeros((int(5.4 * SR), 2)); [put(y, chord(3.6 - .2 * i, c, 1., .02, .03, .7), a, 1.5) for i, (c, a) in enumerate((((D3, A3, D4), 0), ((D3 * .8909, F3, C4 * .8909), .55), ((G3, D4, G3 * 1.2), 1.1), ((D3 / 2, D3, A3, D4, F4 * 1.0595, A4), 1.75)))]; [put(y, thump(1., 100, 32, .3), a, 1.8) for a in (0, 1.75)]; save('won', hall(y, 2.8, 2800, .42), .92, 104, 1.6)
for i in range(3): save('row', chord(.5, (D4 * (1, 1.189, 1.335)[i], A4 * (1, 1.06, 1.189)[i]), .11, .003, .03), .55, 48)
# --- Menus: soft and short ---
save('press', st(thump(.09, 330, 190, .018) + .25 * air(.09, 500, 1800, .001, .006)), .5, 40); save('tick', st(thump(.05, 420, 300, .009)), .32, 40); save('shut', st(thump(.12, 220, 120, .025) + .2 * air(.12, 300, 1200, .001, .01)), .45, 40)
y = np.zeros((int(.5 * SR), 2)); put(y, st(f(noise(.04), (500, 2600), 'band') * np.exp(-T(.04) / .006)), 0, .9); put(y, thump(.2, 170, 80, .04), .05, 1.2); put(y, tone(.35, D4, .09), .06, .45); put(y, tone(.35, A4, .08), .1, .3); save('wear', y, .75, 56, 1.4)
y = np.zeros((int(.6 * SR), 2)); put(y, burst(.7, .55, 18, 80), 0, 1); save('scrap', y, .6, 56, 1.5)
y = np.zeros((int(1.4 * SR), 2)); put(y, chord(1.2, (D3, A3, D4, F4), .3, .01, .07), .1, 1.5); put(y, thump(.4, 140, 50, .1), 0, 1.4); save('raise', hall(y, 1.2, 2600, .3), .8, 72, 1.4)
# --- Air: twelve seconds of wind that come round without a seam ---
d, x = 12., 2.; L = [f(R.standard_normal(int((d + x) * SR)), (110, 520), 'band') for _ in (0, 1)]; y = np.stack(L, 1); t = np.arange(len(y)) / SR; y *= (.6 + .28 * np.sin(2 * np.pi * t / d * 1 + 1) + .2 * np.sin(2 * np.pi * t / d * 3))[:, None]; y += .16 * np.stack([f(R.standard_normal(len(y)), (700, 1500), 'band') for _ in (0, 1)], 1) * (.5 + .5 * np.sin(2 * np.pi * t / d * 2))[:, None] ** 2; n = int(x * SR); w = np.linspace(0, 1, n)[:, None]; z = y[:int(d * SR)].copy(); z[:n] = z[:n] * w ** .5 + y[int(d * SR):][:n] * (1 - w) ** .5; save('wind', z, .55, 56, keep=True)
report(); pack(sys.argv[1])
