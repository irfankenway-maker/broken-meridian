// Cut glass: convex shapes made of flat faces, and how they break. A shape is a list of faces, each a loop of [x, y, z].
// Nothing here draws, so it is tested in node.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mid = (pts) => { const c = [0, 0, 0]; for (const p of pts) for (let i = 0; i < 3; i++) c[i] += p[i] / pts.length; return c; };

// The tightest convex shape around some points. Few points, so every plane through three of them is tried.
export function hull(pts) {
  const faces = [], seen = [], eps = 1e-5, c = mid(pts), n = pts.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let N = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i])); if (Math.hypot(...N) < 1e-9) continue; N = unit(N); let d = dot(N, pts[i]);
    if (dot(N, c) > d) { N = N.map((v) => -v); d = -d; }
    if (seen.some((s) => Math.abs(s[3] - d) < eps * 4 && dot(s, N) > 1 - 1e-6) || pts.some((p) => dot(N, p) > d + eps)) continue;
    seen.push([...N, d]);
    const on = pts.filter((p) => Math.abs(dot(N, p) - d) < eps * 3), m = mid(on), u = unit(sub(on[0], m)), w = cross(N, u);
    faces.push(on.map((p) => [Math.atan2(dot(sub(p, m), w), dot(sub(p, m), u)), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]));
  }
  return faces;
}

// Keeps the side of a shape where N·p <= d and closes the cut. The closing face is marked as inside glass.
export function slice(shape, N, d) {
  const out = [], rim = []; let cut = false;
  for (const f of shape) {
    const keep = []; keep.inner = f.inner;
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length], x = dot(N, a) - d, y = dot(N, b) - d;
      if (x <= 0) keep.push(a); else cut = true;
      if ((x < 0 && y > 0) || (x > 0 && y < 0)) { const t = x / (x - y), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; keep.push(p); rim.push(p); } else if (x === 0) rim.push(a);
    }
    if (keep.length > 2) out.push(keep);
  }
  if (!cut) return shape; if (!out.length) return [];
  const pts = []; for (const p of rim) if (!pts.some((q) => Math.hypot(...sub(p, q)) < 1e-6)) pts.push(p);
  if (pts.length > 2) { const m = mid(pts), u = unit(sub(pts[0], m)), w = cross(N, u), cap = pts.map((p) => [Math.atan2(dot(sub(p, m), w), dot(sub(p, m), u)), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); cap.inner = true; out.push(cap); }
  return out;
}

const box = (shape) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of shape) for (const p of f) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } return [lo, hi]; };
const holds = (shape, p) => shape.every((f) => { const N = cross(sub(f[1], f[0]), sub(f[2], f[0])); return dot(N, sub(p, f[0])) <= 1e-9; });
export const middle = (shape) => mid(shape.flat());

// Breaks a shape into about n pieces that fit together exactly. `near` pulls the pieces smaller towards a point, as a real impact does.
export function shatter(shape, n, r, near = null) {
  const [lo, hi] = box(shape), seeds = [];
  for (let i = 0; i < n * 40 && seeds.length < n; i++) { let p = [r.range(lo[0], hi[0]), r.range(lo[1], hi[1]), r.range(lo[2], hi[2])]; if (near && i % 2) { const k = r() * r(); p = p.map((v, q) => near[q] + (v - near[q]) * k); } if (holds(shape, p)) seeds.push(p); }
  if (seeds.length < 2) return [shape];
  return seeds.map((s, i) => { let c = shape; for (let j = 0; j < seeds.length && c.length; j++) { if (i === j) continue; const N = unit(sub(seeds[j], s)), m = mid([s, seeds[j]]); c = slice(c, N, dot(N, m)); } return c; }).filter((c) => c.length > 3);
}

// A long cut stone along an axis from a to b. rings: [how far along 0..1, width, depth].
export function gem(a, b, rings, sides, r, rough = 0.12, turn = 0) {
  const ax = unit(sub(b, a)), side = unit(cross(ax, Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), dep = cross(ax, side), pts = [];
  const jag = Array.from({ length: sides }, () => [1 + (r() - 0.5) * 2 * rough, (r() - 0.5) * rough * 1.6]); // the same for every ring, so the long faces stay flat and clean
  rings.forEach(([t, w, d]) => { const c = a.map((v, q) => v + (b[q] - v) * t); if (w < 1e-4) { pts.push(c); return; } for (let k = 0; k < sides; k++) { const g = turn + (k / sides) * Math.PI * 2 + jag[k][1], q = jag[k][0], u = Math.cos(g) * w * q, v = Math.sin(g) * d * q; pts.push(c.map((x, j) => x + side[j] * u + dep[j] * v)); } });
  return hull(pts);
}

// Turns broken shapes into arrays for the graphics card. parts: [{ bone, pieces: [shape] }].
// Every face is a fan around its middle, and knows how far each point is from a cut edge (info z) and from a place where it can break (info w, -1 on faces inside the glass).
export function mesh(parts) {
  const pos = [], nor = [], core = [], info = [], pieces = [], same = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-5;
  for (const part of parts) for (const shape of part.pieces) {
    const id = pieces.length, c = middle(shape), inner = shape.filter((f) => f.inner); let size = 0; for (const f of shape) for (const p of f) size = Math.max(size, Math.hypot(...sub(p, c)));
    pieces.push({ bone: part.bone, c, size, part: part.name });
    const nrm = shape.map((f) => unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))));
    for (let q = 0; q < shape.length; q++) {
      const f = shape[q], m = mid(f), N = nrm[q];
      for (let i = 0; i < f.length; i++) {
        const a = f[i], b = f[(i + 1) % f.length], e = unit(sub(b, a)), w = sub(m, a), t = dot(w, e), reach = Math.hypot(...sub(w, e.map((v) => v * t))), broken = !f.inner && inner.some((g) => g.some((p) => same(p, a)) && g.some((p) => same(p, b)));
        const flat = !broken && !f.inner && shape.some((g, j) => j !== q && !g.inner && dot(nrm[j], N) > 0.93 && g.some((p) => same(p, a)) && g.some((p) => same(p, b))); // two faces that hardly turn show no edge
        for (const [p, k] of [[m, 1], [a, 0], [b, 0]]) { pos.push(...p); nor.push(...N); core.push(...c); info.push(part.bone, id, broken || flat ? 1 : k * reach, f.inner ? -1 : broken ? k * reach : 1); }
      }
    }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), core: new Float32Array(core), info: new Float32Array(info), pieces, count: pos.length / 3 };
}
