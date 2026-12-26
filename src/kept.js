// The fight you left, on this device: one for your story and one for Free Play. Written down whenever you pause, look away, finish a part, and now and then while it is quiet.
import { save, prof, whole } from './save.js';
import { freeze, thaw, peek, finds } from './sim/keep.js';
import * as gear from './gear.js';
const key = (m = save.mode) => `broken-meridian-fight-${m}`, heads = {}, mine = {}, S = () => globalThis.localStorage;
export const text = () => { try { return S().getItem(key()); } catch { return null; } };
// What it was: { map, land, job, secs, run?, text }, or null.
export function kept() { const m = save.mode; if (heads[m] === undefined) heads[m] = peek(text()); return heads[m]; }
export function write(w) { let t = null; try { t = freeze(w); } catch (e) { console.warn('This fight cannot be kept:', e.message); } if (!t) return false; try { S().setItem(key(), t); } catch { return false; } heads[save.mode] = peek(`${t.slice(0, t.indexOf(',"ids":'))},"all":[]}`); mine[save.mode] = true; return true; }
export function drop(m = save.mode) { try { S().removeItem(key(m)); } catch { /* private window */ } heads[m] = null; mine[m] = false; }
export const forget = () => { drop('climb'); drop('free'); };
// Read from the device and played on from here: from now on it is ours again.
export const taken = () => { mine[save.mode] = true; };
// You start something else instead. What still lay on the ground there goes into your bag, so nothing is lost. land: gives the land it was in.
export function salvage(land) {
  const h = kept(); if (!h) return rescue(); let n = 0; if (!mine[save.mode]) try { const P = prof(), w = thaw(text(), land(h), { worn: P.worn, first: P.first }); if (w) { const have = new Set(gear.all(P).map((i) => i.id)); for (const it of w.sweep()) if (!have.has(it.id)) { gear.keep(P, it); n++; } P.glass += w.owed ?? 0; w.leave(); } else return rescue(); } catch (e) { console.warn('Nothing could be saved from it:', e.message); } drop(); return n;
}
// A fight from an older version that cannot be played on: at least what lay on the ground. Returns how many finds that were.
export function rescue() { const t = text(); if (!t) return 0; let n = 0; const P = prof(); if (!mine[save.mode]) for (const it of finds(t)) if (whole(it) && !gear.has(P, it)) { gear.keep(P, it); n++; } drop(); return n; }
export { thaw };
