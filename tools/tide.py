"""The drowned harbour of the Held Tide: houses, boats, a crane, the bell tower that never landed. Base at y=0, fronts look towards +z.  python3 tools/tide.py [names]"""
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
from level import ring, solid, face, jag
WOOD = GRIP; R = random.Random(11)
def slab(pts, y0, y1, mat, b=0.04, grow=1.0, at=(0, 0)):
    """An outline seen from above, as (x, z) points, from y0 to y1. grow: how much wider the top is."""
    n = len(pts); v = [(at[0] + x, y0, at[1] + z) for x, z in pts] + [(at[0] + x * grow, y1, at[1] + z * grow) for x, z in pts]; return obj(v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, b)
def vault(w, d, y, rise, mat, t=0.22, n=12, z=0.0):
    a = [math.pi * i / n for i in range(n + 1)]; out = [(-math.cos(q) * w / 2, y + math.sin(q) * rise) for q in a]; inn = [(-math.cos(q) * (w / 2 - t), y + math.sin(q) * (rise - t)) for q in a]; return face(out + inn[::-1], d, mat, 0.02, z)
def fan(w, y, rise, mat, d=0.2, z=0.0, n=12, b=0.02): return face([(-math.cos(math.pi * i / n) * w / 2, y + math.sin(math.pi * i / n) * rise) for i in range(n + 1)], d, mat, b, z)
def window(x, y, z, w=1.0, h=1.6, lit=False, arch=True, turn=0):
    o = [box((x, y, z - 0.04), (w, h, 0.10), GLOW if lit else DARK, 0.01, 1), box((x, y - h / 2 - 0.08, z + 0.08), (w + 0.45, 0.16, 0.42), SHELL, 0.04), [box((x + q * (w / 2 + 0.09), y, z + 0.05), (0.18, h + 0.1, 0.24), SHELL, 0.03) for q in (1, -1)], box((x, y, z + 0.05), (0.06, h, 0.10), BRASS, 0.01, 1), box((x, y + 0.1, z + 0.05), (w, 0.06, 0.10), BRASS, 0.01, 1)]
    if arch: o += [moved(fan(w + 0.42, y + h / 2, 0.52, SHELL, 0.26, z + 0.05), (x, 0, 0)), moved(fan(w - 0.05, y + h / 2, 0.34, GLOW if lit else DARK, 0.30, z + 0.05), (x, 0, 0))]
    else: o += [box((x, y + h / 2 + 0.1, z + 0.08), (w + 0.5, 0.2, 0.34), SHELL, 0.04)]
    return [turned(q, 'y', turn, (0, 0, 0)) for q in flat(o)] if turn else o
def shutters(x, y, z, w, h, open_=70):
    return [turned(box((x + q * (w / 2 + 0.28), y, z + 0.18), (0.55, h, 0.07), TRIM, 0.02), 'y', q * open_ * -0.25, (x + q * w / 2, y, z + 0.18)) for q in (1, -1)]
def door(x, z, w=1.5, h=2.5, ajar=0):
    leaf = turned(box((x, 0.55 + h / 2, z), (w - 0.1, h, 0.12), TRIM, 0.03), 'y', ajar, (x - w / 2, 0, z)); return [box((x, 0.5 + h / 2, z - 0.10), (w, h, 0.10), DARK, 0.01, 1), leaf, [box((x + q * (w / 2 + 0.16), 0.5 + h / 2, z + 0.06), (0.32, h + 0.2, 0.42), SHELL, 0.05) for q in (1, -1)], moved(fan(w + 0.70, 0.5 + h, 0.95, SHELL, 0.44, z + 0.06), (x, 0, 0)), moved(fan(w - 0.05, 0.5 + h, 0.62, GLOW, 0.48, z + 0.06), (x, 0, 0)), box((x, 0.22, z + 0.65), (w + 1.1, 0.44, 1.2), SHELL, 0.06), box((x, 0.10, z + 1.15), (w + 1.5, 0.24, 1.2), SHELL, 0.05)]
def corners(w, d, y0, y1, t=0.46): return [box((x * (w / 2 - 0.06), (y0 + y1) / 2, z * (d / 2 - 0.06)), (t, y1 - y0, t), SHELL, 0.06) for x in (1, -1) for z in (1, -1)]
def pipes(x, z, h): return [rod((x, 0.2, z), (x, h, z), 0.09, BRASS, 8), [ring(0.03, 0.14, y, y + 0.12, DARK, 8, 0.01, (x, z)) for y in (1.1, 2.9, 4.6) if y < h]]

