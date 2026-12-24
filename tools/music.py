# The music, made here by code: four layers of the same sixteen bars that fade in and out with the fight. usage: python music.py OUT
import sys; from ear import *; from ear import f as flt
from multiprocessing import Pool
BPM = 100; B = 60 / BPM; BARS = 16; D = BARS * 4 * B; TAIL = 4.; N = int(D * SR)
HZ = lambda m: 440 * 2 ** ((m - 69) / 12)
# D minor with a dark second: Dm9 - Bbmaj7 - Gm9 - Asus, then Dm - F - Eb - A.
CH = [(38, (50, 57, 62, 65, 76 - 12)), (34, (53, 58, 62, 65, 69 - 12)), (31, (50, 55, 58, 62, 69 - 12)), (33, (52, 57, 62, 64, 57)), (38, (50, 57, 60, 65, 62)), (41, (53, 57, 60, 65, 67 - 12)), (39, (51, 55, 58, 63, 62)), (33, (49, 52, 57, 61, 64 - 12))]
bar = 4 * B
def saw(hz, d, det=.0, ph=0): t = T(d); p = (hz * (1 + det) * t + ph) % 1; dt = hz / SR; y = 2 * p - 1; lo = p < dt; hi = p > 1 - dt; q = p[lo] / dt; y[lo] -= q + q - q * q - 1; q = (p[hi] - 1) / dt; y[hi] -= q * q + q + q + 1; return y
def swell(d, a, r): t = T(d); return np.sin(np.clip(t / a, 0, 1) * np.pi / 2) ** 2 * np.cos(np.clip((t - d + r) / r, 0, 1) * np.pi / 2) ** 2
def space(): return np.zeros((N + int(TAIL * SR), 2))
def loop(y): z = y[:N].copy(); k = y[N:N + int(TAIL * SR)]; z[:len(k)] += k; return z
def calm(_):
    y = space(); g = np.random.default_rng(3)
    for i, (b, C) in enumerate(CH):
        d = 2 * bar + 1.6; at = i * 2 * bar; e = swell(d, 1.5, 1.6)
        for j, m in enumerate(C):
            for s in (-1, 1): v = saw(HZ(m), d, s * .0022, g.random()); v = move(v, lambda u, k=j: 380 + 90 * k + 420 * np.sin(np.pi * u) ** 2); put(y, v * e, at, .052, s * .7)
        t = T(d); put(y, (np.sin(2 * np.pi * HZ(b) * t) + .35 * np.sin(2 * np.pi * HZ(b + 12) * t)) * e, at, .10)
    # The old clock of the ring: a few soft plucks that answer each other.
    M = [(0, 74), (1.5, 69), (3, 65), (8, 72), (9.5, 69), (11, 62), (16, 70), (17.5, 69), (19, 67), (24, 69), (27, 64), (32, 74), (33.5, 77), (35, 76), (40, 72), (43, 69), (48, 67), (49.5, 70), (51, 75), (56, 73), (59, 69)]
    p = space()
    for at, m in M:
        t = T(2.4); hz = HZ(m); v = (np.sin(2 * np.pi * hz * t) + .28 * np.sin(2 * np.pi * 2.003 * hz * t) * np.exp(-t / .3) + .08 * np.sin(2 * np.pi * 3.98 * hz * t) * np.exp(-t / .09)) * np.minimum(1, t / .006) * np.exp(-t / .62)
        for k in range(4): put(p, v, at * B + k * B * .75, .16 * .52 ** k, (.45, -.5, .6, -.3)[k])
    return loop(hall(y + p, 3.2, 2400, .55, .02)[:len(y)])
def pulse(_):
    y = space()
    for i, (b, C) in enumerate(CH):
        for q in range(16):
            acc = (1, .55, .75, .5)[q % 4]; m = b + (12 if q % 8 in (3, 6) else 0); v = saw(HZ(m), .26) + .5 * saw(HZ(m), .26, .004); v = move(v, lambda u, a=acc: 220 + 1100 * a * np.exp(-u * 5)) * np.minimum(1, T(.26) / .003) * np.exp(-T(.26) / .10); put(y, v, i * 2 * bar + q * B / 2, .17 * acc, 0)
        for q in range(32):
            if q % 8 in (1, 4, 6): continue
            m = C[(q * 3) % 5] + 12; v = saw(HZ(m), .2, .003); v = flt(v, 900 + 500 * np.sin(q * .39)) * np.minimum(1, T(.2) / .004) * np.exp(-T(.2) / .05); put(y, v, i * 2 * bar + q * B / 4, .055, .55 * (-1) ** q)
    return loop(hall(y, 1.4, 2200, .22, .01)[:len(y)])
