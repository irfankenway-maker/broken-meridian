// The three classes: what each can do besides shooting. Each has a class move, a grenade, a melee, a super and its own way of jumping, and each of the first four can work in one of two ways.
// Everything that lasts is plain data in the world (auras, walls, blades, sparks, sun), so a fight can be written down in the middle of it. Nothing here draws or makes a sound.
import { clamp, lerp } from '../rng.js'; import { strength } from './arms.js';
// cd: seconds until a class move, a grenade or a melee is back. n: how often the class move works in a row.
export const CLASSES = {
  strider: { name: 'Strider', kind: 'Fast', element: 'Storm', tint: '#7cc4ff', hue: [0.55, 1.35, 3.4], tale: 'Never where the shot lands. Leaves the air humming.', cd: { dash: 5, field: 18, rewind: 13 }, n: 2, len: 9, jumps: 3, body: [1, 0.95, 1, 1.06],
    jump: ['Third Step', 'Jump three times in a row.'],
    ways: {
      dash: [['Dodge', 'A quick step that nothing can hit. It also reloads the gun in your hands and mends some of your shield.'], ['Live Wire', 'Dodge right through enemies: it hurts and stuns them. It still reloads your gun and mends your shield.']],
      field: [['Forked Grenade', 'Lightning that jumps from enemy to enemy, up to nine times.'], ['Bottled Storm', 'A ball of lightning that hangs in the air and strikes whoever comes near.']],
      rewind: [['Returning Blade', 'A thrown blade. When it kills, it comes straight back to your hand.'], ['Skipping Blade', 'The blade goes on from enemy to enemy, up to three times.']],
      ult: [['Company of Three', 'Two copies of you step out and shoot everything you shoot, almost as hard as you do.'], ['Storm Walk', 'Your two copies strike whoever is near them, and you run faster and dodge without limit.']],
    } },
  bulwark: { name: 'Bulwark', kind: 'Heavy', element: 'Fire', tint: '#ff9a4a', hue: [3.6, 1.35, 0.30], tale: 'Stands in the door. The door is wherever they stand.', cd: { dash: 20, field: 17, rewind: 11 }, n: 1, len: 10, jumps: 2, body: [1.2, 1.1, 1, 0.97],
    jump: ['Boost', 'Your second jump is a strong boost, and you come down with a slam.'],
    ways: {
      dash: [['Wall of Light', 'A tall wall that stops their shots and lets yours through.'], ['Hearthwall', 'A lower wall. Shots you fire through it set enemies on fire.']],
      field: [['Burning Ground', 'The ground where it lands burns for a while.'], ['Hot Coals', 'Bursts hard at once, and burns only for a moment.']],
      rewind: [['Shoulder Charge', 'Rush forward and ram the first enemy in your way. It catches fire.'], ['Run-up', 'You rush further, and straight through the small ones.']],
      ult: [['Hammerfall', 'Press fire to leap up and crash down, again and again.'], ['Falling Sky', 'Fewer crashes, but each one is wider and leaves the ground on fire.']],
    } },
  beacon: { name: 'Beacon', kind: 'Mystic', element: 'Gravity', tint: '#c79bff', hue: [1.9, 0.75, 3.3], tale: 'Everything falls towards something. Lately, towards them.', cd: { dash: 24, field: 21, rewind: 10 }, n: 1, len: 9, jumps: 2, body: [1, 1, 1.35, 1],
    jump: ['Drift', 'Hold jump in the air to float.'],
    ways: {
      dash: [['Kindly Light', 'A circle that heals everybody in it and makes their shots stronger.'], ['Lantern', 'A smaller circle that walks along with you.']],
      field: [['Deep Well', 'Pulls everything near into one point, then bursts.'], ['Falling Up', 'Lifts everything near off the ground, helpless for a while.']],
      rewind: [['Push', 'A wave of force that throws enemies back.'], ['Undertow', 'Pulls enemies to you and slows them down.']],
      ult: [['Small Sun', 'A small sun that goes where you look and burns all it comes near.'], ['Last Light', 'The sun is hotter and shorter, and bursts when it ends.']],
    } },
};
export const ORDER = ['strider', 'bulwark', 'beacon'], SLOTS = ['dash', 'field', 'rewind', 'ult'], SLOT = { dash: 'Class move', field: 'Grenade', rewind: 'Melee', ult: 'Super' };
// How many enemies you have to break with a class before the second way of a power opens.
export const OPENS = { rewind: 25, field: 70, dash: 140, ult: 240 };
const V = (dx, dy, dz) => { const L = Math.hypot(dx, dy, dz) || 1; return [dx / L, dy / L, dz / L]; };
export const near = (w, x, y, z, r, not) => { let best = null, bd = r; for (const f of w.foes) { if (f.dead || f.form > 0.2 || f.taken || not?.includes(f.id)) continue; const d = Math.hypot(f.x - x, f.mid - y, f.z - z) - f.K.r; if (d < bd) { bd = d; best = f; } } return best; };
const push = (f, x, y, z) => { const L = Math.hypot(x, y, z) || 1; return { x: f.x, y: f.mid, z: f.z, dx: x / L, dy: y / L, dz: z / L, piece: -1 }; };

