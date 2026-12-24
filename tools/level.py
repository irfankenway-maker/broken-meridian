"""What the ring people built, as pieces that stand on the land. White ceramic over dark works, brass seams, light that still runs. Base at y=0.  python3 tools/level.py"""
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
R = random.Random(5)
def ring(r0, r1, y0, y1, mat, n=8, c=0.05, at=(0, 0)): return tube([(r0, y0), (r1 - c, y0), (r1, y0 + c), (r1, y1 - c), (r1 - c, y1), (r0, y1), (r0, y0)], mat, at, n, axis='y', turn=0.5)
def solid(prof, mat, n=8, at=(0, 0)): return tube(prof, mat, at, n, axis='y', turn=0.5)
def jag(w, h0, amp, n, seed):
    r = random.Random(seed); return [(-w / 2 + w * i / n, h0 + r.uniform(-amp, amp) + (0.25 * amp if i % 2 else 0)) for i in range(n + 1)]
def face(pts, d, mat, b=0.03, z=0.0): return obj([(x, y, z + s * d / 2) for s in (-1, 1) for x, y in pts], [tuple(range(len(pts))), tuple(range(2 * len(pts) - 1, len(pts) - 1, -1))] + [(i, (i + 1) % len(pts), (i + 1) % len(pts) + len(pts), i + len(pts)) for i in range(len(pts))], mat, b)
def bars(w, y0, hs, z, seed): r = random.Random(seed); return [rod((x + r.uniform(-.02, .02), y0, z + r.uniform(-.08, .08)), (x + r.uniform(-.25, .25), y0 + h, z + r.uniform(-.2, .2)), 0.028, BRASS, 7) for x, h in hs]

def pillar():
    fl = [turned(box((0, 4.9, -0.70), (0.34, 7.0, 0.16), SHELL, 0.05), 'y', a, (0, 0, 0)) for a in range(0, 360, 45)]
    return [solid([(0.0, -0.6), (1.02, -0.6), (1.02, 0.45), (0.9, 0.62), (0.72, 0.8), (0.0, 0.8)], SHELL), ring(0.3, 0.80, 0.84, 0.98, BRASS), solid([(0.0, 0.7), (0.60, 0.7), (0.56, 8.5), (0.0, 8.5)], DARK), fl, ring(0.3, 0.665, 3.0, 3.07, GLOW), ring(0.3, 0.665, 6.4, 6.47, GLOW), ring(0.3, 0.86, 4.55, 4.8, SHELL), ring(0.3, 0.80, 8.35, 8.5, BRASS), solid([(0.0, 8.5), (0.74, 8.5), (0.98, 8.8), (1.06, 9.2), (0.9, 9.3), (0.0, 9.3)], SHELL)]
def stump():
    o = solid([(0.0, 0.7), (0.60, 0.7), (0.58, 2.6), (0.0, 2.6)], DARK); fl = []
    for i, a in enumerate(range(0, 360, 45)): h = 1.0 + R.uniform(0.2, 1.7); fl.append(turned(face([(-0.17, 0.85), (0.17, 0.85), (0.17, h + R.uniform(0, .3)), (0.02, h + R.uniform(0.0, .35)), (-0.17, h)], 0.16, SHELL, 0.03, -0.70), 'y', a, (0, 0, 0)))
    top = cut(o, *[turned(box((R.uniform(-.4, .4), 2.75, R.uniform(-.4, .4)), (1.1, 0.8, 1.1), DARK, 0), 'z', R.uniform(-35, 35), (0, 2.4, 0)) for _ in range(3)])
    return [solid([(0.0, -0.6), (1.02, -0.6), (1.02, 0.45), (0.9, 0.62), (0.72, 0.8), (0.0, 0.8)], SHELL), ring(0.3, 0.80, 0.84, 0.98, BRASS), top, fl, bars(0, 1.8, [(-.2, .9), (.1, 1.1), (.28, .75), (-.05, .6)], 0, 3), solid([(0.0, 1.7), (0.17, 1.7), (0.17, 2.3), (0.0, 2.32)], GLOW)]
