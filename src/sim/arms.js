// Guns, armour, what a find is worth, and what makes two finds of the same gun different.
import { clamp, lerp } from '../rng.js';
// burst: so many shots for one press, snap: how fast they follow each other (rounds a minute). dual: one in each hand. laser: hits at once along a beam, counts heat instead of rounds (mag: shots until it is too hot, cool: shots a second it cools down by), and sets things on fire. fan: the beams lie side by side, so many degrees wide.
// dmg: a hit on glass. crit: times that on the ember. near and far: full damage up to near, `least` of it from far on. hip, ads: how wide it scatters, in degrees. kick: up and sideways, in degrees.
export const GUNS = {
  tern: { name: 'Tern', kind: 'Automatic rifle', auto: 1, rpm: 600, dmg: 15, crit: 1.6, mag: 34, reload: 1.55, near: 24, far: 54, least: 0.5, hip: 1.35, ads: 0.14, bloom: 0.10, kick: [0.80, 0.26], zoom: 1.4, st: [48, 55, 58, 55, 55, 55], tale: 'The first gun a salvor buys. Often the last one, too.' },
  swift: { name: 'Swift', since: 7, kind: 'Automatic rifle', auto: 1, rpm: 780, dmg: 11.6, crit: 1.6, mag: 38, reload: 1.4, near: 20, far: 46, least: 0.45, hip: 1.45, ads: 0.20, bloom: 0.08, kick: [0.66, 0.30], zoom: 1.35, st: [38, 48, 54, 68, 64, 62], tale: 'It never lands. Neither do the people it was pointed at, for a while.' },
  raven: { name: 'Raven', since: 7, kind: 'Automatic rifle', auto: 1, rpm: 340, dmg: 28, crit: 1.7, mag: 22, reload: 1.85, near: 34, far: 74, least: 0.6, hip: 1.5, ads: 0.08, bloom: 0.16, kick: [1.55, 0.36], zoom: 1.6, st: [68, 70, 44, 40, 42, 40], tale: 'Remembers every face. Visits them, one by one.' },
  wren: { name: 'Wren', since: 7, kind: 'Burst rifle', auto: 1, rpm: 440, burst: 3, snap: 1050, dmg: 22, crit: 1.8, mag: 27, reload: 1.55, near: 32, far: 68, least: 0.6, hip: 1.5, ads: 0.05, bloom: 0.08, kick: [0.95, 0.22], zoom: 1.75, st: [58, 68, 56, 52, 52, 44], tale: 'Very small. Extremely loud. Says everything three times.' },
  kestrel: { name: 'Kestrel', since: 7, kind: 'Laser rifle', laser: 1, auto: 1, rpm: 900, dmg: 9.6, crit: 1.6, mag: 54, cool: 24, reload: 1.35, near: 60, far: 120, least: 0.75, hip: 0.75, ads: 0.02, bloom: 0.02, kick: [0.15, 0.06], zoom: 1.6, st: [40, 90, 88, 50, 60, 56], tale: 'Hangs in one place and looks at you until you are on fire.' },
  prime: { name: 'Good Morning', since: 7, kind: 'Laser rifle', laser: 1, auto: 1, rpm: 720, dmg: 12.2, crit: 1.6, mag: 46, cool: 21, reload: 1.4, near: 60, far: 120, least: 0.8, hip: 0.8, ads: 0.02, bloom: 0.02, kick: [0.20, 0.07], zoom: 1.55, st: [52, 92, 86, 52, 58, 50], own: 'dawn', tale: 'It is always morning somewhere. Now it is morning here, in three places at once.' },
  finch: { name: 'Finch', since: 7, kind: 'SMG', auto: 1, rpm: 1180, dmg: 8.1, crit: 1.5, mag: 46, reload: 1.15, near: 10, far: 25, least: 0.35, hip: 1.9, ads: 0.62, bloom: 0.06, kick: [0.42, 0.36], zoom: 1.15, st: [20, 20, 40, 88, 82, 76], tale: 'Nobody has ever heard just one.' },
  coot: { name: 'Coot', since: 7, kind: 'SMG', auto: 1, rpm: 700, dmg: 12.8, crit: 1.5, mag: 58, reload: 1.95, near: 16, far: 38, least: 0.45, hip: 1.45, ads: 0.28, bloom: 0.06, kick: [0.60, 0.18], zoom: 1.25, st: [40, 40, 72, 52, 34, 92], tale: 'Heavy, calm, and going nowhere until you are.' },
  twins: { name: 'Both of Us', since: 7, kind: 'SMG', dual: 1, auto: 1, rpm: 1080, dmg: 9.4, crit: 1.5, mag: 72, reload: 1.9, near: 14, far: 32, least: 0.4, hip: 1.75, ads: 0.8, bloom: 0.05, kick: [0.40, 0.40], zoom: 1.12, st: [34, 28, 46, 74, 48, 96], own: 'both', tale: 'They were made for each other. It took two people to carry them, and one of them came back.' },
  dipper: { name: 'Dipper', since: 7, kind: 'Laser SMG', laser: 1, auto: 1, rpm: 1000, dmg: 8.4, crit: 1.5, mag: 50, cool: 30, reload: 1.1, near: 22, far: 46, least: 0.5, hip: 1.0, ads: 0.16, bloom: 0.02, kick: [0.12, 0.10], zoom: 1.2, st: [30, 48, 84, 82, 78, 60], tale: 'Walks into the river, comes out the other side, and the river is steam.' },
  magpie: { name: 'Magpie', kind: 'SMG', auto: 1, rpm: 920, dmg: 9.6, crit: 1.5, mag: 40, reload: 1.25, near: 12, far: 30, least: 0.4, hip: 1.7, ads: 0.42, bloom: 0.07, kick: [0.52, 0.32], zoom: 1.2, st: [28, 28, 46, 80, 74, 70], tale: 'Takes anything shiny. Glass is shiny.' },
  bittern: { name: 'Bittern', kind: 'Hand cannon', rpm: 165, dmg: 60, crit: 1.8, mag: 9, reload: 1.6, near: 24, far: 52, least: 0.5, hip: 1.0, ads: 0.06, bloom: 0.9, kick: [3.6, 0.60], zoom: 1.35, st: [78, 56, 34, 60, 52, 30], tale: 'Says one thing at a time, and means it.' },
  grebe: { name: 'Grebe', kind: 'Shotgun', rpm: 76, dmg: 15.5, crit: 1.25, pellets: 10, mag: 6, reload: 1.85, near: 8.5, far: 20, least: 0.15, hip: 2.9, ads: 2.2, bloom: 0.4, kick: [5.0, 0.80], zoom: 1.15, st: [92, 14, 26, 48, 40, 22], tale: 'For conversations that have gone on too long.' },
  shrike: { name: 'Slammed Door', since: 7, kind: 'Double barrel', rpm: 170, dmg: 16.5, crit: 1.25, pellets: 12, mag: 2, reload: 1.45, near: 7, far: 18, least: 0.15, hip: 3.7, ads: 2.9, bloom: 0.5, kick: [6.4, 1.0], zoom: 1.12, st: [100, 12, 18, 52, 62, 6], own: 'door', tale: 'Two barrels, two words. Whoever is still standing gets to hear them again.' },
  rook: { name: 'Rook', since: 7, kind: 'Automatic shotgun', auto: 1, rpm: 205, dmg: 9.8, crit: 1.25, pellets: 8, mag: 15, reload: 2.0, near: 9, far: 21, least: 0.15, hip: 3.2, ads: 2.5, bloom: 0.14, kick: [2.1, 0.65], zoom: 1.15, st: [66, 16, 24, 34, 28, 70], tale: 'Moves in straight lines. Takes whatever is at the end of them.' },
  ibis: { name: 'Ibis', since: 7, kind: 'Laser shotgun', laser: 1, fan: 12, rpm: 92, dmg: 11.4, crit: 1.25, pellets: 9, mag: 8, cool: 2.4, reload: 1.6, near: 9, far: 23, least: 0.2, hip: 0.5, ads: 0.3, bloom: 0.1, kick: [2.2, 0.4], zoom: 1.2, st: [82, 34, 60, 44, 46, 38], tale: 'Opens like a hand of cards. All of them are the same card.' },
  heron: { name: 'Heron', kind: 'Marksman rifle', rpm: 100, dmg: 112, crit: 2.2, mag: 6, reload: 2.0, near: 90, far: 160, least: 0.7, hip: 3.2, ads: 0.01, bloom: 1.2, kick: [3.9, 0.70], zoom: 3.6, st: [95, 96, 30, 32, 34, 20], tale: 'Stands very still. Then does not.' },
  // Heavy guns: a place of their own, few rounds, and hunters leave more behind. blast: how far a round's burst reaches, speed: metres a second.
  skua: { name: 'Skua', since: 4, kind: 'Heavy launcher', heavy: 1, rpm: 62, dmg: 420, crit: 1, mag: 3, reload: 2.5, blast: 5.4, speed: 46, near: 200, far: 300, least: 1, hip: 1.0, ads: 0.05, bloom: 0.4, kick: [6.2, 1.0], zoom: 1.35, st: [96, 60, 30, 26, 28, 24], tale: 'Steals the fight, and leaves nothing of it for the others.' },
  gannet: { name: 'Gannet', since: 4, kind: 'Heavy repeater', heavy: 1, auto: 1, rpm: 430, dmg: 44, crit: 1.55, mag: 44, reload: 2.9, near: 34, far: 76, least: 0.6, hip: 2.1, ads: 0.26, bloom: 0.09, kick: [1.25, 0.42], zoom: 1.3, st: [70, 58, 52, 22, 24, 60], tale: 'Folds its wings and falls on things, seven times a second.' },
  loud: { name: 'Loud Goodbye', since: 4, kind: 'Shotgun', rpm: 66, dmg: 17, crit: 1.25, pellets: 10, mag: 5, reload: 2.0, near: 8, far: 20, least: 0.2, hip: 3.4, ads: 2.7, bloom: 0.4, kick: [5.6, 0.85], zoom: 1.15, st: [98, 22, 24, 46, 40, 18], own: 'bye', tale: 'Someone broke here, and meant it. What is left of them goes to the next one in person.' },
  rain: { name: "Tomorrow's Rain", since: 4, kind: 'Heavy launcher', heavy: 1, rpm: 50, dmg: 330, crit: 1, mag: 2, reload: 2.7, blast: 3.6, speed: 40, near: 200, far: 300, least: 1, hip: 1.0, ads: 0.05, bloom: 0.4, kick: [6.6, 0.9], zoom: 1.35, st: [90, 80, 30, 26, 26, 20], own: 'rain', tale: 'It fires straight up and nothing comes down. Not today, anyway. The gun is patient about it.' },
  echo: { name: 'Echo Debt', kind: 'Automatic rifle', auto: 1, rpm: 460, dmg: 18, crit: 1.6, mag: 30, reload: 1.6, near: 28, far: 60, least: 0.55, hip: 1.25, ads: 0.10, bloom: 0.11, kick: [0.90, 0.24], zoom: 1.45, st: [56, 62, 64, 56, 54, 48], own: 'debt', tale: 'It borrows every shot from one second ahead. The ghost beside you is only paying it back.' },
};
// What the whole kind can do, in one line.
export const knack = (base) => { const G = GUNS[base]; return `${G.pellets ? 'Every hit from close by mends your shield. ' : ''}${G.laser ? 'Hits at once and sets enemies on fire. It cools down by itself while you wait. ' : ''}`.trim(); };
// The kind of a gun in the middle of a sentence.
export const kindOf = (base) => GUNS[base].kind.toLowerCase().replace('smg', 'SMG');
export const STATS = ['Impact', 'Range', 'Steadiness', 'Handling', 'Reload', 'Magazine'], WEAR = ['Guard', 'Mending', 'Tempo', 'Stride'];
export const RARITY = ['Common', 'Tuned', 'Rare', 'Prime', 'Singular'], TINT = ['#aeb6ba', '#4fd08a', '#52a8ff', '#bd82ff', '#ffb52e'];
export const PERKS = {
  point: ['Shatterpoint', 'A kill gives you 25% more damage for 4 seconds.'], hands: ['Quick Hands', 'After a kill your next reload takes half the time.'], overrun: ['Overrun', 'Every third hit on a weak spot puts a round back.'], cold: ['Cold Start', 'The first shots of a full magazine hit 60% harder.'],
  long: ['Long Glass', 'Reaches 30% further.'], slip: ['Slipstream', 'After your class move you fire a quarter faster for 5 seconds.'], burst: ['Splinterburst', 'Enemies killed through their weak spot burst and hurt those around them.'], steady: ['Dead Calm', 'Kicks 40% less.'],
  static: ['Static', 'Every twelfth hit sends lightning into the nearest other enemy.'], kindle: ['Kindling', 'A kill sets everyone close to it on fire.'], breath: ['Second Breath', 'A kill makes your shield fill again at once.'], feed: ['Pin Puller', 'Every kill brings your grenade back 2 seconds sooner.'], close: ['Close Company', 'Hits 18% harder on anything closer than 10 metres.'],
  debt: ['Echo Debt', 'One second after you fire, a ghost fires the same shots again.'], bye: ['Loud Goodbye', 'What is left of a broken enemy flies into the nearest one, and can go on from there.'], rain: ["Tomorrow's Rain", 'Enemies in front of you get a mark. The shot goes up, and comes down on every one of them.'],
  dawn: ['Good Morning', 'The beam splits: what you hit passes it on to two more enemies close by, at half strength.'], both: ['Both of Us', 'As long as you keep hitting, they fire faster and faster.'], door: ['Slammed Door', 'A kill puts both shells back in at once.'],
};
export const MAKERS = [
  { name: 'Halden', shell: [0.62, 0.595, 0.54], trim: [0.72, 0.30, 0.10], glow: [0.25, 1.0, 0.92] }, { name: 'Oriel', shell: [0.10, 0.17, 0.20], trim: [0.62, 0.60, 0.55], glow: [0.35, 0.75, 1.0] }, { name: 'Saltmarch', shell: [0.36, 0.35, 0.24], trim: [0.16, 0.20, 0.13], glow: [0.95, 0.80, 0.30] },
  { name: 'Vantry', shell: [0.34, 0.045, 0.04], trim: [0.07, 0.07, 0.075], glow: [1.0, 0.36, 0.22] }, { name: 'Lumen', shell: [0.70, 0.70, 0.72], trim: [0.30, 0.16, 0.50], glow: [0.72, 0.42, 1.0] },
];
// How each Singular looks. No two share their colours.
export const LOOK = { loud: { shell: [0.40, 0.055, 0.04], trim: [0.10, 0.045, 0.03], glow: [1.0, 0.22, 0.08], brass: [0.94, 0.46, 0.19] }, rain: { shell: [0.10, 0.12, 0.20], trim: [0.52, 0.50, 0.46], glow: [0.35, 0.62, 1.0], brass: [0.72, 0.74, 0.80] },
  prime: { shell: [0.74, 0.70, 0.62], trim: [0.92, 0.56, 0.16], glow: [1.0, 0.74, 0.22], brass: [0.98, 0.74, 0.30] }, twins: { shell: [0.07, 0.075, 0.09], trim: [0.08, 0.42, 0.44], glow: [0.20, 1.0, 0.86], brass: [0.80, 0.82, 0.86] }, shrike: { shell: [0.30, 0.15, 0.07], trim: [0.22, 0.24, 0.27], glow: [1.0, 0.50, 0.16], brass: [0.86, 0.62, 0.30] } };
