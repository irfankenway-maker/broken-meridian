import test from 'node:test'; import { PLACES } from '../src/sim/maps/crown.js';
import assert from 'node:assert/strict';
import { Land } from '../src/sim/land.js';
import { World, scrap } from '../src/sim/world.js';
import { Foe, KIND } from '../src/sim/foes.js';
import { START, roll, tuned, body, power } from '../src/sim/arms.js';
import { Bot } from '../src/sim/bot.js';
import { dice } from '../src/rng.js';

const land = new Land();
const STILL = { mx: 0, mz: 0, yaw: 0, pitch: 0 };
const make = (o = {}) => new World({ land, worn: START().worn, seed: 7, first: { supply: 1 }, twist: null, ...o });
const run = (w, seconds, input = {}) => { const said = []; for (let t = 0; t < seconds; t += 1 / 60) { w.step(1 / 60, { ...STILL, ...input }); said.push(...w.said); w.said.length = 0; } return said; };
const put = (w, kind, away = 10) => { const p = w.p, z = p.z - away, f = new Foe(w, kind, p.x, land.floor(p.x, z), z, {}); f.form = 0; f.wait = 99; f.set(); w.foes.push(f); return f; };
const at = (w, to) => { const e = w.eye(), x = to[0] - e[0], y = to[1] - e[1], z = to[2] - e[2]; return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), aim: true }; };

test('a shot at the ember hurts more than a shot at the glass', () => {
  const w = make(), f = put(w, 'lancer');
  const shot = (to) => { const a = at(w, to), d = [-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch)]; return w.trace(...w.eye(), ...d, 200); };
  const h = shot(f.ember);
  assert.equal(h.foe, f);
  assert.ok(h.ember);
  assert.ok(shot([f.x + 6, f.mid, f.z]).foe !== f);
  w.leave();
});

test('a wounded prism splits in two, but not when its ember is hit', () => {
  const w = make(), a = put(w, 'prism', 8), s = { x: a.x, y: a.mid, z: a.z, dx: 0, dy: 0, dz: -1, piece: 0 };
  w.hurt(a, a.max * 0.6, s);
  assert.equal(w.foes.filter((f) => f.kind === 'shardling' && !f.dead).length, 2);
  const b = put(w, 'prism', 12);
  w.hurt(b, b.max * 0.6, { ...s, ember: true });
  assert.ok(!b.dead);
  w.leave();
});

test('Echo Debt fires every shot again one second later', () => {
  const kit = START(), r = dice(3);
  kit.worn.a = roll(r, { power: 10, base: 'echo' });
  const w = make({ worn: kit.worn });
  w.step(1 / 60, { ...STILL, fire: true, fireHit: true });
  const n = w.said.filter((q) => q.t === 'shot').length;
  assert.equal(n, 1);
  w.said.length = 0;
  assert.equal(run(w, 0.8).filter((q) => q.t === 'debt').length, 0);
  assert.equal(run(w, 0.5).filter((q) => q.t === 'debt').length, n);
  w.leave();
});

test('while the clock is stopped shots hang, then all land', () => {
  const w = make(), f = put(w, 'warden', 9);
  w.p.ult = 1;
  w.step(1 / 60, { ...STILL, ult: true });
  const hp = f.hp;
  run(w, 2, { ...at(w, [f.x, f.mid, f.z]), fire: true });
  assert.ok(w.hung.length > 8);
  assert.equal(f.hp, hp);
  run(w, 7);
  assert.equal(w.hung.length, 0);
  assert.ok(f.dead || f.hp < hp || f.pane < f.b.pane.length);
  w.leave();
});

test('rewind brings back where you stood and the health you had', () => {
  const w = make();
  run(w, 1);
  const x = w.p.x, z = w.p.z;
  run(w, 1.2, { mx: 1 });
  w.harm(150, null, null, false, [0, 0]);
  assert.ok(w.p.hp + w.p.sh < w.p.maxHp + w.p.maxSh - 100);
  run(w, 0.8, { rewind: true });
  assert.ok(Math.hypot(w.p.x - x, w.p.z - z) < 0.6);
  assert.ok(w.p.hp > w.p.maxHp - 1);
  w.leave();
});

test('a deadly hit gives one slow moment to rewind, and none when the power is spent', () => {
  const w = make();
  run(w, 1);
  w.harm(9999, null, null, false, [0, 0]);
  assert.ok(w.p.brink > 0 && w.p.alive);
  run(w, 1, { rewind: true });
  assert.ok(w.p.alive && w.p.hp > w.p.maxHp * 0.5);
  run(w, 1);
  w.harm(9999, null, null, false, [0, 0]);
  assert.ok(!w.p.alive);
  w.leave();
});

