// The Last Bell: a stair that goes down the underside of the ring, four places on it, and a round floor over nothing where the Toller waits.
import { dice, clamp, lerp, smooth } from '../../rng.js'; import { n2, fbm2 } from '../noise.js';
export const PLACES = [
  { name: 'The Last Stair', x: 0, z: 0, r: 11, y: 0 }, { name: 'The Rope Yard', x: 6, z: -48, r: 22, y: -3.5 }, { name: 'The Four Bells', x: -16, z: -110, r: 23, y: -8 }, { name: 'The Dark Nave', x: 12, z: -178, r: 23, y: -13 }, { name: 'The Edge', x: 0, z: -252, r: 27, y: -18 },
];
const X0 = -104, Z0 = -330, NX = 201, NZ = 381;
const near = (x, z) => { let best = 1e9, at = null; for (let i = 0; i < PLACES.length - 1; i++) { const A = PLACES[i], B = PLACES[i + 1], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (L * L), 0, 1), px = A.x + dx * t, pz = A.z + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; const a = A.r * 0.82, b = L - B.r * 0.82; at = { px, d, y: lerp(A.y, B.y, smooth(a, b, t * L)) }; } } return at; };
// The last floor is a true circle; everything before it is broken.
function edge(x, z) { let s = 1e9; const add = (d, k = 5) => { const h = clamp(0.5 + 0.5 * (s - d) / k, 0, 1); s = lerp(s, d, h) - k * h * (1 - h); }; for (const p of PLACES) add(Math.hypot(x - p.x, z - p.z) - p.r); add(near(x, z).d - 6); add(Math.hypot(x + 6.9, z + 16) - 4); const T = PLACES[4], w = smooth(T.r + 10, T.r - 2, Math.hypot(x - T.x, z - T.z)); return s + (n2(x * 0.13, z * 0.13) - 0.5) * 5 * (1 - w); }
function shape(x, z) {
  const c = near(x, z), s = edge(x, z), T = PLACES[4], flat = smooth(T.r + 3, T.r - 5, Math.hypot(x - T.x, z - T.z)), y = c.y + ((fbm2(x * 0.055 + 80, z * 0.055 + 13) - 0.47) * 1.9 * smooth(0.5, -9, s) * 0.8 + (n2(x * 0.4, z * 0.4) - 0.5) * 0.12) * (1 - 0.85 * flat); if (s <= 0) return y;
  // Open to the left on the way down, a gorge at the Nave, and open on every side at the end.
  let fall = smooth(0.35, -0.35, (x - c.px) / Math.max(c.d, 1)); fall *= smooth(-158, -138, z); fall = Math.max(fall, smooth(-208, -226, z)); fall *= 1 - smooth(4, 16, z) * (1 - smooth(16, 52, -x + (fbm2(x * 0.06 + 9, z * 0.06) - 0.5) * 26));
  const ridge = Math.abs(fbm2(x * 0.045 + 3, z * 0.045 + 25, 5) - 0.47) * 2, up = Math.pow(s, 0.95) * (2.2 + ridge * 1.8) * smooth(0, 2.2, s) + (fbm2(x * 0.21, z * 0.21, 3) - 0.4) * Math.min(s, 6) * 0.9, down = -Math.pow(s, 1.7) * (1.3 + ridge * 1.6) - (fbm2(x * 0.16, z * 0.16 + 9, 4) - 0.35) * Math.min(s * 1.6, 26);
  return y + lerp(Math.min(up, 40 + ridge * 20), Math.max(down, -190), fall);
}
// Where the bells hang: four in the third place, four on the Toller's own floor.
export const BELLS = { yard: [[-31, -113], [-22.5, -122.5], [-10, -123], [-1, -114]], floor: [[-17.5, -253], [-8, -262.5], [8, -262.5], [17.5, -253]] };
export const LEAD = [[-12, -124], [-6, -140], [3, -153], [9, -166], [12, -178]];
function layout(L) {
  const r = dice(191), P = PLACES, at = (p, a, d) => [p.x + Math.sin(a) * d, p.z - Math.cos(a) * d], put = (...a) => L.put(...a);
  put('gate', 1.6, -15, -0.12, { y: -0.4 }); put('crate', 4.2, -5, 0.4); put('crate', 5.1, -4.0, 0.9); put('stump', -6.5, -6, 0.2, { y: -0.3 }); put('rock', 7.6, 2, 0.4, { s: 1.6, y: -0.3 }); put('rib', -26, 6, -0.5, { y: -8 });
  // The Rope Yard: two rings of cover round a raised plate
  { const p = P[1], D = L.deck(p.x + 9, p.z - 5, -0.2, 3); put('half', p.x + 7, p.z - 4.4, -0.2 + Math.PI / 2, { at: D.y + 2.8 }); put('crate', p.x + 10.6, p.z - 6.6, 0.4, { at: D.y + 2.8 }); for (const [x, z, a, k] of [[-3, 13, 0.1, 'half'], [6, 12, -0.3, 'block'], [-10, 6, 1.4, 'half'], [-2, 3, 0.2, 'wall'], [-12, -4, 0.6, 'block'], [-4, -7, 0, 'half'], [2, -14, 0.4, 'block'], [-9, -14, -0.4, 'half'], [13, 9, 1.2, 'half']]) put(k, p.x + x, p.z + z, a, { y: -0.12 }); for (const [x, z] of [[-14, 11], [15, 2], [10, -16], [-16, -10]]) put(x > 0 ? 'pillar' : 'stump', p.x + x, p.z + z, r.range(0, 6), { y: -0.4 }); put('rib', -34, -44, -0.8, { y: -9 }); put('rib', -40, -66, -1.0, { y: -9 }); }
  put('arch', -5, -79, 0.34, { y: -0.4 });
  // The Four Bells: an open round with low cover, so that all four can be seen at once
  { const p = P[2]; for (const [x, z, a, k] of [[-6, 12, 0.2, 'half'], [5, 13, -0.2, 'half'], [0, 6, 0, 'block'], [-11, 3, 1.2, 'half'], [11, 3, -1.2, 'half'], [-5, -3, 0.4, 'half'], [6, -4, -0.3, 'half']]) put(k, p.x + x, p.z + z, a, { y: -0.12 }); for (const [x, z] of [[-17, 10], [17, 9], [-19, -8]]) put('pillar', p.x + x, p.z + z, r.range(0, 6), { y: -0.4 }); put('rib', -58, -104, -1.3, { y: -10 }); put('rib', -60, -126, -1.5, { y: -10 }); put('tower', -84, -140, 0.8, { at: -18, tilt: 0.2 }); }
  put('arch', -6, -137, -0.38, { y: -0.4 });
  // The Dark Nave: pillars left and right of a long floor
  { const p = P[3]; for (const x of [-10, 10]) for (let i = 0; i < 5; i++) { const broke = (i + (x > 0 ? 1 : 0)) % 3 === 1; put(broke ? 'stump' : 'pillar', p.x + x, p.z + 15 - i * 7.4, 0, { y: -0.4 }); } for (const [x, z, a, k] of [[-4, 9, 0, 'half'], [5, 6, 0.2, 'half'], [0, 0, 1.5, 'block'], [-6, -5, 0.1, 'half'], [6, -8, -0.1, 'wall'], [-1, -13, 0, 'half'], [15, 3, 1.5, 'half'], [-15, -2, 1.5, 'half']]) put(k, p.x + x, p.z + z, a, { y: -0.12 }); }
  put('arch', 7, -212, 0.17, { y: -0.4 });
  // The Toller's floor: eight broken pillars at the rim, low walls to stand behind
  { const p = P[4]; for (const a of [2.1, 2.6, 3.7, 4.2]) { const [x, z] = at(p, a, 23); put('pillar', x, z, a, { y: -0.4 }); } for (const [x, z, a] of [[-11, 10, 0.3], [11, 10, -0.3], [0, 4, 0], [-14, -2, 0.8], [14, -2, -0.8], [-5, 17, 0.1], [6, 17, -0.1]]) put('half', p.x + x, p.z + z, a, { y: -0.1 }); put('block', p.x - 5.5, p.z - 5, 0.4, { y: -0.1 }); put('block', p.x + 5.5, p.z - 5, -0.4, { y: -0.1 });
    for (const [x, z, y, a, t] of [[-58, -246, -34, -1.4, 0.1], [58, -250, -34, 1.4, -0.1], [-50, -286, -30, -0.8, 0], [52, -288, -30, 0.8, 0]]) put('rib', x, z, a, { at: y, tilt: t, s: 1.3 }); put('tower', -62, -322, 0.5, { at: -40, tilt: 0.12, s: 1.5 }); put('tower', 66, -316, -0.6, { at: -46, tilt: -0.16, s: 1.5 }); for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; put('shard', s * r.range(30, 62), -r.range(262, 322), r.range(0, 6), { at: r.range(-16, 34), tilt: r.range(-1, 1), roll: r.range(-1, 1), s: r.range(0.4, 1.3) }); } }
  for (let i = 0; i < 28; i++) { const p = P[1 + (i % 3)], a = r.range(0, 6.283), [x, z] = at(p, a, p.r + r.range(-2.5, 4)); if (edge(x, z) > -3) put('rock', x, z, r.range(0, 6), { s: r.range(0.9, 2.6), y: -0.4 }); }
  for (const [x, y, z, s] of [[-120, -58, -60, 18], [-170, -20, -150, 24], [-110, 14, -230, 10], [-190, 20, -330, 30], [120, -72, -340, 20], [90, -40, -430, 24], [-60, -80, -420, 17]]) L.far.push({ x, y, z, s, yaw: r.range(0, 6) });
}
const lamp = (x, y, z, r = 11, k = 1) => [x, y, z, r, [8.5 * k, 4.3 * k, 1.5 * k]];
export const bell = {
  id: 'bell', name: 'The Last Bell', X0, Z0, NX, NZ, places: PLACES, shape, edge, layout, veils: [null, { x: -5, z: -79, yaw: 0.34 }, { x: -6, z: -137, yaw: -0.38 }, { x: 7, z: -212, yaw: 0.17 }], start: { x: 0, z: 5, yaw: 0 }, crate: [-2.8, -6.5, 0.5], mood: 'deep', bells: BELLS,
  lamps: [...BELLS.yard.map(([x, z]) => lamp(x, -5.2, z, 10, 0.8)), ...BELLS.floor.map(([x, z]) => lamp(x, -15.2, z, 12, 1)), lamp(4.5, -9.6, -168, 12), lamp(19.5, -9.6, -186, 12), lamp(3, 0.2, -40, 11, 0.8), lamp(15, -8, -214, 11)],
  ground: { rock: [0.50, 0.56, 0.66], soil: [0.62, 0.66, 0.74], mossA: [0.36, 0.52, 0.52], mossB: [0.30, 0.46, 0.58], mossy: -0.05 },
  box: [[-54, -26, -296], [52, 24, 14]], mid: [-2, -6, -140],
};
