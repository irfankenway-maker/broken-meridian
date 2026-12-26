// Strikes: about ten minutes with two teammates, different every time, each with its own guns. Same shape as a mission in story.js, with strike: 1.
// { id, strike: 1, name, map, tale, level?, start: [x, z, yaw], guns: ['id', ...], says: { start, won }, steps: (r, w) => [...], gifts }
// Every run picks its goals, its places, its enemies and one twist (w.turn). Everything it makes up is plain data, so a strike can be saved in the middle.
import { SIDES, might, war } from './zone.js';
// The twist of a run: a name and one sentence, shown at the start.
export const TURNS = {
  hurry: ['Quick Hours', 'They move and strike faster.'], pack: ['Full Moon', 'More of them in every wave.'], brittle: ['Brittle', 'You and they both hit harder.'],
  rival: ['Uninvited', 'Another people turns up in every fight. They do not like each other.'], captains: ['Named Ones', 'Every fight has a captain, and every captain is tougher.'], light: ['Good Company', 'Your team hits harder today. So do you.'],
};
function turn(r, w, home) {
  const k = r.pick(Object.keys(TURNS)); w.turn = [k, ...TURNS[k]]; if (k === 'hurry') w.haste *= 1.2; else if (k === 'pack') w.twist = 'pack'; else if (k === 'brittle') { w.bite *= 1.3; w.sharp *= 1.35; } else if (k === 'light') w.tough *= 0.8; else if (k === 'rival') w.rivals = SIDES[r.pick(Object.keys(SIDES).filter((q) => q !== home))].team.slice(0, 3); return k;
}
// Waves for each people, from light to heavy.
export const FIRST = { reef: [{ runner: 4 }, { runner: 3, spitter: 1 }, { runner: 2, snare: 1 }], stone: [{ rifleman: 3 }, { drone: 2, rifleman: 2 }, { rifleman: 2, guard: 1 }], glass: [{ splinter: 4 }, { prism: 2, splinter: 2 }, { prism: 3 }] };
export const THEN = { reef: [{ spitter: 2, runner: 3 }, { shellback: 1, runner: 3 }, { snare: 2, spitter: 2 }, { brood: 1, runner: 2 }], stone: [{ guard: 2, rifleman: 2 }, { siege: 1, rifleman: 2 }, { drone: 3, guard: 1 }, { hammer: 1, rifleman: 1 }], glass: [{ lancer: 1, prism: 3 }, { warden: 1, splinter: 3 }, { lancer: 2, splinter: 2 }] };
const LAST = { reef: [{ brood: 1, shellback: 1, runner: 3 }, { shellback: 2, spitter: 2 }, { snare: 2, brood: 1, runner: 2 }], stone: [{ hammer: 1, guard: 1, drone: 2 }, { siege: 1, guard: 1, rifleman: 3 }, { hammer: 1, rifleman: 3 }], glass: [{ warden: 2, prism: 3 }, { lancer: 2, warden: 1, splinter: 2 }] };
const CAPS = { reef: [['shellback', 'The Patient Wall'], ['spitter', 'Old Mother Rust'], ['brood', 'The Full House']], stone: [['guard', 'Seventh of Seven'], ['hammer', 'The Short Answer'], ['siege', 'Warm Regards']], glass: [['lancer', 'Imre Longsight'], ['warden', 'The Closed Door'], ['prism', 'Twice Tomorrow']] };
export const cap = (r, race) => { const [kind, name] = r.pick(CAPS[race]); return { kind, name, hp: might(kind) }; };
export const kinds = (r, race) => r.shuffle(SIDES[race].team.slice());
// The goals a part of a strike can have. Each takes the place and the people, and gives one or two steps.
// Half way through, a whole wave comes at once (rush).
const GOAL = {
  clear: (r, at, race, o) => [{ do: 'fight', at, text: o.clear ?? 'Clear them out', waves: [r.pick(FIRST[race]), ...r.shuffle(THEN[race].slice()).slice(0, 3), r.pick(LAST[race])] }],
  nests: (r, at, race, o) => [{ do: 'break', at, nests: 7, keep: 5, every: 2.4, rush: r.pick(LAST[race]), kinds: kinds(r, race), text: o.nests ?? 'Burst the seven nests', lines: ['g_nests'] }],
  coils: (r, at, race, o) => [{ do: 'break', at, coils: 7, keep: 5, every: 2.4, rush: r.pick(LAST[race]), kinds: kinds(r, race), text: o.coils ?? 'Break the seven pylons', lines: ['g_coils'] }],
  hold: (r, at, race, o) => [{ do: 'hold', at: { ...at, r: 13 }, secs: 80, keep: 6, every: 2.2, rush: r.pick(LAST[race]), kinds: kinds(r, race), text: o.hold ?? 'Hold the circle until the beacon wakes', lines: ['g_hold'] }],
  carry: (r, at, race, o) => [{ do: 'carry', at, items: around(r, at, 6), keep: 6, every: 2, rush: r.pick(LAST[race]), kinds: kinds(r, race), text: o.carry ?? 'Pick up a power cell', bring: o.bring ?? 'Bring it to the circle', lines: ['g_carry'] }],
  hunt: (r, at, race, o) => [{ do: 'fight', at, text: o.clear ?? 'Clear them out', waves: [r.pick(FIRST[race]), ...r.shuffle(THEN[race].slice()).slice(0, 3)] }, { do: 'hunt', at, wake: 30, big: 1.4, fury: 1, ...cap(r, race), text: 'Break their captain', adds: r.pick(FIRST[race]) }],
  war: (r, at, race) => { const b = r.pick(Object.keys(SIDES).filter((q) => q !== race)), W = war(r, race, b); return [{ do: 'war', at, wake: 24, need: 34, keep: 9, teams: W.teams, text: 'Two peoples fight here. Break whoever stands', lines: ['g_war'] }, { do: 'hunt', at, wake: 40, sides: W.sides, text: 'Break the captain that is left' }]; },
};
// Spots for things to carry: spread around the place, far enough to be a walk and near enough to see.
export const around = (r, at, n) => { const a = r() * 6.283, L = []; for (let i = 0; i < n; i++) { const b = a + i / n * 6.283 + r.range(-0.3, 0.3), d = Math.min(at.r * 0.8, 17) * r.range(0.8, 1); L.push([at.x + Math.sin(b) * d, at.z + Math.cos(b) * d]); } return L; };
// Puts a run together: one goal for each part, never the same twice, then the end of it.
function build(r, w, race, parts, end, words = {}) {
  const k = turn(r, w, race); w.bite *= words.bite ?? 1.15; w.press = 2; // press: more of them shoot at once, and who falls again and again has less time to be helped up
  let bag = r.shuffle(Object.keys(GOAL)); const L = []; for (const P of parts) { const can = bag.filter((g) => !P.no?.includes(g)), g = can[0] ?? 'clear', S = GOAL[g](r, P.at, P.race ?? race, { ...words, ...P }); bag = bag.filter((q) => q !== g); if (P.lines) S[0].lines = [...P.lines, ...(S[0].lines ?? [])]; if (P.opens) S.at(-1).opens = P.opens; if (k === 'captains' && g !== 'hunt' && g !== 'war') { const o = S.at(-1), open = o.opens; delete o.opens; S.push({ do: 'hunt', at: P.at, wake: 30, big: 1.3, fury: 1, ...cap(r, P.race ?? race), text: 'Break their captain', ...(open ? { opens: open } : {}) }); } L.push(...S); } return [...L, ...end];
}
const at = (x, z, r) => ({ x, z, r }), spoils = (x, z, lines) => ({ do: 'chest', at: at(x, z, 8), kind: 'strike', wait: 1, text: 'Open the crate', lines });
export const STRIKES = [
  { id: 'sGarden', strike: 1, name: 'The Garden Remembers', map: 'jungle', start: [0, 106, 0], guns: ['raven'], tale: 'The old garden still makes the air Tether breathes. Something has wrapped itself around its heart, and it is learning to breathe back.', says: { start: ['a_hail', 'a_bo'], won: ['a_won', 'a_won2'] },
    steps: (r, w) => build(r, w, 'reef', [
      { at: r.pick([at(-60, 54, 22), at(64, 50, 21)]), lines: ['a_first'] },
      { at: r.pick([at(4, 18, 24), at(-76, -30, 22)]) },
      { at: at(76, -26, 22), race: r() < 0.6 ? 'stone' : 'reef' }, { at: at(0, -76, 27) },
    ], [
      { do: 'boss', at: { ...at(0, -76, 30), y: 0 }, stand: [0, -76], back: [0, -48], kind: 'oldbloom', hp: 1.8, text: 'Break the Old Bloom', lines: ['a_near'], says: ['a_boss'], stages: ['a_half', 'a_low'] }, spoils(0, -58, ['a_won', 'a_won2']) ], { bite: 1.65 }) },
  { id: 'sCount', strike: 1, name: 'The Last Assessment', map: 'tide', start: [0, 111, 0], guns: ['kestrel', 'wren'], tale: 'Machines of a dead race have come to weigh the harbour, piece by piece. What they have weighed, they take.', says: { start: ['c_hail', 'c_bo'], won: ['c_won', 'c_won2'] },
    steps: (r, w) => build(r, w, 'stone', [
      { at: r.pick([at(-56, 48, 23), at(66, 58, 20)]), lines: ['c_first'] },
      { at: r.pick([at(6, 14, 26), at(78, -24, 20)]) },
      { at: at(-78, -34, 21), race: r() < 0.6 ? 'stone' : 'glass' }, { at: at(0, -78, 27) },
    ], [
      { do: 'boss', at: at(0, -78, 32), stand: [2, -86], back: [0, -50], kind: 'assayer', hp: 3.2, text: 'Take the Assayer apart', lines: ['c_near'], says: ['c_boss'], stages: ['c_half', 'c_low'] }, spoils(0, -72, ['c_won', 'c_won2']) ]) },
  { id: 'sThrone', strike: 1, name: 'An Empty Chair', map: 'crown', start: [0, 5, 0], guns: ['coot'], tale: 'The Glazier is gone and the Crown stands empty. Two peoples have noticed, and neither of them likes to share.', says: { start: ['e_hail', 'e_bo'], won: ['e_won', 'e_won2'] },
    steps: (r, w) => { const [one, two] = r() < 0.5 ? ['reef', 'stone'] : ['stone', 'reef']; return build(r, w, one, [
      { at: at(2, -44, 21), opens: 1, lines: ['e_first'], no: ['war'] },
      { at: at(-20, -106, 23), opens: 2, race: r.pick([one, two]) },
      { at: at(8, -168, 23), opens: 3, race: two },
    ], [
      { do: 'fight', at: at(0, -236, 26), text: 'Both peoples want the Crown. Empty it', lines: ['e_near'], waves: [r.pick(FIRST[one]), { ...r.pick(FIRST[one]), ...r.pick(FIRST[two]) }, { ...r.pick(THEN[one]), ...r.pick(THEN[two]) }] },
      { do: 'hunt', at: at(0, -236, 26), wake: 4, kind: 'hammer', name: 'The Fair Share', hp: 21, big: 1.55, fury: 1, rage: 6, note: 'Shoot its plates off, or get behind it', note2: 'Two rings now. Jump twice', text: 'Break the one who sat down', says: ['e_boss'], adds: { rifleman: 2, drone: 1 } },
      { do: 'hunt', at: at(0, -236, 26), wake: 40, kind: 'brood', name: 'The Rightful Heir', hp: 19, big: 1.7, fury: 1, rage: 5, note: 'Keep moving. It fills the floor with small ones', note2: 'It spits now. Stay off the acid', text: 'And the one who came to take the chair', lines: ['e_two'], adds: { runner: 3, spitter: 1 } }, spoils(0, -236, ['e_won', 'e_won2']) ]); } },
  { id: 'sBelow', strike: 1, name: 'What Grew Below', map: 'bell', start: [0, 5, 0], guns: ['ibis'], tale: 'Since the bell stopped ringing, something under the ring has started to grow. It likes the quiet. It also bites.', says: { start: ['u_hail', 'u_bo'], won: ['u_won', 'u_won2'] },
    steps: (r, w) => build(r, w, 'reef', [
      { at: at(6, -48, 20), opens: 1, lines: ['u_first'] },
      { at: at(-16, -110, 21), opens: 2, race: r.pick(['reef', 'glass']) },
      { at: at(12, -178, 21), opens: 3 },
    ], [
      { do: 'fight', at: at(0, -246, 20), text: 'Clear the floor over the edge', lines: ['u_near'], waves: [r.pick(FIRST.reef), ...r.shuffle(THEN.reef.slice()).slice(0, 3), r.pick(LAST.reef)] },
      { do: 'hunt', at: at(0, -246, 20), wake: 5, kind: 'shellback', name: 'Grandmother Hull', hp: 42, big: 2.0, fury: 1, rage: 7, note: 'Let it run past you, then shoot its soft side', note2: 'She leaks acid where she runs', text: 'Break Grandmother Hull', says: ['u_boss'], adds: { runner: 3, spitter: 1 } }, spoils(0, -244, ['u_won', 'u_won2']) ], { bite: 1.85 }) },
  { id: 'sThree', strike: 1, name: "Everybody's Harbour", map: 'tide', start: [38, 80, -0.88], guns: ['dipper'], tale: 'Glass, stone and reef have all sent someone to claim the harbour on the same evening. Bo says it is a party. It is not a party.', says: { start: ['p_hail', 'p_bo'], won: ['p_won', 'p_won2'] },
    steps: (r, w) => { const [a, b, c] = r.shuffle(['glass', 'reef', 'stone']), W = war(r, a, b), V = war(r, r.pick([a, b]), c), big = W.sides.map((q) => ({ ...q, hp: Math.round(q.hp * 5.6 * 10) / 10 })); return build(r, w, c, [
      { at: at(66, 58, 20), no: ['war'], lines: ['p_first'] },
      { at: r.pick([at(78, -24, 20), at(6, 14, 26)]), race: r.pick([a, b]), no: ['war'] }, { at: at(-56, 48, 23), race: r.pick([a, b, c]), no: ['war'] },
    ], [
      { do: 'war', at: at(-78, -34, 21), wake: 24, need: 26, keep: 8, teams: V.teams, text: 'Two peoples fight at the Locks. Break whoever stands', lines: ['g_war'] }, { do: 'hunt', at: at(-78, -34, 21), wake: 40, sides: V.sides, text: 'Break the captain that is left' },
      { do: 'war', at: at(0, -78, 28), wake: 24, need: 32, keep: 9, teams: W.teams, text: 'The last of them meet at the Breaker. Go and spoil it', lines: ['p_near'] },
      { do: 'hunt', at: at(0, -78, 28), wake: 50, big: 1.7, fury: 1, rage: 5.5, sides: big, note: 'It won. Take that away from it', note2: 'It calls fire from above. Keep moving', text: 'Break whoever won', says: ['p_boss'], adds: { splinter: 2, runner: 2, rifleman: 1 } }, spoils(0, -72, ['p_won', 'p_won2']) ]); } },
];
// Spoken lines of the strikes, as in LINES: id: [who, text].
export const STRIKE_LINES = {
  // The raid's bells, since they are broken and no longer answered.
  b_bells: ['quill', 'Four small bells hold that door. One of them glows. Break it while it does, please.'], b_good: ['quill', 'One. I never liked that one. It was flat.'], b_shut: ['quill', 'It is shut, and nothing will hurt it. But its bells are only bells. Break the ones that glow.'], b_three: ['quill', 'One more silence, and it ends. It is putting up more bells.'],
  // Goals that any strike can ask for.
  g_nests: ['ilse', 'Nests. If you leave them, they fill up again. So do not leave them.'], g_coils: ['bo', 'See those pylons? They are drinking the power out of the floor. Rude. Break them.'], g_hold: ['ilse', 'There is an old beacon under you. Give it time, and stand still. Well. Stand near.'], g_carry: ['bo', "Power cells! Just walk over one and grab it. It's warm. That's normal. That's probably normal."], g_war: ['ilse', 'They are fighting each other down there. Do not take sides. Take both.'],
  // The Garden Remembers
  a_hail: ['ilse', 'Every breath you have taken on Tether came out of that garden. This morning it tasted of flowers.'], a_bo: ['bo', "I liked it! For about a minute. Then I sneezed out something with legs."], a_first: ['quill', 'I remember when children were allowed to plant things here. I think some of them are still growing.'], a_near: ['ilse', 'The old heart is ahead. That was one tree, once. Go carefully.'], a_boss: ['quill', 'It is not angry. It is only hungry, and very old. I am sorry. Please break it anyway.'], a_half: ['bo', 'It noticed you! More arms! Why does it have more arms?'], a_low: ['ilse', 'Two buds at a time now. It is running out of things to hide behind.'], a_won: ['ilse', 'The air is clearing. I can smell the kettle again. Good work.'], a_won2: ['bo', "I kept the thing with legs, by the way. Her name is Susan."],
  // The Last Assessment
  c_hail: ['ilse', 'Machines in the harbour. Not ours. Nobody has switched those on for longer than the ring has been broken.'], c_bo: ['bo', "They're weighing the houses, Ilse. One of them picked up a boat and wrote something down."], c_first: ['quill', 'They are assessors. They count what a dead world is worth, and then they take it away. I used to know one. He was very fair.'], c_near: ['ilse', 'The big one is under the wave. It has finished counting. Do not let it start carrying.'], c_boss: ['quill', 'The Assayer. It has just looked at you. It says you are worth eleven silver.'], c_half: ['bo', "It's limping! Take another leg! That sounds awful. Take another leg!"], c_low: ['ilse', 'Its furnace is running hot. A little more and it cannot close it again.'], c_won: ['ilse', 'It is down. The harbour stays where it is, and nobody owes anybody anything.'], c_won2: ['quill', 'I have corrected its notes. You are worth at least fourteen.'],
  // An Empty Chair
  e_hail: ['ilse', 'You broke the Glazier, and left a very good chair with nobody in it. That was going to be a problem sooner or later.'], e_bo: ['bo', "Two sets of monsters are fighting over who sits in it. I've been to weddings like that."], e_first: ['ilse', 'They hold the steps already. Go up through them.'], e_near: ['ilse', 'The Crown. Someone got there first, and it is not planning to get up.'], e_boss: ['quill', 'That machine is called the Fair Share. It believes that all of it is its fair share.'], e_two: ['bo', "And here comes the other one! Bigger! Wetter! Oh, I don't like that one at all."], e_won: ['ilse', 'Good. Nobody sits up there. I like it best that way.'], e_won2: ['quill', 'I sat in it once, when no one was looking. It is not very comfortable.'],
  // What Grew Below
  u_hail: ['ilse', 'You made it quiet down there. Something liked the quiet. The last stair is full of roots.'], u_bo: ['bo', "Every time we fix a thing, a worse thing moves in. It's like my old flat."], u_first: ['quill', 'Please watch the plants. Some of them are watching you.'], u_near: ['ilse', 'The floor over the edge. Whatever took it over is very large, and it is not moving yet.'], u_boss: ['bo', "That's a shell. That's ONE shell. Ilse, it's as big as the workshop!"], u_won: ['ilse', 'She is down. Leave the shell. No, Bo, we are not keeping the shell.'], u_won2: ['bo', 'We are absolutely keeping the shell.'],
  // Everybody's Harbour
  p_hail: ['ilse', 'Glass, stone and reef, all in one harbour, all this evening. They have each decided it belongs to them.'], p_bo: ['bo', "So it's a party! No? Not a party. Okay. Bring grenades to the not-party."], p_first: ['ilse', 'Start in the Rain Garden. One side has dug in there already.'], p_near: ['quill', 'The last of them are meeting under the wave to settle it. I would like it if you settled it instead.'], p_boss: ['ilse', 'That is the one that won. Congratulate it.'], p_won: ['ilse', 'The harbour belongs to nobody again. That is how I like my harbours.'], p_won2: ['bo', 'Best party ever. I stayed inside the whole time.'],
  // The quick job.
  q_go1: ['bo', "Quick one! Three little jobs, then a crate. You'll be back before my tea is cold."], q_go2: ['ilse', 'Three small jobs, all of them close together. In and out.'], q_go3: ['bo', 'Got five minutes? Good. I need about four and a half of them.'],
  q_won1: ['bo', 'Done already? I was still looking for the kettle! Go on, take the crate.'], q_won2: ['ilse', 'That was quick, and it helped. The crate is yours.'], q_won3: ['bo', 'See? Five minutes. Anybody can save a bit of the world in five minutes.'],
  // Moments of the last hour that hang in the Green Lung.
  h9: ['held', 'Hold the lift, please! I have the seedlings. All right. All right, I will take the stairs.'], h10: ['held', 'This row is beans, this row is beans, and this row is a surprise. It is also beans.'], h11: ['held', 'They light up when you sing to them. Go on. Nobody is listening.'], h12: ['held', 'Grandad says this tree will outlive all of us. He says it like it is good news.'],
  h13: ['held', 'There is a crack in the dome. A small one. I am sure somebody has already reported it.'], h14: ['held', 'Shh. The little ones are asleep. You can count the pots, if you are quiet.'], h15: ['held', 'If you can hear the glass, run to the middle. The middle is the safest. Run to the tree.'], h16: ['held', 'I shut the inner doors. The air stays in here. Tell them the garden is still breathing.'],
  // The two peoples in the open zones.
  war1: ['ilse', 'Two kinds of trouble have found each other. Go and be the third.'], war2: ['bo', "They're fighting EACH OTHER! Quick, before they make up!"], j_go1: ['quill', 'The garden is awake. It has always been a light sleeper.'], j_go2: ['ilse', 'Watch the plants that do not sway. Those are not plants.'], j_go3: ['bo', "It's so pretty in there! Don't touch anything. Don't smell anything. Have fun!"],
};
