"""Helpers for modelling with Blender's Python module (pip install bpy). Game axes everywhere: x right, y up, -z forward. Metres."""
import bpy, bmesh, math, json, struct
import numpy as np
from mathutils import Vector
SHELL, TRIM, DARK, STEEL, GRIP, GLOW, LENS, BRASS = range(8)
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def _mats(o, mat):
    for k in range(16):
        n = f'm{k}'; o.data.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
    for p in o.data.polygons: p.material_index = mat * 2
def obj(verts, faces, mat, bevel=0.0, seg=2, angle=30):
    me = bpy.data.meshes.new('o'); me.from_pydata([Vector(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); _mats(o, mat); o['bevel'] = [bevel, seg, angle]; return o
def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name); o.select_set(False)
def cut(o, *tools):
    for t in tools:
        m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='c'); o.select_set(False); bpy.data.objects.remove(t)
    return o
def bevel(o):
    b, seg, ang = o['bevel']
    if b > 0: mod(o, 'BEVEL', width=b, segments=int(seg), limit_method='ANGLE', angle_limit=math.radians(ang), use_clamp_overlap=True, material=o.data.polygons[0].material_index + 1 if len(set(p.material_index for p in o.data.polygons)) == 1 else -1)
def box(c, s, mat, b=0.0015, seg=2, taper=(1, 1), shear=0.0):
    """Centre, full size. taper: how much narrower (x, y) the front (-z) end is. shear: how far the front end is lifted."""
    x, y, z = c; a, h, d = [v / 2 for v in s]; v = []
    for q, (tx, ty), lift in ((d, (1, 1), 0), (-d, taper, shear)): v += [(x - a * tx, y - h * ty + lift, z + q), (x + a * tx, y - h * ty + lift, z + q), (x + a * tx, y + h * ty + lift, z + q), (x - a * tx, y + h * ty + lift, z + q)]
    return obj(v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, b, seg)
def side(pts, w, mat, b=0.0015, x=0.0, seg=2, puff=0.0):
    """An outline seen from the side, as (z, y) points, pushed out to width w. puff > 0 narrows the edge so the flanks slope."""
    n = len(pts); cz = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n
    if puff: k = 1 - puff; inner = [(cz + (z - cz) * k, cy + (y - cy) * k) for z, y in pts]; rings = [(-w / 2, inner), (-w * 0.28, pts), (w * 0.28, pts), (w / 2, inner)]
    else: rings = [(-w / 2, pts), (w / 2, pts)]
    v = [(x + dx, y, z) for dx, q in rings for z, y in q]; f = [tuple(range(n)), tuple(range(len(v) - 1, len(v) - n - 1, -1))]
    for r in range(len(rings) - 1): f += [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for i in range(n)]
    return obj(v, f, mat, b, seg)
def tube(prof, mat, at=(0, 0), n=24, b=0.0, axis='z', squash=1.0, turn=0.0):
    """Turned on a lathe. prof: (radius, z) from back to front, at (x, y)."""
    k = len(prof); v = []; f = []
    for i in range(n):
        a = 2 * math.pi * (i + turn) / n; c, s = math.cos(a), math.sin(a)
        for r, h in prof: v.append((at[0] + r * c, at[1] + r * s * squash, h) if axis == 'z' else (h, at[0] + r * c, at[1] + r * s) if axis == 'x' else (at[0] + r * c, h, at[1] + r * s))
    for i in range(n): j = (i + 1) % n; f += [(i * k + q, j * k + q, j * k + q + 1, i * k + q + 1) for q in range(k - 1)]
    if prof[0] != prof[-1]: f += [tuple(i * k for i in range(n)), tuple(i * k + k - 1 for i in range(n))]
    return obj(v, f, mat, b, 2, 35)
def pipe(r0, r1, z0, z1, mat, at=(0, 0), n=24, c=0.001, **k): return tube([(r0, z0), (r1 - c, z0), (r1, z0 - c), (r1, z1 + c), (r1 - c, z1), (r0, z1), (r0, z0)], mat, at, n, **k)
def rod(a, b, r, mat, n=10, r2=None):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); r2 = r if r2 is None else r2; v = []
    for p, q in ((a, r), (b, r2)): v += [p + (u * math.cos(2 * math.pi * i / n) + w * math.sin(2 * math.pi * i / n)) * q for i in range(n)]
    return obj(v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, min(r, r2) * 0.18, 1, 50)
def turned(o, axis, deg, at):
    from mathutils import Matrix; M = Matrix.Translation(at) @ Matrix.Rotation(math.radians(deg), 4, axis.upper()) @ Matrix.Translation(-Vector(at)); o.data.transform(M); o.data.update(); return o
