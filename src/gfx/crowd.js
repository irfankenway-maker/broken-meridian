// Many copies of one thing, drawn with as little as possible: only the ones in front of you, far ones in their simple shape, and tiny ones not at all once they are only a few dots on the screen.
import * as THREE from 'three';
import { smooth, clamp } from '../rng.js';
const V = new THREE.Vector3();
export class Crowd {
  // geo: the shape, far: its simple shapes, each with the share of the usual distance from where it does, L: a matrix for every copy.
  constructor(geo, far, mat, L) {
    far = !far ? [] : Array.isArray(far) ? far : [[far, 1]]; this.from = [0, ...far.map((f) => f[1])];
    geo.boundingSphere ?? geo.computeBoundingSphere(); const s = geo.boundingSphere, n = (this.n = L.length); this.M = new Float32Array(n * 16); this.at = new Float32Array(n * 4); this.was = new Uint8Array(n); this.key = 0;
    L.forEach((m, i) => { m.toArray(this.M, i * 16); V.copy(s.center).applyMatrix4(m); this.at.set([V.x, V.y, V.z, s.radius * m.getMaxScaleOnAxis()], i * 4); });
    this.list = [geo, ...far.map((f) => f[0])].map((g) => { const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; return m; }); this.full();
  }
  // All of them in their full shape, for the one picture of every shadow.
  full() { this.list.forEach((m, j) => { if (j) { m.count = 0; m.visible = false; } }); const m = this.list[0]; m.instanceMatrix.array.set(this.M); m.instanceMatrix.needsUpdate = true; m.count = this.n; m.visible = true; this.key = -1; }
  // e: where you are, f: where you look, wide: how far to the side still counts (radians), near: from here on simple shapes do, tiny: size over distance below which nothing is drawn.
  sort(e, f, wide, near, tiny) {
    const { at, M, was, list, from } = this, c = list.map(() => 0), cw = Math.cos(wide), sw = Math.sin(wide), A = list.map((m) => m.instanceMatrix.array); let key = 7;
    for (let i = 0; i < this.n; i++) {
      const r = at[i * 4 + 3], x = at[i * 4] - e.x, y = at[i * 4 + 1] - e.y, z = at[i * 4 + 2] - e.z, d = Math.sqrt(x * x + y * y + z * z), gap = d - r; let size = 1;
      if (gap > 3) { const sb = r / d; if (sb < tiny) continue; if (x * f.x + y * f.y + z * f.z < d * (cw * Math.sqrt(1 - sb * sb) - sw * sb)) continue; size = Math.round(smooth(tiny, tiny * 1.35, sb) * 16) / 16; if (!size) continue; }
      let lo = 0; while (lo + 1 < from.length && gap > near * from[lo + 1] * (was[i] > lo ? 0.88 : 1)) lo++; was[i] = lo; const T = A[lo], o = c[lo]++ * 16, q = i * 16; key = (Math.imul(key, 31) + i * 4 + lo + size * 64000) | 0; for (let k = 0; k < 16; k++) T[o + k] = M[q + k]; if (size < 1) for (let k = 0; k < 11; k++) T[o + k] *= size;
    }
    if (key === this.key) return; this.key = key; list.forEach((m, j) => { m.count = c[j]; m.visible = c[j] > 0; const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, c[j] * 16); a.needsUpdate = true; });
  }
}
// How far to the side the picture reaches, corner to corner, with some room for quick turns.
export const reach = (cam) => clamp(Math.atan(Math.tan((Math.max(cam.fov, 60) * Math.PI) / 360) * Math.hypot(1, cam.aspect)) + 0.24, 0, 1.5);