def drums(_):
    y = space(); g = np.random.default_rng(8)
    def big(at, v=1, a=130, lo=46): n = np.zeros(int(.9 * SR)); put(n, thump(.9, a, lo, .2), 0, 1.5); put(n, flt(noise(.12), 900) * np.exp(-T(.12) / .02), 0, .6); put(y, np.tanh(n * 1.3), at * B, .42 * v, g.uniform(-.15, .15))
    def tom(at, v=1, a=190, pan=0): n = thump(.5, a, a * .5, .1) + .4 * np.pad(flt(noise(.06), 1500) * np.exp(-T(.06) / .012), (0, int(.5 * SR) - int(.06 * SR))); put(y, np.tanh(n * 1.2), at * B, .26 * v, pan)
    def snap(at, v=1): put(y, flt(noise(.25), (320, 2600), 'band') * np.exp(-T(.25) / .045) + .7 * thump(.25, 230, 150, .04), at * B, .30 * v)
    def tick(at, v=1, pan=0): put(y, flt(noise(.04), (900, 4200), 'band') * np.exp(-T(.04) / .008), at * B, .16 * v, pan)
    for b in range(BARS):
        o = b * 4; big(o); big(o + 2.5, .75); snap(o + 1); snap(o + 3)
        if b % 2: big(o + 1.75, .55)
        for q in range(16): tick(o + q / 4, (1, .35, .6, .35)[q % 4] * g.uniform(.8, 1), .4 * (-1) ** q)
        if b % 4 == 3: [tom(o + 2 + k * .25, .6 + .06 * k, 230 - 14 * k, -.6 + .17 * k) for k in range(8)]
        elif b % 2: tom(o + 3.5, .7, 170, -.4); tom(o + 3.75, .8, 140, .4)
    return loop(hall(y, 1.1, 2200, .2, .01)[:len(y)])
def boss(_):
    y = space()
    for i, (b, C) in enumerate(CH):
        for k, (at, d) in enumerate(((0, 2.6), (3, .9), (4, 2.6), (7, .9))):
            for m in (b, b + 7, b + 12, C[2 if k < 2 else 3]):
                L = d * B + .3; v = sum(saw(HZ(m), L, s, .3) for s in (-.003, .003)); v = move(np.tanh(v), lambda u, dd=d: 180 + 1500 * np.sin(np.pi * min(1, u * 1.05)) ** (1.2 if dd > 1 else .6)) * swell(L, .10 if d > 1 else .03, .3); put(y, v, (i * 8 + at) * B, .060, (-.5, 0, .5, .2)[(b, b + 7, b + 12).index(m) if m in (b, b + 7, b + 12) else 3])
        for q in range(16):  # low strings sawing under it
            v = move(saw(HZ(b + 12 + (1 if q % 8 == 7 else 0)), .3, .002), lambda u: 700 * (1 - u) + 200) * swell(.3, .02, .16); put(y, v, (i * 8 + q / 2) * B, .11 * (1 if q % 4 == 0 else .7), .3 * (-1) ** q)
    return loop(hall(y, 2.0, 1900, .35, .015)[:len(y)])
if __name__ == '__main__':
    J = [calm, pulse, drums, boss]
    with Pool(4) as p: done = [r.get() for r in [p.apply_async(j, (0,)) for j in J]]
    for j, y in zip(J, done): r = np.sqrt((y ** 2).mean()); print(j.__name__, 'rms', round(float(r), 3), 'peak', round(float(abs(y).max()), 2)); y = y * ({'calm': .11, 'pulse': .085, 'drums': .10, 'boss': .11}[j.__name__] / r); y = np.tanh(y * 1.15) / 1.15; save(j.__name__, y, float(abs(y).max()), 96, keep=True)
    report(); pack(sys.argv[1])
