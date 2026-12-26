// Putting on what you just found without leaving the fight. One find is shown at a time, beside what it would replace. A short press shows the next one, holding the button puts on the one you see, and a press right after takes it back.
// If more finds are waiting, the next one comes up by itself a moment later; what you took off is then one press away for a while, and holding puts it back on.
// No screens here, so that it can be tested. hud.js draws it, main.js feeds it.
import { slotFor, takeOn, takeBack } from './gear.js';
export const HOLD = 0.45, TAP = 0.3, BACK = 7, SHOW = 1.1, OLD = 25, LONG = [8, 8, 9, 11, 14];
export class Quick {
  constructor(P) { this.P = P; this.L = []; this.reset(); }
  // A new run: the finds stay, the card goes.
  reset() { this.cur = null; this.done = null; this.t = 0; this.h = 0; this.was = this.spent = false; this.L = this.L.filter((o) => !o.back); }
  mine() { const B = this.P().bag; this.L = this.L.filter((o) => B.includes(o.item) && (!o.back || o.old < OLD || o === this.cur)); return this.L; }
  get left() { return this.mine().filter((o) => o !== this.cur && !o.back).length; }
  // What you took off a moment ago and could still put back on.
  get old() { return this.mine().find((o) => o.back && o !== this.cur)?.item ?? null; }
  // Your locked guns and armour stay on. Which place a find would take, and whether it may.
  slot(it = this.cur?.item) { return it && (it === this.cur?.item && this.cur.back ? this.cur.back : slotFor(it, this.P().worn)); }
  locked(it = this.cur?.item) { return !!this.P().worn[this.slot(it)]?.fav; }
  // A find came in. It waits its turn while you are looking at another one, so that nothing changes under your thumb.
  got(item) { if (this.cur?.item === item) return; this.L = this.L.filter((q) => q.item !== item); const o = { item, seen: 0 }; this.L.unshift(o); if (this.L.length > 6) this.L.pop(); if (!this.cur && !this.done) this.turn(o); }
  turn(o) { this.cur = o; this.t = 0; if (o) o.seen = 1; }
  next() { const L = this.mine(), k = L.indexOf(this.cur); this.turn(L.length ? L[(k + 1) % L.length] : null); }
  // Once a picture. held: the button is down. Says what happened: hold, wear, locked, undo, next, none, gone, or nothing.
  step(dt, held) {
    for (const o of this.L) if (o.back) o.old += dt; if (this.cur && !this.done && !this.P().bag.includes(this.cur.item)) { this.h = 0; this.next(); return 'next'; }
    let out = ''; if (held && !this.was) { this.h = 0; this.spent = false; } this.was = !!held;
    if (held && !this.spent) { this.h += dt; if (!this.done && this.cur && this.h >= HOLD) { this.spent = true; this.h = 0; return this.put(); } if (!this.done && this.cur && this.h - dt < 0.16 && this.h >= 0.16) out = 'hold'; return out; }
    if (!held && this.h > 0) { const tap = this.h < TAP; this.h = 0; if (tap) return this.tap(); }
    if (held) return out; this.t += dt; const wait = this.mine().find((q) => !q.seen);
    if (this.done) { if (wait && this.t >= SHOW) { this.keepOld(); this.turn(wait); return 'next'; } if (this.t < BACK) return out; this.done = null; this.cur = null; } else if (!this.cur || this.t < LONG[this.cur.item.r]) return out;
    this.turn(wait ?? null); return wait ? 'next' : 'gone';
  }
  put() { const P = this.P(), it = this.cur.item, slot = this.slot(it); if (this.locked(it)) return 'locked'; const was = P.worn[slot]; if (!takeOn(P, it, slot)) return ''; this.done = { slot, was, item: it }; this.t = 0; return 'wear'; }
  // The next find is coming: what you took off joins the round behind it.
  keepOld() { const D = this.done; this.done = null; if (D.was && this.P().bag.includes(D.was)) { this.L = this.L.filter((o) => o.item !== D.was && !o.back); this.L.push({ item: D.was, seen: 1, back: D.slot, old: 0 }); } }
  // Taking back works only while that very thing is still where you put it: on the gear page you may have changed it since.
  tap() { if (this.done) { const D = this.done; this.done = null; if (this.P().worn[D.slot] !== D.item || !takeBack(this.P(), D.slot, D.was)) { this.next(); return this.cur ? 'next' : 'gone'; } this.t = 0; return 'undo'; } const was = this.cur; this.next(); return !this.cur ? 'none' : was === this.cur ? '' : 'next'; }
}
