// Three small goals a day. Each one you finish leaves a crate at Tether Station, all three together a better one. A day you miss costs you nothing.
import { dice } from './rng.js';
import { GUNS } from './sim/arms.js'; import { rank } from './book.js';
const owns = (...b) => (P) => [...P.bag, ...Object.values(P.worn)].some((i) => i && b.includes(i.base)), by = (...b) => (s) => s.t === 'shatter' && b.includes(s.src);
// name: group, how many, the words, what counts, who can do it.
export const GOALS = {
  many: ['fight', 40, 'Break 40 enemies', (s) => s.t === 'shatter'], light: ['fight', 20, 'Finish 20 enemies with a hit on the light', (s) => s.t === 'shatter' && s.clean], row: ['fight', 5, 'Break three in a row, five times', (s) => s.t === 'shatter' && s.combo === 3],
  warden: ['fight', 4, 'Break 4 Wardens', (s) => s.t === 'shatter' && s.foe.kind === 'warden'], lancer: ['fight', 5, 'Break 5 Lancers', (s) => s.t === 'shatter' && s.foe.kind === 'lancer'],
  auto: ['way', 20, 'Break 20 enemies with an automatic rifle or a quick gun', by('tern', 'magpie', 'echo', 'debt', 'swift', 'finch', 'coot', 'dipper', 'kestrel', 'prime', 'twins'), owns('tern', 'magpie', 'echo', 'swift', 'finch', 'coot', 'dipper', 'kestrel', 'prime', 'twins')], skip: ['way', 6, 'Break 6 enemies with your melee', by('blade', 'ram', 'push', 'jab')], still: ['way', 2, 'Use your super twice', (s) => s.t === 'super'],
  shotgun: ['way', 10, 'Break 10 enemies with a shotgun', by('grebe', 'loud', 'shards', 'shrike', 'rook', 'ibis'), owns('grebe', 'loud', 'shrike', 'rook', 'ibis')], cannon: ['way', 10, 'Break 10 enemies with a hand cannon', by('bittern'), owns('bittern')], long: ['way', 8, 'Break 8 enemies with a marksman rifle', by('heron', 'raven'), owns('heron', 'raven')], heavy: ['way', 8, 'Break 8 enemies with a heavy gun', by(...Object.keys(GUNS).filter((b) => GUNS[b].heavy)), (P) => !!P.worn.h], slow: ['way', 6, 'Break 6 enemies with your grenade', by('fork', 'fire', 'well')], laser: ['way', 15, 'Break 15 enemies with a laser', by('kestrel', 'prime', 'dipper', 'ibis', 'dawn', 'burn'), owns('kestrel', 'prime', 'dipper', 'ibis')],
  event: ['place', 3, 'Finish 3 events in the harbour or the jungle', (s) => s.t === 'jobDone' && s.job.kind !== 'story' && s.job.kind !== 'fall'], crate: ['place', 6, 'Open 6 crates', (s, w) => s.t === 'open' && !w.home], crown: ['place', 1, 'Win the climb to the Crown', (s, w) => s.t === 'won' && !w.tale], find: ['place', 3, 'Find 3 things that are Rare or better', (s, w) => s.t === 'got' && s.item.r > 1 && !w.home],
};
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// The goals of today. A new day brings new ones, never one from the day before. A clock that was set back a little changes nothing.
const same = (P, day) => P.day && (P.day.d === day || (P.day.d > day && Date.parse(P.day.d) - Date.parse(day) < 2.5 * 864e5));
export function today(P, day = dayOf()) {
  if (!same(P, day)) { const old = P.day?.L ?? []; const r = dice([...day].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1e9, 7)); P.day = { d: day, L: ['fight', 'way', 'place'].map((g) => r.pick(Object.keys(GOALS).filter((k) => GOALS[k][0] === g && !old.includes(k) && (GOALS[k][4]?.(P) ?? true)))), n: [0, 0, 0] }; }
  return P.day.L.map((k, i) => ({ k, text: GOALS[k][2], n: Math.min(P.day.n[i], GOALS[k][1]), of: GOALS[k][1], done: P.day.n[i] >= GOALS[k][1] }));
}
// Counts what just happened. Returns the goals that were finished by it.
export function count(P, s, w, day = dayOf()) {
  if (!same(P, day)) today(P, day); const D = P.day, out = [];
  D.L.forEach((k, i) => { const [, of, text, is] = GOALS[k]; if (D.n[i] >= of || !is(s, w)) return; if (++D.n[i] >= of) { P.gifts = (P.gifts ?? 0) + 1; out.push(text); } });
  if (out.length && D.n.every((n, i) => n >= GOALS[D.L[i]][1])) { P.grand = (P.grand ?? 0) + 1; out.all = true; } return out;
}
// What stands at Tether Station for you: Bo's present once you have been out, then a crate for every rank and every goal.
export const waiting = (P) => [...(!P.first.bo && P.story.length ? ['bo'] : []), ...Array(Math.min(P.grand ?? 0, 2)).fill('day'), ...Array(Math.min(P.marks ?? 0, 2)).fill('rank'), ...Array(Math.min(P.gifts ?? 0, 4)).fill('goal')].slice(0, 5);
export function opened(P, kind) { if (kind === 'bo') P.first.bo = 1; else if (kind === 'day') P.grand = Math.max(0, (P.grand ?? 0) - 1); else if (kind === 'goal') P.gifts = Math.max(0, (P.gifts ?? 0) - 1); else if (kind === 'rank') P.marks = Math.max(0, (P.marks ?? 0) - 1); else return 0; const g = { bo: 0, goal: 20 + rank(P, 'ilse').n * 4, day: 45, rank: 40 }[kind]; P.glass += g; return g; }
