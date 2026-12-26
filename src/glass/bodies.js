// How the glass hunters are built: joints in the standing pose (metres, facing +z) and the cut stones hung on them.
// Nothing here draws. The simulation hits the very same pieces that you see.
import { dice } from '../rng.js';
import { gem, hull, shatter, mesh, slice } from './crystal.js';
export const B = { hips: 0, chest: 1, head: 2, uarmL: 3, farmL: 4, uarmR: 5, farmR: 6, thighL: 7, shinL: 8, footL: 9, thighR: 10, shinR: 11, footR: 12, extra: 13 };
export const BONES = 14;
export const mirror = (shape) => shape.map((f) => { const g = f.map((p) => [-p[0], p[1], p[2]]).reverse(); g.inner = f.inner; return g; });
export const move = (shape, x, y, z, s = 1) => shape.map((f) => { const g = f.map((p) => [p[0] * s + x, p[1] * s + y, p[2] * s + z]); g.inner = f.inner; return g; });

// Joints for a hunter of height 1 (feet at 0, crown near 1), stretched by `wide` and `arm`.
export function joints(h, { wide = 1, arm = 1, leg = 1 } = {}) {
  const y = (v) => v * h, x = (v) => v * h * wide;
  return { hips: [0, y(0.53 * leg), 0], chest: [0, y(0.6 * leg), 0], neck: [0, y(0.83), 0.01 * h], head: [0, y(0.86), 0.02 * h], crown: [0, y(1), -0.03 * h], shoulder: [x(0.125), y(0.775), 0], elbow: [x(0.17), y(0.775 - 0.17 * arm), -0.02 * h], hand: [x(0.18), y(0.775 - 0.36 * arm), 0.05 * h], hip: [x(0.06), y(0.52 * leg), 0], knee: [x(0.07), y(0.325 * leg), 0.055 * h], ankle: [x(0.07), y(0.15 * leg), -0.065 * h], toe: [x(0.07), 0, 0.05 * h] };
}