def wall(w=6.0, h=3.6, seed=2, n=9):
    top = jag(w, h - 0.35, 0.42, n, seed); pts = [(-w / 2, -0.6), (w / 2, -0.6)] + top[::-1]; core = [(-w / 2 + 0.12, -0.6), (w / 2 - 0.12, -0.6)] + [(x * 0.96, y + R.uniform(-0.02, 0.22)) for x, y in top[::-1]]; out = [face(core, 0.40, DARK, 0.02)]
    k = max(2, round(w / 1.55)); step = w / k
    for s in (-1, 1):
        for i in range(k):
            x0, x1 = -w / 2 + i * step + 0.025, -w / 2 + (i + 1) * step - 0.025; ys = lambda x: float(np.interp(x, [p[0] for p in top], [p[1] for p in top])); m = 0.0
            rows = [(-0.6, 0.62), (0.68, 1.95), (2.0, 9)] if h > 2 else [(-0.6, 9)]
            for a, b in rows:
                t0, t1, tm = ys(x0), ys(x1), ys((x0 + x1) / 2); t = min(b, min(t0, t1, tm))
                if t - a < 0.25 or (b > 1 and R.random() < 0.10 and h > 2): continue
                q = [(x0, a), (x1, a), (x1, min(b, t1)), ((x0 + x1) / 2, min(b, tm)), (x0, min(b, t0))]; out.append(face(q, 0.14, SHELL, 0.03, s * 0.27))
    out += [box((0, 0.65, 0), (w - 0.1, 0.05, 0.60), GLOW if h > 2 else BRASS, 0.008, 1)]; out += bars(0, h - 0.7, [(x, R.uniform(.45, 1.0)) for x in np.linspace(-w * .42, w * .42, max(3, int(w)))], 0, seed); return out
def half(): return wall(3.2, 1.35, 7, 6) + [box((q * 1.52, 0.35, 0), (0.24, 1.5, 0.74), SHELL, 0.05) for q in (1, -1)]
def block(): return [box((0, 0.5, 0), (2.1, 1.3, 1.24), SHELL, 0.09, 3), box((0, 0.60, 0), (2.14, 0.14, 1.28), DARK, 0.02), box((0, 0.60, 0), (1.5, 0.05, 1.30), GLOW, 0.008, 1), [box((q * 0.78, 1.16, 0), (0.2, 0.06, 1.0), BRASS, 0.02) for q in (1, -1)], [box((q * 0.98, 0.5, w * 0.55), (0.2, 1.34, 0.2), TRIM, 0.04) for q in (1, -1) for w in (1, -1)]]
def crate(): return [box((0, 0.55, 0), (0.98, 1.0, 0.98), DARK, 0.05), [box((x * 0.46, 0.55, z * 0.46), (0.18, 1.1, 0.18), SHELL, 0.035) for x in (1, -1) for z in (1, -1)], [box((0, y, z * 0.47), (0.8, 0.14, 0.15), SHELL, 0.03) for y in (0.08, 1.02) for z in (1, -1)], [box((x * 0.47, y, 0), (0.15, 0.14, 0.8), SHELL, 0.03) for y in (0.08, 1.02) for x in (1, -1)], [box((0, 0.55, z * 0.5), (0.36, 0.10, 0.03), GLOW, 0.006, 1) for z in (1, -1)], [box((x * 0.5, 0.55, 0), (0.03, 0.10, 0.36), GLOW, 0.006, 1) for x in (1, -1)], box((0, 1.05, 0), (0.6, 0.06, 0.6), TRIM, 0.02)]
def plate():
    o = [box((0, 1.0, 0), (7.4, 3.2, 7.4), DARK, 0.05)]; n = 4; s = 8 / n
    for i in range(n):
        for j in range(n): o.append(box((-4 + s * (i + .5), 2.66, -4 + s * (j + .5)), (s - 0.05, 0.28, s - 0.05), SHELL, 0.05, 2))
    for a in range(4): o += [turned(box((x, 1.0, 3.78), (2.5, 2.4, 0.3), SHELL, 0.06, 2), 'y', 90 * a, (0, 0, 0)) for x in (-2.6, 0, 2.6)] + [turned(box((0, 2.36, 3.80), (7.7, 0.07, 0.3), GLOW, 0.01, 1), 'y', 90 * a, (0, 0, 0)), turned(box((3.86, 1.0, 3.86), (0.42, 3.2, 0.42), SHELL, 0.08, 2), 'y', 90 * a, (0, 0, 0))]
    return o
def ramp():
    o = [obj([(x, y, z) for x in (-1.6, 1.6) for y, z in ((-0.8, 3.0), (0.0, 3.0), (2.72, -3.0), (-0.8, -3.0))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], DARK, 0.02)]; n = 9; a = math.degrees(math.atan2(2.8, 6))
    for i in range(n): t = (i + .5) / n; o.append(turned(box((0, 2.8 * t - 0.09, 3 - 6 * t), (3.2, 0.18, 6.62 / n - 0.04), SHELL, 0.03), 'x', a, (0, 2.8 * t, 3 - 6 * t)))
    for q in (1, -1): o += [obj([(q * 1.62 + dx, y, z) for dx in (-0.12, 0.12) for y, z in ((-0.8, 3.0), (0.16, 3.0), (2.96, -3.0), (-0.8, -3.0))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], SHELL, 0.04), turned(box((q * 1.745, 1.4 - 0.12, 0), (0.03, 0.06, 6.4), GLOW, 0.006, 1), 'x', a, (0, 1.4 - 0.12, 0))]
    return o
