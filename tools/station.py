"""Tether Station: its three people (in parts, so that they can move) and their places. Base at y=0, fronts look towards +z; arms hang from (0, 0, 0), heads turn on (0, 0, 0).  python3 tools/station.py [names]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
from level import ring, solid, face
S2 = math.sin; C2 = math.cos
def lathe(prof, mat, at=(0, 0), n=18, squash=1.0, b=0.0): return tube(prof, mat, at, n, b, axis='y', squash=squash, turn=0.5)
def ball(c, r, mat, n=16, sy=1.0): return moved(lathe([(0, -r * sy)] + [(r * S2(math.pi * i / 8), -r * sy * C2(math.pi * i / 8)) for i in range(1, 8)] + [(0, r * sy)], mat, (0, 0), n), c)
def hoop(c, r, t, mat, n=24, axis='z'): return moved(tube([(r - t, -t), (r + t, -t), (r + t * 1.4, 0), (r + t, t), (r - t, t), (r - t, -t)], mat, (0, 0), n, axis=axis), c)
def limb(pts, mat, n=12): return [rod(a[0], b[0], a[1], mat, n, b[1]) for a, b in zip(pts, pts[1:])] + [ball(p, r, mat, n) for p, r in pts[1:-1]]
def fingers(at, r, mat, s=1): x, y, z = at; return [ball((x, y - r * .3, z), r, mat, 12, 1.15), [rod((x + q * r * .55, y - r * .8, z + r * .3), (x + q * r * .6, y - r * 2.0, z + r * .75), r * .30, mat, 7, r * .22) for q in (-1, -.33, .33, 1)], rod((x - s * r * .8, y - r * .2, z + r * .4), (x - s * r * 1.0, y - r * 1.2, z + r * 1.1), r * .32, mat, 7, r * .24)]

# --- Ilse Varga: a long pale coat, a scarf, white hair, round goggles ---
def ilse():
    o = [[limb([((q * .10, .9, 0), .085), ((q * .11, .5, .01), .07), ((q * .115, .12, 0), .06)], DARK) for q in (1, -1)], [box((q * .115, .06, .05), (.12, .13, .29), DARK, .03) for q in (1, -1)]]
    # The coat: open in front from the belt down, a little longer behind.
    n = 40; rows = [(.30, .33, .30), (.52, .285, .25), (.78, .225, .19), (.98, .172, .135), (1.12, .185, .14), (1.30, .215, .15), (1.42, .19, .135), (1.47, .11, .10)]; v = []; f = []
    for s in (0, 1):
        for y, rx, rz in rows:
            for i in range(n + 1):
                gap = max(0, (1.0 - y)) * .34 if y < 1.0 else 0; a = gap + (2 * math.pi - 2 * gap) * i / n; fold = 1 + .045 * S2(a * 9) * max(0, 1 - y); back = -.05 * max(0, .9 - y) * (1 - C2(a)); v.append((S2(a) * (rx * fold - s * .018), y - (.10 * max(0, .5 - y) * (1 - C2(a))), C2(a) * (rz * fold - s * .018) + back))
    m = n + 1; N = m * len(rows)
    for r in range(len(rows) - 1):
        for i in range(n): a = r * m + i; f += [(a, a + 1, a + m + 1, a + m), (N + a + m, N + a + m + 1, N + a + 1, N + a)]
    for i in range(n): f.append((i + 1, i, N + i, N + i + 1))
    for r in range(3): f += [(r * m, r * m + m, N + r * m + m, N + r * m), (r * m + n, N + r * m + n, N + r * m + m + n, r * m + m + n)]
    o += [obj(v, f, SHELL, 0), lathe([(0, .95), (.178, .95), (.182, 1.03), (0, 1.03)], GRIP, (0, 0), 24, .80), box((0, .99, .148), (.075, .075, .02), BRASS, .008), [box((q * .15, .93, .085), (.07, .11, .06), GRIP, .012) for q in (1, -1)]]
    # A short cape on one shoulder, a high collar, a chain across the chest.
    o += [lathe([(.10, 1.40), (.235, 1.33), (.262, 1.20), (.25, 1.20), (.222, 1.32), (.10, 1.385)], TRIM, (0, 0), 28, .78), lathe([(.085, 1.42), (.108, 1.45), (.122, 1.56), (.108, 1.56), (.09, 1.46)], TRIM, (0, 0), 20, .95), hoop((.09, 1.31, .155), .032, .007, BRASS, 16), [box((.0, 1.12 + k * .075, .142), (.018, .018, .02), BRASS, .005) for k in range(3)], box((-.11, 1.27, .163), (.07, .022, .012), GLOW, .003, 1)]; return o
def melt(L, size, mat, rounds=5, keep=.30):
    """Runs several bodies together into one soft one, like clay."""
    o = join(L, 0) if len(L) > 1 else L[0]
    mod(o, 'REMESH', mode='VOXEL', voxel_size=size); mod(o, 'SMOOTH', factor=.5, iterations=rounds); mod(o, 'DECIMATE', ratio=keep)
    for p in o.data.polygons: p.material_index = mat * 2
    return o
def mirror2(fn): return [fn(1), fn(-1)]
# Ilse's own face: sixty years of weather, white hair tied back, and round working goggles that she never takes off.
def ilse_h():
    skin = melt([moved(ball((0, 0, 0), .100, STEEL, 24, 1.16), (0, .135, -.006)), ball((0, .062, .034), .060, STEEL, 20, .92), ball((0, .036, .060), .030, STEEL, 16, .8), *mirror2(lambda q: ball((q * .050, .098, .052), .036, STEEL, 16, .9)), *mirror2(lambda q: ball((q * .037, .186, .066), .030, STEEL, 16, .55)),
        rod((0, .152, .090), (0, .108, .118), .0115, STEEL, 12, .0165), ball((0, .104, .114), .0165, STEEL, 14, .85), *mirror2(lambda q: ball((q * .0135, .100, .104), .0115, STEEL, 12, .8)), ball((0, .070, .086), .024, STEEL, 14, .55), ball((0, .054, .084), .021, STEEL, 14, .5), rod((0, .05, -.01), (0, -.055, -.018), .050, STEEL, 18, .056), *mirror2(lambda q: moved(ball((0, 0, 0), .024, STEEL, 12, 1.35), (q * .100, .118, -.008)))], .0052, STEEL, 4)
    o = [skin, [limb([((q * .026, .0585, .0985), .0022), ((q * .011, .0605, .1075), .0030), ((0, .0600, .1090), .0030)], GRIP, 7) for q in (1, -1)], [limb([((q * .014, .190, .098), .0055), ((q * .036, .199, .092), .0065), ((q * .064, .188, .072), .0038)], SHELL, 7) for q in (1, -1)]]
    # Hair: swept back from the forehead into a knot, a few strands that got away.
    hair = melt([moved(ball((0, 0, 0), .112, SHELL, 24, 1.10), (0, .150, -.024)), ball((0, .098, -.062), .082, SHELL, 18), *mirror2(lambda q: ball((q * .074, .170, .014), .040, SHELL, 14, 1.1)), *mirror2(lambda q: ball((q * .040, .226, .040), .036, SHELL, 14, .7))], .0060, SHELL, 3); cut(hair, box((0, .080, .108), (.30, .250, .118), SHELL, .02), box((0, .020, .040), (.30, .150, .12), SHELL, .02)); o += [hair]
    o += [ball((0, .205, -.142), .050, SHELL, 18, .92), hoop((0, .200, -.110), .038, .008, TRIM, 18), rod((-.065, .235, -.150), (.070, .180, -.138), .0045, BRASS, 8), [limb([((q * .086, .185, .030), .0065), ((q * .103, .120, .034), .0050), ((q * .098, .050, .042), .0022)], SHELL, 7) for q in (1, -1)]]
    # The goggles: dark glass with one thin ring of light inside, and a strap that runs round the back only.
    for q in (1, -1): o += [turned(pipe(.020, .0365, .068, .112, BRASS, (q * .0415, .146), 26, .003), 'y', q * 9, (0, .146, 0)), turned(tube([(0, .070), (.026, .070), (.026, .101), (.014, .1050), (0, .1062)], DARK, (q * .0415, .146), 24), 'y', q * 9, (0, .146, 0)), turned(pipe(.0125, .0150, .1035, .1068, GLOW, (q * .0415, .146), 22, .0006), 'y', q * 9, (0, .146, 0)), turned(pipe(.0255, .0315, .108, .1165, DARK, (q * .0415, .146), 26, .002), 'y', q * 9, (0, .146, 0))]
    o += [rod((-.012, .150, .102), (.012, .150, .102), .0055, BRASS, 8), limb([((math.sin(t) * .1135, .148 + .012 * abs(math.cos(t)), -.006 - math.cos(t) * .1135), .0062) for t in [math.radians(k) for k in range(-122, 123, 12)]], GRIP, 7)]
    # A scarf wound twice round the neck, and the hood hanging down behind.
    o += [turned(hoop((0, -.030, -.012), .094, .026, TRIM, 30, 'y'), 'x', -7, (0, -.03, 0)), turned(hoop((0, -.066, -.010), .110, .028, TRIM, 30, 'y'), 'x', 6, (0, -.066, 0)), melt([ball((0, -.060, -.120), .072, TRIM, 16, .8), *mirror2(lambda q: ball((q * .070, -.055, -.075), .056, TRIM, 16, .8))], .008, TRIM, 3)]; return o
def ilse_a(q=1): return [limb([((0, 0, 0), .070), ((q * .055, -.27, .01), .056), ((q * .055, -.49, .075), .044)], SHELL), lathe([(.04, -.47), (.064, -.47), (.060, -.40), (.04, -.40)], TRIM, (q * .055, .062), 14), moved(turned(flat(fingers((0, 0, 0), .040, GRIP, q))[0], 'x', -10, (0, 0, 0)), (q * .055, -.53, .09)), [moved(x, (q * .055, -.53, .09)) for x in flat(fingers((0, 0, 0), .040, GRIP, q))[1:]]]

# --- Bo: a diving suit with a short, round, cheerful person in it ---
def bo():
    o = [[limb([((q * .17, .62, 0), .155), ((q * .185, .34, .02), .135), ((q * .185, .14, 0), .12)], SHELL, 14) for q in (1, -1)], [lathe([(.05, .11), (.142, .11), (.142, .155), (.05, .155)], BRASS, (q * .185, 0), 16) for q in (1, -1)], [box((q * .19, .07, .055), (.22, .15, .37), DARK, .045) for q in (1, -1)], [box((q * .19, .025, .06), (.24, .05, .40), GRIP, .015) for q in (1, -1)]]
    o += [lathe([(0, .50), (.20, .50), (.335, .60), (.392, .76), (.385, .92), (.335, 1.08), (.25, 1.18), (0, 1.18)], SHELL, (0, 0), 28, .90), lathe([(.30, .655), (.392, .655), (.405, .70), (.392, .745), (.30, .745)], GRIP, (0, 0), 28, .905), [box((S2(a) * .385, .70, C2(a) * .35), (.085, .115, .06), GRIP if k % 2 else TRIM, .012) for k, a in enumerate((.55, 1.2, -.55, -1.2, 2.2, -2.2))], box((0, .70, .355), (.11, .075, .03), BRASS, .012)]
    o += [lathe([(.10, 1.13), (.262, 1.13), (.285, 1.16), (.285, 1.205), (.24, 1.235), (.10, 1.235)], BRASS, (0, 0), 28), [ball((S2(a) * .272, 1.225, C2(a) * .272), .017, STEEL, 8) for a in [i * math.pi / 4 for i in range(8)]], box((.13, .96, .305), (.12, .10, .05), DARK, .012), [rod((.10 + k * .03, .985, .33), (.10 + k * .03, .985, .345), .008, GLOW if k == 1 else TRIM, 8) for k in range(3)]]
    # The pack on his back, two bottles and a kettle he never leaves behind.
    o += [box((0, .93, -.37), (.40, .50, .16), DARK, .04), [lathe([(0, .68), (.075, .68), (.085, .74), (.085, 1.12), (.05, 1.18), (0, 1.18)], TRIM, (q * .105, -.47), 16) for q in (1, -1)], [lathe([(.05, y), (.094, y), (.094, y + .025), (.05, y + .025)], BRASS, (q * .105, -.47), 16) for q in (1, -1) for y in (.78, 1.02)], ball((.37, .55, -.12), .065, STEEL, 14, .85), rod((.41, .56, -.09), (.47, .60, -.05), .012, STEEL, 7), hoop((.37, .605, -.12), .035, .006, GRIP, 12)]; return o
def bo_h():
    o = [ball((0, .20, 0), .225, BRASS, 28, 1.0), hoop((0, .0, 0), .222, .02, BRASS, 28, 'y'), tube([(.0, .13), (.128, .13), (.136, .16), (.136, .225), (.118, .235), (.112, .20), (0, .20)], DARK, (0, .205), 28), hoop((0, .205, .226), .127, .013, BRASS, 28), tube([(0, .205), (.108, .205), (.085, .232), (.04, .246), (0, .25)], LENS, (0, .205), 24)]
    o += [[ball((q * .040, .215, .206), .017, GLOW, 12, 1.35) for q in (1, -1)], [turned(tube([(0, .16), (.062, .16), (.062, .232), (.05, .238), (.046, .22), (0, .22)], DARK, (0, .205), 18), 'y', q * 82, (0, 0, 0)) for q in (1, -1)], [turned(hoop((0, .205, .232), .056, .008, BRASS, 18), 'y', q * 82, (0, 0, 0)) for q in (1, -1)], [rod((x * .06 * k, .13 + .02 * abs(x) , .232), (x * .06 * k, .285, .232), .005, BRASS, 6) for x in (1, -1) for k in (1,)]]
    o += [rod((.0, .42, -.02), (.0, .475, -.02), .018, BRASS, 9), ball((0, .485, -.02), .026, TRIM, 12), rod((.12, .37, -.10), (.16, .60, -.13), .006, DARK, 6), ball((.16, .605, -.13), .013, GLOW, 8)]; return o
def bo_a(q=1): return [limb([((0, 0, 0), .115), ((q * .10, -.24, .03), .10), ((q * .10, -.42, .12), .088)], SHELL, 14), moved(turned(lathe([(.04, -.02), (.105, -.02), (.112, .02), (.105, .05), (.04, .05)], BRASS, (0, 0), 16), 'x', 28, (0, 0, 0)), (q * .10, -.40, .11)), [moved(x, (q * .10, -.50, .16)) for x in flat(fingers((0, 0, 0), .082, GRIP, q))]]

# --- Quill: a tall old machine that keeps stories. It still holds the lamp ---
def quill():
    o = [lathe([(0, 0), (.34, 0), (.36, .04), (.33, .09), (.13, .14), (.09, .20), (0, .20)], BRASS, (0, 0), 24), [rod((S2(a) * .27, .05, C2(a) * .27), (S2(a) * .05, .72, C2(a) * .05), .022, DARK, 9) for a in (.6, 2.7, 4.8)], [ball((S2(a) * .27, .06, C2(a) * .27), .045, BRASS, 10) for a in (.6, 2.7, 4.8)], lathe([(0, .16), (.045, .16), (.035, .78), (0, .78)], BRASS, (0, 0), 14), lathe([(.0, .70), (.10, .70), (.13, .76), (.11, .82), (0, .82)], BRASS, (0, 0), 18)]
    # The body is a cabinet with small drawers, each with a brass knob and a line of light.
    o += [box((0, 1.16, 0), (.40, .70, .27), SHELL, .03), box((0, 1.525, 0), (.46, .05, .33), BRASS, .015), box((0, .80, 0), (.45, .045, .32), BRASS, .015), [[box((x, 1.42 - k * .125, .138), (.165, .100, .02), TRIM, .008), ball((x, 1.42 - k * .125, .155), .011, BRASS, 8)] for x in (-.09, .09) for k in range(5)], [box((q * .202, 1.16, 0), (.012, .52, .05), GLOW, .003, 1) for q in (1, -1)], [rod((q * .19, .80, .125), (q * .19, 1.52, .125), .012, BRASS, 7) for q in (1, -1)]]
    o += [lathe([(0, 1.54), (.15, 1.54), (.17, 1.58), (.10, 1.64), (.05, 1.66), (0, 1.66)], BRASS, (0, 0), 18), [lathe([(0, 1.64 + k * .052), (.052 - k * .003, 1.64 + k * .052), (.058 - k * .003, 1.665 + k * .052), (.052 - k * .003, 1.69 + k * .052), (0, 1.69 + k * .052)], DARK if k % 2 else BRASS, (0, 0), 14) for k in range(6)], [ball((q * .235, 1.47, 0), .062, BRASS, 14) for q in (1, -1)], [box((-.10 + k * .05, 1.625 - abs(k - 1) * .0, -.12), (.035, .16 + .03 * (k % 2), .11), (TRIM, SHELL, GRIP)[k % 3], .006) for k in range(5)]]; return o
def quill_h():
    o = [tube([(0, -.15), (.09, -.15), (.115, -.12), (.115, .06), (.135, .075), (.135, .115), (.11, .125), (0, .125)], BRASS, (0, .10), 26), tube([(0, .115), (.100, .115), (.084, .150), (.045, .170), (0, .175)], LENS, (0, .10), 24), tube([(.0, .10), (.060, .10), (.060, .135), (.0, .14)], GLOW, (0, .10), 20), hoop((0, .10, .098), .096, .012, DARK, 24), [turned(box((.0, .245, .055), (.040, .055, .16), DARK, .008), 'z', a, (0, .10, 0)) for a in (-38, 0, 38)], lathe([(0, -.05), (.055, -.05), (.065, -.02), (.055, .0), (0, .0)], DARK, (0, 0), 14)]
    o += [[rod((q * .115, .10, -.02), (q * .165, .10, -.02), .024, BRASS, 10) for q in (1, -1)], [hoop((q * .172, .10, -.02), .040, .008, BRASS, 16, 'x') for q in (1, -1)], rod((.172, .14, -.02), (.21, .34, -.07), .005, DARK, 6), box((.215, .365, -.075), (.012, .07, .03), SHELL, .004)]; return o
def quill_l():
    """The arm with the lamp: bent, so that the light hangs in front."""
    return [limb([((0, 0, 0), .030), ((-.09, -.36, .06), .026), ((-.04, -.26, .40), .022)], BRASS, 10), ball((-.09, -.36, .06), .042, DARK, 12), [moved(x, (-.04, -.25, .42)) for x in flat(fingers((0, 0, 0), .034, BRASS, -1))], rod((-.04, -.30, .43), (-.04, -.40, .43), .006, DARK, 6), hoop((-.04, -.34, .43), .045, .006, BRASS, 16), lathe([(0, -.40), (.05, -.41), (.075, -.45), (.075, -.47), (0, -.47)], BRASS, (-.04, .43), 14), lathe([(0, -.47), (.058, -.48), (.066, -.55), (.058, -.62), (0, -.63)], GLOW, (-.04, .43), 14), lathe([(0, -.62), (.075, -.62), (.075, -.65), (.03, -.68), (0, -.68)], BRASS, (-.04, .43), 14), [rod((-.04 + S2(a) * .07, -.46, .43 + C2(a) * .07), (-.04 + S2(a) * .07, -.63, .43 + C2(a) * .07), .005, BRASS, 5) for a in (0, 1.57, 3.14, 4.71)]]
def quill_r(): return [limb([((0, 0, 0), .030), ((.08, -.40, .02), .026), ((.05, -.72, .16), .020)], BRASS, 10), ball((.08, -.40, .02), .042, DARK, 12), [moved(x, (.05, -.76, .18)) for x in flat(fingers((0, 0, 0), .036, BRASS, 1))]]

# --- Their places ---
def table():
    """Ilse's map table: a drum with a ring of light. The map itself is drawn by the game."""
    o = [lathe([(0, 0), (1.05, 0), (1.10, .06), (1.0, .14), (.62, .22), (.55, .70), (.95, .84), (1.18, .88), (1.20, .95), (1.12, .985), (0, .985)], SHELL, (0, 0), 36), lathe([(.84, .975), (1.0, .975), (1.0, 1.0), (.84, 1.0), (.84, .975)], GLOW, (0, 0), 36), lathe([(0, .98), (.80, .98), (.80, .996), (0, .996)], DARK, (0, 0), 36), lathe([(1.02, .92), (1.215, .92), (1.215, .965), (1.02, .965), (1.02, .92)], BRASS, (0, 0), 36), [turned(box((0, .46, .60), (.26, .56, .22), BRASS, .03), 'y', a, (0, 0, 0)) for a in range(0, 360, 60)], [turned(box((.0, .925, 1.17), (.34, .09, .16), DARK, .02), 'y', a, (0, 0, 0)) for a in (20, 140, 260)]]
    return o + [lathe([(0, .99), (.05, .99), (.045, 1.08), (.05, 1.09), (0, 1.09)], TRIM, (.92, .5), 14), hoop((.975, 1.04, .5), .024, .006, TRIM, 12)]
