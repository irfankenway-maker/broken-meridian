// What you own: wearing, breaking down and improving finds, and your own power. No screens here, so that it can be tested.
import { scrap, power, roll, gain, GUNS, SINGULAR, rate, shown } from './sim/arms.js';
import { TWISTS } from './sim/world.js';
import { dice, clamp } from './rng.js';

export const FULL = 60; // finds the bag can hold
export const all = (P) => [...P.bag, ...Object.values(P.worn)].filter(Boolean);
// Power belongs to you. Everything you own always has yours, so nothing you like ever gets too weak to use.
export function level(P) { for (const it of all(P)) it.power = P.power; return P.power; }
// Every run makes you stronger, whatever it brought. weight: 1 for a short run, more for a strike or the raid. Returns how much.
// to: the power it was made for, when that is not what the danger says (a mission of the story).
export function grow(P, danger, weight = 1, to = wanted(danger)) { const was = P.power, n = gain(was, to, weight); P.power = Math.round((was + n) * 100) / 100; level(P); return P.power - was; }
// The place a find goes to when you wear it. A gun replaces the same kind of gun, or else the weaker of the two.
export const slotFor = (it, worn) => (it.slot !== 'gun' ? it.slot : GUNS[it.base].heavy ? 'h' : worn.a.base === it.base && worn.b.base !== it.base ? 'a' : worn.b.base === it.base && worn.a.base !== it.base ? 'b' : worn.a.fav && !worn.b.fav ? 'b' : worn.b.fav && !worn.a.fav ? 'a' : rate(worn.a) <= rate(worn.b) ? 'a' : 'b');
// How much better a find is than what it would replace, in power.
export const versus = (it, worn, slot = slotFor(it, worn)) => { const old = worn[slot]; return rate(it) - (old ? rate(old) : Math.round(worn.a.power) - 1); };
export function wear(P, it, slot = slotFor(it, P.worn)) { const was = P.worn[slot], k = P.bag.indexOf(it); if (k < 0 || was === it) return false; P.bag.splice(k, 1); if (was) P.bag.push(was); P.worn[slot] = it; delete it.fresh; return true; }
export { wear as takeOn };
// The other way round: what you just put on goes back into the bag, and what was there before comes back. was: null when the place was empty.
export function takeBack(P, slot, was) { const it = P.worn[slot], k = was ? P.bag.indexOf(was) : -1; if (!it || (was && k < 0)) return false; if (was) P.bag.splice(k, 1); P.worn[slot] = was ?? null; P.bag.push(it); return true; }
// Locked finds stay: nothing breaks them, and the quick button never takes them off.
export const lock = (P, it) => { if (it.fav) delete it.fav; else it.fav = 1; return !!it.fav; };
// Your favourites can never be broken, not by hand and not by a full bag.
export function breakUp(P, it) { const k = P.bag.indexOf(it); if (k < 0 || it.fav) return 0; P.bag.splice(k, 1); const n = scrap(it); P.glass += n; return n; }
// Finds that are weaker than what you wear and not rare enough to miss.
export const weaker = (P) => P.bag.filter((it) => !it.fav && !it.perfect && it.r < 3 && versus(it, P.worn) <= 0);
// Glass makes anything Rare or better stronger, five times. Each step counts like one power.
export const STEPS = [20, 30, 45, 65, 90], price = (it) => STEPS[it.up ?? 0];
export const improves = (it) => it.r > 1 && (it.up ?? 0) < STEPS.length;
export function raise(P, it) { if (!improves(it) || P.glass < price(it)) return false; P.glass -= price(it); it.up = (it.up ?? 0) + 1; return true; }
// Bo's bench: glass turned into the gun you ask for. It comes out Rare or better.
export const MAKES = ['tern', 'magpie', 'bittern', 'grebe', 'heron', 'swift', 'wren', 'finch', 'coot', 'rook', 'kestrel', 'dipper', 'ibis', 'raven', 'skua', 'gannet'], COST = 60;
// odds: how often it is Prime, see `prime` in book.js.
export function make(P, base, r = Math.random, odds = 0.22) { if (!MAKES.includes(base) || P.glass < COST) return null; P.glass -= COST; const D = dice(Math.floor(r() * 1e9)), it = roll(D, { power: P.power, base, rar: D() < odds ? 3 : 2 }); keep(P, it); return it; }
// A second one of a gun there is only one of does not lie around: it goes into the first and makes it a step better.
export function twin(P, it) { return it.r === 4 && all(P).find((o) => o !== it && o.r === 4 && o.base === it.base); }
// Plain finds that are no better than what you wear become glass by themselves. A gun you have never held is always worth a look.
export const melts = (P, it) => it.r === 0 || (it.r === 1 && versus(it, P.worn) <= 0 && !(it.slot === 'gun' && !P.guns?.[it.base]));
export const seenGun = (P, base) => ((P.guns ??= {})[base] ??= { n: 0 });
// Puts a find in the bag. Returns what became of it: { twin } went into the one you have, { glass } became glass, { gone } finds had to make room for it.
// The same find twice: after a crash it can still lie on the ground of a fight you go back to, though it is in your bag.
export const has = (P, it) => !!it.id && all(P).some((i) => i.id === it.id);
export function keep(P, it) { if (has(P, it)) return { had: 1 }; it.power = P.power; const was = twin(P, it); if (was) { if ((was.up ?? 0) < STEPS.length) { was.up = (was.up ?? 0) + 1; return { twin: was, up: 1 }; } P.glass += scrap(it); return { twin: was, glass: scrap(it) }; } if (melts(P, it)) { if (it.slot === 'gun') seenGun(P, it.base); P.glass += scrap(it); return { glass: scrap(it) }; } if (it.slot === 'gun') seenGun(P, it.base); it.fresh = 1; P.bag.push(it); let gone = 0; while (P.bag.length > FULL) { const w = P.bag.filter((q) => q !== it && q.r < 4 && !q.fav && !q.perfect).reduce((a, b) => (!a || b.r < a.r || (b.r === a.r && rate(b) < rate(a)) ? b : a), null); if (!w) break; breakUp(P, w); gone++; } return { gone }; }
// The rule that makes one run differ from the next, known before you start it.
export const twistOf = (P, danger) => (danger < 2 ? null : dice(P.seed * 131 + danger * 17).pick(Object.keys(TWISTS)));
export const wanted = (danger) => 10 + (danger - 1) * 4; // the power a danger level is made for
export { power, GUNS, SINGULAR, rate, shown, clamp };
