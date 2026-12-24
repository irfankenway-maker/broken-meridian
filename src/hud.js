// Everything drawn over the fight: life, bullets, powers, numbers, names, where hits come from, what you just found, and short hints.
import * as THREE from 'three';
import { save, prof, store } from './save.js';
import { icon } from './icons.js';
import { label } from './binds.js';
import { WAVES } from './sim/world.js';
import { RARITY, GUNS, ARMOUR, rate } from './sim/arms.js';
import { versus } from './gear.js';
import { WHO } from './sim/story.js';
import { clamp } from './rng.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const V = new THREE.Vector3(), POWERS = [['dash', 'Skip'], ['field', 'Slow Field'], ['rewind', 'Rewind'], ['ult', 'Stopped Clock']];
export const arrow = (d, text = '') => `<span class="vs ${d > 0 ? 'up' : d < 0 ? 'down' : 'same'}">${icon(d > 0 ? 'up' : d < 0 ? 'down' : 'same')}${text || Math.abs(d)}</span>`;

export class Hud {
  constructor(root, game, thumb) {
    this.g = game; this.thumb = thumb; this.root = root; this.last = {}; this.shown = [];
    root.innerHTML = `<div class="nums"></div>${'<div class="foe"><span></span><div><em></em><i></i></div></div>'.repeat(4)}${'<div class="arc"><svg viewBox="-100 -100 200 200"><path d="M-34 -78A85 85 0 0 1 34 -78L28 -70A76 76 0 0 0 -28 -70z" fill="#ff6048"/></svg></div>'.repeat(4)}${`<div class="way"><div>${icon('star')}<span></span></div></div>`.repeat(6)}
      <div class="cross"><i></i><i></i><i></i><i></i><i></i></div><div class="mark"><i></i><i></i><i></i><i></i></div><div class="combo"></div>
      <div class="place"><b></b><span></span></div><div class="job"><b></b><p></p><div class="line"><i></i></div><small></small></div><div class="boss"><b>The Glazier</b><div><em></em><i></i><u style="left:33%"></u><u style="left:66%"></u></div><span></span></div><div class="title"><b></b><hr><span></span></div>
      <div class="vit"><p><span class="pw"></span><span class="hn"></span></p><div class="bar sh"><i></i></div><div class="bar hp"><em></em><i></i></div></div>
      <div class="pows">${POWERS.map(([k]) => `<div class="pow ${k === 'ult' ? 'big' : ''}" data-p="${k}"><div class="dial">${icon(k)}</div>${k === 'dash' ? '<div class="pips"></div>' : ''}<span></span></div>`).join('')}</div>
      <div class="ammo"><img alt=""><b><span></span><small></small></b><p></p><div class="other"></div></div>
      <div class="cards"></div><div class="tip"></div><div class="talk"><b></b><p></p></div><div class="use"><b></b><span></span></div><div class="still">Time stands still<div><i></i></div></div><div class="brink"><div><b>Rewind</b><p></p><div class="line"><i></i></div></div></div><div class="new"></div>`;
    const q = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];
    Object.assign(this, { nums: q('.nums'), foes: all('.foe').map((e) => ({ e, name: e.firstElementChild, i: e.querySelector('i'), em: e.querySelector('em'), f: null, t: 0, lag: 1 })), arcs: all('.arc').map((e) => ({ e, t: 0 })), ways: all('.way').map((e) => ({ e, s: e.querySelector('span'), d: e.firstElementChild })), cross: q('.cross'), mark: q('.mark'), comboE: q('.combo'), place: q('.place'), boss: q('.boss'), title: q('.title'), vit: q('.vit'), ammo: q('.ammo'), cards: q('.cards'), tipE: q('.tip'), useE: q('.use'), still: q('.still'), brinkE: q('.brink'), newE: q('.new'), jobE: q('.job'), talkE: q('.talk') });
    this.numL = Array.from({ length: 22 }, () => { const b = document.createElement('b'); this.nums.append(b); return { b, t: 9, x: 0, y: 0, z: 0, n: 0 }; }); this.numI = 0; this.pows = {}; this.touchPows = {};
    for (const [k] of POWERS) { const e = q(`[data-p=${k}]`); this.pows[k] = { d: e.querySelector('.dial'), s: e.querySelector('span'), n: e.querySelector('.pips') }; } this.gap = 10; this.markT = 0; this.lagHp = 1; this.tipT = 0; this.tipQ = []; this.done = {};
  }
  // A tap on the prompt does the same as the button.
  tapped(fn) { this.useE.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); fn(); }); }
  // The thumb buttons show the same clocks as the powers.
  thumbs(root) { for (const [k] of POWERS) { const e = root.querySelector(`[data-b=${k}]`); this.touchPows[k] = { d: e.querySelector('.dial'), n: e.querySelector('.pips') }; } }
  start(w) { this.w = w; this.root.classList.toggle('home', !!w.home); this.useE.classList.remove('on'); for (const n of this.numL) { n.t = 9; n.b.style.opacity = 0; } for (const f of this.foes) { f.f = null; f.e.style.opacity = 0; } for (const a of this.arcs) { a.t = 0; a.e.style.opacity = 0; } this.cards.innerHTML = ''; this.cardL = []; this.tipQ = []; this.tipT = 0; this.tipE.classList.remove('on'); this.done = {}; this.last = {}; this.bossF = null; this.boss.classList.remove('on'); this.lagHp = this.lagBoss = 1; this.title.classList.remove('on'); this.walked = 0; this.boss.classList.remove('big'); this.jobE.classList.remove('on'); this.root.classList.remove('hasjob'); this.talk(null); this.cleanE = 0; this.setPlace(); this.names(); }
  names(dev = this.dev) { this.dev = dev; for (const [k, name] of POWERS) this.pows[k].s.textContent = dev === 'touch' ? name : label(k, dev); this.last.tipDev = null; }
  // A hint, once per player. {job} becomes the button for it.
  tip(id, text, secs = 7, ok) { if (prof().first.tips?.[id] || this.done[id]) return; this.done[id] = 1; this.tipQ.push({ id, text, secs, ok, t: 0 }); }
  words(t) { return t.replace(/\{(\w+)\}/g, (_, j) => (this.dev === 'touch' ? `<kbd>${label(j, 'touch')}</kbd>` : `<kbd>${label(j, this.dev)}</kbd>`)); }
  say(big, small, wave = false) { const T = this.title; T.classList.toggle('wave', wave); T.firstElementChild.textContent = big; T.lastElementChild.textContent = small; T.classList.remove('on'); void T.offsetWidth; T.classList.add('on'); }
  // Somebody speaks: name, words. Nothing: the line goes away.
  talk(who, text) { this.talkE.classList.toggle('on', !!who); this.root.classList.toggle('talking', !!who); if (!who) return; this.tipE.classList.add('side'); this.talkE.firstElementChild.textContent = who[0]; this.talkE.style.setProperty('--who', who[1]); this.talkE.lastElementChild.textContent = text; }
  setPlace() { const w = this.w; if (w.home) { this.place.firstElementChild.textContent = ''; this.place.lastElementChild.innerHTML = ''; return; } if (w.zone) { this.place.firstElementChild.textContent = w.places[w.place].name; this.place.lastElementChild.innerHTML = ''; return; } const W = WAVES[w.place]; this.place.firstElementChild.textContent = w.place === 4 && w.state !== 'walk' ? '' : w.places[w.place].name; this.place.lastElementChild.innerHTML = W && w.state === 'fight' && w.place < 4 ? W.map((_, i) => `<i class="${i < w.wave ? 'on' : i === w.wave ? 'now' : ''}"></i>`).join('') : ''; }
  number(s) {
    if (!save.set.numbers) return; const kind = s.ember ? 'gold' : s.glass ? 'dull' : ''; const same = this.numL.find((n) => n.f === s.foe && n.kind === kind && n.t < 0.45 && n.age < 1.6); if (same) { same.n += s.dmg; same.t = Math.min(same.t, 0.02); same.x = s.x; same.y = s.y; same.z = s.z; same.b.textContent = Math.round(same.n); return; }
    const n = this.numL[this.numI = (this.numI + 1) % this.numL.length]; Object.assign(n, { t: 0, age: 0, x: s.x, y: s.y, z: s.z, n: s.dmg, f: s.foe, kind, dx: 10 + Math.random() * 16, dy: -14 - Math.random() * 14, line: s.ember ? 0 : 1, out: this.w?.p.ads > 0.5 ? 1 : 0 }); n.b.className = kind; n.b.textContent = Math.round(s.dmg);
  }
  card(item, note) {
    const worn = prof().worn, d = versus(item, worn), gun = item.slot === 'gun', c = el(`<div class="card r${item.r}">${`<img alt="" src="${this.thumb(item)}">`}<b>${item.nick ? item.nick : item.name}</b><p>${RARITY[item.r]} ${gun ? GUNS[item.base].kind.toLowerCase() : ARMOUR[item.slot].toLowerCase()} <span class="num">${rate(item)}</span> ${arrow(d)}</p></div>`);
    if (d > 0) { const b = el(`<button class="wear">${this.dev === 'touch' ? 'Tap to wear it' : this.words('Wear it now {wear}')}</button>`); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.onwear?.(item); }); c.append(b); c.wear = b; }
    this.cards.append(c); const o = { c, item, t: 0, len: item.r >= 3 ? 9 : 6.5, up: d > 0 }; this.cardL.push(o); while (this.cardL.length > 3) this.drop(this.cardL[0]); void note; return o;
  }
  drop(o) { this.cardL = this.cardL.filter((q) => q !== o); o.c.classList.add('gone'); setTimeout(() => o.c.remove(), 320); }
  // The newest find on the cards that is better than what you wear.
  best() { return [...this.cardL].reverse().find((o) => o.up && !o.worn)?.item; }
  wore(item) { const o = this.cardL.find((q) => q.item === item); if (o) { o.worn = true; o.t = Math.max(o.t, o.len - 1.6); if (o.c.wear) { o.c.wear.textContent = 'Worn'; o.c.wear.classList.add('done'); } } for (const q of this.cardL) if (q !== o && !q.worn) { const d = versus(q.item, prof().worn); q.up = d > 0; if (!q.up && q.c.wear) q.c.wear.remove(); } }

  hear(said, w) {
    for (const s of said) {
      if (s.t === 'hit') { this.number(s); this.hitMark(s.ember ? 'gold' : s.glass ? 'dull' : ''); if (!s.foe.K.boss && !s.foe.elite && s.foe.brain !== 'manifold') { let b = this.foes.find((q) => q.f === s.foe); if (!b) { b = this.foes.reduce((x, y) => (y.t < x.t ? y : x)); b.f = s.foe; b.lag = 1; b.name.textContent = s.foe.name ?? s.foe.K.name; } b.t = 2.6; } }
      else if (s.t === 'shatter') { this.hitMark('dead'); const b = this.foes.find((q) => q.f === s.foe); if (b) b.t = Math.min(b.t, 0.12); if (s.combo > 1) { this.comboE.textContent = `${s.combo} in a row`; this.comboT = 1.6; } }
      else if (s.t === 'hurt') { const a = this.arcs.find((q) => q.x !== undefined && q.t > 0 && Math.hypot(q.x - s.x, q.z - s.z) < 3) ?? this.arcs.reduce((x, y) => (y.t < x.t ? y : x)); Object.assign(a, { x: s.x, z: s.z, t: 1.5 }); if (w.p.hp < w.p.maxHp * 0.55 && w.p.back <= 0) this.tip('rewind', '{rewind} takes back the last three seconds: your health, and the ground you lost.'); if (this.done.hurt1) this.tip('dash', '{dash} moves you through hunters and through their shots.'); this.done.hurt1 = 1; }
      else if (s.t === 'enter') { this.setPlace(); this.say(w.places[s.place].name, s.place === 4 ? 'Something tall is waiting' : 'Hunters are forming'); this.tip('ember', 'Shoot the light inside them. Everything else is only glass.', 8); }
      else if (s.t === 'wave') { this.setPlace(); if (w.place < 4 && s.n > 1) this.say(s.n === s.of ? 'Last wave' : `Wave ${s.n}`, '', true); if (w.place > 1 || s.n > 1) this.tip('field', '{field} throws a dome where time crawls. Hunters and their shots slow down, you do not.', 8); }
      else if (s.t === 'clear') { this.setPlace(); this.say(`${w.places[s.place].name} is yours`, 'The barrier is down. There is a crate for you.'); }
      else if (s.t === 'back') { this.setPlace(); this.say('Once more', w.zone ? 'Time puts you back beside the fight' : 'Time puts you back at the start of this wave'); }
      else if (s.t === 'close') this.near(s.who);
      else if (s.t === 'mhit') { this.number({ ...s, foe: s.mark }); this.hitMark(''); } else if (s.t === 'mbreak') this.hitMark('dead');
      else if (s.t === 'event') { this.say(s.job.name, w.places[s.place].name); this.tip('event', 'Something is happening nearby. Follow the mark, finish it, and a crate is yours.', 8); }
      else if (s.t === 'arrive') { this.setPlace(); if (!this.done['at' + s.place]) { this.done['at' + s.place] = 1; if (!w.event?.st?.begun && s.place) this.say(w.places[s.place].name, '', true); } }
      else if (s.t === 'jobStep') { if (s.i > 0) { this.jobE.classList.remove('step'); void this.jobE.offsetWidth; this.jobE.classList.add('step'); } }
      else if (s.t === 'jobWave') { if (s.n > 1) this.say(s.n === s.of ? 'Last wave' : `Wave ${s.n}`, '', true); }
      else if (s.t === 'jobHot') { const d = s.job.S?.do; if (s.job.big || d === 'manifold') this.title.classList.remove('on'); if (d === 'hold') this.tip('hold', 'The light only grows while you stand in the circle. Hunters will try to push you out.', 8); }
      else if (s.t === 'jobDone' && s.job.kind !== 'story') { const n = w.streak + 1; this.say({ rift: 'The rift is closed', beacon: 'The beacon burns again', star: 'It landed at last' }[s.job.kind] ?? `${s.job.name} is broken`, n > 1 ? `${n} in a row. The crates get better` : 'There is a crate for you'); }
      else if (s.t === 'jobGone') this.notice(`${s.job.name}: too late, it is over`);
      else if (s.t === 'hum') this.tip('moment', 'That warm light is a moment from the hour the ring broke. Walk into it and listen.', 8);
      else if (s.t === 'moment') this.say('A held moment', `${(this.found = (this.found ?? 0) + 1)} of 8 found`);
      else if (s.t === 'won') { this.bossF = null; this.boss.classList.remove('on'); this.say('The Glazier is broken', 'Open its crate'); }
      else if (s.t === 'form') { const k = s.foe.kind; if (k === 'glazier') { this.title.classList.remove('on'); this.bossF = s.foe; this.boss.classList.add('on'); this.boss.lastElementChild.textContent = 'Break the glass over its heart'; this.lagBoss = 1; } if (k === 'warden') this.tip('warden', 'Wardens carry a pane. Shoot it to pieces, or get behind it.', 8); if (k === 'prism') this.tip('prism', 'A Prism splits in two, unless you hit the light.', 7); if (k === 'lancer') this.tip('lancer', 'That thin line is a Lancer aiming at you. Break its view, or Skip when the line turns white.', 9); }
      else if (s.t === 'bare') this.boss.lastElementChild.textContent = 'Its heart is open. Shoot it!'; else if (s.t === 'stage') this.boss.lastElementChild.textContent = 'It staggers'; else if (s.t === 'hush') this.boss.lastElementChild.textContent = 'You broke its song';
      else if (s.t === 'rush') this.tip('ring', 'When it strikes the ground, {jump} over the ring of fire.', 6);
      else if (s.t === 'pulled') this.say('Over the edge', 'Time pulls you back. It costs some of your health.');
      else if (s.t === 'ready') this.pop(s.what); else if (s.t === 'got') this.card(s.item);
      else if (s.t === 'dead') this.say('You broke', 'Hold on'); else if (s.t === 'stop') this.done.ultUsed = 1;
    }
  }
  hitMark(k) { const rank = { dull: 0, '': 1, gold: 2, dead: 3 }; if (this.markT > 0.05 && rank[k] < rank[this.markK]) return; this.markK = k; this.markT = k === 'dead' ? 0.3 : 0.2; this.mark.className = 'mark ' + k; }
  pop(k) { for (const P of [this.pows[k], this.touchPows[k]]) { if (!P) continue; P.d.classList.remove('pop'); void P.d.offsetWidth; P.d.classList.add('pop'); } }
  put(key, v, fn) { if (this.last[key] !== v) { this.last[key] = v; fn(v); } }
  // Where a point in the world is on the screen. Behind you counts as below the edge.
  at(x, y, z) { const v = this.g.view; V.set(x, y, z).applyMatrix4(v.cam.matrixWorldInverse); const back = V.z > -0.05; V.applyMatrix4(v.cam.projectionMatrix); return { x: (V.x * 0.5 + 0.5) * v.W, y: (0.5 - V.y * 0.5) * v.H, back, nx: V.x, ny: V.y }; }

  update(dt, w, input) {
    const p = w.p, v = this.g.view, W = v.W, H = v.H, L = this.last; const G = w.gun;
    // Crosshair: open by as much as the gun scatters. Aiming, the sight does its job.
    const spread = (G.hip * (1 + Math.hypot(p.vx, p.vz) * 0.03 + (p.ground ? 0 : 0.35)) + p.bloom) * H / v.fov, gap = clamp(spread * 0.9 + 3, 5, 70); this.gap += (gap - this.gap) * Math.min(1, dt * 18); const hot = this.under(w);
    this.put('gap', Math.round(this.gap), (q) => this.cross.style.setProperty('--g', q + 'px')); this.put('cross', p.alive && p.ads < 0.4 && !p.run && p.brink <= 0 ? 1 : 0, (q) => { this.cross.style.opacity = q; }); this.put('hot', hot ? 1 : 0, (q) => this.cross.classList.toggle('hot', !!q)); this.put('wide', G.pellets ? 1 : 0, (q) => this.cross.classList.toggle('wide', !!q));
    if (this.markT > 0) { this.markT -= dt; const k = this.markT / (this.markK === 'dead' ? 0.3 : 0.2); this.mark.style.opacity = clamp(k * 1.8); this.mark.style.transform = `scale(${(this.markK === 'dead' ? 1.05 + k * k * 0.65 : 0.95 + k * k * (this.markK === 'gold' ? 0.9 : 0.55)).toFixed(3)})`; } else this.put('mark0', this.markT, () => { this.mark.style.opacity = 0; });
    const vh = innerHeight / 100; for (const n of this.numL) { if (n.t > 0.8) { if (n.on) { n.on = 0; n.b.style.opacity = 0; } continue; } n.t += dt; n.age += dt; n.on = 1; const q = this.at(n.x, n.y, n.z), k = n.t / 0.8, e = 1 - (1 - k) ** 3, big = n.t < 0.09 ? 1.45 - n.t * 5 : 1; n.b.style.transform = `translate(${(q.x + n.dx * e + vh * (4.5 + 5 * n.out)).toFixed(1)}px, ${(q.y + n.dy * e - vh * (n.line ? 0.5 : 5)).toFixed(1)}px) scale(${big.toFixed(2)})`; n.b.style.opacity = q.back ? 0 : clamp((1 - k) * 2.6).toFixed(2); }
    for (const b of this.foes) { b.t -= dt; const f = b.f; if (!f || b.t <= 0 || (f.dead && b.t < 0.05)) { if (b.on) { b.on = 0; b.e.style.opacity = 0; b.f = null; } continue; } b.on = 1; const q = this.at(f.x, f.y + f.b.h + 0.42, f.z), k = clamp(f.hp / f.max); b.lag += (k - b.lag) * Math.min(1, dt * 5); b.i.style.transform = `scaleX(${k.toFixed(3)})`; b.em.style.transform = `scaleX(${b.lag.toFixed(3)})`; const half = b.e.offsetWidth / 2; b.e.style.transform = `translate(${(q.x - half).toFixed(1)}px, ${(q.y - 26).toFixed(1)}px)`; b.e.style.opacity = q.back ? 0 : clamp(b.t * 3); }
    for (const a of this.arcs) { if (a.t <= 0) { if (a.on) { a.on = 0; a.e.style.opacity = 0; } continue; } a.t -= dt; a.on = 1; const ang = Math.atan2(a.x - p.x, -(a.z - p.z)) + p.yaw; a.e.style.transform = `rotate(${ang.toFixed(3)}rad)`; a.e.style.opacity = clamp(a.t).toFixed(2); }
    this.comboT = (this.comboT ?? 0) - dt; this.put('combo', Math.round(clamp(this.comboT * 3) * 20) / 20, (q) => { this.comboE.style.opacity = q; });
    // Life.
    const hp = clamp(p.hp / p.maxHp), sh = clamp(p.sh / p.maxSh); this.lagHp += (hp - this.lagHp) * Math.min(1, dt * (hp < this.lagHp ? 3.5 : 12)); this.put('hp', hp.toFixed(3), (q) => { this.vit.querySelector('.hp i').style.transform = `scaleX(${q})`; }); this.put('hpl', this.lagHp.toFixed(3), (q) => { this.vit.querySelector('.hp em').style.transform = `scaleX(${q})`; }); this.put('sh', sh.toFixed(3), (q) => { this.vit.querySelector('.sh i').style.transform = `scaleX(${q})`; }); this.put('low', hp < 0.35, (q) => this.vit.classList.toggle('low', q)); this.put('fill', !!p.filling, (q) => this.vit.classList.toggle('fill', q)); this.put('hn', Math.ceil(Math.max(0, p.hp) + p.sh), (q) => { this.vit.querySelector('.hn').textContent = q; }); this.put('pw', p.shown, (q) => { this.vit.querySelector('.pw').textContent = `Power ${q}`; });
    // Gun.
    const A = this.ammo, am = p.ammo[p.cur], o = p.cur === 'a' ? 'b' : 'a'; this.put('am', am, (q) => { A.querySelector('b span').textContent = q; }); this.put('mag', G.mag, (q) => { A.querySelector('small').textContent = q; }); this.put('gun', G.it.id, () => { A.querySelector('img').src = this.thumb(G.it); }); this.put('dry', am <= G.mag * 0.25 && p.stop <= 0, (q) => A.classList.toggle('dry', q)); this.put('load', p.reload > 0, (q) => A.classList.toggle('load', q));
    this.put('note', p.reload > 0 ? 'Reloading' : p.stop > 0 ? 'Free shots' : p.buff > 0 ? 'Shatterpoint' : p.quick ? 'Quick Hands' : '', (q) => { const e = A.querySelector('p'); e.innerHTML = q ? `<i>${q}</i>` : G.it.nick ?? G.it.name; e.classList.toggle('show', !!q); }); this.put('name', G.it.id, () => { if (!L.note) A.querySelector('p').textContent = G.it.nick ?? G.it.name; }); this.put('other', p.guns[o].it.id + ':' + p.ammo[o], () => { A.querySelector('.other').textContent = `${p.guns[o].it.nick ?? GUNS[p.guns[o].base].name}  ${p.ammo[o]}`; });
    // Powers.
    const K = { dash: p.skips > 0 ? 1 : 1 - p.skipT / (4.5 * p.tempo), field: 1 - p.field / (20 * p.tempo), rewind: 1 - p.back / (26 * p.tempo), ult: p.stop > 0 ? p.stop / 7 : p.ult }; for (const k in K) this.put('p' + k, Math.round(clamp(K[k]) * 120) / 120, (q) => { for (const P of [this.pows[k], this.touchPows[k]]) { if (!P) continue; P.d.style.setProperty('--k', q); P.d.classList.toggle('wait', q < 1 && k !== 'ult'); if (k === 'ult') P.d.classList.toggle('full', q >= 1); } if (q >= 1 && this.last['w' + k]) this.pop(k); this.last['w' + k] = q < 1; if (k === 'ult' && q >= 1) this.tip('ult', '{ult} stops the clock. Shoot all you like: the bullets hang in the air, then land at once.', 9); }); this.put('skips', p.skips, (q) => { for (const P of [this.pows.dash, this.touchPows.dash]) if (P?.n) P.n.textContent = q; });
    // The boss.
    if (this.bossF) { const f = this.bossF, k = clamp(f.hp / f.max); this.lagBoss += (k - this.lagBoss) * Math.min(1, dt * 4); this.put('bi', k.toFixed(3), (q) => { this.boss.querySelector('i').style.transform = `scaleX(${q})`; }); this.put('be', this.lagBoss.toFixed(3), (q) => { this.boss.querySelector('em').style.transform = `scaleX(${q})`; }); const shut = f.guards?.length > 0 && !f.open; this.put('bg', f.act === 'mend' ? 2 : shut ? 1 : 0, (q) => { if (q === 2) this.boss.lastElementChild.textContent = 'It sings broken hunters back. Shoot it to break the song'; else if (q === 1) this.boss.lastElementChild.textContent = 'Break the glass over its heart'; }); }
    this.put('still', p.stop > 0, (q) => this.still.classList.toggle('on', q)); if (p.stop > 0) this.still.querySelector('i').style.transform = `scaleX(${(p.stop / 7).toFixed(3)})`;
    this.put('brink', p.brink > 0, (q) => { this.brinkE.classList.toggle('on', q); this.root.classList.toggle('last', q); if (q) this.brinkE.querySelector('p').innerHTML = this.words('Press {rewind} to take it back'); }); if (p.brink > 0) this.brinkE.querySelector('i').style.transform = `scaleX(${(p.brink / 1.7).toFixed(3)})`;
    if (w.zone) this.jobs(dt, w); if (this.newT > 0 && (this.newT -= dt) <= 0) this.notice(''); this.point(w); for (const c of [...this.cardL]) { c.t += dt; if (c.t > c.len) this.drop(c); } this.hint(dt, w, input);
  }
  // What there is to do in an open place: its name, one line, how far along you are. And the life of whatever big thing stands in the way.
  jobs(dt, w) {
    const e = w.event, m = w.job, J = e && !e.over && (e.st.begun || e.st.on || e.foes.length || !m || e.d < 40) ? e : m && !m.over ? m : null; this.put('job', J ? J.name : '', (q) => { this.jobE.classList.toggle('on', !!q); this.root.classList.toggle('hasjob', !!q); if (q) this.jobE.firstElementChild.textContent = q; });
    if (J) { this.put('jobT', J.text, (q) => { this.jobE.querySelector('p').textContent = q; }); this.put('jobN', J.count, (q) => { this.jobE.querySelector('small').textContent = q; }); this.put('jobB', J.bar === null ? -1 : Math.round(J.bar * 200) / 200, (q) => { const l = this.jobE.querySelector('.line'); l.style.display = q < 0 ? 'none' : ''; l.firstElementChild.style.transform = `scaleX(${Math.max(0, q)})`; }); this.put('jobO', J.bar !== null && !!J.st.on && !J.inside, (q) => this.jobE.classList.toggle('out', q)); }
    const B = J?.big; this.put('big', B ? B.name : '', (q) => { this.boss.classList.toggle('on', !!q); this.boss.classList.toggle('big', !!q); if (q) { this.boss.firstElementChild.textContent = q; this.lagBoss = 1; } }); if (B) { this.lagBoss += (B.k - this.lagBoss) * Math.min(1, dt * 4); this.put('bi', B.k.toFixed(3), (q) => { this.boss.querySelector('i').style.transform = `scaleX(${q})`; }); this.put('be', this.lagBoss.toFixed(3), (q) => { this.boss.querySelector('em').style.transform = `scaleX(${q})`; }); this.put('bn', B.note, (q) => { this.boss.lastElementChild.textContent = q; }); }
  }
  // Somebody (or something) you can turn to: who, and what for.
  near(q) { this.useE.classList.toggle('on', !!q); if (!q) return; this.useE.firstElementChild.textContent = WHO[q.id]?.[0] ?? 'Your boat'; this.useE.lastElementChild.innerHTML = `${this.dev === 'touch' ? '' : this.words('{reload}')}${q.does}`; }
  // Marks in an open place: the work, what has to be shot, crates close by.
  aims(w, T) {
    const p = w.p, L = [w.event, w.job].filter((j) => j && !j.over); for (const j of L) { const S = j.S, near = j.d < (j.ring || (j.P.r ?? 12)); const left = j.marks.filter((m) => !m.dead); if (left.length && j.d < (j.P.r ?? 12) + 16) { for (const m of left) if (T.length < 5 && this.off({ x: m.x, mid: m.y, z: m.z })) T.push({ x: m.x, y: m.y, z: m.z, i: j.icon === 'chestbox' ? 'star' : j.icon }); continue; } if (S?.do === 'hold' ? !(j.d < j.ring) : S?.do === 'chest' || !near) T.push({ x: j.P.x, y: (j.P.y || w.land.floor(j.P.x, j.P.z)) + (S?.do === 'chest' ? 1.3 : 2.6), z: j.P.z, i: S?.do === 'chest' ? 'chestbox' : j.icon }); else if (j.foes.length && j.foes.length <= 3 && !j.queue.length && S?.do !== 'hold') for (const f of j.foes) if (!f.dead && T.length < 5 && this.off(f)) T.push({ x: f.x, y: f.mid, z: f.z, i: 'skull', foe: 1 }); }
    for (const c of w.chests) if (!c.open && T.length < 6 && !L.some((j) => j.st.c === c) && (c.kind !== 'cache' ? Math.hypot(c.x - p.x, c.z - p.z) < 70 : Math.hypot(c.x - p.x, c.z - p.z) < 13)) T.push({ x: c.x, y: c.y + 1.3, z: c.z, i: 'chestbox' });
  }
  under(w) { if ((this.ut = (this.ut ?? 0) + 1) % 4) return this.uh; const p = w.p, e = w.eye(), d = [-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)]; let hit = false; for (const f of w.foes) { if (f.dead || f.form > 0.15 || !f.sees) continue; const x = f.x - e[0], y = f.mid - e[1], z = f.z - e[2], t = x * d[0] + y * d[1] + z * d[2]; if (t > 0 && Math.hypot(x - d[0] * t, z - d[2] * t) < f.K.r + 0.25 && Math.abs(y - d[1] * t) < f.b.h * 0.5) { hit = true; break; } } return (this.uh = hit); }
  // Where to go: the next place, a crate nobody opened, a rare find on the ground, or the last hunters.
  point(w) {
    const p = w.p, T = []; if (w.home) for (const q of w.people) T.push({ x: q.x, y: q.id === 'gate' ? 3.4 : 2.5, z: q.z, i: { ilse: 'map', bo: 'legs', quill: 'talk', gate: 'star' }[q.id] }); else if (w.zone) { if (p.alive && p.stop <= 0) this.aims(w, T); } else if (p.alive && p.stop <= 0) {
      for (const c of w.chests) if (!c.open && w.state !== 'fight' && Math.hypot(c.x - p.x, c.z - p.z) < 60) T.push({ x: c.x, y: c.y + 1.3, z: c.z, i: 'chestbox' });
      if (w.state === 'walk') { const P = w.places[w.place + 1]; if (P && !T.length) { const v = w.veils[w.place], g = v && p.z > v.z + 2 ? v : P; T.push({ x: g.x, y: (g.y ?? P.y) + 2.2, z: g.z, i: 'star' }); } } const live = w.foes.filter((f) => !f.dead); if (w.state === 'fight' && w.place < 4 && live.length && live.length <= 3 && !w.queue.length) for (const f of live) if (!f.sees || this.off(f)) T.push({ x: f.x, y: f.mid, z: f.z, i: 'skull', foe: 1 });
    }
    this.ways.forEach((q, i) => { const t = T[i]; if (!t) { if (q.on) { q.on = 0; q.e.style.opacity = 0; } return; } const v = this.g.view, m = Math.min(v.W, v.H) * 0.11, a = this.at(t.x, t.y, t.z), d = Math.hypot(t.x - p.x, t.z - p.z); let x = a.x, y = a.y; if (a.back || x < m || x > v.W - m || y < m || y > v.H - m) { let nx = a.nx, ny = a.ny; if (a.back) { nx = -nx; ny = -Math.abs(ny) - 0.4; if (Math.abs(nx) < 0.2) nx = 0.2; } const k = 1 / Math.max(Math.abs(nx) / (1 - 2 * m / v.W), Math.abs(ny) / (1 - 2 * m / v.H)); x = (nx * k * 0.5 + 0.5) * v.W; y = (0.5 - ny * k * 0.5) * v.H; y = clamp(y, m, v.H * 0.70); } if (q.i !== t.i) { q.i = t.i; q.d.firstElementChild.outerHTML = icon(t.i); q.e.classList.toggle('foeway', !!t.foe); } q.on = 1; const s = t.foe ? '' : `${Math.round(d)} m`; if (q.txt !== s) { q.txt = s; q.s.textContent = s; } q.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; q.e.style.opacity = d < (w.home ? 5.5 : 4) ? 0 : 0.95; });
  }
  off(f) { const q = this.at(f.x, f.mid, f.z); return q.back || Math.abs(q.nx) > 0.95 || Math.abs(q.ny) > 0.95; }
  hint(dt, w, input) {
    if (this.tipT > 0) { this.tipT -= dt; if (this.tipT <= 0) this.tipE.classList.remove('on'); return; } if ((this.tipGap = (this.tipGap ?? 0) - dt) > 0) return; if (!this.root.classList.contains('talking')) for (const q of this.tipQ) q.t += dt; this.tipQ = this.tipQ.filter((q) => q.t < 14 && (!q.ok || q.ok(w))); const t = this.tipQ.shift(); if (!t) return; (prof().first.tips ??= {})[t.id] = 1; store(); this.tipE.innerHTML = this.words(t.text); this.tipE.classList.toggle('side', this.root.classList.contains('talking')); this.tipE.classList.add('on'); this.tipT = t.secs; this.tipGap = 0.6; void input; void w;
  }
  // A short line at the side. It goes away by itself; secs 0 keeps it until the next one.
  notice(text, secs = 4.5) { if (text) this.newE.textContent = text; this.newT = secs; this.newE.classList.toggle('on', !!text); }
}
