// One game: the land, the fight, the picture. It knows nothing about menus; those listen to `say`.
import { Land } from './sim/land.js';
import { World } from './sim/world.js';
import { View } from './gfx/view.js';
import { crown } from './sim/maps/crown.js';
import { tide } from './sim/maps/tide.js'; import { jungle } from './sim/maps/jungle.js';
import { station } from './sim/maps/station.js';
import { bell } from './sim/maps/bell.js';
import { piece, whole } from './sim/maps/fall.js';
import { boss } from './sim/fall.js'; import { thaw } from './sim/keep.js';
import { prof } from './save.js';

export const MAPS = { crown, tide, jungle, station, bell };
export class Game {
  constructor(canvas, level) { this.view = new View(canvas, level); this.w = null; this.said = []; this.ears = []; this.lands = {}; }
  map(id) { return typeof id !== 'string' ? id : (this.lands[id] ??= new Land(MAPS[id])); }
  async load(url, tell, id = 'crown') { this.url = url; this.land = this.map(id); this.fresh({ quiet: true }); await this.view.load(this.land, url, tell); await this.view.warm(this.w); }
  // Goes to another land. The old one stays until everything of the new one has arrived, so a lost connection breaks nothing. Nothing may be drawn while they change places.
  async travel(id, tell) { const land = this.map(id); if (land === this.land) return; const next = await this.view.fetch(land, this.url, tell); this.away = true; this.land = land; this.fresh({ quiet: true }); try { await this.view.travel(land, next, tell); } finally { this.away = false; } }
  // Lays out the next piece of the Long Fall. One that cannot be walked from end to end is thrown away and the next number is tried.
  piece(run) { const q = run.seed * 53 + run.depth; let L = null; for (let i = 0; i < 8; i++) { L = new Land(piece(q + i * 7919, { look: run.way.look, deep: run.depth, boss: boss(run.depth) })); if (whole(L) > 0.8) break; } return L; }
  // A new run on the same land. quiet: only something to look at behind the menu.
  fresh({ danger = 1, rule = 'normal', seed = 1, first = {}, worn = prof().worn, twist, quiet = false, kind = World, ...more } = {}) { this.w?.leave(); this.view.stage?.clear(); this.view.reset(); this.w = new kind({ land: this.land, worn, danger, seed, rule, first, twist, ...more }); this.quiet = quiet; return this.w; }
  // Plays on in a fight that was written down. The land has to be there already. null: it could not be brought back.
  back(text, mine) { this.w?.leave(); this.view.stage?.clear(); this.view.reset(); const w = thaw(text, this.land, mine); if (!w) { this.w = null; this.fresh({ quiet: true }); return null; } this.quiet = false; return (this.w = w); }
  hear(fn) { this.ears.push(fn); }
  // Moves everything on by dt real seconds.
  step(dt, input) { const w = this.w; w.step(dt, input); const said = w.said.splice(0); this.view.hear(w, said); for (const f of this.ears) f(said, w); return said; }
  show(dt, look = [0, 0]) { if (this.away) return; this.view.update(dt, this.w, look); this.view.paint(undefined, !this.w.home); }
}