// Nothing is burning yet: at the start of a world, and after you broke.
export const Powers = { start(w) { Object.assign(w, { auras: [], walls: [], blades: [], sparks: [], sun: null }); } };
// A burst of a power: hurts everything in reach, strongest in the middle.
export function blast(w, x, y, z, r, dmg, src, o = {}) {
  for (const f of [...w.foes]) { if (f.dead || f.form > 0.4) continue; const dx = f.x - x, dy = f.mid - y, dz = f.z - z, d = Math.max(0, Math.hypot(dx, dy * 0.6, dz) - f.K.r); if (d > r) continue; const s = push(f, dx, dy + 0.3, dz); s.src = src; s.boom = 1; w.hurt(f, dmg * lerp(1, 0.45, d / r) * (f.K.boss ? 1.5 : 1), s); if (o.burn && !f.dead) ignite(w, f, o.burn); if (o.toss && !f.dead && !f.K.boss) { f.vx += s.dx * o.toss; f.vz += s.dz * o.toss; } }
  for (const m of w.marks) if (!m.dead && Math.hypot(m.x - x, m.y - y, m.z - z) < r + m.r) w.chip(m, dmg * 0.7, { x: m.x, y: m.y, z: m.z, dx: 0, dy: 1, dz: 0, src });
}
// Sets somebody on fire for some seconds. Lasers do this, too.
export function ignite(w, f, secs, k = 1) { if (f.dead || f.mode) return; if (!(f.burn > 0)) w.say('ignite', { foe: f }); f.burn = Math.max(f.burn ?? 0, secs); f.burnK = Math.max(f.burnK ?? 0, k); }
const land = (w, x, y, z) => w.land.floor(x, z, y + 1);
// How far along your view the first enemy stands, when there is one no more than `wide` metres beside it.
const ahead = (w, e, d, far, wide) => { let at = far, foe = null; for (const f of w.foes) { if (f.dead || f.form > 0.2 || f.taken) continue; const x = f.x - e[0], y = f.mid - e[1], z = f.z - e[2], l = x * d[0] + y * d[1] + z * d[2]; if (l > 0.6 && l < at && Math.hypot(x - d[0] * l, y - d[1] * l, z - d[2] * l) < f.K.r + wide) { at = l; foe = f; } } return { at, foe }; };

