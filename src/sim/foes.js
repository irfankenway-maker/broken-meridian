// The glass hunters: what each kind wants, how it moves, and what warns you before it strikes.
import { body } from '../glass/bodies.js';
import { pose, through } from './pose.js';
import { clamp, lerp, smooth, wrap, ease } from '../rng.js';
// hp for the whole body, speed in metres a second, want: the distance it likes to keep.
export const KIND = {
  splinter: { name: 'Splinter', hp: 42, speed: 7.4, r: 0.45, want: [4, 8], power: 1, eye: 0.6 }, shardling: { name: 'Shardling', hp: 48, speed: 5.6, r: 0.35, want: [6, 13], power: 1, eye: 1.05 }, prism: { name: 'Prism', hp: 135, speed: 4.4, r: 0.42, want: [10, 19], power: 2, eye: 1.55 },
  lancer: { name: 'Lancer', hp: 100, speed: 4.8, r: 0.42, want: [22, 36], power: 3, eye: 1.8 }, warden: { name: 'Warden', hp: 230, speed: 2.7, r: 0.55, want: [6, 9], power: 4, eye: 1.7 }, glazier: { name: 'The Glazier', hp: 5200, speed: 3.0, r: 1.5, want: [9, 16], power: 0, eye: 4.7, boss: 1 },
  toller: { name: 'The Toller', hp: 21000, speed: 0, r: 0, want: [0, 0], power: 0, eye: 25, boss: 1, still: 1, wide: 40, land: 'bell' },
  manifold: { name: 'Manifold', hp: 2300, speed: 3.4, r: 0.42, want: [8, 15], power: 5, eye: 1.55 },
};
let ids = 1;
export class Foe {
  constructor(w, kind, x, y, z, o = {}) {
    const big = o.big ?? 1, G = KIND[kind], K = big === 1 && !o.name ? G : { ...G, name: o.name ?? G.name, r: G.r * big, eye: G.eye * big, power: o.name ? 8 : G.power }, b = body(G.body ?? kind); Object.assign(this, { w, kind: G.body ?? kind, brain: kind, big, tint: o.tint ?? 0, idle: false, K, b, id: ids++, x, y, z, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(w.p.x - x, w.p.z - z), pitch: 0, gait: w.r() * 6, age: 0, ready: 0, kick: 0, hurt: 0, hx: 0, hz: 0, glance: 0, act: '', at: 0, len: 1, air: 0, form: o.quick ? 0.45 : 0.95, wait: w.r.range(0.5, 1.6), think: w.r() * 0.3, path: null, goal: null, burst: 0, seen: 0, dead: 0, flash: 0, slow: 1, daze: 0, token: false, side: w.r() < 0.5 ? -1 : 1, home: o.place ?? w.place });
    this.max = this.hp = K.hp * w.tough * (o.hp ?? 1); this.M = new Float32Array(14 * 16); this.piece = new Float32Array(192); this.pieces = b.M.pieces; this.C = new Float32Array(this.pieces.length * 3); this.gone = 0; this.ember = [x, y + b.ember.at[1], z]; if (b.pane) this.pane = b.pane.length; if (K.boss) { this.guards = this.pieces.map((p, i) => (p.part === 'guard' ? i : -1)).filter((i) => i >= 0); this.stage = 0; this.sum = 0; this.wait = 2.5; } this.set();
  }
  set() { this.ember = pose(this, this.M); const C = this.C, P = this.pieces, M = this.M; if (this.big !== 1) { const s = this.big, E = this.ember; for (let i = 0; i < 14; i++) { const o = i * 16; for (let k = 0; k < 11; k++) if (k % 4 !== 3) M[o + k] *= s; M[o + 12] = this.x + (M[o + 12] - this.x) * s; M[o + 13] = this.y + (M[o + 13] - this.y) * s; M[o + 14] = this.z + (M[o + 14] - this.z) * s; } this.ember = [this.x + (E[0] - this.x) * s, this.y + (E[1] - this.y) * s, this.z + (E[2] - this.z) * s]; } for (let i = 0; i < P.length; i++) { const p = P[i], o = p.bone * 16, c = p.c; C[i * 3] = M[o] * c[0] + M[o + 4] * c[1] + M[o + 8] * c[2] + M[o + 12]; C[i * 3 + 1] = M[o + 1] * c[0] + M[o + 5] * c[1] + M[o + 9] * c[2] + M[o + 13]; C[i * 3 + 2] = M[o + 2] * c[0] + M[o + 6] * c[1] + M[o + 10] * c[2] + M[o + 14]; } }
  // Who it goes for: you, or one of your squad. The great ones only ever want you.
  get p() { return this.prey ?? this.w.p; }
  choose(dt) { const w = this.w; if (!w.mates.length || this.K.boss || this.brain === 'manifold' || this.idle || !w.p.alive) this.prey = null; else if (this.prey?.down > 0 || (this.pick = (this.pick ?? 0) - dt) < 0) { this.pick = w.r.range(2.2, 4.5); let bs = 1.5 / (5 + Math.hypot(w.p.x - this.x, w.p.z - this.z)) * w.r.range(0.7, 1.3); this.prey = null; for (const m of w.mates) if (m.alive) { const v = (m.id === 'harrow' ? 1.05 : 0.75) / (5 + Math.hypot(m.x - this.x, m.z - this.z)) * w.r.range(0.7, 1.3); if (v > bs) { bs = v; this.prey = m; } } } return this.p; }
  hit(dmg, push) { if (this.prey) this.prey.harm(dmg); else this.w.harm(dmg, this, push); }
  get mid() { return this.y + this.b.h * this.big * 0.6; }
  play(act, len) { this.act = act; this.at = 0; this.len = len; this.done = 0; }
  step(real) {
    const w = this.w, p = this.choose(real), K = this.K; if (this.form > 0) { this.form -= real * w.flow; this.set(); return; } const drag = this.daze > 0 ? 0.35 : 1; this.daze = Math.max(0, this.daze - real * w.flow); this.slow = w.flow * w.dragAt(this.x, this.y + 1, this.z) * drag; const dt = real * this.slow; this.flash = Math.max(0, this.flash - real * 7); if (dt <= 0) return;
    this.age += dt; this.hurt = Math.max(0, this.hurt - dt * (K.boss ? 3.5 : 8)); this.kick = Math.max(0, this.kick - dt * 6); if (this.act) { this.at += dt / this.len; if (this.at >= 1) { this.act = ''; this.at = 0; } }
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); this.d = d; this.think -= dt; this.wait -= dt; if ((this.look = (this.look ?? 0) - dt) < 0) { this.look = 0.18 + w.r() * 0.1; this.sees = p.alive && w.land.sees(this.x, this.y + K.eye, this.z, p.x, p.y + p.eye - 0.1, p.z); if (this.sees) this.seen = 0; } this.seen += dt;
    this.want = [0, 0]; this.turn = Math.atan2(dx, dz); if (this.idle) this.calm(dt, d, dx, dz); else BRAIN[this.brain].call(this, dt, d, dx, dz); if (!K.still) this.go(dt);
    this.yaw += clamp(wrap(this.turn - this.yaw), -1, 1) * ease(this.spin ?? 7, dt) * (this.act === 'leap' ? 0 : 1); const ty = p.y + p.eye * 0.75 - (this.y + K.eye); this.pitch += (Math.atan2(ty, Math.max(d, 1)) - this.pitch) * ease(8, dt); this.set();
  }
  go(dt) {
    const K = this.K, L = this.w.land; let [ux, uz] = this.want; for (const f of this.w.foes) { if (f === this || f.dead) continue; const ax = this.x - f.x, az = this.z - f.z, m = Math.hypot(ax, az), n = K.r + f.K.r + 0.5; if (m < n && m > 0.01) { ux += ax / m * (n - m) * 3; uz += az / m * (n - m) * 3; } }
    if (this.act === 'leap') { this.vy -= 17 * dt; this.air += this.vy * dt; const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; if (L.edge(nx, nz) > -0.5 && L.edge(nx, nz) > L.edge(this.x, this.z)) { this.vx = this.vz = 0; } else { this.x = nx; this.z = nz; } const pos = { x: this.x, y: this.y + this.air, z: this.z }; L.push(pos, K.r, 0.6, 0.5); this.x = pos.x; this.z = pos.z; const y = L.floor(this.x, this.z, this.y + this.air + 0.8), a = this.y + this.air - y; this.y = y; this.air = a; if (a <= 0 && this.vy < 0) { this.air = 0; this.act = ''; this.w.say('land', { foe: this }); } return; }
    const k = ease(this.act === 'dash' ? 20 : this.act === 'rush' ? 6 : K.boss ? 3 : 8, dt); this.vx += (ux - this.vx) * k; this.vz += (uz - this.vz) * k; const sp = Math.hypot(this.vx, this.vz), pos = { x: this.x + this.vx * dt, y: this.y, z: this.z + this.vz * dt }; L.push(pos, K.r, this.b.h * this.big, 0.7); if (K.boss || this.fits(pos.x, pos.z) || !this.fits(this.x, this.z)) { this.x = pos.x; this.z = pos.z; } else { this.vx *= 0.2; this.vz *= 0.2; this.stuck = (this.stuck ?? 0) + dt; if (this.stuck > 0.6) { this.path = null; this.goal = null; this.stuck = 0; const f = L.free(this.x, this.z, 2); if (f >= 0) { const s = L.spot(f); this.x += (s.x - this.x) * 0.3; this.z += (s.z - this.z) * 0.3; } } }
    if (!K.boss && !this.fits(this.x, this.z)) { this.lost2 = (this.lost2 ?? 0) + dt; if (this.lost2 > 0.5) { const f = L.free(this.x, this.z, 8); if (f >= 0) { const s = L.spot(f), ax = s.x - this.x, az = s.z - this.z, m = Math.hypot(ax, az), v = Math.min(m, 5 * dt); if (m > 0.01) { this.x += ax / m * v; this.z += az / m * v; } if (this.lost2 > 2.5) { this.x = s.x; this.z = s.z; this.y = s.y; this.lost2 = 0; } } this.path = null; this.goal = null; } } else this.lost2 = 0;
    const y = L.floor(this.x, this.z, this.y + 0.9); this.y += (y - this.y) * ease(14, dt); const h = this.b.h, four = this.b.four, step = clamp(sp * (four ? 0.11 : 0.17), 0, (four ? 0.34 : 0.42) * h); if (step > 0.001) { const was = Math.floor(this.gait / Math.PI); this.gait += Math.PI * sp / (2 * step) * dt * Math.min(1, sp); if (K.boss && Math.floor(this.gait / Math.PI) !== was) this.w.say('tread', { foe: this, hard: this.act === 'rush' }); }
  }
  // Whether it can stand here: walkable ground at its own height, not the top of the ruin above its head.
  fits(x, z) { const L = this.w.land, c = L.cell(x, z); return L.ok[c] && Math.abs(L.W[c] - this.y) < 1.4; }
  // Walks along a path to a goal; true when there.
  follow(g, speed, dt) { if (!g) return true; if (!this.path || this.pathTo !== g) { this.path = this.w.route(this, g); this.pathTo = g; if (!this.path) return true; } while (this.path.length && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 0.7) this.path.shift(); if (!this.path.length) return true; const q = this.path[0], dx = q.x - this.x, dz = q.z - this.z, m = Math.hypot(dx, dz); this.want = [dx / m * speed, dz / m * speed]; return false; }
  // Looks for a good place to stand: right distance, a clear view, apart from the others, from another side than now.
  spot(near, far, view = true) { const w = this.w, p = this.p, L = w.land; let best = null, bs = -1e9; const a0 = Math.atan2(this.x - p.x, this.z - p.z); for (let i = 0; i < 9; i++) { const a = a0 + w.r.range(-1.5, 1.5) * (i < 3 ? 0.4 : 1), d = w.r.range(near, far), k = L.free(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 3); if (k < 0) continue; const s = L.spot(k); let v = -Math.hypot(s.x - this.x, s.z - this.z) * 0.09 + w.r() * 0.8 + (s.y - p.y) * 0.25; if (w.within(s.x, s.z, this) > 2) v -= 6; if (view && L.sees(s.x, s.y + this.K.eye, s.z, p.x, p.y + 1.5, p.z)) v += 2.2; for (const f of w.foes) if (f !== this && !f.dead) { const m = Math.hypot((f.goal?.x ?? f.x) - s.x, (f.goal?.z ?? f.z) - s.z); if (m < 5) v -= (5 - m) * 0.5; } if (v > bs) { bs = v; best = s; } } return best; }
  // Nothing going on: it walks its rounds, stands, looks about. It notices you when you are close, in front of it, and not crouching.
  calm(dt, d, dx, dz) {
    const w = this.w, front = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / (d || 1), reach = (front > 0.2 ? 30 : 10) * (w.p.crouch ? 0.55 : 1); this.hunch = Math.max(0, (this.hunch ?? 0) + (this.sees && d < reach ? dt * (d < 13 ? 3 : 1.3) : -dt * 0.5)); if (this.hunch > 0.75) { w.alert(this); return; }
    this.ready += (0 - this.ready) * ease(3, dt); if (!this.goal || this.think < 0) { this.goal = w.r() < 0.45 ? null : w.spotIn(this.area ?? { x: this.x, z: this.z, r: 8 }); this.path = null; this.think = w.r.range(4, 9); this.gaze = this.yaw + w.r.range(-1.4, 1.4); } if (this.goal && !this.follow(this.goal, this.K.speed * 0.3, dt)) this.turn = Math.atan2(this.want[0], this.want[1]); else this.turn = (this.gaze ?? this.yaw) + Math.sin(this.age * 0.5 + this.id) * 0.5; this.spin = 2.2; this.glance = Math.sin(this.age * 0.8 + this.id * 2) * 0.5; if (this.hunch > 0.3) this.turn = Math.atan2(dx, dz);
  }
  strafe(sp) { const a = this.turn + Math.PI / 2 * this.side; this.want = [Math.sin(a) * sp, Math.cos(a) * sp]; }
  dash() { this.play('dash', 0.42); const a = this.turn + this.side * this.w.r.range(1.1, 1.9); this.dx = Math.sin(a) * 12.5; this.dz = Math.cos(a) * 12.5; this.side *= -1; this.w.say('skate', { foe: this }); }
  hand() { return through(this.M, 13, muzzle(this.b)); }
  strike() { this.move = 'slam'; this.play('slam', 1.8 / this.w.haste); this.wait = 2.9 - this.stage * 0.3; this.w.say('rear', { foe: this, slam: 1 }); }
}
const mz = new Map(); function muzzle(b) { let m = mz.get(b); if (!m) { let far = -1e9; for (const p of b.M.pieces) if (p.bone === 13 && p.c[2] > far) { far = p.c[2]; m = [p.c[0], p.c[1], p.c[2] + p.size]; } mz.set(b, m ??= [0, b.h * 0.6, 0.4]); } return m; }
function shooter(dt, d, near, far, rounds, gap, rest) {
  const w = this.w, K = this.K, fast = w.haste; if (this.act === 'dash') { this.want = [this.dx, this.dz]; return; } if (this.act === 'stagger') return; this.ready += ((this.seen < 2.5 ? 1 : 0) - this.ready) * ease(6, dt);
  if (!this.goal || this.think < 0) { this.goal = this.spot(near, far); this.path = null; this.think = w.r.range(2.4, 4.8); }
  const there = this.follow(this.goal, K.speed * fast * (this.burst > 0 ? 0.35 : 1), dt); if (there) this.strafe(K.speed * 0.32 * Math.sin(this.age * 0.8 + this.id)); if (!this.sees && this.seen > 0.8) this.turn = Math.hypot(this.vx, this.vz) > 0.5 ? Math.atan2(this.vx, this.vz) : this.turn;
  if (this.burst > 0) { this.next -= dt; if (this.next <= 0) { this.next = gap; this.burst--; const h = this.hand(); w.bolt(this, h, { speed: 29, dmg: 11, spread: 0.02 }); this.kick = 1; if (!this.burst) { w.release(this); this.wait = rest * w.r.range(0.8, 1.35) / fast; if (w.r() < 0.45) this.think = 0; } } }
  else if (this.wait < 0 && this.sees && d < 42 && w.take(this)) { this.burst = rounds; this.next = 0.42; w.say('charge', { foe: this, secs: 0.42 }); }
  if (this.shy > this.max * 0.35 && this.act === '') { this.shy = 0; if (w.r() < 0.8) this.dash(); }
}
const BRAIN = {
  prism(dt, d) { shooter.call(this, dt, d, 9, 19, 3, 0.15, 1.9); }, shardling(dt, d) { shooter.call(this, dt, d, 5, 12, 2, 0.13, 1.6); },
  lancer(dt, d) {
    const w = this.w, p = this.p; if (this.act === 'dash') { this.want = [this.dx, this.dz]; return; } if (this.act === 'stagger') { w.release(this); this.aim = this.twice = 0; return; } this.ready += ((this.seen < 3 ? 1 : 0) - this.ready) * ease(5, dt);
    if (this.aim > 0) { this.aim -= dt; const q = [p.x + p.vx * 0.05, p.y + p.eye * 0.8, p.z + p.vz * 0.05]; if (this.aim > 0.28) this.mark = q; if (!this.sees && this.aim > 0.3) { this.lost = (this.lost ?? 0) + dt; if (this.lost > 0.7) { this.aim = 0; this.lost = 0; w.release(this); this.wait = 0.8; this.think = 0; return; } } if (this.aim <= 0) { const h = this.hand(); w.bolt(this, h, { speed: 95, dmg: 44, at: this.mark, kind: 'lance', r: 0.10 }); this.kick = 2.2; if (this.fury && !this.twice) { this.twice = 1; this.aim = 0.62; this.mark = [p.x, p.y + p.eye * 0.8, p.z]; w.say('charge', { foe: this, secs: this.aim, big: 1 }); return; } this.twice = 0; w.release(this); this.wait = w.r.range(1.9, 3.2) / w.haste * (this.fury ? 0.6 : 1); this.think = 0; this.dash(); } return; }
    if (!this.goal || this.think < 0) { this.goal = this.spot(20, 34); this.path = null; this.think = w.r.range(4, 7); } if (this.follow(this.goal, this.K.speed * w.haste, dt) && !this.sees) this.think = Math.min(this.think, 0.3); if (d < 8 && this.wait > 0.5 && this.act === '') { this.goal = null; this.dash(); }
    if (this.wait < 0 && this.sees && w.take(this)) { this.aim = 1.25 / w.haste; this.lost = 0; this.mark = [p.x, p.y + p.eye * 0.8, p.z]; w.say('charge', { foe: this, secs: this.aim, big: 1 }); }
    if (this.shy > this.max * 0.4 && this.act === '') { this.shy = 0; this.dash(); }
  },
  warden(dt, d, dx, dz) {
    const w = this.w; this.spin = this.pane > 6 ? 2.6 : 6; if (this.act === 'stagger') { w.release(this); return; } if (this.act === 'bash') { if (this.at > 0.38 && !this.done) { this.done = 1; if (d < 3.2) this.hit(30, { x: dx / d * 9, z: dz / d * 9 }); w.say('bash', { foe: this }); } if (this.at > 0.25 && this.at < 0.45) this.want = [dx / d * 9, dz / d * 9]; return; }
    const broke = this.pane < 9; if (d < 2.9 && this.wait < 0.8 && w.r() < dt * 5) { this.play('bash', 1.0); this.wait = 1.6; return; }
    if (this.think < 0 || !this.goal) { this.think = w.r.range(0.9, 1.8); this.goal = this.spot(broke ? 8 : 4.5, broke ? 15 : 8); this.path = null; } if (this.follow(this.goal, this.K.speed * w.haste * (broke ? 1.7 : 1), dt)) this.strafe(0.5 * Math.sin(this.age));
    if (this.wait < 0 && this.sees && d < 34 && w.take(this)) { this.wait = 2.7 / w.haste; this.shoot = 0.55; w.say('charge', { foe: this, secs: 0.55 }); } if (this.shoot > 0) { this.shoot -= dt; if (this.shoot <= 0) { const h = through(this.M, 6, [-this.b.J.hand[0], this.b.J.hand[1], this.b.J.hand[2] + 0.2]); w.bolt(this, h, { speed: 13, dmg: 26, kind: 'orb', r: 0.30, seek: 1.1 }); this.kick = 1; w.release(this); } }
  },
  splinter(dt, d, dx, dz) {
    const w = this.w, p = this.p; if (this.act === 'coil') { if (this.at > 0.94) { const q = clamp(d / 11.5, 0.32, 0.75), tx = p.x + p.vx * q * 0.45 - this.x, tz = p.z + p.vz * q * 0.45 - this.z; this.vx = tx / q * 1.05; this.vz = tz / q * 1.05; this.vy = 17 * q / 2 + 1.0; this.air = 0.02; this.act = 'leap'; this.at = 0; this.len = 1e9; this.done = 0; this.yaw = Math.atan2(tx, tz); w.say('leap', { foe: this }); } return; }
    if (this.act === 'leap') { if (!this.done && Math.hypot(p.x - this.x, p.z - this.z) < 1.05 && Math.abs(this.y + this.air + 0.5 - (p.y + p.eye * 0.6)) < 1.25) { this.done = 1; this.hit(20, { x: this.vx * 0.5, z: this.vz * 0.5 }); this.vx *= 0.3; this.vz *= 0.3; } this.wait = w.r.range(1.0, 2.1) / w.haste; if (this.token) w.release(this); return; } if (this.act === 'stagger') return;
    if (d < 7.2 && this.wait < 0 && this.sees && w.take(this)) { this.play('coil', 0.48); w.say('coil', { foe: this }); return; } if (d < 7.5 && this.sees) { const a = this.turn + this.side * 1.45 + (d < 4.5 ? this.side * 0.8 : -this.side * 0.25), s = this.K.speed * 0.72 * w.haste; this.want = [Math.sin(a) * s, Math.cos(a) * s]; this.turn = Math.atan2(this.want[0], this.want[1]) * 1; if (w.r() < dt * 0.3) this.side *= -1; this.turn = this.wait < 0.25 ? Math.atan2(dx, dz) : this.turn; return; }
    if (this.think < 0 || !this.goal) { this.think = 0.7 + w.r() * 0.5; this.goal = { x: p.x + w.r.range(-2, 2), y: p.y, z: p.z + w.r.range(-2, 2) }; this.path = null; } this.follow(this.goal, this.K.speed * w.haste, dt); if (Math.hypot(...this.want) > 0.5) this.turn = Math.atan2(this.want[0], this.want[1]);
  },
  // The Toller never leaves its place. mode: 'shut' or 'open', told by the job that brought it. hold: it waits, because its bells are ringing.
  toller(dt, d, dx, dz) {
    const w = this.w, p = this.p, st = this.stage; this.spin = 1.1; const a = wrap(Math.atan2(dx, dz)); this.turn = clamp(a * 0.4, -0.30, 0.30); this.glance = (this.glance ?? 0) + (clamp(wrap(a - this.yaw), -0.8, 0.8) - (this.glance ?? 0)) * ease(2.5, dt); if (this.up < 1) { this.up = Math.min(1, this.up + dt / 3.6); this.wait = 1.6; return; }
    this.gape += ((this.mode === 'open' ? 1 : 0) - this.gape) * ease(this.mode === 'open' ? 5 : 2.6, dt); if (this.mode === 'open') { this.act = ''; return; }
    if (this.act === 'slam') { if (this.at > 0.56 && !this.done) { this.done = 1; const [x, y, z] = this.to; w.quake(x, y, z); w.shake?.(1); if (Math.hypot(p.x - x, p.z - z) < 4.4 && p.y < y + 3) this.hit(46, { x: (p.x - x) * 2.4, z: 7, y: 5 }); } return; }
    if (this.act === 'fan') { if (this.at > 0.56 && !this.done) { this.done = 1; const n = 5 + st * 2; for (const s of [1, -1]) { const J = this.b.J.hand, h = through(this.M, s > 0 ? 4 : 6, [J[0] * s, J[1], J[2]]); for (let i = 0; i < n; i++) if ((i + (s > 0 ? 0 : 1)) % 2 === 0) w.bolt(this, h, { speed: 26, dmg: 15, kind: 'spear', r: 0.2, fan: (i - (n - 1) / 2) * 0.085, at: [p.x + p.vx * 0.5, p.y + 1.0, p.z + p.vz * 0.5] }); } } return; }
    if (this.act === 'toll') { if (this.at > 0.60 && !this.done) { this.done = 1; w.toll(this); } return; }
    if (this.wait > 0 || (this.hold && !this.cross)) return; const n = (this.turnN = (this.turnN ?? 0) + 1); if (this.cross || (st > 0 && n % 5 === 0)) { this.cross = 0; this.play('toll', 2.7); this.wait = 4.6; w.say('lift', { foe: this }); return; }
    if (n % 2) { const far = 22, hx = this.x, hz = this.z + 2, mx = p.x + p.vx * 0.35 - hx, mz = p.z + p.vz * 0.35 - hz, m = Math.hypot(mx, mz), k = Math.min(1, far / m), x = hx + mx * k, z = hz + mz * k, y = w.land.floor(x, z, p.y + 1.5), len = 2.0 - st * 0.18; this.arm = x > this.x ? 1 : -1; this.to = [x, y, z]; this.play('slam', len); this.wait = len + (1.5 - st * 0.35) / w.haste; w.omens.push({ x, y, z, r: 4.4, t: 0, len: len * 0.56 }); w.say('rear', { foe: this }); }
    else { this.play('fan', 1.9); this.wait = 3.1 - st * 0.35; w.say('charge', { foe: this, secs: 1.05, big: 1 }); }
  },
  // Manifold and its parts. It strikes the ground when you are near, throws a fan of splinters when you are not, and never hides.
  manifold(dt, d, dx, dz) {
    const w = this.w, B = this.big; this.spin = this.act === 'slam' && this.at > 0.4 ? 0 : 3.2; if (this.act === 'stagger') { this.burst = 0; w.release(this); return; }
    if (this.act === 'slam') { if (this.at > 0.56 && !this.done) { this.done = 1; w.quake(this.x + Math.sin(this.yaw) * B, this.y, this.z + Math.cos(this.yaw) * B); if (d < 1.6 + B * 1.2) this.hit(10 + 10 * B, { x: dx / d * 9, z: dz / d * 9, y: 4 }); } return; }
    if (this.act === 'throw') { if (this.at > 0.58 && !this.done) { this.done = 1; const h = this.hand(), n = this.level ? 3 : 7; for (let i = 0; i < n; i++) w.bolt(this, h, { speed: 25, dmg: 15, kind: 'spear', r: 0.18, fan: (i - (n - 1) / 2) * 0.11 }); } return; }
    this.ready += ((this.seen < 2.5 ? 1 : 0) - this.ready) * ease(6, dt); if (!this.goal || this.think < 0) { this.goal = this.spot(7, 15); this.path = null; this.think = w.r.range(1.8, 3.4); } if (this.follow(this.goal, this.K.speed * w.haste, dt)) this.strafe(1.2 * Math.sin(this.age * 0.7 + this.id));
    if (this.burst > 0) { this.next -= dt; if (this.next <= 0) { this.next = 0.14; this.burst--; w.bolt(this, this.hand(), { speed: 28, dmg: 11, spread: 0.03 }); this.kick = 1; if (!this.burst) w.release(this); } return; }
    if (this.wait < 0 && this.sees) { const c = w.r(), slow = this.level === 2 ? 1.5 : 1; if (d < 4 + B * 2.2 && c < 0.7) { this.play('slam', 1.7 / w.haste); this.wait = 2.6 * slow; w.say('rear', { foe: this, slam: 1 }); } else if (c < 0.5) { this.play('throw', 1.45 / w.haste); this.wait = 2.6 * slow; w.say('rear', { foe: this }); } else if (w.take(this)) { this.burst = this.level ? 4 : 9; this.next = 0.5; this.wait = 2.8 * slow; w.say('charge', { foe: this, secs: 0.5 }); } }
  },
  // The Glazier. Plates cover its ember; it slams, throws spears, and puts broken hunters together again until you break its song.
  glazier(dt, d, dx, dz) {
    const w = this.w, p = this.p, P = w.heart ?? w.places[w.place]; this.spin = this.act === 'slam' && this.at > 0.4 ? 0 : this.act === 'rush' ? 5 : 2.4; this.ready = 0; if (this.act === 'stagger') { this.want = [0, 0]; return; }
    if (this.act === 'slam') { if (this.at > 0.56 && !this.done) { this.done = 1; const r = Math.hypot(P.x - this.x, P.z - this.z); w.quake(this.x + Math.sin(this.yaw) * 3.2, this.y, this.z + Math.cos(this.yaw) * 3.2); if (d < 6) this.hit(38, { x: dx / d * 12, z: dz / d * 12, y: 5 }); } return; }
    if (this.act === 'throw') { if (this.at > 0.58 && !this.done) { this.done = 1; const h = through(this.M, 6, [-this.b.J.hand[0], this.b.J.hand[1], this.b.J.hand[2]]), n = 3 + this.stage; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.13; w.bolt(this, h, { speed: 27, dmg: 27, kind: 'spear', r: 0.22, fan: a, drop: 0 }); } } return; }
    if (this.act === 'mend') { this.song += dt; if (this.at > 0.62 && !this.done) { this.done = 1; const n = 2 + this.stage, L = w.fallen.splice(0, n); while (L.length < n) L.push({ kind: w.r.pick(['prism', 'splinter', 'splinter', 'shardling']), x: null }); for (const f of L) w.raise(f); } return; }
    // Runs at you, and strikes as soon as it is close.
    if (this.act === 'rush') { if (d < 6.8 || this.at > 0.94) { this.strike(); return; } this.want = [dx / d * 8.4, dz / d * 8.4]; return; }
    if (this.wait < 0) {
      this.turns = (this.turns ?? 0) + 1; this.sang = (this.sang ?? 0) + 1; const adds = w.foes.filter((f) => !f.dead && f !== this).length, c = w.r(), was = this.move;
      if (adds <= this.stage && this.sang > 4 && c < 0.6) { this.move = 'sing'; this.sang = 0; this.play('mend', 4.2); this.song = 0; this.hush = 0; this.wait = 5.0; w.say('sing', { foe: this }); }
      else if (d < 9 && c < 0.8) this.strike();
      else if (d >= 9 && d < 26 && this.sees && was !== 'slam' && c < 0.62) { this.move = 'slam'; this.play('rush', 2.0); this.wait = 9; w.say('rush', { foe: this }); }
      else { this.move = 'throw'; this.play('throw', 1.55 / w.haste); this.wait = 2.5 - this.stage * 0.35; w.say('rear', { foe: this }); }
      return;
    }
    if (this.think < 0) { this.think = w.r.range(2, 3.5); const a = w.r() * 6.283, r = w.r() * 13; this.goal = { x: P.x + Math.sin(a) * r, z: P.z + Math.cos(a) * r }; } if (d > 13 && this.goal) { const gx = lerp(this.goal.x, p.x, 0.5) - this.x, gz = lerp(this.goal.z, p.z, 0.5) - this.z, m = Math.hypot(gx, gz); if (m > 1) this.want = [gx / m * 2.8, gz / m * 2.8]; }
  },
};