def arch(span=4.3, h=7.0, w=1.6, d=1.6):
    o = []
    for q in (1, -1):
        o += [box((q * span, 0.1, 0), (w + 0.5, 1.6, d + 0.5), SHELL, 0.1), box((q * span, 3.6, 0), (w - 0.35, 7.0, d - 0.35), DARK, 0.04), box((q * span, 1.02, 0), (w + 0.1, 0.16, d + 0.1), BRASS, 0.03)]
        for k in range(3): o += [box((q * span + a, 2.1 + k * 1.95, b), (w * .62 if b else 0.3, 1.8, 0.3 if b else d * .62), SHELL, 0.06) for a, b in ((0, d / 2 - .08), (0, -d / 2 + .08), (w / 2 - .08, 0), (-w / 2 + .08, 0))]
        o += [box((q * (span - w / 2 + 0.04), 4.0, 0), (0.05, 5.4, 0.12), GLOW, 0.01, 1)]
    n = 9
    for i in range(n):
        a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; g = 0.015; a0 += g; a1 -= g
        if i == 6: continue
        q = [((span + r) * math.cos(a), h - 0.2 + (1.35 + r * .75) * math.sin(a)) for r, a in ((-0.85, a0), (-0.85, (a0 + a1) / 2), (-0.85, a1), (0.95, a1), (0.95, (a0 + a1) / 2), (0.95, a0))]; o.append(face(q, d * (0.95 if i % 2 else 1.1), SHELL, 0.07))
    q = [((span + r) * math.cos(a), h - 0.2 + (1.35 + r * .75) * math.sin(a)) for r, l in ((-0.55, range(0, 19)), (0.55, range(18, -1, -1))) for a in [math.pi * t / 18 for t in l]]; return o + [face(q, d * 0.6, DARK, 0.02)]
def gate():
    o = []; rr = 9.2; n = 26; cy = 7.4
    for i in range(n):
        if i in (3, 4, 9, 17): continue
        a = 2 * math.pi * i / n; o.append(turned(box((0, cy + rr, 0), (2.05, 1.5, 1.7 if i % 2 else 1.45), SHELL, 0.09), 'z', math.degrees(a), (0, cy, 0))); 
        if i % 2: o.append(turned(box((0, cy + rr - 0.02, 0), (0.5, 1.7, 1.86), BRASS, 0.04), 'z', math.degrees(a), (0, cy, 0)))
    for i in range(48):
        if 5 <= i <= 8 or i == 17: continue
        o.append(turned(box((0, cy + rr - 0.62, 0), (1.12, 0.34, 1.0), DARK, 0.02), 'z', 7.5 * i, (0, cy, 0))); o.append(turned(box((0, cy + rr - 0.80, 0), (0.95, 0.06, 0.16), GLOW, 0.01, 1), 'z', 7.5 * i, (0, cy, 0)))
    for q in (1, -1): o += [box((q * 8.1, 1.6, 0), (2.6, 4.6, 2.6), SHELL, 0.16), box((q * 8.1, 4.0, 0), (2.2, 0.3, 2.2), BRASS, 0.05), box((q * 8.1, 6.4, 0), (1.7, 5.0, 1.7), DARK, 0.06), [box((q * 8.1, 5.4 + k * 1.6, 0), (2.0, 1.4, 2.0), SHELL, 0.1) for k in range(3)]]
    return o
def rib():
    """A rib of the ring itself, thirty metres high, torn off at the top."""
    o = []; n = 12
    for i in range(n):
        a0, a1 = 0.02 + i * 0.105, 0.02 + (i + 1) * 0.105 - 0.008; f = lambda a, r: (0.0, 34 * math.sin(a) + r * math.sin(a), 24 - 24 * math.cos(a) - r * math.cos(a)); w = 2.4 - i * 0.07; v = []
        for a in (a0, a1):
            for r, x in ((-1.6, -w / 2), (-1.6, w / 2), (0.8, w / 2), (1.5, w / 4), (1.5, -w / 4), (0.8, -w / 2)): p = f(a, r); v.append((x, p[1], p[2]))
        o.append(obj(v, [tuple(range(6)), tuple(range(11, 5, -1))] + [(k, (k + 1) % 6, (k + 1) % 6 + 6, k + 6) for k in range(6)], SHELL, 0.12))
        if i % 2 == 0: p = f(a1, -1.68); o.append(turned(box((0, p[1], p[2]), (w * 1.12, 0.5, 0.7), BRASS, 0.06), 'x', -math.degrees(a1) + 90, (0, p[1], p[2])))
        p = f((a0 + a1) / 2, -1.62); o.append(turned(box((0, p[1], p[2]), (0.35, 2.6, 0.16), GLOW, 0.02, 1), 'x', 90 - math.degrees(a0 + a1) / 2 - 0, (0, p[1], p[2])))
    return o
