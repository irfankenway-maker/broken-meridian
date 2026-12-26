// The simple shapes must belong to the shapes of today. If this fails, run: node tools/far.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { body } from '../src/glass/bodies.js'; import '../src/glass/reef.js'; import '../src/glass/stone.js';
const D = new URL('../public/data/', import.meta.url).pathname, read = (n) => JSON.parse(fs.readFileSync(`${D}${n}.json`)), F = read('far'), B = fs.readFileSync(`${D}far.bin`);
test('every simple shape uses points that the real shape has', () => {
  const real = Object.assign({}, ...['land', 'tide', 'station', 'guns', 'guns7', 'mate'].map(read)); let guns = 0, foes = 0;
  for (const k in F) { const h = F[k], n = h.of ? real[h.of]?.n : body(k.slice(0, -1)).M.pos.length / 3; assert.equal(h.n, n, `${k} is from an older shape`); if (h.of?.endsWith('.body')) guns++; if (!h.of) foes++; let most = 0; for (let i = 0; i < h.tri * 3; i++) most = Math.max(most, h.big ? B.readUInt32LE(h.at + i * 4) : B.readUInt16LE(h.at + i * 2)); assert.ok(most < n, `${k} asks for a point that is not there`); if (h.of) assert.ok(h.tri < real[h.of].tri * 0.7, `${k} is not simpler`); }
  assert.ok(guns >= 22, `${guns} guns`); assert.ok(foes >= 20, `${foes} enemies`);
});
