// Dice that always fall the same way for the same seed.
export function dice(seed) {
  let a = (seed >>> 0) || 1;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.at = (v) => (v === undefined ? a : (a = v | 0)); // where the dice are, and how to put them back there
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (list) => list[Math.floor(r() * list.length)];
  r.shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; } return list; };
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  return r;
}
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
