// Puts everything together: loading, the loop, what the menus do, the frame limit, quality, and updates.
import './ui.css'; import './pages.css';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Ui, clock } from './ui.js';
import { Input, poll } from './input.js';
import { Sound } from './sound.js';
import { Shelf } from './gfx/shelf.js';
import { Bot } from './sim/bot.js';
import { Pace, Sharp } from './pace.js'; import { Gauge } from './gfx/gauge.js';
import { icon } from './icons.js';
import { rumble, mute } from './pad.js';
import { place, near } from './thumbs.js';
import { save, prof, store } from './save.js';
import { gather } from './files.js';
import { upd, watchUpdates, HERE } from './update.js';
import { TWISTS } from './sim/world.js'; import { CLASSES, OPENS, ORDER, SLOTS } from './sim/classes.js';
import { Zone } from './sim/zone.js';
import { Station } from './sim/station.js';
import { Fall, begin, boss, WORK } from './sim/fall.js';
import { Talk } from './talk.js';
import { MISSIONS, BEACONS, mission, LINES, GREET } from './sim/story.js';
import * as gear from './gear.js'; import { GUNS } from './sim/arms.js'; import * as goals from './goals.js'; import * as book from './book.js'; import * as fights from './kept.js'; import { pickQuick } from './sim/quick.js'; import { dice } from './rng.js';
import { Foe } from './sim/foes.js';

const canvas = document.getElementById('c'), root = document.getElementById('app'), html = document.documentElement, S = save.set, coarse = matchMedia('(pointer: coarse)').matches;
const pace = new Pace(!!window.deck || (/Linux x86_64/.test(navigator.userAgent) && Math.min(screen.width, screen.height) === 800)), sharp = new Sharp(), LEVELS = ['low', 'medium', 'high'], BEST = coarse || window.deck ? 'medium' : 'high', level = () => (S.quality === 'auto' ? save.auto ?? BEST : S.quality);
// Each version may try the full quality again: one bad evening must not make the picture worse for good.
if (save.autoAt !== HERE) { save.auto = undefined; save.autoAt = HERE; }
window.deck?.onScreen?.((s) => pace.told(s.hz, s.limit));
const game = new Game(canvas, level()), sound = new Sound(), gauge = new Gauge(game.view.r.getContext());
let mode = 'load', last = 0, held = false, work = 0, seen = { gaps: [], t: 0 }, room = 0, wake = null, bench = null, won = 0, where = { map: 'crown', job: null }, shelf = null, dirty = true, idle = 0;

// --- The page ---
const hudE = document.createElement('div'); hudE.id = 'hud'; root.append(hudE);
const touchE = document.createElement('div'); touchE.id = 'touch'; const dial = (k) => `<div class="tb" data-b="${k}"><div class="dial">${icon(`strider_${k}`)}</div>${k === 'dash' ? '<div class="pips"></div>' : ''}</div>`, plain = (k) => `<div class="tb" data-b="${k}"><div class="plain">${icon(k)}</div></div>`;
touchE.innerHTML = `<div id="stick"><i></i></div>${['swap', 'heavy', 'fire', 'aim', 'jump', 'crouch', 'reload', 'pause', 'gear', 'wear'].map(plain).join('')}${['dash', 'field', 'rewind', 'ult'].map(dial).join('')}`;
const app = { save, redraw: () => { dirty = true; }, gives: (n) => (pace.hz ? pace.gives(n) : n), get shelf() { return mode === 'play' ? null : shelf; }, thumb: (it) => shelf.thumb(it), sound: (k) => sound.ui(k), play, resume, home, test, update, dressed, go, again: () => play(where), world: () => game.w, at: () => game.land?.map.id, stay, hearAgain: (id) => { talk.stop(); talk.say(id, 1); }, moving, turned, carry, quick: quickJob, quickly: () => (nextJob ??= pickQuick(dice(Math.floor(Math.random() * 1e9)))), kept: fights.kept, anew, fighting: () => mode === 'pause' && alive(), changed, sized: (b, d) => { place.size(b, d); layout(); } };
const input = (app.input = new Input(canvas, { pause, gear: openGear }));
const hud = new Hud(hudE, game, (it) => shelf.thumb(it)); hudE.insertBefore(touchE, hudE.querySelector('.cards')); hud.thumbs(touchE); hud.tapped(() => { if (game.w?.home) game.w.tap = true; }); const ui = new Ui(root, app); input.touch(touchE, touchE.querySelector('#stick'));
const talk = new Talk(hud, sound); const fps = document.createElement('div'); fps.className = 'fps'; root.append(fps); let fpsT = 0, fpsN = 0;

function device() { html.classList.toggle('dev-touch', input.dev === 'touch'); html.classList.toggle('deck', !!window.deck); html.classList.toggle('dev-pad', input.dev === 'pad'); html.classList.toggle('lefty', !!S.lefty); hud.names(input.dev); layout(); if (ui.now && ui.now !== 'load') ui.draw(); }
function layout() { place.all(touchE, S); }
function size() { if (!game.view.post) return; game.view.size(innerWidth, innerHeight, devicePixelRatio || 1); layout(); dirty = true; if (ui.now === 'gear') ui.place(); }
if (window.deck) { let t = 0; addEventListener('mousemove', () => { html.classList.add('mouse'); clearTimeout(t); t = setTimeout(() => html.classList.remove('mouse'), 2500); }); } // the pointer shows only while it moves
addEventListener('device', device); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
const AGAIN = window.deck ? 'Close the game and open it again.' : 'Reload the page to try again.';
addEventListener('error', (e) => { if (mode === 'load') ui.loading(1, `Something went wrong: ${e.message}. ${AGAIN}`); });