def bench():
    """Bo's bench: a gun in pieces, a lamp on an arm, tools on the wall behind, and a kettle."""
    o = [box((0, .92, 0), (3.2, .10, 1.0), GRIP, .02), [box((q * 1.35, .45, 0), (.5, .86, .86), SHELL, .03) for q in (1, -1)], [[box((q * 1.35, .22 + k * .26, .445), (.42, .22, .03), TRIM, .01), rod((q * 1.35 - .07, .24 + k * .26, .475), (q * 1.35 + .07, .24 + k * .26, .475), .010, BRASS, 6)] for q in (1, -1) for k in range(3)], box((0, .12, -.05), (2.2, .08, .7), DARK, .02), box((0, 1.85, -.48), (3.3, 1.75, .07), DARK, .02), [box((q * 1.62, 1.4, -.46), (.12, 2.8, .14), SHELL, .03) for q in (1, -1)], box((0, 2.78, -.46), (3.5, .12, .2), BRASS, .02)]
    # Three guns on the wall, plain shapes; tools between them.
    for k, y in enumerate((2.42, 2.05, 1.68)): o += [box((-.35 + k * .1, y, -.40), (1.05 - k * .12, .11, .06), (SHELL, STEEL, TRIM)[k], .02), box((-.75 + k * .1, y - .04, -.40), (.28, .15, .055), GRIP, .02), rod((.1 + k * .05, y + .01, -.40), (.62, y + .01, -.40), .02, DARK, 8), box((-.42 + k * .1, y - .11, -.40), (.07, .17, .045), DARK, .01), box((-.28, y + .075, -.40), (.18, .05, .04), BRASS, .008)]
    o += [[rod((.95 + k * .13, 2.45, -.42), (.95 + k * .13, 2.1 - .05 * (k % 3), -.42), .014, STEEL, 7), box((.95 + k * .13, 2.47, -.42), (.05, .12, .03), TRIM if k % 2 else BRASS, .008)] for k in range(5)] and flat([[rod((.95 + k * .13, 2.45, -.42), (.95 + k * .13, 2.1 - .05 * (k % 3), -.42), .014, STEEL, 7), box((.95 + k * .13, 2.47, -.42), (.05, .12, .03), TRIM if k % 2 else BRASS, .008)] for k in range(5)])
    o += [box((-.1, 1.01, .1), (.62, .08, .09), SHELL, .02), rod((.25, 1.01, .16), (.62, 1.01, .24), .018, STEEL, 9), box((-.35, 1.0, .28), (.13, .05, .2), DARK, .01), [ball((.55 + k * .07, .985, -.1 + .05 * (k % 2)), .018, BRASS, 8) for k in range(4)], box((-1.0, 1.02, .05), (.26, .12, .2), STEEL, .02), box((-1.0, 1.10, .05), (.30, .05, .08), DARK, .01)]
    o += [rod((1.25, .97, -.25), (1.2, 1.45, -.2), .016, DARK, 8), rod((1.2, 1.45, -.2), (.82, 1.62, .05), .014, DARK, 8), ball((1.2, 1.45, -.2), .026, BRASS, 10), moved(turned(lathe([(0, .02), (.12, -.05), (.10, .03), (.03, .07), (0, .07)], BRASS, (0, 0), 16), 'x', 14, (0, 0, 0)), (.80, 1.60, .07)), ball((.80, 1.565, .075), .045, GLOW, 12), ball((1.3, 1.07, .22), .105, STEEL, 18, .85), rod((1.38, 1.08, .26), (1.48, 1.15, .31), .018, STEEL, 8), hoop((1.3, 1.17, .22), .055, .009, GRIP, 14)]; return o
