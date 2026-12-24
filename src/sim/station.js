// Home between two drops. The same walking as everywhere, but no hunters, no guns, and three people who have something to say.
import { World } from './world.js';
const OFF = { fire: false, fireHit: false, aim: false, field: false, rewind: false, ult: false, reload: false, swap: false };
export class Station extends World {
  begin() { this.home = true; this.state = 'home'; this.people = this.land.map.people.map((q) => ({ ...q, met: 0, d: 99 })); this.close = null; this.speaker = null; }
  // Everything that belongs to a fight is out of reach. The button that reloads talks to people instead.
  tick(real, i) { this.use = i.reload || this.tap; this.tap = false; super.tick(real, { ...i, ...OFF }); }
  harm() {}
  direct() {
    const p = this.p; let best = null; for (const q of this.people) { q.d = Math.hypot(q.x - p.x, q.z - p.z); const to = Math.atan2(-(q.x - p.x), -(q.z - p.z)), off = Math.abs(((to - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (q.d < q.r && (off < 1.15 || q.d < 1.6) && (!best || q.d < best.d)) best = q; if (q.d < q.r && !q.met && q.id !== 'gate') { q.met = 1; this.say('meet', { who: q.id }); } }
    if (best !== this.close) { this.close = best; this.say('close', { who: best }); } if (this.use && best) { this.use = false; this.say('use', { who: best }); }
  }
}