// --- What the menus do ---
function awake(on) { if (on && !wake && navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wake = w; w.addEventListener('release', () => { wake = null; }); }).catch(() => {}); else if (!on) wake?.release?.(); }
function full() { if (input.dev !== 'touch' || document.fullscreenElement || !html.requestFullscreen) return; html.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); }
// On the Deck the mouse is caught too, so the trackpad and gyro can aim beside the sticks.
function take(as = 'play') { mode = as; talk.paused = false; input.live = true; hudE.classList.add('on'); if (input.dev === 'keys' || window.deck) input.lock(); mute(); awake(true); sound.scene('play'); pace.back(); seen = { gaps: [], t: 0 }; }
// --- The fight you left (see kept.js) ---
let nextJob = null, due = 0, sinceKept = 0, stopped = 0;
function quickJob() { const q = app.quickly(); nextJob = null; go(q); }
// Writes it down as it is right now. Not at home, not in the test, and not once the page with the results was there.
const alive = () => { const w = game.w; return w && !game.quiet && !w.quiet && !w.home && !w.ended && !bench; };
function hold() { due = 0; sinceKept = 0; if (alive()) fights.write(game.w); }
// You walk away from it: what lies around goes into your bag first, then it is written down.
function part() { if (!alive()) return; sweep(); hold(); }
// While you play: after every part of a job, and now and then, best when nobody shoots.
function keepUp(dt, w) { if (w.home) return; sinceKept += dt; if (due || (sinceKept > 25 && !w.foes.some((f) => !f.dead && !f.idle)) || sinceKept > 45) hold(); }
// Three, two, one. The world waits, you can already look around.
const countE = document.createElement('div'); countE.id = 'count'; countE.innerHTML = '<b></b><p></p>'; root.append(countE); let left = 0, said1 = 0;
function ready(text) { take('ready'); left = 3; said1 = 0; countE.querySelector('p').textContent = text ?? ''; countE.classList.add('on'); }
function counting(dt) { const w = game.w, n = Math.ceil(left); if (n !== said1) { said1 = n; const b = countE.querySelector('b'); b.textContent = n; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); sound.ui('tick'); } const I = input.read(dt, w); if (mode !== 'ready') return; w.p.yaw = I.yaw; w.p.pitch = I.pitch; game.show(dt, [input.dx, input.dy]); hud.update(dt, w, input); sound.update(dt, null); if ((left -= dt) <= 0) { countE.classList.remove('on'); mode = 'play'; w.p.grace = Math.max(w.p.grace ?? 0, w.real + 1.6); rumble(0.3, 0.5, 90); } }
async function carry() {
  const h = fights.kept(), text = fights.text(), P = prof(); if (mode === 'travel' || mode === 'plunge') return; if (!h) { if (P.run) return fall({}); home(); return; } full(); await along();
  try { await travel(h.run ? game.piece(h.run) : h.land, 'Back to where you were'); } catch (e) { console.error(e); home(); ui.tell('The way is blocked', 'This place could not be loaded. Check your connection and try again. Your fight is still there.', 'Try again', () => carry()); return; }
  const w = game.back(text, { worn: P.worn, first: P.first }); if (!w) { const n = fights.rescue(); store(true); if (h.run && P.run) return fall({}); home(); ui.tell('That fight is over', `It was from an older version of the game and could not be played on. ${n ? `What still lay on the ground there is in your bag now: ${n} ${n > 1 ? 'finds' : 'find'}.` : 'You still have everything you found.'}`, 'Where to?', () => ui.go('map', true)); return; }
  fights.taken(); w.found = P.moments; const mine = new Map(gear.all(P).map((i) => [i.id, i])); w.finds = (w.fall ? w.run.finds : w.finds ?? []).map((i) => mine.get(i.id) ?? i); if (w.fall) w.run.finds = w.finds; w.burning = burning(P); where = w.fall ? { map: 'fall', run: w.run } : { map: h.map, job: h.job }; won = w.over && !w.fall ? 0.001 : 0; if (won) ui.result = { w, tale: w.tale, best: w.res?.best, moved: w.moved, finds: w.finds };
  talk.stop(); hud.found = P.moments.length; ui.close(); input.start(w.p.yaw); input.pitch = w.p.pitch; input.crouched = !!w.p.crouch; game.view.fade = 0; hud.start(w); hud.names(input.dev); hud.back(w); news(); due = 0; sinceKept = 0; ready(h.text);
}
const burning = (P) => Object.keys(BEACONS).filter((k) => P.story.includes(k)).map((k) => BEACONS[k]);
// Another class, or another way of a power. At home it is there at once, in a fight from the next time you set out.
function turned() { const w = game.w, P = prof(); if (!w?.home || w.quiet) return; w.p.cls = P.cls; w.p.ways = { ...P.ways[P.cls] }; w.p.skips = w.most; hud.suit(); }
// Brings another land in, with the loading page in front of it.
async function travel(map, text) { const here = game.land.map.id === map || game.land === map; if (!refit() && here) return; mode = 'travel'; input.live = false; hudE.classList.remove('on'); talk.stop(); ui.go('load'); ui.loading(0.05, text ?? { tide: 'Going down to the harbour', crown: 'Climbing the ring', station: 'Coming home', bell: 'Going down to the last bell', jungle: 'Climbing into the old garden' }[map] ?? 'Letting go'); await new Promise((ok) => setTimeout(ok, 60)); if (here) await game.view.warm(game.w); else await game.travel(map, (k) => ui.loading(0.05 + k * 0.95)); size(); }
// Where you want to be: a story mission, the open harbour, the Crown.
// The squad comes only where there is something to shoot at.
const along = async () => { try { await game.view.squad(game.url); } catch (e) { console.warn(e); lone = 1; } }; let lone = 0;
// Other players: many in the open and at home, a few on the way up the Crown and in a quick job, two in a story mission and in the Long Fall. Two of them make up your team in a strike and the raid, unless you bring your own squad.
const company = (M, map, open) => (M?.strike || M?.raid ? (S.squad === 2 ? { squad: 2 } : { team: 1 }) : { squad: map === 'station' ? 0 : S.squad ?? 0, crowd: !S.others ? 0 : Math.min(map === 'fall' || (M && !M.quick) ? 2 : M ? 3 : open || map === 'station' ? 5 : 3, input.dev === 'touch' ? 2 : map === 'station' ? 4 : 5) });
async function go(to) { if (mode === 'travel' || mode === 'plunge') return; part(); if (to.map === 'fall') return fall(to); const M = to.job && mission(to.job), map = M?.map ?? to.map; full(); try { await along(); await travel(map); } catch (e) { console.error(e); home(); ui.tell('The way is blocked', 'This place could not be loaded. Check your connection and try again.', 'Try again', () => go(to)); return; } play({ map, job: to.job ?? null }); }
// The Long Fall: a new run, or the one you left.
async function fall(to) { const P = prof(), had = !to.anew && P.run; if (to.anew && P.run) P.kills += P.run.score?.kills ?? 0; const run = had ? structuredClone(had) : begin(P.seed, 10 + (P.danger - 1) * 4); run.finds ??= []; run.danger ??= P.danger; P.seed = (P.seed * 16807 + 11) % 2147483647; full(); try { await along(); await travel(game.piece(run)); } catch (e) { console.error(e); home(); ui.tell('The way is blocked', 'This place could not be loaded. Check your connection and try again.', 'Try again', () => go(to)); return; } play({ map: 'fall', run, had: !!had }); }
// From one piece to the next: a moment of falling light, behind which the next piece is made.
const dive = document.createElement('div'); dive.id = 'dive'; dive.innerHTML = '<div><em></em><b></b><hr><span></span></div>'; root.append(dive); const pause1 = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function plunge(way) {
  const w = game.w, run = w.run, t0 = performance.now(); mode = 'plunge'; talk.stop(); input.live = false; sweep(); run.keep = w.pack(); run.way = way; run.at = null; run.depth++; keepRun(run); dive.className = way.look; const nameE = dive.querySelector('em'); nameE.classList.remove('in'); dive.querySelector('b').textContent = `Depth ${run.depth}`; dive.querySelector('span').textContent = boss(run.depth) ? `${WORK[way.work][0]} is waiting` : WORK[way.work][0]; void dive.offsetWidth; dive.classList.add('on'); hudE.classList.remove('on'); rumble(0.7, 0.9, 420);
  await pause1(520); try { game.away = true; const land = game.piece(run); await pause1(16); await along(); game.away = false; nameE.textContent = land.map.name; nameE.classList.add('in'); refit(); await game.travel(land); } catch (e) { console.error(e); game.away = false; dive.classList.remove('on', 'off'); home(); ui.tell('The way is blocked', 'The next piece could not be made. Your fall is kept, so you can carry on from there.', 'Carry on', () => go({ map: 'fall' })); return; } const left = 1500 - (performance.now() - t0); if (left > 0) await pause1(left); if (mode !== 'plunge') return; play({ map: 'fall', run, dived: 1 }); dive.classList.add('off'); setTimeout(() => dive.classList.remove('on', 'off'), 700);
}
// What is written down at the start of every piece, so that you can come back to it.
function keepRun(run, now = true) { const P = prof(); P.deep = Math.max(P.deep ?? 0, run.depth); P.run = structuredClone(run); store(now); }
// Everything that counts is written down as it happens: a snapped tether, a find, the crate, a borrowed hour.
function keepOn(w) { const R = w.run; if (!R || w.quiet || bench || R.tethers <= 0 || prof().run?.seed !== R.seed) return; if (R.at) R.keep = w.pack(); keepRun(R, false); }
// What still lies on the ground when you leave goes into your bag.
function sweep() { const w = game.w; if (!w || w.quiet || w.swept || bench) return; w.swept = 1; const L = w.sweep(); for (const it of L) { gear.keep(prof(), it); if (w.fall) w.run.finds.push(it); } prof().glass += w.owed ?? 0; w.owed = 0; if (w.fall) keepOn(w); if (L.length) store(); }
let saved = 0;
function play(to = where) {
  sweep(); if (to.map !== 'station') { const n = fights.salvage((h) => (h.run ? game.piece(h.run) : game.map(h.land))); if (n) { store(); saved = n; } }
  where = to; const P = prof(), rest = to.map === 'station', M = to.job && mission(to.job), raid = !!(M?.raid || M?.strike || M?.quick), roam = !!game.land.map.open || raid, run = to.map === 'fall' ? to.run : null, T = M || rest || run ? null : gear.twistOf(P, P.danger), rule = save.mode === 'free' ? 'easy' : run ? (run.rule ??= S.rule) : S.rule, danger = M && !raid ? 1 : run ? run.danger : P.danger; const w = game.fresh({ ...(game.view.stage.mates.P ? company(M, to.map, roam) : {}), luck: Date.now() % 1e6, cls: P.cls, ways: { ...P.ways[P.cls] }, danger, rule, seed: P.seed, first: P.first, worn: P.worn, twist: T, ...(M && !raid ? { level: Math.max(M.level, gear.shown(P.worn) - 1) } : {}), ...(run ? { kind: Fall, run } : roam ? { kind: Zone, mission: M, found: P.moments } : rest ? { kind: Station, waiting: goals.waiting(P) } : {}) }); w.tale = M; w.found = P.moments; w.burning = burning(P); due = 0; sinceKept = 12; if (!rest && (!run || run.depth === 1)) P.runs++; if (run) keepRun(run); else P.seed = (P.seed * 16807 + 11) % 2147483647; store(); won = 0; w.finds = run ? run.finds : [];
  talk.stop(); hud.found = P.moments.length; ui.close(); input.start(w.p.yaw); game.view.fade = 0; hud.start(w); hud.names(input.dev); full(); take(); if (lone) { lone = 0; hud.notice('Your squad could not be reached. You go alone this time.', 7); } if (saved) { hud.notice(`From the fight you left: ${saved} ${saved > 1 ? 'finds are' : 'find is'} in your bag now`, 6); saved = 0; } if (!to.dived) hud.say(run ? game.land.map.name : M ? M.name : rest ? 'Tether Station' : `Danger ${P.danger}`, run ? `Depth ${run.depth}. ${WORK[run.way.work][0]}` : rest ? 'Home' : w.turn ? `${w.turn[1]}. ${w.turn[2]}` : raid ? `${M.strike ? 'Strike' : M.quick ? 'About five minutes' : 'Raid'}, danger ${P.danger}` : M ? `Story ${MISSIONS.indexOf(M) + 1} of ${MISSIONS.length}` : T ? `${TWISTS[T][0]}. ${TWISTS[T][1]}` : roam ? game.land.map.open : 'Follow the path to the Steps'); news(); if (rest && w.chests.length) hud.notice(w.chests[0].kind === 'bo' ? 'Bo left a crate for you, beside the way to the shed' : w.chests.length > 1 ? `${w.chests.length} crates wait for you here` : 'A crate waits for you here', 7); if (M?.says) for (const id of M.says.start) talk.say(id, 1); else if (!M && roam) setTimeout(() => talk.bark(to.map === 'jungle' ? 'roamjungle' : 'roam'), 3500); if (run) fell(w, run, to.had); if (w.mates.some((m) => !m.player) && !to.dived) setTimeout(() => { if (game.w === w) for (const m of w.mates) if (!m.player && !talk.busy) { talk.quietT = 0; talk.bark(`${m.id}_go`); } }, run || M ? 9000 : 5000);
  hud.tip('move', input.dev === 'touch' ? `Your ${S.lefty ? 'right' : 'left'} thumb walks, your ${S.lefty ? 'left' : 'right'} thumb looks. Push far up to sprint.` : input.dev === 'pad' ? 'Left stick walks, right stick looks. {run} sprints.' : '<kbd>W A S D</kbd> to walk, the mouse to look, {run} to sprint.'); if (!w.zone && w.chests[0]?.kind === 'supply') hud.tip('crate', 'There is a crate ahead. Walk up to it and it opens.', 6, (q) => !q.chests[0]?.open);
}
// You arrive falling. What is said on the way down depends on how deep you are.
function fell(w, run, had) {
  const p = w.p; p.y += 11; p.vy = -7; p.ground = false; p.pitch = -0.32; game.view.fade = 0.35; const D = run.depth, H = (prof().heard ??= []), once = (id) => { if (H.includes(id)) return false; talk.say(id, 1); return true; }; if (run.way.twist) hud.notice(`${TWISTS[run.way.twist][0]}. ${TWISTS[run.way.twist][1]}`, 8); if (had) return;
  if (D === 1) { if (once('f_start')) talk.say('f_start2', 1); else talk.bark('fallgo'); } else if (boss(D)) talk.say(once(`f_boss${D % 10 ? 1 : 2}`) ? '' : 'f_boss3', 1); else if (D === 7 || D === 11 || D === 16 || D === 21) once(`f_deep${D}`) || talk.bark('falldeep', 0.4); else if (run.tethers === 1) talk.bark('falllast', 0.5); else talk.bark('falldeep', 0.35);
}
// After a mission in the harbour you can stay there.
function stay() { const p = game.w.p, at = { x: p.x, y: p.y, z: p.z, yaw: p.yaw }; play({ map: 'tide', job: null }); const q = game.w.p; Object.assign(q, at); q.safe = { x: at.x, y: at.y, z: at.z }; input.start(at.yaw); }
function pause() { if (mode !== 'play' && mode !== 'ready') return; stop(); if (lower) tier(lower); ui.go('pause'); }
function stop() { if (mode === 'play') hold(); stopped = performance.now(); countE.classList.remove('on'); mode = 'pause'; talk.hold(); input.live = false; input.clear(); hudE.classList.remove('on'); if (document.pointerLockElement) document.exitPointerLock(); awake(false); sound.scene('pause'); dirty = true; mute(); }
// After more than a few seconds away from a fight you get a moment to find your thumbs.
function resume() { if (mode !== 'pause' || ui.now) return; const w = game.w; if (!w.home && performance.now() - stopped > 8000 && w.p.alive && w.foes.some((f) => !f.dead && !f.idle)) ready(fights.kept()?.text); else take(); }
function openGear() { if (mode !== 'play' && mode !== 'ready') return; stop(); ui.go('gear'); }
// Hold to equip, see equip.js.
function equipping(dt, held) { const out = hud.finds(dt, held); if (!out) return; if (out === 'hold') sound.ui('holding'); else if (out === 'wear') { dressed(); sound.ui('wear'); rumble(0.5, 0.5, 90); store(); } else if (out === 'undo') { dressed(); sound.ui('undo'); rumble(0.25, 0.35, 60); store(); } else if (out === 'next') sound.ui('tick'); else if (out === 'locked') sound.ui('back'); }
// Every run makes you stronger, whatever it brought. to: what a mission was made for.
function stronger(w, weight, to) { const P = prof(), up = gear.grow(P, w.danger, weight, to); w.grew = (w.grew ?? 0) + up; if (up >= 0.5) dressed(); store(); return up; }
function dressed() { const w = game.w; if (!w || w.quiet) return; w.worn = prof().worn; const p = w.p, hp = p.hp / p.maxHp, sh = p.sh / p.maxSh; w.dress(); p.hp = hp * p.maxHp; p.sh = sh * p.maxSh; game.view.fp.tidy(new Set([w.worn.a.id, w.worn.b.id, w.worn.h?.id])); }
// All progress was cleared. The fight behind the page belongs to the one before: nothing of it may come along.
function anew() { if (game.w) { game.w.quiet = true; game.w.swept = 1; } fights.forget(); won = 0; home(); }
function home() { part(); talk.stop(); mode = 'title'; input.live = false; hudE.classList.remove('on'); bench = null; backdrop(); ui.go('title'); sound.scene('title'); awake(false); }
function changed(k) { if (k === 'limit') { pace.back(); sharp.reset(); } else if (k === 'quality') { save.auto = undefined; lower = null; sharp.reset(); gauge.clear(); game.view.scaleK = 1; game.view.setLevel(level()); size(); } else if (k === 'bright') game.view.bright = S.bright; else if (k === 'fov') game.view.fov = S.fov; else if (k === 'shake') game.view.shakeK = S.shake; else if (k === 'vol' || k === 'mus' || k === 'say') sound.levels(); else if (k === 'lefty' || k === 'keys' || k === 'thumbs') device(); dirty = true; }
function moving(on) { html.classList.toggle('moving', on); hudE.classList.toggle('on', on); }
async function update() { if (window.deck?.update) { window.deck.update(); return; } store(true); try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); const n = r?.installing || r?.waiting; if (n) await new Promise((ok) => { n.addEventListener('statechange', () => n.state === 'activated' && ok()); setTimeout(ok, 6000); }); } catch { /* reload anyway */ } location.reload(); }
near(touchE, () => ui.now === 'move', (b) => { ui.mb = b; ui.draw(); }); const wasBack = ui.back.bind(ui); ui.back = () => { if (ui.now === 'move') moving(false); wasBack(); };

