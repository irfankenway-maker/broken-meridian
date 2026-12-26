// The Long Fall: pieces of the ring falling into the sun, one after another. On each there is one thing to do, a crate, an hour to borrow, and two ways on. It has no end; you have three tethers.
import { Zone } from './zone.js'; import { Job, STEP } from './jobs.js'; import { offer } from './hours.js'; import { dice, clamp } from '../rng.js'; import { ORDER } from './maps/fall.js';
export const TETHERS = 3;
export const WORK = { fight: ['Break them all', 'skull'], rift: ['Close the rift', 'rift'], hold: ['Hold the light', 'beacon'], hunt: ['Break the one with a name', 'skull'], star: ['Free the crate', 'chestbox'], glazier: ['The Glazier', 'skull'], manifold: ['Manifold', 'skull'] };
export const GIFTS = { guns: ['Two guns', 'gun'], suit: ['Armour', 'chest'], rare: ['A Rare find', 'star'], glass: ['Glass', 'glass'], hour: ['A second hour', 'ult'], tether: ['A new tether', 'tether'], crown: ['The best crate', 'chestbox'] };
const NAMED = [['lancer', 'Ithrin the Patient'], ['warden', 'Korrul the Loud'], ['prism', 'Sethe Half-Light'], ['lancer', 'Oru, Who Counts'], ['warden', 'Dame Hollow'], ['prism', 'The Late Arrival'], ['lancer', 'The Third Bell'], ['warden', 'Vessen Underneath'], ['prism', 'Nobody\'s Reflection']];
// What each kind of work says once it is done.
export const DONE = { fight: 'All of them, broken', rift: 'The rift is closed', hold: 'The light burns again', hunt: 'Its name is yours now', star: 'It landed at last', glazier: 'The Glazier is broken', manifold: 'Manifold is one again' };
export const boss = (n) => n % 5 === 0;
// A run: how deep you are, what you borrowed, what still holds you.
export const begin = (seed, level) => ({ seed, depth: 1, hours: {}, tethers: TETHERS, level, keep: null, score: null, finds: [], way: { work: 'fight', gift: 'guns', look: 'road', twist: null }, looks: ['road'] });
// What the crate behind a glass mark holds.
export const glassAt = (depth) => 20 + Math.min(20, depth) * 5;
export const giftOf = (way, depth) => (way.gift === 'glass' ? `${glassAt(depth)} glass` : GIFTS[way.gift][0]);
// How strong the hunters are. It grows faster and faster, so every run ends somewhere. What you find grows too, but not for ever: then it is time for a higher danger.
export const strengthAt = (run) => { const n = run.depth - 1; return Math.round((run.level + n + n * n * 0.1) * 10) / 10; };
export const haulAt = (run) => run.level + Math.min(6, (run.depth - 1) * 0.6);
// The two ways on from here (a boss has only one way in).
export function ways(run) {
  const r = dice(run.seed * 613 + run.depth * 97), n = run.depth + 1, last = run.way, looks = r.shuffle(ORDER.filter((k) => k !== last.look && (n > 3 || k !== 'forge'))); if (boss(n)) return [{ work: n % 10 === 0 ? 'manifold' : 'glazier', gift: 'crown', look: n % 10 === 0 && last.look !== 'forge' ? 'forge' : looks[0], twist: null }];
  const works = r.shuffle(['fight', 'rift', 'hold', 'hunt', 'star', 'fight'].filter((k) => k !== last.work || k === 'fight')), gifts = r.shuffle(['guns', 'suit', 'rare', 'glass', 'hour', ...(run.tethers < TETHERS && r() < 0.5 ? ['tether', 'tether'] : [])]), out = []; for (let i = 0; out.length < 2 && i < 6; i++) { const w = works[i % works.length], g = gifts[i % gifts.length]; if (out.some((q) => q.work === w || q.gift === g)) continue; out.push({ work: w, gift: g, look: looks[out.length], twist: n > 2 && r() < 0.35 ? r.pick(['hurry', 'thick', 'pack', 'brittle']) : null }); } return out;
}
// Who comes: more of them, and heavier ones, the deeper you are.
const COST = { splinter: 1, prism: 2.1, lancer: 2.6, warden: 3.8 };
export function waves(depth, r) { const out = [], n = depth < 3 ? 2 : 3; for (let i = 0; i < n; i++) { let b = Math.min(17, 4.5 + depth * 0.85 + i * 1.8); const W = {}, cap = { splinter: 6, prism: 4, lancer: depth < 2 ? 0 : 3, warden: depth < 3 ? 0 : 2 + (depth > 11 ? 1 : 0) }; for (let k = 0; k < 40 && b > 0.8; k++) { const q = r.pick(['splinter', 'prism', 'prism', 'lancer', 'warden', 'splinter']); if ((W[q] ?? 0) >= cap[q] || COST[q] > b + 0.6) continue; W[q] = (W[q] ?? 0) + 1; b -= COST[q]; } out.push(W); } return out; }
export class Fall extends Zone {
  constructor(o) { super({ ...o, hours: o.run.hours, level: strengthAt(o.run), twist: o.run.way.twist }); }
  begin() {
    const M = this.land.map, run = (this.run = this.opt.run), K = run.keep; Object.assign(this, { zone: true, fall: true, place: 0, state: 'roam', packs: [], think: 0, event: null, nextEvent: 1e9, streak: 0, bag: [], roam: false, spots: [], caches: 0, burning: [], held: [], pool: [], doors: [], altar: null, picks: 0 }); if (run.score) this.score = run.score; else run.score = this.score; const p = this.p;
    if (K) { const own = { ...p.ammo, spare: p.spare }, G = K.guns ?? {}; const { guns: _, ...R0 } = K; Object.assign(p, R0, { ammo: { ...K.ammo } }); for (const k of 'ab') if (G[k] !== this.worn[k].id) p.ammo[k] = own[k]; if (G.h !== this.worn.h?.id) { p.ammo.h = own.h; p.spare = own.spare; } if (!this.worn.h && p.cur === 'h') p.cur = 'a'; p.hp = Math.min(p.maxHp, Math.max(p.hp, p.maxHp * 0.6)); p.sh = Math.min(p.sh, p.maxSh); p.skips = this.most; } this.job = this.task(run.way, M.field); if (run.at?.depth !== run.depth) run.at = null; if (!run.at) { this.job.step(0); return; }
    // You left after the work was done: the crate, the hourglass or the tears stand where they stood.
    const J = this.job, F = M.field; Object.assign(J, { i: J.def.steps.length, over: true, st: { t: 0 }, P: { x: F.x, z: F.z, y: this.land.floor(F.x, F.z), r: F.r } }); if (!run.at.crate) STEP.chest.start.call(J, { kind: 'fall' }); this.settled(1);
  }
  // What a way asks of you.
  task(way, F) {
    const r = dice(this.run.seed * 31 + this.run.depth * 7), D = this.run.depth, at = { x: F.x, z: F.z, y: this.land.floor(F.x, F.z), r: F.r }, k = way.work, s = this.clearing(F.x, F.z), here = { ...at, x: s.x, z: s.z, y: s.y }, seeds = Math.min(5, 3 + Math.floor(D / 6)), keep = 4 + Math.min(4, Math.floor(D / 4)); let steps;
    if (k === 'rift') steps = [{ do: 'break', at: { ...here, r: Math.min(F.r, 24) }, text: `Break the ${['', '', '', 'three', 'four', 'five'][seeds]} seeds that hold it open`, keep, marks: this.around(s, seeds, 7, 13, 2.1, 3.4).map((m) => ({ ...m, kind: 'seed', r: 0.62 })) }];
    else if (k === 'hold') steps = [{ do: 'hold', at: here, secs: 30 + Math.min(15, D), text: 'Stand in the light until it wakes', keep }];
    else if (k === 'hunt') { const [q, name] = NAMED[(this.run.seed + D) % NAMED.length]; steps = [{ do: 'hunt', at: { ...at, r: Math.min(F.r, 24) }, kind: q, name, hp: (q === 'warden' ? 6 : 9) + Math.min(4, D * 0.25), fury: D > 5, text: 'Break it before it breaks you', wake: 30, adds: D > 6 ? { splinter: 2, prism: 1 } : { splinter: 2 }, note2: 'It is furious' }]; }
    else if (k === 'star') steps = [{ do: 'break', at: here, text: 'Shoot the four locks off the hanging crate', keep, every: 3, prop: { kind: 'star', x: s.x, y: s.y + 6.2, z: s.z }, marks: [0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.5; return { x: s.x + Math.sin(a) * 2.1, y: s.y + 6.6 + (i % 2) * 0.9, z: s.z + Math.cos(a) * 2.1, kind: 'lock', r: 0.42, hp: 170 * this.tough }; }) }];
    else if (k === 'glazier') steps = [{ do: 'glazier', at: { ...at, r: F.r } }]; else if (k === 'manifold') steps = [{ do: 'manifold', at: { ...at, r: F.r } }]; else steps = [{ do: 'fight', at, waves: waves(D, r), text: 'Break every hunter', wake: 14 }];
    return new Job(this, { name: WORK[k][0], icon: WORK[k][1], kind: 'fall', steps: [...steps, { do: 'chest', kind: 'fall' }] });
  }
  gap(P) { return super.gap(P ?? this.land.map.field); }
  direct(dt) {
    const p = this.p; if (!p.alive || this.over) return; if (!this.job.over) { this.job.step(dt); if (this.job.over) this.settled(); }
    if (this.altar) { const A = this.altar, d = Math.hypot(A.x - p.x, A.z - p.z); A.t += dt; if (A.out) { if (d > 3.2) A.out = 0; } else if (d < 1.7 && A.t > 0.9 && Math.abs(A.y - p.y) < 2.5) { A.out = 1; this.say('use', { who: { id: 'hour', page: 'hours' } }); } }
    const at = this.run.at; if (at && !at.crate && !this.drops.length && this.chests.some((c) => c.kind === 'fall' && c.open > 0.5 && !c.give?.length)) this.shut(at); for (const d of this.doors) { d.t += dt; if (d.t > 1 && Math.hypot(d.x - p.x, d.z - p.z) < 1.35 && Math.abs(d.y - p.y) < 2.6) { this.over = true; this.say('plunge', { way: d.way }); return; } } let near = null, best = 6.5; for (const d of this.doors) { const m = Math.hypot(d.x - p.x, d.z - p.z); if (m < best) { best = m; near = d; } } if (near !== this.close) { this.close = near; this.say('door', { d: near }); }
    this.state = this.foes.some((f) => !f.dead && f.seen < 9) ? 'fight' : 'roam'; for (const m of this.marks) { m.flash = Math.max(0, m.flash - dt * 6); if (m.dead) m.dead += dt; } this.marks = this.marks.filter((m) => m.dead < 5);
  }
  // The Glazier is one floor here, not the end.
  won(f) { this.boss = null; for (const q of this.foes) if (!q.dead && q !== f) this.die2(q, { dx: 0, dy: 1, dz: 0, x: q.x, y: q.mid, z: q.z }, 1); this.bolts = []; this.waves = []; this.job.queue = []; this.say('felled', { foe: f }); }
  // The work is done: the crate is there already, now the hour, and after it the ways on.
  settled(back) { const F = this.land.map.field, c = this.job.st.c ?? this.chests.at(-1) ?? F, E = this.land.map.doors[1], a = Math.atan2(E.x - c.x, E.z - c.z), s = this.clearing(c.x + Math.sin(a) * 4.5, c.z + Math.cos(a) * 4.5); const R = this.run, big = boss(R.depth), was = R.tethers; if (back) this.picks = R.at.picks; else { if (R.way.gift === 'tether' || big) R.tethers = Math.min(TETHERS, was + 1); if (big) this.p.hp = this.p.maxHp; this.picks = R.way.gift === 'hour' || (big && R.tethers === was) ? 2 : 1; R.at = { depth: R.depth, crate: 0, picks: this.picks }; } if (this.picks > 0) this.lay(s); else this.open(); this.say('floor', { depth: R.depth, boss: big, gift: R.way.gift, tethers: R.tethers, tied: R.tethers > was, back }); }
  lay(s) { this.offer = offer(this.r, this.hours, !!this.worn.h); if (!this.offer.length) return this.open(); this.altar = { x: s.x, y: s.y, z: s.z, t: 0, out: 0 }; }
  // You choose one of the three.
  pick(k) { if (!this.altar || !this.offer.includes(k)) return; const A = this.altar; this.hours[k] = (this.hours[k] ?? 0) + 1; this.say('hour', { k, n: this.hours[k], x: A.x, y: A.y, z: A.z }); this.p.skips = this.most; this.picks--; if (this.run.at) this.run.at.picks = this.picks; if (this.picks > 0) { this.offer = offer(this.r, this.hours, !!this.worn.h); if (this.offer.length) return; } this.altar = null; this.open(); }
  open() { const W = ways(this.run), D = this.land.map.doors, L = W.length === 1 ? [D[1]] : [D[0], D[2]]; this.doors = W.map((way, i) => { const k = this.land.free(L[i].x, L[i].z, 3), s = k >= 0 ? this.land.spot(k) : { ...L[i], y: this.land.floor(L[i].x, L[i].z) }; return { x: s.x, y: s.y, z: s.z, yaw: L[i].yaw, way, t: 0, boss: way.gift === 'crown' }; }); this.say('doors', { doors: this.doors }); }
  // What goes along to the next piece.
  // The crate of this piece is done with: it will not stand there again. Glass that was promised is paid now.
  shut(at = this.run.at) { if (!at || at.crate) return; at.crate = 1; if (this.run.way.gift === 'glass') { const n = glassAt(this.run.depth); this.coin(n); this.say('paid', { n }); } this.say('kept'); }
  sweep() { if (this.chests.some((c) => c.kind === 'fall' && c.open)) this.shut(); return super.sweep(); }
  pack() { const p = this.p, W = this.worn, K = { guns: { a: W.a.id, b: W.b.id, h: W.h?.id } }; for (const k of ['hp', 'sh', 'cur', 'last', 'ammo', 'spare', 'due', 'ult', 'field', 'back', 'eye', 'ember', 'quick']) K[k] = p[k]; return K; }
  gifts(kind) {
    if (kind !== 'fall') return super.gifts(kind); const g = this.run.way.gift, D = this.run.depth, hard = this.run.way.twist ? 1 : 0, gun = { slot: 'gun', least: 1 + hard }; if (g === 'crown') { const L = [{ slot: 'gun', least: 2 }, { least: 2 }, { rar: 3 }]; if (this.lucky(0.10 + D * 0.012)) L[1] = { base: this.singular() }; return [{ bits: 12 }, { pick: L }]; }
    if (g === 'guns') return [{ bits: 4 }, { pick: [gun, gun, { slot: 'gun', least: 2 }] }]; if (g === 'suit') { const L = this.r.shuffle(['helm', 'arms', 'chest', 'legs']); return [{ bits: 4 }, { pick: L.slice(0, 3).map((slot, i) => ({ slot, least: 1 + (i ? hard : 1) })) }]; } if (g === 'glass') return [{ bits: 12 }]; if (g === 'rare') return [{ bits: 6 }, { pick: [{ least: 2 }, { slot: 'gun', least: 2 }] }]; return [{ bits: 8 }];
  }
  // Every time you break, a tether snaps. After the last one you are pulled out.
  again() { const R = this.run; R.tethers--; this.say('snap', { left: R.tethers }); if (R.tethers <= 0) { this.over = true; this.p.gone = -1e9; this.say('lost', { depth: R.depth }); return; } super.again(); }
  guide() { if (this.altar) return { x: this.altar.x, z: this.altar.z }; if (this.doors.length && !this.drops.length && !this.chests.some((c) => !c.open || c.give?.length)) return this.doors[0]; return super.guide(); }
}