function biped(h, seed, o) {
  const r = dice(seed), J = joints(h, o), parts = [], q = o.count || 1, k = h * (o.bulk || 1), add = (name, bone, shape, n) => parts.push({ name, bone, pieces: shatter(shape, Math.max(2, Math.round(n * q)), r) });
  const S = (a, b, rings, sides, rough, turn) => gem(a, b, rings.map(([t, w, d]) => [t, w * k, d * k]), sides, r, rough, turn);
  const off = (p, x, y, z) => [p[0] + x * h, p[1] + y * h, p[2] + z * h];
  // Chest: two tall ribs of glass that leave a gap in the middle, where the ember burns, and a dark spine behind it.
  const rib = S(off(J.chest, 0.055, -0.015, 0.0), off(J.shoulder, 0.005, 0.035, 0.0), [[0, 0.018, 0.022], [0.32, 0.05, 0.062], [0.72, 0.066, 0.07], [1, 0.03, 0.03]], 6, 0.1, 0.4);
  add('rib', B.chest, rib, 9); add('rib', B.chest, mirror(rib), 9);
  add('collar', B.chest, S(off(J.neck, -0.085, -0.03, -0.012), off(J.neck, 0.085, -0.03, -0.012), [[0, 0, 0], [0.3, 0.03, 0.045], [0.7, 0.03, 0.045], [1, 0, 0]], 5, 0.08), 5);
  add('back', B.chest, S(off(J.chest, 0, -0.02, -0.055), off(J.neck, 0, 0.0, -0.06), [[0, 0.012, 0.012], [0.45, 0.06, 0.02], [1, 0.02, 0.012]], 5, 0.1), 6);
  // Shoulder blades that float a little away from the body.
  const wing = S(off(J.shoulder, 0.02, -0.035, -0.01), off(J.shoulder, 0.07 + 0.03 * (o.wing || 1), 0.075 * (o.wing || 1), -0.035), [[0, 0.02, 0.03], [0.4, 0.034, 0.055], [1, 0, 0]], 5, 0.12);
  add('shoulder', B.uarmL, wing, 5); add('shoulder', B.uarmR, mirror(wing), 5);
  add('hips', B.hips, S(off(J.hips, 0, 0.05, 0), off(J.hips, 0, -0.075, 0.012), [[0, 0.036, 0.03], [0.4, 0.072, 0.05], [1, 0.01, 0.012]], 6, 0.1), 7);
  const flap = S(off(J.hips, 0.06, 0.02, 0.01), off(J.hips, 0.1, -0.16, 0.0), [[0, 0.02, 0.03], [0.35, 0.022, 0.045], [1, 0, 0]], 5, 0.12); add('skirt', B.hips, flap, 4); add('skirt', B.hips, mirror(flap), 4);
  // Head: a long swept blade with a smaller one under it.
  add('head', B.head, S(off(J.head, 0, -0.01, 0.035), off(J.crown, 0, 0.055 * (o.crest || 1), -0.09 * (o.crest || 1)), [[0, 0.012, 0.012], [0.25, 0.034, 0.046], [0.55, 0.03, 0.04], [1, 0, 0]], 6, 0.06), 8);
  add('jaw', B.head, S(off(J.head, 0, -0.022, 0.0), off(J.head, 0, 0.03, 0.062), [[0, 0.018, 0.018], [0.6, 0.022, 0.016], [1, 0, 0]], 5, 0.05), 3);
  const arm = S(J.shoulder, J.elbow, [[0, 0.014, 0.016], [0.3, 0.031, 0.034], [1, 0.012, 0.012]], 5, 0.1), fore = S(off(J.elbow, 0, 0.02, -0.02), off(J.hand, 0, -0.01, 0.0), [[0, 0.006, 0.006], [0.25, 0.03, 0.04], [1, 0.01, 0.014]], 5, 0.1);
  add('arm', B.uarmL, arm, 5); add('arm', B.uarmR, mirror(arm), 5); add('fore', B.farmL, fore, 6); add('fore', B.farmR, mirror(fore), 6);
  const claw = (s) => [-0.012, 0.0, 0.013].map((x, i) => S(off(J.hand, x * s, -0.008, 0.006), off(J.hand, x * 1.8 * s, -0.05 - 0.008 * (i === 1), 0.02), [[0, 0.007, 0.007], [0.5, 0.006, 0.008], [1, 0, 0]], 4, 0.1));
  parts.push({ name: 'hand', bone: B.farmL, pieces: claw(1) }, { name: 'hand', bone: B.farmR, pieces: claw(-1).map((s) => move(mirror(s), 0, 0, 0)) });
  const thigh = S(J.hip, J.knee, [[0, 0.022, 0.026], [0.35, 0.044, 0.052], [1, 0.016, 0.018]], 6, 0.09), shin = S(off(J.knee, 0, 0.025, 0.014), J.ankle, [[0, 0.008, 0.008], [0.22, 0.031, 0.036], [1, 0.011, 0.012]], 5, 0.09), foot = S(off(J.ankle, 0, 0.015, -0.012), off(J.toe, 0, 0.004, 0.02), [[0, 0.006, 0.006], [0.25, 0.018, 0.022], [0.8, 0.017, 0.012], [1, 0, 0]], 5, 0.08);
  for (const [s, a, b, c] of [[(x) => x, B.thighL, B.shinL, B.footL], [mirror, B.thighR, B.shinR, B.footR]]) { add('thigh', a, s(thigh), 7); add('shin', b, s(shin), 6); add('foot', c, s(foot), 4); }
  if (o.more) o.more({ add, S, off, J, r, parts, h, k });
  return finish(parts, J, h, o);
}
function finish(parts, J, h, o) {
  // Feet stand on the ground exactly: nothing may poke below it in the standing pose.
  const M = mesh(parts), ember = { bone: B.chest, at: [0, h * 0.715, 0.012 * h], r: (o.ember || 0.047) * h };
  return { M, J, h, ember, need: o.need || 0, shield: !!o.pane, pane: o.pane ? M.pieces.map((p, i) => (p.part === 'pane' ? i : -1)).filter((i) => i >= 0) : null };
}

