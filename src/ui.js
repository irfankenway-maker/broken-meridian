// The pages around the fight: title, gear, settings, pause and the end of a run. They stand still once they have arrived.
import { save, prof, store, wipe } from './save.js';
import { icon } from './icons.js';
import { JOBS, PAD_NAMES, map, keys, keyName, bind, bindKey, unbind, label } from './binds.js';
import { pad, mute, setPad, B } from './pad.js';
import { LIMITS } from './pace.js';
import { upd, HERE } from './update.js';
import { RARITY, TINT, GUNS, ARMOUR, STATS, WEAR, PERKS, MAKERS, scrap, dps, tough } from './sim/arms.js';
import { RULES, TWISTS } from './sim/world.js';
import * as gear from './gear.js';
import { arrow } from './hud.js';
import { clamp } from './rng.js';

const LOGO = '<div class="logo" role="heading" aria-level="1" aria-label="Broken Meridian"><span class="a">BROKEN</span><span class="b" aria-hidden="true"><span>MERIDIAN</span><span>MERIDIAN</span></span></div>';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const SLOTS = [['a', 'First gun'], ['b', 'Second gun'], ['helm', 'Helm'], ['arms', 'Gauntlets'], ['chest', 'Coat'], ['legs', 'Greaves']];

export class Ui {
  // app: what the buttons do (play, resume, quit, test, ...). See main.js.
  constructor(root, app) {
    this.root = root; this.app = app; this.stack = []; this.tab = 'Game'; this.filter = 'all'; this.pages = {};
    for (const id of ['load', 'title', 'pause', 'gear', 'set', 'end', 'move', 'ask']) { const e = document.createElement('section'); e.id = id; e.className = 'page' + (['set', 'pause'].includes(id) ? ' dark' : ''); root.append(e); this.pages[id] = e; }
    this.toastE = document.createElement('div'); this.toastE.id = 'toast'; root.append(this.toastE); const turn = document.createElement('div'); turn.id = 'turn'; turn.textContent = 'Turn your phone on its side to play'; root.append(turn); this.pages.load.innerHTML = `${LOGO}<p>Waking the ring</p><div class="line"><i></i></div>`;
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { this.focus(b, true); this.app.sound?.('press'); this.act(b.dataset.do, b.dataset.v, b); } });
    addEventListener('keydown', (e) => this.key(e)); this.drag();
  }
  get now() { return this.stack.at(-1); }
  loading(k, text) { this.pages.load.classList.add('on'); this.pages.load.querySelector('i').style.transform = `scaleX(${k})`; if (text) this.pages.load.querySelector('p').textContent = text; }
  // Shows one page. Pages opened on top of another go back to it.
  go(id, keepUnder = false) { if (!keepUnder) this.stack = []; this.stack.push(id); this.show(true); }
  back() { const was = this.stack.pop(); if (was === 'gear') this.leaveGear(); if (!this.stack.length) { this.show(); this.app.resume(); return; } this.show(true); }
  close() { if (this.now === 'gear') this.leaveGear(); this.stack = []; this.show(); }
  show(arrive) { for (const id in this.pages) this.pages[id].classList.toggle('on', id === this.now || (id === 'title' && this.now === 'ask' && this.stack[0] === 'title')); if (!this.now) return; this.draw(arrive); }
  draw(arrive) { if (this.now === 'load') return; const e = this.pages[this.now], was = e.querySelector('.focus')?.dataset, sc = e.querySelector('.scroll')?.scrollTop ?? 0; e.innerHTML = this[this.now](); if (arrive) { e.classList.remove('in'); [...e.querySelectorAll('.grow')].forEach((q) => q.classList.add('in')); } const s = e.querySelector('.scroll'); if (s && !arrive) s.scrollTop = sc; const f = (was && [...e.querySelectorAll('[data-do]')].find((q) => q.dataset.do === was.do && q.dataset.v === was.v)) || e.querySelector('[data-first]'); if (f && this.app.input.dev !== 'touch') this.focus(f, true); if (this.now === 'gear') this.place(); }

  // --- Title ---
  title() {
    const P = prof(), d = P.danger, T = gear.twistOf(P, d), free = save.mode === 'free', pw = gear.shown(P.worn), want = gear.wanted(d);
    return `<div class="grow">${LOGO}</div><nav class="grow"><div class="danger"><button class="btn" data-do="danger" data-v="-1" aria-label="Lower danger" ${d <= 1 ? 'disabled' : ''}>${icon('left')}</button><div class="mid"><b>Danger ${d}</b><p>${T ? `${TWISTS[T][0]}. ${TWISTS[T][1]}` : 'Made for power 10. A good place to start.'}</p><p>${T ? `Made for power ${want}, you have ${pw}` : P.best[1] ? `Best time ${clock(P.best[1])}` : `You have power ${pw}`}</p></div><button class="btn" data-do="danger" data-v="1" aria-label="Higher danger" ${d >= P.top ? 'disabled' : ''}>${icon('right')}</button></div>
      <button class="btn main" data-do="play" data-first>${free ? 'Play freely' : P.runs ? 'Go down to the ring' : 'Begin'}</button><button class="btn" data-do="gear">Gear</button><button class="btn" data-do="mode">${free ? 'Back to the climb' : 'Free Play'}</button><button class="btn" data-do="set">Settings</button>${upd.v ? `<button class="btn upd" data-do="update" ${upd.ready ? '' : 'disabled'}>${upd.ready ? `Update to ${upd.v}` : `Getting ${upd.v}, ${Math.round(upd.part)}%`}</button>` : ''}${window.deck ? '<button class="btn" data-do="quit">Quit</button>' : ''}</nav>
      <div class="foot"><span>Version ${HERE}</span><span>${free ? 'Free Play: gentle, every kind of gun, its own bag' : `${RULES[save.set.rule].name} difficulty`}</span></div>`;
  }
  // --- Pause ---
  pause() {
    const dev = this.app.input.dev, L = dev === 'touch' ? [] : [['Move', dev === 'pad' ? 'Left stick' : 'W A S D'], ...JOBS.filter(([k]) => k !== 'gear').map(([k, n]) => [n.split('.')[0], label(k, dev)])];
    return `<div class="grow"><h2>Paused</h2><nav><button class="btn main" data-do="resume" data-first>Carry on</button><button class="btn" data-do="gear">Gear</button><button class="btn" data-do="set">Settings</button><button class="btn" data-do="again">Start this run again</button><button class="btn" data-do="leave">Leave the run</button>${upd.ready ? `<button class="btn upd" data-do="update">Update to ${upd.v}</button>` : ''}</nav></div><div class="side">${L.length ? `<div class="keys">${L.map(([n, b]) => `<div><span>${n}</span><kbd>${b}</kbd></div>`).join('')}</div>` : '<p>Left thumb walks. Push it far up to sprint. Right thumb looks. You can also look by dragging Fire or Aim.</p><p style="margin-top:.8rem">Every button can be moved: Settings, Controls.</p>'}</div>`;
  }
  // --- Gear ---
  tile(it, x = '') { return `<button class="tile r${it.r} ${it === this.sel ? 'sel' : ''}" data-do="pick" data-v="${it.id}">${it.fresh ? '<span class="dot"></span>' : ''}<img alt="" src="${this.app.thumb(it)}"><span class="p">${gear.rate(it)}</span>${Object.values(prof().worn).includes(it) ? '' : arrow(gear.versus(it, prof().worn))}${x}</button>`; }
  gear() {
    const P = prof(), W = P.worn, F = this.filter; this.sel ??= W.a; const all = [...P.bag, ...Object.values(W)].filter(Boolean); if (!all.includes(this.sel)) this.sel = P.bag.find((i) => F === 'all' || (i.slot === 'gun') === (F === 'guns')) ?? W.a;
    const list = P.bag.filter((i) => F === 'all' || (F === 'guns') === (i.slot === 'gun')).sort((a, b) => gear.rate(b) - gear.rate(a) || b.r - a.r), weak = gear.weaker(P);
    const worn = SLOTS.map(([k, n]) => { const i = W[k]; return i ? `<button class="tile r${i.r} ${i === this.sel ? 'sel' : ''}" data-do="pick" data-v="${i.id}" ${k === 'a' ? 'data-first' : ''}><img alt="" src="${this.app.thumb(i)}"><span class="n">${i.nick ?? i.name}</span><span class="p">${gear.rate(i)}</span></button>` : `<div class="tile none">${icon(k)}<span>No ${n.toLowerCase()} yet</span></div>`; }).join('');
    return `<button class="btn close" data-do="back" aria-label="Close">${icon('back')}</button><div class="worn grow"><div class="pwr"><b>${gear.shown(W)}</b><span>Power</span></div>${worn}</div>
      <div class="bag grow"><header>${[['all', 'All'], ['guns', 'Guns'], ['suit', 'Armour']].map(([k, n]) => `<button class="btn ${F === k ? 'on' : ''}" data-do="filter" data-v="${k}">${n}</button>`).join('')}${weak.length ? `<button class="btn" data-do="weak">Scrap ${weak.length} weaker</button>` : ''}<p>${icon('glass')}<span class="num">${P.glass}</span> glass</p></header><div class="grid scroll">${list.map((i) => this.tile(i)).join('') || '<p class="empty">Nothing here yet. Hunters drop finds, and every place you clear leaves a crate.</p>'}</div></div>
      <div class="info"><div class="hole"></div>${this.panel(this.sel)}</div>`;
  }
  panel(it) {
    const P = prof(), W = P.worn, on = Object.values(W).includes(it), slot = gear.slotFor(it, W), old = on ? null : W[slot], gun = it.slot === 'gun', names = gun ? STATS : WEAR, d = gear.versus(it, W), top = gun ? 100 : 45;
    const rows = names.map((n, i) => { const v = it.st[i], o = old ? old.st[i] : on ? v : 0, lo = Math.min(v, o), hi = Math.max(v, o), c = clamp; return `<div class="stat"><span>${n}</span><div class="rail"><i style="width:${c(lo / top) * 100}%"></i>${hi > lo ? `<i class="${v > o ? 'more' : 'less'}" style="left:${c(lo / top) * 100}%;width:${(c(hi / top) - c(lo / top)) * 100}%"></i>` : ''}</div>${on ? `<span class="vs same">${v}</span>` : arrow(v - o, `${v}`)}</div>`; }).join('');
    const cost = gear.price(it), acts = []; if (!on) { acts.push(gun ? `<button class="btn main" data-do="wear" data-v="a">As first gun</button><button class="btn main" data-do="wear" data-v="b">As second gun</button>` : '<button class="btn main" data-do="wear">Wear</button>'); if (it.r < 4) acts.push(`<button class="btn hold" data-do="scrap"><i></i><span>${this.app.input.dev === 'pad' ? `Hold ${PAD_NAMES[B.X]} to scrap` : 'Scrap'}, ${scrap(it)} glass</span></button>`); } if (it.r === 4) acts.push(`<button class="btn" data-do="raise" ${it.power >= gear.cap(P) || P.glass < cost ? 'disabled' : ''}>${it.power >= gear.cap(P) ? 'Win a higher danger to raise it' : `Raise, ${cost} glass`}</button>`);
    // What it comes down to: damage for a gun, how much hurt you can take for armour.
    const does = Math.round(gun ? dps(it) : tough({ ...W, [it.slot]: it })), did = Math.round(gun ? (old ? dps(old) : 0) : tough(W)), sum = `<div class="does"><span>${gun ? 'Damage a second' : 'Hurt you can take'}</span><b>${does}</b>${on ? '' : arrow(does - did)}</div>`;
    const beside = on ? '' : `<p class="beside">${old ? `Compared with your <b>${old.nick ?? old.name}</b>${gun ? (slot === 'a' ? ', first gun' : ', second gun') : ''}` : 'You wear nothing there yet'}</p>`;
    return `<div class="panel r${it.r}"><h3>${it.nick ?? it.name}</h3><div class="sub"><span>${RARITY[it.r]} ${gun ? GUNS[it.base].kind.toLowerCase() : ARMOUR[it.slot].toLowerCase()}${it.nick ? `, ${it.name}` : ''}</span><b>${gear.rate(it)} ${on ? '' : arrow(d)}</b></div>${beside}${sum}<div class="stats">${rows}</div>${it.perks.map((k) => `<p class="perk"><b>${PERKS[k][0]}</b> ${PERKS[k][1]}</p>`).join('')}${gun && it.r !== 2 && it.r !== 3 ? `<p class="tale">${GUNS[it.base].tale}</p>` : ''}<div class="acts">${acts.join('') || '<span class="tale">You are wearing this</span>'}</div></div>`;
  }
  // Tells the 3D view where the empty space for the big model is.
  place() { const r = this.pages.gear.querySelector('.hole').getBoundingClientRect(); this.app.shelf?.show(this.sel, r); this.app.colour = TINT[this.sel?.r ?? 0]; }
  leaveGear() { for (const i of prof().bag) delete i.fresh; store(); this.app.shelf?.show(null); }
  drag() { let f = null; const g = this.pages.gear; g.addEventListener('pointerdown', (e) => { if (e.target.closest('.hole')) { f = [e.clientX, e.clientY]; g.setPointerCapture(e.pointerId); } }); g.addEventListener('pointermove', (e) => { if (!f) return; this.app.shelf?.turn((e.clientX - f[0]) * 0.011, (e.clientY - f[1]) * 0.008); f = [e.clientX, e.clientY]; }); const end = () => { f = null; }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); }

  // --- Settings ---
  rows() {
    const S = save.set, touch = this.app.input.dev === 'touch', pick = (k, L) => ({ k, L }), yes = [[true, 'On'], [false, 'Off']];
    const T = {
      Game: [['Difficulty', 'Changes from your next run on. Finds stay the same.', pick('rule', Object.entries(RULES).map(([k, r]) => [k, r.name]))], ['Damage numbers', '', pick('numbers', yes)], ['Screen shake', '', pick('shake', [[1, 'Full'], [0.4, 'Little'], [0, 'None']])], ['Vibration', '', pick('buzz', yes)], ['Reset progress', 'Clears finds, danger levels and best times, in the climb and in Free Play. Settings stay.', { b: 'reset', t: 'Reset' }]],
      Picture: [['Quality', 'Auto lowers itself when the picture gets less smooth.', pick('quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']])], ['Frame limit', 'Pictures per second, at most. Lower saves battery.', pick('limit', LIMITS.map((n) => [n, n]))], ['Brightness', '', { s: 'bright', lo: 0.7, hi: 1.4, d: 0.05, pc: 1 }], ['Width of view', '', { s: 'fov', lo: 52, hi: 80, d: 2 }], ['Show frames per second', '', pick('fps', yes)], ['Smoothness test', 'A computer player fights for 15 seconds, then you see how smooth it was.', { b: 'test', t: 'Start' }]],
      Sound: [['Everything', '', { s: 'vol', lo: 0, hi: 1, d: 0.05, pc: 1 }], ['Music and wind', '', { s: 'mus', lo: 0, hi: 1, d: 0.05, pc: 1 }]],
      Controls: [['Look speed', '', { s: 'look', lo: 0.3, hi: 2.5, d: 0.1 }], ['Look speed while aiming', '', { s: 'aim', lo: 0.3, hi: 1.6, d: 0.1 }], ['Aim help', 'For thumbs and controllers. Slows down over hunters and leans towards their light.', pick('help', [[1, 'Full'], [0.5, 'Half'], [0, 'Off']])], ['Look upside down', '', pick('invert', yes)], ['Always sprint', '', pick('autorun', yes)],
        ...(touch ? [['Fire button', 'Aim first, then shoot, or shoot at once.', pick('fireAims', [[true, 'Aims first'], [false, 'At once']])], ['Left-handed', 'Mirrors the buttons.', pick('lefty', yes)], ['Buttons', 'Drag them where you want them, and make them bigger or smaller.', { b: 'move', t: 'Move buttons' }]] : [['Aim', '', pick('aimHold', [[true, 'Hold'], [false, 'Press']])], ['Crouch on the keyboard', '', pick('crouch', [['tap', 'Press'], ['hold', 'Hold']])], ['Swap the sticks', '', pick('sticks', yes)]])],
      Buttons: [],
    }; return T;
  }
  set() {
    const T = this.rows(), S = save.set, dev = this.app.input.dev === 'pad' ? 'pad' : 'keys', tabs = Object.keys(T).filter((t) => t !== 'Buttons' || this.app.input.dev !== 'touch'); if (!tabs.includes(this.tab)) this.tab = 'Game';
    const row = ([n, note, c]) => `<div class="row"><p>${n}${note ? `<small>${note}</small>` : ''}</p>${c.L ? `<div class="pick">${c.L.map(([v, t]) => `<button class="btn ${S[c.k] === v ? 'on' : ''}" data-do="set:${c.k}" data-v="${v}">${t}</button>`).join('')}</div>` : c.s ? `<div class="slide"><button class="btn" data-do="step:${c.s}" data-v="-1" aria-label="Less">${icon('left')}</button><div class="rail"><i style="transform:scaleX(${(S[c.s] - c.lo) / (c.hi - c.lo)})"></i></div><button class="btn" data-do="step:${c.s}" data-v="1" aria-label="More">${icon('right')}</button><span>${c.pc ? Math.round(S[c.s] * 100) + '%' : +S[c.s].toFixed(1)}</span></div>` : `<div class="pick"><button class="btn ${c.b === 'reset' ? 'warn' : ''}" data-do="${c.b}">${c.t}</button></div>`}</div>`;
    const binds = () => JOBS.map(([k, n]) => `<div class="row"><p>${n.split('.')[0]}${n.includes('.') ? `<small>${n.slice(n.indexOf('.') + 2)}</small>` : ''}</p><div class="pick"><button class="btn ${this.wait === k ? 'on' : ''}" data-do="bind" data-v="${k}">${this.wait === k ? 'Press a button' : dev === 'pad' ? PAD_NAMES[map[k]] : keyName(keys[k])}</button></div></div>`).join('') + '<div class="row"><p>Put all buttons back</p><div class="pick"><button class="btn" data-do="unbind">Put back</button></div></div>';
    return `<h2>Settings</h2><button class="btn close" data-do="back" aria-label="Back">${icon('back')}</button><div class="cols"><nav>${tabs.map((t) => `<button class="btn ${t === this.tab ? 'on' : ''}" data-do="tab" data-v="${t}" ${t === this.tab ? 'data-first' : ''}>${t}</button>`).join('')}</nav><div class="rows scroll">${this.tab === 'Buttons' ? binds() : T[this.tab].map(row).join('')}</div></div>`;
  }
  // --- The end of a run ---
  end() {
    const E = this.result, w = E.w, s = w.score, P = prof(), acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0, up = E.finds.filter((i) => P.bag.includes(i) && gear.versus(i, P.worn) > 0).length;
    return `<div class="top"><div class="grow"><p style="font-size:1.3rem">Danger ${w.danger} is won</p><div class="big num">${clock(s.time)}</div><p style="font-size:1.25rem;margin-top:.5rem;color:var(--time)">${E.best ? 'Your best time here' : `Your best here is ${clock(P.best[w.danger])}`}</p><div class="nums2">${[[s.kills, 'hunters shattered'], [s.embers, 'hits on the light'], [acc + '%', 'shots that hit'], [s.deaths, s.deaths === 1 ? 'time you broke' : 'times you broke'], [E.finds.length, 'finds'], [gear.shown(P.worn), 'power']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div></div>
      <div class="finds grow"><h3>What you bring home${up ? `. ${up} better than what you wear` : ''}</h3><div class="grid scroll">${E.finds.slice().sort((a, b) => b.r - a.r || gear.rate(b) - gear.rate(a)).map((i) => this.tile(i)).join('')}</div></div></div><div class="acts"><button class="btn main" data-do="next" data-first>Go on to danger ${w.danger + 1}</button><button class="btn" data-do="gear">Gear</button><button class="btn" data-do="same">Danger ${w.danger} again</button><button class="btn" data-do="home">Home</button></div>`;
  }
  ask() { const q = this.q; return `<div class="grow"><div><h2>${q.h}</h2><p>${q.p}</p><div class="acts"><button class="btn ${q.warn ? 'warn' : 'main'}" data-do="yes">${q.yes}</button><button class="btn" data-do="back" data-first>${q.no ?? 'No, go back'}</button></div></div></div>`; }
  sure(q) { this.q = q; this.go('ask', true); }
  tell(h, p, yes, fn) { this.q = { h, p, yes, no: 'Close', fn }; this.go('ask', true); }
  // --- Moving the thumb buttons ---
  move() { return `<div class="help"><p>Drag a button to move it. ${this.mb ? '' : 'Touch one to change its size.'}</p><div class="acts"><button class="btn" data-do="size" data-v="-1" ${this.mb ? '' : 'disabled'}>Smaller</button><button class="btn" data-do="size" data-v="1" ${this.mb ? '' : 'disabled'}>Bigger</button><button class="btn" data-do="unmove">Put back</button><button class="btn main" data-do="back">Done</button></div></div>`; }

  act(what, v, el) {
    const P = prof(), S = save.set, A = this.app; if (what.startsWith('set:')) { const k = what.slice(4), c = Object.values(this.rows()).flat().find((r) => r[2].k === k)[2]; S[k] = c.L.find((q) => String(q[0]) === v)[0]; store(); A.changed(k); this.draw(); return; }
    if (what.startsWith('step:')) { const k = what.slice(5), c = Object.values(this.rows()).flat().find((r) => r[2].s === k)[2]; S[k] = +clamp(S[k] + c.d * +v, c.lo, c.hi).toFixed(3); store(); A.changed(k); this.draw(); return; }
    switch (what) {
      case 'play': A.play(); break; case 'resume': this.close(); A.resume(); break; case 'back': this.back(); break; case 'home': A.home(); break; case 'next': P.danger = Math.min(P.top, this.result.w.danger + 1); store(); A.play(); break; case 'same': P.danger = this.result.w.danger; store(); A.play(); break;
      case 'danger': P.danger = clamp(P.danger + +v, 1, P.top); store(); this.draw(); break; case 'mode': save.mode = save.mode === 'free' ? 'climb' : 'free'; this.sel = null; store(true); this.draw(); break; case 'gear': this.sel = P.bag.find((i) => i.fresh) ?? P.worn.a; this.filter = 'all'; this.go('gear', true); break; case 'set': this.go('set', true); break; case 'update': A.update(); break; case 'quit': window.deck.quit(); break;
      case 'again': this.sure({ h: 'Start again?', p: 'You keep every find from this run.', yes: 'Start again', fn: () => A.play() }); break; case 'leave': this.sure({ h: 'Leave the run?', p: 'You keep every find you picked up.', yes: 'Leave', fn: () => A.home() }); break; case 'yes': { const f = this.q.fn; this.stack.pop(); f?.(); break; }
      case 'pick': { const it = [...P.bag, ...Object.values(P.worn), ...(this.result?.finds ?? [])].find((i) => i && String(i.id) === v); if (!it) break; if (this.now === 'end') { this.sel = it; this.filter = 'all'; this.go('gear', true); break; } if (this.sel === it && P.bag.includes(it)) { if (it.slot !== 'gun') this.act('wear'); else if (this.app.input.dev !== 'touch') this.focus(this.pages.gear.querySelector('[data-do=wear]')); break; } this.sel = it; delete it.fresh; this.draw(); break; }
      case 'filter': this.filter = v; this.draw(); break; case 'wear': if (gear.wear(P, this.sel, v)) { A.dressed(); A.sound?.('wear'); store(); } this.draw(); this.onto(this.sel); break; case 'scrap': { const i = this.sel; if (!P.bag.includes(i) || i.r > 3) break; const go = () => { const T = [...this.pages.gear.querySelectorAll('.grid .tile')].map((e) => e.dataset.v), k = T.indexOf(String(i.id)), near = P.bag.find((q) => String(q.id) === (T[k + 1] ?? T[k - 1])); gear.breakUp(P, i); A.sound?.('scrap'); this.sel = near ?? P.worn.a; store(); this.glass(); this.show(); this.onto(this.sel); }; if (i.r < 2) go(); else this.sure({ h: `Scrap ${i.nick ?? i.name}?`, p: `It is ${RARITY[i.r]}, so it does not drop often. You get ${scrap(i)} glass.`, yes: 'Scrap it', no: 'Keep it', fn: go }); break; }
      case 'raise': if (gear.raise(P, this.sel)) { A.dressed(); A.sound?.('raise'); store(); } this.draw(); break; case 'weak': { const L = gear.weaker(P), n = L.reduce((a, i) => a + scrap(i), 0); this.sure({ h: `Scrap ${L.length} finds?`, p: `They are weaker than what you wear. You get ${n} glass. Prime and Singular finds are kept.`, yes: 'Scrap them', fn: () => { L.forEach((i) => gear.breakUp(P, i)); A.sound?.('scrap'); store(); this.glass(); this.show(); } }); break; }
      case 'tab': this.tab = v; this.wait = null; this.draw(); this.pages.set.querySelector('.scroll').scrollTop = 0; this.focus(this.items().find((e) => e.dataset.do === 'tab' && e.dataset.v === v), true); break; case 'test': this.close(); A.test(); break; case 'reset': this.sure({ h: 'Reset everything?', p: 'All finds, danger levels and best times are cleared, in the climb and in Free Play. This cannot be undone.', yes: 'Clear it all', warn: 1, fn: () => { wipe(); this.sel = null; A.home(); } }); break;
      case 'bind': this.wait = v; this.draw(); if (this.app.input.dev === 'pad') mute(); break; case 'unbind': unbind(this.app.input.dev === 'pad' ? 'pad' : 'keys'); this.draw(); A.changed('keys'); break; case 'move': this.mb = null; this.go('move', true); A.moving(true); break; case 'size': A.sized(this.mb, +v); break; case 'unmove': S.thumbs = {}; store(); A.changed('thumbs'); break;
      default: void el;
    }
  }
  // Moving over a find shows it, without drawing the whole page again.
  look(id) { const P = prof(), it = [...P.bag, ...Object.values(P.worn)].find((i) => i && String(i.id) === id), e = this.pages.gear; if (!it || it === this.sel) return; this.sel = it; delete it.fresh; for (const t of e.querySelectorAll('.tile')) { t.classList.toggle('sel', t.dataset.v === id); if (t.dataset.v === id) t.querySelector('.dot')?.remove(); } e.querySelector('.panel').outerHTML = this.panel(it); this.place(); }
  onto(it) { if (this.now === 'gear') this.focus(this.items().find((e) => e.dataset.do === 'pick' && e.dataset.v === String(it.id)), true); }
  // Said once, the first time something is broken down.
  glass() { const T = (prof().first.tips ??= {}); if (T.glass) return; T.glass = 1; store(); this.toast('Glass is for raising Singular guns, the ones with the gold light. Any other gun you replace with a better one.', 9); }
  toast(text, secs = 6) { this.toastE.textContent = text; this.toastE.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => this.toastE.classList.remove('on'), secs * 1000); }
  // --- Walking through the pages without a mouse ---
  items() { return [...this.pages[this.now].querySelectorAll('[data-do]:not(:disabled)')].filter((e) => e.offsetParent); }
  focus(e, quiet) { this.root.querySelectorAll('.focus').forEach((q) => q.classList.remove('focus')); if (!e) return; if (this.app.input.dev !== 'touch') e.classList.add('focus'); e.scrollIntoView({ block: 'nearest' }); if (!quiet) this.app.sound?.('tick'); }
  steer(dx, dy) {
    const L = this.items(), f = L.find((e) => e.classList.contains('focus')); if (!f) { this.focus(this.pages[this.now].querySelector('[data-first]') ?? L[0]); return; } const a = f.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9;
    for (const e of L) { if (e === f) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, along = x * dx + y * dy, gapX = Math.max(0, Math.abs(x) - (a.width + b.width) / 2), gapY = Math.max(0, Math.abs(y) - (a.height + b.height) / 2); if (along < 4 || (dx ? b.left < a.right - 4 && b.right > a.left + 4 : b.top < a.bottom - 4 && b.bottom > a.top + 4)) continue; const s = dx ? Math.max(0, along) + gapY * 4 + Math.abs(y) * 0.3 : Math.max(0, along) + gapX * 4 + Math.abs(x) * 0.3; if (s < bs) { bs = s; best = e; } } if (!best) return; this.focus(best); if (this.now === 'gear' && best.dataset.do === 'pick') this.look(best.dataset.v);
  }
  key(e) {
    if (!this.now || this.now === 'load') return; if (this.wait) { e.preventDefault(); if (e.code === 'Escape') this.wait = null; else if (this.app.input.dev !== 'pad' && bindKey(this.wait, e.code)) { this.wait = null; this.app.changed('keys'); } this.draw(); return; }
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[e.code]; if (D) { e.preventDefault(); this.steer(...D); } else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.items().find((q) => q.classList.contains('focus'))?.click(); } else if (e.code === 'Escape' || e.code === 'Backspace' || (e.code === keys.gear && this.now === 'gear')) { e.preventDefault(); if (!e.repeat && this.now !== 'title' && this.now !== 'end') this.back(); }
  }
  // The controller in menus. Called once a frame while a page is open.
  pads(dt) {
    if (!pad.on || !this.now) return; const h = pad.hit; if (this.wait) { for (let i = 0; i < 16; i++) if (h[i]) { if (i !== B.MENU) bind(this.wait, i); this.wait = null; mute(); this.app.changed('keys'); this.draw(); return; } return; }
    const x = (pad.down[B.RIGHT] || pad.down[19] ? 1 : 0) - (pad.down[B.LEFT] || pad.down[18] ? 1 : 0), y = (pad.down[B.DOWN] || pad.down[17] ? 1 : 0) - (pad.down[B.UP] || pad.down[16] ? 1 : 0); if (x || y) { this.rep = (this.rep ?? 0) - dt; if (this.rep <= 0) { this.steer(y ? 0 : x, y); this.rep = this.first ? 0.32 : 0.11; this.first = false; } } else { this.rep = 0; this.first = true; }
    if (this.now === 'gear') { const [rx, ry] = [pad.axes[2], pad.axes[3]]; if (Math.hypot(rx, ry) > 0.2) this.app.shelf?.turn(rx * dt * 3.4, ry * dt * 2.2); } if (h[B.LB] || h[B.RB]) { const L = this.now === 'gear' ? ['all', 'guns', 'suit'] : this.now === 'set' ? ['Game', 'Picture', 'Sound', 'Controls', 'Buttons'] : null; if (L) { const at = L.indexOf(this.now === 'gear' ? this.filter : this.tab), n = L[(at + (h[B.RB] ? 1 : L.length - 1)) % L.length]; this.act(this.now === 'gear' ? 'filter' : 'tab', n); } }
    // Holding X breaks a find down. A tap does nothing, so that nothing is lost by accident.
    if (this.now === 'gear') { const e = this.pages.gear.querySelector('.hold'); if (e && pad.down[B.X] && !this.spent) { this.holdT = (this.holdT ?? 0) + dt; e.style.setProperty('--h', Math.min(1, this.holdT / 0.6)); if (this.holdT >= 0.6) { this.spent = true; this.holdT = 0; e.style.setProperty('--h', 0); this.act('scrap'); return; } } else if (!pad.down[B.X]) { if (this.holdT) e?.style.setProperty('--h', 0); this.holdT = 0; this.spent = false; } }
    if (h[B.A]) { const f = this.items().find((q) => q.classList.contains('focus')); if (f) f.click(); else this.steer(0, 1); } else if (h[B.B] || (h[B.MENU] && this.now === 'pause') || (h[B.VIEW] && this.now === 'gear')) { if (this.now !== 'title' && this.now !== 'end') { this.app.sound?.('press'); this.back(); mute(); } }
  }
}
export { clock, MAKERS, setPad };
