// The long way: the collection book, the chase for a perfect gun, the three people at the station who get to know you, what Quill sells, and the strike of the week. No screens here, so that it can be tested.
import { GUNS, SINGULAR, HEAVY, HOMED, fits, roll, MAKERS } from './sim/arms.js';
import { STRIKES } from './sim/strikes.js';
import { keep, all, seenGun } from './gear.js';
import { dayOf } from './goals.js';
import { dice, clamp } from './rng.js';

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1e9, 7);
// --- The collection book ---
const HOME = Object.fromEntries(STRIKES.flatMap((s) => (s.guns ?? []).map((b) => [b, s])));
// The order of the pages: ordinary guns, those with a home, heavy ones, and the ones there is only one of.
export const BOOK = [...Object.keys(GUNS).filter((b) => !GUNS[b].own && !GUNS[b].heavy && !HOMED.includes(b)), ...HOMED, ...HEAVY, ...SINGULAR];
export const home = (base) => HOME[base]?.id ?? null;
export function whereIs(base) {
  if (HOME[base]) return `Its home is the strike ${HOME[base].name}.`; if (base === 'echo') return 'In the crate after the fourth fight on the way up the Crown, for certain.';
  if (GUNS[base].own) return 'With luck in the last crate of a strike, the raid, the Crown or the Long Fall. Every crate without one makes the next likelier.'; if (GUNS[base].heavy) return 'Seldom, from bosses and big crates. Bo can make one.'; return 'From bosses, big enemies and crates, wherever you go.';
}
export const known = (P, base) => !!P.guns?.[base], found = (P) => BOOK.filter((b) => known(P, b)).length;

// --- The chase ---
// You name the gun and the two perks you want. Every run moves the bar, whatever it brought: at 10 the gun comes to you with the first perk, at 20 with both, at 30 it is perfect. The bar belongs to the gun, so changing your mind loses nothing.
export const LONG = 30, MARKS = [10, 20, 30];
export const RUN = { crown: 1, quick: 1, story: 1.5, strike: 2, raid: 5, event: 0.25, floor: 0.4, deep: 1, drop: 1 };
export const chasing = (P) => { const g = P.chase && P.guns?.[P.chase]; return g?.want ? { base: P.chase, at: g.at ?? 0, want: g.want, times: g.times ?? 0 } : null; };
export const mayChase = (P, base) => known(P, base) && !GUNS[base].own;
export const perksFor = (base) => fits(base);
export function chase(P, base, want) { if (!mayChase(P, base) || want?.length !== 2 || want[0] === want[1] || want.some((k) => !fits(base).includes(k))) return false; const g = seenGun(P, base); g.want = [...want]; g.at ??= 0; P.chase = base; const it = own(P, g, base); if (it) it.perks = it.r === 2 ? [want[0]] : [...want]; return true; }
// Found again by its number, and only if it is a gun of that kind.
const own = (P, g, base) => g.id && all(P).find((i) => i.id === g.id && i.base === base && !i.perfect);
// Moves the bar. Returns what came of it: [{ mark, it }], almost always empty.
export function moved(P, n) {
  const g = P.chase && P.guns?.[P.chase]; if (!g?.want || !(n > 0)) return []; const base = P.chase, was = g.at ?? 0, out = []; g.at = Math.min(LONG, Math.round((was + n) * 100) / 100);
  MARKS.forEach((m, i) => { if (was < m && g.at >= m) out.push({ mark: i, it: better(P, g, base, i) }); }); if (g.at >= LONG) { g.at = 0; g.times = (g.times ?? 0) + 1; delete g.id; } return out;
}
// The gun of the chase takes its next step. If you broke it down in the meantime, a new one comes.
function better(P, g, base, mark) {
  let it = own(P, g, base); if (!it) { it = roll(dice(hash(base) + Math.floor(P.runs ?? 0) * 7919 + mark), { power: P.power, base, rar: 2 }); keep(P, it); g.id = it.id; }
  const lift = [12, 16, 22][mark]; it.st = GUNS[base].st.map((v, i) => Math.round(clamp(Math.max(it.st[i], v + lift), 3, 100))); it.perks = mark ? [...g.want] : [g.want[0]]; it.r = mark ? 3 : 2; it.fresh = 1;
  if (mark === 2) { it.perfect = 1; it.fav = 1; it.name = `Perfect ${GUNS[base].name}`; it.maker ??= 0; } return it;
}
export const MARK = ['The first step: better stats and the first perk', 'Both perks you wanted', 'Perfect'];

// --- The people at the station ---
// Each of them likes something. Do enough of it and their rank with you goes up: a good crate every time, and something of their own gets better.
export const FOLK = { ilse: { name: 'Ilse', likes: 'Bounties, strikes and the raid', gives: (n) => `Every bounty pays ${20 + n * 4} glass on top.` }, bo: { name: 'Bo', likes: 'Glass you spend at the bench', gives: (n) => `${Math.round(prime(n) * 100)} in 100 of the guns made to order come out Prime.` }, quill: { name: 'Quill', likes: 'New guns in the book, moments, and things you buy', gives: (n) => `${wares(n)} things on sale every day.` } };
export const prime = (n) => Math.min(0.7, 0.18 + n * 0.04), wares = (n) => Math.min(6, 3 + Math.floor(n / 2));
const need = (n) => Math.min(3 + n, 12);
export function rank(P, who) { let left = P.rank?.[who] ?? 0, n = 1; while (left >= need(n)) { left -= need(n); n++; } return { n, at: left, of: need(n) }; }
// Returns the new rank if this was enough for one, or 0.
export function earn(P, who, k) { const was = rank(P, who).n; (P.rank ??= {})[who] = Math.round(((P.rank[who] ?? 0) + k) * 100) / 100; const now = rank(P, who).n; if (now === was) return 0; P.marks = (P.marks ?? 0) + now - was; return now; }

// --- What Quill sells ---
// The same all day, new ones tomorrow. Not a thing here is ever needed.
const PRICE = [0, 20, 45, 110];
export const price = (it) => PRICE[it.r] ?? 0;
export function shop(P, day = dayOf()) {
  const n = wares(rank(P, 'quill').n), S = P.shop; if (S?.d === day && S.L.length >= n) { for (const it of S.L) if (it) it.power = P.power; return S.L; } const old = S?.d === day ? S.L : [], r = dice(hash(day) + 17 + old.length); const L = old.slice();
  while (L.length < n) { const i = L.length, k = ['helm', 'chest', 'gun', 'arms', 'legs', 'gun'][i]; L.push(roll(r, { power: P.power, rar: r() < 0.3 ? 3 : 2, slot: k })); } P.shop = { d: day, L }; return L;
}
export function buy(P, id) { const L = P.shop?.L ?? [], i = L.findIndex((q) => q && String(q.id) === String(id)), it = L[i]; if (!it || P.glass < price(it)) return null; P.glass -= price(it); L[i] = null; keep(P, it); return it; }

// --- The strike of the week ---
// Weeks begin on a Monday. It is never the only way to anything: it pays double for a while, that is all.
export const week = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7);
export const star = (d) => STRIKES[week(d) % STRIKES.length].id;
export const starWon = (P, d) => P.star === week(d);
export { MAKERS };
