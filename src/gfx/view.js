// Puts the whole picture together: camera, sky, land, fight, hands, and the look of the film.
import * as THREE from 'three';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { LandView } from './land.js';
import { Stage, BREAK } from './stage.js';
import { Hands } from './hands.js';
import { FP, Spring, DEG } from './fp.js';
import { U, SUN } from './light.js'; import { MOODS } from './moods.js';
import { roll, ECHO } from '../sim/arms.js'; import { CLASSES } from '../sim/classes.js';
import { clamp, lerp, ease, smooth, dice } from '../rng.js';

// scale: how many of the screen's dots are drawn. samples: smoothing of edges. grass, rain: share of the full amount. near: metres from which houses are drawn in their simple shape. tiny: size over distance below which something is left out.
export const LEVELS = {
  low: { scale: 0.62, most: 900, samples: 2, shadow: false, fx: 0.6, veil: 170, grass: 0.35, rain: 0.4, near: 14, tiny: 0.0095 },
  medium: { scale: 0.85, most: 1200, samples: 2, shadow: true, fx: 0.85, veil: 240, grass: 0.65, rain: 0.7, near: 24, tiny: 0.0065 },
  high: { scale: 1, most: 1600, samples: 4, shadow: true, fx: 1, veil: 320, grass: 1, rain: 1, near: 42, tiny: 0.0035 },
};

