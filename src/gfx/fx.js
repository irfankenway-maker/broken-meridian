// Everything small and quick: flying glass, sparks, dust, tracers, bullet marks, bursts of light.
// Each kind is one draw call. A piece is written once, when it is born; the graphics chip works out its flight from its age.
import * as THREE from 'three';
import { U, SKY, FOG } from './light.js';
import { dice } from '../rng.js';

const V3 = THREE.Vector3;
// A ring of instances: a new one takes the place of the oldest.
class Pool {
  constructor(geo, n, parts, mat) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.instanceCount = n;
    this.n = n; this.i = 0; this.a = {};
    for (const k of parts) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); a.array.fill(-1e4); g.setAttribute(k, a); this.a[k] = a; }
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  add(o) { const i = this.i; this.i = (i + 1) % this.n; for (const k in o) { const a = this.a[k], v = o[k]; a.array.set(v, i * 4); a.needsUpdate = true; } return i; }
  clear() { for (const k in this.a) { this.a[k].array.fill(-1e4); this.a[k].needsUpdate = true; } }
}
const SPIN = 'mat3 spin(vec3 a, float g) { float c = cos(g), s = sin(g), q = 1. - c; return mat3(q*a.x*a.x+c, q*a.x*a.y-s*a.z, q*a.z*a.x+s*a.y, q*a.x*a.y+s*a.z, q*a.y*a.y+c, q*a.y*a.z-s*a.x, q*a.z*a.x-s*a.y, q*a.y*a.z+s*a.x, q*a.z*a.z+c); } float r1(float p) { return fract(sin(p * 127.1) * 43758.5); }\n';
const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export class Fx {
  constructor(scale = 1) {
    this.group = new THREE.Group(); this.r = dice(77); this.now = { value: 0 }; this.real = { value: 0 }; this.view = { value: new THREE.Vector2(1, 1) };
    const u = { ...U, uNow: this.now, uReal: this.real, uView: this.view }, add = (p, order = 12) => { p.mesh.renderOrder = order; this.group.add(p.mesh); return p; };
    // A flat, sharp sliver of glass.
    const s = new THREE.BufferGeometry(), T = [[-0.55, -0.35, 0], [0.62, -0.18, 0], [0.05, 0.75, 0], [0, 0.02, 0.10], [0, 0.02, -0.10]], F = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 4], [2, 1, 4], [0, 2, 4]], P = [], N = [];
    for (const f of F) { const [a, b, c] = f.map((i) => new V3(...T[i])), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const q of [a, b, c]) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); } }
    s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    this.shards = add(new Pool(s, Math.round(520 * scale), ['aP', 'aV', 'aK'], new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, vertexShader: `attribute vec4 aP, aV, aK; uniform float uNow; varying vec3 vP, vN; varying vec2 vK; ${SPIN}
      void main() { float t = uNow - aP.w, life = aK.w; if (t < 0. || t > life) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 c = aP.xyz, v = aV.xyz; float g = 9.8, y0 = max(c.y - aK.y, 0.), tl = (v.y + sqrt(v.y * v.y + 2. * g * y0)) / g, w;
        if (t < tl) { c += v * t; c.y -= .5 * g * t * t; w = t; } else { float tb = t - tl, vb = (g * tl - v.y) * .30; c += vec3(v.x, 0., v.z) * (tl + (1. - exp(-4. * tb)) / 4. * .5); c.y = aK.y + .015 + max(vb * tb - .5 * g * tb * tb, 0.); w = tl + (1. - exp(-5. * tb)) / 5.; }
        vec3 ax = normalize(vec3(r1(aK.x), r1(aK.x + 2.), r1(aK.x + 5.)) - .5); mat3 S = spin(ax, w * (5. + 16. * r1(aK.x + 7.)) + aK.x); vec3 p = position * vec3(1., .6 + r1(aK.x + 9.), 1.); float k = aV.w * (1. - smoothstep(life * .7, life, t)); vP = c + S * p * k; vN = S * normal; vK = vec2(aK.z, t / life); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: SKY + FOG + `uniform samplerCube uEnv; varying vec3 vP, vN; varying vec2 vK; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float F = .06 + .94 * pow(1. - max(dot(N, V), 0.), 4.); vec3 R = textureLod(uEnv, reflect(-V, N), 1.).rgb, c; float a = 1.;
        if (vK.x < 1.5) { c = vec3(.10, .42, .50) * textureLod(uEnv, refract(-V, N, .7), 2.).rgb * .55 + R * (F + .10) * 1.2 + uSunC * pow(max(dot(N, normalize(uSun + V)), 0.), 90.) * 1.5; c += vec3(3., 1.1, .28) * step(.5, vK.x) * exp(-vK.y * 9.) * 1.6; a = .82 + F * .2; } else { c = vec3(.30, .28, .25) * (vec3(.35, .42, .48) + uSunC * .30 * max(dot(N, uSun), 0.)); }
        gl_FragColor = vec4(haze(c, vP, cameraPosition), a); }` })));
    // Sparks: streaks as long as they are fast.
    const q = new THREE.PlaneGeometry(1, 1);
    this.sparks = add(new Pool(q, Math.round(560 * scale), ['aP', 'aV', 'aC', 'aK'], new THREE.ShaderMaterial({ uniforms: u, ...GLOW, vertexShader: `attribute vec4 aP, aV, aC, aK; uniform float uNow; uniform vec2 uView; varying vec4 vC; varying vec2 vU;
      vec3 at(float t) { float d = aK.x; vec3 p = aP.xyz + aV.xyz * (1. - exp(-d * t)) / d; p.y -= aK.y * .5 * t * t; return p; }
      void main() { float t = uNow - aP.w, life = aV.w; if (t < 0. || t > life) { gl_Position = vec4(2., 2., 2., 1.); return; } float k = t / life; vec4 a = viewMatrix * vec4(at(t), 1.), b = viewMatrix * vec4(at(max(t - aK.z, 0.)), 1.); vec2 d = a.xy / -a.z - b.xy / -b.z; float L = length(d); d = L > 1e-4 ? d / L : vec2(1., 0.); vec4 m = mix(b, a, uv.x); float w = aK.w * (1. - k * .6), px = -m.z * .0016; w = max(w, px); m.xy += vec2(-d.y, d.x) * (uv.y - .5) * w * 2. + d * (uv.x - .5) * w * 2.; m.z += .02; vU = uv * 2. - 1.; vC = vec4(aC.rgb * (1. - k * k), 1.); gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'varying vec4 vC; varying vec2 vU; void main() { float a = (1. - vU.y * vU.y) * (1. - vU.x * vU.x * vU.x * vU.x) * smoothstep(1.35, .7, length(vU)); gl_FragColor = vec4(vC.rgb * a * a, 1.); }' })), 14);
    // Dust and smoke.
    this.puffs = add(new Pool(q, Math.round(90 * scale), ['aP', 'aV', 'aC', 'aK'], new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aP, aV, aC, aK; uniform float uNow; varying vec4 vC; varying vec2 vU; varying vec3 vW; varying float vS;
      void main() { float t = uNow - aP.w, life = aV.w; if (t < 0. || t > life) { gl_Position = vec4(2., 2., 2., 1.); return; } float k = t / life; vec3 p = aP.xyz + aV.xyz * (1. - exp(-aK.x * t)) / aK.x; float s = mix(aK.y, aK.z, 1. - pow(1. - k, 2.5)), a = aK.w * 6.28 + t * (aK.w - .5) * 1.2; vec4 m = viewMatrix * vec4(p, 1.); vec2 c = position.xy * s; m.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * c; vW = p; vU = position.xy * 2.; vS = aK.w * 40.; vC = vec4(aC.rgb, aC.a * smoothstep(0., .08, k) * pow(1. - k, 1.6)); gl_Position = projectionMatrix * m; }`,
      fragmentShader: SKY + FOG + `varying vec4 vC; varying vec2 vU; varying vec3 vW; varying float vS; void main() { float d = length(vU), n = fbm(vec3(vU * 1.7, vS)); float a = vC.a * smoothstep(1., .25, d + (n - .5) * 1.1); if (a < .004) discard; vec3 V = normalize(vW - cameraPosition); vec3 c = vC.rgb * (.55 + .7 * n) * (vec3(.42, .50, .56) + uSunC * (.10 + .20 * pow(max(dot(V, uSun), 0.), 4.))); gl_FragColor = vec4(haze(c, vW, cameraPosition), a); }` })), 13);
    // Shots you can follow with your eye.
    this.trails = add(new Pool(q, 48, ['aP', 'aV', 'aC'], new THREE.ShaderMaterial({ uniforms: u, ...GLOW, side: THREE.DoubleSide, vertexShader: `attribute vec4 aP, aV, aC; uniform float uReal; varying vec3 vC; varying vec2 vU; void main() { float t = uReal - aP.w; vec3 d = aV.xyz - aP.xyz; float L = length(d), h = t * aC.w, tail = max(h - aV.w, 0.); if (t < 0. || tail >= L) { gl_Position = vec4(2., 2., 2., 1.); return; } d /= L; vec4 a = viewMatrix * vec4(aP.xyz + d * min(h, L), 1.), b = viewMatrix * vec4(aP.xyz + d * tail, 1.); b.z = min(b.z, -.05); a.z = min(a.z, -.05); vec2 e = normalize(a.xy / -a.z - b.xy / -b.z + 1e-5); vec4 m = mix(b, a, uv.x); float w = max(.010, -m.z * .0016); m.xy += vec2(-e.y, e.x) * (uv.y - .5) * w * 2.; vU = vec2(uv.x, uv.y * 2. - 1.); vC = aC.rgb; gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'varying vec3 vC; varying vec2 vU; void main() { float a = (1. - vU.y * vU.y) * vU.x * vU.x; gl_FragColor = vec4(vC * a, 1.); }' })), 14);
    // Marks that bullets leave.
    this.marks = add(new Pool(q, Math.round(90 * scale), ['aP', 'aV', 'aK'], new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: `attribute vec4 aP, aV, aK; uniform float uNow; varying vec2 vU; varying vec3 vK, vW; void main() { float t = uNow - aP.w; if (t < 0. || t > 16.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 n = aV.xyz, x = normalize(cross(abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), n)), y = cross(n, x); vU = position.xy * 2.; vK = vec3(aK.x, aK.y, 1. - smoothstep(12., 16., t)); vW = aP.xyz + (x * position.x + y * position.y) * aV.w + n * .006; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
      fragmentShader: SKY + FOG + 'varying vec2 vU; varying vec3 vK, vW; void main() { float a = atan(vU.y, vU.x), d = length(vU), e = .30 + .16 * n3(vec3(cos(a) * 2., sin(a) * 2., vK.x * 9.)); float pit = smoothstep(e, e * .5, d), chip = smoothstep(.95, .5, d + .5 * n3(vec3(vU * 5., vK.x * 7.))) * .55; vec3 c = mix(vec3(.42, .40, .36), vec3(.025), pit); float k = max(pit * .9, chip * (1. - vK.y)) * vK.z; if (k < .01) discard; gl_FragColor = vec4(haze(c, vW, cameraPosition), k); }' })), 4);
    // Shells of light that spread out.
    this.shells = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color() }, uA: { value: 0 } }, ...GLOW, side: THREE.DoubleSide, vertexShader: 'varying vec3 vN, vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: SKY + 'uniform vec3 uC; uniform float uA; varying vec3 vN, vP; void main() { vec3 V = normalize(cameraPosition - vP); float f = 1. - abs(dot(normalize(vN), V)); f = pow(f, 5.) * smoothstep(1., .9, f); f *= .4 + 1.1 * n3(vP * 2.2 + uTime); gl_FragColor = vec4(uC * f * uA, 1.); }' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 15; m.own = { t: 9, len: 1 }; this.group.add(m); return m; });
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 12, 1.7); l.own = { t: 9, len: 0.1, k: 0 }; this.group.add(l); return l; });
  }
  // --- One of each ---
  shard(x, y, z, vx, vy, vz, size, floor, kind = 0, life = 2.6) { this.shards.add({ aP: [x, y, z, this.now.value], aV: [vx, vy, vz, size], aK: [this.r() * 90, floor, kind, life * (0.7 + 0.5 * this.r())] }); }
  spark(x, y, z, vx, vy, vz, c, o = {}) { this.sparks.add({ aP: [x, y, z, this.now.value - (o.late ?? 0)], aV: [vx, vy, vz, o.life ?? 0.4], aC: [c[0], c[1], c[2], 1], aK: [o.drag ?? 3, o.g ?? 9, o.tail ?? 0.035, o.w ?? 0.006] }); }
  puff(x, y, z, vx, vy, vz, c, a, from, to, life, drag = 2.5) { this.puffs.add({ aP: [x, y, z, this.now.value], aV: [vx, vy, vz, life], aC: [c[0], c[1], c[2], a], aK: [drag, from, to, this.r()] }); }
  trail(a, b, c, len = 7, speed = 240) { this.trails.add({ aP: [a[0], a[1], a[2], this.real.value], aV: [b[0], b[1], b[2], len], aC: [c[0], c[1], c[2], speed] }); }
  mark(x, y, z, n, size, soil) { this.marks.add({ aP: [x, y, z, this.now.value], aV: [n[0], n[1], n[2], size], aK: [this.r(), soil ? 1 : 0, 0, 0] }); }
  shell(x, y, z, c, r0, r1, len, a = 1) { const m = this.shells.reduce((p, q) => (q.own.t / q.own.len > p.own.t / p.own.len ? q : p)); m.own = { t: 0, len, r0, r1, a }; m.position.set(x, y, z); m.material.uniforms.uC.value.setRGB(...c); m.visible = true; return m; }
  light(x, y, z, c, k, far, len) { const l = this.lights.reduce((p, q) => (q.intensity < p.intensity ? q : p)); l.own = { t: 0, len, k }; l.position.set(x, y, z); l.color.setRGB(...c); l.distance = far; l.intensity = k; }
  // --- Whole events ---
  // Glass that comes off a hunter: the piece itself and some dust of glass.
  chip(s) { const r = this.r, n = 2 + (r() < 0.5); for (let i = 0; i < n; i++) this.shard(s.x + r.range(-0.05, 0.05), s.y + r.range(-0.05, 0.05), s.z + r.range(-0.05, 0.05), s.dx * r.range(-0.5, 2.6) + r.range(-1.6, 1.6), s.dy + r.range(0.6, 3.2), s.dz * r.range(-0.5, 2.6) + r.range(-1.6, 1.6), s.size * r.range(0.5, 1.15), s.floor, r() < 0.35 ? 1 : 0); }
  // What leaves the gun besides the shot: light on everything around you, burning powder, and smoke. d: where the gun points. big: 1 for a small gun. aim: 1 while you look through the sights, when less may stand in the way.
  // scoped: you look through glass and the gun is out of the picture, so only its light is left.
  // Something bursts: a white heart, a ball of fire that turns to smoke, sparks, splinters, a ring of dust and a burnt mark.
  boom(x, y, z, r, floor, blue) {
    const q = this.r, c = blue ? [0.9, 2.0, 4.2] : [4.6, 2.0, 0.55], hot = blue ? [0.6, 1.2, 2.6] : [2.6, 1.05, 0.28], k = r / 5; this.light(x, y + 0.6, z, blue ? [0.4, 0.7, 1] : [1, 0.58, 0.24], 95 * k, 9 + r * 4, 0.38); this.light(x, y + 1.2, z, blue ? [0.4, 0.7, 1] : [1, 0.45, 0.16], 34 * k, 6 + r * 3, 0.9);
    this.shell(x, y, z, [6, 5.2, 4.2], 0.3, r * 0.55, 0.13, 1); this.shell(x, y, z, c, 0.5, r * 1.05, 0.26, 0.5); this.spark(x, y, z, 0, 0.1, 0, [8, 6.4, 4.4], { life: 0.09, w: 0.7 * k, g: 0 });
    for (let i = 0; i < 14; i++) { const a = q() * 6.283, v = q.range(1.5, 5) * k; this.puff(x + Math.sin(a) * 0.5, y + q.range(0.2, 1), z + Math.cos(a) * 0.5, Math.sin(a) * v, q.range(1.4, 4.2) * k, Math.cos(a) * v, [0.10, 0.088, 0.08], 0.78, 1.0 * k, q.range(2.6, 4.6) * k, q.range(1.1, 2.6), 2.2); }
    for (let i = 0; i < 20; i++) { const a = q() * 6.283, v = q.range(1.5, 10) * k; this.puff(x + Math.sin(a) * 0.3, y + q.range(-0.2, 0.7), z + Math.cos(a) * 0.3, Math.sin(a) * v, q.range(0, 8) * k, Math.cos(a) * v, i % 3 ? hot : [hot[0] * 1.6, hot[1] * 2, hot[2] * 2.4], 1, 0.7 * k, q.range(1.9, 3.4) * k, q.range(0.26, 0.62), 5); }
    for (let i = 0; i < 30; i++) { const a = q() * 6.283, v = q.range(4, 17) * k; this.spark(x, y, z, Math.sin(a) * v, q.range(0, 12) * k, Math.cos(a) * v, c, { life: q.range(0.3, 0.9), w: 0.014, tail: 0.05, drag: 1.6 }); } for (let i = 0; i < 12; i++) { const a = q() * 6.283, v = q.range(2, 9) * k; this.shard(x, y, z, Math.sin(a) * v, q.range(2, 9), Math.cos(a) * v, q.range(0.03, 0.10), floor, i % 3 ? 2 : 1, 2.2); }
    if (y - floor < 2.4) { this.dust(x, floor, z, 7, 1.9 * k); this.mark(x, floor + 0.02, z, [0, 1, 0], 1.5 * k, 0); }
  }
  muzzle(m, d, big, aim, c = [1, 0.60, 0.26], scoped = false, beam = false) {
    const r = this.r, hot = [c[0] * 5, c[1] * 5, c[2] * 5]; this.light(m[0] + d[0] * 0.5, m[1] + d[1] * 0.5 + 0.1, m[2] + d[2] * 0.5, c, 9 * big, 7 + 4 * big, 0.05 + 0.02 * big); if (scoped || beam) return;
    for (let i = Math.round((2 + 5 * big * big) * (1 - 0.4 * aim)); i > 0; i--) { const v = r.range(5, 15) * Math.sqrt(big), w = v * 0.20 * big; this.spark(m[0], m[1], m[2], d[0] * v + r.range(-w, w), d[1] * v + r.range(-w, w) + 0.4, d[2] * v + r.range(-w, w), hot, { life: r.range(0.06, 0.18), w: 0.0035, drag: 6, tail: 0.022 }); }
    if (big > 1.5 || r() < 0.55) for (let i = big > 1.5 ? 3 : 1; i > 0; i--) { const v = r.range(1.2, 4.2) * big * 0.7; this.puff(m[0] + d[0] * 0.15, m[1] + d[1] * 0.15 + 0.02, m[2] + d[2] * 0.15, d[0] * v + r.range(-0.4, 0.4), d[1] * v + r.range(0.25, 0.7), d[2] * v + r.range(-0.4, 0.4), [0.62, 0.60, 0.58], (0.09 + 0.05 * big) * (1 - 0.72 * aim), 0.05, r.range(0.30, 0.45) * big, r.range(0.35, 0.65) * Math.sqrt(big), 4); }
  }
  // hard: how heavy the shot was. A heavy one also knocks glass out of the far side.
  hitGlass(s, ember, hard = 1) {
    const r = this.r, n = Math.round((ember ? 17 : 8) * Math.min(1.7, hard)); this.spark(s.x - s.dx * 0.10, s.y - s.dy * 0.10, s.z - s.dz * 0.10, 0, 0, 0, ember ? [11, 5, 1.4] : [2.6, 4.2, 4.4], { life: ember ? 0.10 : 0.07, w: (ember ? 0.21 : 0.12) * Math.sqrt(hard), g: 0 });
    for (let i = hard > 1.3 || ember ? Math.round(3 * hard) : 1; i > 0; i--) this.shard(s.x, s.y, s.z, s.dx * r.range(2, 7) * hard + r.range(-1.5, 1.5), r.range(0.5, 3.5), s.dz * r.range(2, 7) * hard + r.range(-1.5, 1.5), r.range(0.025, 0.07), s.floor, ember ? 1 : 0, 2);
    for (let i = 0; i < n; i++) { const v = r.range(2, ember ? 13 : 8) * Math.min(1.5, hard); this.spark(s.x, s.y, s.z, -s.dx * v * r.range(0.1, 0.9) + r.range(-1, 1) * v * 0.6, -s.dy * v * 0.5 + r.range(-0.4, 1) * v * 0.6, -s.dz * v * r.range(0.1, 0.9) + r.range(-1, 1) * v * 0.6, ember ? [5, 2.2, 0.55] : [1.3, 2.3, 2.5], { life: r.range(0.16, 0.45), w: ember ? 0.012 : 0.007 }); }
    for (let i = 0; i < (ember ? 4 : 2); i++) this.shard(s.x, s.y, s.z, -s.dx * r.range(0.5, 3) + r.range(-1.6, 1.6), r.range(0.5, 3), -s.dz * r.range(0.5, 3) + r.range(-1.6, 1.6), r.range(0.02, 0.055), s.floor, ember ? 1 : 0, 1.8); if (ember) this.light(s.x - s.dx * 0.4, s.y, s.z - s.dz * 0.4, [1, 0.5, 0.16], 11 * Math.min(1.8, hard), 8, 0.13);
  }
  hitStone(s) {
    const r = this.r, soil = s.soil, c = soil ? [0.34, 0.28, 0.20] : [0.50, 0.48, 0.44]; this.mark(s.x, s.y, s.z, [s.nx, s.ny, s.nz], r.range(0.11, 0.17) * (soil ? 1.3 : 1), soil); this.puff(s.x + s.nx * 0.05, s.y + s.ny * 0.05, s.z + s.nz * 0.05, s.nx * 1.5 + r.range(-0.3, 0.3), s.ny * 1.5 + 0.4, s.nz * 1.5 + r.range(-0.3, 0.3), c, 0.34, 0.10, r.range(0.5, 0.9), r.range(0.5, 0.9));
    for (let i = 0; i < 4; i++) this.shard(s.x, s.y, s.z, s.nx * r.range(1, 4) + r.range(-1.4, 1.4), s.ny * r.range(1, 4) + r.range(0, 2), s.nz * r.range(1, 4) + r.range(-1.4, 1.4), r.range(0.012, 0.035), s.floor, 2, 1.2); if (!soil) for (let i = 0; i < 4; i++) this.spark(s.x, s.y, s.z, s.nx * r.range(2, 7) + r.range(-3, 3), s.ny * r.range(2, 7) + r.range(-2, 3), s.nz * r.range(2, 7) + r.range(-3, 3), [3, 1.7, 0.6], { life: r.range(0.1, 0.25), w: 0.004 });
  }
  // A hunter breaks: its body already flies apart by itself; this is the light that got out.
  shatter(s, floor, h, clean) {
    const r = this.r, k = clean ? 1.6 : 1.15, hot = [4.4, 1.55, 0.36], P = s.foe?.push ?? [0, 0, 0], px = P[0] * 0.55, pz = P[2] * 0.55; this.spark(s.x, s.y, s.z, 0, 0, 0, clean ? [8.5, 3.9, 1.1] : [4, 3.1, 2.2], { life: clean ? 0.07 : 0.05, w: (clean ? 0.40 : 0.28) * Math.max(1, h * 0.4), g: 0 }); for (let i = 0; i < 30 * k; i++) { const a = r() * 6.283, e = r.range(-0.5, 1), v = r.range(2.5, 11) * k; this.spark(s.x, s.y, s.z, Math.cos(a) * v * (1 - e * e * 0.6) + px, e * v * 0.8 + 1, Math.sin(a) * v * (1 - e * e * 0.6) + pz, r() < 0.7 ? hot : [1.6, 2.6, 2.7], { life: r.range(0.25, 0.9), w: r.range(0.006, 0.014), drag: 2.2, tail: 0.05 }); }
    for (let i = 0; i < 18 * k; i++) this.shard(s.x + r.range(-0.2, 0.2), s.y + r.range(-h * 0.3, h * 0.3), s.z + r.range(-0.2, 0.2), r.range(-4, 4) * k + px * r.range(0.5, 1.6), r.range(0.5, 5.5) * k, r.range(-4, 4) * k + pz * r.range(0.5, 1.6), r.range(0.025, 0.09), floor, r() < 0.5 ? 1 : 0, 3.4); this.shell(s.x, s.y, s.z, clean ? [4.2, 1.9, 0.7] : [1.2, 1.9, 1.9], 0.2, (clean ? 2.6 : 1.7) * Math.max(1, h * 0.45), clean ? 0.24 : 0.18, clean ? 0.42 : 0.2); this.light(s.x, s.y, s.z, [1, 0.55, 0.2], clean ? 60 : 32, clean ? 17 : 13, clean ? 0.38 : 0.26);
    for (let i = 0; i < 9 * k; i++) this.spark(s.x + r.range(-0.4, 0.4), s.y + r.range(-0.6, 0.6), s.z + r.range(-0.4, 0.4), r.range(-0.6, 0.6), r.range(0.4, 1.7), r.range(-0.6, 0.6), [3.0, 1.2, 0.34], { life: r.range(1.0, 2.2), g: -0.5, drag: 0.9, w: 0.010, tail: 0.02 }); // embers that rise
  }
  dust(x, y, z, n, k = 1) { const r = this.r; for (let i = 0; i < n; i++) { const a = r() * 6.283, v = r.range(0.8, 2.6) * k; this.puff(x + Math.cos(a) * 0.3 * k, y + 0.12, z + Math.sin(a) * 0.3 * k, Math.cos(a) * v, r.range(0.2, 0.9) * k, Math.sin(a) * v, [0.42, 0.36, 0.28], 0.30, 0.3 * k, r.range(0.9, 1.7) * k, r.range(0.7, 1.4)); } }
  update(dt, now, w, h) {
    this.now.value = now; this.real.value += dt; this.view.value.set(w, h);
    for (const m of this.shells) if (m.visible) { const o = m.own; o.t += dt; const k = o.t / o.len; if (k >= 1) { m.visible = false; continue; } m.scale.setScalar(o.r0 + (o.r1 - o.r0) * (1 - (1 - k) ** 3)); m.material.uniforms.uA.value = (1 - k) ** 1.6 * o.a; }
    for (const l of this.lights) { const o = l.own; o.t += dt; l.intensity = o.t < o.len ? o.k * (1 - o.t / o.len) ** 2 : 0; }
  }
  clear() { for (const p of [this.shards, this.sparks, this.puffs, this.trails, this.marks]) p.clear(); for (const m of this.shells) m.visible = false; }
}
