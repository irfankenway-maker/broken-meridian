// Two peoples that meet fight each other, and none of it counts as yours.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { Foe } from '../src/sim/foes.js'; import { Land } from '../src/sim/land.js'; import { crown } from '../src/sim/maps/crown.js'; import { START } from '../src/sim/arms.js';
const land = new Land(crown), idle = { mx: 0, mz: 0, yaw: 0, pitch: 0 };
test('two peoples fight each other and leave nothing behind for you', () => {
  const w = new World({ land, worn: START().worn, seed: 3, twist: null }); w.direct = () => {}; const P = w.places[1], put = (kind, dx, race) => { const k = land.free(P.x + dx, P.z, 6), s = land.spot(k), f = new Foe(w, kind, s.x, s.y, s.z, {}); f.form = 0; f.race = race; w.foes.push(f); return f; };
  const A = [put('prism', -7, 'glass'), put('splinter', -8, 'glass')], B = [put('prism', 7, 'reef'), put('splinter', 8, 'reef')]; w.p.x = P.x; w.p.z = P.z + 60; let hits = 0, taken = 0; const start = w.p.ult;
  for (let i = 0; i < 60 * 50; i++) { w.step(1 / 60, idle); for (const s of w.said) { if (s.t === 'hit' && s.feud) hits++; if (s.t === 'hurt') taken++; } w.said = []; }
  assert.ok(hits > 5, `${hits} hits between them`); assert.ok([...A, ...B].some((f) => f.dead || f.hp <= 0), 'somebody fell'); assert.equal(w.drops.length, 0); assert.equal(w.score.kills, 0); assert.equal(w.p.ult, start); void taken;
});
