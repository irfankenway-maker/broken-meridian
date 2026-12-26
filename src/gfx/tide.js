// The wave that stopped over the Held Tide: the water itself, its spray, the sea around the harbour, the place where the sea falls off the broken edge, and the gulls that fly past again and again.
import * as THREE from 'three';
import { U, SKY, FOG } from './light.js';
import { fbm2 } from '../sim/noise.js';
import { weld } from './weld.js';
import { dice, smooth, lerp } from '../rng.js';
// The outline of the wave, seen from the side. First number towards the town, second up, both as a share of its height. CURL is the middle, where it is about to land; SWELL the ends, where it is only a hill of water.
const CURL = [[-1.9, -0.01], [-1.35, 0.10], [-0.85, 0.32], [-0.42, 0.66], [-0.08, 0.90], [0.24, 1.0], [0.50, 0.965], [0.68, 0.87], [0.765, 0.755], [0.775, 0.69], [0.735, 0.70], [0.655, 0.775], [0.52, 0.825], [0.36, 0.80], [0.22, 0.68], [0.145, 0.50], [0.135, 0.31], [0.20, 0.145], [0.33, 0.04], [0.52, -0.012]];
const SWELL = [[-1.9, -0.01], [-1.35, 0.12], [-0.9, 0.36], [-0.55, 0.66], [-0.28, 0.88], [-0.10, 0.985], [0.0, 1.0], [0.06, 0.985], [0.10, 0.95], [0.125, 0.90], [0.14, 0.85], [0.155, 0.80], [0.175, 0.72], [0.20, 0.62], [0.225, 0.50], [0.26, 0.38], [0.31, 0.24], [0.38, 0.12], [0.47, 0.03], [0.58, -0.012]];
// How thick the water is that the sun has to come through, as a share of the height.
const THICK = [0.9, 0.9, 0.85, 0.62, 0.36, 0.17, 0.10, 0.05, 0.012, 0, 0.012, 0.05, 0.11, 0.19, 0.34, 0.5, 0.66, 0.85, 0.95, 1];
const FOAM = [0, 0, 0, 0.05, 0.10, 0.22, 0.42, 0.72, 0.95, 1, 0.95, 0.62, 0.36, 0.24, 0.18, 0.14, 0.14, 0.24, 0.55, 0.8];
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pick = (L, i) => L[Math.max(0, Math.min(L.length - 1, i))];
const WATER = `
uniform samplerCube uEnv; varying vec3 vP, vN, vB; varying vec3 vQ;
float rip(vec2 s) { return n3(vec3(s.x * .30, s.y * .085, 1.)) + .42 * n3(vec3(s.x * .95, s.y * .26, 4.)) + .16 * n3(vec3(s.x * 3.1, s.y * 1.1, 9.)); }
void main() {
  vec3 V = normalize(cameraPosition - vP), N0 = normalize(vN), B = normalize(vB); if (dot(N0, V) < 0.) N0 = -N0; vec2 s = vec2(vP.x, vQ.x); float L = length(cameraPosition - vP), e = .30, h = rip(s), dx = rip(s + vec2(e, 0.)) - h, dy = rip(s + vec2(0., e * 2.4)) - h;
  vec3 N = normalize(N0 - (vec3(1., 0., 0.) * dx * 1.5 + B * dy * 1.1) * mix(1., .4, smoothstep(60., 260., L))); if (dot(N, V) < .02) N = normalize(N + V * .1);
  float sun = max(dot(-V, uSun), 0.), th = vQ.y * (.8 + .4 * h); vec3 T = exp(-th * vec3(.30, .062, .078)); vec3 body = vec3(.006, .040, .046) * (1. + 1.4 * h) + uSunC * T * vec3(.10, .27, .235) * (.16 + .55 * pow(sun, 3.) + 1.0 * pow(sun, 18.)) * (.55 + .75 * h);
  float F = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N); vec3 mir = textureLod(uEnv, R, 1.5).rgb; vec3 c = mix(body, mir, F * .92) + uSunC * pow(max(dot(N, normalize(uSun + V)), 0.), 220.) * .8;
  // Foam: a torn net drawn up the face, thick at the lip and at the foot.
  float w = n3(vec3(s * vec2(.16, .07), 6.)) * 3.2, l1 = 1. - abs(n3(vec3(s.x * .30 + w, s.y * .085, 12.)) * 2. - 1.), l2 = 1. - abs(n3(vec3(s.x * .85 + w * 1.7, s.y * .30, 15.)) * 2. - 1.), net = max(l1 * l1 * l1 * .92, l2 * l2 * l2 * l2 * .8), fine = n3(vec3(s * vec2(5., 3.2), 2.)); float f = smoothstep(1.04 - vQ.z * .95, 1.22 - vQ.z * .80, net + (fine - .5) * .5 + vQ.z * .18);
  vec3 fc = vec3(.62, .70, .70) * (.34 + .5 * max(N.y, 0.)) + uSunC * vec3(.30, .36, .33) * exp(-th * .10) * (.10 + .8 * pow(sun, 2.5)); c = mix(c, fc * (.7 + .5 * fine), f * .92);
  gl_FragColor = vec4(haze(c, vP, cameraPosition), 1.);
}`;
const VERT = 'attribute vec3 q, b; varying vec3 vP, vN, vB, vQ; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; vN = normal; vB = b; vQ = q; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }';
// A sheet of water from rows of points. at(i, j) gives [x, y, z, along, thickness, foam].
function sheet(nx, ny, at, mat) {
  const pos = [], q = [], b = [], idx = [], P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = at(i, j); P.push(p); pos.push(p[0], p[1], p[2]); q.push(p[3], p[4], p[5]); }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = P[Math.min(ny, j + 1) * (nx + 1) + i], d = P[Math.max(0, j - 1) * (nx + 1) + i], x = u[0] - d[0], y = u[1] - d[1], z = u[2] - d[2], l = Math.hypot(x, y, z) || 1; b.push(x / l, y / l, z / l); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(b, 3)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, mat);
}
export class Tide {
  constructor(view) {
    const M = view.map.tide, r = dice(77); this.group = new THREE.Group(); this.water = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VERT, fragmentShader: SKY + FOG + WATER, side: THREE.DoubleSide });
    const top = (x) => M.h * Math.exp(-x * x / (M.w * M.w)) * smooth(-172, -88, x), foot = (x) => M.z + 0.0014 * x * x, curl = (x) => smooth(150, 70, Math.abs(x - 6)) * (0.90 + 0.10 * Math.sin(x * 0.07));
    // One point of the wave: x along it, t from the back (0) over the lip to the foot (1).
    const NP = CURL.length - 1, wave = (x, t) => { const k = curl(x), h = Math.max(0.3, top(x)), f = t * NP, i = Math.min(NP - 1, Math.floor(f)), u = f - i, P = (n) => [lerp(pick(SWELL, n)[0], pick(CURL, n)[0], k), lerp(pick(SWELL, n)[1], pick(CURL, n)[1], k)], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], lip = Math.exp(-((f - 8.5) ** 2) / 9) * k, rag = (fbm2(x * 0.10 + 5, 2, 4) - 0.47) * 0.20 + (fbm2(x * 0.45, 8, 3) - 0.45) * 0.07; const z = cat(a[0], b[0], c[0], d[0], u) + lip * rag, y = cat(a[1], b[1], c[1], d[1], u) - lip * Math.abs(rag) * 0.5; const mass = (fbm2(x * 0.035, f * 0.35 + 30, 3) - 0.45) * 0.05; return [x, y * h, foot(x) + (z + mass) * h, lerp(pick(THICK, i), pick(THICK, i + 1), u) * h, lerp(pick(FOAM, i), pick(FOAM, i + 1), u) * lerp(0.45, 1, k), h]; };
    const NX = 190, NY = 76, xs = Array.from({ length: NX + 1 }, (_, i) => { const u = i / NX * 2 - 1; return 8 + (u * 0.52 + u * u * u * 0.48) * (u < 0 ? 182 : 330); }), ts = Array.from({ length: NY + 1 }, (_, j) => { const u = j / NY; return u; }), arc = new Float32Array(NX + 1), last = [];
    this.wave = sheet(NX, NY, (i, j) => { const p = wave(xs[i], ts[j]), o = last[i]; if (o) arc[i] += Math.hypot(p[1] - o[1], p[2] - o[2]); last[i] = p; return [p[0], p[1], p[2], arc[i], p[3], p[4]]; }, this.water); this.group.add(this.wave);
    // The open sea, and the fall: where the ring broke, the sea was pouring over the edge.
    const flat = (x0, x1, z0, z1, n) => sheet(n, n, (i, j) => { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, j / n); return [x, -0.55, z, -z, 30, 0.10]; }, this.water); this.group.add(flat(-132, 800, -900, -128, 6), flat(-78, 800, -128, 320, 6));
    this.group.add(sheet(60, 26, (i, j) => { const z = lerp(-420, -101, i / 60), t = j / 26, n = (fbm2(z * 0.06, t * 1.2, 4) - 0.45), out = smooth(0, 0.3, t) * 13 + n * 14 * t; return [-128 - out, -0.45 - Math.pow(Math.max(0, t - 0.08), 1.5) * 150, z, t * 160, 2 + 9 * (1 - t), 0.35 + 0.6 * t]; }, this.water));
    this.spray(wave, r); this.gulls(r);
  }
  // Drops and clots of foam thrown off the lip, hanging where they were.
  spray(wave, r) {
    const n = (this.sprayN = 2600), a = new Float32Array(n * 4), g = new THREE.InstancedBufferGeometry(), o = weld(new THREE.IcosahedronGeometry(1, 0)); g.setAttribute('position', o.attributes.position); g.setAttribute('normal', o.attributes.position); g.setIndex(o.index);
    for (let i = 0; i < n; i++) { const x = r.range(-95, 105), foot = i % 5 === 0, p = wave(x, foot ? r.range(0.93, 1) : r.range(0.36, 0.52)), out = Math.pow(r(), 2.4) * (foot ? 7 : 15), t = r.range(-0.9, 1.4); a.set([x + r.range(-2, 2), Math.max(0.15, p[1] + (foot ? out * 0.8 : Math.sin(t) * out * 0.75)), p[2] + (foot ? out * 0.4 : Math.cos(t) * out), (0.05 + 0.26 * Math.pow(r(), 5)) * (1 - out / 30) * 1.2], i * 4); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(5, 30, -95), 125);
    this.drops = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'attribute vec4 a; varying vec3 vP, vN; void main() { vec3 k = fract(a.xyz * 7.31) - .5; vP = a.xyz + position * a.w * (1. + k * .9); vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: SKY + FOG + 'varying vec3 vP, vN; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float s = max(dot(-V, uSun), 0.); vec3 c = vec3(.50, .60, .60) * (.45 + .35 * N.y) + uSunC * vec3(.55, .62, .55) * (.10 + .55 * pow(s, 3.)) * (.55 + .45 * dot(N, uSun)); gl_FragColor = vec4(haze(c, vP, cameraPosition), 1.); }' })); this.group.add(this.drops);
  }
  // Seven gulls. They cross the harbour in eleven seconds, and then they cross it again: the same gulls, the same way.
  gulls(r) {
    const pos = [], w = [], tri = (...L) => L.forEach(([x, y, z, k]) => { pos.push(x, y, z); w.push(k); }); tri([0, 0.05, -0.42, 0], [-0.07, 0, 0, 0], [0.07, 0, 0, 0], [0, 0, 0.55, 0], [0.07, 0, 0, 0], [-0.07, 0, 0, 0], [0, -0.07, 0, 0], [-0.07, 0, 0, 0], [0, 0.05, -0.42, 0], [0, -0.07, 0, 0], [0, 0.05, -0.42, 0], [0.07, 0, 0, 0]); for (const s of [1, -1]) tri([0.04 * s, 0.03, -0.16, 0], [0.62 * s, 0.03, -0.20, 0.62], [0.04 * s, 0.03, 0.10, 0], [0.62 * s, 0.03, -0.20, 0.62], [0.55 * s, 0.03, 0.04, 0.55], [0.04 * s, 0.03, 0.10, 0], [0.62 * s, 0.03, -0.20, 0.62], [1.18 * s, 0.03, 0.10, 1.18], [0.55 * s, 0.03, 0.04, 0.55]);
    const g = new THREE.InstancedBufferGeometry(), n = 7, a = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1)); for (let i = 0; i < n; i++) a.set([(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.6 + r.range(-0.6, 0.6), r.range(-0.8, 0.8), Math.ceil(i / 2) * 2.4 + r.range(-0.5, 0.5), r()], i * 4); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.birds = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uT: { value: 0 } }, vertexShader: 'attribute float w; attribute vec4 a; uniform float uT; varying vec3 vP; varying float vW; vec3 way(float t) { return vec3(-70. + 150. * t, 24. + 6. * sin(t * 5.) , 62. - 120. * t + 26. * sin(t * 3.1)); } void main() { float t = uT, k = smoothstep(0., .035, t) * smoothstep(1., .965, t); vec3 c = way(t), f = normalize(way(t + .01) - c), s = normalize(cross(f, vec3(0., 1., 0.))), u = cross(s, f); float fl = sin(uT * 74. + a.w * 6.) * (.35 + .65 * smoothstep(-.2, .5, sin(uT * 19. + a.w * 5.))); vec3 p = position * k; p.y += abs(w) * fl * .55 * k; p += a.xyz * vec3(1., 1., -1.); vP = c + s * p.x + u * p.y - f * p.z; vW = abs(w); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: SKY + FOG + 'varying vec3 vP; varying float vW; void main() { vec3 c = mix(vec3(.62, .64, .64), vec3(.05), smoothstep(.95, 1.1, vW)) * (vec3(.5) + uSunC * .10); gl_FragColor = vec4(haze(c, vP, cameraPosition), 1.); }' })); this.birds.frustumCulled = false; this.group.add(this.birds);
  }
  amount(k) { this.drops.geometry.instanceCount = Math.round(this.sprayN * k); }
  update() { this.birds.material.uniforms.uT.value = (U.uTime.value / 11) % 1; }
}