def shelf():
    """Quill's shelf: eight places, four above four. What stands in them is drawn by the game."""
    o = [box((0, 1.25, -.26), (3.0, 2.5, .08), DARK, .02), [box((x, 1.25, 0), (.09, 2.6, .60), SHELL, .025) for x in (-1.5, -.75, 0, .75, 1.5)], [box((0, y, 0), (3.1, .08, .62), GRIP, .02) for y in (.10, .62, 1.30, 1.98)], box((0, 2.58, 0), (3.3, .14, .74), SHELL, .04), box((0, 2.68, 0), (3.1, .06, .60), BRASS, .015), [box((x, y - .10, .30), (.30, .09, .03), BRASS, .01) for x in (-1.125, -.375, .375, 1.125) for y in (1.30, .72)]]
    import random; r = random.Random(3)
    for c in range(4):
        x = -1.42 + c * .75
        for y0, h in ((.14, .36), (2.02, .42)):
            u = x + .06
            while u < x + .62: w = r.uniform(.035, .075); q = r.uniform(.7, 1.0) * h; o.append(turned(box((u + w / 2, y0 + q / 2, -.02), (w * .92, q, .34), r.choice((TRIM, SHELL, GRIP, BRASS, TRIM)), .006), 'z', r.choice((0, 0, 0, 5, -4)), (u, y0, 0))); u += w + r.choice((0, 0, .02, .05))
    return o
