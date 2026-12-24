// The big files carry a print of their contents in their name once built (data/people.1a2b3c4d.bin), so a new release never meets old models or sounds that the browser kept.
const N = __FILES__;
export const named = (f) => N[f] || f;
// Everything the other lands need, fetched one by one while the menu is open. After that every journey is quick, and works without a connection.
export async function gather(busy) { if (navigator.connection?.saveData || !navigator.serviceWorker?.controller) return; for (const f of Object.values(__FILES__)) { while (busy()) await new Promise((ok) => setTimeout(ok, 4000)); try { if (!(await caches.match('/' + f))) await (await fetch('/' + f, { priority: 'low' })).arrayBuffer(); } catch { return; } await new Promise((ok) => setTimeout(ok, 150)); } }
