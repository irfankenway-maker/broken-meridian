// Which key or controller button does what, and where the buttons sit on a phone. All of it can be changed, and is kept with the settings.
import { save, store } from './save.js';
import { B } from './pad.js';

// Every button has one job, so giving a job another button swaps the two. The menu button and Escape always pause.
export const JOBS = [
  ['fire', 'Fire', B.RT, 'Mouse0'], ['aim', 'Aim', B.LT, 'Mouse2'], ['reload', 'Reload', B.X, 'KeyR'], ['swap', 'Change gun', B.Y, 'KeyX'],
  ['jump', 'Jump. Again in the air for a second jump', B.A, 'Space'], ['crouch', 'Crouch. While sprinting: slide', B.B, 'KeyC'], ['run', 'Sprint', B.L3, 'ShiftLeft'],
  ['dash', 'Class move', B.LB, 'KeyQ'], ['field', 'Grenade', B.RB, 'KeyE'], ['rewind', 'Melee', B.R3, 'KeyF'], ['ult', 'Super', B.UP, 'KeyV'],
  ['heavy', 'Heavy gun', B.RIGHT, 'Digit3'], ['wear', 'Hold: wear the find on the card. Press: next card', B.DOWN, 'KeyG'], ['gear', 'Open your gear', B.VIEW, 'Tab'],
];
const DECK = !!globalThis.window?.deck;
export const PAD_NAMES = ['A', 'B', 'X', 'Y', ...(DECK ? ['L1', 'R1', 'L2', 'R2'] : ['LB', 'RB', 'LT', 'RT']), 'View', 'Menu', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
const WORDS = { Mouse0: 'Left click', Mouse1: 'Wheel click', Mouse2: 'Right click', Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', Tab: 'Tab', Enter: 'Enter', Backquote: '`', CapsLock: 'Caps' };
export const keyName = (c) => WORDS[c] ?? c.replace(/^Key|^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num ');

const base = (i) => Object.fromEntries(JOBS.map((j) => [j[0], j[i]]));
// A job that came with an update takes a free button when you already gave its own to something else.
const SPARE = [[], [], [B.LEFT, B.RIGHT, B.DOWN, B.UP], ['Digit3', 'KeyH', 'KeyB', 'KeyN', 'Digit4']];
export const sane = (q, i, ok) => { const L = base(i); for (const k in L) if (ok(q?.[k])) L[k] = q[k]; if (q) for (const k in L) if (!(k in q) && Object.keys(L).some((o) => o !== k && L[o] === L[k])) L[k] = SPARE[i].find((v) => !Object.values(L).includes(v)) ?? L[k]; const v = Object.values(L); return new Set(v).size === v.length ? L : base(i); };
const okPad = (b) => Number.isInteger(b) && b >= 0 && b < 16 && b !== B.MENU, FIXED = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'KeyP', 'Digit1', 'Digit2'], okKey = (c) => typeof c === 'string' && c.length > 0 && !FIXED.includes(c);
export let map = sane(save.set.pad, 2, okPad), keys = sane(save.set.keys, 3, okKey);
const give = (m, job, v) => { const other = Object.keys(m).find((k) => m[k] === v), was = m[job], n = { ...m, [job]: v }; if (other && other !== job) n[other] = was; return n; };
export function bind(job, b) { if (!okPad(b) || !(job in map)) return false; map = give(map, job, b); save.set.pad = map; store(); return true; }
export function bindKey(job, c) { if (!okKey(c) || !(job in keys)) return false; keys = give(keys, job, c); save.set.keys = keys; store(); return true; }
export function unbind(dev) { if (dev === 'pad') { map = base(2); save.set.pad = null; } else { keys = base(3); save.set.keys = null; } store(); }
export function rebind() { map = sane(save.set.pad, 2, okPad); keys = sane(save.set.keys, 3, okKey); }
// What the player should press for a job, on whatever they are holding.
export const label = (job, dev) => (dev === 'pad' ? PAD_NAMES[map[job]] : dev === 'keys' ? keyName(keys[job]) : JOBS.find((j) => j[0] === job)[1].split('.')[0]);
