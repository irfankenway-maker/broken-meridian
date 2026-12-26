// The quick job: about five minutes, three short rounds close together, never the same, and always three finds at the end of which you keep one. Same shape as a mission in story.js, with quick: 1.
import { SIDES, war } from './zone.js'; import { FIRST, THEN, around, kinds, cap } from './strikes.js';
const at = (x, z, r) => ({ x, z, r });
// Three places that lie next to each other, in the order you walk them. bars: the barriers of that land open one after another.
const WALKS = {
  tide: [[at(66, 58, 20), at(78, -24, 20), at(6, 14, 26)], [at(-56, 48, 23), at(6, 14, 26), at(-78, -34, 21)], [at(-78, -34, 21), at(0, -78, 27), at(78, -24, 20)], [at(6, 14, 26), at(-56, 48, 23), at(-78, -34, 21)]],
  jungle: [[at(-60, 54, 22), at(4, 18, 24), at(64, 50, 21)], [at(64, 50, 21), at(76, -26, 22), at(0, -76, 27)], [at(-76, -30, 22), at(0, -76, 27), at(76, -26, 22)], [at(4, 18, 24), at(-60, 54, 22), at(-76, -30, 22)]],
  crown: [[at(2, -44, 21), at(-20, -106, 23), at(8, -168, 23)]],
};
const BARS = { crown: 1 };
// The rounds. Each is about a minute, with other players helping.
const ROUND = {
  clear: (r, A, S) => [{ do: 'fight', at: A, text: 'Clear them out', waves: [r.pick(FIRST[S]), ...r.shuffle(THEN[S].slice()).slice(0, 3), r.pick(THEN[S])] }],
  nests: (r, A, S) => [{ do: 'break', at: A, nests: 5, keep: 5, kinds: kinds(r, S), text: 'Burst the five nests' }],
  coils: (r, A, S) => [{ do: 'break', at: A, coils: 5, keep: 5, kinds: kinds(r, S), text: 'Break the five pylons' }],
  rift: (r, A, S) => [{ do: 'break', at: A, seeds: 5, keep: 5, kinds: kinds(r, S), text: 'Break the five seeds of the rift' }],
  hold: (r, A, S) => [{ do: 'hold', at: { ...A, r: 13 }, secs: 62, keep: 5, kinds: kinds(r, S), text: 'Hold the circle until the beacon wakes' }],
  carry: (r, A, S) => [{ do: 'carry', at: A, items: around(r, A, 6), keep: 5, kinds: kinds(r, S), text: 'Pick up a power cell', bring: 'Bring it to the circle' }],
  hunt: (r, A, S) => { const c = cap(r, S); return [{ do: 'fight', at: A, text: 'Clear them out', waves: [r.pick(FIRST[S]), ...r.shuffle(THEN[S].slice()).slice(0, 2)] }, { do: 'hunt', at: A, wake: 30, big: 1.4, ...c, hp: c.hp * 1.6, text: `Break ${c.name}`, adds: r.pick(FIRST[S]) }]; },
  war: (r, A, S) => { const b = r.pick(Object.keys(SIDES).filter((q) => q !== S)); return [{ do: 'war', at: A, wake: 24, need: 29, keep: 9, teams: war(r, S, b).teams, text: 'Two peoples fight here. Break whoever stands' }]; },
};
export const QUICK = {
  id: 'quick', quick: 1, name: 'Quick Job', level: 1, tale: 'Three small things that need doing, and a crate at the end. Back before the kettle boils.', says: { start: [], won: [] },
  steps(r, w) {
    const id = w.land.map.id, W = r.pick(WALKS[id] ?? WALKS.tide), own = w.land.map.people ?? 'glass', bag = r.shuffle(Object.keys(ROUND)), L = [];
    W.forEach((A, n) => { const g = bag.find((k) => !(k === 'war' && BARS[id])), S = r() < 0.6 ? own : r.pick(Object.keys(SIDES)); bag.splice(bag.indexOf(g), 1); const R = ROUND[g](r, A, S); if (n === 2 && g !== 'hunt') { const c = cap(r, S); R.push({ do: 'hunt', at: A, wake: 30, big: 1.4, ...c, hp: c.hp * 1.5, text: `One last thing: break ${c.name}`, adds: r.pick(THEN[S]) }); } if (!n) R[0].lines = [r.pick(['q_go1', 'q_go2', 'q_go3'])]; if (BARS[id]) R.at(-1).opens = n + 1; L.push(...R); });
    // With nobody else about there are fewer of them, and they hit less hard.
    if (!w.opt.crowd && !w.opt.squad) { w.bite *= 0.5; for (const q of L) { if (q.keep) q.keep -= q.do === 'war' ? 2 : 1; if (q.secs) q.secs = 45; if (q.waves?.length > 3) q.waves.pop(); if (q.do === 'break') q.every = 3.4; } }
    if (!BARS[id]) w.from = entry(w, W); const E = W.at(-1); L.push({ do: 'chest', at: { ...E, r: 8 }, kind: 'quick', wait: 1, text: 'Open the crate', lines: [r.pick(['q_won1', 'q_won2', 'q_won3'])] }); return L;
  },
};
// Where you come down: just outside the first place, on the side away from the second, so that it begins at once.
function entry(w, [A, B]) { const L = w.land, a0 = Math.atan2(A.x - B.x, A.z - B.z); for (const d of [A.r + 6, A.r, A.r - 6]) for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = A.x + Math.sin(a0 + q) * d, z = A.z + Math.cos(a0 + q) * d, k = L.free(x, z, 3); if (k < 0) continue; const s = L.spot(k); if (L.edge(s.x, s.z) > -2) continue; return [s.x, s.z, Math.atan2(s.x - A.x, s.z - A.z)]; } return [A.x, A.z, 0]; }
// One of them, for the button: { map, job }.
export const pickQuick = (r) => ({ map: r.pick(Object.keys(WALKS)), job: 'quick' });
