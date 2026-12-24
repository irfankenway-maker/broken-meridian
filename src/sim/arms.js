// Guns, armour, what a find is worth, and what makes two finds of the same gun different.
import { clamp, lerp } from '../rng.js';
// dmg: a hit on glass. crit: times that on the ember. near and far: full damage up to near, `least` of it from far on. hip, ads: how wide it scatters, in degrees. kick: up and sideways, in degrees.
export const GUNS = {
  tern: { name: 'Tern', kind: 'Automatic rifle', auto: 1, rpm: 600, dmg: 15, crit: 1.6, mag: 34, reload: 1.55, near: 24, far: 54, least: 0.5, hip: 1.35, ads: 0.14, bloom: 0.10, kick: [0.80, 0.26], zoom: 1.4, st: [48, 55, 58, 55, 55, 55], tale: 'The first gun a salvor buys. Often the last one, too.' },
  magpie: { name: 'Magpie', kind: 'Quick gun', auto: 1, rpm: 920, dmg: 9.6, crit: 1.5, mag: 40, reload: 1.25, near: 12, far: 30, least: 0.4, hip: 1.7, ads: 0.42, bloom: 0.07, kick: [0.52, 0.32], zoom: 1.2, st: [28, 28, 46, 80, 74, 70], tale: 'Takes anything shiny. Glass is shiny.' },
  bittern: { name: 'Bittern', kind: 'Hand cannon', rpm: 165, dmg: 60, crit: 1.8, mag: 9, reload: 1.6, near: 24, far: 52, least: 0.5, hip: 1.0, ads: 0.06, bloom: 0.9, kick: [3.6, 0.60], zoom: 1.35, st: [78, 56, 34, 60, 52, 30], tale: 'Says one thing at a time, and means it.' },
  grebe: { name: 'Grebe', kind: 'Shotgun', rpm: 72, dmg: 14.5, crit: 1.25, pellets: 10, mag: 6, reload: 1.95, near: 7, far: 17, least: 0.15, hip: 3.1, ads: 2.5, bloom: 0.4, kick: [5.0, 0.80], zoom: 1.15, st: [92, 14, 26, 48, 40, 22], tale: 'For conversations that have gone on too long.' },
  heron: { name: 'Heron', kind: 'Marksman rifle', rpm: 100, dmg: 112, crit: 2.2, mag: 6, reload: 2.0, near: 90, far: 160, least: 0.7, hip: 3.2, ads: 0.01, bloom: 1.2, kick: [3.9, 0.70], zoom: 3.6, st: [95, 96, 30, 32, 34, 20], tale: 'Stands very still. Then does not.' },
  // Heavy guns: a place of their own, few rounds, and hunters leave more behind. blast: how far a round's burst reaches, speed: metres a second.
  skua: { name: 'Skua', since: 4, kind: 'Heavy launcher', heavy: 1, rpm: 62, dmg: 420, crit: 1, mag: 3, reload: 2.5, blast: 5.4, speed: 46, near: 200, far: 300, least: 1, hip: 1.0, ads: 0.05, bloom: 0.4, kick: [6.2, 1.0], zoom: 1.35, st: [96, 60, 30, 26, 28, 24], tale: 'Steals the fight, and leaves nothing of it for the others.' },
  gannet: { name: 'Gannet', since: 4, kind: 'Heavy repeater', heavy: 1, auto: 1, rpm: 430, dmg: 44, crit: 1.55, mag: 44, reload: 2.9, near: 34, far: 76, least: 0.6, hip: 2.1, ads: 0.26, bloom: 0.09, kick: [1.25, 0.42], zoom: 1.3, st: [70, 58, 52, 22, 24, 60], tale: 'Folds its wings and falls on things, seven times a second.' },
  loud: { name: 'Loud Goodbye', since: 4, kind: 'Shotgun', rpm: 66, dmg: 17, crit: 1.25, pellets: 10, mag: 5, reload: 2.0, near: 8, far: 20, least: 0.2, hip: 3.4, ads: 2.7, bloom: 0.4, kick: [5.6, 0.85], zoom: 1.15, st: [98, 22, 24, 46, 40, 18], own: 'bye', tale: 'Someone broke here, and meant it. What is left of them goes to the next one in person.' },
  rain: { name: "Tomorrow's Rain", since: 4, kind: 'Heavy launcher', heavy: 1, rpm: 50, dmg: 330, crit: 1, mag: 2, reload: 2.7, blast: 3.6, speed: 40, near: 200, far: 300, least: 1, hip: 1.0, ads: 0.05, bloom: 0.4, kick: [6.6, 0.9], zoom: 1.35, st: [90, 80, 30, 26, 26, 20], own: 'rain', tale: 'It fires straight up and nothing comes down. Not today, anyway. The gun is patient about it.' },
  echo: { name: 'Echo Debt', kind: 'Automatic rifle', auto: 1, rpm: 460, dmg: 18, crit: 1.6, mag: 30, reload: 1.6, near: 28, far: 60, least: 0.55, hip: 1.25, ads: 0.10, bloom: 0.11, kick: [0.90, 0.24], zoom: 1.45, st: [56, 62, 64, 56, 54, 48], own: 'debt', tale: 'It borrows every shot from one second ahead. The ghost beside you is only paying it back.' },
};
export const STATS = ['Impact', 'Range', 'Steadiness', 'Handling', 'Reload', 'Magazine'], WEAR = ['Guard', 'Mending', 'Tempo', 'Stride'];
export const RARITY = ['Common', 'Tuned', 'Rare', 'Prime', 'Singular'], TINT = ['#aeb6ba', '#4fd08a', '#52a8ff', '#bd82ff', '#ffb52e'];
export const PERKS = {
  point: ['Shatterpoint', 'Shattering a hunter gives 25% more damage for 4 seconds.'], hands: ['Quick Hands', 'After you shatter a hunter, your next reload takes half the time.'], overrun: ['Overrun', 'Every third hit on an ember puts a round back.'], cold: ['Cold Start', 'The first shots of a full magazine hit 60% harder.'],
  long: ['Long Glass', 'Reaches 30% further.'], slip: ['Slipstream', 'Skip also reloads the gun in your hands.'], burst: ['Splinterburst', 'Hunters killed through the ember burst and hurt those around them.'], steady: ['Dead Calm', 'Kicks 40% less.'],
  debt: ['Echo Debt', 'One second after you fire, a ghost fires the same shots again.'], bye: ['Loud Goodbye', 'The glass of a shattered hunter flies into the nearest one, and can go on from there.'], rain: ["Tomorrow's Rain", 'Hunters in front of you get a mark. The shot goes up, and comes down on every one of them.'],
};
export const MAKERS = [
  { name: 'Halden', shell: [0.62, 0.595, 0.54], trim: [0.72, 0.30, 0.10], glow: [0.25, 1.0, 0.92] }, { name: 'Oriel', shell: [0.10, 0.17, 0.20], trim: [0.62, 0.60, 0.55], glow: [0.35, 0.75, 1.0] }, { name: 'Saltmarch', shell: [0.36, 0.35, 0.24], trim: [0.16, 0.20, 0.13], glow: [0.95, 0.80, 0.30] },
  { name: 'Vantry', shell: [0.34, 0.045, 0.04], trim: [0.07, 0.07, 0.075], glow: [1.0, 0.36, 0.22] }, { name: 'Lumen', shell: [0.70, 0.70, 0.72], trim: [0.30, 0.16, 0.50], glow: [0.72, 0.42, 1.0] },
];
// How each Singular looks. No two share their colours.
export const LOOK = { loud: { shell: [0.40, 0.055, 0.04], trim: [0.10, 0.045, 0.03], glow: [1.0, 0.22, 0.08], brass: [0.94, 0.46, 0.19] }, rain: { shell: [0.10, 0.12, 0.20], trim: [0.52, 0.50, 0.46], glow: [0.35, 0.62, 1.0], brass: [0.72, 0.74, 0.80] } };
export const SINGULAR = ['echo', 'loud', 'rain'], HEAVY = ['skua', 'gannet'];
export const ECHO = { shell: [0.60, 0.575, 0.52], trim: [0.7, 0.5, 0.2], glow: [1.0, 0.42, 0.12], brass: [0.85, 0.56, 0.22] };
const NICK = ['Low Tide', 'Second Opinion', 'Late Again', 'Paper Moon', 'Kind Regards', 'Slow Morning', 'Borrowed Light', 'No Refunds', 'Small Hours', 'Old Weather', 'Good Manners', 'Last Bus Home', 'Quiet Argument', 'Salt and Iron', 'Better Judgement', 'Wrong Turning', 'North of Nowhere', 'The Long Way', 'Polite Cough', 'Tomorrow Maybe', 'Half a Plan', 'Cold Supper', 'Fair Warning', 'Glass Houses', 'Loose Change', 'Unlucky Thirteen'];
export const ARMOUR = { helm: 'Helm', arms: 'Gauntlets', chest: 'Coat', legs: 'Greaves' };
const SUIT = ['Salvor', 'Stray', 'Ninth Hour', 'Stillwater', 'Long Dusk', 'Drift'];
const SOLE = new Set(['debt', 'bye', 'rain']), BLAST = new Set(['point', 'hands', 'steady', 'cold']); // what fits a gun whose rounds burst
let uid = 1; export const seen = (n) => { uid = Math.max(uid, n + 1); }, number = () => uid++;
// Better danger levels lean the dice towards better finds.
export function rarity(r, danger = 1, least = 0) { const k = 1 + (danger - 1) * 0.09, w = [46 / k, 32, 16 * k, 4.6 * k, 0]; if (least > 0) for (let i = 0; i < least; i++) w[i] = 0; let s = w.reduce((a, b) => a + b, 0) * r(); for (let i = 0; i < 5; i++) if ((s -= w[i]) <= 0) return i; return Math.max(least, 1); }
export function roll(r, { power, danger = 1, base, slot, least = 0, rar }) {
  const R = GUNS[base]?.own ? 4 : rar ?? rarity(r, danger, least), gun = base || (slot ? slot === 'gun' : r() < 0.62); const it = { id: uid++, r: R, power: Math.max(1, Math.round(power)), seed: r.int(1, 1e6) };
  if (gun) {
    it.slot = 'gun'; it.base = base || (r() < 0.10 ? r.pick(HEAVY) : r.pick(['tern', 'magpie', 'bittern', 'grebe', 'heron'])); const G = GUNS[it.base], lift = R * 3.5; it.st = G.st.map((v) => Math.round(clamp(v + r.range(-9, 9) + lift, 3, 100))); if (R === 4) it.st = G.st.slice(); it.maker = r.int(0, MAKERS.length - 1);
    const pool = Object.keys(PERKS).filter((k) => !SOLE.has(k) && !(GUNS[it.base].blast && !BLAST.has(k)) && !(k === 'slip' && GUNS[it.base].heavy)), n = [0, 0, 1, 2, 0][R]; it.perks = []; while (it.perks.length < n) { const k = r.pick(pool); if (!it.perks.includes(k)) it.perks.push(k); } if (G.own) it.perks = [G.own]; it.name = R === 4 ? G.name : R === 0 ? G.name : `${MAKERS[it.maker].name} ${G.name}`; if (R === 2 || R === 3) it.nick = r.pick(NICK);
  } else { it.slot = slot && slot !== 'gun' ? slot : r.pick(Object.keys(ARMOUR)); const left = 26 + R * 13 + r.range(-4, 6), cut = [r() + 0.15, r() + 0.15, r() + 0.15, r() + 0.15], sum = cut.reduce((a, b) => a + b, 0); it.st = cut.map((c) => Math.round(left * c / sum)); it.perks = []; it.suit = r.int(0, SUIT.length - 1); it.name = `${SUIT[it.suit]} ${ARMOUR[it.slot]}`; it.maker = r.int(0, MAKERS.length - 1); }
  return it;
}
export const START = () => { const f = (base, st, maker) => ({ id: uid++, r: 0, power: 10, seed: 1, slot: 'gun', base, st, maker, perks: [], name: GUNS[base].name }); return { bag: [], worn: { a: f('tern', GUNS.tern.st.slice(), 0), b: f('bittern', GUNS.bittern.st.slice(), 0), h: null, helm: null, arms: null, chest: null, legs: null }, glass: 0 }; };
// The four colours a gun is painted in: those of its maker, or its own if there is only one like it.
export const dyes = (it) => { const M = it.base === 'echo' ? ECHO : LOOK[it.base] ?? MAKERS[it.maker]; return { shell: M.shell, trim: M.trim, glow: M.glow, ...(M.brass ? { brass: M.brass } : it.r >= 2 ? { brass: [0.85, 0.60, 0.25] } : {}) }; };
// What a gun does once its stats and its perks are counted.
export function tuned(it) {
  const G = GUNS[it.base], d = it.st.map((v, i) => (v - G.st[i]) / 100), has = (k) => it.perks.includes(k); return { ...G, it, base: it.base, dmg: G.dmg * strength(it.power) * (1 + d[0] * 0.8), near: G.near * (1 + d[1] * 1.1) * (has('long') ? 1.3 : 1), far: G.far * (1 + d[1] * 1.1) * (has('long') ? 1.3 : 1), calm: clamp(1 - d[2] * 1.6, 0.45, 1.5) * (has('steady') ? 0.6 : 1), quick: 1 + d[3] * 1.4, reload: G.reload / (1 + d[4] * 1.3), mag: Math.max(2, Math.round(G.mag * (1 + d[5] * 1.1))), ...(G.blast ? { blast: G.blast * (1 + d[1] * 0.7) } : {}), perks: it.perks };
}
export const strength = (power) => Math.pow(1.05, power - 10);
// Damage a second with every shot on the glass, the time for loading included. All pellets of a shotgun count.
export function dps(it) { const G = tuned(it); return G.dmg * (G.pellets || 1) * G.mag / (G.mag * 60 / G.rpm + G.reload) * (it.perks.includes('debt') ? 1.75 : 1); }
// The one number a find is judged by, and the one the player sees: its power, plus what its stats and perks are worth in power. A find that says 14 is better than one that says 12.
const WORTH = { point: 2, hands: 1, overrun: 1.2, cold: 1.2, long: 0.8, slip: 1, burst: 1.8, steady: 0.8, debt: 6, bye: 6, rain: 6 }, plain = {};
export function rate(it) {
  if (it.slot !== 'gun') return Math.round(it.power + (it.st.reduce((a, b) => a + b, 0) - 26) / 13 * 1.5);
  const G = GUNS[it.base], base = (plain[it.base] ??= dps({ base: it.base, st: G.st, power: 10, perks: [] })), d = it.st.map((v, i) => (v - G.st[i]) / 100), own = dps({ ...it, power: 10, perks: [] }) / base; return Math.round(it.power + Math.log(own * (1 + d[1] * 0.3) * (1 + d[2] * 0.3) * (1 + d[3] * 0.3)) / Math.log(1.05) + it.perks.reduce((a, k) => a + (WORTH[k] ?? 0), 0));
}
export const BARE = 9; // what an empty place counts as
// The power shown for a whole outfit. Guns count double.
export function shown(worn) { let s = 0; for (const [k, w] of [['a', 2], ['b', 2], ['helm', 1], ['arms', 1], ['chest', 1], ['legs', 1]]) s += (worn[k] ? rate(worn[k]) : BARE) * w; return Math.round(s / 8); }
// How much hurt an outfit takes before it breaks.
export function tough(worn) { const B = body(worn); return (B.shield + B.health) * B.guard; }
// Power of a whole outfit without its stats: what new finds are made from. Empty armour counts as nothing worn at power 8.
export function power(worn) { let s = 0, n = 0; for (const [k, w] of [['a', 2], ['b', 2], ['helm', 1], ['arms', 1], ['chest', 1], ['legs', 1]]) { s += (worn[k]?.power ?? 8) * w; n += w; } return Math.round(s / n * 10) / 10; }
export function body(worn) { const t = [0, 0, 0, 0]; let p = 0; for (const k in ARMOUR) { const i = worn[k]; p += i?.power ?? 8; if (i) i.st.forEach((v, j) => (t[j] += v)); } const guard = strength(p / 4) / strength(8); return { shield: 90 + t[0] * 0.55, health: 110 + t[0] * 0.35, mend: 1 + t[1] * 0.012, tempo: 1 / (1 + t[2] * 0.006), stride: 1 + Math.min(0.12, t[3] * 0.0011), guard, st: t }; }
export const scrap = (it) => [2, 5, 14, 40, 120][it.r];
export { lerp };