def house():
    o = [box((0, 0.2, 0), (8.2, 1.5, 7.2), SHELL, 0.10), box((0, 3.4, 0), (7.6, 5.4, 6.6), SHELL, 0.07), corners(7.6, 6.6, 0.9, 6.3), box((0, 3.42, 0), (7.9, 0.16, 6.9), BRASS, 0.04), box((0, 6.18, 0), (8.2, 0.34, 7.2), SHELL, 0.08)]
    o += [vault(8.0, 6.9, 6.3, 2.5, STEEL, 0.25), [vault(8.24, 0.22, 6.3, 2.62, BRASS, 0.3, 12, z) for z in (-3.3, -1.1, 1.1, 3.3)], fan(7.4, 6.3, 2.2, SHELL, 0.24, 3.05), fan(7.4, 6.3, 2.2, SHELL, 0.24, -3.05), ring(0.2, 0.62, 0, 0.1, BRASS, 16)[0:0] if False else []]
    o += door(-1.9, 3.35, 1.5, 2.3, 24); o += window(1.7, 2.0, 3.32, 1.5, 1.5, False); o += shutters(1.7, 2.0, 3.32, 1.5, 1.5)
    o += window(-1.9, 4.75, 3.32, 1.0, 1.35, True); o += window(1.7, 4.75, 3.32, 1.0, 1.35); o += shutters(1.7, 4.75, 3.32, 1.0, 1.4)
    o += [box((-1.9, 3.75, 3.9), (2.5, 0.18, 1.3), SHELL, 0.05), [rod((-1.9 + x, 3.8, 4.45), (-1.9 + x, 4.65, 4.45), 0.035, BRASS, 6) for x in (-1.15, -.75, -.38, 0, .38, .75, 1.15)], box((-1.9, 4.68, 4.45), (2.5, 0.09, 0.12), BRASS, 0.02)]
    for t in (90, -90): o += window(-1.2, 2.2, 3.82, 0.9, 1.4, False, False, t); o += window(1.4, 4.7, 3.82, 0.9, 1.3, t > 0, False, t)
    o += pipes(3.95, 2.2, 6.0); o += [solid([(0, 7.4), (0.42, 7.4), (0.42, 9.4), (0.55, 9.5), (0.55, 9.75), (0, 9.75)], SHELL, 8, (2.3, -1.6)), ring(0.1, 0.62, 9.0, 9.15, BRASS, 8, 0.02, (2.3, -1.6)), rod((-2.4, 8.2, 1.2), (-2.4, 10.6, 1.2), 0.05, BRASS, 6), rod((-2.9, 10.0, 1.2), (-1.9, 10.3, 1.2), 0.035, BRASS, 6)]; return o
def tall():
    o = [box((0, 0.2, 0), (6.4, 1.6, 6.4), SHELL, 0.12)]; y = 0.9
    for k, (w, h) in enumerate(((5.7, 3.5), (5.3, 3.3), (4.9, 3.1))):
        o += [box((0, y + h / 2, 0), (w, h, w), SHELL, 0.07), corners(w, w, y, y + h, 0.42), box((0, y + h, 0), (w + 0.55, 0.24, w + 0.55), SHELL, 0.07), box((0, y + h - 0.2, 0), (w + 0.2, 0.10, w + 0.2), BRASS, 0.03)]
        for t in (0, 90, 180, -90):
            if k == 0 and t == 0: continue
            o += window(R.choice((-0.9, 0.9)) if k < 2 else 0, y + h * 0.52, w / 2 - 0.02, 0.95, 1.5, R.random() < 0.3, k != 1, t)
        y += h
    o += door(0, 2.9, 1.5, 2.2, 0); a = 4.0; o += [box((0, y + 0.3, 0), (a, 0.5, a), DARK, 0.04), [solid([(0, y + .4), (0.16, y + .4), (0.13, y + 2.3), (0, y + 2.3)], SHELL, 8, (x * 1.45, z * 1.45)) for x in (1, -1) for z in (1, -1)], ring(0.05, 0.75, y + 0.6, y + 1.9, GLOW, 8, 0.1), ring(0.6, 0.86, y + 0.55, y + 0.68, BRASS, 8, 0.02), ring(0.6, 0.86, y + 1.85, y + 1.98, BRASS, 8, 0.02), box((0, y + 2.4, 0), (a - 0.2, 0.3, a - 0.2), SHELL, 0.06), solid([(0, y + 2.5), (1.75, y + 2.5), (1.62, y + 3.2), (1.1, y + 3.9), (0.35, y + 4.4), (0.12, y + 5.4), (0, y + 5.9)], STEEL, 12)]; return o
