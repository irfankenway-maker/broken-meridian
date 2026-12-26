// Builds the bodies of the peoples that are not made of glass. The pieces are cut the same way, so shots, cracks and breaking work as they do on the hunters; what is added here is a skin: round flesh or cut stone, and small things that grow on it.
import { dice } from '../rng.js';
import { gem, shatter, mesh } from './crystal.js';
import { B, mirror } from './bodies.js';
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (v) => v * v * (3 - 2 * v), f = s(x - i), g = s(y - j), h = s(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(hash(i, j, k), hash(i + 1, j, k), f), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), f), g), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), f), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), f), g), h); };
// Kinds of skin. Reef: flesh, shell, light, tentacle. Stone: stone, gold, light, dark metal.
export const SKIN = { flesh: 0, shell: 1, light: 2, feeler: 3, stone: 0, gold: 1, dark: 3 };
export class Maker {
  constructor(h, seed) { this.h = h; this.r = dice(seed); this.parts = []; this.extra = []; }
  // A rounded or cut limb from a to b. rings: [how far along, width, depth], as shares of the height.
  S(a, b, rings, sides = 8, rough = 0.05, turn = 0) { return gem(a, b, rings.map(([t, w, d]) => [t, w * this.h, (d ?? w) * this.h]), sides, this.r, rough, turn); }
  add(name, bone, shape, n = 1, skin = 0) { this.parts.push({ name, bone, skin, pieces: n > 1 ? shatter(shape, n, this.r) : [shape] }); }
  two(name, L, R, shape, n, skin) { this.add(name, L, shape, n, skin); this.add(name, R, mirror(shape), n, skin); }
  // A bent feeler: from a point along a direction, curling towards `curl`. sway: how far its tip swings.
  feeler(bone, at, dir, len, thick, o = {}) { this.extra.push({ bone, at, dir: unit(dir), len, thick, curl: o.curl ?? [0, 0, 0], skin: o.skin ?? 3, tip: o.tip ?? 0, sway: o.sway ?? 1, sides: o.sides ?? 5, segs: o.segs ?? 5, near: o.near }); }
  // Scatters small things over the outside of the parts with these names.
  sprout(names, n, make) { (this.grow ??= []).push({ names, n, make }); }
  done(J, o = {}) {
    const { parts, h } = this, M = mesh(parts), skinOf = [], partOf = []; parts.forEach((p, i) => p.pieces.forEach(() => { skinOf.push(p.skin ?? 0); partOf.push(i); }));
    let D = { pos: M.pos, nor: M.nor, core: M.core, info: M.info }; if (o.soft) D = soften(D, partOf, o.soft * h, 1 / (o.grain ?? 0.09) / h);
    const n = D.pos.length / 3, skin = new Float32Array(n * 4); for (let i = 0; i < n; i++) { skin[i * 4] = skinOf[Math.round(D.info[i * 4 + 1])]; skin[i * 4 + 3] = 1; } const A = { pos: [], nor: [], core: [], info: [], skin: [] };
    for (const G of this.grow ?? []) { const T = []; for (let i = 0; i < n; i += 3) if (D.info[i * 4 + 3] >= 0 && G.names.includes(M.pieces[Math.round(D.info[i * 4 + 1])].part)) { const p = (k) => [D.pos[(i + k) * 3], D.pos[(i + k) * 3 + 1], D.pos[(i + k) * 3 + 2]], a = p(0), b = p(1), c = p(2), N = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); T.push([Math.hypot(...N), a, b, c, unit(N), Math.round(D.info[i * 4 + 1])]); }
      const all = T.reduce((q, t) => q + t[0], 0); for (let k = 0; k < G.n && all > 0; k++) { let q = this.r() * all, t = T[0]; for (const u of T) { q -= u[0]; if (q <= 0) { t = u; break; } } const u = this.r(), v = this.r() * (1 - u), at = [0, 1, 2].map((j) => t[1][j] * (1 - u - v) + t[2][j] * u + t[3][j] * v), e = G.make(at, t[4], this.r); if (e) this.extra.push({ skin: 2, tip: 0, sway: 0, sides: 6, segs: 3, curl: [0, 0, 0], ...e, at: e.at ?? at, dir: unit(e.dir ?? t[4]), bone: M.pieces[t[5]].bone, near: t[5] }); } }
    for (const e of this.extra) feel(A, e, M.pieces);
    const cat = (a, b) => { const c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; }; const out = { pieces: M.pieces, pos: cat(D.pos, A.pos), nor: cat(D.nor, A.nor), core: cat(D.core, A.core), info: cat(D.info, A.info), skin: cat(skin, A.skin) }; out.count = out.pos.length / 3;
    const pane = out.pieces.map((p, i) => (p.part === 'pane' ? i : -1)).filter((i) => i >= 0);
    return { M: out, J, h, ember: { bone: o.emberBone ?? B.chest, at: o.ember, r: o.r * h }, need: 0, pane: pane.length ? pane : null, ...(o.flags?.plan ? { giant: 1 } : null), ...o.flags };
  }
}
// Round flesh: normals that run smoothly over every outer face, one more cut of every triangle, and small lumps.
function soften(D, partOf, lump, f) {
  const n = D.pos.length / 3, map = new Map(), key = (i) => `${partOf[Math.round(D.info[i * 4 + 1])]},${Math.round(D.pos[i * 3] * 5000)},${Math.round(D.pos[i * 3 + 1] * 5000)},${Math.round(D.pos[i * 3 + 2] * 5000)}`, K = [];
  for (let i = 0; i < n; i++) { if (D.info[i * 4 + 3] < 0) { K.push(null); continue; } const k = key(i); K.push(k); const v = map.get(k) ?? map.set(k, [0, 0, 0]).get(k); for (let j = 0; j < 3; j++) v[j] += D.nor[i * 3 + j]; }
  const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = K[i] ? unit(map.get(K[i])) : [D.nor[i * 3], D.nor[i * 3 + 1], D.nor[i * 3 + 2]]; nor.set(v, i * 3); }
  const O = { pos: [], nor: [], core: [], info: [] }, G = (A, i, w) => Array.from({ length: w }, (_, j) => A[i * w + j]), put = (v) => { const [p, N, c, q] = v, k = q[3] < 0 ? 0 : (n3(p[0] * f + 9, p[1] * f + 5, p[2] * f + 3) - 0.5) * lump * 2; O.pos.push(p[0] + N[0] * k, p[1] + N[1] * k, p[2] + N[2] * k); O.nor.push(...N); O.core.push(...c); O.info.push(...q); };
  const half = (a, b) => { const p = a[0].map((v, j) => (v + b[0][j]) / 2), N = unit(a[1].map((v, j) => v + b[1][j])), q = a[3].map((v, j) => (j === 3 && (v < 0 || b[3][3] < 0) ? -1 : (v + b[3][j]) / 2)); if (q[3] >= 0) { const da = (p[0] - a[0][0]) * a[1][0] + (p[1] - a[0][1]) * a[1][1] + (p[2] - a[0][2]) * a[1][2], db = (p[0] - b[0][0]) * b[1][0] + (p[1] - b[0][1]) * b[1][1] + (p[2] - b[0][2]) * b[1][2]; for (let j = 0; j < 3; j++) p[j] -= (da * a[1][j] + db * b[1][j]) * 0.5 * 0.75; } return [p, N, a[2], q]; };
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => [G(D.pos, i + k, 3), G(nor, i + k, 3), G(D.core, i + k, 3), G(D.info, i + k, 4)]); if (a[3][3] < 0) { put(a); put(b); put(c); continue; } const x = half(a, b), y = half(b, c), z = half(c, a); for (const t of [a, x, z, x, b, y, z, y, c, x, y, z]) put(t); }
  return { pos: new Float32Array(O.pos), nor: new Float32Array(O.nor), core: new Float32Array(O.core), info: new Float32Array(O.info) };
}
// One small thing that grows on a piece: a feeler, a bulb, a spine. It hangs on the nearest piece of its bone and goes when that goes.
function feel(A, e, pieces) {
  let id = e.near ?? -1; if (id < 0) { let bd = 1e9; pieces.forEach((p, i) => { if (p.bone !== e.bone) return; const d = Math.hypot(p.c[0] - e.at[0], p.c[1] - e.at[1], p.c[2] - e.at[2]); if (d < bd) { bd = d; id = i; } }); } const c = pieces[id].c;
  const N = e.segs, K = e.sides, rows = []; let p = [...e.at], d = [...e.dir]; for (let i = 0; i <= N; i++) { const t = i / N, bulb = e.tip ? Math.max(0, 1 - Math.abs(t - 0.86) / 0.17) : 0, w = e.shape ? e.shape(t) * e.thick : e.thick * (1 - t * 0.82) + e.tip * Math.sqrt(bulb) * (t < 1 ? 1 : 0.2); const s = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), q = cross(d, s); rows.push({ p: [...p], s, q, w: i === N && !e.shape ? 0.0004 : w, t, d: [...d] }); d = unit([d[0] + e.curl[0] / N, d[1] + e.curl[1] / N, d[2] + e.curl[2] / N]); for (let j = 0; j < 3; j++) p[j] += d[j] * e.len / N; }
  const V = (i, k) => { const R = rows[i], g = k / K * Math.PI * 2, x = Math.cos(g), y = Math.sin(g), n = [0, 1, 2].map((j) => R.s[j] * x + R.q[j] * y), a = rows[Math.max(0, i - 1)], b = rows[Math.min(N, i + 1)], sl = (a.w - b.w) / (e.len / N * 2 + 1e-6); return { p: R.p.map((v, j) => v + n[j] * R.w), n: unit(n.map((v, j) => v + R.d[j] * sl)), t: R.t }; };
  const put = (v) => { A.pos.push(...v.p); A.nor.push(...v.n); A.core.push(...c); A.info.push(e.bone, id, 1, 1); A.skin.push(e.tip && v.t > 0.66 ? 2 : e.skin, v.t, e.sway * e.len * v.t * v.t, 1); };
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = V(i, k), b = V(i, k + 1), x = V(i + 1, k), y = V(i + 1, k + 1); for (const v of [a, b, y, a, y, x]) put(v); }
}
export { B, mirror };