// The quiet land behind the title, with a hunter standing in it.
const BACK = { jungle: { x: 4, z: 40, yaw: 0.1, pitch: 0.10, foes: [] }, station: { x: -0.5, z: 0.4, yaw: -0.16, pitch: 0.075, foes: [] }, crown: { x: 8.5, z: -31, yaw: 0.16, pitch: 0.07, foes: [['prism', 10.1, -34.4, 0.5], ['lancer', 13.9, -39.5, 0.15], ['splinter', 7.6, -38.5, 0.3]] }, tide: { x: 11, z: 60, yaw: 0.22, pitch: 0.13, foes: [['prism', 11.9, 56.2, 0.5], ['lancer', 14.6, 50.5, 0.15], ['splinter', 9.0, 53.4, 0.3]] } };
function backdrop() { const w = game.fresh({ quiet: true, seed: 5, twist: null, first: {} }), p = w.p, B = BACK[game.land.map.id] ?? BACK.crown; w.quiet = true; p.x = B.x; p.z = B.z; p.y = game.land.floor(p.x, p.z); p.yaw = B.yaw; p.pitch = B.pitch; p.eye = 1.35; for (const [k, x, z, yaw] of B.foes) { const f = new Foe(w, k, x, game.land.floor(x, z), z, {}); f.form = 0; f.wait = 99; f.yaw = Math.atan2(p.x - x, p.z - z) + yaw; w.foes.push(f); } game.view.fade = 1; dirty = true; }

