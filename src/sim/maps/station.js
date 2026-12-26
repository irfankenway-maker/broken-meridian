// Tether Station: home. A paved square on a splinter of the ring, held in place by four great cables. Nobody shoots here.
import { dice, clamp, lerp } from '../../rng.js'; import { n2, fbm2 } from '../noise.js';
const PLACES = [{ id: 'square', name: 'Tether Station', x: 0, z: 3, r: 30, y: 0 }, { id: 'dock', name: 'The Drop', x: 0, z: -28, r: 9, y: 0 }];
const X0 = -62, Z0 = -72, NX = 125, NZ = 135;
const slab = (x, z, cx, cz, hx, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
export function edge(x, z) { const a = slab(x, z, 0, 5, 30, 25, 13), b = slab(x, z, 0, -28, 7.5, 10, 5), k = 5, h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h) + (n2(x * 0.16, z * 0.16) - 0.5) * 2.6; }
export function shape(x, z) { const s = edge(x, z), y = -0.24 + (fbm2(x * 0.12, z * 0.12 + 7) - 0.47) * 0.5 * clamp((s + 11) / 8, 0, 1); if (s <= 0) return y; const ridge = Math.abs(fbm2(x * 0.05 + 3, z * 0.05, 4) - 0.47) * 2; return Math.max(y - Math.pow(s, 1.55) * (0.8 + ridge * 1.6) - (fbm2(x * 0.18, z * 0.18 + 9, 4) - 0.35) * Math.min(s * 1.4, 16), -120); }
// Who lives here: where they stand, which way they look, how close is close enough, and what they do for you.
export const PEOPLE = [
  { id: 'ilse', x: 2.15, z: -4.1, yaw: -0.25, r: 3.3, page: 'map', does: 'Where to?' },
  { id: 'bo', x: -10.6, z: 3.4, yaw: Math.PI / 2 - 0.1, r: 3.3, page: 'bench', does: "Bo's bench" },
  { id: 'quill', x: 10.6, z: 2.4, yaw: -Math.PI / 2 - 0.1, r: 3.3, page: 'shelf', does: 'Guns, wares and moments' },
  { id: 'gate', x: 0, z: -20.6, yaw: 0, r: 4.2, page: 'map', does: 'Drop' },
];
// Where the lamp posts stand: x, z, which way they lean, and whether their light falls on things around them.
export const LAMPS = [[-5.4, -8.6, 0.6, 1], [5.4, -8.6, -0.6, 1], [-6.6, 8.2, 1.6, 1], [6.4, 8.0, -1.6, 1], [-7.2, -1.8, 1.4, 0], [7.0, -2.6, -1.4, 0], [-3.4, 15.4, 0.8, 0], [3.4, 15.4, -0.8, 0], [-3.4, -22.4, 0.5, 1], [3.4, -31.2, -0.5, 0]];
function layout(L) {
  const r = dice(41), put = (...a) => L.put(...a);
  // The square: carved plates, laid so that you walk on their tops.
  for (const x of [-16, -8, 0, 8, 16]) for (const z of [-12, -4, 4, 12]) put('plate', x, z, Math.round(r() * 3) * Math.PI / 2, { at: -2.8 }); put('plate', 0, 20, 0, { at: -2.8 }); put('plate', 0, -20, 0, { at: -2.8 }); put('plate', 0, -28, Math.PI / 2, { at: -2.8 });
  // Ilse's table, with the gate behind it and the open sky behind that.
  put('table', 0, -5.4, 0.2, { at: 0 }); put('gate', 0, -15.2, 0, { at: 0, y: -0.3, s: 0.86 }); put('skiff', 0, -27.6, Math.PI, { at: 0 });
  // Bo's shed.
  put('shed', -13.2, 3.4, Math.PI / 2, { at: 0 }); put('bench', -13.3, 3.2, Math.PI / 2, { at: 0 }); put('crate', -8.5, -1.9, 0.3, { at: 0 }); put('crate', -9.7, -2.3, 1.1, { at: 0 }); put('crate', -9.1, -2.1, 0.7, { at: 1.1 }); put('buoy', -8.4, 8.9, 0.4, { at: 0, y: 0.1, tilt: 0.12, s: 0.8 });
  // Quill's shelf, under a roof of its own.
  put('shelf', 13.1, 2.4, -Math.PI / 2, { at: 0 }); put('arch', 13.3, 2.4, Math.PI / 2, { at: 0, s: 0.62 }); put('stall', 11.6, 8.8, -Math.PI / 2 - 0.2, { at: 0 }); put('crate', 11.8, -2.2, 0.5, { at: 0 }); put('crate', 10.9, -3.0, 1.0, { at: 0, s: 0.8 });
  // Houses around the square.
  for (const [k, x, z, a] of [['tall', -20.5, -7.5, Math.PI / 2], ['house', -17.5, 14, Math.PI / 2 + 0.25], ['house', 19, -8.5, -Math.PI / 2], ['tall', 18.5, 14, -Math.PI / 2 - 0.3], ['house', -9.5, 22, Math.PI - 0.15], ['house', 10, 22.5, Math.PI + 0.15], ['tall', 20.5, 3.2, -Math.PI / 2]]) put(k, x, z, a, { at: 0, y: -0.4 });
  put('barge', -26.5, 4, 0.12, { at: -0.8, tilt: 0.02, roll: 0.05 }); put('crane', 12.6, -15.6, 0.5, { at: -0.4 }); put('stall', -5.2, 13.3, 2.5, { at: 0 });
  // Red trees in round beds, the way the ring people kept them.
  for (const [x, z, s] of [[-10.2, -11.6, 0.85], [6.9, 12.6, 0.72], [-6.0, 4.9, 0.55]]) { put('bed', x, z, r() * 6, { s: 0.55 + s * 0.55, at: 0 }); put('tree', x, z, r() * 6, { s, at: 0.12 }); }
  for (const [x, z, a] of LAMPS) put('lamp', x, z, a, { at: 0 });
  for (const [x, z, a] of [[-6.8, -17.2, 0], [6.6, -17.2, 0], [-14.2, -16.8, 0.1], [-24.4, -4, 1.5], [25, 9, 1.6], [0, 25.4, 0]]) put('half', x, z, a, { y: 0.05 }); for (const [x, z] of [[-3.7, -30.8], [3.7, -24.0], [3.7, -20.0]]) put('bollard', x, z, 0, { at: 0, y: -0.1 }); for (const [x, z, a] of [[5.2, 5.2, 0.4], [15.8, -3.4, 0.7], [-14.9, -4.8, 0.2]]) put('block', x, z, a, { at: 0, s: 0.72 });
  for (const q of PEOPLE) if (q.id !== 'gate') L.boxes.push({ x: q.x, y: 0.9, z: q.z, hx: 0.36, hy: 0.95, hz: 0.36, c: 1, s: 0, r: 0.51, part: 'person' });
  for (let i = 0; i < 11; i++) { const a = -1.9 + i * 0.36, d = r.range(120, 330); L.far.push({ x: Math.sin(a) * d, y: r.range(-70, 34), z: -Math.cos(a) * d, s: r.range(12, 34), yaw: r() * 6 }); }
}
const WARM = [5.2, 2.7, 1.05];
export const station = {
  id: 'station', name: 'Tether Station', models: ['tide', 'station'], X0, Z0, NX, NZ, places: PLACES, people: PEOPLE, shape, edge, layout, start: { x: -0.4, z: 14.5, yaw: -0.05 }, strings: [[0, 1], [4, 2], [5, 3], [2, 6], [3, 7], [4, 0], [5, 1]], posts: LAMPS,
  // x, y, z, how far it reaches, colour. The first few are lamp posts; then Bo's lamp, Quill's shelf and the table.
  lamps: [...LAMPS.filter((l) => l[3]).map(([x, z, a]) => [x + Math.sin(a) * 0.78, 3.3, z + Math.cos(a) * 0.78, 9, WARM]), [-11.9, 2.6, 2.6, 8, [8, 4.4, 1.8]], [-13.6, 2.5, 5.6, 7, [5, 2.6, 1.0]], [11.7, 2.7, 2.4, 6.5, [5, 2.7, 1.1]], [0, 1.5, -5.4, 4, [0.22, 1.3, 1.2]], [1.4, 2.6, -2.0, 5, [3.2, 1.9, 0.9]], [0, 1.6, -22.8, 6, [0.4, 2.4, 2.3]]], mood: 'dusk', grass: 5200, blade: [0.30, 0.25, 0.12], stones: 500,
  ground: { rock: [0.60, 0.62, 0.70], soil: [0.78, 0.76, 0.76], mossA: [0.62, 0.60, 0.40], mossB: [0.44, 0.56, 0.48], mossy: 0.02 }, paint: { shell: [0.52, 0.49, 0.45], trim: [0.50, 0.15, 0.06], steel: [0.12, 0.19, 0.20], grip: [0.17, 0.125, 0.09], glow: [1.0, 0.62, 0.26] }, wear: { moss: 0.35, glow: 2.6 }, paints: { tree: { trim: [0.95, 0.15, 0.045] }, stall: { trim: [0.10, 0.26, 0.30] }, skiff: { shell: [0.62, 0.60, 0.55], trim: [0.55, 0.17, 0.05], glow: [0.25, 0.95, 0.88] }, table: { glow: [0.25, 0.95, 0.88] } },
  box: [[-44, -6, -44], [44, 24, 40]], mid: [0, 4, -2],
};
