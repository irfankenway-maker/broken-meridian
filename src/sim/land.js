// The piece of the ring you fight on: its shape, everything solid on it, and the questions the game asks of it (how high, what is in the way, how to walk there).
import { dice, clamp, lerp, smooth } from '../rng.js';
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm2 = (x, y, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return s; };
// The places of the run, in order. Each is a circle; between them runs a path.
export const PLACES = [
  { name: 'The Landing', x: 0, z: 0, r: 11, y: 0 }, { name: 'The Steps', x: 2, z: -44, r: 23, y: 0.5 }, { name: 'The Colonnade', x: -20, z: -106, r: 26, y: 3.6 }, { name: 'The Clock Yard', x: 8, z: -168, r: 27, y: 7 }, { name: 'The Crown', x: 0, z: -240, r: 36, y: 11 },
];
export const X0 = -100, Z0 = -312, NX = 181, NZ = 361; // the height grid, one metre apart
const near = (x, z) => { let best = 1e9, at = null; for (let i = 0; i < PLACES.length - 1; i++) { const A = PLACES[i], B = PLACES[i + 1], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (L * L), 0, 1), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; const a = A.r * 0.82, b = L - B.r * 0.82; at = { px, d, y: lerp(A.y, B.y, smooth(a, b, t * L)) }; } } return at; };
export function edge(x, z) { let s = 1e9; const add = (d) => { const k = 5, h = clamp(0.5 + 0.5 * (s - d) / k, 0, 1); s = lerp(s, d, h) - k * h * (1 - h); }; for (const p of PLACES) add(Math.hypot(x - p.x, z - p.z) - p.r); add(near(x, z).d - 6.5); return s + (n2(x * 0.13, z * 0.13) - 0.5) * 5; }
function shape(x, z) {
  const c = near(x, z), s = edge(x, z), y = c.y + (fbm2(x * 0.055 + 40, z * 0.055) - 0.47) * 2.2 * smooth(0.5, -9, s) * 0.8 + (n2(x * 0.4, z * 0.4) - 0.5) * 0.12; if (s <= 0) return y;
  let fall = smooth(-0.35, 0.35, (x - c.px) / Math.max(c.d, 1)); fall = Math.max(fall, smooth(-262, -280, z)); fall *= 1 - smooth(4, 16, z);
  const ridge = Math.abs(fbm2(x * 0.045, z * 0.045 + 5, 5) - 0.47) * 2, up = Math.pow(s, 0.92) * (1.9 + ridge * 1.6) * smooth(0, 2.2, s) + (fbm2(x * 0.21, z * 0.21, 3) - 0.4) * Math.min(s, 6) * 0.9, down = -Math.pow(s, 1.55) * (1.0 + ridge * 1.6) - (fbm2(x * 0.16, z * 0.16 + 9, 4) - 0.35) * Math.min(s * 1.6, 26);
  return y + lerp(Math.min(up, 46 + ridge * 20), Math.max(down, -190), fall);
}
// Every kind of thing that stands on the land and the boxes you bump into: [x, y, z of the middle, half sizes].
export const PARTS = {
  pillar: [[0, 4.6, 0, 0.85, 4.6, 0.85]], stump: [[0, 1.2, 0, 0.85, 1.2, 0.85]], wall: [[0, 1.8, 0, 3, 1.8, 0.36]], half: [[0, 0.58, 0, 1.6, 0.58, 0.36]], block: [[0, 0.6, 0, 1.05, 0.6, 0.62]], crate: [[0, 0.55, 0, 0.55, 0.55, 0.55]],
  plate: [[0, 1.4, 0, 4, 1.4, 4]], ramp: [], arch: [[-4.3, 3.6, 0, 0.8, 3.6, 0.8], [4.3, 3.6, 0, 0.8, 3.6, 0.8], [0, 7.6, 0, 5.2, 0.9, 0.8]], rock: [[0, 0.7, 0, 1.0, 0.8, 0.85]], gate: [[-8.1, 5, 0, 1.3, 5, 1.0], [8.1, 5, 0, 1.3, 5, 1.0]], chest: [[0, 0.42, 0, 0.75, 0.42, 0.45]], rib: [], tower: [], shard: [],
};
export class Land {
  constructor() {
    this.H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) this.H[j * NX + i] = shape(X0 + i, Z0 + j);
    this.E = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) this.E[j * NX + i] = edge(X0 + i, Z0 + j);
    this.boxes = []; this.ramps = []; this.things = []; this.far = []; this.layout(); this.grid();
  }
  // Height of the bare ground.
  soil(x, z) { const a = clamp(x - X0, 0, NX - 1.001), b = clamp(z - Z0, 0, NZ - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, H = this.H, k = j * NX + i; return f + g < 1 ? H[k] + (H[k + 1] - H[k]) * f + (H[k + NX] - H[k]) * g : H[k + NX + 1] + (H[k + NX] - H[k + NX + 1]) * (1 - f) + (H[k + 1] - H[k + NX + 1]) * (1 - g); }
  // How far outside the walkable land a point is; negative inside.
  edge(x, z) { const a = clamp(x - X0, 0, NX - 1.001), b = clamp(z - Z0, 0, NZ - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, E = this.E, k = j * NX + i; return (E[k] * (1 - f) + E[k + 1] * f) * (1 - g) + (E[k + NX] * (1 - f) + E[k + NX + 1] * f) * g; }
  slope(x, z) { return Math.hypot(this.soil(x + 0.7, z) - this.soil(x - 0.7, z), this.soil(x, z + 0.7) - this.soil(x, z - 0.7)) / 1.4; }
  put(part, x, z, yaw = 0, o = {}) {
    const s = o.s ?? 1, y = (o.at ?? this.soil(x, z)) + (o.y ?? 0), T = { part, x, y, z, yaw, s, tilt: o.tilt ?? 0, roll: o.roll ?? 0, id: this.things.length }; this.things.push(T); const c = Math.cos(yaw), n = Math.sin(yaw);
    for (const [bx, by, bz, hx, hy, hz] of PARTS[part]) this.boxes.push({ x: x + (bx * c + bz * n) * s, y: y + by * s, z: z + (-bx * n + bz * c) * s, hx: hx * s, hy: hy * s + 0.02, hz: hz * s, c, s: n, r: Math.hypot(hx, hz) * s, part, T });
    if (part === 'ramp') this.ramps.push({ x, y, z, c, s: n, w: 1.75, l: 3, h: 2.8 }); return T;
  }
  // A raised plate with a ramp up to one of its sides (0..3, quarter turns).
  deck(x, z, yaw, side, y = -0.35) { const P = this.put('plate', x, z, yaw, { y }), a = yaw + side * Math.PI / 2; this.put('ramp', x + Math.sin(a) * 6.95, z + Math.cos(a) * 6.95, a, { at: P.y }); return P; }
  layout() {
    const r = dice(77), P = PLACES, at = (p, a, d) => [p.x + Math.sin(a) * d, p.z - Math.cos(a) * d], put = (...a) => this.put(...a);
    // The Landing
    put('gate', 0, -14.5, 0, { y: -0.4 }); put('crate', -3.4, -5, 0.4); put('crate', -4.5, -4.2, 0.9); put('crate', -3.8, -4.6, 0.2, { y: 1.1 }); put('stump', 6.5, -6, 0.2, { y: -0.3 }); put('rock', -7.5, 2, 0.4, { s: 1.6, y: -0.3 }); put('rib', -24, 12, 0.6, { y: -6 }); put('rib', -26, -6, 0.75, { y: -6 });
    // The Steps: low cover, one raised plate
    { const p = P[1]; const D = this.deck(-10, -50, 0.12, 1); for (const [x, z, a, k] of [[4, -30, 0.1, 'half'], [-5, -33, -0.3, 'block'], [10, -37, 0.5, 'wall'], [3, -42, 0, 'half'], [-1, -47, 1.3, 'block'], [13, -47, 1.4, 'half'], [7, -52, -0.2, 'half'], [15, -55, 0.3, 'block'], [-2, -58, 0.1, 'wall'], [8, -61, -0.4, 'half'], [-15, -40, 0.7, 'stump'], [18, -41, 0, 'stump']]) put(k, x, z, a, { y: -0.12 }); put('crate', -10.5, -51, 0.3, { at: D.y + 2.8 }); put('half', -10.4, -46.9, 0.12, { at: D.y + 2.8 }); put('rock', 12, -30, 1, { s: 1.5, y: -0.3 }); put('rock', -16, -56, 2, { s: 2.2, y: -0.5 }); put('rib', -30, -34, 0.9, { y: -5 }); put('rib', -33, -54, 1.05, { y: -5 }); put('shard', 29, -52, 0.4, { at: 6, tilt: 0.5, s: 1.3 }); }
    put('arch', -7, -72, -0.34, { y: -0.4 });
    // The Colonnade: two rows of pillars, a plate in the middle
    { const p = P[2], yaw = -0.34; const L = (x, z) => [p.x + x * Math.cos(yaw) + z * Math.sin(yaw), p.z - x * Math.sin(yaw) + z * Math.cos(yaw)]; for (const x of [-11, 11]) for (let i = 0; i < 6; i++) { const [a, b] = L(x, 19 - i * 7.6), broke = [2, 5, 7, 10].includes(i + (x > 0 ? 6 : 0)); put(broke ? 'stump' : 'pillar', a, b, yaw, { y: -0.4 }); if (broke) { const [c, d] = L(x + r.range(-3, 3), 19 - i * 7.6 + 3); put('block', c, d, r.range(-1, 1), { y: -0.2 }); } }
      const [a, b] = L(0, -2), D = this.deck(a, b, yaw, 0); for (const [x, z, k, t] of [[-4, 12, 'half', 0], [5, 14, 'half', 0.3], [0, 9.5, 'block', 1.5], [-7, 2, 'block', 0.2], [7, 0, 'half', 1.5], [-5, -10, 'half', 0.1], [5, -12, 'wall', 0], [-16, 6, 'half', 1.5], [16.5, 4, 'half', 1.5], [-15, -9, 'wall', 1.4], [17, -9, 'block', 0.7], [0, -17, 'half', 0]]) { const [u, v] = L(x, z); put(k, u, v, yaw + t, { y: -0.12 }); }
      const [e, f] = L(-1.8, -4.6); put('half', e, f, yaw, { at: D.y + 2.8 }); const [g, h] = L(2.4, -0.6); put('crate', g, h, 0.4, { at: D.y + 2.8 }); put('rib', -52, -96, 1.2, { y: -6 }); put('rib', -52, -118, 1.4, { y: -6 }); put('tower', -78, -120, 0.4, { at: 6, tilt: 0.16 }); put('rock', -39, -90, 0.3, { s: 2.4, y: -0.6 }); }
    put('arch', -7.5, -138, 0.42, { y: -0.4 });
    // The Clock Yard: rings of broken wall around a stopped mechanism
    { const p = P[3]; for (let i = 0; i < 7; i++) { if (i === 0 || i === 3) continue; const a = (i / 7) * Math.PI * 2 + 0.35, [x, z] = at(p, a, 11); put(i % 2 ? 'wall' : 'half', x, z, -a, { y: -0.15 }); } for (let i = 0; i < 9; i++) { if (i === 4 || i === 5 || i === 0) continue; const a = (i / 9) * Math.PI * 2 + 0.2, [x, z] = at(p, a, 20.5); put(i % 3 ? 'stump' : 'pillar', x, z, a, { y: -0.4 }); }
      const D = this.deck(p.x + 13.5, p.z - 6, 0.5, 0); put('half', p.x + 11.6, p.z - 6.4, 0.5 + Math.PI / 2, { at: D.y + 2.8 }); put('block', p.x, p.z + 4, 0.2, { y: -0.1 }); put('block', p.x - 3.2, p.z - 3.5, 1.1, { y: -0.1 }); put('block', p.x + 4.4, p.z - 2.2, 2.2, { y: -0.1 }); put('half', p.x - 15, p.z + 4, 1.2, { y: -0.1 }); put('half', p.x - 14, p.z - 9, -0.8, { y: -0.1 }); put('block', p.x - 6, p.z - 17, 0.3, { y: -0.1 }); put('half', p.x + 5, p.z + 16, 0.1, { y: -0.1 }); put('rib', -28, -160, 1.5, { y: -6 }); put('rib', -30, -182, 1.7, { y: -6 }); put('shard', 46, -176, 1.2, { at: 14, tilt: -0.4, s: 1.8 }); put('shard', 40, -148, 2.2, { at: 3, tilt: 0.9, s: 1.0 }); }
    put('arch', 5, -200, 0.1, { y: -0.4 });
    // The Crown: where the Glazier stands
    { const p = P[4]; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.31, [x, z] = at(p, a, 25); put(i % 3 === 1 ? 'stump' : 'pillar', x, z, a, { y: -0.4 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.55, [x, z] = at(p, a, 14.5); put(i % 2 ? 'half' : 'block', x, z, -a, { y: -0.1 }); } for (const [a, d] of [[2.6, 30], [3.7, 30], [1.2, 31], [5.1, 31]]) { const [x, z] = at(p, a, d); put('half', x, z, -a, { y: -0.1 }); }
      put('tower', 4, -300, 0.3, { at: 34, tilt: -1.05, roll: 0.25, s: 1.35 }); for (let i = 0; i < 9; i++) put('shard', r.range(-30, 34), -r.range(284, 318), r.range(0, 6), { at: r.range(16, 58), tilt: r.range(-1, 1), roll: r.range(-1, 1), s: r.range(0.35, 1.1) }); put('rib', -44, -232, 1.5, { y: -8 }); put('rib', -42, -254, 1.75, { y: -8 }); }
    for (let i = 0; i < 26; i++) { const p = P[1 + (i % 4)], a = r.range(2.2, 5.6) + (i % 4 === 3 ? 0.6 : 0), [x, z] = at(p, -a + Math.PI * 2, p.r + r.range(-2.5, 4)); if (edge(x, z) > -3) put('rock', x, z, r.range(0, 6), { s: r.range(0.9, 2.6), y: -0.4 }); }
    // Islands that drift beyond the edge.
    for (const [x, y, z, s] of [[105, -38, -70, 15], [150, -10, -150, 22], [92, 22, -214, 9], [190, 30, -300, 30], [70, -52, -320, 17], [-60, -30, -400, 24], [130, -64, 10, 18]]) this.far.push({ x, y, z, s, yaw: r.range(0, 6) });
  }
  // Highest thing to stand on at a point that is not above `top`.
  floor(x, z, top = 1e9) {
    let y = this.soil(x, z); for (const b of this.near(x, z)) { const t = b.y + b.hy; if (t <= y || t > top) continue; const dx = x - b.x, dz = z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c; if (Math.abs(u) <= b.hx + 0.12 && Math.abs(v) <= b.hz + 0.12) y = t; }
    for (const q of this.ramps) { const dx = x - q.x, dz = z - q.z, u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c; if (Math.abs(u) > q.w || Math.abs(v) > q.l + 0.2) continue; const t = q.y + q.h * clamp((q.l - v) / (q.l * 2), 0, 1); if (t > y && t <= top) y = t; } return y;
  }
  near(x, z) { return this.cells?.[((z - Z0) >> 3) * 24 + ((x - X0) >> 3)] ?? this.boxes; }
  // Pushes a standing body (circle of radius r between y and y + h) out of everything solid.
  push(p, r, h, step = 0.5) { for (const b of this.near(p.x, p.z)) { if (b.y + b.hy <= p.y + step || b.y - b.hy >= p.y + h) continue; const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (b.r + r) ** 2) continue; const u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, cu = clamp(u, -b.hx, b.hx), cv = clamp(v, -b.hz, b.hz); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv); if (d >= r) continue; if (d < 1e-5) { const a = b.hx - Math.abs(u), c = b.hz - Math.abs(v); if (a < c) { nu = Math.sign(u) || 1; nv = 0; d = -a; } else { nu = 0; nv = Math.sign(v) || 1; d = -c; } } else { nu /= d; nv /= d; } const k = r - d; p.x += (nu * b.c + nv * b.s) * k; p.z += (-nu * b.s + nv * b.c) * k; p.hit = b; }
    for (const q of this.ramps) { const dx = p.x - q.x, dz = p.z - q.z, u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c; if (Math.abs(u) > q.w + r || Math.abs(v) > q.l + r) continue; const t = q.y + q.h * clamp((q.l - clamp(v, -q.l, q.l)) / (q.l * 2), 0, 1); if (t <= p.y + step || q.y >= p.y + h) continue; const a = q.w + r - Math.abs(u), c = v < 0 ? q.l + r + v : 1e9; const g = Math.sign(u) || 1; if (a < c) { p.x += g * q.c * a; p.z += -g * q.s * a; } else { p.x += -q.s * c; p.z += -q.c * c; } } }
  // A straight line through the world. Gives how far it got, and what it hit.
  ray(x, y, z, a, b, c, max = 200, out = {}) {
    let t = max; out.box = null; out.nx = out.nz = 0; out.ny = 1; out.soil = false;
    for (const q of this.boxes) { const dx = x - q.x, dy = y - q.y, dz = z - q.z, along = -(dx * a + dy * b + dz * c), R = q.r + q.hy; if (along < -R || along - R > t) continue; const cx = dx + a * along, cy = dy + b * along, cz = dz + c * along; if (cx * cx + cy * cy + cz * cz > R * R) continue; const u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c, e = a * q.c - c * q.s, f = a * q.s + c * q.c; let lo = 0, hi = t, ax = 0, sg = 0, ok = true;
      for (const [o, d, h, k] of [[u, e, q.hx, 1], [dy, b, q.hy, 2], [v, f, q.hz, 3]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) { ok = false; break; } continue; } let n = (-h - o) / d, m = (h - o) / d, s = -1; if (n > m) { const w = n; n = m; m = w; s = 1; } if (n > lo) { lo = n; ax = k; sg = s; } if (m < hi) hi = m; if (lo > hi) { ok = false; break; } }
      if (ok && ax && lo < t) { t = lo; out.box = q; out.ny = ax === 2 ? sg : 0; const nu = ax === 1 ? sg : 0, nv = ax === 3 ? sg : 0; out.nx = nu * q.c + nv * q.s; out.nz = -nu * q.s + nv * q.c; } }
    let s = 0, last = 0, ground = (px, pz, py) => { let h = this.soil(px, pz); for (const q of this.ramps) { const dx = px - q.x, dz = pz - q.z; if (dx * dx + dz * dz > 13) continue; const u = dx * q.c - dz * q.s, v = dx * q.s + dz * q.c; if (Math.abs(u) <= q.w && Math.abs(v) <= q.l) h = Math.max(h, q.y + q.h * (q.l - v) / (q.l * 2)); } return h; };
    while (s < t) { const px = x + a * s, py = y + b * s, pz = z + c * s, g = py - ground(px, pz); if (g < 0) { let lo = last, hi = s; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (y + b * m < ground(x + a * m, z + c * m)) hi = m; else lo = m; } t = lo; out.box = null; out.soil = true; const e = 0.4, qx = x + a * t, qz = z + c * t, gx = ground(qx - e, qz) - ground(qx + e, qz), gz = ground(qx, qz - e) - ground(qx, qz + e), L = Math.hypot(gx, 2 * e, gz); out.nx = gx / L; out.ny = 2 * e / L; out.nz = gz / L; break; } last = s; s += clamp(g * 0.55, 0.22, 6); }
    out.t = t; out.hit = t < max - 1e-6; out.x = x + a * t; out.y = y + b * t; out.z = z + c * t; return out;
  }
  sees(x, y, z, a, b, c) { const dx = a - x, dy = b - y, dz = c - z, L = Math.hypot(dx, dy, dz); return this.ray(x, y, z, dx / L, dy / L, dz / L, L, this.tmp ??= {}).t >= L - 0.05; }
  // Where hunters can walk: one height for every square metre, and how to get from one to the next.
  grid() {
    this.cells = Array.from({ length: 24 * 48 }, () => []); for (const b of this.boxes) { const R = b.r + 1.5; for (let j = Math.max(0, (b.z - R - Z0) >> 3); j <= Math.min(47, (b.z + R - Z0) >> 3); j++) for (let i = Math.max(0, (b.x - R - X0) >> 3); i <= Math.min(23, (b.x + R - X0) >> 3); i++) this.cells[j * 24 + i].push(b); }
    this.W = new Float32Array(NX * NZ); this.ok = new Uint8Array(NX * NZ); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const x = X0 + i, z = Z0 + j, k = j * NX + i, s = this.H[k]; if (Math.abs(this.H[k + 1] - this.H[k - 1]) > 2.1 || Math.abs(this.H[k + NX] - this.H[k - NX]) > 2.1 || this.E[k] > 0.5) continue; const y = this.floor(x, z, s + 3.4); this.W[k] = y; const p = { x, y, z }; let free = true; for (const b of this.near(x, z)) { if (b.y + b.hy <= y + 0.5 || b.y - b.hy >= y + 1.9) continue; const dx = x - b.x, dz = z - b.z, u = Math.abs(dx * b.c - dz * b.s) - b.hx, v = Math.abs(dx * b.s + dz * b.c) - b.hz; if (Math.max(u, v) < 0.42) { free = false; break; } } if (free && y > s + 0.6 && !this.top(x, z, y)) free = false; this.ok[k] = free ? 1 : 0; }
  }
  top(x, z, y) { for (const b of this.near(x, z)) if (b.part === 'plate' && Math.abs(b.y + b.hy - y) < 0.06) return true; for (const q of this.ramps) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) <= q.w && Math.abs(dx * q.s + dz * q.c) <= q.l + 0.2) return true; } return false; }
  cell(x, z) { return clamp(Math.round(z - Z0), 0, NZ - 1) * NX + clamp(Math.round(x - X0), 0, NX - 1); }
  // The nearest place to stand to a point.
  free(x, z, r = 6) { let b = -1, bd = 1e9; const i0 = Math.round(x - X0), j0 = Math.round(z - Z0); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = i0 + i, c = j0 + j; if (a < 1 || c < 1 || a >= NX - 1 || c >= NZ - 1 || !this.ok[c * NX + a]) continue; const d = i * i + j * j; if (d < bd) { bd = d; b = c * NX + a; } } return b; }
  spot(k) { return { x: X0 + (k % NX), y: this.W[k], z: Z0 + ((k / NX) | 0) }; }
  // Shortest walk between two places (A*), as a short list of corners.
  way(x, z, a, b, most = 2600) {
    const S = this.free(x, z, 3), G = this.free(a, b, 4); if (S < 0 || G < 0) return null; const gx = G % NX, gz = (G / NX) | 0; this.g ??= new Float32Array(NX * NZ); this.from ??= new Int32Array(NX * NZ); this.mark ??= new Int32Array(NX * NZ); const m = (this.turn = (this.turn ?? 0) + 1), g = this.g, from = this.from, mark = this.mark, heap = [], hk = []; const up = (k, f) => { let i = heap.length; heap.push(k); hk.push(f); while (i) { const p = (i - 1) >> 1; if (hk[p] <= f) break; heap[i] = heap[p]; hk[i] = hk[p]; i = p; } heap[i] = k; hk[i] = f; }, pop = () => { const k = heap[0], e = heap.pop(), f = hk.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= f) break; heap[i] = heap[c]; hk[i] = hk[c]; i = c; } heap[i] = e; hk[i] = f; } return k; };
    const H = (k) => { const dx = Math.abs(k % NX - gx), dz = Math.abs(((k / NX) | 0) - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); }; g[S] = 0; from[S] = -1; mark[S] = m; up(S, H(S)); let n = 0, best = S, bh = H(S);
    while (heap.length && n++ < most) { const k = pop(); if (k === G) { best = k; break; } const h = H(k); if (h < bh) { bh = h; best = k; } for (const [d, c] of STEPS) { const q = k + d; if (!this.ok[q] || Math.abs(this.W[q] - this.W[k]) > 0.75) continue; if (c > 1 && (!this.ok[k + DX[d]] || !this.ok[k + d - DX[d]])) continue; const v = g[k] + c; if (mark[q] === m && g[q] <= v) continue; mark[q] = m; g[q] = v; from[q] = k; up(q, v + H(q)); } }
    const path = []; for (let k = best; k >= 0; k = from[k]) path.push(k); path.reverse(); const out = [this.spot(path[0])]; let i = 0; while (i < path.length - 1) { let j = Math.min(path.length - 1, i + 12); while (j > i + 1 && !this.straight(path[i], path[j])) j--; i = j; out.push(this.spot(path[i])); } out.shift(); return out;
  }
  straight(a, b) { const x0 = a % NX, z0 = (a / NX) | 0, x1 = b % NX, z1 = (b / NX) | 0, n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2; let w = this.W[a]; for (let i = 1; i <= n; i++) { const k = Math.round(z0 + (z1 - z0) * i / n) * NX + Math.round(x0 + (x1 - x0) * i / n); if (!this.ok[k] || Math.abs(this.W[k] - w) > 0.75) return false; w = this.W[k]; } return true; }
}
const STEPS = [[1, 1], [-1, 1], [NX, 1], [-NX, 1], [NX + 1, 1.414], [NX - 1, 1.414], [-NX + 1, 1.414], [-NX - 1, 1.414]], DX = { [NX + 1]: 1, [NX - 1]: -1, [-NX + 1]: 1, [-NX - 1]: -1 };