// --- Listening to the fight ---
// What the squad has to say about it.
function chat(s, w) {
  const up = w.mates.filter((m) => m.alive && !m.player), one = up[Math.floor(Math.random() * up.length)], say = (m, k, c, now) => { if (!m || m.player) return; if (now) talk.quietT = 0; talk.bark(`${m.id}_${k}`, c); }; if (s.t === 'mdown') say(s.mate, 'down', 1, 1); else if (s.t === 'mup' && s.you) say(s.mate, 'up', 1, 1); else if (s.t === 'shatter' && s.mate) say(s.mate, 'kill', 0.10); else if (s.t === 'alert' || s.t === 'jobHot') say(one, 'see', 0.5); else if (s.t === 'downed' || (s.t === 'hurt' && w.p.hp < w.p.maxHp * 0.35 && w.p.alive)) say(one, 'you', 0.5, s.t === 'downed'); else if (s.t === 'jobDone') say(one, 'win', 0.5); if (w.boss && w.told2 !== w.boss) { w.told2 = w.boss; setTimeout(() => say(one, 'big', 1), 2500); }
}
game.hear((said, w) => {
  if (w.quiet) return; sound.hear(said, w, game.view); if (bench) return; hud.hear(said, w); const P = prof();
  for (const s of said) {
    if (s.t === 'paid') sound.ui('raise'); if (['jobStep', 'jobDone', 'won', 'missionDone', 'floor', 'open'].includes(s.t)) due = 1;
    if (w.owed) { P.glass += w.owed; w.owed = 0; store(); } if (s.t === 'open') { const g = goals.opened(P, s.c.kind); if (g) hud.notice(`${g} glass on top`, 4); store(); } if (['shatter', 'open', 'jobDone', 'won', 'got'].includes(s.t) && !s.feud) { const D = goals.count(P, s, w); for (const text of D) { hud.goal(text, D.all); sound.ui('raise'); knows('ilse', 1); store(); } }
    if (w.mates.length) chat(s, w); if (s.t === 'ending') talk.drop(['r_see', 'r_toller', 'b_shut', 'r_heart', 'r_two', 'b_three']); if (s.t === 'line') talk.say(s.id, s.told); else if (s.t === 'meet') greet(s.who); else if (s.t === 'use') { stop(); sound.ui('press'); ui.go(s.who.page); return; } else if (s.t === 'plunge') { plunge(s.way); return; } else if (s.t === 'floor') { if (!s.back) stronger(w, s.boss ? 0.6 : 0.28); if (!s.back) hunted(w, s.boss ? book.RUN.deep : book.RUN.floor); if (s.boss && w.danger >= P.top && s.depth >= 5) { P.top = w.danger + 1; hud.notice(`Danger ${P.top} is open`, 7); } P.kills += 0; const H = (P.heard ??= []); if (!H.includes('f_hour')) talk.say('f_hour', 1); store(); } else if (s.t === 'snap') { if (s.left > 0) talk.bark(s.left === 1 ? 'falllast' : 'fallsnap'); } else if (s.t === 'lost') lost(w); else if (s.t === 'hour') { sound.ui('raise'); rumble(0.5, 0.8, 260); } else if (s.t === 'event') talk.bark(s.job.kind); else if (s.t === 'jobDone' && s.job.kind !== 'story' && s.job.kind !== 'fall') { P.events++; stronger(w, 0.12); hunted(w, book.RUN.event); talk.bark('done', 0.7); } else if (s.t === 'back') talk.bark('back', 0.6); else if (s.t === 'open' && s.c.kind === 'cache') talk.bark('cache', 0.2); else if (s.t === 'got' && s.item.r > 2) talk.bark(s.item.r > 3 ? 'singular' : 'rare', s.item.r > 3 ? 1 : 0.5); else if (w.tale?.says && s.t === 'enter') { for (const id of w.tale.says[s.place] ?? []) talk.say(id, 1); }
    if (s.t === 'moment') { if (!P.moments.includes(s.i)) { P.moments.push(s.i); knows('quill', 1); } const n = P.moments.filter((i) => i < 8 === s.i < 8).length, p = w.p; talk.say(`h${s.i + 1}`, 1); const more = { 1: 'h_first', 4: 'h_four', 8: 'h_all' }[n]; if (more) talk.say(more, 1); if (n === 4 || n === 8) w.drop(w.find(n === 8 ? { base: 'echo', more: 2 } : { rar: 3, more: 1.5 }), p.x - Math.sin(p.yaw) * 2, p.y + 1, p.z - Math.cos(p.yaw) * 2); store(); }
    else if (s.t === 'missionDone') { finish(w); }
    if (s.t === 'got') {
      if (gear.has(P, s.item)) continue; const novel = s.item.slot === 'gun' && !P.guns?.[s.item.base], K = gear.keep(P, s.item); if (novel) { hud.notice(`New in the gun book: ${GUNS[s.item.base].name}`, 5); knows('quill', 2); } if (s.item.base && s.item.base === P.chase) hunted(w, book.RUN.drop); if (K.twin) { w.finds.push(K.twin); hud.notice(K.up ? `Your ${K.twin.name} took it in and is stronger now` : `Your ${K.twin.name} is as strong as it gets, so this one became ${K.glass} glass`, 6); dressed(); } else if (K.glass) hud.notice(`${s.item.name}: nothing new, so it became ${K.glass} glass`, 3);
      else { w.finds.push(s.item); hud.quick.got(s.item); hud.findUp(); hud.tip('wear2', input.dev === 'touch' ? 'Hold the button with the arrow to wear this. Tap it for the next find, or to take back what you just put on.' : 'Hold {wear} to wear what is on the card. A short press shows the next find, or takes back what you just put on.', 9, () => hud.quick.cur, 1); if (K.gone) hud.notice('Bag full: the poorest find became glass'); } store(); }
    else if (s.t === 'shatter' && !s.mate && !s.feud && !w.home) broke(s, w, P);
    else if (s.t === 'won' && w.tale) { for (const id of w.tale.says.won) talk.say(id, 1); P.top = Math.max(P.top, 2); P.wins++; finish(w); }
    else if (s.t === 'won') { const D = w.danger, t = w.score.time, best = !P.best[D] || t < P.best[D]; if (best) P.best[D] = t; P.wins++; P.top = Math.max(P.top, D + 1); P.kills += w.score.kills; stronger(w, 1); hunted(w, book.RUN.crown); w.res = { best }; ui.result = { w, best, moved: w.moved, finds: w.finds }; won = 0.001; store(true); }
    if (s.t === 'shot') rumble(...({ grebe: [1, 0.8, 130], heron: [1, 0.7, 130], bittern: [0.9, 0.6, 100], skua: [1, 0.6, 170], rain: [1, 0.6, 170], gannet: [0.7, 0.5, 70], loud: [1, 0.9, 150], magpie: [0.16, 0.34, 34], finch: [0.16, 0.36, 32], swift: [0.2, 0.4, 38], coot: [0.24, 0.42, 42], wren: [0.5, 0.5, 70], raven: [0.8, 0.6, 105], rook: [0.8, 0.8, 110], shrike: [1, 1, 180], ibis: [0.7, 0.8, 100], kestrel: [0.1, 0.34, 40], prime: [0.12, 0.38, 40], dipper: [0.08, 0.28, 30], twins: [0.22, 0.42, 40] }[s.gun.base] ?? [0.26, 0.42, 48])); else if (s.t === 'hurt') rumble(0.55, 0.4, 110); else if (s.t === 'shatter' && !s.feud) setTimeout(() => rumble(s.clean || s.boss ? 1 : 0.6, 1, s.boss ? 600 : 150, true), s.boss ? 200 : 65); else if (s.t === 'boom') rumble(1, 0.7, 240, true); else if (s.t === 'rounds') rumble(0.2, 0.4, 60); else if (s.t === 'slam') rumble(0.8, 0.4, 200); else if (s.t === 'super') rumble(1, 0.8, 320); else if (s.t === 'crash') rumble(1, 0.9, s.super ? 340 : 170, true); else if (s.t === 'rammed') rumble(1, 0.8, 150, true); else if (s.t === 'limb' && !s.mate) rumble(0.7, 0.8, 110, true); else if (s.t === 'nade' || s.t === 'wellend' || s.t === 'sunEnd') rumble(0.8, 0.6, 200); else if (s.t === 'downed') rumble(1, 1, 480, true); else if (s.t === 'saved') rumble(0.4, 0.8, 260); else if (s.t === 'push' || s.t === 'wall') rumble(0.5, 0.6, 140); else if (s.t === 'blade' || s.t === 'caught' || s.t === 'dash') rumble(0.2, 0.45, 60); else if (s.t === 'got' && s.item.r > 2) rumble(0.4, 0.8, 300);
  }
  if (w.fall && said.some((s) => ['snap', 'got', 'kept', 'hour', 'floor'].includes(s.t))) keepOn(w);
});

