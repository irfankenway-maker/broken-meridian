// What is remembered between visits: settings, and two separate sets of progress, one for the climb and one for Free Play.
import { START, GUNS, roll, seen, number } from './sim/arms.js'; import { level } from './gear.js';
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
export function upgrade(q) { const B = BASE(); return { ...B, ...q, set: { ...B.set, ...q.set }, climb: owned({ ...B.climb, ...q.climb }, q.climb), free: owned(gifted({ ...B.free, ...q.free }, B.free), q.free), tips: { ...q.tips }, mode: q.mode === 'free' ? 'free' : 'climb' }; }
let q = {}; try { q = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') || {}; } catch { q = {}; }
export const save = upgrade(q), prof = () => save[save.mode];
// New finds must never get the number of an old one.
export const relist = () => { for (const P of [save.climb, save.free]) for (const it of [...P.bag, ...Object.values(P.worn)]) if (it) seen(it.id); for (const P of [save.climb, save.free]) for (const it of P.bag) if (!it.id) it.id = number(); };
relist();
let t = 0; const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
export const store = (now) => { clearTimeout(t); if (now) write(); else t = setTimeout(write, 250); }; globalThis.addEventListener?.('pagehide', write);
// Clears both sets of progress and the hints. Settings stay.
export function wipe() { const B = BASE(); save.climb = B.climb; save.free = B.free; save.tips = {}; save.mode = 'climb'; write(); }