def shed():
    o = []
    for q in (1, -1): o += [box((q * 4.8, 1.9, 0), (0.42, 4.6, 8.0), SHELL, 0.06), [box((q * 4.8, 2.1, z), (0.70, 4.6, 0.5), SHELL, 0.06) for z in (-3.7, -1.2, 1.3, 3.8)], box((q * 4.8, 4.35, 0), (0.8, 0.24, 8.4), BRASS, 0.04)]
    o += [box((0, 1.9, -3.8), (9.6, 4.6, 0.42), SHELL, 0.06), fan(9.4, 4.2, 2.4, SHELL, 0.4, -3.8), vault(10.0, 8.4, 4.35, 2.7, STEEL, 0.2), [vault(9.7, 0.3, 4.3, 2.58, WOOD, 0.36, 12, z) for z in (-1.8, 0.3, 2.4)], [vault(10.24, 0.26, 4.35, 2.84, BRASS, 0.34, 12, z) for z in (-4.1, 4.1)], [rod((-4.6, 4.45, z), (4.6, 4.45, z), 0.09, WOOD, 7) for z in (-1.8, 0.3, 2.4)]]
    o += [box((-3.6, 0.85, -2.4), (1.4, 0.12, 2.2), WOOD, 0.03), [box((-3.6 + x, 0.4, -2.4 + z), (0.12, 0.9, 0.12), WOOD, 0.02) for x in (-.55, .55) for z in (-.95, .95)], [solid([(0, 0), (0.36, 0), (0.44, 0.45), (0.36, 0.95), (0, 0.95)], WOOD, 12, p) for p in ((3.7, -3.0), (3.1, -2.4))], [ring(0.3, 0.42, y, y + 0.06, BRASS, 12, 0.01, p) for p in ((3.7, -3.0), (3.1, -2.4)) for y in (0.2, 0.7)], [rod((x, 4.4, 0.3), (x, 4.4 - l, 0.3), 0.02, DARK, 5) for x, l in ((-1.5, 1.1), (1.2, 1.5))], box((1.2, 2.7, 0.3), (0.3, 0.42, 0.3), GLOW, 0.05), box((1.2, 2.95, 0.3), (0.4, 0.1, 0.4), BRASS, 0.02)]; return o
def pier():
    o = [box((0, 1.10, -2.7 + i * 0.6), (4.0 + R.uniform(-.12, .16), 0.14, 0.54), WOOD, 0.02) for i in range(10)]; o += [box((q * 1.5, 0.93, 0), (0.24, 0.24, 6.0), WOOD, 0.03) for q in (1, -1)]
    for z in (-2.6, 2.6):
        for q in (1, -1): h = 1.9 + R.uniform(-.2, .35); o += [solid([(0, -2.2), (0.17, -2.2), (0.15, h), (0, h + 0.05)], WOOD, 8, (q * 1.95, z)), ring(0.05, 0.20, h - 0.25, h - 0.12, BRASS, 8, 0.01, (q * 1.95, z))]
    return o
def barge():
    L = [(-2.1, 6.2), (2.1, 6.2), (2.3, 3.5), (2.3, -3.5), (1.7, -5.9), (0.0, -7.4), (-1.7, -5.9), (-2.3, -3.5), (-2.3, 3.5)]; k = lambda s: [(x * s, z * s) for x, z in L]
    o = [slab(k(0.80), -0.9, 0.0, DARK, 0.06, 1.2), slab(k(0.96), 0.0, 0.80, TRIM, 0.05, 1.03), slab(k(0.93), 0.80, 0.96, WOOD, 0.02)]; n = len(L)
    for i in range(n): a, b = L[i], L[(i + 1) % n]; o += [rod((a[0], 1.36, a[1]), (b[0], 1.36, b[1]), 0.09, SHELL, 7), rod((a[0], 0.85, a[1]), (a[0], 1.36, a[1]), 0.07, SHELL, 7), face([(-.5, 0), (.5, 0), (.5, .42), (-.5, .42)], 0.08, TRIM, 0.01)] if False else [rod((a[0], 1.36, a[1]), (b[0], 1.36, b[1]), 0.09, SHELL, 7), rod((a[0], 0.85, a[1]), (a[0], 1.36, a[1]), 0.07, SHELL, 7), rod((a[0] * .99, 0.98, a[1] * .99), (b[0] * .99, 0.98, b[1] * .99), 0.13, SHELL, 7)]
    o += [box((0, 1.95, 4.2), (2.9, 2.1, 2.9), SHELL, 0.12), box((0, 3.08, 4.2), (3.4, 0.2, 3.4), STEEL, 0.06), box((0, 2.35, 2.72), (2.3, 0.7, 0.08), DARK, 0.02), [box((q * 1.47, 2.35, 4.2), (0.08, 0.7, 1.9), DARK, 0.02) for q in (1, -1)], box((0, 1.0, 4.2), (3.0, 0.12, 3.0), BRASS, 0.03), solid([(0, 3.1), (0.28, 3.1), (0.24, 4.5), (0.34, 4.55), (0.34, 4.8), (0, 4.8)], TRIM, 10, (0.7, 4.9)), rod((-0.8, 3.1, 3.6), (-0.8, 6.4, 3.6), 0.06, BRASS, 7), rod((-0.8, 5.6, 3.6), (0.3, 5.2, 3.2), 0.03, BRASS, 5), box((-0.8, 6.45, 3.6), (0.22, 0.26, 0.22), GLOW, 0.04)]
    o += [box((0, 1.12, -1.0), (2.3, 0.4, 3.0), DARK, 0.05), box((0, 1.36, -1.0), (2.0, 0.1, 2.7), WOOD, 0.02), solid([(0, 0.95), (0.2, 0.95), (0.2, 1.35), (0.3, 1.4), (0.3, 1.5), (0, 1.5)], BRASS, 10, (0, -5.2)), [solid([(0, 0.95), (0.33, 0.95), (0.40, 1.3), (0.33, 1.7), (0, 1.7)], WOOD, 12, (x, 1.7)) for x in (-1.4, 1.5)]]; return o