// --- What each button does ---
const DO = {
  strider: {
    dash(w, p, i, wx, wz, c, s) { const n = Math.hypot(wx, wz); p.dx = n > 0.2 ? wx / n : -s; p.dz = n > 0.2 ? wz / n : -c; p.dash = 0.17; p.vy = Math.max(p.vy, 0); p.slide = 0; p.passed = []; p.sh = Math.min(p.maxSh, p.sh + p.maxSh * 0.28); p.from = [p.x, p.y, p.z]; w.say('dash', { x: p.x, y: p.y, z: p.z, dx: p.dx, dz: p.dz }); if (p.cur !== 'h') { p.ammo[p.cur] = w.gun.mag; p.reload = 0; } },
    field(w) { w.throwIt('fork'); },
    rewind(w, p) { const e = w.eye(); let d = w.aim(0); d = w.lean(e, d, 2.2); const v = 46; w.blades.push({ x: e[0] + d[0] * 0.4, y: e[1] - 0.10 + d[1] * 0.4, z: e[2] + d[2] * 0.4, vx: d[0] * v, vy: d[1] * v, vz: d[2] * v, t: 0, n: 0, hit: [], back: 0 }); p.back = w.cd('rewind'); w.say('blade', { yaw: p.yaw }); },
    ult(w) { w.say('super', { cls: 'strider' }); },
  },
  bulwark: {
    dash(w, p, i, wx, wz, c, s) { const low = w.way('dash'), d = 2.3; let x = p.x - s * d, z = p.z - c * d; const y = land(w, x, p.y, z), W = low ? 4.4 : 5.2, H = low ? 1.45 : 2.7; w.walls.push({ x, y: Math.abs(y - p.y) < 2 ? y : p.y, z, yaw: p.yaw, w: W, h: H, hot: low, t: 0, len: 13, hp: 420 * w.bite, max: 420 * w.bite, hit: 0 }); w.say('wall', { x, y: y + 1, z, yaw: p.yaw }); },
    field(w) { w.throwIt('fire'); },
    rewind(w, p, i, wx, wz, c, s) { p.ram = w.way('rewind') ? 0.62 : 0.42; p.dx = -s; p.dz = -c; p.passed = []; p.slide = 0; p.vy = Math.max(p.vy, 0); p.back = w.cd('rewind'); w.say('charge2', { x: p.x, y: p.y, z: p.z }); },
    ult(w) { w.say('super', { cls: 'bulwark' }); },
  },
  beacon: {
    dash(w, p) { const walk = w.way('dash'); w.auras.push({ kind: 'heal', x: p.x, y: land(w, p.x, p.y, p.z), z: p.z, r: walk ? 3.2 : 4.6, t: 0, len: walk ? 11 : 15, walk }); w.say('circle', { x: p.x, y: p.y, z: p.z, r: walk ? 3.2 : 4.6 }); },
    field(w) { w.throwIt('well'); },
    rewind(w, p, i, wx, wz, c, s) { const pull = w.way('rewind'), R = 9, k = strength(p.power) * w.hr('skim'); p.back = w.cd('rewind'); w.say('push', { x: p.x, y: p.y + 1.2, z: p.z, yaw: p.yaw, pull }); for (const f of [...w.foes]) { if (f.dead || f.form > 0.3) continue; const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz) || 1, front = (-dx * s - dz * c) / d; if (d > R + f.K.r || (front < 0.6 && d > 2) || Math.abs(f.y - p.y) > 4) continue; const S = push(f, dx, 0.6, dz); S.src = 'push'; w.hurt(f, 95 * k * lerp(1, 0.6, d / R), S); if (f.dead || f.K.boss) continue; const v = (pull ? -9 : 15) / Math.sqrt(f.big) * (f.kind === 'warden' ? 0.6 : 1); f.vx = dx / d * v; f.vz = dz / d * v; f.thrown = 0.45; f.daze = Math.max(f.daze, pull ? 2.4 : 1.2); f.play('stagger', 0.9); w.release(f); } for (const b of w.bolts) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; if (d < R && (-dx * s - dz * c) / d > 0.5) b.done = 1; } w.bolts = w.bolts.filter((b) => !b.done); },
    ult(w, p) { const d = w.aim(0), e = w.eye(); w.sun = { x: e[0] + d[0] * 5, y: e[1] + d[1] * 5 + 0.5, z: e[2] + d[2] * 5, t: 0, tick: 0, last: w.way('ult') }; w.say('super', { cls: 'beacon' }); },
  },
};
export const act = (w, k, i, wx, wz, c, s) => DO[w.p.cls][k](w, w.p, i, wx, wz, c, s);

// What happens where a grenade lands.
export function burst(w, g, h) {
  const p = w.p, k = strength(p.power) * (2 - w.hr('field')), alt = w.way('field'), y = Math.max(h.y, w.land.floor(h.x, h.z, h.y + 1)); w.say('nade', { kind: g.kind, x: h.x, y, z: h.z, alt });
  if (g.kind === 'fork') { if (alt) w.auras.push({ kind: 'storm', x: h.x, y: y + 1.7, z: h.z, r: 7.5, t: 0, len: 7, tick: 0.15, k }); else { const f = near(w, h.x, y + 0.6, h.z, 6.5); if (f) w.sparks.push({ at: w.t, x: h.x, y: y + 0.6, z: h.z, f, n: 0, hit: [], dmg: 128 * k, most: 9 }); blast(w, h.x, y + 0.5, h.z, 2.6, 40 * k, 'fork'); } }
  else if (g.kind === 'fire') { blast(w, h.x, y + 0.5, h.z, alt ? 5.6 : 3.6, (alt ? 210 : 70) * k, 'fire', { burn: 3, toss: 4 }); w.auras.push({ kind: 'burn', x: h.x, y, z: h.z, r: alt ? 3.2 : 4.6, t: 0, len: alt ? 2.6 : 8, tick: 0, k }); }
  else w.auras.push({ kind: alt ? 'lift' : 'well', x: h.x, y: y + 1.6, z: h.z, r: alt ? 7 : 9, t: 0, len: alt ? 4 : 3.6, tick: 0, k });
}

