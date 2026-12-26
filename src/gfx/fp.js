// How your gun and your hands move: aiming, kick, walking, sprinting, reloading, changing guns, and what the powers of your class look like from inside.
// It only watches the player and the things that happened (`said`); nothing here changes the fight.
import * as THREE from 'three';
import { GRIPS, GRIP, Qe, V3 } from './hands.js';
import { dyes, GUNS } from '../sim/arms.js'; import { CLASSES } from '../sim/classes.js'; import { Arcs } from './arcs.js';
import { U, SUN } from './light.js';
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
// How each gun sits, kicks and loads. lift: how much higher than its own sights you look over a gun with a broad back, so that it does not cover what you aim at. kick: how far it jumps back (cm) and up (degrees) when fired from the hip. big: the size of its flash. set: how quickly it settles again.
const HOLD = {
  tern: { at: [0.122, -0.148, -0.335], sight: 0.150, kick: [6.4, 6.2], big: 1.3, set: 900, load: 'mag', racks: true },
  magpie: { at: [0.112, -0.135, -0.30], sight: 0.150, kick: [4.2, 4.6], big: 1.05, set: 1400, load: 'top', racks: false },
  bittern: { at: [0.100, -0.125, -0.36], sight: 0.300, kick: [7.4, 18], big: 1.75, set: 400, load: 'wheel' },
  grebe: { lift: 0.012, at: [0.122, -0.148, -0.33], sight: 0.400, kick: [10.4, 13], big: 2.0, set: 300, load: 'shells', pump: true },
  heron: { at: [0.128, -0.155, -0.31], sight: 0.120, kick: [9.6, 11.5], big: 1.9, set: 290, load: 'mag', racks: true, cycle: true },
  echo: { at: [0.122, -0.145, -0.335], sight: 0.150, kick: [6.8, 6.6], big: 1.4, set: 780, load: 'mag', racks: true },
  loud: { lift: 0.012, at: [0.122, -0.150, -0.33], sight: 0.400, kick: [11.4, 15], big: 2.3, set: 280, load: 'shells', pump: true },
  swift: { at: [0.116, -0.142, -0.33], sight: 0.150, kick: [5.0, 4.8], big: 1.1, set: 1300, load: 'mag', racks: true },
  raven: { at: [0.132, -0.158, -0.33], sight: 0.170, kick: [9.4, 9.0], big: 1.85, set: 400, load: 'mag', racks: true },
  wren: { at: [0.118, -0.146, -0.31], sight: 0.150, kick: [5.6, 5.4], big: 1.2, set: 1250, mag: [0, -0.070, -0.095], load: 'mag', racks: true },
  finch: { at: [0.104, -0.128, -0.29], sight: 0.150, kick: [3.0, 3.6], big: 0.9, set: 1900, mag: [0, -0.095, -0.100], load: 'mag', racks: false },
  coot: { at: [0.124, -0.142, -0.30], sight: 0.170, kick: [5.4, 4.6], big: 1.25, set: 900, mag: [0, 0.106, -0.075], load: 'top', racks: false },
  rook: { at: [0.132, -0.160, -0.33], sight: 0.180, kick: [8.4, 9.0], big: 2.0, set: 460, mag: [-0.022, -0.070, -0.085], load: 'mag', racks: true },
  shrike: { lift: 0.016, at: [0.118, -0.150, -0.34], sight: 0.400, kick: [14, 19], big: 2.6, set: 240, load: 'break' },
  // One in each hand. They take turns.
  twins: { at: [0.150, -0.140, -0.35], sight: 0.300, kick: [3.8, 6.4], big: 1.0, set: 1300, load: 'twin', dual: true },
  // Lasers push you far less, but you feel each pulse.
  kestrel: { at: [0.124, -0.152, -0.33], sight: 0.150, kick: [1.7, 1.3], big: 0.75, set: 1800, load: 'vent' },
  prime: { at: [0.124, -0.152, -0.33], sight: 0.160, kick: [2.1, 1.6], big: 0.9, set: 1600, load: 'vent' },
  dipper: { dim: 0.70, at: [0.112, -0.140, -0.30], sight: 0.215, kick: [1.4, 1.4], big: 0.7, set: 1900, load: 'vent' },
  ibis: { at: [0.126, -0.152, -0.32], sight: 0.180, kick: [6.6, 7.6], big: 1.6, set: 420, load: 'vent' },
  // The heavy ones: they sit lower and further out, and the whole of you moves with the shot.
  skua: { at: [0.168, -0.222, -0.30], sight: 0.200, kick: [12, 6.5], big: 2.0, set: 250, load: 'mag', racks: true, tube: true },
  rain: { at: [0.172, -0.228, -0.30], sight: 0.200, kick: [12, 7], big: 1.9, set: 240, load: 'mag', racks: true, tube: true },
  gannet: { at: [0.142, -0.178, -0.32], sight: 0.200, kick: [4.6, 3.2], big: 1.65, set: 900, load: 'mag', racks: false },
};
const LEFT = { off: V3(-0.035, -0.035, 0.055), q: Qe(0.35, -0.75, Math.PI - 0.25), elbow: V3(-0.34, -0.46, -0.02) };
// A hand turned so that its fingers point along f and its palm looks along n, both seen from the gun.
const turned = (f, n) => { const z = V3(...f).normalize().negate(), y = V3(...n).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(y, z), y, z)); };
// Round a magazine that sits on top of the gun: the palm on its left side, the fingers up and over. And flat on the side of the gun, where the bolt is let go.
const OVER = turned([0.22, 0.80, -0.50], [1, -0.12, 0]), SLAP = turned([0.12, 0.42, -0.90], [1, 0.05, 0]);
const LEFT_PISTOL = { off: V3(-0.042, -0.062, 0.050), q: Qe(-0.25, -0.35, Math.PI / 2 + 0.25, 'ZXY'), elbow: V3(-0.30, -0.50, 0.1) };
// Moves a magazine away from its place and turns it about the point where the hand holds it.
const swing = (m, at, gone, k, x, z) => { m.rotation.set(x, 0, z); m.position.copy(at).applyEuler(m.rotation).negate().add(at).addScaledVector(gone, k); };
const RIGHT_ELBOW = V3(0.30, -0.50, 0.12), LEFT_ELBOW = V3(-0.30, -0.50, 0.12), GRIP_L = { p: V3(-GRIP.p.x, GRIP.p.y, GRIP.p.z), q: new THREE.Quaternion(GRIP.q.x, -GRIP.q.y, -GRIP.q.z, GRIP.q.w) };
// The light at the muzzle: burning powder, or the colour of the beam.
const FLASH = { echo: [3.4, 1.3, 0.35], loud: [3.6, 1.0, 0.28], rain: [1.1, 1.8, 3.4], shrike: [3.9, 1.5, 0.45], twins: [0.9, 3.0, 2.6] }, flashOf = (item) => (GUNS[item.base].laser ? dyes(item).glow.map((v) => v * 2.9) : FLASH[item.base] ?? [3.2, 1.75, 0.62]);