def crane():
    o = []
    for x in (1, -1):
        for z in (1, -1): o += [box((x * 3.0, 0.3, z * 2.2), (1.1, 0.8, 1.1), SHELL, 0.08), rod((x * 3.0, 0.6, z * 2.2), (x * 1.7, 11.0, z * 1.2), 0.26, DARK, 8), ring(0.1, 0.42, 1.0, 1.25, BRASS, 8, 0.03, (x * 2.95, z * 2.16))]
    for y, a, b in ((3.6, 2.62, 1.92), (7.2, 2.17, 1.55)): o += [rod((-a, y, b), (a, y, b), 0.13, DARK, 7), rod((-a, y, -b), (a, y, -b), 0.13, DARK, 7), rod((a, y, -b), (a, y, b), 0.13, DARK, 7), rod((-a, y, -b), (-a, y, b), 0.13, DARK, 7)]
    for s in (1, -1): o += [rod((-2.62, 3.6, s * 1.92), (2.17, 7.2, s * 1.55), 0.06, BRASS, 6), rod((2.62, 3.6, s * 1.92), (-2.17, 7.2, s * 1.55), 0.06, BRASS, 6), rod((s * 2.62, 3.6, -1.92), (s * 2.17, 7.2, 1.55), 0.06, BRASS, 6)]
    o += [box((0, 11.2, 0), (4.4, 0.6, 3.4), SHELL, 0.1), box((0, 12.7, 0.4), (2.8, 2.4, 3.0), SHELL, 0.14), box((0, 12.9, -1.16), (2.1, 1.1, 0.1), DARK, 0.03), box((0, 14.0, 0.4), (3.2, 0.24, 3.4), STEEL, 0.06), box((0, 12.2, 2.6), (2.6, 2.0, 1.4), DARK, 0.1), box((0, 12.2, 3.36), (2.0, 1.3, 0.2), TRIM, 0.05)]
    tip = (0, 18.5, -13.0); foot = (0, 12.4, -1.4)
    for dx, dy in ((0.6, 0.0), (-0.6, 0.0), (0, 0.95)): o += [rod((dx, foot[1] + dy, foot[2]), (dx * 0.35, tip[1] + dy * 0.35, tip[2]), 0.11, TRIM, 7)]
    for i in range(12): t = i / 12; u = (i + 1) / 12; p = lambda q, dx, dy: (dx * (1 - .65 * q), foot[1] + (tip[1] - foot[1]) * q + dy * (1 - .65 * q), foot[2] + (tip[2] - foot[2]) * q); o += [rod(p(t, .6, 0), p(u, -.6, 0), 0.045, TRIM, 5), rod(p(t, .6, 0), p(u, 0, .95), 0.045, TRIM, 5), rod(p(t, -.6, 0), p(u, 0, .95), 0.045, TRIM, 5)]
    # The load has been swinging for two hundred years.
    hook = (1.7, 9.4, -14.6); o += [rod((0, 14.2, 1.2), tip, 0.035, BRASS, 5), rod(tip, hook, 0.035, BRASS, 5), [rod(hook, (hook[0] + x, hook[1] - 1.5, hook[2] + z), 0.025, BRASS, 5) for x in (.9, -.9) for z in (.9, -.9)], turned(box((hook[0], hook[1] - 2.4, hook[2]), (2.2, 1.8, 2.2), WOOD, 0.05), 'z', 9, hook), turned(box((hook[0], hook[1] - 2.4, hook[2]), (2.3, 0.14, 2.3), BRASS, 0.03), 'z', 9, hook), solid([(0, 18.2), (0.4, 18.2), (0.4, 18.7), (0, 18.7)], BRASS, 12, (0, -13.0))]; return o