// What somebody says when you walk up to them: everything new since the last mission once, and now and then one of the old lines.
function greet(who) { talk.stop(); const P = prof(), n = Math.min(P.story.length, 4), L = GREET[who][n], H = (P.heard ??= []), fresh = L.filter((id) => !H.includes(id)); if (!fresh.length) { if (Math.random() < 0.5) talk.say(L[Math.floor(Math.random() * L.length)], 1); return; } for (const id of fresh) talk.say(id, 1); }
// A greeting counts as heard once it has been spoken to the end, so nobody's first words get lost when you walk on.
talk.ended = (id) => { const H = (prof().heard ??= []); if ((id.startsWith('s_') || id.startsWith('f_')) && !H.includes(id)) { H.push(id); store(); } };
// Something broke by your hand: it counts for the class you play and for the gun that did it. With enough of them the second way of a power opens.
function broke(s, w, P) {
  if (GUNS[s.src]) gear.seenGun(P, s.src).n++; const c = w.p.cls, was = (P.used ??= {})[c] ?? 0; P.used[c] = was + 1; for (const k of SLOTS) if (was < OPENS[k] && was + 1 >= OPENS[k]) { hud.notice(`${CLASSES[c].name}: ${CLASSES[c].ways[k][1][0]} is open. Choose it on your class page`, 9); sound.ui('raise'); } if (was % 10 === 0) store();
}
// A mission is done: it counts at once, and the page with the results comes when the crate is empty and everybody has finished talking.
function finish(w) { const P = prof(), M = w.tale; let best = false; if (M.raid) { const D = w.danger, t = w.score.time, B = (P.raid ??= {}); best = !B[D] || t < B[D]; if (best) B[D] = t; P.top = Math.max(P.top, D + 1); P.wins++; } else if (M.strike) { const Q = ((P.strikes ??= {})[M.id] ??= { n: 0, best: 0, top: 0 }), t = w.score.time; best = !Q.best || t < Q.best; if (best) Q.best = t; Q.n++; if (M.id === book.star() && !book.starWon(P)) { P.star = book.week(); P.grand = (P.grand ?? 0) + 1; hud.notice('The strike of the week is yours. A fine crate waits at the station.', 8); knows('ilse', 2); } Q.top = Math.max(Q.top, w.danger); P.top = Math.max(P.top, w.danger + 1); P.wins++; } else if (M.quick) P.quick = (P.quick ?? 0) + 1; else if (!P.story.includes(M.id)) P.story.push(M.id); P.kills += w.score.kills; const big = M.raid || M.strike || M.quick; stronger(w, M.raid ? 2.5 : M.strike ? 1.6 : M.quick ? 0.8 : 1.2, big ? undefined : Math.max(M.level, 11)); knows('ilse', M.raid ? 2 : M.quick ? 0.5 : 1); hunted(w, M.raid ? book.RUN.raid : M.strike ? book.RUN.strike * (M.id === book.star() ? 2 : 1) : M.quick ? book.RUN.quick : book.RUN.story); w.res = { best }; ui.result = { w, tale: M, best, moved: w.moved, finds: w.finds }; won = 0.001; store(true); }

