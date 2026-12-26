// A foot that stands on the ground stays where it is, at any speed and any size.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { pose, through, stride } from '../src/sim/pose.js'; import { Foe } from '../src/sim/foes.js'; import '../src/sim/reef.js'; import '../src/sim/stone.js'; import { B } from '../src/glass/bodies.js'; import { dice } from '../src/rng.js';
void pose; const flip = (p) => [-p[0], p[1], p[2]];
function slip(kind, sp, big, dir) {
  const w = { p: { x: 0, y: 0, z: 50, yaw: 0 }, r: dice(1), tough: 1, haste: 1 }, f = new Foe(w, kind, 0, 0, 0, { big }), b = f.b, J = b.J; Object.assign(f, { form: 0, yaw: 0, hurt: 0, gait: 0, vx: Math.sin(dir) * sp, vz: Math.cos(dir) * sp });
  const feet = b.four || b.plan === 'fort' ? [[B.farmL, J.hand], [B.farmR, flip(J.hand)], [B.shinL, J.toe], [B.shinR, flip(J.toe)]] : [[B.footL, J.toe], [B.footR, flip(J.toe)]], dt = 1 / 120, seen = feet.map(() => []); let last = null;
  for (let i = 0; i < 480; i++) { f.x += f.vx * dt; f.z += f.vz * dt; f.gait += Math.PI * sp / (2 * stride(b, sp / big) * big) * dt; f.age += dt; f.set(); const P = feet.map(([k, p]) => through(f.M, k, p)); if (last) P.forEach((q, j) => seen[j].push([q[1], Math.hypot(q[0] - last[j][0], q[2] - last[j][2]) / dt / sp])); last = P; }
  let s = 0, n = 0; for (const L of seen) { const low = Math.min(...L.map((q) => q[0])); for (const [y, v] of L) if (y < low + 0.012 * b.h * big) { s += v; n++; } } return s / n;
}
for (const [kind, sp] of [['splinter', 7.4], ['prism', 4.4], ['lancer', 4.8], ['warden', 2.7], ['runner', 8], ['spitter', 3.6], ['shellback', 7], ['rifleman', 4.4], ['guard', 2.7], ['siege', 2.6], ['hammer', 7.4], ['assayer', 1.7]]) test(`${kind}: its feet do not slide`, () => { for (const big of [1, 1.7]) for (const dir of [0, 1.5]) { const v = slip(kind, sp, big, dir); assert.ok(v < 0.2, `${v.toFixed(2)} of its speed at size ${big}`); } });