def lock():
    o = [box((0, 2.3, 0), (9.0, 5.4, 0.34), DARK, 0.04), [box((-4.4 + i * 1.26, 2.3, 0), (0.26, 5.4, 0.72), TRIM, 0.04) for i in range(8)], [box((0, y, 0), (9.0, 0.24, 0.80), TRIM, 0.04) for y in (0.3, 1.9, 3.5, 4.9)], box((0, 5.1, 0), (9.2, 0.16, 1.3), WOOD, 0.03), [rod((x, 5.1, s * 0.6), (x, 6.0, s * 0.6), 0.035, BRASS, 6) for x in (-4.4, -2.2, 0, 2.2, 4.4) for s in (1, -1)], [rod((-4.4, 6.0, s * 0.6), (4.4, 6.0, s * 0.6), 0.04, BRASS, 6) for s in (1, -1)]]
    o += [tube([(0.62, -0.05), (0.72, -0.05), (0.72, 0.05), (0.62, 0.05), (0.62, -0.05)], BRASS, (2.9, 2.7), 20), [rod((2.9, 2.7, 0.5), (2.9 + math.cos(a) * 0.66, 2.7 + math.sin(a) * 0.66, 0.5), 0.03, BRASS, 5) for a in (0, 1.05, 2.1, 3.14, 4.2, 5.2)]]; o[-1] = o[-1]; o[-2] = moved(o[-2], (0, 0, 0.5)); o += [box((q * 4.9, 2.6, 0), (0.9, 6.2, 1.5), SHELL, 0.1) for q in (1, -1)] + [box((q * 4.9, 4.4, 0.77), (0.24, 1.8, 0.05), GLOW, 0.01, 1) for q in (1, -1)]; return o
def bellbase():
    o = [solid([(0, -0.6), (4.3, -0.6), (4.3, 0.5), (4.0, 0.7), (0, 0.7)], SHELL, 8), ring(2.6, 3.62, 0.7, 0.95, BRASS, 8)]; r = random.Random(3)
    for i in range(16):
        a = 22.5 * i; h = 1.5 + 2.1 * (0.5 + 0.5 * math.sin(i * 0.9)) + r.uniform(-.4, .5)
        if i in (4, 5): h = 0.5
        o += [turned(box((0, 0.8 + h / 2, 3.2), (1.24, h, 0.55), SHELL, 0.06), 'y', a, (0, 0, 0)), turned(box((r.uniform(-.2, .2), 0.7 + h * 0.45, 2.8), (1.0, h * 0.9, 0.4), DARK, 0.03), 'y', a, (0, 0, 0))]
    return o