// One of the three at the station gets to know you better.
function knows(who, k) { const n = book.earn(prof(), who, k); if (n) hud.notice(`${book.FOLK[who].name} knows you better now: rank ${n}. A crate waits at the station.`, 7); }
// A step of the hunt for the perfect gun, whatever the run brought. See book.js.
function hunted(w, n) { const P = prof(); if (!book.chasing(P)) return; w.moved = Math.round(((w.moved ?? 0) + n) * 100) / 100; for (const { mark, it } of book.moved(P, n)) { hud.quick.got(it); hud.findUp(); sound.ui('raise'); rumble(0.6, 0.9, 380); if (mark === 2) { hud.say(it.name, 'Thirty runs. There is no better one', true); knows('quill', 4); } else hud.notice(`${GUNS[it.base].name}: ${book.MARK[mark]}`, 7); w.finds?.includes(it) || w.finds?.push(it); } store(true); }

// The last tether broke: they pull you out, with everything you found.
function lost(w) { w.ended = 1; fights.drop(); const P = prof(), R = w.run, had = P.first.deep ?? 0; P.run = null; P.deep = Math.max(P.deep ?? 0, R.depth); P.first.deep = P.deep; P.kills += w.score.kills; store(true); talk.stop(); talk.say(['f_lost1', 'f_lost2', 'f_lost3'][R.depth % 3], 1); ui.result = { w, fall: R, best: R.depth > had, moved: w.moved, finds: R.finds }; falling = { w, t: 2.6 }; }
// Counted here and not by a clock, so that a pause in between only makes it wait.
let falling = null; function fallen(dt) { if (falling.w !== game.w) { falling = null; return; } if ((falling.t -= dt) > 0) return; falling = null; sweep(); stop(); talk.paused = false; ui.go('end'); }

