// What is remembered between visits: settings, and two separate sets of progress, one for the climb and one for Free Play.
import { START, GUNS, ARMOUR, PERKS, roll, seen, number } from './sim/arms.js'; import { level } from './gear.js';
import { dice } from './rng.js';
const KEY = 'broken-meridian';
const fresh = (free = false) => {
  const k = START();
  // Free Play starts with one of everything.
  if (free) { const r = dice(8); k.bag = Object.keys(GUNS).filter((base) => base !== 'tern' && base !== 'bittern').map((base) => roll(r, { power: 12, base, rar: 2 })).concat(['helm', 'arms', 'chest', 'legs'].map((slot) => roll(r, { power: 12, slot, rar: 2 }))); }
  return { ...k, power: free ? 12 : 10, cls: 'strider', ways: {}, used: {}, guns: { tern: { n: 0 }, bittern: { n: 0 } }, chase: null, first: free ? { supply: 1, echo: 1, loud: 1, rain: 1, bo: 1 } : {}, danger: 1, top: 1, runs: 0, wins: 0, best: {}, kills: 0, story: [], moments: [], events: 0, seed: Math.floor(Math.random() * 1e6), marked: {}, deep: 0, run: null, strikes: {}, rank: {}, marks: 0, shop: null, star: 0 };
};
const BASE = () => ({
  set: { rule: 'normal', quality: 'auto', limit: 60, bright: 1, fov: 62, vol: 0.8, mus: 0.6, say: 1, look: 1, aim: 1, help: 1, invert: false, crouch: 'tap', aimHold: true, fireAims: true, autorun: false, buzz: true, numbers: true, shake: 1, fps: false, squad: 0, others: true, pad: null, sticks: false, thumbs: {}, lefty: false, keys: null },
  mode: 'climb', climb: fresh(), free: fresh(true), tips: {}, uid: 1,
});
// Free Play owns one of everything, so what an update brings goes into an old bag as well.
const gifted = (P, B) => { for (const it of B.bag) if (it.slot === 'gun' && GUNS[it.base].since && !P.first?.[it.base + '+'] && P !== B) { (P.first ??= {})[it.base + '+'] = 1; if (![...P.bag, ...Object.values(P.worn)].some((o) => o?.base === it.base)) P.bag = [...P.bag, { ...it, id: 0 }]; } return P; };
// Before 0.7.0 every gun had a power of its own. Now it is yours: you start with that of the better one in your hands, and everything you own follows.
const owned = (P, old) => { if (old && old.power === undefined && old.worn) P.power = Math.max(10, old.worn.a?.power ?? 10, old.worn.b?.power ?? 10); if (old && !old.guns) for (const it of [...P.bag, ...Object.values(P.worn)]) if (it?.slot === 'gun') P.guns[it.base] ??= { n: 0 }; level(P); return P; };
// A save that was cut off half way: what can be read stays, what cannot is left out, so that the game always opens.
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export const whole = (it) => plain(it) && (it.slot === 'gun' ? !!GUNS[it.base] : !!ARMOUR[it.slot]) && Array.isArray(it.st) && it.st.length >= (it.slot === 'gun' ? 6 : 4) && it.st.every(Number.isFinite) && Array.isArray(it.perks) && it.perks.every((k) => PERKS[k]) && Number.isFinite(it.power) && [0, 1, 2, 3, 4].includes(it.r);
const alike = (v, d) => (typeof d === 'number' ? Number.isFinite(v) : Array.isArray(d) ? Array.isArray(v) : plain(d) ? plain(v) : d === null || typeof v === typeof d);
function mend(P, D) {
  for (const k in D) if (!alike(P[k], D[k])) P[k] = D[k]; P.bag = P.bag.filter(whole); const W = { ...P.worn }; for (const k in W) if (W[k] && !whole(W[k])) W[k] = null; const spare = (n) => { const i = P.bag.findIndex((q) => q.slot === 'gun' && !GUNS[q.base].heavy); return i >= 0 ? P.bag.splice(i, 1)[0] : { ...START().worn[n], id: 0 }; }; W.a ??= spare('a'); W.b ??= spare('b'); P.worn = W;
  for (const b in P.guns) if (!GUNS[b] || !plain(P.guns[b])) delete P.guns[b]; else if (!Number.isFinite(P.guns[b].n)) P.guns[b].n = 0; if (P.chase && !P.guns[P.chase]) P.chase = null; if (P.shop && !(Array.isArray(P.shop.L) && P.shop.L.every((q) => q === null || whole(q)))) P.shop = null;
  if (P.run && !(plain(P.run) && Number.isFinite(P.run.seed) && Number.isFinite(P.run.depth) && P.run.tethers > 0 && plain(P.run.way))) P.run = null; if (P.run) P.run.finds = (P.run.finds ?? []).filter(whole); P.story = P.story.filter((s) => typeof s === 'string'); return P;
}
export function upgrade(q) { const B = BASE(); return { ...B, ...q, set: mendSet({ ...B.set, ...q.set }, B.set), climb: owned(mend({ ...B.climb, ...q.climb }, B.climb), q.climb), free: owned(gifted(mend({ ...B.free, ...q.free }, B.free), B.free), q.free), tips: { ...q.tips }, mode: q.mode === 'free' ? 'free' : 'climb' }; }
const mendSet = (S, D) => { for (const k in D) if (k !== 'quality' && !alike(S[k], D[k])) S[k] = D[k]; return S; };
// The save as it was the last time the game opened well is kept beside it, for the day the newest one cannot be read.
const read = (key) => { try { const t = globalThis.localStorage?.getItem(key); if (!t) return null; const o = JSON.parse(t); return plain(o) ? [upgrade(o), t] : null; } catch { return null; } };
const now1 = read(KEY), first = now1 ?? read(`${KEY}-good`); if (now1) try { localStorage.setItem(`${KEY}-good`, now1[1]); } catch { /* no room for a second one */ }
export const save = first?.[0] ?? upgrade({}), prof = () => save[save.mode];
// New finds must never get the number of an old one.
// Every find has a number of its own. New ones start above everything there is: your bag, what Quill has for sale, the gun you hunt, and what still lies in a fight you left. The clock makes sure of the last one.
const START0 = Date.UTC(2026, 0, 1); export const relist = () => { seen(Math.max(0, Math.floor((Date.now() - START0) / 1000))); const all = [save.climb, save.free].flatMap((P) => [...P.bag, ...Object.values(P.worn), ...(P.shop?.L ?? []), ...(P.run?.finds ?? [])].filter(Boolean)), had = new Set(); for (const it of all) if (it.id) seen(it.id); for (const P of [save.climb, save.free]) for (const g of Object.values(P.guns)) if (g.id) seen(g.id); for (const P of [save.climb, save.free]) { had.clear(); for (const it of [...Object.values(P.worn), ...P.bag]) if (it) { if (!it.id || had.has(it.id)) it.id = number(); had.add(it.id); } } };
relist();
let t = 0; const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
export const store = (now) => { clearTimeout(t); if (now) write(); else t = setTimeout(write, 250); }; globalThis.addEventListener?.('pagehide', write);
// Clears both sets of progress and the hints, in the spare copy too. Settings stay.
export function wipe() { const B = BASE(); save.climb = B.climb; save.free = B.free; save.tips = {}; save.mode = 'climb'; write(); try { localStorage.setItem(`${KEY}-good`, JSON.stringify(save)); } catch { /* no room, or no storage */ } }