def tower():
    o = [solid([(0, 0), (5.2, 0), (5.0, 10), (4.5, 26), (4.2, 44), (0, 44)], DARK, 12)]
    for k in range(9):
        y0 = 0.4 + k * 4.75
        for i in range(12):
            if R.random() < 0.14: continue
            r = 5.35 - k * 0.13; o.append(turned(box((0, y0 + 2.2, -r + 0.25), (2.5 - k * .05, 4.45, 0.5), SHELL, 0.1), 'y', 30 * i, (0, 0, 0)))
            if R.random() < 0.35: o.append(turned(box((R.uniform(-.5, .5), y0 + R.uniform(1, 3.4), -r), (0.7, 0.25, 0.1), GLOW, 0.02, 1), 'y', 30 * i, (0, 0, 0)))
        if k % 3 == 2: o.append(ring(3, 6.0 - k * 0.13, y0 + 4.45, y0 + 4.75, BRASS, 12, 0.08))
    o += [solid([(0, -1.5), (4.4, -1.0), (4.9, 0.0), (0, 0.2)], STEEL, 12), [rod((math.sin(a) * 3.2, 43.5, math.cos(a) * 3.2), (math.sin(a) * 3.6 + R.uniform(-1, 1), 44 + R.uniform(2, 7), math.cos(a) * 3.4), 0.16, BRASS, 7) for a in [i * 0.7 for i in range(9)]]]; return o
def shard():
    """A loose piece of building that hangs in the air."""
    q = [(-3.4, -1.6), (-1.2, -2.6), (1.8, -2.0), (3.6, -0.5), (2.9, 1.5), (0.8, 2.4), (-1.6, 1.9), (-3.0, 0.7)]; return [face(q, 1.0, DARK, 0.05), face([(x * .97, y * .97) for x, y in q[:4]] + [(0.2, 0.1), (-2.6, 0.0)], 0.35, SHELL, 0.06, 0.62), face([(0.4, 0.35), (3.0, 0.1), (2.7, 1.3), (0.8, 2.2), (-1.3, 1.7), (-1.9, 0.4)], 0.35, SHELL, 0.06, 0.62), face([(x * .95, y * .95) for x, y in q], 0.3, SHELL, 0.06, -0.62), [rod((x, y, 0), (x * 1.3 + R.uniform(-.3, .3), y * 1.45, R.uniform(-.4, .4)), 0.05, BRASS, 7) for x, y in q], box((0.2, 0.22, 0.62), (4.4, 0.08, 0.36), GLOW, 0.01, 1)]
def chest(): return [box((0, 0.30, 0), (1.5, 0.62, 0.92), SHELL, 0.08, 3), box((0, 0.36, 0), (1.54, 0.10, 0.96), DARK, 0.015), [box((q * 0.56, 0.3, 0), (0.18, 0.70, 0.98), BRASS, 0.03) for q in (1, -1)], box((0, 0.36, 0.475), (0.5, 0.05, 0.03), GLOW, 0.006, 1), box((0, 0.36, -0.475), (0.5, 0.05, 0.03), GLOW, 0.006, 1)]
def lid(): return [box((0, 0.13, 0), (1.5, 0.28, 0.92), SHELL, 0.09, 3, (1, 1)), [box((q * 0.56, 0.14, 0), (0.18, 0.32, 0.98), BRASS, 0.03) for q in (1, -1)], box((0, 0.285, 0), (0.6, 0.04, 0.3), TRIM, 0.012), box((0, 0.31, 0), (0.36, 0.02, 0.06), GLOW, 0.004, 1)]
PARTS = dict(pillar=pillar, stump=stump, wall=wall, half=half, block=block, crate=crate, plate=plate, ramp=ramp, arch=arch, gate=gate, rib=rib, tower=tower, shard=shard, chest=chest, lid=lid)
if __name__ == '__main__':
    only = sys.argv[1:]; P = Pack(); out = os.path.join(os.path.dirname(__file__), '..', 'public', 'data')
    for n, f in PARTS.items():
        if only and n not in only: continue
        big = n in ('rib', 'tower', 'gate'); reset(); o = join(f(), 3.0 if big else 0.9 if n in ('plate', 'pillar', 'arch', 'wall', 'ramp') else 0.5); shade([o], 40, 3.0 if big else 1.0 if n != 'crate' else 0.4); P.add(n, arrays(o)); print(n, flush=True)
    P.save(os.path.join(out, 'land'))