def bell():
    """The upper part of the tower. Its foot is at y=0; the land hangs it in the air, tilted."""
    r = random.Random(8); o = []; W = 3.35
    for k in range(4):
        y = 0.6 + k * 3.4; w = W - k * 0.12
        for i in range(8):
            h = 3.3 if k else 3.3 - r.uniform(0, 1.5); o.append(turned(box((0, y + 3.3 - h / 2, w * 0.985), (w * 0.79, h, 0.46), SHELL, 0.06), 'y', 45 * i, (0, 0, 0)))
            if (i + k) % 3 == 0 and k: o += window(0, y + 1.7, w * 0.985 + 0.23, 0.8, 1.5, r.random() < 0.4, True, 45 * i)
            o.append(turned(box((0, y + 1.65, w * 1.05), (0.34, 3.4, 0.34), SHELL, 0.05), 'y', 45 * i + 22.5, (0, 0, 0)))
        o.append(ring(1.5, w * 1.10, y + 3.28, y + 3.5, BRASS, 8, 0.05)); o.append(ring(1.6, w * 0.92, y + 0.1, y + 3.2, DARK, 8, 0.05))
    y = 14.4; o += [solid([(0, y - .1), (3.7, y - .1), (3.9, y + .15), (3.7, y + .4), (0, y + .4)], SHELL, 8)]
    for i in range(8): o += [turned(box((0, y + 2.4, 2.95), (0.62, 4.2, 0.62), SHELL, 0.07), 'y', 45 * i + 22.5, (0, 0, 0)), turned(fan(2.0, y + 3.7, 0.9, SHELL, 0.5, 2.85, 10), 'y', 45 * i, (0, 0, 0)) if False else turned(box((0, y + 4.35, 2.75), (2.1, 0.5, 0.5), SHELL, 0.06), 'y', 45 * i, (0, 0, 0)), turned(box((0, y + 0.95, 2.8), (1.9, 0.1, 0.12), BRASS, 0.02), 'y', 45 * i, (0, 0, 0))]
    b = [(0.0, 3.3), (0.35, 3.3), (0.62, 3.1), (0.8, 2.5), (0.95, 1.7), (1.35, 1.1), (1.42, 0.95), (1.3, 0.95), (0.85, 1.6), (0.0, 2.9)]; o += [turned(solid([(q, y + h) for q, h in b], BRASS, 24), 'x', 34, (0, y + 3.5, 0)), rod((-2.6, y + 3.6, 0), (2.6, y + 3.6, 0), 0.16, DARK, 8), turned(rod((0, y + 3.3, 0), (0, y + 0.8, 0), 0.07, DARK, 7), 'x', 12, (0, y + 3.5, 0)), turned(solid([(0, y + .55), (.2, y + .6), (.26, y + .8), (.2, y + 1.0), (0, y + 1.05)], DARK, 12), 'x', 12, (0, y + 3.5, 0))]
    o += [solid([(0, y + 4.5), (3.5, y + 4.5), (3.6, y + 4.8), (3.3, y + 5.0), (0, y + 5.0)], SHELL, 8), solid([(0, y + 5.0), (3.0, y + 5.0), (2.85, y + 6.2), (2.2, y + 7.4), (1.1, y + 8.4), (0.4, y + 8.9), (0.16, y + 11.0), (0, y + 12.0)], STEEL, 16), [turned(rod((0, y + 5.1, 3.02), (0, y + 8.5, 1.05), 0.08, BRASS, 6), 'y', 45 * i, (0, 0, 0)) for i in range(8)], ring(0.1, 0.5, y + 9.2, y + 9.4, BRASS, 10, 0.03)]
    o += [rod((math.sin(a) * 2.9, 1.2, math.cos(a) * 2.9), (math.sin(a) * 3.1 + r.uniform(-.5, .5), -r.uniform(0.3, 1.9), math.cos(a) * 3.0), 0.06, BRASS, 6) for a in [i * 0.55 for i in range(11)]]; return o
def lamp(): return [solid([(0, -0.3), (0.34, -0.3), (0.34, 0.25), (0.2, 0.4), (0, 0.4)], SHELL, 8), solid([(0, 0.4), (0.09, 0.4), (0.06, 3.6), (0, 3.6)], DARK, 10), ring(0.02, 0.13, 1.1, 1.22, BRASS, 8, 0.01), rod((0, 3.55, 0), (0, 3.9, 0.32), 0.05, DARK, 7), rod((0, 3.9, 0.32), (0, 3.85, 0.72), 0.05, DARK, 7), solid([(0, 3.80), (0.30, 3.74), (0.24, 3.92), (0.08, 4.02), (0, 4.02)], BRASS, 12, (0, 0.78)), solid([(0, 3.36), (0.12, 3.42), (0.19, 3.58), (0.17, 3.74), (0, 3.76)], GLOW, 12, (0, 0.78))]
def buoy(): return [solid([(0, -0.5), (0.5, -0.5), (0.95, 0.05), (0.95, 0.35), (0.6, 0.6), (0, 0.6)], TRIM, 14), ring(0.4, 1.02, 0.1, 0.26, SHELL, 14, 0.03), [rod((math.sin(a) * 0.5, 0.55, math.cos(a) * 0.5), (math.sin(a) * 0.18, 2.1, math.cos(a) * 0.18), 0.05, DARK, 6) for a in (0, 2.09, 4.19)], solid([(0, 2.05), (0.24, 2.05), (0.24, 2.15), (0, 2.15)], BRASS, 10), solid([(0, 2.15), (0.15, 2.15), (0.17, 2.4), (0.08, 2.56), (0, 2.58)], GLOW, 10)]
def cloth(w, d, y, drop, mat, seed, nx=14, nz=9):
    r = random.Random(seed); v = []; f = []; ph = r.uniform(0, 6)
    for s in (0, 1):
        for j in range(nz + 1):
            for i in range(nx + 1): u = i / nx - .5; t = j / nz; v.append((u * w, y - drop * t ** 1.6 - 0.16 * math.cos(u * 3.14) ** 2 * (1 - t) + 0.13 * math.sin(u * 13 + ph + t * 2) * t + (0.10 * math.sin(t * 7 + ph) * t) - s * 0.03, -d * .35 + d * t + 0.10 * math.sin(u * 9 + ph) * t))
    N = (nx + 1) * (nz + 1); q = lambda i, j, s: s * N + j * (nx + 1) + i
    for j in range(nz):
        for i in range(nx): f += [(q(i, j, 0), q(i + 1, j, 0), q(i + 1, j + 1, 0), q(i, j + 1, 0)), (q(i, j + 1, 1), q(i + 1, j + 1, 1), q(i + 1, j, 1), q(i, j, 1))]
    for j in range(nz): f += [(q(0, j, 0), q(0, j + 1, 0), q(0, j + 1, 1), q(0, j, 1)), (q(nx, j + 1, 0), q(nx, j, 0), q(nx, j, 1), q(nx, j + 1, 1))]
    for i in range(nx): f += [(q(i + 1, 0, 0), q(i, 0, 0), q(i, 0, 1), q(i + 1, 0, 1)), (q(i, nz, 0), q(i + 1, nz, 0), q(i + 1, nz, 1), q(i, nz, 1))]
    return obj(v, f, mat, 0)
