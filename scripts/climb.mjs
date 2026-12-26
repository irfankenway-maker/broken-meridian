// Plays one danger level after another and wears what it finds: node scripts/climb.mjs [seed] [skill] [levels] [rule]
// Shows whether finds keep up with the danger, and how hard each level feels.
import { Land } from '../src/sim/land.js';
import { World } from '../src/sim/world.js';
import { Bot } from '../src/sim/bot.js';
import { START, tuned } from '../src/sim/arms.js';
const [seed = 1, skill = 0.6, levels = 8, rule = 'normal', from = 1] = process.argv.slice(2);
const land = new Land(), first = {}, bag = START(), worn = bag.worn;
const worth = (it) => (it.slot ? it.power + it.r : (() => { const g = tuned(it); return it.power * 1 + it.r * 0.8 + (g.dmg ? 0 : 0); })());
for (let danger = +from; danger <= +levels; danger++) {
  const w = new World({ land, worn, danger, seed: +seed * 100 + danger, rule, first }), b = new Bot(w, +skill);
  let sim = 0;
  while ((sim += 1 / 60) < 900 && !(w.over && !w.drops.length && !w.tables.length && w.chests.every((c) => c.open > 4))) {
    w.step(1 / 60, b.input(1 / 60));
    for (const s of w.said) if (s.t === 'got') {
      const it = s.item, k = it.slot && it.slot !== 'gun' ? it.slot : worth(worn.a) < worth(worn.b) ? 'a' : 'b';
      if (!worn[k] || worth(it) > worth(worn[k])) { worn[k] = it; w.dress(); }
    }
    w.said.length = 0;
  }
  if (!w.over) console.log('  at', w.place, w.wave, w.state, [w.p.x, w.p.y, w.p.z].map((v) => v.toFixed(1)).join(), 'drops', w.drops.map((d) => [d.x, d.y, d.z].map((v) => v.toFixed(1)).join()).join(' '), 'chests', w.chests.map((c) => c.open.toFixed(0) + '@' + c.x + ',' + c.z).join(' '), 'foes', w.foes.map((f) => `${f.kind}@${f.x.toFixed(1)},${f.y.toFixed(1)},${f.z.toFixed(1)} ${f.sees} ${f.seen.toFixed(0)} ${f.act}`).join(' '), 'queue', w.queue.length);
  w.leave();
  console.log(`danger ${danger} ${w.twist ?? '-'} ${w.over ? 'won' : 'NOT WON'} ${Math.round(w.score.time)}s deaths ${w.score.deaths} level ${w.level} power ${w.p.power.toFixed(1)} finds ${w.score.finds.map((f) => f.r).sort().reverse().join('')} guns ${worn.a.base}${worn.a.r}/${worn.b.base}${worn.b.r}`);
}
