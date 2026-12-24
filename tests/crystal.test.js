import test from 'node:test'; import assert from 'node:assert/strict';
import { gem, shatter, mesh } from '../src/glass/crystal.js'; import { dice } from '../src/rng.js';
const vol = (s) => { let v = 0; for (const f of s) for (let i = 1; i + 1 < f.length; i++) { const [a, b, c] = [f[0], f[i], f[i + 1]]; v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
test('a broken stone fits together again', () => {
  for (let seed = 1; seed < 30; seed++) {
    const r = dice(seed), s = gem([0, 0, 0], [0.1, 1, 0], [[0, 0.05, 0.05], [0.3, 0.2, 0.15], [1, 0, 0]], 6, r), whole = vol(s), p = shatter(s, 9, r);
    assert.ok(whole > 0, 'faces point outwards'); assert.ok(p.length > 5, `pieces ${p.length}`); assert.ok(Math.abs(p.reduce((a, q) => a + vol(q), 0) - whole) < whole * 0.002, `seed ${seed}`);
    const m = mesh([{ bone: 0, pieces: p }]); assert.ok(m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite));
  }
});
