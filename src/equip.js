// Putting on what you just found without leaving the fight. One find is shown at a time, beside what it would replace. A short press shows the next one, holding the button puts on the one you see, and a press right after takes it back.
// No screens here, so that it can be tested. hud.js draws it, main.js feeds it.
import { slotFor, takeOn, takeBack } from './gear.js';
export const HOLD = 0.45, TAP = 0.3, BACK = 7, LONG = [8, 8, 9, 11, 14];
export class Quick {
  constructor(P) { this.P = P; this.L = []; this.reset(); }
  // A new run: the finds stay, the card goes.
  reset() { this.cur = null; this.done = null; this.t = 0; this.h = 0; this.was = this.spent = false; }
  mine() { const B = this.P().bag; this.L = this.L.filter((o) => B.includes(o.item)); return this.L; }
  get left() { return this.mine().filter((o) => o !== this.cur).length; }
  // Your locked guns and armour stay on. Which place a find would take, and whether it may.
  slot(it = this.cur?.item) { return it && slotFor(it, this.P().worn); }
  locked(it = this.cur?.item) { return !!this.P().worn[this.slot(it)]?.fav; }
  // A find came in. It waits its turn while you are looking at another one, so that nothing changes under your thumb.
  got(item) { const o = { item, seen: 0 }; this.L.unshift(o); if (this.L.length > 6) this.L.pop(); if (!this.cur && !this.done) this.turn(o); }
  turn(o) { this.cur = o; this.t = 0; if (o) o.seen = 1; }
  next() { const L = this.mine(), k = L.indexOf(this.cur); this.turn(L.length ? L[(k + 1) % L.length] : null); }
  // Once a picture. held: the button is down. Says what happened: hold, wear, locked, undo, next, none, gone, or nothing.
  step(dt, held) {
    if (this.cur && !this.done && !this.P().bag.includes(this.cur.item)) { this.h = 0; this.next(); return 'next'; }
    let out = ''; if (held && !this.was) { this.h = 0; this.spent = false; } this.was = !!held;
    if (held && !this.spent) { this.h += dt; if (!this.done && this.cur && this.h >= HOLD) { this.spent = true; this.h = 0; return this.put(); } if (!this.done && this.cur && this.h - dt < 0.16 && this.h >= 0.16) out = 'hold'; return out; }
    if (!held && this.h > 0) { const tap = this.h < TAP; this.h = 0; if (tap) return this.tap(); }
    if (held) return out; this.t += dt;
    if (this.done) { if (this.t < BACK) return out; this.done = null; this.cur = null; } else if (!this.cur || this.t < LONG[this.cur.item.r]) return out;
    const o = this.mine().find((q) => !q.seen); this.turn(o ?? null); return o ? 'next' : 'gone';
  }
  put() { const P = this.P(), it = this.cur.item, slot = this.slot(it); if (this.locked(it)) return 'locked'; const was = P.worn[slot]; if (!takeOn(P, it, slot)) return ''; this.done = { slot, was, item: it }; this.t = 0; return 'wear'; }
  tap() { if (this.done) { const D = this.done; this.done = null; if (!takeBack(this.P(), D.slot, D.was)) { this.cur = null; return 'gone'; } this.t = 0; return 'undo'; } const was = this.cur; this.next(); return !this.cur ? 'none' : was === this.cur ? '' : 'next'; }
}