def stall():
    o = [box((0, 0.98, 0), (3.1, 0.1, 1.0), WOOD, 0.02), box((0, 0.48, 0), (2.9, 0.95, 0.74), SHELL, 0.05), box((0, 0.62, 0.39), (2.4, 0.34, 0.05), TRIM, 0.02), [solid([(0, 0), (0.07, 0), (0.05, 2.75 if z < 0 else 2.35), (0, 2.75 if z < 0 else 2.35)], WOOD, 7, (x * 1.55, z)) for x in (1, -1) for z in (-0.75, 0.85)], rod((-1.6, 2.7, -0.75), (1.6, 2.7, -0.75), 0.05, WOOD, 6), rod((-1.6, 2.36, 0.85), (1.6, 2.36, 0.85), 0.05, WOOD, 6), cloth(3.5, 2.3, 2.82, 0.75, TRIM, 4)]
    o += [solid([(0, 1.03), (0.17, 1.03), (0.24, 1.2), (0.2, 1.36), (0.1, 1.42), (0.12, 1.5), (0, 1.5)], [BRASS, SHELL, STEEL][i % 3], 12, (x, z)) for i, (x, z) in enumerate(((-1.2, .1), (-0.75, -.15), (0.4, .12), (1.1, -.05)))] + [box((-0.2, 1.12, 0.05), (0.5, 0.18, 0.4), WOOD, 0.02), rod((-0.4, 2.62, 0.05), (-0.4, 2.1, 0.05), 0.012, BRASS, 5), box((-0.4, 1.98, 0.05), (0.18, 0.26, 0.18), GLOW, 0.04)]; return o
def beacon():
    o = [solid([(0, -0.5), (1.15, -0.5), (1.15, 0.22), (1.0, 0.34), (0, 0.34)], SHELL, 8), ring(0.3, 0.92, 0.34, 0.44, BRASS, 8), solid([(0, 0.4), (0.44, 0.4), (0.34, 1.7), (0.44, 1.85), (0, 1.85)], DARK, 8)]; o += [turned(face([(-0.10, 0.4), (0.10, 0.4), (0.10, 1.95), (-0.10, 1.95)], 0.55, SHELL, 0.04, 0.42), 'y', a, (0, 0, 0)) for a in (0, 90, 180, 270)]
    o += [ring(0.02, 0.40, 1.0, 1.06, GLOW, 8, 0.01), tube([(0.74, -0.07), (0.84, -0.07), (0.88, 0), (0.84, 0.07), (0.74, 0.07), (0.74, -0.07)], BRASS, (0, 2.75), 28), turned(tube([(0.60, -0.05), (0.68, -0.05), (0.70, 0), (0.68, 0.05), (0.60, 0.05), (0.60, -0.05)], SHELL, (0, 2.75), 28), 'y', 62, (0, 2.75, 0)), solid([(0, 2.42), (0.18, 2.47), (0.31, 2.62), (0.34, 2.75), (0.31, 2.88), (0.18, 3.03), (0, 3.08)], GLOW, 14), box((0, 1.9, 0), (0.5, 0.14, 0.5), BRASS, 0.03)]; return o
