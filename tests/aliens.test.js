// The living reef and the machines: each kind does what it is there for, and nothing in a long fight breaks.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js'; import { Foe, KIND } from '../src/sim/foes.js'; import { Land } from '../src/sim/land.js'; import { START } from '../src/sim/arms.js';
const land = new Land(), idle = { mx: 0, mz: 0, yaw: 0, pitch: 0 }, REEF = ['runner', 'mite', 'spitter', 'snare', 'brood', 'shellback', 'oldbloom'], STONE = ['rifleman', 'guard', 'drone', 'siege', 'hammer', 'assayer'];
const make = () => { const w = new World({ land, worn: START().worn, seed: 11, twist: null }); w.direct = () => {}; const P = w.places[1]; w.p.x = P.x; w.p.z = P.z; w.p.y = land.floor(P.x, P.z); return w; };
const put = (w, kind, away = 9, dx = 0) => { const k = land.free(w.p.x + dx, w.p.z - away, 8), s = land.spot(k), f = new Foe(w, kind, s.x, s.y, s.z, {}); f.form = 0; f.area = w.places[1]; f.set(); w.foes.push(f); return f; };
const run = (w, secs, each = () => {}) => { const said = {}; for (let i = 0; i < secs * 60; i++) { w.p.hp = w.p.maxHp ?? w.p.hp; w.step(1 / 60, idle); for (const s of w.said) (said[s.t] ??= []).push(s); w.said = []; each(i / 60); } return said; };
const shoot = (w, f, dmg, piece, ember = false) => { const i = piece ?? 0; w.hurt(f, dmg, { x: f.C[i * 3], y: f.C[i * 3 + 1], z: f.C[i * 3 + 2], dx: 0, dy: 0, dz: -1, piece: ember ? -1 : i, ember, src: 'gun' }); };
for (const kind of [...REEF, ...STONE]) test(`${KIND[kind].name} fights for a minute with sound numbers`, () => {
  const w = make(), f = put(w, kind, 10), said = run(w, 60, () => { assert.ok(f.M.every(Number.isFinite), 'every bone is somewhere'); assert.ok(Number.isFinite(f.x + f.z + w.p.x + w.p.z)); }); if (process.env.TALK) console.log(kind, Object.fromEntries(Object.entries(said).map(([k, v]) => [k, v.length])), 'dmg', Math.round((said.hurt ?? []).reduce((a, s) => a + (s.dmg ?? 0), 0))); assert.ok(said.hurt?.length || kind === 'mite', 'it can hurt you');
});
export { make, put, run, shoot };
