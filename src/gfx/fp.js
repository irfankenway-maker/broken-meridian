// How your gun and your hands move: aiming, kick, walking, sprinting, reloading, changing guns, throwing time around.
// It only watches the player and the things that happened (`said`); nothing here changes the fight.
import * as THREE from 'three';
import { GRIPS, GRIP, Qe, V3 } from './hands.js';
import { dyes } from '../sim/arms.js';
import { U, SUN, SKY } from './light.js';
import { clamp, lerp, smooth, ease } from '../rng.js';

const DEG = Math.PI / 180;
// A value on a spring: pushed, it swings and comes to rest.
export class Spring {
  constructor(stiff, damp) { this.k = stiff; this.c = damp; this.x = 0; this.v = 0; }
  step(dt, to = 0) {
    for (let left = dt; left > 0; left -= 1 / 120) { const d = Math.min(left, 1 / 120); this.v += ((to - this.x) * this.k - this.v * this.c) * d; this.x += this.v * d; }
    return this.x;
  }
}
// A jump whose highest point is `top`: most of it at once, the rest as speed. What is left of the last shot counts, so a long burst doesn't walk away with the gun.
const throwBack = (s, top) => { const go = Math.max(top * 0.45, top - s.x * 0.4); s.x += go * 0.7; s.v = Math.max(s.v, 0) * 0.3 + go * 0.6 * Math.sqrt(s.k); };
// 0 before a, 1 between b and c, 0 after d.
const span = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
// How each gun sits, kicks and loads. kick: how far it jumps back (cm) and up (degrees) when fired from the hip. big: the size of its flash. set: how quickly it settles again.
const HOLD = {
  tern: { at: [0.122, -0.148, -0.335], sight: 0.150, kick: [5.5, 5.5], big: 1.25, set: 1000, load: 'mag', racks: true },
  magpie: { at: [0.112, -0.135, -0.30], sight: 0.150, kick: [3.6, 4.0], big: 1.0, set: 1500, load: 'top', racks: false },
  bittern: { at: [0.100, -0.125, -0.36], sight: 0.300, kick: [6.2, 15], big: 1.55, set: 460, load: 'wheel' },
  grebe: { at: [0.122, -0.148, -0.33], sight: 0.400, kick: [8.6, 11], big: 1.8, set: 340, load: 'shells', pump: true },
  heron: { at: [0.128, -0.155, -0.31], sight: 0.120, kick: [8.0, 9.5], big: 1.7, set: 330, load: 'mag', racks: true, cycle: true },
  echo: { at: [0.122, -0.145, -0.335], sight: 0.150, kick: [5.8, 5.8], big: 1.35, set: 850, load: 'mag', racks: true },
  loud: { at: [0.122, -0.150, -0.33], sight: 0.400, kick: [9.6, 13], big: 2.1, set: 310, load: 'shells', pump: true },
  // The heavy ones: they sit lower and further out, and the whole of you moves with the shot.
  skua: { at: [0.168, -0.222, -0.30], sight: 0.200, kick: [12, 6.5], big: 2.0, set: 250, load: 'mag', racks: true, tube: true },
  rain: { at: [0.172, -0.228, -0.30], sight: 0.200, kick: [12, 7], big: 1.9, set: 240, load: 'mag', racks: true, tube: true },
  gannet: { at: [0.142, -0.178, -0.32], sight: 0.200, kick: [4.6, 3.2], big: 1.65, set: 900, load: 'mag', racks: false },
};
const LEFT = { off: V3(-0.035, -0.035, 0.055), q: Qe(0.35, -0.75, Math.PI - 0.25), elbow: V3(-0.34, -0.46, -0.02) };
const LEFT_PISTOL = { off: V3(-0.042, -0.062, 0.050), q: Qe(-0.25, -0.35, Math.PI / 2 + 0.25, 'ZXY'), elbow: V3(-0.30, -0.50, 0.1) };
const RIGHT_ELBOW = V3(0.30, -0.50, 0.12);

