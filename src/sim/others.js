// Other players. All of them are made of code and live in this file: they have a name, a class, a gun and colours of their own, they roam the open places, run into fights and events, stand about in the station and make up your team for a strike.
// They never take anything of yours, they leave you the bigger part of every fight, and nothing you have to do is ever finished without you.
import { dice, clamp, wrap, ease } from '../rng.js'; import { Mate, MATES } from './mate.js'; import { GUNS, strength } from './arms.js'; import { near } from './classes.js';
// shape: which of the two bodies. dye: which colours. hue: the colour of the name in the chat.
export const ROSTER = [
  ['Captain Nap', 'harrow', 'bulwark', 'rook', 0, '#ffb27a'], ['Old Socks', 'harrow', 'beacon', 'raven', 1, '#d8b4ff'], ['Nomi', 'juno', 'strider', 'swift', 2, '#8fd0ff'], ['late again', 'juno', 'strider', 'finch', 3, '#a8e6ff'],
  ['Mango', 'juno', 'beacon', 'dipper', 4, '#ffd27a'], ['Second Spoon', 'harrow', 'bulwark', 'coot', 5, '#ffa58a'], ['bramble', 'juno', 'strider', 'wren', 6, '#a6eeb0'], ['Halfmoon', 'juno', 'beacon', 'kestrel', 7, '#cdbbff'],
  ['Mister Toast', 'harrow', 'bulwark', 'grebe', 8, '#ffcf9a'], ['Tuesday', 'juno', 'beacon', 'tern', 9, '#f4b8e0'], ['two left feet', 'harrow', 'strider', 'magpie', 10, '#9fe6dc'], ['Vesper', 'juno', 'strider', 'heron', 11, '#b9c8ff'],
  ['Grandpa Laser', 'harrow', 'bulwark', 'ibis', 1, '#ff9f9f'], ['Noodle', 'juno', 'strider', 'dipper', 5, '#ffe08a'], ['Pim', 'juno', 'beacon', 'swift', 8, '#c8f0a0'], ['Ottoline', 'juno', 'bulwark', 'tern', 11, '#ffc0a8'],
  ['quietstorm', 'harrow', 'strider', 'kestrel', 2, '#8ab8ff'], ['First Try', 'juno', 'bulwark', 'rook', 3, '#ffb0b0'], ['Lin', 'juno', 'beacon', 'wren', 0, '#e0c8ff'], ['Big Dumpling', 'harrow', 'bulwark', 'coot', 9, '#ffd8a8'],
  ['zero chill', 'juno', 'strider', 'finch', 7, '#a0f0ff'], ['Marigold', 'juno', 'beacon', 'raven', 10, '#ffd060'], ['Uncle Reload', 'harrow', 'strider', 'bittern', 6, '#a8e8c8'], ['sunny side', 'juno', 'bulwark', 'grebe', 4, '#ffe6a0'],
];
// Plates and edges, dark enough to belong in this world and far enough apart to tell people by.
const DYES = [
  [[0.44, 0.40, 0.33], [0.50, 0.13, 0.07]], [[0.16, 0.17, 0.20], [0.42, 0.26, 0.60]], [[0.13, 0.24, 0.40], [0.84, 0.80, 0.68]], [[0.50, 0.50, 0.48], [0.10, 0.42, 0.52]], [[0.62, 0.36, 0.09], [0.14, 0.15, 0.17]], [[0.17, 0.22, 0.16], [0.80, 0.34, 0.10]],
  [[0.15, 0.32, 0.22], [0.74, 0.60, 0.22]], [[0.30, 0.25, 0.42], [0.72, 0.70, 0.76]], [[0.48, 0.30, 0.20], [0.86, 0.74, 0.50]], [[0.44, 0.17, 0.28], [0.80, 0.72, 0.66]], [[0.12, 0.32, 0.34], [0.86, 0.42, 0.26]], [[0.70, 0.67, 0.60], [0.56, 0.42, 0.14]],
];
const GLOW = { strider: [0.35, 0.72, 1.0], bulwark: [1.0, 0.52, 0.20], beacon: [0.74, 0.48, 1.0] };
// Where the barrel of a gun ends, seen from its grip.
const BARREL = { tern: [0.056, 0.585], swift: [0.054, 0.53], raven: [0.056, 0.69], wren: [0.056, 0.47], kestrel: [0.062, 0.622], finch: [0.052, 0.245], coot: [0.046, 0.41], dipper: [0.05, 0.242], magpie: [0.05, 0.33], bittern: [0.06, 0.34], grebe: [0.066, 0.53], rook: [0.058, 0.49], ibis: [0.06, 0.46], heron: [0.056, 0.825] };
// How somebody of the crowd shoots with a gun: in its own rhythm, but always about as strong as Juno and Harrow are.
export function hold(gun, shape, side) {
  const G = GUNS[gun], close = !!G.pellets, one = close || G.rpm < 240, gap = one ? 0.2 : Math.max(0.065, 60 / (G.snap ?? G.rpm)), rounds = one ? 1 : G.burst ?? clamp(Math.round(G.rpm / 125), 4, 8), rest = one ? [Math.max(0.6, 80 / G.rpm), Math.max(0.9, 120 / G.rpm)] : [0.7, 1.25], turn = rounds * gap + (rest[0] + rest[1]) / 2, B = BARREL[gun];
  return { name: '', h: MATES[shape].h, hp: shape === 'harrow' ? 280 : 210, walk: shape === 'harrow' ? 5 : 5.6, rounds, gap, rest, dmg: 24.5 * turn / rounds, wide: close ? 0.03 : 0.018, near: close ? 3 : 5, far: close ? 8 : 12, reach: close ? [5, 11] : G.rpm < 120 ? [18, 32] : [9, 22], side, muzzle: [0, B[0], B[1]] };
}
// --- What they say ---
const SAY = {
  hello: ['hey', 'hi there', 'oh good, company', 'nice coat', 'o7', 'mind if I tag along?', 'I was here first. Kidding. Hi', 'hello from the other side of that rock', 'you look like you know where you are going', 'heyyy'],
  event: ['over there!', 'ooh, I am in', 'something is up, come on', 'race you', 'free crate, probably', 'on my way', 'who is coming?', 'I will bring the bullets', 'that looks dangerous. Going', 'finally, some noise'],
  won: ['gg', 'easy. I was only scared twice', 'we are so good at this', 'nice one everybody', 'again?', 'that went better than the last time', 'clean', 'my legs are shaking, great job', 'who did most of that? not me', 'and nobody fell off anything'],
  boss: ['IT FELL', 'that was huge', 'we did that!', 'I am telling everyone about this', 'did you see it go down??', 'okay I need to sit down', 'good night, big guy'],
  streak: ['nice shooting', 'okay, show off', 'leave some for me', 'wow', 'remind me to stay on your side', 'did you even blink?', 'that was beautiful'],
  down: ['I am fine. This is fine', 'little help?', 'I tripped. On a laser', 'floor inspection, all good down here', 'ow ow ow', 'tell my plants I love them', 'nobody saw that'],
  up: ['thank you!!', 'you are a legend', 'owe you one', 'my hero', 'and we never speak of this', 'back in business', 'best medic in the ring'],
  coming: ['hold on, coming!', 'got you, one second', 'stay there. well, obviously', 'on my way to you', 'nobody gets left behind'],
  saved: ['up you get', 'there you go', 'good as new', 'we have all been there', 'dust yourself off', 'no charge'],
  again: ['unlucky', 'you nearly had it', 'happens to me hourly', 'shake it off', 'that one did not count'],
  find: ['ooh, what did you get?', 'okay I am jealous', 'that glow!', 'keep it. KEEP it', 'some people have all the luck', 'purple is your colour'],
  bye: ['my tea is ready, bye all', 'got to go, soup is boiling', 'one more run. No. Bye', 'good game, see you around', 'my bus is here', 'off to bed, be safe out there', 'back in ten', 'the cat wants something. bye'],
  start: ['ready when you are', 'okay, who has a plan?', 'I read about this one. Forgot all of it', 'stretching first', 'follow the one with confidence. Not me', 'good luck all'],
  heal: ['stand in the light', 'circle here!', 'free healing, today only'],
  wall: ['behind my wall!', 'wall is up', 'door is closed, sorry'],
  roam: ['this place is unreal', 'anybody else hear humming?', 'found a crate. It was empty. I had opened it', 'just walking. It is nice', 'five more minutes, I said an hour ago', 'I love it out here', 'did that rock move?', 'my gun is prettier than me', 'someone should paint this'],
  home: ['does Bo ever sleep?', 'I came for one thing and forgot it', 'good soup today', 'ten more runs and this rifle is perfect', 'nice evening. Is it evening?', 'anyone up for a strike later?', 'the floor here is so clean', 'I sold the wrong helmet again'],
};
// Somebody asks, somebody else answers.
const TALK = [['is the jungle as bad as they say?', 'worse. Go, it is lovely'], ['how do I look?', 'expensive'], ['shotgun or laser?', 'yes'], ['did you finish the raid?', 'it finished me'], ['what is that smell?', 'success. Or Bo is welding'], ['you still owe me a grenade', 'look up'], ['how long have you been playing?', 'since lunch. Which lunch, no idea'], ['do the machines ever sleep?', 'only when we help them'], ['one more?', 'one more']];
const LONG = { wave: 1.9, cheer: 2.2, dance: 4.6, nod: 1.2, point: 1.7 };
const D2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Other extends Mate {
  constructor(w, who, n, mode) {
    const [name, shape, cls, gun, dye, hue] = who; super(w, shape, n); const r = w.crew.r, side = n % 2 ? 1 : -1;
    Object.assign(this, { id: `o${ROSTER.indexOf(who)}`, shape, name, cls, gun, hue, mode, player: 1, coat: { shell: DYES[dye][0], trim: DYES[dye][1], glow: GLOW[cls] }, K: { ...hold(gun, shape, side), name }, power: r.range(5, 14), life: r.range(150, 300), em: '', et: 0, ek: 0, el: 0, bold: r() < 0.6 ? 1 : 0, met: 0, kindOf: '', busy: 0, going: 0 }); this.hp = this.max = this.K.hp; this.dmg = this.K.dmg; this.age = r() * 20;
  }
  // They stay where they are when time puts you back; only the ones of your team come along.
  back() { if (this.mode === 'team') return super.back(); Object.assign(this, { hp: this.max, down: 0, help: 0, act: '', at: 0, foe: null, burst: 0, calm: 9, goal: null, path: null }); }
  emote(kind) { if (this.down > 0 || this.ek > 0.2) return false; this.em = kind; this.et = 0; this.el = LONG[kind]; this.w.say('emote', { mate: this, kind }); return true; }
  // Paths are looked for when there is time for it; until then they wait a step.
  follow(g, v) { if (!this.path && this.w.routes >= 2) return [0, 0]; return super.follow(g, v); }
  step(real) {
    if (real <= 0) return; const on = this.em && this.et < this.el && this.down <= 0 && Math.hypot(this.vx, this.vz) < 1.6 && this.ready < 0.4; this.et += real; this.ek = clamp(this.ek + (on ? 5 : -6) * real); if (this.em && !on && this.ek <= 0) this.em = '';
    this.K.dmg = this.dmg; if (this.down <= 0) this.deed(real); if (this.mode === 'team' || this.down > 0) return super.step(real); if (this.mode === 'home') this.home(real); else this.roam(real);
  }
  // A power of its class every now and then, when it helps you or the one who uses it.
  deed(dt) {
    const w = this.w, p = w.p, f = this.foe; if ((this.power -= dt) > 0 || !f || f.dead || !this.sees || w.home) return; const r = w.crew.r, fd = D2(this, f), d = D2(this, p), K = strength(p.power) * (this.mode === 'team' ? 1 : 0.7); this.power = 1;
    if (this.cls === 'strider' && fd < 24) { let at = this.hand(), q = f; const hit = []; for (let n = 0; n < 3 && q; n++) { const x = q.x - at[0], y = q.mid - at[1], z = q.z - at[2], L = Math.hypot(x, y, z) || 1, to = [q.x, q.mid, q.z]; w.say('zap', { from: at, to, foe: q, mate: this }); w.hurt(q, 40 * K * (!q.K.boss && q.hp < q.max * 0.35 ? 0.3 : 1), { x: q.x, y: q.mid, z: q.z, dx: x / L, dy: y / L, dz: z / L, piece: -1, src: 'fork', mate: this }); hit.push(q.id); at = to; q = near(w, ...to, 8, hit); } this.power = r.range(13, 20); }
    else if (this.cls === 'bulwark' && fd > 7 && fd < 30 && w.walls.length < 2) { const a = Math.atan2(f.x - this.x, f.z - this.z), x = this.x + Math.sin(a) * 1.9, z = this.z + Math.cos(a) * 1.9, y = w.land.floor(x, z, this.y + 1); if (Math.abs(y - this.y) > 1.2) return; w.walls.push({ x, y, z, yaw: a + Math.PI, w: 4.4, h: 2.4, hot: false, t: 0, len: 9, hp: 260 * w.bite, max: 260 * w.bite, hit: 0, mate: this }); w.say('wall', { x, y: y + 1, z, yaw: a + Math.PI, mate: this }); this.power = r.range(22, 32); if (d < 14) speak(w, this, 'wall', 0.4); }
    else if (this.cls === 'beacon' && w.auras.length < 3 && (this.hp < this.max * 0.6 || (d < 9 && p.hp < p.maxHp * 0.65))) { const y = w.land.floor(this.x, this.z, this.y + 1); w.auras.push({ kind: 'heal', x: this.x, y, z: this.z, r: 4.2, t: 0, len: 10 }); w.say('circle', { x: this.x, y, z: this.z, r: 4.2, mate: this }); this.power = r.range(24, 34); if (d < 16) speak(w, this, 'heal', 0.6); }
  }
  // --- Out there ---
  // Whom it fights: whoever is awake and near. It leaves the one you are shooting at to you, and only now and then does somebody bold open a fight close to you.
  choose() {
    if (this.mode === 'team') return super.choose(); const w = this.w, p = w.p, c = w.crew; let best = null, bs = 46; if (!this.going) for (const f of w.foes) { if (f.dead || f.form > 0.1 || f.taken) continue; const d = D2(f, this), you = D2(f, p); if (d > 42 || you > 52) continue; if (f.idle && !(this.bold && w.real > c.open && d < 24 && you > 13 && you < 36 && p.alive && p.down <= 0 && w.state !== 'fight')) continue; const v = d - (f === this.foe ? 5 : 0) + (f === w.last ? 7 : 0) + (f.K.boss ? 3 : 0) + (f.idle ? 14 : 0); if (v < bs) { bs = v; best = f; } }
    if (best !== this.foe) { this.burst = 0; this.wait = Math.max(this.wait, 0.3); } this.foe = best; this.sees = !!best && w.land.sees(this.x, this.y + this.eye, this.z, best.x, best.mid, best.z); if (best?.idle && this.sees) c.open = w.real + 45;
  }
  // All of them together do no more than two of the squad would. Far from you they only keep the others busy.
  fire(f, on, dt) { if (this.mode === 'roam' && f) { const w = this.w, n = w.mates.filter((m) => m.mode === 'roam' && m.foe && m.alive).length; this.K.dmg = this.dmg * Math.min(1, 1.7 / Math.max(1, n)) * (D2(f, w.p) > 40 ? 0.12 : 1) * (f.elite || f.K.boss ? 0.7 : 1); if ((f.elite || f.K.boss) && D2(f, w.p) > 40 && f.hp < f.max * 0.6) this.K.dmg = 0.01; } super.fire(f, on, dt); }
  // Whether a point can be a goal: inside the fight where there is one, and not over the edge.
  fine(s) { const w = this.w; return w.land.edge(s.x, s.z) < -1.5 && (w.zone || w.home || w.within(s.x, s.z) < -1 || w.within(this.x, this.z) > -1); }
  pick(x, z, r, y) { const L = this.w.land, k = L.free(x, z, r, y); if (k < 0) return null; const s = L.spot(k); return this.fine(s) ? s : null; }
  // A place to fight from, seen from the enemy: with a view, not in front of your gun, and not on top of somebody.
  nest(f) {
    const w = this.w, p = w.p, r = w.crew.r, [lo, hi] = this.K.reach, from = Math.atan2(this.x - f.x, this.z - f.z); let best = null, bs = -1e9; for (let i = 0; i < 7; i++) { const a = from + r.range(-1.3, 1.3), d = r.range(lo, hi), s = this.pick(f.x + Math.sin(a) * d, f.z + Math.cos(a) * d, 2, f.y); if (!s) continue; let v = r() - D2(s, this) * 0.08 - Math.max(0, D2(s, p) - 30) * 0.2; if (w.land.sees(s.x, s.y + this.eye, s.z, f.x, f.mid, f.z)) v += 2.6; const qx = s.x - p.x, qz = s.z - p.z, ahead = -qx * Math.sin(p.yaw) - qz * Math.cos(p.yaw), off = Math.abs(qx * Math.cos(p.yaw) - qz * Math.sin(p.yaw)); if (ahead > 0 && off < 2 + ahead * 0.14) v -= 4; if (D2(s, p) < 4) v -= 3; for (const m of w.mates) if (m !== this && D2(m.goal ?? m, s) < 4) v -= 2; if (v > bs) { bs = v; best = s; } } return best;
  }
  // The next piece of a longer way.
  towards(g) { const m = D2(g, this); if (m < 28) return this.pick(g.x, g.z, 5) ?? null; const W = this.w.land.way(this.x, this.z, g.x, g.z, 24000, this.y); if (W?.length) { let s = null, x = this.x, z = this.z, l = 0; for (const q of W) { l += Math.hypot(q.x - x, q.z - z); if (s && l > 26) break; s = q; x = q.x; z = q.z; } if (D2(s, g) < m - 1) return s; } const r = this.w.crew.r, a = Math.atan2(g.x - this.x, g.z - this.z); for (let i = 0; i < 8; i++) { const b = a + r.range(-0.25, 0.25) * (1 + i), s = this.pick(this.x + Math.sin(b) * 22, this.z + Math.cos(b) * 22, 4); if (s) return s; } return null; }
  // What to do next when nobody is shooting.
  plan() {
    const w = this.w, p = w.p, r = w.crew.r, d = D2(this, p), J = [w.event, w.job].find((j) => j && !j.over && j.P), was = this.kindOf; this.path = null; this.pace = r.range(3.8, 5.2); let g = null, stay = r.range(2, 7);
    if (this.going) { const a = Math.atan2(this.x - p.x, this.z - p.z) + r.range(-0.8, 0.8); g = this.towards({ x: this.x + Math.sin(a) * 30, z: this.z + Math.cos(a) * 30 }); this.kindOf = 'go'; stay = 0.5; this.pace = 6.5; }
    else if (d > (!w.zone ? 30 : w.job ? 48 : 72)) { g = this.towards(p); this.kindOf = 'walk'; this.pace = 8.4; stay = 0.4; }
    else if (J && w.zone && D2(J.P, p) < 130 && r() < (w.event ? 0.85 : w.job.def.quick ? 0.95 : 0.6)) { const far = D2(J.P, this) > 24, a = r() * 6.283, q = r.range(5, 13); g = this.towards(far ? J.P : { x: J.P.x + Math.sin(a) * q, z: J.P.z + Math.cos(a) * q }); this.kindOf = 'event'; this.pace = far ? 8.2 : 3.6; stay = far ? 0.2 : r.range(3, 7); }
    else if ((r() < 0.34 && was !== 'you') || !w.zone) { const a = r() * 6.283, q = w.zone ? r.range(3.2, 5) : r.range(4, 12); g = d < 28 ? this.pick(p.x + Math.sin(a) * q, p.z + Math.cos(a) * q, 2, p.y) : this.towards(p); this.kindOf = 'you'; this.pace = this.late ? 9 : d > 14 ? 7.2 : 4; stay = w.zone ? r.range(3, 6) : r.range(0.6, 2); }
    else { const L = w.places.filter((P, i) => i && D2(P, p) < 75); const P = L.length && r() < 0.6 ? L[r.int(0, L.length - 1)] : null, a = r() * 6.283, q = P ? r() * P.r * 0.8 : r.range(14, 42), o = P ?? p; g = this.towards({ x: o.x + Math.sin(a) * q, z: o.z + Math.cos(a) * q }); this.kindOf = 'walk'; }
    this.goal = g; this.stay = stay; this.think = g ? 14 : 0.6;
  }
  roam(dt) {
    const w = this.w, p = w.p, c = w.crew, r = c.r, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); this.age += dt; this.kick = Math.max(0, this.kick - dt * 7); this.hurt = Math.max(0, this.hurt - dt * 5); this.calm += dt; this.life -= dt; this.met -= dt; this.think -= dt; if (this.calm > 5) this.hp = Math.min(this.max, this.hp + this.max * 0.14 * dt); if ((this.look -= dt) < 0) { this.look = 0.32 + r() * 0.15; this.choose(); }
    // The fight has begun without it: it comes running.
    const late = !w.zone && w.state === 'fight' && w.within(this.x, this.z) > 0; if (late && !this.late) this.think = -1; this.late = late;
    const f = this.foe && !this.foe.dead ? this.foe : (this.foe = null); let want = [0, 0], turn = this.yaw, tilt = 0; const help = c.help === this && p.down > 0;
    if (help) { if (this.kindOf !== 'help' || this.think < 0) { this.goal = { x: p.x, y: p.y, z: p.z }; this.path = null; this.think = 0.8; this.kindOf = 'help'; } if (d > 1.5) want = this.follow(this.goal, 9.6); }
    else if (f) { if (this.kindOf !== 'fight' || !this.goal || this.think < 0) { this.goal = this.nest(f) ?? this.towards(f); this.path = null; this.kindOf = 'fight'; this.think = r.range(2.8, 5.5); } if (this.goal) want = this.follow(this.goal, D2(this, f) > 24 ? 8.6 : this.K.walk * (this.burst > 0 ? 0.45 : 1)); }
    else {
      if (this.kindOf === 'fight' || this.kindOf === 'help' || !this.goal || this.think < 0) { if (this.think < 0 || this.goal) this.plan(); } if (this.goal) { want = this.follow(this.goal, this.pace); if (D2(this, this.goal) < 1 || (this.path && !this.path.length)) { want = [0, 0]; if (this.think > this.stay) { this.think = this.stay; if (this.kindOf === 'event' && r() < 0.25) this.emote(r.pick(['wave', 'point', 'nod'])); else if (this.kindOf === 'walk' && r() < 0.12) this.emote('dance'); } } }
      if (d < 7 && this.met < 0 && !this.going && p.alive && w.state !== 'fight' && this.fronts()) { this.met = r.range(70, 130); if (this.emote(r() < 0.75 ? 'wave' : 'nod')) speak(w, this, 'hello', 0.45); if (this.kindOf === 'you') this.think = Math.min(this.think, 3); }
    }
    want = this.around(want, dx, dz, d, true); this.go(want, dt); const sp = Math.hypot(this.vx, this.vz); this.run = sp > 6.4; const aimed = f && this.sees && !this.run; this.ready += ((aimed ? 1 : f ? 0.45 : 0) - this.ready) * ease(8, dt);
    if (aimed) { const bx = f.x - this.x, bz = f.z - this.z; turn = Math.atan2(bx, bz); tilt = Math.atan2(f.mid - (this.y + this.eye - 0.15), Math.max(1, Math.hypot(bx, bz))); this.glance *= 1 - ease(6, dt); } else if (sp > 0.7) { turn = Math.atan2(this.vx, this.vz); this.glance = Math.sin(this.age * 0.9 + this.n * 2) * 0.35; } else { if (d < 9 || this.em === 'wave') turn = Math.atan2(dx, dz); else if (this.em === 'point' && w.event?.P) turn = Math.atan2(w.event.P.x - this.x, w.event.P.z - this.z); this.glance = Math.sin(this.age * 0.6 + this.n * 3) * 0.5; }
    this.yaw += clamp(wrap(turn - this.yaw), -1.2, 1.2) * ease(9, dt); this.pitch += (tilt - this.pitch) * ease(9, dt); this.set(); this.fire(f, aimed && Math.abs(wrap(turn - this.yaw)) < 0.2, dt);
  }
  // Whether you are looking its way.
  fronts() { const p = this.w.p, x = this.x - p.x, z = this.z - p.z, d = Math.hypot(x, z) || 1; return (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > 0.6; }
  // Gives way to you and to the others, and steps out of your line of fire.
  around(want, dx, dz, d, guns) {
    const w = this.w, p = w.p; if (d < 1.25 && d > 0.01) { want[0] -= dx / d * (1.25 - d) * 9; want[1] -= dz / d * (1.25 - d) * 9; }
    if (guns && p.down <= 0) { const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), along = -dx * fx - dz * fz, across = -dx * fz + dz * fx, wide = 1.1 + (p.ads > 0.3 ? 0.35 : 0); if ((w.state === 'fight' || p.ads > 0.3 || p.since < 1) && along > 0.4 && along < 16 && Math.abs(across) < wide) { const s = Math.abs(across) > 0.2 ? Math.sign(across) : -this.K.side, v = (along < 7 ? 7.5 : 4.5) * (1 - Math.abs(across) / wide) + 1.6; want[0] += fz * s * v; want[1] -= fx * s * v; } }
    for (const q of w.mates) if (q !== this) { const ax = this.x - q.x, az = this.z - q.z, m = Math.hypot(ax, az); if (m < 1.3 && m > 0.01) { want[0] += ax / m * (1.3 - m) * 5; want[1] += az / m * (1.3 - m) * 5; } } return want;
  }
  // --- In the station ---
  home(dt) {
    const w = this.w, p = w.p, r = w.crew.r, L = w.land, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); this.age += dt; this.life -= dt; this.met -= dt; this.think -= dt; this.calm += dt; let want = [0, 0];
    if (!this.goal || this.think < 0) {
      this.path = null; this.face = null; this.think = r.range(9, 24); const Q = w.places[1] ?? w.land.map.start, stands = w.mates.filter((m) => m !== this && m.mode === 'home' && m.goal && !m.going && D2(m, m.goal) < 1.2 && !w.mates.some((o) => o !== this && o.face === m)), a = r() * 6.283; let g = null;
      if (this.going) g = this.pick(Q.x + Math.sin(a) * 2, Q.z + Math.cos(a) * 2, 5); else if (stands.length && r() < 0.5) { const m = r.pick(stands); g = this.pick(m.x + Math.sin(a) * 1.7, m.z + Math.cos(a) * 1.7, 1, m.y); if (g && D2(g, m) > 1) { this.face = m; m.face = this; m.think = this.think = r.range(12, 26); } } else if (r() < 0.3 && w.people?.length) { const q = r.pick(w.people); g = this.pick(q.x + Math.sin(a) * 2.6, q.z + Math.cos(a) * 2.6, 1); if (g) this.face = q; }
      g ??= stand(w, this); this.goal = g;
    }
    if (this.goal) { want = this.follow(this.goal, this.going ? 3.2 : 1.9); if (D2(this, this.goal) < 0.6) want = [0, 0]; } want = this.around(want, dx, dz, d, false); this.go(want, dt); const sp = Math.hypot(this.vx, this.vz); let turn = this.yaw, tilt = 0;
    if (sp > 0.5) { turn = Math.atan2(this.vx, this.vz); this.glance = Math.sin(this.age * 0.7 + this.n * 2) * 0.4; } else { const q = this.face; if (d < 3.6 && this.met > 0 && this.busy < 2.5) { turn = Math.atan2(dx, dz); this.busy += dt; } else if (q) turn = Math.atan2(q.x - this.x, q.z - this.z); this.glance = Math.sin(this.age * 0.5 + this.n * 3) * (q ? 0.18 : 0.55); if (!this.em && r() < dt * 0.05) this.emote(r.pick(q ? ['nod', 'nod', 'dance', 'cheer'] : ['nod', 'dance', 'wave'])); }
    if (d < 4.2 && this.met < 0 && sp < 0.6 && this.fronts()) { this.met = r.range(60, 110); this.busy = 0; if (this.emote(r() < 0.6 ? 'wave' : 'nod')) speak(w, this, 'hello', 0.5); }
    this.ready += (0 - this.ready) * ease(8, dt); this.yaw += clamp(wrap(turn - this.yaw), -1.2, 1.2) * ease(6, dt); this.pitch += (tilt - this.pitch) * ease(9, dt); void L; this.set();
  }
}
// A free place to stand in the station: not in the middle of the way, and not on somebody's feet.
function stand(w, me) { const r = w.crew.r, L = w.land, P = w.places[0], s = L.map.start; for (let i = 0; i < 24; i++) { const a = r() * 6.283, d = Math.sqrt(r.range(0.06, 1)) * Math.min(P.r, 15), k = L.free(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d, 1); if (k < 0) continue; const q = L.spot(k); if (L.edge(q.x, q.z) > -1.5 || D2(q, s) < 3.4 || D2(q, w.p) < 2 || w.mates.some((m) => m !== me && D2(m.goal ?? m, q) < 2.4) || w.people?.some((m) => D2(m, q) < 2)) continue; return q; } return null; }