// What a shot does to your head: shake, a nod up (degrees), a lean to one side (degrees) and a push outwards (degrees of view). The Screen shake setting turns all of it down.
const BLOW = { tern: [0.38, 0.68, 0.78, 2.1], magpie: [0.30, 0.42, 0.54, 1.3], bittern: [0.58, 1.35, 1.7, 3.9], grebe: [0.74, 2.1, 2.2, 5.8], heron: [0.64, 1.8, 1.8, 4.8], echo: [0.41, 0.74, 0.86, 2.2], loud: [0.80, 2.4, 2.4, 6.4], swift: [0.33, 0.52, 0.62, 1.6], raven: [0.52, 1.05, 1.1, 3.3], wren: [0.36, 0.58, 0.60, 1.9], finch: [0.25, 0.32, 0.46, 1.0], coot: [0.34, 0.50, 0.48, 1.6], twins: [0.28, 0.36, 0.95, 1.2], rook: [0.56, 1.2, 1.5, 3.6], shrike: [0.92, 3.0, 2.8, 7.6], kestrel: [0.13, 0.14, 0.16, 0.5], prime: [0.16, 0.18, 0.20, 0.6], dipper: [0.12, 0.13, 0.20, 0.45], ibis: [0.44, 0.95, 1.0, 3.0], skua: [0.72, 1.7, 1.4, 6.5], rain: [0.72, 1.9, 1.3, 6.5], gannet: [0.46, 0.50, 0.95, 2.4] };
// These stop the world for a blink when they find the ember. Blades and fists always do.
const HEAVY = new Set(['bittern', 'heron', 'loud', 'raven', 'shrike']), FISTS = new Set(['blade', 'jab', 'ram']);
export class View {
  constructor(canvas, level = 'high') {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); const r = this.r;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0, 1, 2); this.cam = new THREE.PerspectiveCamera(62, 1, 0.05, 2000); this.level = level; this.fov = 62; this.bright = 1; this.t = 0;
    this.shake = 0; this.pulse = 0; this.hurt = 0; this.heal = 0; this.stop = 0; this.low = 0; this.fade = 1; this.wide = 0; this.sunK = 0; this.sunT = 0; this.scaleK = 1; this.r01 = dice(3); this.nudge = [0, 0]; this.dipY = 0; this.dipV = 0; this.blow = { up: new Spring(680, 34), lean: new Spring(420, 24), wide: new Spring(520, 34) };
  }
  async load(land, url, tell = () => {}) {
    tell(0.1, 'The sky'); await breath(); this.sky = new Sky(this.r, land.map.mood); this.post = new Post(this.r); this.scene.environment = this.sky.soft; tell(0.25, 'The ring'); await breath();
    const [view, hands] = await Promise.all([LandView.load(land, url), Hands.load(url)]); this.land = land; this.landView = view; this.scene.add(view.group); tell(0.6, 'The guns'); await breath();
    this.fp = new FP(hands, this.sky.soft); const L = LEVELS[this.level]; this.stage = new Stage(land, view, { fx: L.fx, veil: L.veil }); this.stage.ghostGun(hands.model('echo', { shell: ECHO.shell, trim: ECHO.trim, glow: ECHO.glow, brass: ECHO.brass }, { glow: 3 })); this.scene.add(this.stage.group); this.settle(land, view); tell(0.7, 'The glass'); await this.stage.mates.load(url); await breath();
  }
  // Leaves one land for another. The hunters, the guns and everything quick stay.
  fetch(land, url, tell = () => {}) { tell(0.1); return LandView.fetch(land, url).then((q) => { tell(0.35); return q; }); }
  async travel(land, files, tell = () => {}) { if (this.land === land) return; this.landView?.dispose(); this.landView = null; await breath(); const view = LandView.make(land, files); tell(0.6); await breath(); this.sky.change(land.map.mood, land.map.near); this.land = land; this.landView = view; this.scene.add(view.group); this.scene.environment = this.sky.soft; this.settle(land, view); this.stage.bring(land.map.id); tell(0.8); await breath(); await this.r.compileAsync(this.scene, this.cam).catch(() => {}); tell(1); }
  settle(land, view) { const T = land.map.tide; const L = land.map.lamps ?? []; U.uLampN.value = L.length; L.forEach(([x, y, z, r, c], i) => { U.uLampP.value[i].set(x, y, z, r); U.uLampC.value[i].set(...c); }); U.uTide.value.set(T?.z ?? 0, T?.h ?? 1, T?.w ?? 1, T ? 1 : 0); this.fp.lit(this.sky.soft, MOODS[land.map.mood].sunC); this.stage.settle(land, view); this.setLevel(this.level); view.shade(this.r); }
  // Draws everything once, small, so that no first shot has to wait for the graphics chip to get ready.
  async warm(w) {
    const S = this.stage, k = this.scaleK; const L = S.warm(); L.forEach((g, i) => { g.group.position.set(0, 0, 0); const I = g.own.bones.value; for (let b = 0; b < 14; b++) { I[b * 16 + 12] = w.p.x + (i % 5) - 2; I[b * 16 + 13] = w.p.y; I[b * 16 + 14] = w.p.z - 9; } });
    S.fx.shells.forEach((m) => (m.visible = true)); S.fx.update(0, 1, 100, 100); S.fx.spark(w.p.x, w.p.y + 1, w.p.z - 4, 0, 0, 0, [1, 1, 1]); S.fx.shard(w.p.x, w.p.y + 1, w.p.z - 4, 0, 1, 0, 0.1, 0); S.fx.puff(w.p.x, w.p.y + 1, w.p.z - 4, 0, 0, 0, [1, 1, 1], 0.1, 1, 1, 1); S.fx.mark(w.p.x, w.p.y, w.p.z - 4, [0, 1, 0], 0.1, 0);
    S.powers.warm(w.p); S.shock.forEach((m) => (m.visible = true)); S.wave.forEach((m) => (m.visible = true)); S.beam.forEach((m) => (m.visible = true)); S.boltMesh.count = S.tailMesh.count = 1; const r = dice(9), drops = [0, 3, 4].map((rar, i) => ({ item: roll(r, { power: 10, base: 'tern', rar: Math.min(rar, 3) }), x: w.p.x + i, y: w.p.y + 1, z: w.p.z - 5, t: 1, rest: 1 }));
    const own = w.drops, ammo = w.rounds; w.drops = drops; w.rounds = [{ x: w.p.x + 1, y: w.p.y + 1, z: w.p.z - 5, t: 1, rest: 1 }]; S.lying(0.016, w); S.bricks(0, w); S.boxes(w); S.curtains(w); S.gates.warm(w.p); this.fp.fl.visible = true; this.camera(w, 0.016); this.fp.update(0.016, w, [0, 0]); this.fp.show(true); this.r.setSize(160, 90, false); this.post.size(160, 90, LEVELS[this.level].samples); await this.r.compileAsync(this.scene, this.cam).catch(() => {}); await breath(); this.paint(16 / 9); w.drops = own; w.rounds = ammo; S.lying(0.016, w); S.bricks(0, w); S.fx.clear(); S.gates.warm(null); S.powers.warm(null); this.fp.show(false); S.warmDone(); this.scaleK = k; this.size(this.W ?? 1280, this.H ?? 720, this.D ?? 1);
  }
  // The squad: its models are fetched and drawn once before the first journey with them.
  async squad(url) { const M = this.stage.mates; if (M.ready) return; M.ready = 1; await M.load(url); M.warm(this.w0 ?? { x: 0, y: 0, z: 0 }); await this.r.compileAsync(this.scene, this.cam).catch(() => {}); M.warm(null); }
  setLevel(level) { this.level = level; const L = LEVELS[level]; this.stage && (this.stage.sun.castShadow = L.shadow); this.r.shadowMap.enabled = L.shadow; this.landView?.amount?.(L.grass, L.rain, L.near, L.tiny); if (this.W) this.size(this.W, this.H, this.D); }
  // How many lines the picture has at this level, and how many the screen could show.
  lines() { const L = LEVELS[this.level], k = Math.min(Math.min(this.D, 2) * L.scale, L.most / Math.min(this.W, this.H), 3); return Math.max(90, Math.round(this.H * k)); }
  most() { return Math.round(this.H * Math.min(this.D, 2)); }
  size(W, H, D = 1) { this.W = W; this.H = H; this.D = D; const L = LEVELS[this.level]; let k = Math.min(D, 2) * L.scale * this.scaleK; k = Math.min(k, (L.most * this.scaleK) / Math.min(W, H) , 3); const w = Math.max(160, Math.round(W * k)), h = Math.max(90, Math.round(H * k)); this.r.setSize(w, h, false); this.post?.size(w, h, L.samples); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); }
  hear(w, said) {
    this.fp.hear(said, w); this.stage.hear(w, said, this.fp); for (const s of said) {
      if (s.t === 'shot') { const [q, up, lean, wide] = BLOW[s.gun.base] ?? BLOW.tern, a = lerp(1, s.gun.auto ? 0.85 : 0.6, w.p.ads), side = Math.random() < 0.5 ? 1 : -1; this.shake = Math.max(this.shake, Math.min(1, q * lerp(1, 0.75, w.p.ads) + this.shake * 0.25)); this.blow.up.v += up * a * 55; this.blow.lean.v += side * lean * a * (0.7 + Math.random() * 0.5) * 40; this.blow.wide.v += wide * a * 52; }
      else if (s.t === 'hurt') { this.hurt = Math.min(1, this.hurt + 0.16 + s.dmg / 160); this.shake = Math.min(1, this.shake + 0.15 + s.dmg / 160); const a = Math.atan2(-(s.x - w.p.x), -(s.z - w.p.z)) - w.p.yaw; this.nudge[0] += Math.sin(a) * 2.2; this.nudge[1] += 1.2; }
      else if (s.t === 'shatter') { const d = Math.hypot(s.x - w.p.x, s.z - w.p.z); if (!s.mate && !s.feud) w.halt(BREAK(s)); this.stage.after(BREAK(s), () => { this.shake = Math.min(1, this.shake + (s.mate && !s.boss ? 0.12 : 1) * (s.boss ? 0.9 : 0.42 * clamp(1.1 - d / 24))); }); }
      else if (s.t === 'hit') { if (s.mate || s.copy) continue; if ((s.ember && HEAVY.has(s.src)) || FISTS.has(s.src)) w.halt(s.src === 'jab' ? 0.055 : 0.035); }
      else if (s.t === 'boom') { const d = Math.hypot(s.x - w.p.x, s.z - w.p.z); w.halt(0.045); this.shake = Math.min(1, this.shake + 0.95 * clamp(1.25 - d / 34)); this.blow.wide.v += 90 * clamp(1.1 - d / 22); }
      else if (s.t === 'slam') this.shake = Math.min(1, this.shake + 0.8 * clamp(1.2 - Math.hypot(s.x - w.p.x, s.z - w.p.z) / 30));
      else if (s.t === 'landed') { if (s.d.item.r > 3) { this.hush = 1; this.shake = Math.min(1, this.shake + 0.35); } } else if (s.t === 'tread') this.shake = Math.min(1, this.shake + (s.hard ? 0.34 : 0.17) * clamp(1.1 - Math.hypot(s.foe.x - w.p.x, s.foe.z - w.p.z) / 26));
      else if (s.t === 'pulled') { this.fade = 0; this.pulse = 1; }
      else if (s.t === 'stage' || s.t === 'burst') this.shake = Math.min(1, this.shake + 0.3); else if (s.t === 'toll' || s.t === 'felled') this.shake = 1; else if (s.t === 'crackle') this.shake = Math.min(1, this.shake + 0.22); else if (s.t === 'rise' || s.t === 'heart') this.shake = Math.min(1, this.shake + 0.6); else if (s.t === 'slam' && w.boss?.K.still) this.shake = Math.min(1, this.shake + 0.55);
      else if (s.t === 'dash') { this.pulse = 0.42; this.wide = 1; } else if (s.t === 'charge2') { this.pulse = 0.4; this.wide = 1.5; } else if (s.t === 'rammed') { this.shake = 1; w.halt(0.075); this.blow.up.v -= 60; } else if (s.t === 'super') { this.pulse = 1; this.glow = 1; this.hue = CLASSES[s.cls].hue; this.shake = Math.min(1, this.shake + 0.5); this.wide = 1; } else if (s.t === 'crash') { this.shake = Math.min(1, this.shake + (s.super ? 0.95 : 0.45)); this.dipV -= s.super ? 2.8 : 1.4; if (s.super) w.halt(0.06); }
      else if (s.t === 'limb') { if (!s.mate) { w.halt(0.03); this.shake = Math.min(1, this.shake + 0.12); } } else if (s.t === 'bladehit') { if (s.foe) w.halt(0.045); } else if (s.t === 'nade' || s.t === 'wellend') this.shake = Math.min(1, this.shake + (s.t === 'nade' && s.kind !== 'fire' ? 0.3 : 0.55) * clamp(1.15 - Math.hypot(s.x - w.p.x, s.z - w.p.z) / 26)); else if (s.t === 'sunEnd') { if (s.big) this.shake = 1; } else if (s.t === 'saved') { this.heal = 1; this.pulse = 0.5; } else if (s.t === 'downed') this.shake = 1;
      else if (s.t === 'fall') this.dipV -= Math.min(2.6, s.v * 0.20); else if (s.t === 'back') { this.fade = 0; this.hurt = 0; }
    }
  }
  // Nothing of one run may be felt in the next.
  reset() { this.shake = this.pulse = this.hurt = this.heal = this.wide = this.dipY = this.dipV = this.hush = 0; this.nudge = [0, 0]; for (const k in this.blow) this.blow[k].x = this.blow[k].v = 0; this.fp?.reset(); }
  camera(w, dt) {
    const p = w.p, c = this.cam, real = Math.min(dt, 0.05); this.shake = Math.max(0, this.shake - real * 2.4); const q = this.shake * this.shake * (this.shakeK ?? 1), t = this.t * 31, n = (a) => Math.sin(t * a + a * 9) * Math.sin(t * a * 0.63 + a); this.dipV += (-this.dipY * 160 - this.dipV * 19) * real; this.dipY += this.dipV * real; for (const i of [0, 1]) this.nudge[i] *= Math.exp(-real * 9); const B = this.blow, K = this.shakeK ?? 1, up = B.up.step(real) * K, lean = B.lean.step(real) * K, wide = B.wide.step(real) * K;
    const g = this.fp?.a ?? 0, v = Math.hypot(p.vx, p.vz), f = p.step * Math.PI, bob = (p.ground && p.slide <= 0 ? Math.min(1, v / 6) : 0) * lerp(1, 0.25, g), cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), side = p.vx * cs - p.vz * sn; this.bob = (this.bob ?? 0) + (bob - (this.bob ?? 0)) * ease(8, real); this.tilt = (this.tilt ?? 0) + ((-side * 0.0035 - (p.slide > 0 ? 0.05 : 0)) * lerp(1, 0.3, g) - (this.tilt ?? 0)) * ease(9, real);
    this.fall = (this.fall ?? 0) + ((p.alive ? 0 : 1) - (this.fall ?? 0)) * ease(p.alive ? 20 : 3.4, real); const y = p.y + p.eye - Math.abs(Math.sin(f)) * 0.032 * this.bob + this.dipY * 0.16; c.position.set(p.x + Math.cos(f) * 0.012 * this.bob * cs, this.fall > 0.02 ? Math.max(lerp(y, p.y + 0.5, this.fall), this.land.floor(p.x, p.z, p.y + 1) + 0.42) : y, p.z - Math.cos(f) * 0.012 * this.bob * sn);
    c.rotation.set(clamp(p.pitch + p.kp * DEG + (up + this.nudge[1] * K + n(1.1) * q * 2.6) * DEG, -1.55, 1.55), p.yaw + p.ky * DEG + n(1.7) * q * 2.2 * DEG, this.tilt + (n(1.35) * q * 3 + this.nudge[0] * K + lean) * DEG + this.fall * 0.9, 'YXZ');
    this.run = (this.run ?? 0) + ((p.run && v > 6 ? 1 : 0) - (this.run ?? 0)) * ease(7, real); this.wide += (0 - this.wide) * ease(6, real); const zoom = lerp(1, w.gun.zoom, g), base = this.fov + this.run * 5 + this.wide * 13 + wide + (p.slide > 0 ? 3 : 0); const fov = (Math.atan(Math.tan(base * DEG / 2) / zoom) * 2) / DEG; if (Math.abs(fov - c.fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(true);
  }
  // dt: real seconds. look: how far the view turned this frame.
  update(dt, w, look) {
    this.t += dt; U.uTime.value += dt * (w.flow ?? 1); this.camera(w, dt); const p = w.p, e = w.eye(), d = [-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch)]; const near = this.land.ray(e[0], e[1], e[2], d[0], d[1], d[2], 1.1, (this.nr ??= {})).t; this.room = (this.room ?? 0) + (clamp(1 - (near - 0.35) / 0.7) - (this.room ?? 0)) * ease(10, dt); this.fp.update(dt, w, look, this.room * (1 - p.ads));
    // Where the muzzle is in the world, for tracers and light.
    const m = this.fp.muzzle.clone(), k = Math.tan(this.cam.fov * DEG / 2) / Math.tan(this.fp.cam.fov * DEG / 2); m.x *= k; m.y *= k; m.applyQuaternion(this.cam.quaternion).add(this.cam.position); this.fp.point = [m.x, m.y, m.z]; this.stage.update(dt, w, this.cam, this.W, this.H); this.landView.update?.(dt, this.cam, w); this.look(dt, w);
  }
  look(dt, w) {
    const p = w.p, u = this.post.u; this.hurt = Math.max(0, this.hurt - dt * 1.7); this.heal = Math.max(0, this.heal - dt * 1.4); this.hush = Math.max(0, (this.hush ?? 0) - dt / 2.6); this.pulse += (0 - this.pulse) * ease(5, dt); this.stop += ((p.down > 0 ? 0.85 : 0) - this.stop) * ease(6, dt); this.glow = (this.glow ?? 0) + ((p.on > 0 ? 0.55 : 0) - (this.glow ?? 0)) * ease(p.on > 0 ? 3 : 5, dt); u.uAura.value = this.glow; if (this.hue) u.uAuraC.value.set(...this.hue); this.low += ((p.alive && p.hp < p.maxHp * 0.35 ? 0.55 + 0.25 * Math.sin(this.t * 5) : 0) - this.low) * ease(5, dt); this.fade += ((p.alive || p.gone < 1.7 ? 1 : 0) - this.fade) * ease(p.alive ? 3 : 5, dt);
    u.uTime.value = this.t % 100; u.uHurt.value = this.hurt; u.uStop.value = this.stop; u.uLow.value = this.low + (p.down > 0 ? 0.6 : 0); u.uPulse.value = this.pulse; u.uHeal.value = this.heal; u.uHush.value = smooth(0, 0.7, this.hush) * 0.85; u.uFade.value = this.fade * this.bright; const s = this.sv ??= new THREE.Vector3(); s.copy(SUN).multiplyScalar(500).add(this.cam.position).project(this.cam); const on = s.z < 1 && Math.abs(s.x) < 1.25 && Math.abs(s.y) < 1.25; if ((this.sunT -= dt) < 0) { this.sunT = 0.12; const c = this.cam.position; this.clear = on && !this.land.ray(c.x, c.y, c.z, SUN.x, SUN.y, SUN.z, 160, (this.sr ??= {})).hit; } this.sunK += ((on && this.clear ? 1 : 0) - this.sunK) * ease(7, dt); u.uSunP.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); u.uSunK.value = this.sunK * smooth(1.3, 0.8, Math.max(Math.abs(s.x), Math.abs(s.y))) * (1 - this.stop * 0.7);
  }
  paint(aspect = this.W / this.H, hands = true) { const r = this.r; r.info.reset(); r.setRenderTarget(this.post.main); r.autoClear = true; r.clear(); this.sky.draw(this.cam); r.autoClear = false; r.clearDepth(); r.render(this.scene, this.cam); if (hands) this.fp.draw(r, this.cam, aspect); this.post.run(); r.autoClear = true; }
}
const breath = () => new Promise((ok) => setTimeout(ok, 0));
