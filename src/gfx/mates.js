// Draws the squad: each of them is one body of rigid parts in armour, held by the same kind of bones as the hunters, in the paint of the guns.
import * as THREE from 'three';
import { paint, pack } from './metal.js';
import { MATES } from '../sim/mate.js'; import { dice, smooth } from '../rng.js';
const COLOURS = { juno: { shell: [0.17, 0.25, 0.33], trim: [0.86, 0.58, 0.12], dark: [0.040, 0.045, 0.055], grip: [0.060, 0.058, 0.064], brass: [0.70, 0.50, 0.24], glow: [0.35, 0.85, 1.0], lens: [0.03, 0.05, 0.07] }, harrow: { shell: [0.42, 0.44, 0.40], trim: [0.40, 0.11, 0.075], dark: [0.045, 0.045, 0.045], grip: [0.085, 0.070, 0.055], brass: [0.72, 0.50, 0.22], glow: [0.40, 1.0, 0.70], lens: [0.03, 0.05, 0.05] } };
export const GLOWS = { juno: [0.5, 1.7, 2.4], harrow: [0.8, 2.4, 1.5] };
const glow = (m) => m.look?.glow?.map((v) => v * 2.4) ?? GLOWS[m.shape ?? m.id];
const BEND = (m, own) => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.uniforms.uBone = own; sh.vertexShader = 'attribute float bone; uniform mat4 uBone[14];\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nmat4 bm = uBone[int(bone + .5)]; objectNormal = mat3(bm) * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (bm * vec4(transformed, 1.)).xyz;'); }; m.customProgramCacheKey = () => 'metal bent'; return m; };
export class Mates {
  constructor(stage) { this.S = stage; this.group = new THREE.Group(); this.geo = {}; this.who = new Map(); this.free = []; this.r = dice(41); this.P = null; }
  // The models come only when somebody comes along.
  async load(url) { this.P ??= await pack(url + 'mate'); }
  shape(id) {
    if (this.geo[id]) return this.geo[id]; let n = 0, t = 0; const L = []; for (let b = 0; b < 14; b++) { const g = this.P.get(id + b); L.push(g); n += g.attributes.position.count; t += g.index.count; }
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), mat = new Uint8Array(n * 4), bone = new Uint8Array(n), ix = new Uint16Array(t); let v = 0, i = 0; L.forEach((g, b) => { const p = g.attributes.position.array, q = g.attributes.normal.array, m = g.attributes.mat.array, c = g.attributes.position.count; for (let k = 0; k < c; k++) { pos[(v + k) * 3] = -p[k * 3]; pos[(v + k) * 3 + 1] = p[k * 3 + 1]; pos[(v + k) * 3 + 2] = -p[k * 3 + 2]; nor[(v + k) * 3] = -q[k * 3]; nor[(v + k) * 3 + 1] = q[k * 3 + 1]; nor[(v + k) * 3 + 2] = -q[k * 3 + 2]; } mat.set(m, v * 4); bone.fill(b, v, v + c); for (const k of g.index.array) ix[i++] = k + v; v += c; g.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('mat', new THREE.BufferAttribute(mat, 4)); g.setAttribute('bone', new THREE.BufferAttribute(bone, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return (this.geo[id] = g);
  }
  // One body to stand in the world. look: colours of its own.
  build(id, look) {
    const g = this.shape(id), own = { value: new Float32Array(14 * 16) }, m = BEND(paint({ ...COLOURS[id], ...look }, { glow: 3, wear: 0.55, fine: 0.4 }), own), q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: { uBone: own }, vertexShader: 'attribute float bone; uniform mat4 uBone[14]; void main() { gl_Position = projectionMatrix * viewMatrix * uBone[int(bone + .5)] * vec4(position, 1.); }', fragmentShader: '#include <packing>\nvoid main() { gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' }); q.own = own; q.id2 = id; return q;
  }
  // The body of one person, kept for as long as they are around.
  of(m) { let q = this.who.get(m); if (!q) { const id = m.shape ?? m.id; q = this.build(id, m.look); this.group.add(q); this.who.set(m, q); } return q; }
  warm(p) { if (!p) { for (const q of this.tries ?? []) { q.material.dispose(); q.removeFromParent(); } this.tries = null; return; } this.tries = Object.keys(MATES).map((id, i) => { const q = this.build(id); for (let b = 0; b < 14; b++) { const I = q.own.value, o = b * 16; I.fill(0, o, o + 16); I[o] = I[o + 5] = I[o + 10] = I[o + 15] = 1; I[o + 12] = p.x + i; I[o + 13] = p.y; I[o + 14] = p.z - 6; } this.group.add(q); return q; }); }
  update(dt, w) {
    if (!this.P) return; const live = w.mates ?? []; for (const [m, q] of this.who) if (!live.includes(m)) { q.material.dispose(); q.removeFromParent(); this.who.delete(m); } const fx = this.S.fx; for (const m of live) { const q = this.of(m); q.own.value.set(m.M); const e = w.eye(), d = Math.hypot(m.x - e[0], m.y + 1.2 - e[1], m.z - e[2]); q.material.own.uGhost.value = 1 - smooth(0.75, 1.5, d); q.material.own.uGlowK.value = m.down > 0 ? 1.2 + 1.2 * Math.sin(m.age * 6) : 3; if (m.down > 0 && this.r() < dt * 14) { const a = this.r() * 6.283; fx.spark(m.x + Math.sin(a) * 0.7, m.y + 0.1, m.z + Math.cos(a) * 0.7, 0, this.r.range(0.8, 2), 0, glow(m), { life: 0.9, g: -0.4, w: 0.008 }); } }
  }
  hear(w, said) {
    const fx = this.S.fx, r = this.r; for (const s of said) {
      if (s.t === 'mshot') { const h = s.from, d = s.d, big = s.mate.id === 'harrow', c = big ? [4.4, 3.0, 1.4] : [3.4, 2.7, 1.5]; for (let i = 0; i < (big ? 6 : 3); i++) fx.spark(h[0], h[1], h[2], d[0] * r.range(3, 14) + r.range(-1.4, 1.4), d[1] * r.range(3, 14) + r.range(-1, 1.4), d[2] * r.range(3, 14) + r.range(-1.4, 1.4), c, { life: r.range(0.04, 0.12), w: big ? 0.016 : 0.010, g: 0 }); fx.spark(h[0] + d[0] * 0.06, h[1] + d[1] * 0.06, h[2] + d[2] * 0.06, 0, 0.01, 0, [7, 5, 2.6], { life: 0.045, w: big ? 0.17 : 0.10, g: 0 }); fx.trail(h, s.to, big ? [3.0, 2.6, 1.6] : [1.7, 2.1, 2.2], big ? 9 : 6, 260); if (big || r() < 0.4) fx.light(h[0], h[1], h[2], [1, 0.72, 0.4], big ? 16 : 8, 7, 0.07); }
      else if (s.t === 'mskip' || s.t === 'mup') { const m = s.mate, c = glow(m); for (const q of s.from ? [s.from, [m.x, m.y, m.z]] : [[m.x, m.y, m.z]]) { fx.shell(q[0], q[1] + 1, q[2], c, 0.2, 2.0, 0.4, 0.55); fx.light(q[0], q[1] + 1.2, q[2], c.map((v) => v / 2.4), 14, 9, 0.35); } for (let i = 0; i < 22; i++) { const a = r() * 6.283; fx.spark(m.x + Math.sin(a) * 0.4, m.y + r.range(0.2, 1.8), m.z + Math.cos(a) * 0.4, Math.sin(a) * 2, r.range(0, 1.5), Math.cos(a) * 2, c, { life: r.range(0.2, 0.6), g: 0.4 }); } }
      else if (s.t === 'mdown') { const m = s.mate; fx.shell(m.x, m.y + 1, m.z, glow(m), 0.2, 2.6, 0.5, 0.6); }
    }
  }
}