def bed():
    """A round bed for a tree: a stone rim with a brass band, earth inside, a low seat on the outside."""
    return [lathe([(1.12, -.1), (1.62, -.1), (1.66, .34), (1.60, .40), (1.20, .40), (1.12, .34), (1.12, -.1)], SHELL, (0, 0), 28), lathe([(1.60, .10), (1.665, .10), (1.665, .16), (1.60, .16), (1.60, .10)], BRASS, (0, 0), 28), lathe([(0, .0), (1.16, .0), (1.16, .26), (.5, .32), (0, .34)], GRIP, (0, 0), 24), [turned(box((0, .425, 1.42), (.62, .05, .34), TRIM, .012), 'y', a, (0, 0, 0)) for a in range(0, 360, 60)]]
def tether():
    """One link of the great cable that holds the station: 12 m long, along y."""
    return [lathe([(0, -6), (.62, -6), (.62, 6), (0, 6)], DARK, (0, 0), 14), [turned(rod((.62, -6, 0), (.62, 6, 0), .17, STEEL, 8), 'y', a, (0, 0, 0)) for a in range(0, 360, 60)], [lathe([(.4, y - .35), (.98, y - .35), (1.08, y - .2), (1.08, y + .2), (.98, y + .35), (.4, y + .35)], BRASS if k % 2 else SHELL, (0, 0), 16) for k, y in enumerate((-4.5, -1.5, 1.5, 4.5))], ring(.6, 1.12, -.06, .06, GLOW, 16, .02)]
