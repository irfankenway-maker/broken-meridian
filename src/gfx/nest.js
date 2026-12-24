// Crystals that grow out of the ground where the glass hunters sleep: tall ones to hide behind and low ones to crouch behind. Hundreds of them, so every kind is drawn in one go.
import * as THREE from 'three';
import { U, SKY, FOG, SHADE } from './light.js';
import { dice } from '../rng.js';
const UP = new THREE.Vector3(0, 1, 0);
// One bunch of six-sided crystals. L: x, z, height, thickness, lean, way. k is 1 at the root, where the light sits, and 0 at the tip.
function bunch(L, r) {
  const pos = [], nor = [], kk = [], tri = (a, b, c) => { const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize(); for (const v of [a, b, c]) { pos.push(v.p.x, v.p.y, v.p.z); nor.push(n.x, n.y, n.z); kk.push(v.k); } };
  for (const [x, z, h, w, lean, way] of L) {
    const d = new THREE.Vector3(Math.sin(way) * Math.sin(lean), Math.cos(lean), Math.cos(way) * Math.sin(lean)), q = new THREE.Quaternion().setFromUnitVectors(UP, d), turn = r() * 6, off = [r.range(-0.35, 0.35) * w, r.range(-0.35, 0.35) * w], R = Array.from({ length: 6 }, () => r.range(0.82, 1.12)), at = (u, y, s) => ({ p: new THREE.Vector3(Math.sin(turn + u * 1.047) * w * s * R[u % 6], y, Math.cos(turn + u * 1.047) * w * s * R[u % 6]).applyQuaternion(q).add(new THREE.Vector3(x, -0.3, z)), k: Math.max(0, 1 - y / h) }), top = { p: new THREE.Vector3(off[0], h, off[1]).applyQuaternion(q).add(new THREE.Vector3(x, -0.3, z)), k: 0 }, S = Array.from({ length: 6 }, () => h * r.range(0.70, 0.84));
    for (let u = 0; u < 6; u++) { const v = (u + 1) % 6, a = at(u, 0, 0.86), b = at(v, 0, 0.86), c = at(u, S[u], 1), e = at(v, S[v], 1); tri(a, b, e); tri(a, e, c); tri(c, e, top); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(kk, 1)); return g;
}
const TALL = (r) => { const L = [[0, 0, r.range(4.6, 5.4), 0.62, r.range(0, 0.10), r() * 6]]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r.range(-0.3, 0.3), d = r.range(0.45, 0.75); L.push([Math.sin(a) * d, Math.cos(a) * d, r.range(1.1, 3.6), r.range(0.17, 0.36), r.range(0.12, 0.42), a]); } return L; };
const LOW = (r) => { const L = [[0, 0, 1.45, 0.27, 0.05, 0]]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + r.range(-0.3, 0.3), d = r.range(0.18, 0.42); L.push([Math.sin(a) * d, Math.cos(a) * d, r.range(0.6, 1.35), r.range(0.10, 0.20), r.range(0.15, 0.55), a]); } return L; };
// The glass itself: it bends the sky, throws the sun back, and keeps some light at the root.
const glass = (c) => new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color(...c) } }, vertexShader: 'attribute float k; varying vec3 vP, vN; varying float vK, vI; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(instanceMatrix) * normal); vK = k; vI = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: SKY + FOG + SHADE + `uniform samplerCube uEnv; uniform vec3 uC; varying vec3 vP, vN; varying float vK, vI; void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float nv = max(dot(N, V), 0.), F = .05 + .95 * pow(1. - nv, 4.), e = pow(1. - nv, 2.), sh = landShade(vP);
    float vein = n3(vP * vec3(3.1, 1.2, 3.1) + vI * 20.), crack = smoothstep(.06, .0, abs(n3(vP * vec3(2.2, 1.1, 2.2) + 7. + vI * 9.) - .5)); vec3 body = uC * mix(vec3(.75, .95, 1.15), vec3(1.15, 1., .85), vI), c = (body * .22 + .03) * textureLod(uEnv, refract(-V, N, .72), 2.5).rgb * (.6 + .8 * vein) + textureLod(uEnv, reflect(-V, N), 1.2).rgb * (F + .06);
    float root = vK * vK; c += body * (.035 + .62 * root * (.55 + .45 * sin(uTime * .9 + vI * 40.)) * (.4 + vein) + .16 * e) + body * crack * .30 * (.25 + root); c += uSunC * sh * (pow(max(dot(N, normalize(uSun + V)), 0.), 160.) * 1.1 + body * .05 * max(dot(N, uSun), 0.) + body * .10 * pow(max(dot(-V, uSun), 0.), 3.)); gl_FragColor = vec4(haze(c, vP, cameraPosition), 1.); }` });
export class Nest {
  // V: the view of a land. Takes every spire and spike it has.
  constructor(V) {
    this.group = new THREE.Group(); const r = dice(77), mat = glass(V.map.glass), q = new THREE.Object3D(); q.rotation.order = 'YXZ';
    for (const [part, make, kinds] of [['spire', TALL, 3], ['spike', LOW, 2]]) { const L = V.land.things.filter((t) => t.part === part), sets = Array.from({ length: kinds }, () => []); L.forEach((t, i) => { q.position.set(t.x, t.y, t.z); q.rotation.set(t.tilt, t.yaw, t.roll); q.scale.setScalar(t.s); q.updateMatrix(); sets[i % kinds].push(q.matrix.clone()); }); sets.forEach((S) => { const g = bunch(make(r), r); if (S.length) V.crowd(g, null, mat, S, 1); }); }
  }
}