// --- Smoothness test: a computer player fights while the frames are counted ---
async function test() { part(); const from = ui.stack.slice(); await travel('crown'); ui.close(); void from; const w = game.fresh({ danger: 1, rule: 'easy', seed: 3, first: { supply: 1 }, worn: prof().worn, twist: 'pack' }); w.ended = 1; pace.back(); bench = { w, bot: new Bot(w, 0.8), t: 0, n: [], from: ui.stack, last: [0, 0] }; mode = 'bench'; hud.start(w); hudE.classList.add('on'); const p = w.p; p.x = 2; p.z = -28; p.y = game.land.floor(p.x, p.z); game.view.fade = 0.4; hud.notice('Smoothness test', 0); }
function tested() { const N = bench.n.slice(40), L = N.map((x, i) => (x + N[i ? i - 1 : 1]) / 2).sort((a, b) => a - b), avg = L.reduce((a, b) => a + b, 0) / L.length, low = L[Math.floor(L.length * 0.99)] ?? avg, f = Math.round(1000 / avg), s = Math.round(1000 / low); bench = null; hud.notice(''); const Lv = game.view.level, i = LEVELS.indexOf(Lv), goal = pace.gives(S.limit), good = f >= goal * 0.93; home(); ui.tell(`${f} pictures per second`, `The slowest moments ran at ${s}. Quality was ${Lv}, the limit is ${S.limit}${goal < S.limit ? `, which this screen shows as an even ${goal}` : ''}. ${good ? (i < 2 ? 'Smooth. You can try a higher quality.' : 'Smooth. Nothing to change.') : i > 0 ? `Quality ${LEVELS[i - 1]} would run smoother.` : 'A lower frame limit will feel steadier.'}`, 'Settings', () => { ui.tab = 'Picture'; ui.go('title'); ui.go('set', true); }); }

// Auto quality. Fewer lines only when the graphics chip is what makes pictures late, never because a limiter holds them back, and the lines come back when there is room. A level lower only when the fewest lines are still too many.
function watch(real) {
  if (!pace.sure) { seen = { gaps: [], t: 0 }; return; } seen.gaps.push(real); if ((seen.t += real) < 0.8) return; const gaps = seen.gaps, v = game.view; seen = { gaps: [], t: 0 }; if (S.quality !== 'auto' || document.hidden || gaps.length < 8) return;
  const full = v.lines(), px = Math.round(full * v.scaleK), min = Math.round(full * 0.7), chip = gauge.ms, want = pace.goal(S.limit), top = chip ? Math.max(full, Math.min(v.most(), Math.round(full * 1.25))) : full, n = sharp.look({ gaps, chip, want, px, min, top, full, work, now: performance.now() }), i = LEVELS.indexOf(v.level);
  if (n !== px) { v.scaleK = n / full; size(); gauge.clear(); room = 0; return; }
  if (px <= min && sharp.slow >= 3 && i > 0) lower = LEVELS[i - 1]; if (lower && (++owing > 25 || !game.w.foes.some((f) => !f.dead && !f.idle))) { tier(lower); return; }
  room = chip && px >= full && chip < want * 450 ? room + 1 : 0;
}
// Another level means new light and shadow for everything, and the first picture of it takes long. So never in the middle of a fight if it can wait: after it, on the next page, or between two missions.
let lower = null, owing = 0; function tier(l) { lower = null; owing = 0; save.auto = l === BEST ? undefined : l; store(); room = 0; sharp.reset(); gauge.clear(); game.view.scaleK = 1; game.view.setLevel(l); size(); }
// Between two missions, where nobody sees it: half a minute with plenty of room earns the lost level back.
function refit() { const i = LEVELS.indexOf(game.view.level); if (S.quality !== 'auto') return false; if (lower) { tier(lower); return true; } if (room > 40 && i < LEVELS.indexOf(BEST)) { tier(LEVELS[i + 1]); return true; } return false; }