def moved(o, d): o.data.transform(__import__('mathutils').Matrix.Translation(d)); return o
def copies(fn, n, d): return [moved(fn(), (d[0] * i, d[1] * i, d[2] * i)) for i in range(n)]
def flat(q):
    out = []
    for i in q: out += flat(i) if isinstance(i, (list, tuple)) else [i]
    return out

def join(objs, fine=0.0):
    objs = flat(objs)
    for o in objs: bevel(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    if fine:
        for _ in range(4):
            e = [e for e in bm.edges if e.calc_length() > fine]
            if not e: break
            bmesh.ops.subdivide_edges(bm, edges=e, cuts=1, use_grid_fill=False); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def shade(objs, samples=48, dist=0.12, floor=None):
    """How open every corner is, baked with Cycles, all objects standing together."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = dist; s.render.bake.target = 'VERTEX_COLORS'
    for o in objs:
        for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
        o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color_index = 0; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
def arrays(o):
    me = o.data; me.calc_loop_triangles(); nv, nf = len(me.vertices), len(me.polygons); P = np.zeros(nv * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); T = np.zeros(nf * 3, int); me.polygons.foreach_get('vertices', T); T = T.reshape(-1, 3); M = np.zeros(nf, int); me.polygons.foreach_get('material_index', M)
    A = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); area = np.linalg.norm(A, axis=1); N = A / np.maximum(area, 1e-14)[:, None]; w = area * np.where(M % 2, 0.004, 1.0) + 1e-14
    order = np.argsort(T.ravel(), kind='stable'); vert = T.ravel()[order]; face = order // 3; start = np.searchsorted(vert, np.arange(nv + 1)); C = np.zeros((nf * 3, 3))
    for v in range(nv):
        q = face[start[v]:start[v + 1]]; n = N[q]; k = (n @ n.T > 0.7) * w[q][None, :]; C[order[start[v]:start[v + 1]]] = k @ n
    C /= np.maximum(np.linalg.norm(C, axis=1), 1e-12)[:, None]; col = me.color_attributes.get('ao'); ao = np.ones(nf * 3)
    if col: c = np.zeros(nf * 3 * 4, np.float32); col.data.foreach_get('color', c); ao = c.reshape(-1, 4)[:, 0]
    # Smooth the openness over corners that share a place and a direction, otherwise the bake looks speckled.
    m = np.repeat(M, 3); key = np.concatenate([np.round(P[T.ravel()] * 20000), np.round(C * 30), m[:, None]], 1).astype(np.int64); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); n = len(u); cnt = np.bincount(inv, minlength=n); first = np.full(n, -1); first[inv[::-1]] = np.arange(len(inv))[::-1]
    a = np.bincount(inv, ao, n) / cnt; I = inv.reshape(-1, 3); E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); hid = a < 0.09
    # Corners that sit inside another part are black and would smear over the visible face: they take the shade of their neighbours instead.
    for _ in range(12):
        ok = ~hid[E[:, 1]]; s = np.bincount(E[ok, 0], a[E[ok, 1]], n); c = np.bincount(E[ok, 0], minlength=n); g = hid & (c > 0)
        if not g.any(): break
        a[g] = s[g] / c[g] * 0.86; hid[g] = False
    return dict(p=P[T.ravel()][first], n=C[first], ao=a, m=m[first] // 2, e=m[first] % 2, i=inv.reshape(-1, 3))
class Pack:
    """One file of models: 14 bytes a corner (place, direction, openness, material, edge) and 16 or 32 bit triangles."""
    def __init__(s): s.head = {}; s.blob = bytearray()
    def add(s, name, a, **extra):
        lo, hi = a['p'].min(0), a['p'].max(0); k = max((hi - lo).max(), 1e-6) / 65535; n = len(a['p']); V = np.zeros(n, dtype=[('p', '<u2', 3), ('m', 'u1'), ('e', 'u1'), ('n', 'i1', 3), ('a', 'u1')]); V['p'] = np.round((a['p'] - lo) / k); V['n'] = np.round(a['n'] * 127); V['a'] = np.clip(np.round(a['ao'] * 255), 0, 255); V['m'] = a['m']; V['e'] = a['e'] * 255
        big = n > 65535; I = a['i'].astype('<u4' if big else '<u2')
        while len(s.blob) % 4: s.blob.append(0)
        at = len(s.blob); s.blob += V.tobytes()
        while len(s.blob) % 4: s.blob.append(0)
        s.head[name] = dict(at=at, n=n, lo=[round(float(v), 5) for v in lo], k=float(k), ix=len(s.blob), tri=len(I), big=int(big), **extra); s.blob += I.tobytes()
    def save(s, path):
        open(path + '.bin', 'wb').write(s.blob); json.dump(s.head, open(path + '.json', 'w'), separators=(',', ':')); print(path, len(s.blob) // 1024, 'KB', {k: v['tri'] for k, v in s.head.items()})
