// What you own: wearing, breaking down and raising finds. No screens here, so that it can be tested.
import { scrap, power, GUNS, rate, shown, BARE } from './sim/arms.js';
import { TWISTS } from './sim/world.js';
import { dice } from './rng.js';

export const FULL = 60; // finds the bag can hold
// The place a find goes to when you wear it. A gun replaces the same kind of gun, or else the weaker of the two.
export const slotFor = (it, worn) => (it.slot !== 'gun' ? it.slot : worn.a.base === it.base && worn.b.base !== it.base ? 'a' : worn.b.base === it.base && worn.a.base !== it.base ? 'b' : rate(worn.a) <= rate(worn.b) ? 'a' : 'b');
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
// Puts a find in the bag. A full bag breaks down its poorest find first.
export function keep(P, it) { it.fresh = 1; P.bag.push(it); let gone = 0; while (P.bag.length > FULL) { const w = P.bag.filter((q) => q !== it && q.r < 4).reduce((a, b) => (!a || b.r < a.r || (b.r === a.r && rate(b) < rate(a)) ? b : a), null); if (!w) break; breakUp(P, w); gone++; } return gone; }
// The rule that makes one run differ from the next, known before you start it.
export const twistOf = (P, danger) => (danger < 2 ? null : dice(P.seed * 131 + danger * 17).pick(Object.keys(TWISTS)));
export const wanted = (danger) => 10 + (danger - 1) * 4; // the power a danger level is made for
export { power, GUNS, rate, shown };