def tree(seed=6, leaves=1500):
    r = random.Random(seed); o = []; tips = []
    def grow(p, d, l, rad, k):
        d = d.normalized(); q = p + d * l; o.append(rod(p, q, rad, WOOD, 8 if k < 2 else 5, rad * 0.72))
        if k >= 3: tips.append((q, d)); 
        if k >= 5: return
        for i in range(2 if k else 3): a = Vector((r.uniform(-1, 1), r.uniform(-.25, .55), r.uniform(-1, 1))); grow(q, d * 0.9 + a * (0.62 + k * 0.05), l * r.uniform(0.66, 0.84), rad * 0.68, k + 1)
    grow(Vector((0, -0.3, 0)), Vector((0.12, 1, 0.05)), 1.75, 0.23, 0); v = []; f = []
    for i in range(leaves):
        t, d = r.choice(tips); c = t + Vector((r.gauss(0, .34), r.gauss(-.02, .22), r.gauss(0, .34))); a = Vector((r.uniform(-1, 1), r.uniform(-.7, .3), r.uniform(-1, 1))).normalized(); b = a.cross(Vector((r.uniform(-1, 1), 1, r.uniform(-1, 1)))).normalized(); n = a.cross(b); s = r.uniform(0.13, 0.24); j = len(v); v += [c - a * s, c + b * s * 0.55 + n * s * .12, c + a * s, c - b * s * 0.55 + n * s * .12, c - n * 0.012]; f += [(j, j + 1, j + 2), (j, j + 2, j + 3), (j + 1, j, j + 4), (j + 2, j + 1, j + 4), (j + 3, j + 2, j + 4), (j, j + 3, j + 4)]
    o.append(obj(v, f, TRIM, 0)); o += [ring(0.9, 1.5, -0.5, 0.36, SHELL, 10, 0.06)]; return o
def bollard(): return [solid([(0, -0.3), (0.36, -0.3), (0.36, 0.06), (0.21, 0.14), (0.2, 0.6), (0.34, 0.68), (0.34, 0.84), (0.2, 0.92), (0, 0.92)], DARK, 12), ring(0.05, 0.235, 0.2, 0.27, BRASS, 12, 0.01)]
def low(objs):
    """The same thing for far away: no rounded edges, nothing thin or small."""
    keep = []
    for o in flat(objs):
        d = sorted(o.dimensions); b = list(o['bevel']); b[0] = 0; o['bevel'] = b
        if d[2] > 0.8 and d[1] > 0.16: keep.append(o)
    return keep
def boat():
    """A rowing boat, for the ones the wave picked up."""
    L = [(-0.55, 1.7), (0.55, 1.7), (0.78, 0.6), (0.72, -0.8), (0.0, -2.2), (-0.72, -0.8), (-0.78, 0.6)]; k = lambda s: [(x * s, z * s) for x, z in L]; n = len(L); o = [slab(k(0.7), 0, 0.12, DARK, 0.02), slab(k(0.72), 0.12, 0.2, WOOD, 0)]
    for i in range(n):
        a, b = L[i], L[(i + 1) % n]; v = []
        for s, y in ((0.70, 0.02), (1.0, 0.62), (0.92, 0.62), (0.64, 0.10)): v += [(a[0] * s, y, a[1] * s), (b[0] * s, y, b[1] * s)]
        o += [obj(v, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0), (0, 2, 4, 6), (1, 7, 5, 3)], TRIM, 0), rod((a[0], 0.63, a[1]), (b[0], 0.63, b[1]), 0.05, SHELL, 6)]
    return o + [box((0, 0.42, z), (w, 0.06, 0.28), WOOD, 0.01) for z, w in ((0.9, 1.1), (-0.3, 1.2))] + [rod((-0.9, 0.7, 0.4), (0.4, 0.5, -1.6), 0.03, WOOD, 6), rod((0.9, 0.72, 0.5), (0.1, 0.5, -1.5), 0.03, WOOD, 6)]
PARTS = dict(house=house, tall=tall, housel=lambda: low(house()), talll=lambda: low(tall()), boat=boat, shed=shed, pier=pier, barge=barge, crane=crane, lock=lock, bellbase=bellbase, bell=bell, lamp=lamp, buoy=buoy, stall=stall, beacon=beacon, tree=tree, bollard=bollard)
if __name__ == '__main__':
    only = sys.argv[1:]; tmp = os.environ.get('PARTS_OUT')
    for n in only or PARTS:
        big = n in ('bell', 'crane', 'house', 'tall', 'housel', 'talll', 'shed'); reset(); o = join(PARTS[n](), 3.0 if big else 1.2 if n in ('barge', 'lock', 'bellbase') else 0.6 if n != 'tree' else 0); shade([o], 24, 2.0 if big else 1.2 if n != 'lamp' else 0.4); np.savez(os.path.join(tmp or '/tmp/tide', n + '.npz'), **arrays(o)); print(n, flush=True)
    if not only or 'pack' in only: pass
    P = Pack(); d = tmp or '/tmp/tide'
    if all(os.path.exists(os.path.join(d, n + '.npz')) for n in PARTS):
        for n in PARTS: P.add(n, dict(np.load(os.path.join(d, n + '.npz'))))
        P.save(os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'tide'))