const FLASH_VS = 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FLASH_FS = /* glsl */`uniform float uA, uSeed, uKind; uniform vec3 uC; varying vec2 v;
float r(float p) { return fract(sin(p * 91.7) * 4375.5); }
void main() {
  float d = length(v), a = atan(v.y, v.x), k;
  if (uKind < .5) { float n = 5. + floor(r(uSeed) * 3.), s = pow(abs(cos(a * n * .5 + r(uSeed + 2.) * 6.)), 7.); k = exp(-d * 5.5) * 2.2 + s * exp(-d * (3.2 + r(uSeed + floor(a * 2.)) * 2.)) * 1.1; }
  else { float x = v.x * .5 + .5, w = .34 * pow(x, .45) * (1. - x) * (1.1 + .5 * sin(x * 21. + uSeed * 40.)); k = smoothstep(w, w * .1, abs(v.y)) * (1.4 - x) * 1.6 * smoothstep(0., .04, x); }
  k *= smoothstep(1., .75, d); gl_FragColor = vec4(uC * k * uA + vec3(1.) * k * k * uA * .35, 1.);
}`;
// Noise for shaders that don't take the sky's.
const NOISE = 'float hh(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } float nz(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }';
// A blade with two edges that bend away from each other, thick in the middle and sharp all round.
export function bladeGeo() {
  const S = new THREE.Shape(); S.moveTo(-0.022, -0.045); S.quadraticCurveTo(-0.046, 0.07, 0.030, 0.205); S.quadraticCurveTo(0.036, 0.09, 0.022, 0.045); S.quadraticCurveTo(0.046, -0.07, -0.030, -0.205); S.quadraticCurveTo(-0.036, -0.09, -0.022, -0.045); const g = new THREE.ExtrudeGeometry(S, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.012, bevelOffset: -0.010, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -0.002); g.computeVertexNormals(); return g;
}

