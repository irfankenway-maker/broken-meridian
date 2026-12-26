// The sky: air, thin cloud, stars high up, and the broken ring that runs right through the sun. The ring is real geometry in its own far scene.
import * as THREE from 'three';
import { U, SKY, SUN, light } from './light.js';
import { dice } from '../rng.js';
import { gem, hull, mesh, shatter } from '../glass/crystal.js';
const FLAT = { depthWrite: false, depthTest: false, fog: false };
export class Sky {
  constructor(renderer, mood) {
    light(mood); this.mood = mood; this.r = renderer; this.kept = {}; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, 1, 9000);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), new THREE.ShaderMaterial({ ...FLAT, side: THREE.BackSide, uniforms: { ...U, uDisc: { value: 1 }, uNear: { value: 1 } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: SKY + `varying vec3 d; uniform float uDisc, uCloud, uNear; void main() { vec3 v = normalize(d); vec3 c = air(v); float s = dot(v, uSun); if (uDisc < .5) { vec4 w = tideSeen(vec3(0., 2., 0.), v); if (w.a > .99) { gl_FragColor = vec4(w.rgb, 1.); return; } c = mix(c, w.rgb, w.a); }
        vec3 q = floor(v * 190.), f = fract(v * 190.) - .5; vec3 o = h33(q) - .5; float st = step(.965, h13(q + 3.)) * smoothstep(.16, .0, length(f - o * .6)); c += st * vec3(.8, .95, 1.) * (uCloud < .01 ? smoothstep(.02, .30, v.y) * 1.5 : smoothstep(.35, .95, v.y)) * (.35 + .65 * h13(q + 9.)) * .8;
        if (v.y > .005) { vec2 p = v.xz / (v.y + .16); float a = fbm(vec3(p * vec2(1.1, 2.6) + vec2(uTime * .004, 0.), 1.)), b = fbm(vec3(p * 3.7 - a * 1.5, 5.)); float k = smoothstep(.50, .82, (a * .72 + b * .36) * (.88 + .12 * uCloud)) * smoothstep(.0, .16, v.y) * (1. - smoothstep(.55, .95, v.y) * .6); vec3 lit = mix(uAir[9], uAir[10], pow(max(s, 0.), 2.5)); c = mix(c, lit, k * min(.9, .55 * uCloud)); }
        float w = uNear * uNear; c += uDisc * vec3(9., 6.4, 4.) * smoothstep(1. - .00035 * w, 1. - .00015 * w, s) * (1. - .25 * step(1.2, uNear));
        // The closer you fall, the more of the sun you see: a rim that burns, and grains that crawl over it.
        if (uNear > 1.2) { float q = clamp((1. - s) / (.00035 * w), 0., 6.); vec3 g = v * 420. / uNear; float a = fbm(g + vec3(0., uTime * .05, 0.)), b = fbm(g * 2.7 - a * 2. + vec3(uTime * .03)); if (q < 1.) c *= mix(1., .34 + 1.1 * smoothstep(.3, .72, a * .6 + b * .4), .8 * smoothstep(1.2, 2.2, uNear)) * mix(vec3(1.), vec3(1., .62, .36), smoothstep(.45, 1., q)); float n = atan(dot(v, normalize(cross(uSun, vec3(0., 1., 0.)))), v.y - uSun.y); float fl = fbm(vec3(cos(n) * 3., sin(n) * 3., q * .8 - uTime * .12)); c += uDisc * uAir[7] * (exp(-(q - 1.) * (2.4 - 1.5 * fl)) * step(1., q) * (.6 + 1.6 * fl)) * min(uNear - 1., 1.) * 2.2; } gl_FragColor = vec4(c, 1.); }` })); this.dome.renderOrder = -10; this.scene.add(this.dome); this.ring(); this.reflect(mood);
  }
  // Another land, another light: the ring is built again around the new place of the sun.
  change(mood, near = 1) { this.dome.material.uniforms.uNear.value = near; if (this.mood === mood) return; this.mood = mood; light(mood); for (const m of this.parts) { m.removeFromParent(); m.geometry.dispose(); } this.mat.dispose(); this.ring(); this.reflect(mood); }
  // We stand on the ring, the sun hangs in its middle. So from here the ring is a band that starts beside us, goes through the sun and comes back on the other side.
  ring() {
    const R = 1500, r = dice(9), S = SUN.clone(), up = new THREE.Vector3(-1, 0.46, 0.1), T = up.sub(S.clone().multiplyScalar(up.dot(S))).normalize(), A = new THREE.Vector3().crossVectors(S, T).normalize(); // T: along the ring where we stand, A: its axle
    const at = (g, rad, w) => S.clone().multiplyScalar(R - Math.cos(g) * rad).addScaledVector(T, Math.sin(g) * rad).addScaledVector(A, w);
    const pos = [], nor = [], uv = [], kind = [], add = (P, N, W, K) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(P[i].x, P[i].y, P[i].z); nor.push(N[i].x, N[i].y, N[i].z); uv.push(...W[i]); kind.push(K); } };
    const half = 250, thick = 60; let g = 0.2; const end = Math.PI * 2 - 0.3; this.gaps = [];
    while (g < end) {
      const len = Math.min(r.range(0.16, 0.62), end - g), n = Math.max(8, Math.round(len * 60)), m = 10, slip = r.range(-34, 34), tip = r.range(-0.09, 0.09), drop = r.range(-26, 26), jag = [0, 1].map(() => Array.from({ length: m + 1 }, () => r.range(0, 0.05) + (r() < 0.25 ? r.range(0, 0.06) : 0)));
      const an = (i, j) => g + jag[0][j] + (len - jag[0][j] - jag[1][j]) * (i / n), P = (i, j, side) => { const w = (j / m) * 2 - 1, a = an(i, j); return at(a, R + drop + (side ? thick * (0.75 + 0.25 * Math.sin(a * 90)) : 0) + tip * w * half, w * half + slip + tip * (a - g) * R * 0.3); };
      const dir = (i, s) => { const a = g + len * (i / n); return S.clone().multiplyScalar(Math.cos(a) * s).addScaledVector(T, -Math.sin(a) * s); };
      for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { const W = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [an(a, b) * R, (b / m * 2 - 1) * half]); add([P(i, j, 0), P(i + 1, j, 0), P(i + 1, j + 1, 0), P(i, j + 1, 0)], [dir(i, 1), dir(i + 1, 1), dir(i + 1, 1), dir(i, 1)], W, 0); add([P(i, j + 1, 1), P(i + 1, j + 1, 1), P(i + 1, j, 1), P(i, j, 1)], [dir(i, -1), dir(i + 1, -1), dir(i + 1, -1), dir(i, -1)], W, 1); }
        for (const [j, s] of [[0, -1], [m, 1]]) { const N = A.clone().multiplyScalar(s), W = [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]].map(([a, b]) => [(g + len * a / n) * R, b * thick]), q = [P(i, j, 0), P(i + 1, j, 0), P(i + 1, j, 1), P(i, j, 1)]; add(s > 0 ? q : [q[1], q[0], q[3], q[2]], [N, N, N, N], W, 2); } }
      for (const [i, s] of [[0, -1], [n, 1]]) for (let j = 0; j < m; j++) { const N = at(g + (s > 0 ? len : 0), R, 0).sub(at(g + (s > 0 ? len : 0) - s * 0.01, R, 0)).normalize(), W = [[j, 0], [j + 1, 0], [j + 1, 1], [j, 1]].map(([a, b]) => [a * 30, b * thick]), q = [P(i, j, 0), P(i, j + 1, 0), P(i, j + 1, 1), P(i, j, 1)]; add(s > 0 ? q : [q[1], q[0], q[3], q[2]], [N, N, N, N], W, 3); }
      g += len; const gap = r.range(0.035, 0.16); this.gaps.push([g, gap]); g += gap;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
    const mat = this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: `attribute float kind; varying vec3 p, n; varying vec2 u; varying float k;
      void main() { vec4 w = vec4(position, 1.); vec3 m = normal;
      #ifdef USE_INSTANCING
        w = instanceMatrix * w; m = mat3(instanceMatrix) * m; k = 4.;
      #else
        k = kind;
      #endif
      p = w.xyz; n = normalize(m); u = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: SKY + `varying vec3 p, n; varying vec2 u; varying float k; void main() { vec3 v = normalize(p), C = uSun * ${R.toFixed(1)}, L = normalize(C - p), N = normalize(n); vec3 c, e = vec3(0.); float lit = max(dot(N, L), 0.);
        if (k < .5) { vec3 q = vec3(u * .0085, 2.); float a = fbm(q), b = fbm(q * 4.3 + a); float sea = smoothstep(.50, .47, a + (b - .5) * .22); vec3 land = mix(vec3(.17, .20, .13), vec3(.36, .29, .20), smoothstep(.45, .68, b)); land = mix(land, vec3(.62, .60, .56), smoothstep(.62, .74, a)); c = mix(land, vec3(.03, .10, .14), sea); float cl = smoothstep(.50, .74, fbm(vec3(u.x * .0055, u.y * .012, 9.) + b * .45)); c = mix(c, vec3(.92, .90, .86), cl * .85); float wall = smoothstep(238., 243., abs(u.y)); c = mix(c, vec3(.55, .54, .52), wall); }
        else if (k < 3.5) { vec2 g = u / (k > 2.5 ? vec2(9., 7.) : vec2(26., k > 1.5 ? 9. : 24.)); vec2 id = floor(g), f = abs(fract(g) - .5); float ln = smoothstep(.47, .49, max(f.x, f.y)); c = mix(vec3(.30, .31, .32), vec3(.16, .17, .19), h13(vec3(id, k)) * .8); c *= 1. - ln * .6; if (k < 2.5) e = vec3(1., .72, .38) * step(.93, h13(vec3(floor(u / vec2(6., 4.)), k + 5.))) * .5; if (k > 2.5) { c *= .55; e = vec3(.35, .95, .9) * smoothstep(.62, .85, fbm(vec3(u * .11, 3.))) * 1.4; } }
        else { c = vec3(.30, .28, .26); }
        float amb = .10 + .10 * max(dot(N, normalize(-p)), 0.); vec3 o = c * (vec3(1.0, .80, .60) * 1.9 * lit + vec3(.30, .42, .50) * amb * 2.) + e;
        // Air between us and it: a lot near the horizon and by daylight, less above.
        float far = 1. - exp(-length(p) / 2400.); vec3 sky = air(v); float low = smoothstep(.34, .0, v.y); float m = clamp(.26 + .18 * far + .50 * low, 0., 1.); m = max(m, smoothstep(.985, .9998, dot(v, uSun))); gl_FragColor = vec4(mix(o, sky, m) + sky * .25 * (1. - m), 1.); }` });
    const band = new THREE.Mesh(geo, mat); this.scene.add(band);
    // Rubble that never drifted away.
    const M = mesh([{ bone: 0, pieces: [gem([0, -1, 0], [0.2, 1, 0], [[0, 0.3, 0.2], [0.4, 0.8, 0.6], [0.8, 0.5, 0.6], [1, 0.1, 0.1]], 6, r, 0.3)] }]), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(M.nor, 3)); rg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(M.count * 2), 2)); const n = 700, inst = new THREE.InstancedMesh(rg, mat, n), q = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const [a, w] = r.pick(this.gaps), t = r(); q.position.copy(at(a + w * t + r.range(-0.012, 0.012), R + r.range(-30, 60), r.range(-1, 1) * 270)); const s = Math.pow(r(), 3.5) * 21 + 1.6; q.scale.set(s * r.range(0.6, 1.5), s * r.range(0.6, 1.4), s); q.rotation.set(r() * 6, r() * 6, r() * 6); q.updateMatrix(); inst.setMatrixAt(i, q.matrix); } inst.frustumCulled = false; this.scene.add(inst); this.parts = [band, inst];
  }
  // Pictures of this sky for reflections: a sharp one with smaller copies for glass, a soft one for everything else.
  reflect(mood) {
    const had = this.kept[mood]; if (had) { U.uEnv.value = had.env; this.soft = had.soft; return; } const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(1, 9000, rt); const D = this.dome.material.uniforms.uDisc; D.value = 0.25; cc.update(this.r, this.scene); D.value = 1; U.uEnv.value = rt.texture; const pm = new THREE.PMREMGenerator(this.r); this.soft = pm.fromCubemap(rt.texture).texture; pm.dispose(); this.kept[mood] = { env: rt.texture, soft: this.soft };
  }
  draw(cam) { const c = this.cam; c.quaternion.copy(cam.quaternion); if (c.fov !== cam.fov || c.aspect !== cam.aspect) { c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); } this.r.render(this.scene, c); }
}