export const SINGULAR = ['echo', 'loud', 'rain', 'prime', 'twins', 'shrike'], HEAVY = ['skua', 'gannet'];
// Guns that can turn up anywhere. The others have a home: a mission, a strike or the raid (see `guns` there).
export const ANYWHERE = ['tern', 'magpie', 'bittern', 'grebe', 'heron', 'swift', 'finch', 'rook'], HOMED = ['raven', 'wren', 'coot', 'kestrel', 'dipper', 'ibis'];
export const ECHO = { shell: [0.60, 0.575, 0.52], trim: [0.7, 0.5, 0.2], glow: [1.0, 0.42, 0.12], brass: [0.85, 0.56, 0.22] };
const NICK = ['Low Tide', 'Second Opinion', 'Late Again', 'Paper Moon', 'Kind Regards', 'Slow Morning', 'Borrowed Light', 'No Refunds', 'Small Hours', 'Old Weather', 'Good Manners', 'Last Bus Home', 'Quiet Argument', 'Salt and Iron', 'Better Judgement', 'Wrong Turning', 'North of Nowhere', 'The Long Way', 'Polite Cough', 'Tomorrow Maybe', 'Half a Plan', 'Cold Supper', 'Fair Warning', 'Glass Houses', 'Loose Change', 'Unlucky Thirteen'];
export const ARMOUR = { helm: 'Helm', arms: 'Gauntlets', chest: 'Coat', legs: 'Greaves' };
const SUIT = ['Salvor', 'Stray', 'Ninth Hour', 'Stillwater', 'Long Dusk', 'Drift'];
const SOLE = new Set(['debt', 'bye', 'rain', 'dawn', 'both', 'door']), BLAST = new Set(['point', 'hands', 'steady', 'cold', 'breath', 'feed']); // what fits a gun whose rounds burst
let uid = 1; export const seen = (n, sure) => { uid = sure ? n + 1 : Math.max(uid, n + 1); }, number = () => uid++;
// Better danger levels lean the dice towards better finds.
export function rarity(r, danger = 1, least = 0) { const k = 1 + (danger - 1) * 0.09, w = [30 / k, 38, 22 * k, 7 * k, 0]; if (least > 0) for (let i = 0; i < least; i++) w[i] = 0; let s = w.reduce((a, b) => a + b, 0) * r(); for (let i = 0; i < 5; i++) if ((s -= w[i]) <= 0) return i; return Math.max(least, 1); }
// guns: which guns it may be, when it becomes a gun.
export const fits = (base) => Object.keys(PERKS).filter((k) => !SOLE.has(k) && !(GUNS[base].blast && !BLAST.has(k)) && !(GUNS[base].heavy && ['close', 'slip'].includes(k)));
export function roll(r, { power, danger = 1, base, slot, least = 0, rar, guns }) {
  const R = GUNS[base]?.own ? 4 : rar ?? rarity(r, danger, least), gun = base || (slot ? slot === 'gun' : r() < 0.62); const it = { id: uid++, r: R, power: Math.max(1, Math.round(power * 100) / 100), seed: r.int(1, 1e6) };
  if (gun) {
    it.slot = 'gun'; it.base = base || (guns?.length && r() < 0.6 ? r.pick(guns) : r() < 0.10 ? r.pick(HEAVY) : r.pick(ANYWHERE)); const G = GUNS[it.base], lift = R * 3.5; it.st = G.st.map((v) => Math.round(clamp(v + r.range(-9, 9) + lift, 3, 100))); if (R === 4) it.st = G.st.slice(); it.maker = r.int(0, MAKERS.length - 1);
    const pool = fits(it.base), n = [0, 1, 1, 2, 0][R]; it.perks = []; while (it.perks.length < n) { const k = r.pick(pool); if (!it.perks.includes(k)) it.perks.push(k); } if (G.own) it.perks = [G.own]; it.name = R === 4 ? G.name : R === 0 ? G.name : `${MAKERS[it.maker].name} ${G.name}`; if (R === 2 || R === 3) it.nick = r.pick(NICK);
  } else { it.slot = slot && slot !== 'gun' ? slot : r.pick(Object.keys(ARMOUR)); const left = 26 + R * 13 + r.range(-4, 6), cut = [r() + 0.15, r() + 0.15, r() + 0.15, r() + 0.15], sum = cut.reduce((a, b) => a + b, 0); it.st = cut.map((c) => Math.round(left * c / sum)); it.perks = []; it.suit = r.int(0, SUIT.length - 1); it.name = `${SUIT[it.suit]} ${ARMOUR[it.slot]}`; it.maker = r.int(0, MAKERS.length - 1); }
  return it;
}
export const START = () => { const f = (base, st, maker) => ({ id: uid++, r: 0, power: 10, seed: 1, slot: 'gun', base, st, maker, perks: [], name: GUNS[base].name }); return { bag: [], worn: { a: f('tern', GUNS.tern.st.slice(), 0), b: f('bittern', GUNS.bittern.st.slice(), 0), h: null, helm: null, arms: null, chest: null, legs: null }, glass: 0 }; };
// The four colours a gun is painted in: those of its maker, or its own if there is only one like it.
export const dyes = (it) => { const M = it.base === 'echo' ? ECHO : LOOK[it.base] ?? MAKERS[it.maker]; return { shell: M.shell, trim: M.trim, glow: M.glow, ...(M.brass ? { brass: M.brass } : it.r >= 2 ? { brass: [0.85, 0.60, 0.25] } : {}) }; };
// What a gun does once its stats and its perks are counted.
export function tuned(it) {
  const G = GUNS[it.base], d = it.st.map((v, i) => (v - G.st[i]) / 100), has = (k) => it.perks.includes(k); return { ...G, it, base: it.base, dmg: G.dmg * strength(it.power + (it.up ?? 0) + (it.perfect ? 2 : 0)) * (1 + d[0] * 0.8), near: G.near * (1 + d[1] * 1.1) * (has('long') ? 1.3 : 1), far: G.far * (1 + d[1] * 1.1) * (has('long') ? 1.3 : 1), calm: clamp(1 - d[2] * 1.6, 0.45, 1.5) * (has('steady') ? 0.6 : 1), quick: 1 + d[3] * 1.4, reload: G.reload / (1 + d[4] * 1.3), mag: Math.max(2, Math.round(G.mag * (1 + d[5] * 1.1))), ...(G.blast ? { blast: G.blast * (1 + d[1] * 0.7) } : {}), perks: it.perks };
}
export const strength = (power) => Math.pow(1.05, power - 10);
// Damage a second with every shot on the glass, the time for loading included. All pellets of a shotgun count.
export function dps(it) { const G = tuned(it); return G.dmg * (G.pellets || 1) * G.mag / (G.mag * 60 / G.rpm + G.reload) * (it.perks.includes('debt') ? 1.75 : it.perks.includes('dawn') ? 1.35 : it.perks.includes('both') ? 1.25 : 1); }
// The one number a find is judged by, and the one the player sees: its power, plus what its stats and perks are worth in power. A find that says 14 is better than one that says 12.
const WORTH = { point: 2, hands: 1, overrun: 1.2, cold: 1.2, long: 0.8, slip: 1.2, burst: 1.8, steady: 0.8, static: 1.6, kindle: 1.6, breath: 1.4, feed: 1.2, close: 1.4, debt: 6, bye: 6, rain: 6, dawn: 6, both: 6, door: 6 }, plain = {};
export function rate(it) {
  if (it.slot !== 'gun') return Math.round(it.power + (it.up ?? 0) + (it.st.reduce((a, b) => a + b, 0) - 26) / 13 * 1.5);
  const G = GUNS[it.base], base = (plain[it.base] ??= dps({ base: it.base, st: G.st, power: 10, perks: [] })), d = it.st.map((v, i) => (v - G.st[i]) / 100), own = dps({ ...it, power: 10, perks: [], up: 0, perfect: 0 }) / base; if (it.perfect) return Math.round(it.power + (it.up ?? 0) + 14); return Math.round(it.power + (it.up ?? 0) + Math.log(own * (1 + d[1] * 0.3) * (1 + d[2] * 0.3) * (1 + d[3] * 0.3)) / Math.log(1.05) + it.perks.reduce((a, k) => a + (WORTH[k] ?? 0), 0));
}
// The power shown for a whole outfit. Guns count double.
export function shown(worn) { let s = 0; for (const [k, w] of [['a', 2], ['b', 2], ['helm', 1], ['arms', 1], ['chest', 1], ['legs', 1]]) s += (worn[k] ? rate(worn[k]) : worn.a.power - 1) * w; return Math.round(s / 8); }
// How much hurt an outfit takes before it breaks.
export function tough(worn) { const B = body(worn); return (B.shield + B.health) * B.guard; }
// Power belongs to you, not to a gun: everything you own always has yours (see `level` in gear.js), so any piece tells it.
export const power = (worn) => worn.a.power;
// What a run gives. Below what a danger level asks for it rises quickly, above it slowly, and it never stands still. weight: 1 for a short run.
export function gain(have, level, weight = 1) { const to = level + 3.5; return Math.max(0.12 * weight, (to - have) * (1 - Math.pow(0.6, weight))); }
export function body(worn) { const t = [0, 0, 0, 0]; let n = 0; for (const k in ARMOUR) { const i = worn[k]; if (i) { n++; i.st.forEach((v, j) => (t[j] += v * (1 + (i.up ?? 0) * 0.08))); } } const guard = strength(power(worn) - 2 + n / 2) / strength(8); return { shield: 90 + t[0] * 0.55, health: 110 + t[0] * 0.35, mend: 1 + t[1] * 0.012, tempo: 1 / (1 + t[2] * 0.006), stride: 1 + Math.min(0.12, t[3] * 0.0011), guard, st: t }; }
export const scrap = (it) => [2, 5, 14, 40, 120][it.r];
export { lerp };