// The Warden's shield: one thick sheet of glass, broken from a point off its middle.
function pane({ parts, r, h }) {
  const w = 0.3 * h, H = 0.42 * h, t = 0.018 * h, cy = 0.56 * h, z = 0.3 * h, x0 = 0.1 * h, rim = [[-0.8, -1], [0.7, -1], [1, -0.62], [1, 0.7], [0.55, 1], [-0.65, 1], [-1, 0.72], [-1, -0.7]];
  const s = hull(rim.flatMap(([x, y]) => [[x * w + x0, y * H + cy, z - t], [x * w * 0.95 + x0, y * H * 0.96 + cy, z + t]])); parts.push({ name: 'pane', bone: B.extra, pieces: shatter(s, 26, r, [x0 + 0.05 * h, cy + 0.06 * h, z]) });
}
// The Lancer's long gun grows out of its right arm.
function lance({ add, S, J, off }) { const H = [-J.hand[0], J.hand[1], J.hand[2]]; add('lance', B.extra, S(off(H, 0, 0.03, -0.16), off(H, 0, 0.02, 0.44), [[0, 0, 0], [0.14, 0.026, 0.034], [0.5, 0.015, 0.02], [1, 0, 0]], 5, 0.06), 8); add('lance', B.extra, S(off(H, 0, -0.02, -0.02), off(H, 0, -0.012, 0.3), [[0, 0.01, 0.01], [0.3, 0.016, 0.016], [1, 0, 0]], 4, 0.06), 3); }
function bolt({ add, S, J, off }) { const H = [-J.hand[0], J.hand[1], J.hand[2]]; add('gun', B.extra, S(off(H, 0, 0.0, -0.05), off(H, 0, 0.0, 0.2), [[0, 0, 0], [0.3, 0.018, 0.034], [0.7, 0.016, 0.024], [1, 0, 0]], 6, 0.06), 6); }

// Splinters run on four blades, low to the ground: bones are reused, front legs are the arms.
function crawler(h, seed) {
  const r = dice(seed), parts = [], add = (name, bone, shape, n) => parts.push({ name, bone, pieces: shatter(shape, n, r) });
  const J = { hips: [0, 0.62 * h, -0.22 * h], chest: [0, 0.66 * h, 0.1 * h], neck: [0, 0.7 * h, 0.3 * h], head: [0, 0.7 * h, 0.32 * h], crown: [0, 0.86 * h, 0.72 * h], shoulder: [0.16 * h, 0.66 * h, 0.2 * h], elbow: [0.42 * h, 0.86 * h, 0.34 * h], hand: [0.5 * h, 0, 0.5 * h], hip: [0.14 * h, 0.6 * h, -0.26 * h], knee: [0.4 * h, 0.8 * h, -0.42 * h], ankle: [0.46 * h, 0.4 * h, -0.5 * h], toe: [0.5 * h, 0, -0.56 * h] }, S = (a, b, g, n = 5) => gem(a, b, g.map(([t, w, d]) => [t, w * h, d * h]), n, r, 0.12);
  add('chest', B.chest, S([0.05 * h, 0.64 * h, -0.12 * h], [0.07 * h, 0.76 * h, 0.4 * h], [[0, 0.05, 0.05], [0.4, 0.1, 0.12], [1, 0, 0]], 6), 6); add('chest', B.chest, S([-0.05 * h, 0.64 * h, -0.12 * h], [-0.07 * h, 0.76 * h, 0.4 * h], [[0, 0.05, 0.05], [0.4, 0.1, 0.12], [1, 0, 0]], 6), 6);
  add('tail', B.hips, S([0, 0.66 * h, -0.02 * h], [0, 0.98 * h, -0.72 * h], [[0, 0.05, 0.05], [0.3, 0.11, 0.09], [1, 0, 0]], 6), 6); add('head', B.head, S([0, 0.66 * h, 0.26 * h], [0, 0.6 * h, 0.78 * h], [[0, 0.03, 0.03], [0.3, 0.085, 0.07], [1, 0, 0]], 6), 5);
  const front = S(J.shoulder, J.elbow, [[0, 0.03, 0.03], [0.5, 0.05, 0.05], [1, 0.03, 0.03]]), blade = S([0.4 * h, 0.94 * h, 0.32 * h], J.hand, [[0, 0, 0], [0.2, 0.055, 0.065], [1, 0, 0]]), back = S(J.hip, J.knee, [[0, 0.03, 0.03], [0.5, 0.055, 0.055], [1, 0.03, 0.03]]), stab = S([0.38 * h, 0.9 * h, -0.4 * h], J.toe, [[0, 0, 0], [0.22, 0.05, 0.06], [1, 0, 0]]);
  for (const [s, a, b, c, d] of [[(x) => x, B.uarmL, B.farmL, B.thighL, B.shinL], [mirror, B.uarmR, B.farmR, B.thighR, B.shinR]]) { add('leg', a, s(front), 2); add('leg', b, s(blade), 4); add('leg', c, s(back), 2); add('leg', d, s(stab), 4); }
  return { M: mesh(parts), J, h, four: true, ember: { bone: B.chest, at: [0, 0.7 * h, 0.12 * h], r: 0.12 * h }, need: 0, pane: null };
}

