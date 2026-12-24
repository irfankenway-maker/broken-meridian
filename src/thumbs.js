// Where the thumb buttons sit: their own places from the style sheet, mirrored for left hands, plus how far you moved each one.
import { save, store } from './save.js';
import { clamp } from './rng.js';
const FIXED = ['pause', 'gear'];
export const place = {
  all(root, S) { this.root = root; for (const e of root.querySelectorAll('.tb')) { e.style.left = e.style.right = ''; if (S.lefty && !FIXED.includes(e.dataset.b)) { const r = getComputedStyle(e).right; e.style.right = 'auto'; e.style.left = r; } const q = S.thumbs[e.dataset.b]; e.style.transform = q ? `translate(${q.x}vw, ${q.y}vh) scale(${q.s})` : ''; } },
  size(b, d) { if (!b) return; const q = (save.set.thumbs[b] ??= { x: 0, y: 0, s: 1 }); q.s = clamp(+(q.s + d * 0.1).toFixed(2), 0.6, 1.8); store(); },
};
// Dragging the buttons around while the page for it is open.
export function near(root, open, chosen) {
  let f = null; root.addEventListener('pointerdown', (e) => { if (!open()) return; const el = e.target.closest('.tb'); if (!el) return; e.stopPropagation(); e.preventDefault(); const b = el.dataset.b, q = (save.set.thumbs[b] ??= { x: 0, y: 0, s: 1 }); f = { el, q, x: e.clientX, y: e.clientY, x0: q.x, y0: q.y }; el.setPointerCapture(e.pointerId); root.querySelectorAll('.sel').forEach((s) => s.classList.remove('sel')); el.classList.add('sel'); chosen(b); }, true);
  root.addEventListener('pointermove', (e) => { if (!f || !open()) return; const { el, q } = f; q.x = +(f.x0 + (e.clientX - f.x) / innerWidth * 100).toFixed(2); q.y = +(f.y0 + (e.clientY - f.y) / innerHeight * 100).toFixed(2); el.style.transform = `translate(${q.x}vw, ${q.y}vh) scale(${q.s})`; const r = el.getBoundingClientRect(), dx = Math.max(0, 4 - r.left) - Math.max(0, r.right - innerWidth + 4), dy = Math.max(0, 4 - r.top) - Math.max(0, r.bottom - innerHeight + 4); if (dx || dy) { q.x += dx / innerWidth * 100; q.y += dy / innerHeight * 100; el.style.transform = `translate(${q.x}vw, ${q.y}vh) scale(${q.s})`; } }, true);
  const end = () => { if (f) { f = null; store(); } }; root.addEventListener('pointerup', end, true); root.addEventListener('pointercancel', end, true);
}
