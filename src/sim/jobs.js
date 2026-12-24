// A job is anything with a beginning, a few steps and a crate at the end: an event in the open zone, or a story mission. Every step says what to do, where, and when it is done.
import { Foe } from './foes.js'; import { clamp, lerp } from '../rng.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Job {
  constructor(w, def) { Object.assign(this, { w, def, id: def.id, name: def.name, kind: def.kind ?? 'story', icon: def.icon ?? 'star', i: -1, foes: [], marks: [], queue: [], bar: null, count: '', text: '', t: 0, P: def.at ?? null, links: [], over: false, prop: null, st: {} }); }
  get S() { return this.def.steps[this.i]; }
  // Moves on to the next step. again: the same step from its start, after you broke.
  next(again) {
    const w = this.w; if (!again) { this.i++; this.wipe(); this.st = { t: 0 }; } else this.st = { ...this.st, t: 0, begun: false, wave: Math.max(-1, (this.st.wave ?? -1) - 1), rest: 1.5 }; this.queue = []; this.links = []; const S = this.S; this.bar = null; this.count = ''; if (!S) { this.over = true; w.say('jobDone', { job: this }); return; }
    if (S.at) this.P = { r: 12, y: 0, ...S.at }; if (S.text !== undefined) this.text = S.text; if (!again) for (const id of S.lines ?? []) w.say('line', { id, told: 1 }); STEP[S.do].start?.call(this, S, again); if (!again) w.say('jobStep', { job: this, i: this.i });
  }
  step(dt) {
    const w = this.w; if (this.i < 0) this.next(); if (this.over) return; this.t += dt; this.st.t += dt; this.foes = this.foes.filter((f) => !f.dead && !f.taken); this.d = this.P ? far(this.P, w.p) : 0; if (!w.p.alive) return;
    if (this.queue.length) this.queue = this.queue.filter((q) => { if (q.at > this.t) return true; const s = q.spot ?? w.gap(this.P); if (!s) { q.at = this.t + 0.4; return true; } this.bring(q.kind, s, q.o); return false; }); STEP[this.S.do].step.call(this, this.S, dt);
  }
  bring(kind, s, o = {}) { const f = new Foe(this.w, kind, s.x, s.y ?? this.w.land.floor(s.x, s.z), s.z, o); f.area = this.P; f.job = this; this.foes.push(f); this.w.foes.push(f); this.w.say('form', { foe: f }); return f; }
  // Lines up a wave: { prism: 2, splinter: 3 }.
  send(W) { const w = this.w, more = (w.twist === 'pack' ? 1.4 : 1) * (1 + Math.min(0.7, (w.danger - 1) * 0.07)); let t = this.t; for (const k in W) for (let i = 0; i < Math.max(1, Math.round(W[k] * more)); i++) this.queue.push({ kind: k, at: (t += 0.28) }); }
  // Keeps some hunters coming for as long as a step lasts.
  feed(S, dt) { const n = S.keep ?? 4; this.st.feed = (this.st.feed ?? 0.5) - dt; if (this.st.feed > 0 || this.foes.length + this.queue.length >= n + Math.floor((this.w.danger - 1) / 4) || this.w.live > 11) return; this.st.feed = S.every ?? 2.6; const L = S.kinds ?? ['splinter', 'prism', 'splinter', 'prism', 'lancer']; this.st.fed = (this.st.fed ?? -1) + 1; this.queue.push({ kind: L[this.st.fed % L.length], at: this.t }); }
  mark(m) { const o = { r: 0.55, hp: 260 * this.w.tough, flash: 0, hit: 0, dead: 0, job: this, seed: this.marks.length * 2.4, ...m }; o.max = o.hp; this.marks.push(o); this.w.marks.push(o); return o; }
  wipe() { for (const m of this.marks) if (!m.dead) m.dead = 1e-4; this.marks = []; }
  // The hunters that are left break by themselves when the work is done.
  hushAll() { const w = this.w; for (const f of this.foes) if (!f.dead) w.die2(f, { dx: 0, dy: 1, dz: 0, x: f.x, y: f.mid, z: f.z }, 1); this.foes = []; this.queue = []; if (this.P) w.say('pulse', { x: this.P.x, y: w.land.floor(this.P.x, this.P.z), z: this.P.z }); }
  retry() { if (this.i >= 0 && !this.over) { this.foes = []; this.next(true); } }
  stop() { this.over = true; this.wipe(); for (const f of this.foes) f.area = null; }
}
const spawnedAt = (j, S) => { if (j.st.begun) return true; if (j.d < (j.P.r ?? 12) + (S.wake ?? 7)) { j.st.begun = true; j.w.say('jobHot', { job: j }); return true; } return false; };
export const STEP = {
  // Go somewhere.
  go: { step(S) { if (this.d < (S.r ?? 6)) this.next(); } },
  // Say something and give it time.
  talk: { step(S) { if (this.st.t > (S.secs ?? 3)) this.next(); } },
  // Break every hunter that comes, wave by wave.
  fight: { start() { this.st.rest ??= 0.6; this.st.wave ??= -1; }, step(S, dt) { if (!spawnedAt(this, S)) return; const st = this.st, W = S.waves, left = this.foes.length + this.queue.length, last = st.wave >= W.length - 1; st.rest -= dt; this.count = st.wave < 0 ? '' : W.length > 1 ? `Wave ${st.wave + 1} of ${W.length}` : ''; if (st.rest <= 0 && left <= (last || st.wave < 0 ? 0 : 1)) { if (last) return this.next(); st.wave++; st.rest = 2; this.send(W[st.wave]); this.w.say('jobWave', { job: this, n: st.wave + 1, of: W.length }); } } },
  // Stand in a circle until it is full.
  hold: { start(S, again) { this.ring = S.ring ?? 6.5; this.st.k = again ? (this.st.k ?? 0) * 0.5 : 0; }, step(S, dt) { const st = this.st, inside = this.d < this.ring && Math.abs(this.w.p.y - this.w.land.floor(this.P.x, this.P.z)) < 5; if (inside) { if (!st.on) { st.on = 1; this.w.say('jobHot', { job: this }); } st.k += dt / S.secs; } this.inside = inside; this.bar = clamp(st.k); this.count = st.on ? (inside ? `${Math.max(0, Math.ceil(S.secs * (1 - st.k)))} s` : 'Get back in the circle') : ''; if (st.on) this.feed(S, dt); if (st.k >= 1) { this.ring = 0; if (S.old) this.w.burning.push([this.P.x, this.P.z]); this.hushAll(); this.next(); } } },
  // Shoot things to pieces: seeds of a rift, seals on a tower, the chains of a crate.
  break: { start(S, again) { if (!again) for (const m of S.marks ?? this.w.things(S, this.P)) this.mark(m); if (S.prop && !again) this.prop = { ...S.prop }; }, step(S, dt) { const left = this.marks.filter((m) => !m.dead).length; this.bar = null; this.count = `${this.marks.length - left} of ${this.marks.length}`; if (this.st.begun || this.marks.some((m) => m.hit)) { this.st.begun = true; this.feed(S, dt); } else spawnedAt(this, S); if (!left) { this.hushAll(); this.next(); } } },
  // One named hunter.
  hunt: { step(S) { const st = this.st, w = this.w; if (!st.foe) { if (this.d > this.P.r + (S.wake ?? 14)) return; const s = w.gap(this.P); if (!s) return; st.foe = this.bring(S.kind, s, { name: S.name, hp: S.hp, big: S.big ?? 1.35, tint: S.tint ?? 1 }); st.foe.elite = 1; st.adds = 0; for (const id of S.says ?? []) w.say('line', { id, told: 1 }); w.say('jobHot', { job: this }); if (S.adds) this.send(S.adds); } const f = st.foe; if (f.taken && !f.dead) { st.foe = null; return; } const k = clamp(f.hp / f.max); if (S.fury && !f.fury && k < 0.5 && !f.dead) { f.fury = 1; f.aim = 0; w.release(f); f.play('stagger', 1.3); f.wait = 1.6; w.say('fury', { foe: f }); w.say('stage', { foe: f }); } this.big = f.dead ? null : { name: S.name, k, note: (f.fury ? S.note2 : S.note) ?? '' }; if (S.adds && !f.dead && st.adds < 2 && k < (st.adds ? 0.33 : 0.66)) { st.adds++; this.send(S.adds); } if (f.dead > 0.4) { this.big = null; this.hushAll(); this.next(); } } },
  // The Glazier, away from its Crown.
  glazier: { step(S) { const st = this.st, w = this.w; if (!st.foe || (st.foe.taken && !st.foe.dead)) { if (this.d > this.P.r * 0.95) return; const c = w.clearing(this.P.x, this.P.z - 6); st.foe = this.bring('glazier', c, {}); st.foe.form = 2.2; w.boss = st.foe; w.say('jobHot', { job: this }); return; } if (st.foe.dead > 1.4) { this.hushAll(); this.next(); } } },
  // Manifold: one that breaks into two, those into four. The four are twins: break one, and its twin calls it back unless you break that one too.
  manifold: { start() { this.st = { t: 0, parts: [], n: 0 }; }, step(S) {
    const st = this.st, w = this.w, HP = [1, 0.36, 0.13], BIG = [2.9, 1.95, 1.35]; if (!st.parts.length) { if (this.d > this.P.r * 0.8) return; const f = this.bring('manifold', { x: this.P.x, z: this.P.z - 8 }, { hp: 1, big: BIG[0], tint: 2, name: 'Manifold' }); f.level = 0; st.parts.push({ f, l: 0 }); w.say('jobHot', { job: this }); for (const id of S.says ?? []) w.say('line', { id, told: 1 }); return; }
    for (const P of [...st.parts]) { if (!P.f.dead || P.spent) continue; const f = P.f; if (P.l < 2) { P.spent = 1; const pair = ++st.n; for (const q of [-1, 1]) { const a = f.yaw + Math.PI / 2 * q, k = w.land.free(f.x + Math.sin(a) * 2.2, f.z + Math.cos(a) * 2.2, 5), s = k >= 0 ? w.land.spot(k) : f, c = this.bring('manifold', s, { hp: HP[P.l + 1], big: BIG[P.l + 1], tint: 2, quick: 1, name: P.l ? 'Twin' : 'Half of Manifold' }); c.level = P.l + 1; c.side = q; c.wait = w.r.range(1, 2.4); st.parts.push({ f: c, l: P.l + 1, pair }); } w.say('split', { x: f.x, y: f.mid, z: f.z, foe: f }); if (P.l === 1 && !st.told) { st.told = 1; if (S.twins) w.say('line', { id: S.twins, told: 1 }); } if (P.l === 0 && S.halves) w.say('line', { id: S.halves, told: 1 }); }
      else { const T = st.parts.find((q) => q !== P && q.l === 2 && q.pair === P.pair); if (T.f.dead) { P.spent = T.spent = 1; continue; } P.back = P.back ?? this.t + 11; if (this.t >= P.back) { const c = this.bring('manifold', w.gap(this.P) ?? T.f, { hp: HP[2] * 0.7, big: BIG[2], tint: 2, name: 'Twin' }); c.level = 2; P.f = c; P.back = undefined; w.say('raise', { foe: c }); } } }
    this.links = st.parts.filter((P) => P.l === 2 && !P.spent && P.back).map((P) => { const T = st.parts.find((q) => q !== P && q.l === 2 && q.pair === P.pair); return { a: T.f, b: P.f, k: 1 - (P.back - this.t) / 11 }; });
    const rest = [1, 0.72 + 0.52, 0.26][0], whole = HP[0] + 2 * HP[1] + 4 * HP[2]; let left = 0; for (const P of st.parts) { if (!P.f.dead) left += HP[P.l] * P.f.hp / P.f.max; if (!P.f.dead && P.l < 2) left += 2 * HP[P.l + 1] + (P.l === 0 ? 4 * HP[2] : 0); else if (P.f.dead && P.l === 2 && !P.spent) left += 0.02; } void rest; const twins = st.parts.some((P) => P.l === 2 && !P.spent); this.big = { name: 'Manifold', k: clamp(left / whole), note: this.links.length ? 'Break its twin before it comes back' : twins ? 'Twins. Break both of a pair quickly' : 'Break it, and break what is left of it' };
    if (st.parts.length > 2 && st.parts.every((P) => P.f.dead && P.spent)) { this.big = null; this.hushAll(); this.next(); }
  } },
  // Puts a crate down; the job goes on (or ends) once it is open when wait is set.
  chest: { start(S, again) { if (again && this.st.c) return; const w = this.w, s = this.prop ? { x: this.prop.x, z: this.prop.z } : w.clearing(this.P.x, this.P.z); if (this.prop) this.prop.fell = 1; this.st.c = w.chest(s.x, s.z, Math.atan2(w.p.x - s.x, w.p.z - s.z), S.kind ?? 'event'); if (this.prop) this.st.c.fall = { h: this.prop.y - this.st.c.y, t: w.t }; this.st.c.job = this; }, step(S) { if (S.wait) { this.P = { x: this.st.c.x, z: this.st.c.z, r: 2, y: this.st.c.y }; if (this.st.c.open > 2.4) this.next(); } else this.next(); } },
};
void lerp;
