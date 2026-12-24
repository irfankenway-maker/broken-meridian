// The squad: up to two salvors made of code who come along when you ask them to. They walk with you, find their own place in a fight, go down, and get up again.
import { pose, through } from './pose.js'; import { strength } from './arms.js'; import { clamp, wrap, ease } from '../rng.js';
// hp: what they can take before they kneel. rounds, gap, rest: how they shoot. dmg: for one round at power 10, about a quarter of what you do.
export const MATES = {
  juno: { name: 'Juno', h: 1.74, hp: 190, walk: 5.6, rounds: 5, gap: 0.095, rest: [0.75, 1.3], dmg: 8, wide: 0.022, near: 5, far: 12, side: -1, muzzle: [0, 0.055, 0.56] },
  harrow: { name: 'Harrow', h: 1.90, hp: 300, walk: 5.0, rounds: 1, gap: 0.2, rest: [1.0, 1.5], dmg: 40, wide: 0.014, near: 3.5, far: 9, side: 1, muzzle: [0, 0.06, 0.62] },
};
export const SQUADS = [[], ['juno'], ['juno', 'harrow']];
const frames = {}; export function frame(id) { if (frames[id]) return frames[id]; const h = MATES[id].h, w = id === 'harrow' ? 1.12 : 1, P = (x, y, z = 0) => [x * h * w, y * h, z * h]; return (frames[id] = { h, ember: { bone: 1, at: P(0, 0.72) }, J: { hips: P(0, 0.53), chest: P(0, 0.62), neck: P(0, 0.825), head: P(0, 0.865, 0.005), crown: P(0, 1), shoulder: P(0.112, 0.785), elbow: P(0.130, 0.622, -0.012), hand: P(0.134, 0.470, 0.015), hip: P(0.055, 0.515), knee: P(0.060, 0.285, 0.022), ankle: P(0.062, 0.055, -0.022), toe: P(0.068, 0, 0.075) } }); }
export class Mate {
  constructor(w, id, n) { const K = MATES[id]; Object.assign(this, { w, id, K, n, body: frame(id), two: 1, kind: 'mate', eye: K.h - 0.14, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, gait: 0, age: n * 3, ready: 0, kick: 0, hurt: 0, hx: 0, hz: 0, glance: 0, act: '', at: 0, air: 0, hp: K.hp, max: K.hp, calm: 9, down: 0, help: 0, burst: 0, wait: 1, next: 0, think: 0, look: 0, foe: null, sees: false, goal: null, path: null, lost: 0, run: false, kills: 0, came: 0 }); this.M = new Float32Array(14 * 16); this.join(true); }
  get alive() { return this.down <= 0; }
  get mid() { return this.y + this.K.h * 0.62; }
  set() { pose(this, this.M); }
  hand() { const J = this.body.J.hand, m = this.K.muzzle; return through(this.M, 13, [-J[0] + m[0], J[1] + m[1], J[2] + m[2]]); }
  // Stands beside you again: at the start, after you fell, or when it was left too far behind.
  join(first) {
    const w = this.w, p = w.p, L = w.land, c = Math.cos(p.yaw), s = Math.sin(p.yaw); let best = null; for (const [a, b] of [[this.K.side * 1.9, 2.0], [this.K.side * 2.6, 1.0], [this.K.side * 1.4, 3.4], [-this.K.side * 2.2, 2.6], [0, 3.2], [0, 1.4]]) { const x = p.x + c * a + s * b, z = p.z - s * a + c * b, k = L.free(x, z, 1, p.y); if (k < 0) continue; const q = L.spot(k); if (Math.abs(q.y - p.y) > 1.6 || Math.hypot(q.x - p.x, q.z - p.z) < 0.8) continue; best = q; break; }
    if (!best && !first) return false; best ??= { x: p.x + c * this.K.side * 0.9, y: p.y, z: p.z - s * this.K.side * 0.9 }; if (!first) w.say('mskip', { mate: this, from: [this.x, this.y, this.z] }); Object.assign(this, { x: best.x, y: best.y, z: best.z, vx: 0, vz: 0, yaw: p.yaw + Math.PI, goal: null, path: null, lost: 0, came: 1 }); this.set(); return true;
  }
  // After you broke and time put you back, the squad is whole again as well.
  back() { Object.assign(this, { hp: this.max, down: 0, help: 0, act: '', at: 0, foe: null, burst: 0, calm: 9 }); this.join(); }
  harm(dmg) { if (this.down > 0) return; this.hp -= dmg * this.w.rule.bite; this.calm = 0; this.hurt = Math.min(0.5, this.hurt + 0.25); this.hx = this.w.r.range(-0.5, 0.5); this.hz = -0.6; if (this.hp <= 0) { this.hp = 0; this.down = 16; this.help = 0; this.burst = 0; this.foe = null; this.w.say('mdown', { mate: this }); } }
  // The hunter it shoots at: near, in view, better still the one you are fighting. It never starts a fight you did not start.
  choose() {
    const w = this.w, p = w.p, L = []; for (const f of w.foes) { if (f.dead || f.idle || f.form > 0.1) continue; const d = Math.hypot(f.x - this.x, f.z - this.z); if (d > 55) continue; L.push([f, d - (f === this.foe ? 5 : 0) - (f === w.last ? 7 : 0) + (f.K.boss ? 9 : 0)]); } L.sort((a, b) => a[1] - b[1]); this.sees = false; let pick = null; for (const [f] of L.slice(0, 4)) if (w.land.sees(this.x, this.y + this.eye, this.z, f.x, f.mid, f.z)) { pick = f; this.sees = true; break; } if (pick !== this.foe) { this.burst = 0; this.wait = Math.max(this.wait, 0.25); } this.foe = pick ?? (L[0]?.[1] < 30 ? L[0][0] : null); void p;
  }
  // A place to fight from: near you, with a view, beside your line of fire and not in it, and not where the other one stands.
  spot() {
    const w = this.w, p = w.p, L = w.land, f = this.foe; let best = null, bs = -1e9; const face = p.yaw + Math.PI; for (let i = 0; i < 7; i++) { const side = this.K.side * (i < 5 ? 1 : -1), a = face + side * w.r.range(0.55, 1.7), d = w.r.range(this.K.near, this.K.far), k = L.free(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 2, p.y); if (k < 0) continue; const s = L.spot(k); if (Math.abs(s.y - p.y) > 5) continue; let v = -Math.hypot(s.x - this.x, s.z - this.z) * 0.12 + w.r() * 0.6; if (f && L.sees(s.x, s.y + this.eye, s.z, f.x, f.mid, f.z)) v += 2.4; if (f) { const m = Math.hypot(s.x - f.x, s.z - f.z); if (m < 6) v -= (6 - m) * 0.6; } for (const q of w.mates) if (q !== this) { const m = Math.hypot((q.goal?.x ?? q.x) - s.x, (q.goal?.z ?? q.z) - s.z); if (m < 4) v -= 4 - m; } if (v > bs) { bs = v; best = s; } } return best;
  }
  slot() { const p = this.w.p, L = this.w.land, a = p.yaw + this.K.side * 0.75, d = 3.0 + this.n * 0.7, k = L.free(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 2, p.y); return k < 0 ? { x: p.x, y: p.y, z: p.z } : L.spot(k); }
  fits(x, z) { const L = this.w.land, c = L.cell(x, z); return L.ok[c] && Math.abs(L.W[c] - this.y) < 1.4; }
  step(real) {
    const w = this.w, p = w.p, dt = real * w.flow; if (dt <= 0) return; this.age += dt; this.kick = Math.max(0, this.kick - dt * 7); this.hurt = Math.max(0, this.hurt - dt * 5); this.calm += dt; const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
    if (this.down > 0) { this.down -= dt; this.act = 'stagger'; this.at = 0.5; this.ready += (0 - this.ready) * ease(6, dt); this.vx = this.vz = 0; this.pitch *= 1 - ease(3, dt); this.help = d < 2.4 && p.alive ? this.help + dt : Math.max(0, this.help - dt * 2); if (this.help > 1.3 || this.down <= 0) { const you = this.help > 1.3; Object.assign(this, { down: 0, help: 0, act: '', at: 0, hp: this.max * (you ? 0.8 : 0.5), calm: 0, wait: 0.8 }); w.say('mup', { mate: this, you }); } this.fall(dt); this.set(); return; }
    if (this.calm > 5) this.hp = Math.min(this.max, this.hp + this.max * 0.14 * dt); if ((this.look -= dt) < 0) { this.look = 0.3 + w.r() * 0.15; this.choose(); }
    const f = this.foe && !this.foe.dead ? this.foe : (this.foe = null); let want = [0, 0], turn = this.yaw, tilt = 0; this.think -= dt;
    if (f && d < 24) { if (!this.goal || this.think < 0 || this.kindOf !== 'fight') { this.goal = this.spot() ?? this.slot(); this.path = null; this.think = w.r.range(2.6, 5); this.kindOf = 'fight'; } want = this.follow(this.goal, d > 14 ? 8 : this.K.walk * (this.burst > 0 ? 0.45 : 1)); }
    else { const far = this.goal && this.kindOf === 'slot' ? Math.hypot(this.goal.x - p.x, this.goal.z - p.z) : 9; if (this.kindOf !== 'slot' || !this.goal || (far > 4.6 && this.think < 0) || (d > 5 && !this.path?.length && this.think < 0)) { this.goal = this.slot(); this.path = null; this.think = 0.45; this.kindOf = 'slot'; } if (d > 3.4 || this.path?.length) want = this.follow(this.goal, d > 9 ? 9.4 : d > 5 ? 6.8 : 3.6); }
    // It gives way when you walk into it, and never stands in front of your gun.
    if (d < 1.25 && d > 0.01) { want[0] -= dx / d * (1.25 - d) * 9; want[1] -= dz / d * (1.25 - d) * 9; } const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), along = -dx * fx - dz * fz, across = -dx * fz + dz * fx; if (along > 0.6 && along < 14 && Math.abs(across) < 0.9) { const s = across >= 0 ? 1 : -1, v = 4.2 * (1 - Math.abs(across) / 0.9) + 1.2; want[0] += fz * s * v; want[1] -= fx * s * v; }
    for (const q of w.mates) if (q !== this) { const ax = this.x - q.x, az = this.z - q.z, m = Math.hypot(ax, az); if (m < 1.3 && m > 0.01) { want[0] += ax / m * (1.3 - m) * 5; want[1] += az / m * (1.3 - m) * 5; } } this.go(want, dt); const sp = Math.hypot(this.vx, this.vz);
    this.run = sp > 6.2; const aimed = f && this.sees && !this.run; this.ready += ((aimed ? 1 : f ? 0.45 : 0) - this.ready) * ease(8, dt); if (aimed) { const bx = f.x - this.x, bz = f.z - this.z; turn = Math.atan2(bx, bz); tilt = Math.atan2(f.mid - (this.y + this.eye - 0.15), Math.max(1, Math.hypot(bx, bz))); this.glance *= 1 - ease(6, dt); } else if (sp > 0.7) { turn = Math.atan2(this.vx, this.vz); this.glance = Math.sin(this.age * 0.9 + this.n * 2) * 0.35; } else { if (d < 9 && Math.sin(this.age * 0.21 + this.n * 2) > 0.2) turn = Math.atan2(dx, dz); else turn = p.yaw + Math.PI + this.K.side * -0.7; this.glance = Math.sin(this.age * 0.6 + this.n * 3) * 0.5; }
    this.yaw += clamp(wrap(turn - this.yaw), -1.2, 1.2) * ease(9, dt); this.pitch += (tilt - this.pitch) * ease(9, dt); this.set(); this.fire(f, aimed && Math.abs(wrap(turn - this.yaw)) < 0.2, dt);
    // Left behind, stuck, or fallen: it steps through time to you.
    this.lost = d > 40 || Math.abs(p.y - this.y) > 9 ? this.lost + dt * 2 : d > 11 && sp < 0.8 ? this.lost + dt : 0; if (this.lost > 2.2 && p.alive && p.ground) { this.lost = 1.2; this.join(); }
  }
  follow(g, speed) { const w = this.w; if (!this.path) { this.path = w.route(this, g); if (!this.path) { this.path = []; return [0, 0]; } } while (this.path.length && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 0.6) this.path.shift(); const q = this.path[0]; if (!q) return [0, 0]; const x = q.x - this.x, z = q.z - this.z, m = Math.hypot(x, z) || 1; return [x / m * speed, z / m * speed]; }
  go([ux, uz], dt) {
    const L = this.w.land, k = ease(9, dt); this.vx += (ux - this.vx) * k; this.vz += (uz - this.vz) * k; const pos = { x: this.x + this.vx * dt, y: this.y, z: this.z + this.vz * dt }; L.push(pos, 0.34, 1.75, 0.7); if (this.fits(pos.x, pos.z) || !this.fits(this.x, this.z)) { this.x = pos.x; this.z = pos.z; this.stuck = 0; } else { this.vx *= 0.2; this.vz *= 0.2; this.stuck = (this.stuck ?? 0) + dt; if (this.stuck > 0.5) { this.path = null; this.goal = null; this.stuck = 0; const f = L.free(this.x, this.z, 2, this.y); if (f >= 0) { const s = L.spot(f); this.x += (s.x - this.x) * 0.3; this.z += (s.z - this.z) * 0.3; } } }
    this.fall(dt); const sp = Math.hypot(this.vx, this.vz), h = this.K.h, step = clamp(sp * 0.17, 0, 0.42 * h); if (step > 0.02) { const was = Math.floor(this.gait / Math.PI); this.gait += Math.PI * sp / (2 * step) * dt * Math.min(1, sp); if (Math.floor(this.gait / Math.PI) !== was && sp > 1.5) this.w.say('mstep', { mate: this }); }
  }
  fall(dt) { const y = this.w.land.floor(this.x, this.z, this.y + 0.9); this.y += (y - this.y) * ease(14, dt); }
  // Where a round goes: one of the pieces that are still there, rather the body than an arm, and never past a Warden's shield.
  // They go easy on a hunter who is nearly gone: the last shot is yours whenever you want it.
  mark(f) { const w = this.w, P = f.pieces, S = f.piece; let best = -1, bs = -1; for (let n = 0; n < 7; n++) { const i = w.r.int(0, P.length - 1); if (S[i] > 5) continue; const v = (P[i].bone < 2 ? 1 : 0.3) + w.r() * 0.5; if (v > bs) { bs = v; best = i; } } return best < 0 ? f.ember : [f.C[best * 3], f.C[best * 3 + 1], f.C[best * 3 + 2]]; }
  fire(f, on, dt) {
    const w = this.w, K = this.K; if (this.burst > 0) { if (!f) { this.burst = 0; return; } this.next -= dt; if (this.next > 0) return; this.next = K.gap; this.burst--; this.kick = K.rounds > 1 ? 0.7 : 1.6; if (!this.burst) this.wait = w.r.range(...K.rest);
      const h = this.hand(), t = this.mark(f), x = t[0] - h[0], y = t[1] - h[1], z = t[2] - h[2], n = Math.hypot(x, y, z) || 1, a = w.r.range(-1, 1) * K.wide, e = w.r.range(-1, 1) * K.wide, ux = x / n, uy = y / n, uz = z / n; let d = [ux + uz * a, uy + e, uz - ux * a]; const m = Math.hypot(...d); d = d.map((v) => v / m); const o = [h[0] - d[0] * 0.5, h[1] - d[1] * 0.5, h[2] - d[2] * 0.5], hit = w.trace(o[0], o[1], o[2], d[0], d[1], d[2], 90); this.w.say('mshot', { mate: this, from: h, to: [hit.x, hit.y, hit.z], d });
      w.strike({ ...hit, dx: d[0], dy: d[1], dz: d[2], ex: h[0], ey: h[1], ez: h[2], dmg: K.dmg * strength(w.p.power) * w.sharp * w.r.range(0.9, 1.1) * (!f.K.boss && f.hp < f.max * 0.22 ? 0.35 : 1), crit: 1.35, src: 'mate', perks: [], mate: this }); return; }
    this.wait -= dt; if (on && this.wait <= 0 && Math.hypot(f.x - this.x, f.z - this.z) < 46) { this.burst = K.rounds; this.next = 0; }
  }
}
