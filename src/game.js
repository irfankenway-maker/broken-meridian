// One game: the land, the fight, the picture. It knows nothing about menus; those listen to `say`.
import { Land } from './sim/land.js';
import { World } from './sim/world.js';
import { View } from './gfx/view.js';
import { prof } from './save.js';

export class Game {
  constructor(canvas, level) { this.view = new View(canvas, level); this.w = null; this.said = []; this.ears = []; }
  async load(url, tell) { this.land = new Land(); this.fresh({ quiet: true }); await this.view.load(this.land, url, tell); await this.view.warm(this.w); }
  // A new run on the same land. quiet: only something to look at behind the menu.
  fresh({ danger = 1, rule = 'normal', seed = 1, first = {}, worn = prof().worn, twist, quiet = false } = {}) { this.w?.leave(); this.view.stage?.clear(); this.view.reset(); this.w = new World({ land: this.land, worn, danger, seed, rule, first, twist }); this.quiet = quiet; return this.w; }
  hear(fn) { this.ears.push(fn); }
  // Moves everything on by dt real seconds.
  step(dt, input) { const w = this.w; w.step(dt, input); const said = w.said.splice(0); this.view.hear(w, said); for (const f of this.ears) f(said, w); return said; }
  show(dt, look = [0, 0]) { this.view.update(dt, this.w, look); this.view.paint(); }
}