// --- The lot of them ---
const begin = (w) => (w.crew ??= { r: dice((w.opt.luck ?? w.seed) * 131 + 7), next: 2, open: 25, quiet: 5, idle: 20, q: [], used: [], gone: [], help: null, started: 0 });
// Somebody who is not here yet.
function someone(w, not = []) { const c = w.crew, here = [...w.mates.map((m) => m.id), ...c.gone]; const L = ROSTER.filter((q, i) => !here.includes(`o${i}`) && !not.includes(q[2])); return L.length ? c.r.pick(L) : c.r.pick(ROSTER.filter((q, i) => !w.mates.some((m) => m.id === `o${i}`))); }
// The two who come along on a strike or a raid. Their classes differ from each other and, when it can be, from yours.
export function team(w) { begin(w); const a = someone(w, [w.p.cls]), m = new Other(w, a, 0, 'team'); w.mates = [m]; w.mates.push(new Other(w, someone(w, [a[2], w.p.cls]), 1, 'team')); w.crew.hi = 1; return w.mates; }
// Puts a line into the chat after the time it takes to type it. Never two at once, and the same words do not come back for a long while.
export function speak(w, m, kind, chance = 1, must = 0) {
  const c = w.crew, r = c.r; if (!m || r() > chance || (c.quiet > 0 && !must) || c.q.length > (must ? 2 : 0)) return false; const L = SAY[kind].filter((t) => !c.used.includes(t)); const text = L.length ? r.pick(L) : r.pick(SAY[kind]); type(c, m, text, r.range(0.5, 1.6)); return true;
}
function type(c, m, text, at) { c.used.push(text); if (c.used.length > 60) c.used.shift(); c.q.push({ m, text, at }); c.quiet = 9 + at; }
// For your own waving: whoever is near and sees it answers.
export function greet(w) { let n = 0; if (!w.crew) return 0; for (const m of w.mates) if (m.player && m.alive && !m.foe && D2(m, w.p) < 14 && n < 3) { m.met = 60; if (m.emote(w.crew.r() < 0.7 ? 'wave' : 'dance')) n++; } return n; }
// Somebody arrives: out of sight in the open, a few steps behind you where there is no other way in, and by boat in the station.
function arrive(w, first) {
  const c = w.crew, r = c.r, p = w.p, L = w.land; let s = null; const home = !!w.home, open = !!w.zone;
  if (home) s = first ? stand(w) : (() => { const P = w.places[1] ?? L.map.start, k = L.free(P.x + r.range(-2, 2), P.z + r.range(-2, 2), 6); return k < 0 ? null : L.spot(k); })();
  else for (let i = 0; i < 26 && !s; i++) { const a = open ? r() * 6.283 : p.yaw + r.range(-0.9, 0.9), d = open ? (first ? r.range(16, 55) : r.range(45, 82)) : r.range(7, 20), k = L.free(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 3); if (k < 0) continue; const q = L.spot(k); if (L.edge(q.x, q.z) > -2 || w.mates.some((m) => D2(m, q) < 3) || (!open && w.within(q.x, q.z) > -1)) continue; if (open && !first && D2(q, p) < 70 && L.sees(p.x, p.y + p.eye, p.z, q.x, q.y + 1.2, q.z)) continue; s = q; }
  if (!s) return null; const m = new Other(w, someone(w), w.mates.length + c.gone.length, home ? 'home' : 'roam'); Object.assign(m, { x: s.x, y: s.y, z: s.z, yaw: r() * 6.283 }); if (first) m.life = r.range(60, 280); m.set(); if (!home && !open && !first) w.say('mskip', { mate: m, from: null }); if (home && first) { m.goal = s; m.think = r.range(4, 16); } w.mates.push(m); if (!first) w.say('joined', { name: m.name, hue: m.hue, mate: m }); return m;
}
function leave(w, m) { w.mates.splice(w.mates.indexOf(m), 1); w.crew.gone.push(m.id); if (w.crew.gone.length > 8) w.crew.gone.shift(); for (const o of w.mates) if (o.face === m) o.face = null; for (const f of w.foes) if (f.prey === m) f.prey = null; if (w.crew.help === m) w.crew.help = null; w.say('left', { name: m.name, hue: m.hue, mate: m }); }
// What happened since the last time, and who has something to say about it.
function listen(w) {
  const c = w.crew, r = c.r, S = w.said; let i = S.length; while (i > 0 && !S[i - 1].seen) i--; const N = S.slice(i), here = w.mates.filter((m) => m.player && m.alive), close = here.filter((m) => D2(m, w.p) < 45).sort((a, b) => D2(a, w.p) - D2(b, w.p)), any = close.length ? r.pick(close) : null; const cheer = (n) => { for (const m of close.slice(0, n)) if (!m.foe) m.emote(r() < 0.7 ? 'cheer' : 'dance'); };
  for (const s of N) {
    s.seen = 1; if (s.t === 'event') { const m = here.length ? r.pick(here) : null; speak(w, m, 'event', 0.85); for (const q of here) if (q.mode === 'roam' && !q.foe) q.think = Math.min(q.think, r.range(0.3, 2.5)); m?.emote('point'); }
    else if (s.t === 'jobDone') { speak(w, any, 'won', 0.8, 1); cheer(3); } else if (s.t === 'won' || s.t === 'felled') { speak(w, any, 'boss', 1, 1); cheer(4); } else if (s.t === 'downed') { c.help = null; speak(w, any, 'coming', 1, 1); } else if (s.t === 'saved' && s.mate?.player) speak(w, s.mate, 'saved', 0.8, 1); else if (s.t === 'mup' && s.you && s.mate.player) { speak(w, s.mate, 'up', 1, 1); s.mate.emote('nod'); } else if (s.t === 'mdown' && s.mate.player) speak(w, s.mate, 'down', D2(s.mate, w.p) < 40 ? 0.5 : 0); else if (s.t === 'back') speak(w, any, 'again', 0.5); else if (s.t === 'got' && s.item?.r >= 3) speak(w, any, 'find', 0.6); else if (s.t === 'shatter' && !s.mate && !s.feud && s.combo === 6) speak(w, any, 'streak', 0.5);
  } if (S.length) S[S.length - 1].seen = 1;
}
// Once a tick: talk, help you up, and see that there are enough of them and not too many.
export function company(w, dt) {
  const c = begin(w), r = c.r, p = w.p; if (dt <= 0) return; c.quiet -= dt; listen(w); const crowd = w.crowd ?? 0, mode = w.home ? 'home' : 'roam';
  for (const q of c.q) q.at -= dt; const now = c.q.find((q) => q.at <= 0); if (now) { c.q.splice(c.q.indexOf(now), 1); if (w.mates.includes(now.m)) w.say('chat', { name: now.m.name, hue: now.m.hue, text: now.text, mate: now.m }); }
  if (p.down > 0 && p.alive) { if (!c.help?.alive) { let b = null, bd = 62; for (const m of w.mates) if (m.mode === 'roam' && m.alive) { const d = D2(m, p); if (d < bd) { bd = d; b = m; } } c.help = b; } } else c.help = null;
  if (c.hi && w.real > 3) { c.hi = 0; speak(w, w.mates.find((m) => m.player), 'start', 0.9); }
  if ((c.idle -= dt) < 0) { c.idle = r.range(26, 60); const L = w.mates.filter((m) => m.player && m.alive && !m.foe && !m.going && D2(m, p) < 40); if (L.length && w.state !== 'fight') { if (L.length > 1 && r() < (w.home ? 0.55 : 0.25)) { const Q = TALK.filter((q) => !c.used.includes(q[0])), q = Q.length && r.pick(Q), a = r.pick(L), b = a.face?.player ? a.face : r.pick(L.filter((m) => m !== a)); if (q && c.quiet <= 0) { type(c, a, q[0], 0.4); type(c, b, q[1], r.range(3, 4.4)); a.emote('nod'); } } else speak(w, r.pick(L), w.home ? 'home' : 'roam', 0.7); } }
  if (!crowd) return; if (!c.started) { c.started = 1; const n = Math.max(1, Math.round(crowd * (w.zone || w.home ? 0.75 : 0.5))); for (let i = 0; i < n; i++) arrive(w, true); c.next = r.range(14, 40); }
  const own = w.mates.filter((m) => m.mode === mode); if ((c.next -= dt) < 0) { c.next = r.range(8, 25); if (own.length < crowd && (own.length < Math.ceil(crowd * 0.6) || r() < 0.6)) arrive(w, false); }
  for (const m of own) { if (m.life > 0 || !m.alive || m === c.help) continue; if (!m.going) { if (m.foe || own.some((o) => o.going)) continue; m.going = 1; m.think = -1; if (m.face?.player) m.face.face = null; m.face = null; if (D2(m, p) < 40 && !speak(w, m, 'bye', 0.8)) m.emote('wave'); continue; } const d = D2(m, p), far = w.home ? D2(m, w.places[1] ?? w.land.map.start) < 5 : d > 45 && !w.land.sees(p.x, p.y + p.eye, p.z, m.x, m.y + 1.2, m.z); if (c.q.some((q) => q.m === m)) continue; if (far || d > 100 || (m.life < -45 && d > 12)) { if (!far && d < 80) w.say('mskip', { mate: m, from: null }); leave(w, m); break; } }
}