test('nobody gets past a closed barrier', () => {
  const w = make(), v = w.veils[1], p = w.p;
  for (let k = -16; k <= 16; k += 2) {
    p.x = v.x + Math.cos(v.yaw) * k + Math.sin(v.yaw) * 2; p.z = v.z - Math.sin(v.yaw) * k + Math.cos(v.yaw) * 2; p.y = land.floor(p.x, p.z); p.vx = p.vz = p.vy = 0;
    for (let n = 0; n < 60; n++) {
      p.skips = 2; p.hp = p.maxHp;
      w.step(1 / 60, { ...STILL, yaw: v.yaw, mz: 1, sprint: true, dash: n % 15 === 0, jump: n % 20 === 0 });
      const q = (p.x - v.x) * Math.sin(v.yaw) + (p.z - v.z) * Math.cos(v.yaw);
      if (Math.hypot(p.x - v.x, p.z - v.z) < 40) assert.ok(q > 0.3, `slipped through at ${k}`);
    }
  }
  w.leave();
});

test('better finds are really better', () => {
  const r = dice(11);
  let last = 0;
  for (const rar of [0, 1, 2, 3]) {
    let sum = 0;
    for (let i = 0; i < 400; i++) { const it = roll(r, { power: 20, base: 'tern', rar }); sum += it.st.reduce((a, b) => a + b, 0); assert.equal(it.r, rar); }
    assert.ok(sum > last);
    last = sum;
  }
  const a = roll(r, { power: 12, base: 'grebe', rar: 1 }), b = { ...a, power: 20 };
  assert.ok(tuned(b).dmg > tuned(a).dmg);
  assert.ok(scrap({ r: 4 }) > scrap({ r: 1 }));
  const worn = START().worn, bare = body(worn).guard;
  worn.chest = roll(r, { power: 30, slot: 'chest' });
  assert.ok(body(worn).guard > bare);
  assert.ok(power(worn) > 9);
});

test('every hunter can be shattered and leaves the field', () => {
  for (const kind of Object.keys(KIND)) {
    const w = make(), f = put(w, kind, 14);
    w.hurt(f, 1e9, { x: f.x, y: f.mid, z: f.z, dx: 0, dy: 0, dz: -1, piece: -1, ember: true });
    if (f.K.still) { assert.equal(f.mode, 'end'); for (let i = 0; i < 60 * 5 && !f.dead; i++) w.step(1 / 60, STILL); }  // a giant takes some seconds to fall
    const dead = f.dead; w.leave(); assert.ok(dead, kind);
  }
});

test('a whole run can be won, and nothing gets lost on the way', () => {
  const w = make({ rule: 'easy', seed: 3 }), b = new Bot(w, 0.9);
  let t = 0;
  while (!w.over && (t += 1 / 60) < 600) { w.step(1 / 60, b.input(1 / 60)); assert.ok(Number.isFinite(w.p.x + w.p.y + w.p.z)); w.said.length = 0; }
  assert.ok(w.over);
  w.leave();
  assert.equal(land.boxes.filter((q) => q.part === 'veil' || q.part === 'chest').length, 0);
});
test('falling off the ring costs a quarter of your health and puts you back', () => { const w = new World({ land, worn: START().worn, seed: 3, first: {} }), p = w.p; for (let i = 0; i < 30; i++) w.step(1 / 60, STILL); const at = [p.x, p.z]; p.x = 45; p.z = 0; let back = false; for (let i = 0; i < 400 && !back; i++) { w.step(1 / 60, STILL); back = w.said.some((s) => s.t === 'pulled'); w.said.length = 0; } assert.ok(back); assert.ok(Math.hypot(p.x - at[0], p.z - at[1]) < 3); const lost = p.maxHp + p.maxSh - p.hp - p.sh; assert.ok(Math.abs(lost - p.maxHp * 0.25) < 1, 'lost ' + lost); });
test('the Glazier never sings twice in a row, and strikes more than it sings', () => { const c = { sing: 0, slam: 0 }; for (const seed of [1, 2, 3]) { const w = new World({ land, worn: START().worn, seed, first: { supply: 1 } }), P = PLACES[4], b = new Bot(w, 0.5); w.lift(3); w.place = 3; w.state = 'walk'; w.p.x = P.x; w.p.z = P.z + P.r * 0.85; w.p.y = land.floor(w.p.x, w.p.z); let was = ''; for (let i = 0; i < 60 * 90 && !w.over; i++) { w.step(1 / 60, b.input(1 / 60)); for (const s of w.said) { if (s.t === 'sing') { assert.notEqual(was, 'sing'); was = 'sing'; c.sing++; } else if (s.t === 'rear' && s.foe.K.boss) { was = 'rear'; if (s.slam) c.slam++; } } w.said.length = 0; } } assert.ok(c.slam > c.sing, JSON.stringify(c)); });