const FLASH_VS = 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FLASH_FS = /* glsl */`uniform float uA, uSeed, uKind; uniform vec3 uC; varying vec2 v;
float r(float p) { return fract(sin(p * 91.7) * 4375.5); }
void main() {
  float d = length(v), a = atan(v.y, v.x), k;
  if (uKind < .5) { float n = 5. + floor(r(uSeed) * 3.), s = pow(abs(cos(a * n * .5 + r(uSeed + 2.) * 6.)), 7.); k = exp(-d * 5.5) * 2.2 + s * exp(-d * (3.2 + r(uSeed + floor(a * 2.)) * 2.)) * 1.1; }
  else { float x = v.x * .5 + .5, w = .34 * pow(x, .45) * (1. - x) * (1.1 + .5 * sin(x * 21. + uSeed * 40.)); k = smoothstep(w, w * .1, abs(v.y)) * (1.4 - x) * 1.6 * smoothstep(0., .04, x); }
  k *= smoothstep(1., .75, d); gl_FragColor = vec4(uC * k * uA + vec3(1.) * k * k * uA * .35, 1.);
}`;
// The mark of your trade: a ring of light with the hours on it, turned by your left hand.
const DIAL_FS = SKY + /* glsl */`uniform float uA, uTurn; varying vec2 v;
void main() {
  float d = length(v), a = atan(v.y, v.x) + uTurn, w = fwidth(d) * 1.2 + .004;
  float ring = smoothstep(w, 0., abs(d - .86) - .012) + smoothstep(w, 0., abs(d - .60) - .006) * .7;
  float t = abs(fract(a / 6.28318 * 12.) - .5) * 2., hour = smoothstep(.90, .96, t) * smoothstep(.62, .66, d) * smoothstep(.84, .80, d);
  float t2 = abs(fract(a / 6.28318 * 60.) - .5) * 2., tick = smoothstep(.72, .9, t2) * smoothstep(.77, .78, d) * smoothstep(.83, .82, d) * .6;
  float b = a * 1. + uTurn * 2.; float hand = smoothstep(.05, .0, abs(sin(b * .5)) * d) * step(d, .56) * step(0., cos(b * .5) + 1.) * .9;
  float k = (ring + hour + tick + hand) * uA; k += exp(-abs(d - .86) * 16.) * .22 * uA * step(d, 1.);
  gl_FragColor = vec4(vec3(.30, 1., .93) * k * 1.7, 1.);
}`;

