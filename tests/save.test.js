// A save has to open, whatever happened to it, and no two finds may share a number.
import test from 'node:test'; import assert from 'node:assert/strict';
import { save, upgrade, relist, whole } from '../src/save.js'; import { roll, number } from '../src/sim/arms.js'; import { dice } from '../src/rng.js'; import * as gear from '../src/gear.js'; import * as book from '../src/book.js';
import { Land } from '../src/sim/land.js'; import { tide } from '../src/sim/maps/tide.js'; import { Zone } from '../src/sim/zone.js'; import { START } from '../src/sim/arms.js'; import { freeze, thaw, peek, finds, VERSION } from '../src/sim/keep.js';
const r = dice(3), gun = (base, rar = 2) => roll(r, { power: 14, base, rar });
test('a damaged save keeps what can be read', () => {
  const good = gun('magpie'), P = { power: NaN, glass: 'x', bag: [null, { slot: 'gun', base: 'nothing' }, good, 7, { slot: 'helm' }], worn: { a: null, b: { slot: 'gun' }, helm: { slot: 'helm', st: [1] } }, story: null, guns: { magpie: { n: 3 }, zzz: { n: 1 }, tern: 5 }, chase: 'zzz', run: { seed: 'a' }, shop: { d: 1, L: 4 }, danger: 3 };
  const q = upgrade({ climb: P, set: { fov: 'wide', limit: 90 }, tips: 5 }); assert.equal(q.climb.glass, upgrade({}).climb.glass); assert.ok(whole(q.climb.worn.a) && whole(q.climb.worn.b)); assert.equal(q.climb.worn.a, good); assert.deepEqual(q.climb.bag, []); assert.equal(q.climb.worn.helm, null); assert.deepEqual(q.climb.story, []); assert.deepEqual(Object.keys(q.climb.guns).sort(), ['magpie']); assert.equal(q.climb.chase, null); assert.equal(q.climb.run, null); assert.equal(q.climb.shop, null); assert.equal(q.climb.danger, 3); assert.equal(q.set.fov, 62); assert.equal(q.set.limit, 90);
  for (const bad of [{ climb: null }, { climb: [] }, { free: 3, set: null }, {}]) assert.ok(whole(upgrade(bad).climb.worn.a));
});
test('new finds start above everything there is, and nothing shares a number', () => {
  const P = save.climb, a = gun('heron'), b = gun('finch'), c = gun('rook'); a.id = 5e8; b.id = 6e8; c.id = 7e8; P.bag = [a, { ...gun('coot'), id: 5e8 }]; P.shop = { d: 1, L: [b, null] }; P.guns.raven = { n: 1, id: 8e8 }; relist(); assert.ok(number() > 8e8); assert.equal(new Set(P.bag.map((i) => i.id)).size, 2); P.bag = []; P.shop = null; delete P.guns.raven;
});
test('the gun hunt never touches anything but its own gun', () => {
  const P = { ...upgrade({}).climb }; const helm = roll(r, { power: 14, slot: 'helm', rar: 2 }); P.bag = [helm]; P.guns = { raven: { n: 1, id: helm.id } }; assert.ok(book.chase(P, 'raven', book.perksFor('raven').slice(0, 2))); const before = JSON.stringify(helm); const out = book.moved(P, 30); assert.equal(out.length, 3); assert.equal(JSON.stringify(helm), before); assert.ok(out.every((o) => o.it.base === 'raven'));
});
test('the same find is never picked up twice', () => { const P = { ...upgrade({}).climb, bag: [] }, it = gun('heron'); gear.keep(P, it); assert.ok(gear.has(P, it)); assert.ok(gear.keep(P, structuredClone(it)).had); assert.equal(P.bag.length, 1); });
test('a fight from another version is played on if it works, and its finds are saved if not', () => {
  const land = new Land(tide), w = new Zone({ land, worn: START().worn, danger: 2, seed: 5, rule: 'normal', twist: null, squad: 0 }), I = { mx: 0, mz: 1, yaw: 0, pitch: 0, assist: 0 }; for (let t = 0; t < 4; t += 1 / 30) { w.step(1 / 30, I); w.said.length = 0; } const it = w.find({ least: 2 }); w.drop(it, w.p.x + 9, w.p.y + 1, w.p.z); const text = freeze(w); w.leave();
  const old = text.replace(`"v":"${VERSION}"`, '"v":"1:0.0.1"'); assert.notEqual(old, text); assert.ok(peek(old)); const q = thaw(old, land, { worn: START().worn, first: {} }); assert.ok(q); assert.ok(q.drops.some((d) => d.item.id === it.id)); q.leave();
  const broken = old.replace('"$":"Zone"', '"$":"Zone","p":3'), n = land.boxes.length; const b = JSON.parse(old); b.all[0].p = 3; assert.equal(thaw(JSON.stringify(b), land, {}), null); void broken; assert.equal(land.boxes.length, n);
  const far = old.replace('"v":"1:0.0.1"', '"v":"99:9.9.9"'); assert.equal(peek(far), null); assert.equal(thaw(far, land, {}), null); const F = finds(far); assert.ok(F.some((f) => f.id === it.id && whole(f))); assert.ok(F.length < 12);
});
