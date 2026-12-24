// Who speaks when. Story lines wait for each other; small remarks are only made when nobody else is talking. Every line is shown as text, too, with the name of the one who says it.
import { LINES, WHO, BARKS, secs } from './sim/story.js';
export class Talk {
  constructor(hud, sound) { this.hud = hud; this.sound = sound; this.q = []; this.now = null; this.t = 0; this.gap = 0; this.quietT = 0; this.last = {}; this.said = {}; }
  // told: part of the story, so it waits its turn. Otherwise it is dropped when somebody is already speaking.
  say(id, told) { if (!LINES[id]) return; if (!told && (this.now || this.q.length || this.quietT > 0)) return; if (this.now === id || this.q.some((o) => o.id === id)) return; this.sound.ready(id); this.q.push({ id, told, wait: 0.8 }); }
  // One of the small remarks that go with something, never the same twice in a row.
  bark(kind, chance = 1) { const L = BARKS[kind]; if (!L || Math.random() > chance) return; const pick = L.filter((id) => id !== this.last[kind]), id = pick[Math.floor(Math.random() * pick.length)] ?? L[0]; this.last[kind] = id; this.say(id); }
  get busy() { return !!this.now || this.q.length > 0; }
  // While the game is paused nobody speaks. The line starts again afterwards.
  hold() { this.paused = true; const id = this.now; this.cut(); if (id) this.q.unshift({ id, told: 1, wait: 0.8 }); }
  // Drops lines that are waiting and no longer true.
  drop(L) { this.q = this.q.filter((o) => !L.includes(o.id)); }
  stop() { this.paused = false; this.q = []; this.cut(); this.quietT = 0; }
  // ended: called with a line that was heard, or nearly.
  cut() { if (this.now && this.t < this.len * 0.3) this.ended?.(this.now); if (this.src) { this.sound.hushVoice(this.src); this.src = null; } if (this.now) { this.now = null; this.hud.talk(null); } }
  update(dt) {
    if (this.paused) return;
    this.quietT = Math.max(0, this.quietT - dt); if (this.now) { this.t -= dt; if (this.t > 0) return; this.ended?.(this.now); this.now = null; this.src = null; this.gap = this.q.length ? 0.28 : 0.9; this.quietT = 7; if (!this.q.length) this.hud.talk(null); return; }
    if ((this.gap -= dt) > 0) return; const o = this.q[0]; if (!o || (!this.sound.ready(o.id) && (o.wait -= dt) > 0)) return; this.q.shift(); this.now = o.id; const v = this.sound.voice(o.id); this.src = v?.src ?? null; this.t = this.len = v?.secs ?? secs(o.id); this.hud.talk(WHO[LINES[o.id][0]], LINES[o.id][1], this.t);
  }
}