function frame(t) {
  requestAnimationFrame(frame); if (held) return; const draws = mode === 'play' || mode === 'ready' || mode === 'bench' || mode === 'plunge' || (mode === 'title' && ui.now !== 'set') || ui.now === 'gear';
  if (!pace.wants(t, S.limit, { draws, busy: Math.max(gauge.ms, work), known: gauge.ms > 0 })) { if (mode === 'play') poll(true); return; } const w0 = performance.now(), real = last ? (t - last) / 1000 : 1 / 60, even = pace.even(real), dt = Math.min(0.05, even); last = t; if (mode === 'load') { sound.update(dt, null); return; } poll(); step(dt, real * 1000, Math.min(0.1, even)); work = performance.now() - w0;
}
// go: how far the world moves on. Down to ten pictures a second it keeps its speed; what only looks nice moves less then.
function step(dt, ms = dt * 1000, go = dt) {
  const w = game.w; if (S.fps && ms < 1000) { fpsT += ms; if (++fpsN >= 30) { fps.textContent = Math.round(1000 * fpsN / fpsT); fpsT = fpsN = 0; } } else if (!S.fps && fps.textContent) fps.textContent = '';
  if (mode === 'play') {
    const I = input.read(dt, w); if (mode !== 'play') return; if (w.eyed) { if (input.dev === 'touch') { if (hud.choose(dt, I.wear)) { I.take = true; input.wearing = false; } I.wear = false; } else if (I.reload) { I.take = true; I.reload = false; } } equipping(dt, I.wear); input.ease(w.p, I); w.speaker = talk.now && LINES[talk.now][0]; game.step(go, I); if (mode !== 'play') return; if (falling) { fallen(dt); if (mode !== 'play') return; } if (ms < 200) watch(ms / 1000); gauge.start(); game.show(dt, [input.dx, input.dy]); gauge.stop(); hud.update(dt, w, input); sound.update(dt, w); talk.update(dt); keepUp(dt, w);
    if (won) { const c = w.chests.find((q) => q.kind === 'crown' || (w.zone && ['story', 'raid', 'strike', 'quick'].includes(q.kind))); if (c?.open) { won += dt; if (won > 3.4) w.call(); if (won > 4.6 && !w.drops.length && !w.tables.length && !c.give?.length && (!talk.busy || won > 26)) { won = 0; w.ended = 1; fights.drop(); stop(); talk.stop(); ui.go('end'); } } }
  } else if (mode === 'ready') counting(dt);
  else if (mode === 'plunge') { if (!game.away && w.over) { game.view.wide = Math.min(2.4, game.view.wide + dt * 9); game.show(dt); } sound.update(dt, null);
  } else if (mode === 'bench') {
    const b = bench, i = b.bot.input(dt); game.step(go, i); gauge.start(); game.show(dt, [i.yaw - b.last[0], i.pitch - b.last[1]]); gauge.stop(); hud.update(dt, w, input); b.last = [i.yaw, i.pitch]; w.p.hp = w.p.maxHp; if (ms < 1000) b.n.push(ms); b.t += dt; if (b.t > 15) tested();
  } else {
    ui.pads(dt); sound.update(dt, null); talk.update(dt); if (ui.now === 'gear' && shelf?.rect) shelf.draw(dt, app.colour);
    else if (mode === 'title' && (ui.stack[0] === 'title' && !['set', 'guide', 'news'].includes(ui.now))) { if ((idle = (idle + 1) % 9) === 0) shelf.warm([...Object.values(prof().worn), ...prof().bag].filter(Boolean)); for (const f of w.foes) { f.age += dt; f.set(); } game.view.camera(w, 0); game.view.update(dt, w, [0, 0]); game.view.paint(undefined, false); } else if (dirty) { dirty = false; if (mode === 'pause') game.show(0); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.hush(true); } else sound.hush(false); }); addEventListener('blur', () => { if (input.dev !== 'touch') pause(); }); addEventListener('pagehide', () => { if (mode === 'play') hold(); });
addEventListener('pointerdown', () => sound.wake(), true); addEventListener('keydown', () => sound.wake(), true); addEventListener('pointerup', () => sound.wake(), true); addEventListener('padpress', hear); // on a phone only letting go counts as permission
// Some browsers do not take a controller button as permission for sound. Then say what does.
let asked = false; function hear() { sound.wake(); if (!asked && !window.deck) setTimeout(() => { if (asked || sound.held || sound.ctx?.state !== 'suspended') return; asked = true; hud.notice('Tap the screen or press a key once for sound', 8); sound.ctx.addEventListener('statechange', () => hud.notice(''), { once: true }); }, 800); }
if (window.deck) { window.deck.onAwake?.(() => sound.again()); navigator.mediaDevices?.addEventListener?.('devicechange', () => sound.again()); }
watchUpdates(() => { if (ui.now === 'title' || ui.now === 'pause') ui.draw(); news(); });
function news() { if (upd.ready) hud.notice(`Version ${upd.v} is ready in the menu`, 9); }

(async () => {
  // The Steam Deck file may make sound from the start. A browser has to wait for the first press.
  if (window.deck) sound.wake();
  ui.loading(0.05); ui.go('load'); requestAnimationFrame(frame); document.fonts?.load?.("700 20px 'Saira Extra Condensed'"); device(); const V = game.view; V.fov = S.fov; V.bright = S.bright; V.shakeK = S.shake;
  await game.load('/data/', (k, text) => ui.loading(k, text), prof().runs ? 'station' : 'tide'); ui.loading(0.85, 'Your gear'); shelf = await Shelf.load('/data/', V); V.stage.models = shelf; await sound.load((k) => ui.loading(0.85 + k * 0.13, 'The sounds')); size(); ui.loading(1); home(); ui.greet(); setTimeout(() => gather(() => mode === 'play'), 6000);
  // For tests and pictures: the page can be driven from outside, one step at a time.
  window.bm = { hold, carry, fights, book, plunge, fall, begin, game, ui, hud, talk, go, Zone, input, save, sound, app, clock, step, pace, sharp, gauge, set hold(v) { held = !!v; }, get mode() { return mode; } }; window.ready = 1;
})().catch((e) => { console.error(e); ui.loading(1, `Something went wrong: ${e.message}. ${AGAIN}`); });
if ('serviceWorker' in navigator && import.meta.env.PROD && !window.deck) navigator.serviceWorker.register('/sw.js').catch(() => {});