// Manifold has your outline: a round helmet with a dark band across it, shoulder plates, a coat, a pack on its back and your gun in its hands.
function salvor(h, seed) {
  const r = dice(seed), J = joints(h, { wide: 1.12, arm: 1.02 }), parts = [], S = (a, b, rings, sides = 8, rough = 0.03, turn = 0) => gem(a, b, rings.map(([t, w, d]) => [t, w * h, d * h]), sides, r, rough, turn), off = (p, x, y, z) => [p[0] + x * h, p[1] + y * h, p[2] + z * h], add = (name, bone, shape, n) => parts.push({ name, bone, pieces: shatter(shape, n, r) }), two = (name, L, R, shape, n) => { add(name, L, shape, n); add(name, R, mirror(shape), n); };
  add('head', B.head, S(off(J.head, 0, -0.035, 0.004), off(J.head, 0, 0.125, -0.006), [[0, 0.030, 0.034], [0.16, 0.052, 0.060], [0.52, 0.064, 0.074], [0.80, 0.052, 0.062], [1, 0.016, 0.020]], 10, 0.01), 12);
  add('visor', B.head, S(off(J.head, -0.050, 0.047, 0.060), off(J.head, 0.050, 0.047, 0.060), [[0, 0.004, 0.010], [0.2, 0.017, 0.020], [0.8, 0.017, 0.020], [1, 0.004, 0.010]], 6, 0.01), 2);
  add('collar', B.chest, S(off(J.neck, -0.10, -0.022, 0.0), off(J.neck, 0.10, -0.022, 0.0), [[0, 0.012, 0.016], [0.3, 0.032, 0.056], [0.7, 0.032, 0.056], [1, 0.012, 0.016]], 7, 0.03), 5);
  two('rib', B.chest, B.chest, S(off(J.chest, 0.052, -0.03, 0.002), off(J.shoulder, -0.040, 0.035, 0.0), [[0, 0.036, 0.048], [0.35, 0.052, 0.074], [0.75, 0.066, 0.080], [1, 0.034, 0.040]], 7, 0.03, 0.3), 9);
  add('pack', B.chest, S(off(J.chest, 0, -0.02, -0.105), off(J.neck, 0, 0.012, -0.108), [[0, 0.050, 0.026], [0.12, 0.076, 0.044], [0.86, 0.076, 0.044], [1, 0.046, 0.024]], 8, 0.02, 0.39), 8); two('tank', B.chest, B.chest, S(off(J.chest, 0.052, -0.04, -0.158), off(J.neck, 0.052, 0.035, -0.158), [[0, 0.010, 0.010], [0.12, 0.026, 0.026], [0.88, 0.026, 0.026], [1, 0.008, 0.008]], 7, 0.01), 3);
  two('shoulder', B.uarmL, B.uarmR, S(off(J.shoulder, -0.018, 0.050, 0), off(J.shoulder, 0.062, -0.075, 0.0), [[0, 0.022, 0.030], [0.3, 0.048, 0.066], [0.8, 0.038, 0.058], [1, 0.016, 0.030]], 7, 0.03), 4);
  add('hips', B.hips, S(off(J.hips, 0, 0.075, 0), off(J.hips, 0, -0.05, 0.004), [[0, 0.070, 0.050], [0.35, 0.082, 0.058], [0.62, 0.092, 0.064], [1, 0.060, 0.044]], 9, 0.02), 7);
  two('skirt', B.hips, B.hips, S(off(J.hips, 0.074, 0.0, -0.004), off(J.hips, 0.102, -0.215, -0.02), [[0, 0.020, 0.050], [0.4, 0.024, 0.068], [0.94, 0.018, 0.070], [1, 0.010, 0.050]], 6, 0.03), 5);
  two('arm', B.uarmL, B.uarmR, S(J.shoulder, J.elbow, [[0, 0.028, 0.030], [0.4, 0.038, 0.042], [1, 0.026, 0.028]], 7, 0.03), 4); two('fore', B.farmL, B.farmR, S(off(J.elbow, 0, 0.018, -0.008), J.hand, [[0, 0.020, 0.022], [0.3, 0.037, 0.041], [0.82, 0.030, 0.034], [1, 0.018, 0.020]], 7, 0.03), 5); two('hand', B.farmL, B.farmR, S(off(J.hand, 0, 0.012, 0), off(J.hand, 0, -0.045, 0.014), [[0, 0.016, 0.018], [0.4, 0.024, 0.028], [1, 0.012, 0.014]], 6, 0.03), 2);
  two('thigh', B.thighL, B.thighR, S(off(J.hip, 0.004, 0.0, 0), J.knee, [[0, 0.040, 0.044], [0.35, 0.054, 0.060], [1, 0.032, 0.036]], 7, 0.03), 6);
  const boot = off([J.toe[0], 0, J.ankle[2] + 0.03 * h], 0, 0.075, 0); two('shin', B.shinL, B.shinR, S(off(J.knee, 0, 0.032, 0.006), boot, [[0, 0.026, 0.030], [0.25, 0.041, 0.047], [0.8, 0.036, 0.042], [1, 0.032, 0.038]], 7, 0.03), 5); two('foot', B.footL, B.footR, S([J.toe[0], 0.036 * h, J.ankle[2] - 0.022 * h], [J.toe[0], 0.022 * h, J.toe[2] + 0.052 * h], [[0, 0.026, 0.030], [0.3, 0.036, 0.036], [0.75, 0.034, 0.022], [1, 0.018, 0.012]], 8, 0.02, 0.39), 3);
  // Your own rifle, a size too large.
  const H = [-J.hand[0], J.hand[1], J.hand[2]]; add('gun', B.extra, S(off(H, 0, 0.012, -0.11), off(H, 0, 0.018, 0.20), [[0, 0.012, 0.026], [0.2, 0.017, 0.034], [0.72, 0.017, 0.030], [1, 0.010, 0.014]], 8, 0.02, 0.39), 6); add('gun', B.extra, S(off(H, 0, 0.018, 0.17), off(H, 0, 0.018, 0.36), [[0, 0.010, 0.010], [0.8, 0.009, 0.009], [0.86, 0.014, 0.014], [1, 0.012, 0.012]], 8, 0.0), 3); add('gun', B.extra, S(off(H, 0, 0.055, -0.01), off(H, 0, 0.055, 0.07), [[0, 0.009, 0.010], [0.5, 0.011, 0.012], [1, 0.009, 0.010]], 8, 0.0), 1);
  return finish(parts, J, h, { ember: 0.05 });
}
// The Toller: a giant that rises over the edge of its floor. Two long arms with claws strike; a second, short pair (the bones of the legs) holds on to the rim; below the chest there is only a tail of glass that hangs into nothing. A door of glass covers its heart and slides down when it opens.
function toller(h, seed) {
  const r = dice(seed), J = joints(h, { wide: 1.4, arm: 1.75 }), parts = [], S = (a, b, rings, sides = 6, rough = 0.07, turn = 0) => gem(a, b, rings.map(([t, w, d]) => [t, w * h, d * h]), sides, r, rough, turn), off = (p, x, y, z) => [p[0] + x * h, p[1] + y * h, p[2] + z * h], add = (name, bone, shape, n) => parts.push({ name, bone, pieces: shatter(shape, n, r) }), two = (name, L, R, shape, n) => { add(name, L, shape, n); add(name, R, mirror(shape), n); };
  Object.assign(J, { hip: [0.11 * h, 0.61 * h, 0.01 * h], knee: [0.27 * h, 0.56 * h, 0.10 * h], ankle: [0.30 * h, 0.42 * h, 0.25 * h], toe: [0.30 * h, 0.38 * h, 0.32 * h] });
  two('rib', B.chest, B.chest, S(off(J.chest, 0.050, -0.03, 0.0), off(J.shoulder, -0.045, 0.045, 0.0), [[0, 0.022, 0.034], [0.3, 0.054, 0.072], [0.7, 0.078, 0.084], [1, 0.034, 0.040]], 7, 0.06, 0.4), 9);
  two('rib', B.chest, B.chest, S(off(J.chest, 0.115, -0.02, -0.01), off(J.shoulder, 0.0, 0.01, -0.02), [[0, 0.010, 0.02], [0.45, 0.040, 0.06], [1, 0.018, 0.03]], 6, 0.08), 5);
  add('back', B.chest, S(off(J.chest, 0, -0.04, -0.07), off(J.neck, 0, 0.02, -0.075), [[0, 0.03, 0.02], [0.45, 0.13, 0.03], [1, 0.05, 0.02]], 7, 0.07), 8);
  add('collar', B.chest, S(off(J.neck, -0.15, -0.035, 0.0), off(J.neck, 0.15, -0.035, 0.0), [[0, 0, 0], [0.25, 0.034, 0.055], [0.75, 0.034, 0.055], [1, 0, 0]], 6), 6);
  // Tall blades behind the shoulders, like the pipes of an organ.
  for (let i = 0; i < 4; i++) two('pipe', B.chest, B.chest, S(off(J.neck, 0.045 + i * 0.052, -0.10 - i * 0.012, -0.085), off(J.neck, 0.060 + i * 0.075, 0.33 - i * 0.075, -0.13 - i * 0.012), [[0, 0.008, 0.008], [0.2, 0.020, 0.024], [0.7, 0.015, 0.018], [1, 0, 0]], 5, 0.05), 3);
  // A long face under a split hood.
  add('head', B.head, S(off(J.head, 0, -0.055, 0.055), off(J.head, 0, 0.085, 0.030), [[0, 0.008, 0.010], [0.35, 0.026, 0.030], [0.75, 0.034, 0.036], [1, 0.012, 0.014]], 7, 0.04), 5); two('hood', B.head, B.head, S(off(J.head, 0.034, -0.045, 0.012), off(J.head, 0.020, 0.200, -0.055), [[0, 0.008, 0.014], [0.3, 0.022, 0.050], [0.65, 0.020, 0.042], [1, 0, 0]], 6, 0.06), 5);
  two('shoulder', B.uarmL, B.uarmR, S(off(J.shoulder, -0.045, 0.045, 0), off(J.shoulder, 0.105, -0.045, 0.0), [[0, 0.020, 0.030], [0.35, 0.058, 0.075], [0.8, 0.040, 0.055], [1, 0.010, 0.014]], 7, 0.07), 6); two('spike', B.uarmL, B.uarmR, S(off(J.shoulder, 0.02, 0.02, -0.01), off(J.shoulder, 0.115, 0.17, -0.05), [[0, 0.020, 0.024], [0.3, 0.026, 0.032], [1, 0, 0]], 5, 0.08), 3);
  two('arm', B.uarmL, B.uarmR, S(J.shoulder, J.elbow, [[0, 0.022, 0.024], [0.3, 0.036, 0.040], [0.85, 0.022, 0.024], [1, 0.012, 0.012]], 6, 0.08), 6); two('fore', B.farmL, B.farmR, S(off(J.elbow, 0, 0.035, -0.03), off(J.hand, 0, 0.0, 0.0), [[0, 0.008, 0.008], [0.2, 0.034, 0.044], [0.7, 0.034, 0.038], [1, 0.022, 0.024]], 6, 0.08), 8);
  const d = [J.hand[0] - J.elbow[0], J.hand[1] - J.elbow[1], J.hand[2] - J.elbow[2]], q = Math.hypot(...d), u = d.map((v) => v / q); for (const [x, z, L] of [[-0.030, 0.012, 0.095], [-0.010, 0.026, 0.120], [0.012, 0.024, 0.115], [0.032, 0.006, 0.090]]) two('claw', B.farmL, B.farmR, S(off(J.hand, x * 0.5, 0.012, z * 0.4), [J.hand[0] + x * 1.7 * h + u[0] * L * h, J.hand[1] + u[1] * L * h, J.hand[2] + z * 1.9 * h + u[2] * L * h], [[0, 0.010, 0.010], [0.35, 0.014, 0.015], [1, 0, 0]], 5, 0.05), 2);
  two('grip', B.thighL, B.thighR, S(J.hip, J.knee, [[0, 0.018, 0.020], [0.4, 0.032, 0.036], [1, 0.016, 0.018]], 6, 0.08), 4); two('grip', B.shinL, B.shinR, S(off(J.knee, 0, 0.025, -0.01), J.ankle, [[0, 0.008, 0.008], [0.25, 0.028, 0.032], [1, 0.014, 0.016]], 6, 0.08), 4); for (const x of [-0.028, 0, 0.028]) two('finger', B.footL, B.footR, S(off(J.ankle, x * 0.4, 0.004, -0.01), off(J.toe, x * 1.5, 0.0, 0.03), [[0, 0.010, 0.012], [0.4, 0.013, 0.014], [1, 0, 0]], 5, 0.05), 2);
  for (const [x, y, w] of [[0, -0.42, 0.050], [0.055, -0.27, 0.036], [-0.055, -0.27, 0.036], [0.10, -0.15, 0.028], [-0.10, -0.15, 0.028]]) add('tail', B.hips, S(off(J.chest, x * 0.5, 0.04, -0.01), off(J.chest, x * 1.3, y, -0.05), [[0, 0.020, 0.020], [0.25, w, w * 0.8], [0.7, w * 0.5, w * 0.4], [1, 0, 0]], 6, 0.09), 4);
  const E = [0, 0.715 * h, 0.03 * h]; for (const s of [1, -1]) add('door', B.extra, S([s * 0.004 * h, E[1] - 0.085 * h, E[2] + 0.075 * h], [s * 0.040 * h, E[1] + 0.090 * h, E[2] + 0.062 * h], [[0, 0.004, 0.008], [0.3, 0.036, 0.013], [0.7, 0.042, 0.013], [1, 0.010, 0.008]], 6, 0.05), 6);
  return { M: mesh(parts), J, h, giant: true, ember: { bone: B.chest, at: E, r: 0.043 * h }, need: 0, pane: null };
}
// Other peoples add theirs in files of their own (reef.js, stone.js).
export const MAKE = {
  toller: () => toller(44, 113),
  manifold: () => salvor(2.0, 97),
  prism: () => biped(2.15, 11, { more: bolt }),
  shardling: () => biped(1.45, 23, { count: 0.6, more: bolt, crest: 0.7 }),
  lancer: () => biped(2.5, 31, { bulk: 0.86, arm: 1.05, crest: 1.6, wing: 1.5, more: lance }),
  warden: () => biped(2.45, 47, { wide: 1.25, bulk: 1.28, crest: 0.6, wing: 1.3, pane: true, more: pane }),
  splinter: () => crawler(0.95, 5),
  glazier: () => biped(6.6, 71, { wide: 1.15, bulk: 1.12, arm: 1.18, crest: 1.9, wing: 2.1, count: 1.0, ember: 0.05, more: ({ add, S, off, J }) => { for (const s of [1, -1]) for (let i = 0; i < 3; i++) add('crown', B.chest, S(off(J.neck, s * (0.05 + i * 0.03), -0.02 - i * 0.03, -0.07), off(J.neck, s * (0.13 + i * 0.085), 0.2 - i * 0.075, -0.17), [[0, 0.01, 0.01], [0.3, 0.022, 0.03], [1, 0, 0]], 5, 0.1), 4); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, y = i > 1 ? 0.665 : 0.735; add('guard', B.chest, S([s * 0.012 * 6.6, (y - 0.035) * 6.6, 0.075 * 6.6], [s * 0.085 * 6.6, (y + 0.03) * 6.6, 0.06 * 6.6], [[0, 0.012, 0.01], [0.5, 0.034, 0.012], [1, 0.01, 0.008]], 5, 0.08), 4); } } }),
};
const kept = {};
export const body = (kind) => (kept[kind] ||= MAKE[kind]());
export const KINDS = Object.keys(MAKE).filter((k) => k !== 'toller');
export { slice };