export class FP {
  constructor(hands, env) {
    this.h = hands; this.cam = new THREE.PerspectiveCamera(52, 1, 0.01, 10);
    this.lit(env, [1, 0.74, 0.47]);
    this.models = new Map(); this.shown = null;
    this.back = new Spring(520, 30); this.up = new Spring(330, 22); this.roll = new Spring(300, 17); this.side = new Spring(300, 20);
    this.lagX = new Spring(120, 15); this.lagY = new Spring(120, 15); this.dip = new Spring(150, 15); this.lean = new Spring(90, 13);
    this.t = 0; this.run = 0; this.bob = 0; this.shot = 9; this.shots = 0; this.pump = 9; this.swapT = 1; this.swapLen = 0.4; this.load = null; this.cast = null; this.down = 0; this.empty = false; this.spin = 0;
    this.flashes(); this.scope(); this.brass();
  }
  // The light of the land on your hands and your gun.
  lit(env, c) { const h = this.h; h.scene.environment = env; h.sun.position.copy(SUN); h.sun.color.setRGB(c[0], c[1], c[2]); h.sun.intensity = 2.5; }
  flashes() {
    const glow = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }, make = (kind) => new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uSeed: { value: 0 }, uKind: { value: kind }, uC: { value: new THREE.Color(3.2, 1.75, 0.62) } }, vertexShader: FLASH_VS, fragmentShader: FLASH_FS, ...glow });
    this.fl = new THREE.Group(); const star = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), make(0)), jet = make(1); this.fl.add(star); star.position.z = -0.02;
    for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.16).translate(0.15, 0, 0).rotateY(Math.PI / 2).rotateZ(i * Math.PI / 3), jet); this.fl.add(q); }
    this.fm = [star.material, jet]; this.fl.visible = false; this.fl.traverse((o) => { o.frustumCulled = false; o.renderOrder = 20; });
    this.dial = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...U, uA: { value: 0 }, uTurn: { value: 0 } }, vertexShader: FLASH_VS, fragmentShader: DIAL_FS, ...glow })); this.dial.renderOrder = 21; this.dial.visible = false; this.h.root.add(this.dial);
    this.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 2.6, 2.5), fog: false })); this.orb.visible = false; this.h.root.add(this.orb);
  }
  // The dot in the sight. It hangs in the glass, so it sits on the target wherever the gun swings.
  dot(g, item) {
    if (g.at.back || g.at.scope) return; const c = { echo: [3.2, 1.2, 0.35], rain: [0.8, 1.6, 3.0] }[item.base] ?? [0.4, 2.3, 2.1], q = new THREE.Mesh(new THREE.PlaneGeometry(0.040, 0.040), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(...c) }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: FLASH_VS, fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 v; void main() { float d = length(v), w = fwidth(d), a = smoothstep(.055 + w, .055, d) * 1.4 + smoothstep(w * 1.4, 0., abs(d - .56) - .006) * .75; float t = min(abs(v.x), abs(v.y)); a += step(.56, d) * step(d, .74) * smoothstep(w * 1.2, 0., t - .006) * .8 + exp(-d * 14.) * .08; gl_FragColor = vec4(uC * a * uA, 1.); }' })); q.position.set(...g.at.sight); q.position.z += 0.006; q.frustumCulled = false; q.renderOrder = 18; g.add(q); g.dot = q;
  }
  // Looking through the long glass: the whole picture becomes the lens.
  scope() { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uAsp: { value: 1.7 }, uOff: { value: new THREE.Vector2() } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform float uA, uAsp; uniform vec2 uOff; varying vec2 v; void main() { vec2 p = v * vec2(uAsp, 1.); vec2 q = p - uOff; float d = length(q), e = length(p - uOff * 1.8), w = fwidth(d); float rim = smoothstep(.84, .90, d), dark = max(smoothstep(.70, .92, e) * .85, rim);
      float x = abs(p.x), y = abs(p.y), l = 0.; l += smoothstep(w * 1.2, 0., y - w * .3) * step(.035, x) * step(x, .62); l += smoothstep(w * 1.2, 0., x - w * .3) * step(.035, y) * step(y, .62) * step(p.y, 0.); l += smoothstep(w * 1.6, 0., length(p) - w * 1.3) * 1.5; l += smoothstep(w * 1.2, 0., abs(length(p) - .22) - w * .2) * .35; float t = abs(fract(-p.y * 12.) - .5) * 2.; l += smoothstep(.82, .95, t) * step(x, .022) * step(p.y, -.05) * step(-.5, p.y) * .8;
      vec3 c = vec3(.35, 2.4, 2.1) * l * (1. - rim) + vec3(.10, .45, .48) * smoothstep(.05, .0, abs(d - .855)) * .6; gl_FragColor = vec4(c, max(dark, min(l, 1.)) * uA); }` })); m.frustumCulled = false; m.renderOrder = 40; m.visible = false; this.h.scene.add(m); this.lens = m; }
  // Empty cases that jump out of the gun.
  brass() {
    const g = new THREE.CylinderGeometry(0.0032, 0.0037, 0.016, 8).rotateX(Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.80, 0.52, 0.20), metalness: 1, roughness: 0.28, fog: false });
    this.cases = new THREE.InstancedMesh(g, m, 14); this.cases.frustumCulled = false; this.caseList = Array.from({ length: 14 }, () => ({ t: 9, p: V3(), v: V3(), r: V3(), s: V3() })); this.nextCase = 0; this.h.root.add(this.cases);
  }
  model(item) {
    let g = this.models.get(item.id); if (g) return g;
    g = this.h.model(item.base, dyes(item), { glow: 2.2 + item.r * 0.5, wear: item.r === 0 ? 0.8 : 0.45 });
    this.dot(g, item);
    this.models.set(item.id, g); return g;
  }
  // Keeps only the paintwork of guns that are still being carried.
  tidy(keep) { for (const [id, g] of this.models) if (!keep.has(id) && g !== this.shown) { g.mat.dispose(); this.models.delete(id); } }
  reset() { for (const s of [this.back, this.up, this.roll, this.side, this.lagX, this.lagY, this.dip, this.lean]) s.x = s.v = 0; this.shot = this.pump = 9; this.load = this.cast = null; this.down = 0; }
  hear(said, w) {
    for (const s of said) {
      const H = HOLD[this.base] ?? HOLD.tern;
      if (s.t === 'shot') {
        this.shots++; this.shot = 0; this.pump = 0; const a = w.p.ads, k = H.kick, hard = lerp(1, 0.72, a), side = (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.75), most = 0.8 + Math.random() * 0.4; // no two shots are thrown alike
        // Most of the jump is there in the very first picture after the shot; the spring carries it a little further and then sets the gun back down.
        this.back.k = H.set; this.back.c = 1.4 * Math.sqrt(H.set); this.up.k = H.set * 0.7; this.up.c = 1.25 * Math.sqrt(this.up.k); throwBack(this.back, k[0] * 0.01 * hard * most); throwBack(this.up, k[1] * DEG * lerp(1, 0.75, a) * most); this.roll.v += side * 0.36 * Math.sqrt(k[1]) * hard; this.side.v += side * 0.055 * Math.sqrt(k[0]) * hard;
        this.fm.forEach((m) => { m.uniforms.uSeed.value = Math.random() * 50; }); if (this.shown?.at.port && !H.pump && !H.cycle && !H.tube && H.load !== 'wheel') this.eject();
        if (H.load === 'wheel') this.spin -= Math.PI / 3;
      } else if (s.t === 'reload') this.load = { t: 0, len: s.len };
      else if (s.t === 'swap') { this.load = null; this.swapT = 0; this.swapLen = w.p.swap; }
      else if (s.t === 'fall') this.dip.v -= Math.min(3.2, s.v * 0.22);
      else if (s.t === 'jump') this.dip.v += 0.55;
      else if (s.t === 'dash') { const c = Math.cos(w.p.yaw), n = Math.sin(w.p.yaw), x = s.dx * c - s.dz * n, z = -(s.dx * n + s.dz * c); this.lagX.v -= x * 1.7; this.back.v += z * 0.5; this.lean.v -= x * 3.2; this.load = this.load && w.p.reload > 0 ? this.load : null; }
      else if (s.t === 'lob') this.cast = { kind: 'throw', t: 0, len: 0.55 };
      else if (s.t === 'rewind') { this.cast = { kind: 'rewind', t: 0, len: 0.75 }; this.load = null; }
      else if (s.t === 'stop') this.cast = { kind: 'stop', t: 0, len: 0.85 };
      else if (s.t === 'hurt') { this.roll.v += (Math.random() - 0.5) * 0.3; this.up.v -= 0.25; }
    }
  }
  eject() {
    const c = this.caseList[this.nextCase = (this.nextCase + 1) % 14], P = this.shown.at.port; c.t = 0; c.p.set(...P).applyMatrix4(this.h.gun.matrix); c.v.set(1.9 + Math.random() * 0.8, 1.1 + Math.random() * 0.7, -0.2 - Math.random() * 0.7); c.r.set(Math.random() * 6, Math.random() * 6, 0); c.s.set(20 + Math.random() * 18, (Math.random() - 0.5) * 26, 0);
  }
  // look: how far the view turned this frame, in radians. room: a wall right in front of you (0 far, 1 touching).
  update(dt, w, look, room = 0) {
    const p = w.p, h = this.h, item = w.worn[p.cur], H = HOLD[item.base], real = dt; this.t += dt; const still = p.stop > 0 ? 1 : 0;
    // Which gun is in view: the old one goes down first.
    this.swapT = Math.min(1, this.swapT + dt / Math.max(0.1, this.swapLen)); const g = this.swapT < 0.38 && this.shown ? this.shown : this.model(item);
    if (g !== this.shown) { h.take(g); g.add(this.fl); this.fl.position.set(...g.at.muzzle); this.shown = g; this.base = item.base; this.spin = 0; }
    const base = this.base ?? item.base, HB = HOLD[base], S = g.at.sight, a = this.a = smooth(0, 1, p.ads), hip = 1 - a, v = Math.hypot(p.vx, p.vz), away = this.swapT < 0.38 ? this.swapT / 0.38 : 1 - smooth(0.38, 1, this.swapT);
    // Sway, steps and breath.
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), side = p.vx * c - p.vz * s; this.lagX.step(dt, clamp(-look[0] / Math.max(dt, 0.004) * 0.010, -0.05, 0.05)); this.lagY.step(dt, clamp(-look[1] / Math.max(dt, 0.004) * 0.008, -0.04, 0.04)); this.lean.step(dt, -side * 0.010); this.dip.step(dt);
    this.run += ((p.run && p.ground ? 1 : 0) * (1 - (this.cast ? 0.6 : 0)) - this.run) * ease(9, dt); this.walk = (this.walk ?? 0) + ((p.ground && p.slide <= 0 ? Math.min(1, v / 5) : 0) - (this.walk ?? 0)) * ease(9, dt); const slide = (this.sl = (this.sl ?? 0) + ((p.slide > 0 ? 1 : 0) - (this.sl ?? 0)) * ease(11, dt));
    const f = p.step * Math.PI, bw = this.walk * lerp(1, 0.12, a), bx = Math.sin(f) * 0.0085 * bw * (1 + this.run * 1.6), by = -Math.abs(Math.cos(f)) * 0.0095 * bw * (1 + this.run * 1.2) + 0.005 * bw, br = Math.sin(this.t * 1.5) * 0.0016 * lerp(1, 0.25, a);
    const back = this.back.step(real), up = this.up.step(real), roll = this.roll.step(real), sx = this.side.step(real);
    // Where the gun sits when you look through its sights.
    const ironed = g.at.back ? Math.atan2(S[1] - g.at.back[1], g.at.back[2] - S[2]) : 0, ax = -S[0], ay = -S[1] * Math.cos(ironed) + (g.at.back ? -0.0032 : 0), az = -HB.sight - S[2] * (g.at.back ? 0.35 : 1);
    const pos = V3(lerp(HB.at[0], ax, a), lerp(HB.at[1], ay, a), lerp(HB.at[2], az, a)), rot = V3(-ironed * a, 0.03 * hip, 0);
    pos.x += bx + this.lagX.x * lerp(1, 0.25, a) + sx * hip; pos.y += by + br + this.lagY.x * lerp(1, 0.25, a) + this.dip.x * 0.10 * lerp(1, 0.35, a) - (p.crouch ? 0.006 : 0) * hip; pos.z += back + room * 0.09;
    // The gun climbs around its sight while you look through it, so that the target stays in view.
    const rise = up; pos.y += S[2] * rise * a * 0.85; pos.z -= S[1] * rise * a * 0.85;
    rot.x += rise + this.lagY.x * 1.3 * hip + room * 0.35; rot.y += -this.lagX.x * 1.7 * hip + Math.sin(f) * 0.012 * bw * hip; rot.z += roll * lerp(1, 0.5, a) + this.lean.x * lerp(0.8, 0.35, a) + Math.sin(f) * 0.015 * bw * hip;
    // Sprinting, sliding, putting away.
    const R = this.run * hip; pos.x += -0.045 * R; pos.y += -0.045 * R; pos.z += 0.055 * R; rot.x += 0.10 * R; rot.y += 0.72 * R; rot.z += 0.24 * R + Math.sin(f) * 0.05 * R; pos.y += -0.02 * slide * hip; rot.z += 0.30 * slide * hip; pos.y -= away * 0.24; rot.x -= away * 0.75; rot.z += away * 0.35;
    const L = this.reload(dt, g, HB, p); pos.add(L.pos); rot.add(L.rot); this.down += ((p.alive ? 0 : 1) - this.down) * ease(5, dt); pos.y -= this.down * 0.4; rot.x -= this.down * 0.9; const C = this.casting(dt); pos.x += C.k * 0.018; pos.y -= C.k * 0.022; rot.z -= C.k * 0.10;
    const through = g.at.scope ? smooth(0.80, 0.97, a) : 0; this.lens.visible = through > 0; this.lens.material.uniforms.uA.value = through; this.lens.material.uniforms.uOff.value.set((this.lagX.x * 1.4 - sx * 0.8), this.lagY.x * 1.4 - back * 0.9 + (1 - through) * 0.4); this.h.root.visible = through < 0.6;
    h.gun.position.copy(pos); h.gun.rotation.set(rot.x, rot.y, rot.z, 'YXZ'); h.gun.updateMatrix();
    this.parts(dt, g, HB, p);
    // Hands.
    h.R.bend(GRIPS.hold, 1); const trig = this.shot < 0.09 ? 1 - this.shot / 0.09 : 0; h.R.g.i[1] += trig * 0.22; h.R.bend(h.R.g, 0); h.put(h.R, h.gun.matrix, GRIP.p, GRIP.q, RIGHT_ELBOW); this.left(g, L, C, a, away, ease(24, dt));
    if (g.dot) g.dot.material.uniforms.uA.value = 0.25 + 0.75 * a;
    // Light of the shot.
    this.shot += dt; const big = HB.big, len = 0.045 + 0.012 * big, fl = this.shot < len ? 1 - (this.shot / len) ** 2 : 0; this.fl.visible = fl > 0; this.fl.scale.setScalar(big * (0.8 + (this.shots % 3) * 0.17) * lerp(1, 0.72, a)); this.fm.forEach((m, i) => { m.uniforms.uA.value = fl * lerp(1, i ? 0.6 : 0.42, a); const T = { echo: [3.4, 1.3, 0.35], loud: [3.6, 1.0, 0.28], rain: [1.1, 1.8, 3.4] }[base] ?? [3.2, 1.75, 0.62]; m.uniforms.uC.value.setRGB(...(still ? [0.9, 2.6, 2.6] : T)); });
    h.flash.intensity = fl * 3.4 * big; h.flash.position.set(...g.at.muzzle).applyMatrix4(h.gun.matrix); this.muzzle = h.flash.position; this.moveCases(dt);
    return this;
  }
  parts(dt, g, H, p) {
    const dry = p.ammo[p.cur] <= 0 && !this.load, k = this.shot, z = k < 0.03 ? k / 0.03 : k < 0.085 ? 1 - (k - 0.03) / 0.055 : 0; this.pump += dt;
    if (H.pump) { const t = this.pump; this.slideZ = span(0.17, 0.28, 0.34, 0.50, t) * 0.085; if (t > 0.27 && t - dt <= 0.27 && this.shots) this.eject(); }
    else if (H.cycle) { const t = this.pump; this.slideZ = span(0.14, 0.24, 0.27, 0.38, t) * 0.055; if (t > 0.23 && t - dt <= 0.23 && this.shots) this.eject(); } else this.slideZ = z * 0.045;
    if (this.load && this.load.rack) this.slideZ = Math.max(this.slideZ, this.load.rack * 0.05); if (dry && !H.pump && H.load !== 'wheel') this.slideZ = 0.045;
    // Turning barrels: they come up to speed with the first shots and run out slowly.
    if (g.at.whirl) { this.rev = (this.rev ?? 0) + ((k < 0.2 ? 34 : 0) - (this.rev ?? 0)) * ease(k < 0.2 ? 9 : 1.6, dt); this.round = ((this.round ?? 0) + this.rev * dt) % 6.2832; g.bolt.position.set(...g.at.whirl); g.bolt.rotation.z = this.round; }
    else if (g.bolt) { if (H.load === 'wheel') g.bolt.rotation.x = -z * 0.5; else g.bolt.position.z = this.slideZ; }
    if (g.at.spin) { this.spun = (this.spun ?? 0) + (this.spin - (this.spun ?? 0)) * ease(26, dt); g.mag.rotation.z = this.spun + (this.load?.whirl ?? 0); }
  }
  // Reloading, as a story in five beats. Returns how the gun turns, and where the left hand has to be.
  reload(dt, g, H, p) {
    const out = { pos: V3(), rot: V3(), hand: null, grip: 'under' }; if (g.mag) { g.mag.position.x = g.at.spin?.[0] ?? 0; g.mag.position.y = g.at.spin?.[1] ?? 0; g.mag.position.z = g.at.spin?.[2] ?? 0; if (!g.at.spin) g.mag.rotation.set(0, 0, 0); g.mag.visible = true; }
    const L = this.load; if (!L) return out; if (p.reload <= 0 && L.t > 0.05) L.t = Math.max(L.t, L.len * 0.94); L.t += dt; const t = L.t / L.len; if (t >= 1.06) { this.load = null; return out; } L.rack = 0; L.whirl = 0;
    const tilt = span(0, 0.16, 0.80, 1.0, t);
    if (H.load === 'mag' || H.load === 'top') {
      const top = H.load === 'top', M = top ? V3(0, 0.125, -0.086) : V3(0, -0.085, -0.111), gone = top ? V3(-0.22, 0.03, 0.05) : V3(-0.12, -0.24, 0.06), out1 = span(0.24, 0.40, 0.46, 0.64, t), slap = span(0.64, 0.665, 0.67, 0.74, t);
      out.pos.set(-0.045 * tilt, 0.072 * tilt + slap * 0.012 * (top ? -1 : 1), 0.015 * tilt); out.rot.set((top ? 0.10 : 0.30) * tilt + slap * 0.05, (top ? -0.10 : -0.22) * tilt, (top ? 0.30 : -0.62) * tilt);
      g.mag.position.copy(gone).multiplyScalar(out1); g.mag.rotation.set(out1 * 0.5, 0, out1 * (top ? 0.8 : -0.5)); g.mag.visible = out1 < 0.985;
      const at = M.clone().add(top ? V3(-0.030, 0.012, 0.055) : V3(-0.028, -0.055, 0.052)).add(gone.clone().multiplyScalar(out1)), reach = span(0.08, 0.22, H.racks ? 0.70 : 0.78, H.racks ? 0.80 : 0.92, t); out.hand = { p: at, k: reach, q: top ? Qe(-0.5, -0.9, Math.PI / 2 + 0.6, 'YXZ') : LEFT.q, grip: top ? 'pinch' : 'under' };
      if (H.racks) { const b = span(0.72, 0.80, 0.88, 0.96, t), pull = span(0.80, 0.86, 0.865, 0.89, t); L.rack = pull; if (b > 0) { out.hand2 = { p: V3(0.045, 0.085, g.at.port[2] + 0.02 + pull * 0.05), k: b, q: Qe(-0.6, 0.5, Math.PI / 2 + 0.3, 'YXZ'), grip: 'pinch' }; out.rot.z += b * 0.30; } }
    } else if (H.load === 'wheel') {
      const o = span(0.10, 0.22, 0.70, 0.80, t); out.pos.set(0, 0.040 * tilt, 0.02 * tilt); out.rot.set(0.50 * tilt - span(0.72, 0.78, 0.79, 0.88, t) * 0.18, 0.12 * tilt, 0.55 * tilt); g.mag.position.x += -0.036 * o; g.mag.position.y -= 0.010 * o; L.whirl = smooth(0.52, 0.78, t) * Math.PI * 4;
      const feed = span(0.24, 0.40, 0.50, 0.62, t); out.hand = { p: V3(-0.075 - 0.02 * (1 - feed), 0.035 - (1 - feed) * 0.06, 0.075 - feed * 0.02), k: span(0.10, 0.24, 0.74, 0.88, t), q: Qe(-0.15, -0.5, Math.PI / 2 + 0.1, 'YXZ'), grip: 'pinch' };
    } else {
      const n = 3, u = clamp((t - 0.14) / 0.66) * n, q = u % 1, push = u > 0 && u < n ? Math.sin(q * Math.PI) ** 2 : 0; out.pos.set(-0.01 * tilt, 0.040 * tilt + push * 0.006, 0.01 * tilt); out.rot.set(0.20 * tilt + push * 0.02, -0.06 * tilt, -0.62 * tilt); out.hand = { p: V3(-0.030, -0.085 + push * 0.045 - (1 - push) * 0.03, -0.045), k: span(0.03, 0.14, 0.82, 0.93, t), q: LEFT.q, grip: 'pinch' }; if (t > 0.9 && !L.pumped) { L.pumped = true; this.pump = 0.12; this.shots && (this.noCase = true); }
    }
    return out;
  }
  // The left hand lets go of the gun for a moment to bend time.
  casting(dt) {
    const C = this.cast; this.dial.visible = this.orb.visible = false; if (!C) return { k: 0 }; C.t += dt; const t = C.t / C.len; if (t >= 1) { this.cast = null; return { k: 0 }; }
    if (C.kind === 'throw') { const out = smooth(0.0, 0.26, t), go = smooth(0.30, 0.50, t), k = span(0, 0.20, 0.66, 1, t); this.orb.visible = t < 0.42; return { k, p: V3(lerp(-0.20, -0.06, go), lerp(-0.10, -0.03, go) - (1 - out) * 0.1, lerp(-0.20, -0.46, go)), q: Qe(lerp(0.85, -0.35, go), lerp(0.2, -0.1, go), Math.PI * 0.5 + 0.3), grip: t < 0.40 ? 'pinch' : 'open', orb: 1 }; }
    const k = span(0, 0.18, 0.72, 1, t), stop = C.kind === 'stop'; this.dial.visible = true; const u = this.dial.material.uniforms; u.uA.value = span(0.02, 0.20, 0.55, 0.95, t) * 1.15; u.uTurn.value = stop ? -Math.min(t, 0.42) * 9 : t * 16; this.dial.scale.setScalar(stop ? lerp(0.26, 0.20, smooth(0.2, 0.42, t)) + smooth(0.45, 1, t) * 1.8 : 0.26);
    return { k, p: V3(-0.115, -0.075 + 0.02 * Math.sin(t * 3), -0.36), q: Qe(1.05, 0.10 + (stop ? 0 : -t * 0.9 + 0.4), Math.PI - 0.1), grip: stop ? (t > 0.40 ? 'fist' : 'cast') : 'cast', dial: 1 };
  }
  left(g, L, C, a, away, e) {
    const h = this.h, pistol = !g.at.hold, D = pistol ? LEFT_PISTOL : LEFT, G = h.gun.matrix, base = pistol ? D.off.clone() : V3(...g.at.hold).add(D.off); if (this.shown.kind === 'grebe') base.z += this.slideZ ?? 0;
    const P = base.applyMatrix4(G), Q = new THREE.Quaternion().setFromRotationMatrix(G).multiply(D.q); let grip = pistol ? 'hold' : 'under', elbow = D.elbow;
    for (const s of [L.hand, L.hand2]) if (s && s.k > 0) { P.lerp(s.p.clone().applyMatrix4(G), s.k); Q.slerp(new THREE.Quaternion().setFromRotationMatrix(G).multiply(s.q), s.k); if (s.k > 0.4) grip = s.grip; }
    if (C.k > 0) { P.lerp(C.p, C.k); Q.slerp(C.q, C.k); if (C.k > 0.25) grip = C.grip; elbow = V3(-0.34, -0.42, 0.02); if (C.orb) this.orb.position.copy(P).add(V3(0.005, 0.035, -0.095).applyQuaternion(Q)); if (C.dial) this.dial.position.copy(P).add(V3(0.02, 0.06, -0.10)); }
    h.L.bend(GRIPS[grip], e); h.put(h.L, null, P, Q, elbow);
  }
  moveCases(dt) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), one = V3(1, 1, 1), none = V3(0, 0, 0);
    this.caseList.forEach((c, i) => { c.t += dt; if (c.t < 0.9) { c.v.y -= 7 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.s, dt); } M.compose(c.p, q.setFromEuler(E.set(c.r.x, c.r.y, 0)), c.t < 0.9 ? one : none); this.cases.setMatrixAt(i, M); }); this.cases.instanceMatrix.needsUpdate = true;
  }
  // Puts the hands in front of the camera and draws them over everything else.
  draw(r, cam, aspect) { const c = this.cam; c.fov = lerp(52, 46, this.a ?? 0); c.aspect = aspect; this.lens.material.uniforms.uAsp.value = aspect; c.updateProjectionMatrix(); this.h.root.position.copy(cam.position); this.h.root.quaternion.copy(cam.quaternion); c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); this.h.root.updateMatrixWorld(true); r.clearDepth(); r.render(this.h.scene, c); }
}
export { DEG };
