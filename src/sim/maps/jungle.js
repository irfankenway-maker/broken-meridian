// The Green Lung: the garden dome that once made the air for this side of the ring. It cracked open in the last hour and never died. The living reef moved in. An open place: seven districts, all joined, no order.
import { dice, clamp, lerp, smooth } from '../../rng.js'; import { n2, fbm2 } from '../noise.js';
export const PLACES = [
  { id: 'lift', name: 'The Water Lift', x: 0, z: 98, r: 19, y: 4.4 }, { id: 'seeds', name: 'The Seed Hall', x: -60, z: 54, r: 27, y: 3.0 }, { id: 'pool', name: 'The Lantern Pools', x: 4, z: 18, r: 34, y: 0.2, bare: 1 },
  { id: 'roots', name: 'The Root Walk', x: 64, z: 50, r: 26, y: 6.0 }, { id: 'rib', name: 'The Fallen Rib', x: 76, z: -26, r: 27, y: 3.4 }, { id: 'nursery', name: 'The Nursery', x: -76, z: -30, r: 27, y: 1.8 }, { id: 'heart', name: 'The Old Heart', x: 0, z: -76, r: 33, y: 1.2 },
];
const X0 = -140, Z0 = -140, NX = 281, NZ = 281, SEA = 0, W = Object.fromEntries(PLACES.map((p) => [p.id, p]));
// The dome: middle, how wide, and the way its hole looks.
export const DOME = { x: 0, y: -26, z: 0, r: 158, hole: [0.30, 0.66, -0.69] };
const ROADS = [['lift', 'seeds', 7], ['lift', 'roots', 7], ['lift', 'pool', 8], ['seeds', 'pool', 9], ['seeds', 'nursery', 8], ['roots', 'pool', 8], ['roots', 'rib', 8], ['rib', 'pool', 9], ['rib', 'heart', 9], ['nursery', 'pool', 9], ['nursery', 'heart', 9], ['pool', 'heart', 13]].map(([a, b, w]) => [W[a], W[b], w]);
const road = (x, z, A, B) => { const dx = B.x - A.x, dz = B.z - A.z, t = clamp(((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - A.x - dx * t, z - A.z - dz * t); };
export function edge(x, z) { let s = 1e9; const add = (d) => { const k = 6, h = clamp(0.5 + 0.5 * (s - d) / k, 0, 1); s = lerp(s, d, h) - k * h * (1 - h); }; for (const p of PLACES) add(Math.hypot(x - p.x, z - p.z) - p.r); for (const [a, b, w] of ROADS) add(road(x, z, a, b) - w); return s + (n2(x * 0.09 + 5, z * 0.09) - 0.5) * 5; }
function lay(x, z) { let a = 0, b = 0; for (const p of PLACES) { const d = Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r * 0.62) + 1.5, w = 1 / (d * d * d); a += w; b += w * p.y; } return b / a; }
export function shape(x, z) {
  const s = edge(x, z); let y = lay(x, z) + (fbm2(x * 0.06 + 31, z * 0.06 + 8) - 0.47) * 3.4 + (n2(x * 0.5, z * 0.5) - 0.5) * 0.12; y = y < 0.34 ? SEA : y - 0.34 * smooth(1.3, 0.34, y);
  if (s <= 0) return y; const over = Math.max(0, s - 2), ridge = Math.abs(fbm2(x * 0.045 + 13, z * 0.045 + 7, 5) - 0.47) * 2, far = Math.hypot(x, z);
  return lerp(y + Math.min(over * (0.55 + ridge * 0.6), 17) + (fbm2(x * 0.2, z * 0.2, 3) - 0.4) * Math.min(over, 6) * 0.6, -60, smooth(150, 176, far));
}
// Where a crate can lie hidden, and where a moment from that hour still hangs.
const CRATES = [[-83, 66, 1.2], [-41, 76, -2.6], [-34, 28, 0.6], [30, 41, 2.9], [84, 66, -2.2], [47, 73, 2.4], [100, -34, -1.6], [58, -48, 0.5], [-100, -40, 1.5], [-60, -53, -0.4], [-27, -96, 0.5], [30, -92, -0.4], [16, 110, -2.8], [34, -4, -1.4]];
const MOMENTS = [[-10, 1.5, 104], [-74, 1.6, 44], [14, 1.7, 26], [76, 1.6, 62], [86, 1.6, -16], [-90, 1.6, -20], [20, 1.6, -90], [-20, 1.7, 40]];
// Lamps that the big plants carry: place, reach, colour.
const LAMPS = [[-4, 5.5, 88, 17, 'teal'], [-62, 6, 58, 20, 'rose'], [-20, 4.5, 20, 19, 'teal'], [22, 4.5, 6, 19, 'teal'], [60, 8.5, 46, 20, 'gold'], [76, 6.5, -34, 18, 'rose'], [-82, 5, -36, 20, 'gold'], [-62, 5, -20, 17, 'teal'], [-16, 5.5, -66, 21, 'rose'], [18, 5.5, -88, 21, 'teal'], [4, 5, 48, 16, 'rose'], [36, 5, -52, 17, 'gold']];
const LIGHT = { teal: [0.9, 3.4, 3.0], rose: [3.2, 0.9, 2.3], gold: [3.6, 2.2, 0.6] };
function layout(L) {
  const r = dice(4711), put = (...a) => L.put(...a), at = (p, a, d) => [p.x + Math.sin(a) * d, p.z - Math.cos(a) * d], claim = [], free = (x, z, d) => claim.every((c) => Math.hypot(c[0] - x, c[1] - z) > d + c[2]), keep = (x, z, d) => claim.push([x, z, d]);
  for (const [x, z] of CRATES) keep(x, z, 2.5); for (const [x, , z] of MOMENTS) keep(x, z, 1.6);
  // A bunch of lanterns under every lamp, with room to walk around it.
  for (const [x, , z] of LAMPS) { put('lantern', x, z, r() * 6, { s: r.range(1.35, 1.6) }); put('lantern', x + 1.3, z + 0.8, r() * 6, { s: r.range(0.9, 1.1) }); keep(x, z, 2.2); }
  const ring = (p, n, d, list, o = {}) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (o.off ?? 0.3), [x, z] = at(p, a, d + (i % 2) * (o.wave ?? 0)), k = list[i % list.length]; if (!free(x, z, 2)) continue; put(k, x, z, (o.face ?? -1) * a + (o.turn ?? 0), { y: o.y ?? -0.15, s: k === 'tubes' ? r.range(0.9, 1.25) : 1 }); keep(x, z, 2.3); } };
  // The Water Lift: where you come down.
  { const p = W.lift; put('gate', 0, 121, 0, { y: -0.6, s: 1.05 }); put('crate', -6, 95, 0.4); put('crate', -6.9, 96, 0.9); put('crate', -6.4, 95.4, 0.2, { y: 1.1 }); keep(-6, 95, 2); put('half', 8, 98, 1.4, { y: -0.1 }); keep(8, 98, 2); put('stump', 13, 90, 0, { y: -0.4 }); put('pillar', -13, 88, 0, { y: -0.5 }); keep(13, 90, 2); keep(-13, 88, 2); void p; }
  // The Seed Hall: two rows of pillars, and the walls that are left between them.
  { const p = W.seeds, a = 0.6; for (let i = 0; i < 10; i++) { const u = (i % 5) * 7.4 - 14.8, v = i < 5 ? -8 : 8, x = p.x + u * Math.cos(a) + v * Math.sin(a), z = p.z - u * Math.sin(a) + v * Math.cos(a); if (!free(x, z, 1)) continue; put(i === 3 || i === 6 ? 'stump' : 'pillar', x, z, a, { y: -0.4 }); keep(x, z, 1.5); } put('arch', p.x - 17 * Math.cos(a), p.z + 17 * Math.sin(a), a + 1.571, { y: -0.4 }); keep(p.x - 17 * Math.cos(a), p.z + 17 * Math.sin(a), 5); ring(p, 6, 13, ['half', 'tubes', 'wall'], { off: 0.9 }); ring(p, 5, 21, ['block', 'tubes'], { off: 0.2 }); }
  // The Lantern Pools: still water, flat stones, tubes that stand in it.
  { const p = W.pool; ring(p, 8, 12, ['tubes', 'half', 'block'], { off: 0.5, wave: 5 }); ring(p, 9, 25, ['half', 'tubes', 'stump', 'block'], { off: 0.1, wave: 3 }); L.deck(p.x - 1, p.z - 2, 0.4, 0, -0.5); keep(p.x - 1, p.z - 2, 9); }
  // The Root Walk: high ground, the oldest trees, a deck to shoot from.
  { const p = W.roots; for (const [a, d, s] of [[0.4, 12, 1.25], [2.3, 14, 1.4], [4.3, 13, 1.15], [5.5, 20, 1.0], [3.2, 21, 1.1]]) { const [x, z] = at(p, a, d); if (free(x, z, 2)) { put('cap', x, z, r() * 6, { s, y: -0.3 }); keep(x, z, 2.6); } } L.deck(p.x + 3, p.z + 2, 1.1, 2, -0.4); keep(p.x + 3, p.z + 2, 8.5); ring(p, 7, 18, ['half', 'tubes', 'block'], { off: 1.2 }); }
  // The Fallen Rib: a piece of the dome that came down. The machines dug in around it.
  { const p = W.rib; for (let i = 0; i < 5; i++) { const x = p.x - 19 + i * 9.4, z = p.z + 7 - i * 3.6; put('wall', x, z, 0.36, { y: -0.5 + (i % 2) * 0.2, tilt: 0.06 * (i % 3 - 1) }); keep(x, z, 3); } ring(p, 7, 14, ['half', 'crate', 'block', 'half'], { off: 0.8, wave: 4 }); L.deck(p.x + 8, p.z - 10, -0.7, 1, -0.4); keep(p.x + 8, p.z - 10, 8.5); put('arch', p.x - 22, p.z - 12, 1.2, { y: -0.4 }); keep(p.x - 22, p.z - 12, 5); }
  // The Nursery: egg beds between tubes. Things sleep here.
  { const p = W.nursery; ring(p, 6, 10, ['eggs', 'tubes'], { off: 0.4 }); ring(p, 9, 19, ['tubes', 'eggs', 'half', 'eggs'], { off: 0.1, wave: 4 }); }
  // The Old Heart: a round floor where the first tree stood. The Old Bloom has taken its place.
  { const p = W.heart; keep(p.x, p.z, 7); ring(p, 9, 17.5, ['half', 'stump', 'block'], { off: 0.35 }); ring(p, 10, 26, ['pillar', 'tubes', 'wall', 'stump', 'tubes'], { off: 0.1, wave: 3, y: -0.35 }); }
  // A trail of small lights leads to every hidden crate, for whoever looks down.
  for (const [x, z] of CRATES) { const p = PLACES.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)), dx = p.x - x, dz = p.z - z, m = Math.hypot(dx, dz); for (let i = 1; i < 6; i++) { const k = i * 1.9 / m, w = Math.sin(i * 1.7) * 0.7; put('lumen', x + dx * k + dz / m * w, z + dz * k - dx / m * w, i, { s: r.range(0.7, 1.1), y: -0.03 }); } }
  // The wood itself. Big trees stand outside the paths and lean over them.
  for (let i = 0; i < 900; i++) { const x = r.range(-132, 132), z = r.range(-132, 132), s = edge(x, z), far = Math.hypot(x, z); if (s < 2.2 || s > 22 || far > 134 || !free(x, z, 3.1)) continue; put(r() < 0.62 ? 'cap' : 'palm', x, z, r() * 6.283, { s: r.range(0.85, 1.75), y: -0.6, tilt: r.range(-0.08, 0.08), roll: r.range(-0.08, 0.08) }); keep(x, z, 2.6); }
  for (let i = 0; i < 2600; i++) { const x = r.range(-130, 130), z = r.range(-130, 130), s = edge(x, z); if (s < -7 || s > 14 || !free(x, z, s > 0 ? 0.8 : 1.5)) continue; const k = r(); if (s < -0.5 && (k > 0.62 || i % 3)) continue; put(k < 0.46 ? 'frond' : k < 0.62 ? 'curl' : k < 0.84 ? 'fan' : k < 0.93 ? 'palm' : 'lantern', x, z, r() * 6.283, { s: r.range(0.75, 1.45), y: -0.1 }); keep(x, z, s > 0 ? 0.9 : 1.5); }
  for (let i = 0; i < 90; i++) { const x = r.range(-110, 110), z = r.range(-110, 112), s = edge(x, z); if (s < -14 || s > 2 || !free(x, z, 1.2)) continue; put(i % 3 ? 'frond' : 'rock', x, z, r() * 6.283, { s: r.range(0.6, 1.3), y: i % 3 ? -0.05 : -0.35 }); keep(x, z, 1.4); }
  for (let i = 0; i < 7500; i++) { const x = r.range(-125, 125), z = r.range(-125, 125), s = edge(x, z), n = fbm2(x * 0.11 + 60, z * 0.11); if (s > 9 || (s < -3 && n < 0.47) || L.soil(x, z) < 0.12) continue; if (!free(x, z, 0.2)) continue; put(n > 0.60 && i % 3 === 0 ? 'lumen' : 'fern', x, z, r() * 6.283, { s: r.range(0.7, 1.5) * (s > -3 ? 1.2 : 0.85), y: -0.04 }); }
  for (const [x, y, z, s] of [[-250, 40, -330, 26], [300, -40, -260, 34], [120, 150, -420, 18]]) L.far.push({ x, y, z, s, yaw: r.range(0, 6) });
}
export const jungle = {
  id: 'jungle', name: 'The Green Lung', open: 'The old garden dome is open', models: [], X0, Z0, NX, NZ, places: PLACES, shape, edge, layout, start: { x: 0, z: 106, yaw: 0 }, mood: 'lung', paving: 0.62, sea: SEA, crates: CRATES, moments: MOMENTS, first: 8, dome: DOME, spores: 1500,
  lamps: LAMPS.map(([x, y, z, r, c]) => [x, y + lay(x, z), z, r, LIGHT[c]]), grass: 15000, blade: [0.10, 0.34, 0.26], stones: 900,
  people: 'reef', homes: { rib: [{ rifleman: 3 }, { guard: 1, rifleman: 2 }, { siege: 1, drone: 2 }, { hammer: 1, drone: 1 }, { drone: 3, rifleman: 1 }] }, guests: [{ rifleman: 3 }, { guard: 1, rifleman: 1, drone: 1 }, { drone: 3 }, { hammer: 1 }, { prism: 2, splinter: 1 }, { splinter: 3 }],
  packs: [{ runner: 3 }, { runner: 2, spitter: 1 }, { spitter: 2, snare: 1 }, { snare: 2, runner: 2 }, { brood: 1, runner: 1 }, { shellback: 1, spitter: 1 }, { shellback: 1, runner: 2 }], names: [['shellback', 'Old Barrow'], ['brood', 'Mother of Lanterns'], ['spitter', 'Weeping Anna'], ['shellback', 'The Slow Door'], ['brood', 'Nine Hundred Sisters']], adds: { runner: 2 }, kinds: ['runner', 'spitter', 'runner', 'runner', 'shellback'],
  ground: { rock: [0.38, 0.46, 0.48], soil: [0.42, 0.40, 0.38], mossA: [0.13, 0.40, 0.30], mossB: [0.10, 0.28, 0.34], mossy: 0.22 }, paint: { shell: [0.40, 0.42, 0.38], trim: [0.12, 0.30, 0.26], glow: [0.20, 0.95, 0.75] }, wear: { moss: 1.6 },
  box: [[-118, -4, -118], [118, 30, 122]], mid: [0, 8, 0],
};
