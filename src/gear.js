// What you own: wearing, breaking down and raising finds. No screens here, so that it can be tested.
import { scrap, power, roll, GUNS, SINGULAR, rate, shown, BARE } from './sim/arms.js';
import { TWISTS } from './sim/world.js';
import { dice } from './rng.js';

export const FULL = 60; // finds the bag can hold
// The place a find goes to when you wear it. A gun replaces the same kind of gun, or else the weaker of the two.
export const slotFor = (it, worn) => (it.slot !== 'gun' ? it.slot : GUNS[it.base].heavy ? 'h' : worn.a.base === it.base && worn.b.base !== it.base ? 'a' : worn.b.base === it.base && worn.a.base !== it.base ? 'b' : rate(worn.a) <= rate(worn.b) ? 'a' : 'b');
// How much better a find is than what it would replace, in power.
export const versus = (it, worn) => { const old = worn[slotFor(it, worn)]; return rate(it) - (old ? rate(old) : BARE); };
export function wear(P, it, slot = slotFor(it, P.worn)) { const was = P.worn[slot], k = P.bag.indexOf(it); if (k < 0 || was === it) return false; P.bag.splice(k, 1); if (was) P.bag.push(was); P.worn[slot] = it; delete it.fresh; return true; }
export function breakUp(P, it) { const k = P.bag.indexOf(it); if (k < 0) return 0; P.bag.splice(k, 1); const n = scrap(it); P.glass += n; return n; }
// Finds that are weaker than what you wear and not rare enough to miss.
export const weaker = (P) => P.bag.filter((it) => it.r < 3 && versus(it, P.worn) <= 0 && !(it.slot === 'gun' && !Object.values(P.worn).concat(P.bag).some((o) => o && o !== it && o.base === it.base)));
// Only the rarest guns can be raised, with the glass that others were broken into. Not past what the danger levels you have reached can throw at you.
export const cap = (P) => 10 + P.top * 4;
export const price = (it) => Math.round(15 + (it.power - 10) * 0.5);
export function raise(P, it) { if (it.r !== 4 || it.power >= cap(P) || P.glass < price(it)) return false; P.glass -= price(it); it.power++; return true; }
// Bo's bench: glass turned into the gun you ask for. It comes out Rare or better, at the strength of what you wear.
export const MAKES = ['tern', 'magpie', 'bittern', 'grebe', 'heron', 'skua', 'gannet'], COST = 60;
export function make(P, base, r = Math.random) { if (!MAKES.includes(base) || P.glass < COST) return null; P.glass -= COST; const D = dice(Math.floor(r() * 1e9)), it = roll(D, { power: Math.min(cap(P) + 2, power(P.worn) + D.range(0.5, 2.5)), base, rar: D() < 0.22 ? 3 : 2 }); keep(P, it); return it; }
// Puts a find in the bag. A full bag breaks down its poorest find first.
// A second one of a gun there is only one of does not lie around: it goes into the first, which grows by two.
export function twin(P, it) { return it.r === 4 && [...P.bag, ...Object.values(P.worn)].find((o) => o && o !== it && o.r === 4 && o.base === it.base); }
export function keep(P, it) { const was = twin(P, it); if (was) { const most = cap(P) + 2; if (was.power >= most) P.glass += scrap(it); else was.power = Math.min(most, Math.max(was.power, it.power) + 2); return 0; } it.fresh = 1; P.bag.push(it); let gone = 0; while (P.bag.length > FULL) { const w = P.bag.filter((q) => q !== it && q.r < 4).reduce((a, b) => (!a || b.r < a.r || (b.r === a.r && rate(b) < rate(a)) ? b : a), null); if (!w) break; breakUp(P, w); gone++; } return gone; }
// The rule that makes one run differ from the next, known before you start it.
export const twistOf = (P, danger) => (danger < 2 ? null : dice(P.seed * 131 + danger * 17).pick(Object.keys(TWISTS)));
export const wanted = (danger) => 10 + (danger - 1) * 4; // the power a danger level is made for
export { power, GUNS, SINGULAR, rate, shown };
