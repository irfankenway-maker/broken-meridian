// Writes a whole living fight down as text and brings it back exactly as it was: the same place, the same health, the same rounds, the same enemies in the middle of the same step.
// Everything that lives in a world is plain data (see docs/0.7.md), so this only walks through it. What never changes (kinds, guns, missions, the land) is not written down but pointed at.
//   freeze(w)                 the text
//   thaw(text, land, own)     the world again, or null if the text is from another version or another land. own: { worn, first } of the save, so that both go on being the same thing.
//   peek(text)                { map, job, run, secs, text } without bringing anything back, or null. text: one sentence about what you were doing.
// The land has to be the same one: for the Long Fall lay out the piece of `run` first. Let the old world leave() the land before the new one plays on it.
import { World, RULES, TWISTS, WAVES } from './world.js'; import { Zone, SIDES } from './zone.js'; import { Fall } from './fall.js'; import { Station } from './station.js'; import { Job } from './jobs.js'; import { Foe, KIND, count } from './foes.js'; import { Mate, MATES, frame } from './mate.js'; import { Other } from './others.js';
import { GUNS, MAKERS, PERKS, seen } from './arms.js'; import { CLASSES } from './classes.js'; import { HOURS } from './hours.js'; import { MISSIONS, RAID } from './story.js'; import { STRIKES } from './strikes.js'; import { QUICK } from './quick.js'; import { body } from '../glass/bodies.js'; import { dice } from '../rng.js';
// FORMAT goes up by one when a fight written by an older version could not be played on, for example when something in a world has changed its meaning. A fight from another version of the game with the same FORMAT is tried out for a second first.
export const FORMAT = 1, VERSION = `${FORMAT}:${typeof __VERSION__ === 'undefined' ? 'dev' : __VERSION__}`;
const CLASS = { World, Zone, Fall, Station, Job, Foe, Mate, Other }, NAME = new Map(Object.entries(CLASS).map(([k, C]) => [C.prototype, k]));
// Anything new with a class of its own that lives in a world has to be made known here.
export const known = (name, C) => { CLASS[name] = C; NAME.set(C.prototype, name); };
const ARRAYS = { f: Float32Array, b: Uint8Array, i: Int32Array, h: Uint16Array };
const ROOTS = { KIND, GUNS, CLASSES, RULES, TWISTS, WAVES, SIDES, MATES, MAKERS, PERKS, HOURS, MISSIONS, RAID, STRIKES, QUICK };
// --- What is pointed at ---
function walk(M, o, path, deep) { if (!o || typeof o !== 'object' || ArrayBuffer.isView(o) || M.has(o)) return; M.set(o, path); if (!deep) return; for (const k of Object.keys(o)) walk(M, o[k], `${path}/${k}`, deep - 1); }
let tables = null; const lands = new WeakMap();
const fixed = () => { if (!tables) { tables = new Map(); for (const k in ROOTS) walk(tables, ROOTS[k], k, 9); } return tables; };
// Boxes that belong to the land come first and stay; those of crates and barriers come after them and belong to a world.
const own = (b) => b.part === 'veil' || (b.part === 'chest' && !b.T);
function placed(land) { let M = lands.get(land); if (!M) { M = new Map(); M.set(land, 'land'); walk(M, land.map, 'land/map', 9); land.boxes.forEach((b, i) => { if (!own(b)) M.set(b, `land/boxes/${i}`); }); land.things.forEach((t, i) => M.set(t, `land/things/${i}`)); lands.set(land, M); } return M; }
const find = (path, land) => { let o = null; for (const k of path.split('/')) o = o === null ? (k === 'land' ? land : ROOTS[k]) : o?.[k]; if (!o) throw new Error(`gone: ${path}`); return o; };
// --- Numbers in rows, as short text ---
const pack = (A) => { const u = new Uint8Array(A.buffer, A.byteOffset, A.byteLength); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
const unpack = (C, t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new C(u.buffer); };
// Not worth keeping: what was said and heard already, and scratch paper. Bodies are looked up again by their kind.
const DROP = { World: new Set(['said', 'tmp', 'tmp2', 'quiet', 'swept']), Foe: new Set(['b', 'pieces']), Mate: new Set(['body']) };
// How a value is written: a number, a text or yes and no as they are; [n] is thing number n, ['path'] something fixed, [] nothing at all, ['#..'] a number that has no text of its own.
export function freeze(w, strict = false) {
  const T = fixed(), L = placed(w.land), ids = new Map(), list = [], out = [];
  const ref = (o) => { const p = T.get(o) ?? L.get(o); if (p !== undefined) return [p]; let n = ids.get(o); if (n === undefined) { ids.set(o, (n = list.length)); list.push(o); } return [n]; };
  const val = (v) => { switch (typeof v) { case 'number': return v === 0 && 1 / v < 0 ? ['#-0'] : Number.isFinite(v) ? v : [`#${v}`]; case 'string': case 'boolean': return v; case 'object': return v === null ? null : ref(v); case 'function': if (v.at && v.pick) return ref(v); if (strict) throw new Error('a function lives in the world'); return []; default: return []; } };
  ref(w); for (let n = 0; n < list.length; n++) {
    const o = list[n]; if (typeof o === 'function') { out.push({ $: 'dice', v: o.at() }); continue; } if (Array.isArray(o)) { const A = new Array(o.length); for (let i = 0; i < o.length; i++) A[i] = val(o[i]); out.push(A); continue; }
    if (ArrayBuffer.isView(o)) { out.push({ $: `row ${Object.keys(ARRAYS).find((k) => o instanceof ARRAYS[k])}`, v: pack(o) }); continue; }
    if (o instanceof Set) { out.push({ $: 'set', v: [...o].map(val) }); continue; } if (o instanceof Map) { out.push({ $: 'map', v: [...o].map(([k, v]) => [val(k), val(v)]) }); continue; }
    const P = Object.getPrototypeOf(o), plain = P === Object.prototype || P === null, name = plain ? '' : NAME.get(P); if (name === undefined) { if (strict) throw new Error(`nobody knows ${P?.constructor?.name}`); out.push({}); continue; }
    const Q = {}; if (name) Q.$ = name; const D = o instanceof World ? DROP.World : o instanceof Mate ? DROP.Mate : DROP[name]; for (const k of Object.keys(o)) if (!D?.has(k)) Q[k] = val(o[k]); out.push(Q);
  }
  return JSON.stringify({ v: VERSION, head: head(w), ids: count(), boxes: w.land.boxes.filter(own).map((b) => ids.get(b) ?? -1).filter((n) => n >= 0), all: out });
}
const open = (text) => { try { const q = typeof text === 'string' ? JSON.parse(text) : null; return String(q?.v).split(':')[0] === String(FORMAT) && Array.isArray(q.all) && q.head ? q : null; } catch { return null; } };
export function thaw(text, land, mine = {}) { const Q = open(text); return Q && (Q.v === VERSION || works(text, land, mine)) ? bring(text, land, mine) : null; }
// Written by another version: play a second of it on the side. If anything breaks, it does not come back, but the finds do, see finds().
function works(text, land, mine) { const w = bring(text, land, structuredClone(mine)); if (!w) return false; let ok = true; try { const p = w.p, I = { mx: 0, mz: 0, yaw: p.yaw, pitch: p.pitch, assist: 0 }; for (let i = 0; i < 40 && ok; i++) { w.step(1 / 30, { ...I, fire: i % 8 < 4 }); ok = [p.x, p.y, p.z, p.hp, p.sh, w.t].every(Number.isFinite); } freeze(w); } catch (e) { console.warn('This fight is from another version:', e.message); ok = false; } try { w.leave(); } catch { ok = false; } return ok; }
// Everything in the text that looks like a find, whatever version wrote it. What was in the bag already is known by its number.
export function finds(text) { try { const A = JSON.parse(text).all, val = (v) => (Array.isArray(v) ? (typeof v[0] === 'number' ? (Array.isArray(A[v[0]]) ? A[v[0]].map(val) : null) : null) : v), old = new Set((A[A[0]?.finds?.[0]] ?? []).map((v) => v?.[0])); return A.filter((q, i) => q && !Array.isArray(q) && q.id && q.slot && q.st && !old.has(i)).map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, val(v)]))); } catch { return []; } }
function bring(text, land, mine = {}) {
  const Q = open(text); if (!Q || !land || Q.head.land !== land.map.id) return null; let made; const N = Q.all;
  try {
    made = N.map((q) => { if (Array.isArray(q)) return new Array(q.length); switch (q.$) { case undefined: return {}; case 'dice': { const r = dice(1); r.at(q.v); return r; } case 'set': return new Set(); case 'map': return new Map(); } if (q.$.startsWith('row ')) return unpack(ARRAYS[q.$[4]], q.v); if (!CLASS[q.$]) throw new Error(`unknown ${q.$}`); return Object.create(CLASS[q.$].prototype); });
    const val = (v) => { if (v === null || typeof v !== 'object') return v; const k = v[0]; if (k === undefined) return undefined; if (typeof k === 'number') return made[k]; return k[0] === '#' ? Number(k.slice(1)) : find(k, land); };
    N.forEach((q, n) => { const o = made[n]; if (Array.isArray(q)) { for (let i = 0; i < q.length; i++) o[i] = val(q[i]); return; } if (q.$ === 'set') { for (const v of q.v) o.add(val(v)); return; } if (q.$ === 'map') { for (const [k, v] of q.v) o.set(val(k), val(v)); return; } if (q.$ === 'dice' || q.$?.startsWith('row ')) return; for (const k in q) if (k !== '$') o[k] = val(q[k]); if (q.id && q.slot && q.st) seen(q.id); });
    for (const o of made) if (o instanceof Foe) { o.b = body(o.kind); o.pieces = o.b.M.pieces; } else if (o instanceof Mate) o.body = frame(o.shape ?? o.id);
  } catch (e) { console.warn('This fight cannot be brought back:', e.message); return null; }
  // The crates and the barriers stand in the way again.
  for (const n of Q.boxes) { const b = made[n]; land.boxes.push(b); for (const c of land.cells) c.push(b); }
  count(Q.ids); const w = made[0]; w.said = []; if (mine.first) w.first = w.opt.first = mine.first; if (mine.worn) { w.worn = w.opt.worn = mine.worn; w.dress(); } return w;
}
export function peek(text) { const Q = open(text); return Q ? Q.head : null; }
// --- One sentence for the button that carries on ---
const low = (s) => (s ? s[0].toLowerCase() + s.slice(1) : '');
function head(w) {
  const M = w.opt.mission ?? w.tale, J = w.job ?? null, E = w.event, map = w.land.map.id, run = w.run ?? null, place = w.places[w.place]?.name, name = w.land.map.name, h = { map, land: map, job: M?.id ?? null, secs: Math.round(w.score.time) }; if (run) { h.run = JSON.parse(JSON.stringify(run)); h.map = 'fall'; }
  const cap = (t) => t && t[0].toUpperCase() + t.slice(1), called = M?.quick ? 'a quick job' : M?.name, todo = J && !J.over ? J.big?.name ? `fighting ${J.big.name}` : low(J.text) : ''; let s;
  if (w.home) s = 'You were at home, on Tether Station.'; else if (run) s = w.over ? `You had reached depth ${run.depth} of the Long Fall.` : J && !J.over ? `You were on the Long Fall, depth ${run.depth}${todo ? `: ${todo}` : ''}.` : `You were on the Long Fall, depth ${run.depth}, about to jump on.`;
  else if (M) s = w.over ? `You had just finished ${called}.` : `You were in the middle of ${called}${todo ? `: ${todo}` : ''}.`; else if (E && !E.over && E.d < 60) s = `You were at ${place ?? name}: ${low(E.text) || low(E.name)}.`; else if (w.zone) s = `You were walking around ${place ?? name}.`; else s = w.over ? 'You had just won the Crown.' : `You were on your way up the Crown${place ? `, at ${place}` : ''}.`; h.text = s.replace(/\.\.$/, '.'); h.short = M && !w.over && todo ? `${cap(todo)}.`.replace(/\.\.$/, '.') : h.text; return h;
}
