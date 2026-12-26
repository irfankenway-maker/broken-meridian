// The road to the Crown: five places on one path, with a fight in each and the Glazier at the end.
import { dice, clamp, lerp, smooth } from '../../rng.js'; import { n2, fbm2 } from '../noise.js';
// The places of the run, in order. Each is a circle; between them runs a path.
export const PLACES = [
  { name: 'The Landing', x: 0, z: 0, r: 11, y: 0 }, { name: 'The Steps', x: 2, z: -44, r: 23, y: 0.5 }, { name: 'The Colonnade', x: -20, z: -106, r: 26, y: 3.6 }, { name: 'The Clock Yard', x: 8, z: -168, r: 27, y: 7 }, { name: 'The Crown', x: 0, z: -240, r: 36, y: 11 },
];
const X0 = -100, Z0 = -312, NX = 181, NZ = 361; // the height grid, one metre apart
const near = (x, z) => { let best = 1e9, at = null; for (let i = 0; i < PLACES.length - 1; i++) { const A = PLACES[i], B = PLACES[i + 1], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (L * L), 0, 1), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; const a = A.r * 0.82, b = L - B.r * 0.82; at = { px, d, y: lerp(A.y, B.y, smooth(a, b, t * L)) }; } } return at; };
function edge(x, z) { let s = 1e9; const add = (d) => { const k = 5, h = clamp(0.5 + 0.5 * (s - d) / k, 0, 1); s = lerp(s, d, h) - k * h * (1 - h); }; for (const p of PLACES) add(Math.hypot(x - p.x, z - p.z) - p.r); add(near(x, z).d - 6.5); add(Math.hypot(x - 8.8, z + 14.5) - 4.5); return s + (n2(x * 0.13, z * 0.13) - 0.5) * 5; }
function shape(x, z) {
  const c = near(x, z), s = edge(x, z), y = c.y + (fbm2(x * 0.055 + 40, z * 0.055) - 0.47) * 2.2 * smooth(0.5, -9, s) * 0.8 + (n2(x * 0.4, z * 0.4) - 0.5) * 0.12; if (s <= 0) return y;
  let fall = smooth(-0.35, 0.35, (x - c.px) / Math.max(c.d, 1)); fall = Math.max(fall, smooth(-262, -280, z)); fall *= 1 - smooth(4, 16, z) * (1 - smooth(16, 52, x + (fbm2(x * 0.06 + 9, z * 0.06) - 0.5) * 26));
  const ridge = Math.abs(fbm2(x * 0.045, z * 0.045 + 5, 5) - 0.47) * 2, up = Math.pow(s, 0.92) * (1.9 + ridge * 1.6) * smooth(0, 2.2, s) + (fbm2(x * 0.21, z * 0.21, 3) - 0.4) * Math.min(s, 6) * 0.9, down = -Math.pow(s, 1.55) * (1.0 + ridge * 1.6) - (fbm2(x * 0.16, z * 0.16 + 9, 4) - 0.35) * Math.min(s * 1.6, 26);
  return y + lerp(Math.min(up, 46 + ridge * 20), Math.max(down, -190), fall);
}
function layout(L) {
  const r = dice(77), P = PLACES, at = (p, a, d) => [p.x + Math.sin(a) * d, p.z - Math.cos(a) * d], put = (...a) => L.put(...a);
  // The Landing
  put('gate', 0, -14.5, 0, { y: -0.4 }); put('crate', -3.4, -5, 0.4); put('crate', -4.5, -4.2, 0.9); put('crate', -3.8, -4.6, 0.2, { y: 1.1 }); put('stump', 6.5, -6, 0.2, { y: -0.3 }); put('rock', -7.5, 2, 0.4, { s: 1.6, y: -0.3 }); put('rib', -24, 12, 0.6, { y: -6 }); put('rib', -26, -6, 0.75, { y: -6 });
  // The Steps: low cover, one raised plate
  { const p = P[1]; const D = L.deck(-10, -50, 0.12, 1); for (const [x, z, a, k] of [[4, -30, 0.1, 'half'], [-5, -33, -0.3, 'block'], [10, -37, 0.5, 'wall'], [3, -42, 0, 'half'], [-1, -47, 1.3, 'block'], [13, -47, 1.4, 'half'], [7, -52, -0.2, 'half'], [15, -55, 0.3, 'block'], [-2, -58, 0.1, 'wall'], [8, -61, -0.4, 'half'], [-15, -40, 0.7, 'stump'], [18, -41, 0, 'stump']]) put(k, x, z, a, { y: -0.12 }); put('crate', -10.5, -51, 0.3, { at: D.y + 2.8 }); put('half', -10.4, -46.9, 0.12, { at: D.y + 2.8 }); put('rock', 12, -30, 1, { s: 1.5, y: -0.3 }); put('rock', -16, -56, 2, { s: 2.2, y: -0.5 }); put('rib', -30, -34, 0.9, { y: -5 }); put('rib', -33, -54, 1.05, { y: -5 }); put('shard', 29, -52, 0.4, { at: 6, tilt: 0.5, s: 1.3 }); }
  put('arch', -7, -72, -0.34, { y: -0.4 });
  // The Colonnade: two rows of pillars, a plate in the middle
  { const p = P[2], yaw = -0.34; const to = (x, z) => [p.x + x * Math.cos(yaw) + z * Math.sin(yaw), p.z - x * Math.sin(yaw) + z * Math.cos(yaw)]; for (const x of [-11, 11]) for (let i = 0; i < 6; i++) { const [a, b] = to(x, 19 - i * 7.6), broke = [2, 5, 7, 10].includes(i + (x > 0 ? 6 : 0)); put(broke ? 'stump' : 'pillar', a, b, yaw, { y: -0.4 }); if (broke) { const [c, d] = to(x + r.range(-3, 3), 19 - i * 7.6 + 3); put('block', c, d, r.range(-1, 1), { y: -0.2 }); } }
    const [a, b] = to(0, -2), D = L.deck(a, b, yaw, 0); for (const [x, z, k, t] of [[-4, 12, 'half', 0], [5, 14, 'half', 0.3], [0, 9.5, 'block', 1.5], [-7, 2, 'block', 0.2], [7, 0, 'half', 1.5], [-5, -10, 'half', 0.1], [5, -12, 'wall', 0], [-16, 6, 'half', 1.5], [16.5, 4, 'half', 1.5], [-15, -9, 'wall', 1.4], [17, -9, 'block', 0.7], [0, -17, 'half', 0]]) { const [u, v] = to(x, z); put(k, u, v, yaw + t, { y: -0.12 }); }
    const [e, f] = to(-1.8, -4.6); put('half', e, f, yaw, { at: D.y + 2.8 }); const [g, h] = to(2.4, -0.6); put('crate', g, h, 0.4, { at: D.y + 2.8 }); put('rib', -52, -96, 1.2, { y: -6 }); put('rib', -52, -118, 1.4, { y: -6 }); put('tower', -78, -120, 0.4, { at: 6, tilt: 0.16 }); put('rock', -39, -90, 0.3, { s: 2.4, y: -0.6 }); }
  put('arch', -7.5, -138, 0.42, { y: -0.4 });
  // The Clock Yard: rings of broken wall around a stopped mechanism
  { const p = P[3]; for (let i = 0; i < 7; i++) { if (i === 0 || i === 3) continue; const a = (i / 7) * Math.PI * 2 + 0.35, [x, z] = at(p, a, 11); put(i % 2 ? 'wall' : 'half', x, z, -a, { y: -0.15 }); } for (let i = 0; i < 9; i++) { if (i === 4 || i === 5 || i === 0) continue; const a = (i / 9) * Math.PI * 2 + 0.2, [x, z] = at(p, a, 20.5); put(i % 3 ? 'stump' : 'pillar', x, z, a, { y: -0.4 }); }
    const D = L.deck(p.x + 13.5, p.z - 6, 0.5, 0); put('half', p.x + 11.6, p.z - 6.4, 0.5 + Math.PI / 2, { at: D.y + 2.8 }); put('block', p.x, p.z + 4, 0.2, { y: -0.1 }); put('block', p.x - 3.2, p.z - 3.5, 1.1, { y: -0.1 }); put('block', p.x + 4.4, p.z - 2.2, 2.2, { y: -0.1 }); put('half', p.x - 15, p.z + 4, 1.2, { y: -0.1 }); put('half', p.x - 14, p.z - 9, -0.8, { y: -0.1 }); put('block', p.x - 6, p.z - 17, 0.3, { y: -0.1 }); put('half', p.x + 5, p.z + 16, 0.1, { y: -0.1 }); put('rib', -28, -160, 1.5, { y: -6 }); put('rib', -30, -182, 1.7, { y: -6 }); put('shard', 46, -176, 1.2, { at: 14, tilt: -0.4, s: 1.8 }); put('shard', 40, -148, 2.2, { at: 3, tilt: 0.9, s: 1.0 }); }
  put('arch', 5, -200, 0.1, { y: -0.4 });
  // The Crown: where the Glazier stands
  { const p = P[4]; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.31, [x, z] = at(p, a, 25); put(i % 3 === 1 ? 'stump' : 'pillar', x, z, a, { y: -0.4 }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.55, [x, z] = at(p, a, 14.5); put(i % 2 ? 'half' : 'block', x, z, -a, { y: -0.1 }); } for (const [a, d] of [[2.6, 30], [3.7, 30], [1.2, 31], [5.1, 31]]) { const [x, z] = at(p, a, d); put('half', x, z, -a, { y: -0.1 }); }
    put('tower', 4, -300, 0.3, { at: 34, tilt: -1.05, roll: 0.25, s: 1.35 }); for (let i = 0; i < 9; i++) put('shard', r.range(-30, 34), -r.range(284, 318), r.range(0, 6), { at: r.range(16, 58), tilt: r.range(-1, 1), roll: r.range(-1, 1), s: r.range(0.35, 1.1) }); put('rib', -44, -232, 1.5, { y: -8 }); put('rib', -42, -254, 1.75, { y: -8 }); }
  for (let i = 0; i < 26; i++) { const p = P[1 + (i % 4)], a = r.range(2.2, 5.6) + (i % 4 === 3 ? 0.6 : 0), [x, z] = at(p, -a + Math.PI * 2, p.r + r.range(-2.5, 4)); if (edge(x, z) > -3) put('rock', x, z, r.range(0, 6), { s: r.range(0.9, 2.6), y: -0.4 }); }
  // Islands that drift beyond the edge.
  for (const [x, y, z, s] of [[105, -38, -70, 15], [150, -10, -150, 22], [92, 22, -214, 9], [190, 30, -300, 30], [70, -52, -320, 17], [-60, -30, -400, 24], [130, -64, 10, 18]]) L.far.push({ x, y, z, s, yaw: r.range(0, 6) });
}
// Barriers of glass between the places: 1 stands behind the first fight, and so on.
const VEILS = [null, { x: -7, z: -72, yaw: -0.34 }, { x: -7.5, z: -138, yaw: 0.42 }, { x: 5, z: -200, yaw: 0.1 }];
export const crown = {
  id: 'crown', name: 'The Crown', X0, Z0, NX, NZ, places: PLACES, shape, edge, layout, veils: VEILS, start: { x: 0, z: 5, yaw: 0 }, crate: [2.8, -6.5, -0.5], mood: 'gold', rain: { x: 8, y: 7, z: -168, r: 25, h: 11, n: 1500 },
  box: [[-52, -6, -285], [48, 30, 14]], mid: [-6, 8, -140], // what the picture of shadows has to hold
};