def skiff():
    """Your ship: a narrow salvage boat for falling down a broken ring. 9 m, nose towards +z, floor at y=0.6."""
    def hull(rows, mat, b=.03):
        n = 14; v = []; f = []
        for z, w, h, y in rows:
            for i in range(n): a = 2 * math.pi * i / n; c, s = C2(a), S2(a); v.append((math.copysign(abs(c) ** .75, c) * w, y + math.copysign(abs(s) ** .8, s) * h, z))
        for r in range(len(rows) - 1):
            for i in range(n): j = (i + 1) % n; f.append((r * n + i, r * n + j, r * n + n + j, r * n + n + i))
        f += [tuple(range(n))[::-1], tuple(range((len(rows) - 1) * n, len(rows) * n))]; return obj(v, f, mat, b)
    o = [hull([(-4.2, .55, .5, 1.5), (-3.2, .95, .78, 1.5), (-1.0, 1.10, .85, 1.45), (1.4, .92, .70, 1.4), (3.4, .52, .42, 1.28), (4.9, .14, .12, 1.16)], SHELL), hull([(-.6, .40, .20, 2.18), (.3, .58, .42, 2.05), (1.6, .46, .36, 1.88), (2.7, .20, .14, 1.62)], LENS, .01), hull([(-1.4, .52, .42, 2.0), (-.55, .60, .50, 2.05), (-.45, .60, .50, 2.05), (-.4, .5, .4, 2.05)], TRIM), [box((q * .56, 1.42, 3.0), (.07, .16, 1.9), BRASS, .02) for q in (1, -1)]]
    for q in (1, -1): o += [turned(box((q * 2.15, 1.42, -1.7), (2.4, .11, 1.9), TRIM, .03, 2, (.55, 1)), 'z', q * -9, (q * .9, 1.42, 0)), moved(tube([(0, -1.6), (.34, -1.6), (.42, -1.2), (.42, .7), (.30, 1.15), (.12, 1.35), (0, 1.35)], SHELL, (0, 0), 18), (q * 3.15, 1.22, -1.7)), moved(tube([(0, -1.68), (.29, -1.68), (.29, -1.5), (0, -1.5)], GLOW, (0, 0), 18), (q * 3.15, 1.22, -1.7)), hoop((q * 3.15, 1.22, -1.25), .43, .035, BRASS, 20), box((q * .55, 1.95, -3.2), (.08, 1.3, 1.2), TRIM, .03, 2, (1, .6)), rod((q * .75, .85, 1.4), (q * .95, .12, 1.6), .06, DARK, 8), box((q * .95, .06, 1.6), (.34, .09, .55), DARK, .03), rod((q * .8, .85, -2.4), (q * 1.05, .12, -2.4), .06, DARK, 8), box((q * 1.05, .06, -2.4), (.34, .09, .55), DARK, .03)]
    o += [tube([(0, -4.45), (.42, -4.45), (.50, -4.15), (.3, -4.1), (0, -4.1)], DARK, (0, 1.5), 20), tube([(0, -4.47), (.34, -4.47), (.34, -4.3), (0, -4.3)], GLOW, (0, 1.5), 20), box((0, 2.32, -2.2), (.5, .16, 1.9), DARK, .04), box((0, 2.42, -2.2), (.08, .05, 1.6), GLOW, .01, 1)]; return o
PARTS = dict(ilse=ilse, ilse_h=ilse_h, ilse_l=lambda: ilse_a(-1), ilse_r=lambda: ilse_a(1), bo=bo, bo_h=bo_h, bo_l=lambda: bo_a(-1), bo_r=lambda: bo_a(1), quill=quill, quill_h=quill_h, quill_l=quill_l, quill_r=quill_r, table=table, bench=bench, shelf=shelf, bed=bed, tether=tether, skiff=skiff)
if __name__ == '__main__':
    tmp = '/tmp/station'; only = [n for n in sys.argv[1:] if n in PARTS]
    for n in only or PARTS:
        man = n.split('_')[0] in ('ilse', 'bo', 'quill'); reset(); o = join(PARTS[n](), (.04 if '_' in n else .075) if man else .3); shade([o], 32, .10 if man else .5 if n != 'skiff' else .8); np.savez(f'{tmp}/{n}.npz', **arrays(o)); print(n, len(o.data.polygons), flush=True)
    if all(os.path.exists(f'{tmp}/{n}.npz') for n in PARTS):
        P = Pack()
        for n in PARTS: P.add(n, dict(np.load(f'{tmp}/{n}.npz')))
        P.save(os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'station'))