// Everything that lasts, once a tick.
export function going(w, real, dt, i) {
  const p = w.p, L = w.land, K = strength(p.power); p.blessed = 0; for (const m of w.mates) m.blessed = 0;
  // Fire on somebody: a little hurt four times a second.
  for (const f of w.foes) if (f.burn > 0 && !f.dead) { f.burn -= dt; f.burnT = (f.burnT ?? 0.25) - dt; if (f.burnT <= 0) { f.burnT = 0.25; w.hurt(f, 7.5 * K * (f.burnK ?? 1) * (f.K.boss ? 1.4 : 1), { x: f.x + w.r.range(-0.3, 0.3), y: f.mid + w.r.range(-0.4, 0.5), z: f.z + w.r.range(-0.3, 0.3), dx: 0, dy: 1, dz: 0, piece: -1, src: 'burn', soft: 1 }); } }
  for (const a of w.auras) {
    a.t += dt; const left = a.len - a.t; if (a.walk && p.alive) { a.x = p.x; a.z = p.z; a.y = L.floor(p.x, p.z, p.y + 0.6); }
    if (a.kind === 'heal') { const inside = (q) => Math.hypot(q.x - a.x, q.z - a.z) < a.r && Math.abs(q.y - a.y) < 2.6; if (p.alive && inside(p)) { p.blessed = 1; p.hp = Math.min(p.maxHp, p.hp + 34 * dt); p.sh = Math.min(p.maxSh, p.sh + 26 * dt); } for (const m of w.mates) if (m.alive && inside(m)) { m.hp = Math.min(m.max, m.hp + m.max * 0.22 * dt); m.blessed = 1; } }
    else if (a.kind === 'burn') { if ((a.tick -= dt) <= 0) { a.tick = 0.4; for (const f of [...w.foes]) if (!f.dead && f.form <= 0.2 && Math.hypot(f.x - a.x, f.z - a.z) < a.r + f.K.r * 0.5 && Math.abs(f.y - a.y) < 2.4) { const S = push(f, 0, 1, 0); S.src = 'burn'; S.soft = 1; w.hurt(f, 20 * a.k, S); ignite(w, f, 1.6); } } }
    else if (a.kind === 'storm') { if ((a.tick -= dt) <= 0) { a.tick = 0.55; const f = near(w, a.x, a.y, a.z, a.r); if (f) { zap(w, [a.x, a.y, a.z], f, 58 * a.k, 'fork'); f.daze = Math.max(f.daze, 0.8); } } }
    else if (a.kind === 'well') { for (const f of w.foes) { if (f.dead || f.K.boss || f.form > 0.2) continue; const dx = a.x - f.x, dz = a.z - f.z, d = Math.hypot(dx, dz); if (d > a.r || Math.abs(f.mid - a.y) > 6) continue; const v = clamp(d * 2.4, 0, 9) / Math.sqrt(f.big); f.vx = dx / (d || 1) * v; f.vz = dz / (d || 1) * v; f.thrown = 0.12; f.daze = Math.max(f.daze, 0.5); } if ((a.tick -= dt) <= 0) { a.tick = 0.3; for (const f of [...w.foes]) if (!f.dead && Math.hypot(f.x - a.x, f.z - a.z) < 3 + f.K.r) { const S = push(f, a.x - f.x, 0.4, a.z - f.z); S.src = 'well'; S.soft = 1; w.hurt(f, 24 * a.k, S); } } if (left <= 0) { blast(w, a.x, a.y - 0.6, a.z, 5.4, 230 * a.k, 'well', { toss: 7 }); w.say('wellend', { x: a.x, y: a.y, z: a.z }); } }
    else if (a.kind === 'lift') { for (const f of w.foes) { if (f.dead || f.K.boss || f.form > 0.2 || f.act === 'leap' || Math.hypot(f.x - a.x, f.z - a.z) > a.r || Math.abs(f.y - a.y) > 6) continue; f.vx *= 0.9; f.vz *= 0.9; f.thrown = 0.12; f.daze = Math.max(f.daze, 0.4); f.float = 0.2; if (f.act !== 'stagger') { f.play('stagger', 0.8); w.release(f); } } if (left <= 0) { blast(w, a.x, a.y - 0.8, a.z, a.r, 85 * a.k, 'well'); w.say('wellend', { x: a.x, y: a.y, z: a.z, alt: 1 }); } }
    if (left <= 0) a.done = 1;
  } if (w.auras.some((a) => a.done)) { for (const a of w.auras) if (a.done) w.say('auraEnd', { a }); w.auras = w.auras.filter((a) => !a.done); }
  for (const v of w.walls) { v.t += dt; v.hit = Math.max(0, v.hit - dt * 4); if (v.t >= v.len || v.hp <= 0) { v.done = 1; w.say('wallEnd', { v, broke: v.hp <= 0 }); } } if (w.walls.some((v) => v.done)) w.walls = w.walls.filter((v) => !v.done);
  // Lightning on its way from one to the next.
  if (w.sparks.length) { for (const q of [...w.sparks]) { if (q.at > w.t) continue; q.done = 1; const f = q.f; if (!f || f.dead) continue; const x = f.x, y = f.mid, z = f.z; zap(w, [q.x, q.y, q.z], f, q.dmg, 'fork'); if (!f.dead) f.daze = Math.max(f.daze, 1.4); const hit = [...q.hit, f.id], n = q.n + 1, g = n < q.most ? near(w, x, y, z, 9.5, hit) : null; if (g) w.sparks.push({ at: w.t + 0.075, x, y, z, f: g, n, hit, dmg: q.dmg * 0.94, most: q.most }); } w.sparks = w.sparks.filter((q) => !q.done); }
  blades(w, dt); sun(w, dt); supers(w, real, i);
}
// One stroke of lightning.
export function zap(w, from, f, dmg, src) { w.say('zap', { from, to: [f.x, f.mid, f.z], foe: f }); const S = push(f, f.x - from[0], f.mid - from[1], f.z - from[2]); S.src = src; w.hurt(f, dmg * (f.K.boss ? 1.6 : 1), S); }
function blades(w, dt) {
  const p = w.p; if (!w.blades.length || dt <= 0) return; for (const b of w.blades) {
    b.t += dt; if (b.back) { const x = p.x - b.x, y = p.y + p.eye - 0.25 - b.y, z = p.z - b.z, L = Math.hypot(x, y, z), v = 30 + b.t * 40; if (L < v * dt + 0.5 || b.t > 3) { b.done = 1; if (b.back === 2) { p.back = 0; w.say('caught'); } continue; } b.x += x / L * v * dt; b.y += y / L * v * dt; b.z += z / L * v * dt; continue; }
    const v = Math.hypot(b.vx, b.vy, b.vz), l = v * dt, h = w.trace(b.x, b.y, b.z, b.vx / v, b.vy / v, b.vz / v, l + 0.1); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 5 * dt;
    if (h.foe && !b.hit.includes(h.foe.id)) { const f = h.foe, k = strength(p.power) * w.hr('skim'), S = { x: h.x, y: h.y, z: h.z, dx: b.vx / v, dy: b.vy / v, dz: b.vz / v, piece: h.piece, ember: h.ember, src: 'blade' }; w.hurt(f, (h.ember ? 300 : 190) * k, S); if (!f.dead) f.daze = Math.max(f.daze, 1.6); w.say('bladehit', { x: h.x, y: h.y, z: h.z, foe: f }); b.hit.push(f.id); b.t = 0; const g = w.way('rewind') && b.hit.length < 4 ? near(w, f.x, f.mid, f.z, 13, b.hit) : null; if (f.dead) b.won = 1; if (g) { const d = V(g.x - b.x, g.mid - b.y, g.z - b.z); b.vx = d[0] * 40; b.vy = d[1] * 40 + 1; b.vz = d[2] * 40; } else b.back = b.won ? 2 : 1; }
    else if (h.mark) { w.chip(h.mark, 190 * strength(p.power), { x: h.x, y: h.y, z: h.z, dx: b.vx / v, dy: b.vy / v, dz: b.vz / v, src: 'blade' }); b.back = 1; b.t = 0; }
    else if (h.hit || b.t > 1.4) { w.say('bladehit', { x: h.x, y: h.y, z: h.z, stone: h.hit }); b.back = b.won ? 2 : 1; b.t = 0; }
  } w.blades = w.blades.filter((b) => !b.done);
}
// The small sun goes to the place you look at.
function sun(w, dt) {
  const S = w.sun, p = w.p; if (!S || dt <= 0) return; S.t += dt; const e = w.eye(), d = [-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)], h = w.land.ray(e[0], e[1], e[2], d[0], d[1], d[2], 26, (w.tmp2 ??= {})), t = Math.max(3, ahead(w, e, d, h.t - 1.2, 1.4).at), to = [e[0] + d[0] * t, Math.max(e[1] + d[1] * t, w.land.floor(e[0] + d[0] * t, e[2] + d[2] * t, e[1] + d[1] * t + 1) + 1.3), e[2] + d[2] * t], x = to[0] - S.x, y = to[1] - S.y, z = to[2] - S.z, L = Math.hypot(x, y, z), v = Math.min(L / Math.max(dt, 1e-3), clamp(L * 3.2, 0, 17)); if (L > 0.01) { S.x += x / L * v * dt; S.y += y / L * v * dt; S.z += z / L * v * dt; }
  const R = S.last ? 5.6 : 5, k = strength(p.power) * (S.last ? 1.5 : 1); if ((S.tick -= dt) <= 0) { S.tick = 0.2; for (const f of [...w.foes]) { if (f.dead || f.form > 0.3) continue; const D = Math.max(0, Math.hypot(f.x - S.x, f.mid - S.y, f.z - S.z) - f.K.r); if (D > R) continue; const q = push(f, S.x - f.x, 0.2, S.z - f.z); q.src = 'sun'; q.soft = 1; w.hurt(f, 74 * k * lerp(1, 0.4, D / R) * (f.K.boss ? 1.7 : 1), q); if (!f.dead) ignite(w, f, 1); } for (const m of w.marks) if (!m.dead && Math.hypot(m.x - S.x, m.y - S.y, m.z - S.z) < R + m.r) w.chip(m, 60 * k, { x: m.x, y: m.y, z: m.z, dx: 0, dy: 1, dz: 0, src: 'sun' }); }
  if (p.on <= 0) { if (S.last) blast(w, S.x, S.y, S.z, 9, 620 * strength(p.power), 'sun', { burn: 3, toss: 9 }); w.say('sunEnd', { x: S.x, y: S.y, z: S.z, big: S.last }); w.sun = null; }
}
// While a super lasts.
function supers(w, real, i) {
  const p = w.p; if (p.on <= 0) return; p.on -= real; if (p.on <= 0) { p.on = 0; w.say('superEnd', { cls: p.cls }); }
  if (p.cls === 'strider') { p.pairT = (p.pairT ?? 0) - real; for (const q of [0, 1]) { const T = twin(w, q); if (w.way('ult') && p.pairT <= 0) { const f = near(w, T.x, T.y + 1.2, T.z, 10); if (f) zap(w, [T.x, T.y + 1.3, T.z], f, 105 * strength(p.power), 'fork'); } } if (p.pairT <= 0) p.pairT = 0.42; }
  if (p.cls === 'bulwark' && p.on > 0) { p.crash = Math.max(0, (p.crash ?? 0) - real); if (i.fireHit) p.pressed = 0.25; p.pressed = (p.pressed ?? 0) - real; if (!p.leap && p.crash <= 0 && (i.fire || p.pressed > 0)) { const d = w.aim(0), e = w.eye(), h = w.land.ray(e[0], e[1], e[2], d[0], d[1], d[2], 17, (w.tmp2 ??= {})), S = ahead(w, e, d, Math.min(h.t + 0.5, 17), 0.9), f = S.foe, t = Math.min(h.t - 0.6, 16), L = f ? Math.hypot(f.x - p.x, f.z - p.z) || 1 : 1, q0 = f ? Math.max(0, L - f.K.r - 0.7) / L : 0, x = f ? p.x + (f.x - p.x) * q0 : e[0] + d[0] * t, z = f ? p.z + (f.z - p.z) * q0 : e[2] + d[2] * t, T = 0.67, D = Math.hypot(x - p.x, z - p.z), most = 15, q = D > most ? most / D : 1; p.vx = (x - p.x) * q / T; p.vz = (z - p.z) * q / T; p.vy = 10; p.ground = false; p.air = 0.2; p.leap = 0.001; p.pressed = 0; w.say('leapt', { x: p.x, y: p.y, z: p.z }); } }
}
// Where your two copies stand: a little in front of you on both sides, so that you see them.
export function twin(w, q) { const p = w.p, s = q ? 1 : -1, c = Math.cos(p.yaw), n = Math.sin(p.yaw), a = 1.95 * s, b = 2.5, x = p.x + c * a - n * b, z = p.z - n * a - c * b; return { x, z, y: Math.abs(w.land.floor(x, z, p.y + 0.8) - p.y) < 1.4 ? w.land.floor(x, z, p.y + 0.8) : p.y, side: s }; }
// Your two copies fire what you fire, at what you hit.
export function together(w, G, hits) {
  const p = w.p; if (p.on <= 0 || p.cls !== 'strider') return; for (const q of [0, 1]) { const T = twin(w, q), e = [T.x, T.y + 1.42, T.z], H = hits.length > 4 ? hits.filter((h, i) => i % 2 === q) : hits, m = (hits.length > 4 ? 2 : 1) * (w.way('ult') ? 0.55 : 0.8); for (const s of H) { const d = V(s.x - e[0], s.y - e[1], s.z - e[2]), h = w.trace(e[0], e[1], e[2], d[0], d[1], d[2], 220), S = { ...h, dx: d[0], dy: d[1], dz: d[2], ex: e[0], ey: e[1], ez: e[2], dmg: s.dmg * m, crit: s.crit, src: s.src, perks: [], copy: 1 }; w.say('cshot', { q, from: e, to: [h.x, h.y, h.z], gun: G.base, yaw: Math.atan2(-d[0], -d[2]) }); w.strike(S); } }
}
// Coming down: the Bulwark's slam after a boost, and the crash of its super.
export function landed(w, v) {
  const p = w.p; if (p.leap) { p.leap = 0; const wide = w.way('ult'); p.crash = wide ? 0.95 : 0.32; const R = wide ? 8.4 : 6.4, k = strength(p.power); blast(w, p.x, p.y + 0.6, p.z, R, (wide ? 430 : 300) * k, 'crash', { burn: 2.5, toss: 8 }); if (wide) w.auras.push({ kind: 'burn', x: p.x, y: p.y, z: p.z, r: 4.6, t: 0, len: 4, tick: 0.2, k }); w.say('crash', { x: p.x, y: p.y, z: p.z, r: R, super: 1 }); return; }
  if (p.boost && v > 4) { blast(w, p.x, p.y + 0.5, p.z, 4.2, 62 * strength(p.power), 'crash', { toss: 6 }); w.say('crash', { x: p.x, y: p.y, z: p.z, r: 4.2 }); } p.boost = 0;
}
// The shoulder charge, a few steps at a time.
export function ram(w, real) {
  const p = w.p, n = 4, d = 27 * real / n; p.ram -= real; let hit = null; for (let k = 0; k < n && !hit; k++) { p.x += p.dx * d; p.z += p.dz * d; if (w.bump(p.dx * d, p.dz * d)) { p.ram = 0; break; } for (const f of w.foes) { if (f.dead || f.form > 0.2 || p.passed.includes(f.id) || Math.hypot(f.x - p.x, f.z - p.z) > f.K.r + 1.25 || Math.abs(f.y - p.y) > 2.4) continue; p.passed.push(f.id); const S = push(f, p.dx, 0.35, p.dz); S.src = 'ram'; w.hurt(f, 210 * strength(p.power) * w.hr('skim'), S); if (!f.dead) { ignite(w, f, 3); if (!f.K.boss) { f.vx = p.dx * 13; f.vz = p.dz * 13; f.thrown = 0.4; f.play('stagger', 1.1); w.release(f); } } w.say('rammed', { x: f.x, y: f.mid, z: f.z, foe: f }); if (!(w.way('rewind') && (f.dead || f.max < 200 * w.tough))) hit = f; } }
  if (hit) { p.ram = 0; blast(w, p.x + p.dx, p.y + 1, p.z + p.dz, 3.2, 70 * strength(p.power), 'ram', { burn: 2, toss: 7 }); p.vx = -p.dx * 2; p.vz = -p.dz * 2; } else { p.vx = p.dx * 9; p.vz = p.dz * 9; }
}
