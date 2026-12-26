// What the critics of 0.7.0 found in the peoples' half: crates that stayed, wars that turned on you, pockets no path leads out of, acid on walls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Land } from '../src/sim/land.js'; import { Zone } from '../src/sim/zone.js'; import { Foe } from '../src/sim/foes.js'; import { START } from '../src/sim/arms.js'; import { tide } from '../src/sim/maps/tide.js'; import { jungle } from '../src/sim/maps/jungle.js';
const zone = (M, o = {}) => new Zone({ land: new Land(M), worn: START().worn, seed: 5, ...o });
const still = { mx: 0, mz: 0, yaw: 0, pitch: 0 };
test('an empty crate sinks away behind your back, and its block goes with it', () => {
  const w = zone(tide), p = w.p, n = w.land.boxes.length; w.roam = false; const c = w.chest(p.x, p.z - 8, 0, 'cache'); c.open = 1; c.give = []; const go = (s, yaw) => { for (let i = 0; i < s * 30; i++) { w.foes = []; p.yaw = yaw; w.step(1 / 30, { ...still, yaw }); w.said.length = 0; } };
  go(40, 0); assert.ok(w.chests.includes(c), 'stays while you look at it'); go(4, Math.PI); assert.ok(!w.chests.includes(c)); assert.equal(w.land.boxes.length, n); assert.ok(!w.land.cells.some((q) => q.includes(c.b))); w.leave();
});
test('a full crate stays', () => { const w = zone(tide), n = w.chests.length; w.roam = false; for (let i = 0; i < 1500; i++) { w.foes = []; w.step(1 / 30, { ...still, yaw: 3 }); w.said.length = 0; } assert.ok(w.chests.length >= n); w.leave(); });
test('two peoples at war leave you alone until you shoot or come close', () => {
  let you = 0, all = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const w = zone(tide, { seed }), p = w.p; w.roam = false; w.foes = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, k = w.land.free(p.x + Math.sin(a) * 6, p.z - 20 + Math.cos(a) * 6, 4), s = w.land.spot(k); w.foes.push(new Foe(w, i % 2 ? 'rifleman' : 'spitter', s.x, s.y, s.z, { quick: 1 })); } for (let i = 0; i < 150; i++) { w.step(1 / 30, still); p.hp = p.maxHp; } const L = w.foes.filter((f) => !f.dead && f.form <= 0); all += L.length; you += L.filter((f) => !f.prey).length; const f = L.find((q) => q.prey); if (f) { f.sore = w.t; let hit = 0; for (let i = 0; i < 60; i++) { f.sore = w.t; w.step(1 / 30, still); hit ||= !f.prey; } assert.ok(hit || f.dead, 'shot, it turns to you'); } w.leave(); }
  assert.ok(all > 40 && you / all < 0.2, `${you} of ${all} came for you`);
});
test('no pocket without a way out', () => {
  const L = new Land(jungle), w = L.way(85.8, -31.4, 76, -26, 60000, L.floor(85.8, -31.4, L.soil(85.8, -31.4) + 0.6)); assert.ok(w?.length); const e = w.at(-1); assert.ok(Math.hypot(e.x - 76, e.z + 26) < 3);
});
