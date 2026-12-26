// What you see of yourself: two gauntlets and a gun. Everything is worked out from the grip, so the hands stay on the gun whatever it does.
import * as THREE from 'three';
import { pack, both, paint } from './metal.js';
const { PI, sin, cos, max, min, abs, exp } = Math, V3 = (...a) => new THREE.Vector3(...a), Qe = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)), UP = V3(0, 1, 0);
const F = { i: [-0.0325, 0.044, 0.026], m: [-0.012, 0.048, 0.030], r: [0.0085, 0.045, 0.028], p: [0.029, 0.035, 0.021] };
// Finger bends in radians (three joints, then a sideways lean), one list for each finger; the thumb has a base turn first.
export const GRIPS = {
  open: { i: [0.25, 0.35, 0.25, 0.08], m: [0.2, 0.35, 0.25, 0.02], r: [0.25, 0.4, 0.3, -0.04], p: [0.35, 0.45, 0.3, -0.12], t: [-0.55, 0.75, -0.5, 0.2, 0.2] },
  hold: { i: [0.62, 1.15, 0.55, 0], m: [1.18, 1.42, 0.85, 0.02], r: [1.2, 1.42, 0.85, 0], p: [1.22, 1.4, 0.9, -0.02], t: [-0.35, 0.32, -0.6, 0.35, 0.45] },
  under: { i: [0.78, 0.85, 0.5, 0.05], m: [0.82, 0.88, 0.5, 0.02], r: [0.85, 0.9, 0.5, 0], p: [0.9, 0.85, 0.5, -0.05], t: [-0.10, 0.42, -0.35, 0.18, 0.18] },
  // Round a magazine; over the top of a drum; flat, to strike something.
  mag: { i: [0.78, 0.85, 0.5, 0.05], m: [0.82, 0.88, 0.5, 0.02], r: [0.85, 0.9, 0.5, 0], p: [0.9, 0.85, 0.5, -0.05], t: [-0.85, 0.55, -0.4, 0.45, 0.45] },
  cup: { i: [0.62, 0.95, 0.6, 0.06], m: [0.62, 0.98, 0.62, 0.02], r: [0.66, 1.0, 0.62, -0.02], p: [0.75, 1.0, 0.6, -0.08], t: [-0.75, 0.62, -0.4, 0.4, 0.4] },
  flat: { i: [0.10, 0.22, 0.15, 0.05], m: [0.08, 0.24, 0.16, 0.01], r: [0.12, 0.28, 0.18, -0.03], p: [0.2, 0.34, 0.2, -0.09], t: [-0.30, 0.55, -0.4, 0.15, 0.15] },
  pinch: { i: [0.75, 0.7, 0.4, 0.03], m: [0.8, 0.75, 0.45, 0.01], r: [0.95, 0.9, 0.55, 0], p: [1.1, 1.0, 0.6, -0.03], t: [-0.75, 0.6, -0.4, 0.3, 0.3] },
  fist: { i: [1.45, 1.6, 0.95, 0], m: [1.48, 1.6, 0.95, 0], r: [1.5, 1.6, 0.95, 0], p: [1.5, 1.55, 0.95, 0], t: [-0.9, 0.5, -0.7, 0.7, 0.7] },
  cast: { i: [-0.05, 0.12, 0.1, 0.14], m: [0.12, 0.25, 0.15, 0.03], r: [0.55, 0.8, 0.45, -0.05], p: [0.7, 0.95, 0.5, -0.14], t: [-0.45, 0.95, -0.4, 0.1, 0.1] },
};
class Hand {
  constructor(P, mat, left) {
    const s = this.s = left ? -1 : 1, link = (n) => new THREE.Mesh(P.get(n, left), mat); this.palm = new THREE.Group(); this.palm.add(link('palm')); this.arm = new THREE.Group(); this.arm.add(link('arm')); this.f = {}; this.g = structuredClone(GRIPS.open);
    for (const k in F) { const [x, a, b] = F[k], j = [1, 2, 3].map((n) => link(k + n)); j[0].position.set(s * x, 0.001, -0.086); j[1].position.set(0, 0, -a); j[2].position.set(0, 0, -b); j[0].add(j[1]); j[1].add(j[2]); this.palm.add(j[0]); this.f[k] = j; }
    const t = [1, 2, 3].map((n) => link('t' + n)); t[0].position.set(s * -0.030, -0.006, -0.018); t[1].position.set(0, 0, -0.040); t[2].position.set(0, 0, -0.032); t[0].add(t[1]); t[1].add(t[2]); this.palm.add(t[0]); this.f.t = t;
  }
  bend(to, k = 1) { for (const f in this.g) for (let i = 0; i < this.g[f].length; i++) this.g[f][i] += (to[f][i] - this.g[f][i]) * k; const s = this.s; for (const f of 'imrp') { const [a, b, c, l] = this.g[f], j = this.f[f]; j[0].rotation.set(-a, s * l, 0, 'YXZ'); j[1].rotation.x = -b; j[2].rotation.x = -c; } const [a, y, r, b, c] = this.g.t, t = this.f.t; t[0].rotation.set(a, s * y, s * r, 'YXZ'); t[1].rotation.x = -b; t[2].rotation.x = -c; }
}
const m4 = () => new THREE.Matrix4();
// Where the wrist sits for each kind of hold, seen from the point that is held. Right hand; the left one is its mirror image.
const GRIP = { p: V3(0.0325, -0.040, 0.060), q: Qe(-0.30, 0.10, -PI / 2, 'ZXY') };
export class Hands {
  static async load(url) { const [a, b, hand] = await Promise.all([pack(url + 'guns'), pack(url + 'guns7'), pack(url + 'hand')]); return new Hands(both(a, b), hand); }
  constructor(guns, hand) {
    this.guns = guns; this.skin = paint({ shell: [0.50, 0.49, 0.46], trim: [0.12, 0.125, 0.13], grip: [0.03, 0.032, 0.037] }, { glow: 1.7, wear: 0.65 }); this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0, 1, 2); this.root = new THREE.Group(); this.scene.add(this.root); this.R = new Hand(hand, this.skin, false); this.L = new Hand(hand, this.skin, true);
    for (const h of [this.R, this.L]) { this.root.add(h.palm, h.arm); h.palm.matrixAutoUpdate = false; } this.gun = new THREE.Group(); this.root.add(this.gun); this.set = {}; this.R.bend(GRIPS.hold); this.L.bend(GRIPS.under);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.scene.add(this.sun, this.sun.target); this.flash = new THREE.PointLight(0xffc27a, 0, 3, 1.6); this.root.add(this.flash);
  }
  // Puts a gun together from its parts. paintwork: colours for metal.js.
  model(name, colours = {}, o = {}) { const g = new THREE.Group(), m = paint(colours, { wear: 0.45, ...o }), H = this.guns.head; g.mat = m; g.at = H[name + '.body'].at_; g.at.wide = H[name + '.body'].lo[0]; for (const k of ['body', 'mag', 'bolt']) { if (!H[`${name}.${k}`]) continue; const q = new THREE.Mesh((this.set[`${name}.${k}`] ??= this.guns.get(`${name}.${k}`)), m); q.frustumCulled = false; if (k === 'body') g.add(q); else { const p = new THREE.Group(); p.add(q); g.add(p); g[k] = p; const T = k === 'mag' && g.at.spin ? g.at.spin : g.at.hinge; if (T) { p.position.set(...T); q.position.set(...T).negate(); } } } g.kind = name; return g; }
  take(g) { this.gun.clear(); this.gun.add(g); this.now = g; }
  // Puts one hand at a place on the gun (or in front of the camera) and points its forearm at the elbow.
  put(h, base, p, q, elbow) { const M = m4().compose(p, q, V3(1, 1, 1)); if (base) M.premultiply(base); h.palm.matrix.copy(M); const w = V3().setFromMatrixPosition(M), d = elbow.clone().sub(w).normalize(), pq = new THREE.Quaternion().setFromRotationMatrix(M), up = V3(0, 1, 0).applyQuaternion(pq); up.addScaledVector(d, -up.dot(d)).normalize(); const x = V3().crossVectors(up, d); h.arm.position.copy(w); h.arm.quaternion.setFromRotationMatrix(m4().makeBasis(x, up, d)); }
}
export { GRIP, Qe, V3 };
