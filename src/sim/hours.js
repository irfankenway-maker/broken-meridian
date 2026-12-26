// Borrowed hours: what you take along from piece to piece on the Long Fall. Each can be taken three times. They last until the Fall lets go of you.
// v: what one, two or three of them are worth (first the value without any). tell: that worth in words.
const pc = (v) => `${Math.round(v * 100)}%`;
export const HOURS = {
  embers: { name: 'Hour of Embers', icon: 'ember', v: [1, 1.25, 1.5, 1.8], tell: (v) => `Hits on the light do ${pc(v - 1)} more damage.` },
  haste: { name: 'The Quick Hour', icon: 'reload', v: [1, 1.12, 1.24, 1.38], tell: (v) => `You fire and reload ${pc(v - 1)} faster.` },
  glass: { name: 'Hour of Glass', icon: 'glass', v: [0, 0.6, 1, 1.5], tell: (v) => `Every enemy you break bursts and cuts the ones around it${v > 1 ? ', deeply' : v > 0.8 ? ', badly' : ''}.` },
  tide: { name: 'Hour of the Tide', icon: 'shield', v: [3.6, 2.5, 1.8, 1.2], tell: (v) => `Your shield starts to fill after ${v} seconds without a hit, and fills faster.` },
  skip: { name: 'The Second Hour', icon: 'dash', v: [0, 1, 2, 3], tell: (v) => `Your class move can be used ${v === 1 ? 'one more time' : `${v} more times`} in a row.` },
  warm: { name: 'The Warm Hour', icon: 'heart', v: [0, 10, 18, 28], tell: (v) => `Every enemy you break gives you ${v} health and shield.` },
  field: { name: 'The Long Hour', icon: 'field', v: [1, 0.75, 0.55, 0.4], tell: (v) => `Your grenade comes back in ${pc(v)} of the time, and reaches further.` },
  noon: { name: 'High Noon', icon: 'ult', v: [1, 1.5, 2, 2.7], tell: (v) => `Your super fills ${pc(v - 1)} faster.` },
  last: { name: 'The Last Hour', icon: 'skull', v: [1, 1.35, 1.65, 2], tell: (v) => `Below half of your health you do ${pc(v - 1)} more damage.` },
  twice: { name: 'The Hour Repeated', icon: 'rewind', v: [0, 5, 4, 3], tell: (v) => `Every ${['', '', '', 'third', 'fourth', 'fifth'][v]} shot is fired again by itself a second later.` },
  held: { name: 'The Held Hour', icon: 'pause', v: [0, 0.14, 0.24, 0.35], tell: (v) => `${pc(v)} of your hits make the enemy slow for a second.` },
  stone: { name: 'Hour of Stone', icon: 'chest', v: [1, 0.88, 0.77, 0.66], tell: (v) => `Everything hurts you ${pc(1 - v)} less.` },
  skim: { name: 'Hour of the Knife', icon: 'rewind', v: [1, 1.5, 2, 2.7], tell: (v) => `Your melee and your class move do ${pc(v - 1)} more damage.` },
  bo: { name: 'Bo\'s Lunch Hour', icon: 'heavy', v: [1, 1.7, 2.4, 3.2], tell: (v) => `Enemies leave heavy rounds ${v} times as often, and heavy guns do ${pc((v - 1) * 0.15)} more damage.` },
  gold: { name: 'The Golden Hour', icon: 'chestbox', v: [0, 1, 2, 3], tell: (v) => `Every crate holds ${v === 1 ? 'one more find' : `${v} more finds`}.` },
};
export const worth = (hours, k) => HOURS[k].v[hours?.[k] ?? 0];
// Three to choose from. Ones you already have come a little more often, so that a run finds its own way of fighting.
export function offer(r, hours, heavy = true, n = 3) {
  const out = []; while (out.length < n) { const L = Object.keys(HOURS).filter((k) => (hours[k] ?? 0) < 3 && !out.includes(k) && (heavy || k !== 'bo')); if (!L.length) break; const w = L.map((k) => (hours[k] ? 1.8 : 1)); let s = w.reduce((a, b) => a + b, 0) * r(), i = 0; while ((s -= w[i]) > 0 && i < L.length - 1) i++; out.push(L[i]); } return out;
}