export class FP {
  constructor(hands, env) {
    this.h = hands; this.cam = new THREE.PerspectiveCamera(52, 1, 0.01, 10);
    this.lit(env, [1, 0.74, 0.47]);
    this.models = new Map(); this.shown = null; this.two = new THREE.Group(); this.two.visible = false; hands.root.add(this.two); this.arcs = new Arcs(18); hands.root.add(this.arcs.mesh); this.hue = [0.55, 1.35, 3.4]; this.fists = 0; this.fistT = 9;
    this.back = new Spring(520, 30); this.up = new Spring(330, 22); this.back2 = new Spring(520, 30); this.up2 = new Spring(330, 22); this.heave = new Spring(95, 11); this.roll = new Spring(300, 17); this.side = new Spring(300, 20);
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
    this.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 2.6, 2.5), fog: false })); this.orb.visible = false; this.h.root.add(this.orb);
    // The Strider's blade, in your fingers before you throw it. The same one flies through the world.
    this.knife = new THREE.Mesh(bladeGeo(), new THREE.MeshStandardMaterial({ color: 0x8fa6bd, metalness: 1, roughness: 0.22, emissive: new THREE.Color(0.10, 0.32, 1.0), fog: false })); this.knife.scale.setScalar(0.62); this.knife.visible = false; this.h.root.add(this.knife);
    // Fire on your fists while the Bulwark's super lasts.
    this.fire = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.078, 24, 18), new THREE.ShaderMaterial({ uniforms: { ...U, uA: { value: 0 }, uS: { value: i * 7 } }, ...glow, vertexShader: 'varying vec3 vO, vN, vV; void main() { vO = position; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }', fragmentShader: `${NOISE} uniform float uTime, uA, uS; varying vec3 vO, vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))), n = nz(vO * 34. + vec3(uS, -uTime * 5., 0.)) * .65 + nz(vO * 80. + vec3(0., -uTime * 9., uS)) * .35; float h = clamp(vO.y / .15 + .5, 0., 1.), k = smoothstep(.12, .8, f) * smoothstep(.10, .36, n * 1.3 - h * .74 + .10) * (.35 + n) * uA; gl_FragColor = vec4(mix(vec3(2., .85, .2), vec3(1.6, .26, .03), smoothstep(.1, .7, h + (1. - f) * .5)) * k, 1.); }` })); m.visible = false; m.renderOrder = 21; m.scale.set(1, 1.5, 1); this.h.root.add(m); return m; });
  }
  // The dot in the sight. It hangs in the glass, so it sits on the target wherever the gun swings.
  dot(g, item) {
    if (g.at.back || g.at.scope) return; const c = { echo: [3.2, 1.2, 0.35], rain: [0.8, 1.6, 3.0] }[item.base] ?? (GUNS[item.base].laser || item.base === 'raven' ? dyes(item).glow.map((v) => 0.25 + v * 2.2) : [0.4, 2.3, 2.1]), q = new THREE.Mesh(new THREE.PlaneGeometry(0.040, 0.040), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(...c) }, uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: FLASH_VS, fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 v; void main() { float d = length(v), w = fwidth(d), a = smoothstep(.055 + w, .055, d) * 1.4 + smoothstep(w * 1.4, 0., abs(d - .56) - .006) * .75; float t = min(abs(v.x), abs(v.y)); a += step(.56, d) * step(d, .74) * smoothstep(w * 1.2, 0., t - .006) * .8 + exp(-d * 14.) * .08; gl_FragColor = vec4(uC * a * uA, 1.); }' })); q.position.set(...g.at.sight); q.position.z += 0.006; q.frustumCulled = false; q.renderOrder = 18; g.add(q); g.dot = q;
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
    this.dot(g, item); g.flash = flashOf(item); g.glow0 = g.mat.own.uGlowK.value; g.pal0 = g.mat.own.uPal.value[5].clone();
    if (HOLD[item.base]?.dual) { const q = this.h.model(item.base, dyes(item)); q.mat.dispose(); q.traverse((o) => { if (o.isMesh) o.material = g.mat; }); g.second = q; }
    this.models.set(item.id, g); return g;
  }
  // Keeps only the paintwork of guns that are still being carried.
  tidy(keep) { for (const [id, g] of this.models) if (!keep.has(id) && g !== this.shown) { g.mat.dispose(); this.models.delete(id); } }
  reset() { this.fists = 0; this.fistT = 9; this.arcs.clear(); for (const s of [this.back, this.up, this.back2, this.up2, this.heave, this.roll, this.side, this.lagX, this.lagY, this.dip, this.lean]) s.x = s.v = 0; this.shot = this.pump = 9; this.load = this.cast = null; this.down = 0; }
  hear(said, w) {
    for (const s of said) {
      const H = HOLD[this.base] ?? HOLD.tern;
      if (s.t === 'shot') {
        this.shots++; this.shot = 0; this.pump = 0; const two = H.dual && s.hand, back = two ? this.back2 : this.back, lift = two ? this.up2 : this.up; this.other = two ? 1 : 0; if (this.shown) (two && this.shown.second ? this.shown.second : this.shown).add(this.fl); const a = w.p.ads, k = H.kick, hard = lerp(1, 0.72, a), side = (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.75), most = 0.8 + Math.random() * 0.4; // no two shots are thrown alike
        // Most of the jump is there in the very first picture after the shot; the spring carries it a little further and then sets the gun back down.
        back.k = H.set; back.c = 1.4 * Math.sqrt(H.set); lift.k = H.set * 0.7; lift.c = 1.25 * Math.sqrt(lift.k); throwBack(back, k[0] * 0.01 * hard * most); throwBack(lift, k[1] * DEG * lerp(1, 0.75, a) * most); this.heave.v += k[0] * 0.034 * hard; this.roll.v += side * 0.36 * Math.sqrt(k[1]) * hard; this.side.v += side * 0.055 * Math.sqrt(k[0]) * hard;
        this.fm.forEach((m) => { m.uniforms.uSeed.value = Math.random() * 50; }); if (this.shown?.at.port && !H.pump && !H.cycle && !H.tube && !['wheel', 'vent', 'break'].includes(H.load)) this.eject(two);
        if (H.load === 'wheel') this.spin -= Math.PI / 3;
      } else if (s.t === 'reload') this.load = { t: 0, len: s.len, hot: s.hot }; else if (s.t === 'slammed') this.load = { t: 0, len: 0.42, fast: 1 };
      else if (s.t === 'swap') { this.load = null; this.swapT = 0; this.swapLen = w.p.swap; }
      else if (s.t === 'fall') this.dip.v -= Math.min(3.2, s.v * 0.22);
      else if (s.t === 'jump') this.dip.v += 0.55;
      else if (s.t === 'dash') { const c = Math.cos(w.p.yaw), n = Math.sin(w.p.yaw), x = s.dx * c - s.dz * n, z = -(s.dx * n + s.dz * c); this.lagX.v -= x * 1.7; this.back.v += z * 0.5; this.lean.v -= x * 3.2; this.load = w.p.cls === 'strider' && w.p.cur !== 'h' ? { t: 0, len: 0.46, fast: 1 } : null; }
      else if (s.t === 'lob') this.act('throw', 0.55); else if (s.t === 'blade') this.act('fling', 0.46); else if (s.t === 'caught') this.act('catch', 0.36); else if (s.t === 'jab') { this.act('jab', 0.42); this.lagX.v += 0.4; }
      else if (s.t === 'wall') { if (!s.mate) this.act('raise', 0.62); } else if (s.t === 'circle') { if (!s.mate) this.act('press', 0.66); } else if (s.t === 'push') { this.act('shove', 0.52); this.back.v -= 0.8; } else if (s.t === 'charge2') { this.act('charge', 0.62); this.load = null; } else if (s.t === 'rammed') { this.back.v += 2.2; this.up.v += 2; this.roll.v += 2.4; }
      else if (s.t === 'super') { if (s.cls === 'bulwark') { this.fistT = 9; this.load = null; } else this.act(s.cls === 'strider' ? 'call' : 'sun', s.cls === 'strider' ? 0.75 : 1.0); } else if (s.t === 'leapt') this.fistT = -1; else if (s.t === 'crash' && s.super) { this.fistT = 0; this.dip.v -= 2.6; }
      else if (s.t === 'hurt') { this.roll.v += (Math.random() - 0.5) * 0.3; this.up.v -= 0.25; }
    }
  }
  // Shows everything the hands can hold, once, while the game loads.
  show(on) { this.orb.visible = this.knife.visible = on; this.fire.forEach((m) => { m.visible = on; }); if (on) this.arcs.add([0, 0, -0.5], [0.1, 0, -0.5], this.hue, { w: 0.003, jag: 0.01, life: 9 }); else this.arcs.clear(); }
  // What the left hand does for a moment.
  act(kind, len) { this.cast = { kind, t: 0, len }; if (kind !== 'jab' && this.load && !this.load.fast) this.load = null; }
  eject(two) {
    const c = this.caseList[this.nextCase = (this.nextCase + 1) % 14], P = this.shown.at.port; c.t = 0; c.p.set(...P).applyMatrix4(two ? this.two.matrix : this.h.gun.matrix); c.v.set(1.9 + Math.random() * 0.8, 1.1 + Math.random() * 0.7, -0.2 - Math.random() * 0.7); c.r.set(Math.random() * 6, Math.random() * 6, 0); c.s.set(20 + Math.random() * 18, (Math.random() - 0.5) * 26, 0);
  }
  // look: how far the view turned this frame, in radians. room: a wall right in front of you (0 far, 1 touching).
  update(dt, w, look, room = 0) {
    const p = w.p, h = this.h, item = w.worn[p.cur], real = dt; this.t += dt; this.hue = CLASSES[p.cls].hue; this.arcs.tick(dt);
    // Which gun is in view: the old one goes down first.
    this.swapT = Math.min(1, this.swapT + dt / Math.max(0.1, this.swapLen)); const g = this.swapT < 0.38 && this.shown ? this.shown : this.model(item);
    if (g !== this.shown) { h.take(g); g.add(this.fl); this.fl.position.set(...g.at.muzzle); this.shown = g; this.base = item.base; this.spin = 0; this.other = 0; this.two.clear(); if (g.second) this.two.add(g.second); this.fm.forEach((m) => m.uniforms.uC.value.setRGB(...g.flash)); }
    const base = this.base ?? item.base, HB = HOLD[base], up0 = HB.lift ?? 0, S = up0 ? [g.at.sight[0], g.at.sight[1] + up0, g.at.sight[2]] : g.at.sight, a = this.a = smooth(0, 1, p.ads), hip = 1 - a, v = Math.hypot(p.vx, p.vz), away = this.swapT < 0.38 ? this.swapT / 0.38 : 1 - smooth(0.38, 1, this.swapT);
    // Sway, steps and breath.
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), side = p.vx * c - p.vz * s; this.lagX.step(dt, clamp(-look[0] / Math.max(dt, 0.004) * 0.010, -0.05, 0.05)); this.lagY.step(dt, clamp(-look[1] / Math.max(dt, 0.004) * 0.008, -0.04, 0.04)); this.lean.step(dt, -side * 0.010); this.dip.step(dt);
    this.run += ((p.run && p.ground ? 1 : 0) * (1 - (this.cast ? 0.6 : 0)) - this.run) * ease(9, dt); this.walk = (this.walk ?? 0) + ((p.ground && p.slide <= 0 ? Math.min(1, v / 5) : 0) - (this.walk ?? 0)) * ease(9, dt); const slide = (this.sl = (this.sl ?? 0) + ((p.slide > 0 ? 1 : 0) - (this.sl ?? 0)) * ease(11, dt));
    const f = p.step * Math.PI, bw = this.walk * lerp(1, 0.12, a), bx = Math.sin(f) * 0.0085 * bw * (1 + this.run * 1.6), by = -Math.abs(Math.cos(f)) * 0.0095 * bw * (1 + this.run * 1.2) + 0.005 * bw, br = Math.sin(this.t * 1.5) * 0.0016 * lerp(1, 0.25, a);
    const back = this.back.step(real), up = this.up.step(real), roll = this.roll.step(real), sx = this.side.step(real);
    // Where the gun sits when you look through its sights.
    const ironed = HB.dual ? 0 : g.at.back ? Math.atan2(S[1] - g.at.back[1] - up0, g.at.back[2] - S[2]) : 0, ax = -S[0], ay = -S[1] * Math.cos(ironed) + (g.at.back ? -0.0032 : 0), az = -HB.sight - S[2] * (g.at.back ? 0.35 : 1);
    const D = HB.dual, pos = D ? V3(lerp(HB.at[0], 0.092, a), lerp(HB.at[1], -0.098, a), lerp(HB.at[2], -0.36, a)) : V3(lerp(HB.at[0], ax, a), lerp(HB.at[1], ay, a), lerp(HB.at[2], az, a)), rot = D ? V3(0.02, lerp(0.05, 0.025, a), 0) : V3(-ironed * a, 0.03 * hip, 0); const heave = this.heave.step(real), held = this.fists += ((p.on > 0 && p.cls === 'bulwark' ? 1 : 0) - this.fists) * ease(12, dt);
    pos.x += bx + this.lagX.x * lerp(1, 0.25, a) + sx * hip; pos.y += by + br + this.lagY.x * lerp(1, 0.25, a) + this.dip.x * 0.10 * lerp(1, 0.35, a) - (p.crouch ? 0.006 : 0) * hip - heave * 0.35 * hip; pos.z += back + heave * 0.9 + room * 0.09;
    // The gun climbs around its sight while you look through it, so that the target stays in view.
    const rise = up; if (!D) { pos.y += S[2] * rise * a * 0.85; pos.z -= S[1] * rise * a * 0.85; } rot.x -= heave * 1.1;
    rot.x += rise + this.lagY.x * 1.3 * hip + room * 0.35; rot.y += -this.lagX.x * 1.7 * hip + Math.sin(f) * 0.012 * bw * hip; rot.z += roll * lerp(1, 0.5, a) + this.lean.x * lerp(0.8, 0.35, a) + Math.sin(f) * 0.015 * bw * hip;
    // Sprinting, sliding, putting away.
    const R = this.run * hip; pos.x += -0.045 * R; pos.y += -0.045 * R; pos.z += 0.055 * R; rot.x += 0.10 * R; rot.y += 0.72 * R; rot.z += 0.24 * R + Math.sin(f) * 0.05 * R; pos.y += -0.02 * slide * hip; rot.z += 0.30 * slide * hip; pos.y -= away * 0.24; rot.x -= away * 0.75; rot.z += away * 0.35;
    const L = this.reload(dt, g, HB, p); pos.add(L.pos); rot.add(L.rot); this.down += ((p.alive ? 0 : 1) - this.down) * ease(5, dt); pos.y -= this.down * 0.4; rot.x -= this.down * 0.9; const C = this.casting(dt); pos.x += C.k * (C.wide ?? 0.018); pos.y -= C.k * (C.low ?? 0.022); rot.z -= C.k * (C.tip ?? 0.10); pos.y -= held * 0.42; rot.x -= held * 0.8;
    const through = g.at.scope ? smooth(0.80, 0.97, a) : 0; this.lens.visible = through > 0; this.lens.material.uniforms.uA.value = through; this.lens.material.uniforms.uOff.value.set((this.lagX.x * 1.4 - sx * 0.8), this.lagY.x * 1.4 - back * 0.9 + (1 - through) * 0.4); this.h.root.visible = through < 0.6;
    h.gun.position.copy(pos); h.gun.rotation.set(rot.x, rot.y, rot.z, 'YXZ'); h.gun.updateMatrix(); this.second(dt, g, D, pos, rot, C, L, back, up);
    this.parts(dt, g, HB, p);
    // Hands.
    h.R.bend(GRIPS.hold, 1); const trig = this.shot < 0.09 ? 1 - this.shot / 0.09 : 0; h.R.g.i[1] += trig * 0.22; h.R.bend(h.R.g, 0); h.put(h.R, h.gun.matrix, GRIP.p, GRIP.q, RIGHT_ELBOW); this.left(g, L, C, a, away, ease(24, dt)); this.hammer(dt, p, held); this.heat(dt, g, p, item);
    if (g.dot) g.dot.material.uniforms.uA.value = 0.25 + 0.75 * a;
    // Light of the shot.
    this.shot += dt; const big = HB.big, len = 0.045 + 0.012 * big, fl = this.shot < len ? 1 - (this.shot / len) ** 2 : 0; this.fl.visible = fl > 0; this.fl.scale.setScalar(big * (0.8 + (this.shots % 3) * 0.17) * lerp(1, 0.72, a)); this.fm.forEach((m, i) => { m.uniforms.uA.value = fl * lerp(1, i ? 0.6 : 0.42, a);  if (i && HB.load === 'vent') m.uniforms.uA.value *= 0.25; });
    h.flash.intensity = fl * 3.4 * big; h.flash.color.setRGB(...g.flash.map((v) => v / 3.4)); h.flash.position.set(...g.at.muzzle).applyMatrix4(this.other ? this.two.matrix : h.gun.matrix); this.muzzle = h.flash.position; (this.port ??= V3()).set(...(g.at.port ?? [0, 0.06, -0.1])).applyMatrix4(h.gun.matrix); this.moveCases(dt);
    return this;
  }
  parts(dt, g, H, p) {
    const dry = p.ammo[p.cur] < 0.5 && !this.load && H.load !== 'vent', k = this.shot, z = k < 0.03 ? k / 0.03 : k < 0.085 ? 1 - (k - 0.03) / 0.055 : 0; this.pump += dt;
    if (H.pump) { const t = this.pump; this.slideZ = span(0.17, 0.28, 0.34, 0.50, t) * 0.085; if (t > 0.27 && t - dt <= 0.27 && this.shots) this.eject(); }
    else if (H.cycle) { const t = this.pump; this.slideZ = span(0.14, 0.24, 0.27, 0.38, t) * 0.055; if (t > 0.23 && t - dt <= 0.23 && this.shots) this.eject(); } else this.slideZ = z * 0.045;
    if (this.load && this.load.rack) this.slideZ = Math.max(this.slideZ, this.load.rack * 0.05); if (dry && !H.pump && H.load !== 'wheel') this.slideZ = 0.045;
    // Turning barrels: they come up to speed with the first shots and run out slowly.
    if (g.at.whirl) { this.rev = (this.rev ?? 0) + ((k < 0.2 ? 34 : 0) - (this.rev ?? 0)) * ease(k < 0.2 ? 9 : 1.6, dt); this.round = ((this.round ?? 0) + this.rev * dt) % 6.2832; g.bolt.position.set(...g.at.whirl); g.bolt.rotation.z = this.round; }
    else if (g.at.hinge) { const o = this.load?.open ?? 0; g.bolt.rotation.x = -o * 0.86; } else if (g.bolt) { if (H.load === 'wheel') g.bolt.rotation.x = -z * 0.5; else if (H.load === 'vent') { this.gape = (this.gape ?? 0) + (Math.max(this.load?.open ?? 0, z * 0.12) - (this.gape ?? 0)) * ease(26, dt); g.bolt.position.z = this.gape * 0.038; } else g.bolt.position.z = this.slideZ; } if (g.second?.bolt) { g.second.bolt.position.z = this.other ? this.slideZ : dry ? 0.045 : 0; if (this.other && !dry) g.bolt.position.z = 0; }
    if (g.at.spin) { this.spun = (this.spun ?? 0) + (this.spin - (this.spun ?? 0)) * ease(26, dt); g.mag.rotation.z = this.spun + (this.load?.whirl ?? 0); }
  }
  // Reloading, as a story in five beats. Returns how the gun turns, and where the left hand has to be.
  reload(dt, g, H, p) {
    const out = { pos: V3(), rot: V3(), hand: null, grip: 'under' }; if (g.mag) { g.mag.position.x = g.at.spin?.[0] ?? 0; g.mag.position.y = g.at.spin?.[1] ?? 0; g.mag.position.z = g.at.spin?.[2] ?? 0; if (g.at.hinge) g.mag.position.set(...g.at.hinge); if (!g.at.spin) g.mag.rotation.set(0, 0, 0); g.mag.visible = true; if (g.second) { g.second.mag.position.set(0, 0, 0); g.second.mag.visible = true; } }
    const L = this.load; if (!L) return out; if (p.reload <= 0 && L.t > 0.05 && !L.fast) L.t = Math.max(L.t, L.len * 0.94); L.t += dt; const t = L.t / L.len; if (t >= 1.06) { this.load = null; return out; } L.rack = 0; L.whirl = 0; L.open = 0; if (L.fast) return this.snap(out, t, L, g, H);
    const tilt = span(0, 0.16, 0.80, 1.0, t); out.wide = span(0, 0.10, 0.80, 1.0, t);
    if (H.load === 'mag' || H.load === 'top') {
      const top = H.load === 'top', M = H.mag ? V3(...H.mag) : top ? V3(0, 0.125, -0.086) : V3(0, -0.085, -0.111), gone = top ? V3(-0.17, -0.27, 0.10) : V3(-0.12, -0.24, 0.06), out1 = span(0.24, 0.40, 0.46, 0.64, t), over = top ? Math.sin(Math.min(1, out1 * 1.6) * Math.PI) * 0.075 : 0, slap = span(0.64, 0.665, 0.67, 0.74, t);
      out.pos.set((top ? -0.02 : -0.045) * tilt, (top ? -0.048 : 0.072) * tilt + slap * 0.012 * (top ? -1 : 1), (top ? -0.045 : 0.015) * tilt); out.rot.set((top ? 0.10 : 0.30) * tilt + slap * 0.05, (top ? -0.10 : -0.22) * tilt, (top ? 0.30 : -0.62) * tilt);
      swing(g.mag, M, gone, out1, out1 * 0.5, out1 * (top ? 0.8 : -0.5)); g.mag.position.y += over; g.mag.visible = out1 < 0.985;
      const at = M.clone().add(top ? V3(-0.052, -0.062, 0.040) : V3(-0.028, -0.055, 0.052)).add(gone.clone().multiplyScalar(out1)); at.y += over; const reach = span(0.08, 0.22, H.racks ? 0.70 : 0.78, H.racks ? 0.80 : 0.92, t); out.hand = { p: at, k: reach, q: top ? OVER : LEFT.q, grip: top ? 'cup' : 'mag' };
      if (H.racks) { // The bolt stays back until the flat of the hand lets it go, on the side you can see.
        const b = span(0.70, 0.79, 0.88, 0.98, t), hit = span(0.80, 0.845, 0.86, 0.93, t); L.rack = span(0.05, 0.09, 0.845, 0.865, t); if (b > 0) { out.hand2 = { p: V3((g.at.wide ?? -0.03) - 0.050 + hit * 0.026, g.at.port[1] - 0.075, Math.min(g.at.port[2], -0.02) + 0.060), k: b, q: SLAP, grip: 'flat', elbow: V3(-0.46, -0.38, 0.02) }; out.pos.x += hit * 0.007; out.rot.z -= hit * 0.05; } }
    } else if (H.load === 'vent') {
      // The cover slides back, the heat goes out, the old cell drops and a cold one goes in.
      const M = V3(0, -0.040, -0.100), gone = V3(-0.09, -0.22, 0.05), o = span(0.10, 0.20, 0.76, 0.84, t), pull = span(0.30, 0.44, 0.48, 0.64, t), slap = span(0.64, 0.665, 0.67, 0.74, t), shut = span(0.82, 0.85, 0.86, 0.93, t); L.open = o; out.pos.set(-0.035 * tilt, 0.060 * tilt + slap * 0.012 - shut * 0.006, 0.01 * tilt + shut * 0.012); out.rot.set(0.26 * tilt + slap * 0.05, -0.20 * tilt, -0.55 * tilt); swing(g.mag, M, gone, pull, pull * 0.5, pull * -0.6); g.mag.visible = pull < 0.985; this.steam = o * (1 - smooth(0.2, 0.8, t)) * (L.hot ? 1 : 0.5);
      out.hand = { p: M.add(V3(-0.026, -0.036, 0.050)).add(gone.clone().multiplyScalar(pull)), k: span(0.16, 0.30, 0.76, 0.90, t), q: LEFT.q, grip: 'under' };
    } else if (H.load === 'break') {
      // It breaks open over the hinge, throws the empty shells over your shoulder, takes two new ones and slams shut.
      const o = smooth(0.06, 0.17, t) * (1 - smooth(0.70, 0.76, t)), slam = span(0.74, 0.765, 0.78, 0.90, t), feed = 1 - smooth(0.36, 0.58, t), here = t < 0.20 || t > 0.36, far = V3(-0.10, -0.16, 0.10).multiplyScalar(feed), rise = 0.035 * Math.sin(feed * Math.PI); L.open = o; if (t > 0.19 && !L.out) { L.out = 1; for (let i = 0; i < 2; i++) { this.eject(); const c = this.caseList[this.nextCase]; c.v.set((i ? 1 : -1) * 0.35 + 0.2, 1.9 + i * 0.3, 1.1); } } g.mag.visible = here; g.mag.rotation.x = -o * 0.86; if (t > 0.30) { g.mag.position.add(far); g.mag.position.y += rise; }
      out.pos.set(-0.055 * tilt, -0.005 * tilt - slam * 0.02, -0.085 * tilt); out.rot.set(0.30 * o - slam * 0.20, 0.06 * tilt, -0.22 * tilt); out.hand = { p: V3(-0.078, 0.030 + rise, 0.052).add(far), k: span(0.16, 0.30, 0.60, 0.72, t), q: Qe(0.30, -0.62, Math.PI / 2 + 0.95, 'YXZ'), grip: 'pinch' };
    } else if (H.load === 'twin') {
      // Both cases fall, both guns go down for new ones, and come back with a turn round your finger.
      const up = span(0.02, 0.14, 0.24, 0.36, t), low = span(0.26, 0.40, 0.50, 0.64, t), drop = clamp((t - 0.13) / 0.16), on = t > 0.45, turn = smooth(0.58, 0.88, t); for (const m of [g.mag, g.second?.mag]) if (m) { m.visible = on || drop < 1; m.position.y = on ? 0 : -0.55 * drop * drop; } out.pos.set(0, 0.05 * up - 0.055 * low, 0.02 * up - 0.03 * low); out.rot.set(0.55 * up + 0.95 * low + turn * Math.PI * 2, 0.2 * up, 0.25 * up);
    } else if (H.load === 'wheel') {
      const o = span(0.10, 0.22, 0.70, 0.80, t); out.pos.set(0, 0.040 * tilt, 0.02 * tilt); out.rot.set(0.50 * tilt - span(0.72, 0.78, 0.79, 0.88, t) * 0.18, 0.12 * tilt, 0.55 * tilt); g.mag.position.x += -0.036 * o; g.mag.position.y -= 0.010 * o; L.whirl = smooth(0.52, 0.78, t) * Math.PI * 4;
      const feed = span(0.24, 0.40, 0.50, 0.62, t); out.hand = { p: V3(-0.075 - 0.02 * (1 - feed), 0.035 - (1 - feed) * 0.06, 0.075 - feed * 0.02), k: span(0.10, 0.24, 0.74, 0.88, t), q: Qe(-0.15, -0.5, Math.PI / 2 + 0.1, 'YXZ'), grip: 'pinch' };
    } else {
      const n = 3, u = clamp((t - 0.14) / 0.66) * n, q = u % 1, push = u > 0 && u < n ? Math.sin(q * Math.PI) ** 2 : 0; out.pos.set(-0.01 * tilt, 0.040 * tilt + push * 0.006, 0.01 * tilt); out.rot.set(0.20 * tilt + push * 0.02, -0.06 * tilt, -0.62 * tilt); out.hand = { p: V3(-0.030, -0.085 + push * 0.045 - (1 - push) * 0.03, -0.045), k: span(0.03, 0.14, 0.82, 0.93, t), q: LEFT.q, grip: 'pinch' }; if (t > 0.9 && !L.pumped) { L.pumped = true; this.pump = 0.12; this.shots && (this.noCase = true); }
    }
    return out;
  }
  // Loaded in one move, while you dodge: the gun flicks up and is full again.
  snap(out, t, L, g, H) { const k = span(0, 0.35, 0.55, 1, t), hit = span(0.42, 0.5, 0.52, 0.8, t); out.pos.set(-0.03 * k, 0.055 * k, 0.03 * k); out.rot.set(0.42 * k - hit * 0.22, -0.18 * k, -0.42 * k); if (H.load === 'break') L.open = span(0.02, 0.25, 0.4, 0.55, t); else if (H.load === 'vent') L.open = k; else if (H.load === 'mag') { const o = span(0.05, 0.28, 0.34, 0.5, t); g.mag.position.set(-0.05 * o, -0.16 * o, 0.03 * o); } else if (H.load === 'wheel') L.whirl = t * Math.PI * 4; else if (H.load === 'twin') { out.pos.set(0, 0.03 * k, 0); out.rot.set(smooth(0, 1, t) * Math.PI * 2, 0, 0); } return out; }
  // The second gun of a pair: a mirror of the first, with a kick of its own.
  second(dt, g, dual, pos, rot, C, L, back, up) {
    const T = this.two, b = this.back2.step(dt), u = this.up2.step(dt); T.visible = !!dual; if (!dual) return; const one = pos.z - back, x = rot.x - up; this.gone2 = (this.gone2 ?? 0) + ((C.k > 0.02 ? 1 : 0) - (this.gone2 ?? 0)) * ease(16, dt); T.position.set(-pos.x + 2 * (this.lagX.x * lerp(1, 0.25, this.a) + (this.side.x) * (1 - this.a)), pos.y - this.gone2 * 0.32, one + b); T.rotation.set(x + u - this.gone2 * 0.7, -rot.y - 2 * this.lagX.x * 1.7 * (1 - this.a), -rot.z * 0.6, 'YXZ'); T.updateMatrix();
  }
  // What your left hand does with the powers of your class. Returns where it is, how it is turned and how far it has let go of the gun.
  casting(dt) {
    const C = this.cast; this.orb.visible = this.knife.visible = false; if (!C) return { k: 0 }; C.t += dt; const t = C.t / C.len; if (t >= 1) { this.cast = null; return { k: 0 }; } const c = this.hue, K = C.kind, palm = (a, b = 0) => Qe(a, b, Math.PI - 0.1);
    if (K === 'throw') { const out = smooth(0.0, 0.26, t), go = smooth(0.30, 0.50, t), k = span(0, 0.20, 0.66, 1, t); this.orb.visible = t < 0.42; this.orb.material.color.setRGB(c[0] * 1.2, c[1] * 1.2, c[2] * 1.2); return { k, p: V3(lerp(-0.20, -0.06, go), lerp(-0.10, -0.03, go) - (1 - out) * 0.1, lerp(-0.20, -0.46, go)), q: Qe(lerp(0.85, -0.35, go), lerp(0.2, -0.1, go), Math.PI * 0.5 + 0.3), grip: t < 0.40 ? 'pinch' : 'open', orb: 1, spark: t < 0.42 }; }
    // Across the body, then out: the blade leaves at the end of the swing.
    if (K === 'fling') { const go = smooth(0.16, 0.42, t), k = span(0, 0.16, 0.62, 1, t); this.knife.visible = t < 0.30; return { k, p: V3(lerp(0.03, -0.30, go), lerp(-0.045, -0.10, go), lerp(-0.26, -0.40, go)), q: Qe(lerp(0.15, 0.05, go), lerp(1.25, -0.55, go), Math.PI * 0.5 + lerp(-0.2, 0.5, go)), grip: t < 0.28 ? 'pinch' : 'open', knife: 1, spark: t < 0.5, low: 0.05, tip: 0.22 }; }
    if (K === 'catch') { const k = span(0, 0.25, 0.55, 1, t); this.knife.visible = t > 0.22; return { k, p: V3(-0.17, -0.055, -0.36), q: Qe(0.35, -0.25, Math.PI * 0.5 + 0.2), grip: t > 0.2 ? 'pinch' : 'open', knife: 1, spark: 1 }; }
    if (K === 'jab') { const go = span(0.08, 0.30, 0.36, 0.72, t), k = span(0, 0.14, 0.66, 1, t); return { k, p: V3(lerp(-0.21, -0.015, go), lerp(-0.15, -0.045, go), lerp(-0.16, -0.50, go)), q: Qe(lerp(0.25, 0.06, go), lerp(-0.1, -0.22, go), Math.PI * 0.5 + 0.35), grip: 'fist', low: 0.06, wide: 0.05, tip: 0.28 }; }
    if (K === 'raise') { const go = smooth(0.10, 0.42, t); return { k: span(0, 0.18, 0.66, 1, t), p: V3(-0.10, lerp(-0.26, -0.025, go), lerp(-0.26, -0.44, go)), q: palm(lerp(0.4, 1.25, go), 0.05), grip: 'open', spark: 1, low: 0.05 }; }
    if (K === 'press') { const go = smooth(0.24, 0.48, t); return { k: span(0, 0.20, 0.70, 1, t), p: V3(-0.11, lerp(-0.02, -0.17, go), -0.40), q: Qe(lerp(0.35, -0.10, go), 0.1, 0.1), grip: 'open', spark: 1, low: 0.03 }; }
    if (K === 'shove') { const go = smooth(0.14, 0.34, t); return { k: span(0, 0.14, 0.62, 1, t), p: V3(lerp(-0.20, -0.06, go), lerp(-0.10, -0.045, go), lerp(-0.18, -0.52, go)), q: palm(1.25, 0.05), grip: 'open', spark: 1, low: 0.06, wide: 0.04 }; }
    if (K === 'charge') { const k = span(0, 0.14, 0.74, 1, t); return { k, p: V3(-0.02, -0.115, -0.30), q: Qe(0.1, -1.25, Math.PI * 0.5 + 0.3), grip: 'fist', low: 0.13, wide: 0.08, tip: 0.5 }; }
    if (K === 'call') { const up = smooth(0.0, 0.35, t), shut = t > 0.46; return { k: span(0, 0.18, 0.74, 1, t), p: V3(-0.11, lerp(-0.22, -0.02, up), -0.36), q: palm(1.05, 0.1), grip: shut ? 'fist' : 'cast', spark: 2, low: 0.05 }; }
    const go = smooth(0.55, 0.74, t); this.orb.visible = t < 0.68; this.orb.material.color.setRGB(4.5, 2.4, 4.2); this.orb.scale.setScalar(0.4 + 1.5 * smooth(0, 0.5, t)); return { k: span(0, 0.18, 0.80, 1, t), p: V3(lerp(-0.12, -0.05, go), lerp(-0.10, 0.03, go), lerp(-0.34, -0.50, go)), q: Qe(lerp(0.30, 1.1, go), 0.1, Math.PI - 0.1), grip: 'open', orb: 1, spark: 2, low: 0.07 };
  }
  // The Bulwark's super: no gun, two burning fists. They go up while you fly and come down with you.
  hammer(dt, p, k) {
    const h = this.h; this.fire.forEach((m) => (m.visible = k > 0.05)); if (k < 0.02) return; const T = this.fistT; if (T >= 0) this.fistT += dt; const up = this.fistUp = (this.fistUp ?? 0) + ((p.leap ? 1 : 0) - (this.fistUp ?? 0)) * ease(p.leap ? 14 : 30, dt), hit = T >= 0 && T < 0.5 ? 1 - smooth(0.10, 0.5, T) : 0, w = Math.sin(this.t * 7) * 0.004;
    for (const [H, s, i] of [[h.R, 1, 0], [h.L, -1, 1]]) { const P = V3(s * lerp(0.165, lerp(0.19, 0.12, hit), Math.max(up, hit)), lerp(-0.135, 0.115, up) - hit * 0.13 - (1 - k) * 0.3 + w * s, lerp(-0.36, -0.46, up) - hit * 0.10), Q = Qe(lerp(0.30, 1.15, up) - hit * 0.5, s * 0.25, s * -(Math.PI * 0.5 + 0.2)); H.bend(GRIPS.fist, ease(20, dt)); h.put(H, null, P, Q, V3(s * 0.32, -0.46, 0.04)); const m = this.fire[i]; m.position.copy(P).add(V3(0, 0.035, -0.055).applyQuaternion(Q)); m.quaternion.identity(); m.material.uniforms.uA.value = k * (0.8 + up * 0.5 + hit * 1.4); m.scale.set(1 + hit * 0.5, 1.6 + up * 0.7 + hit * 0.6, 1 + hit * 0.5); }
  }
  // A laser glows brighter and redder the hotter it is.
  heat(dt, g, p, item) { if (!GUNS[this.base]?.laser || item.base !== this.base) return; const G = p.guns[p.cur], h = clamp(1 - p.ammo[p.cur] / G.mag), o = g.mat.own; this.warm = (this.warm ?? 0) + (h - (this.warm ?? 0)) * ease(12, dt); const q = smooth(0.35, 1, this.warm), b = this.warm > 0.8 ? 0.75 + 0.25 * Math.sin(this.t * 26) : 1; o.uGlowK.value = g.glow0 * (1 + this.warm * 1.6) * b * (1 - (HOLD[this.base].dim ?? 0) * this.a); o.uPal.value[5].set(lerp(g.pal0.x, 1.0, q), lerp(g.pal0.y, 0.24, q), lerp(g.pal0.z, 0.05, q), g.pal0.w); if (this.warm > 0.86) this.steam = Math.max(this.steam ?? 0, 0.35); }
  left(g, L, C, a, away, e) {
    const h = this.h; if (this.two.visible) { if (C.k <= 0.02 || !C.p) { h.L.bend(GRIPS.hold, e); h.put(h.L, this.two.matrix, GRIP_L.p, GRIP_L.q, LEFT_ELBOW); return; } }
    const pistol = !g.at.hold, D = pistol ? LEFT_PISTOL : LEFT, G = h.gun.matrix, base = pistol ? D.off.clone() : V3(...g.at.hold).add(D.off); if (this.shown.kind === 'grebe') base.z += this.slideZ ?? 0;
    const P = base.applyMatrix4(G), Q = new THREE.Quaternion().setFromRotationMatrix(G).multiply(D.q); let grip = pistol ? 'hold' : 'under', elbow = D.elbow.clone(); if (L.wide) { elbow.x -= 0.13 * L.wide; elbow.y += 0.05 * L.wide; } // while the gun lies over to load, the arm stays clear of the other hand
   
    for (const s of [L.hand, L.hand2]) if (s && s.k > 0) { P.lerp(s.p.clone().applyMatrix4(G), s.k); Q.slerp(new THREE.Quaternion().setFromRotationMatrix(G).multiply(s.q), s.k); if (s.k > 0.4) grip = s.grip; if (s.elbow) elbow.lerp(s.elbow, s.k); }
    if (C.k > 0) { P.lerp(C.p, C.k); Q.slerp(C.q, C.k); if (C.k > 0.25) grip = C.grip; elbow = V3(-0.34, -0.42, 0.02); if (C.orb) this.orb.position.copy(P).add(V3(0.005, 0.035, -0.095).applyQuaternion(Q)); if (C.knife) { this.knife.position.copy(P).add(V3(-0.01, 0.015, -0.115).applyQuaternion(Q)); this.knife.quaternion.copy(Q).multiply(Qe(0.2, 1.3, 0.5)); }
      // The element of your class plays around your fingers.
      if (C.spark && Math.random() < (C.spark > 1 ? 0.9 : 0.55)) { const m = () => P.clone().add(V3((Math.random() - 0.5) * 0.10, (Math.random() - 0.4) * 0.09, -0.02 - Math.random() * 0.13).applyQuaternion(Q)).toArray(); this.arcs.add(m(), m(), this.hue, { w: 0.0035, jag: 0.012, life: 0.09, rate: 40 }); } }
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
