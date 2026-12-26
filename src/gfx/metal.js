// Loads the models made in tools/ and paints them: one material for guns, gauntlets and ruins, with a small colour table for each.
import * as THREE from 'three';
import { named } from '../files.js';
import { share } from './light.js';
export const PART = { SHELL: 0, TRIM: 1, DARK: 2, STEEL: 3, GRIP: 4, GLOW: 5, LENS: 6, BRASS: 7 };
export function unpack(head, buf, flip = false) {
  const n = head.n, U8 = new Uint8Array(buf, head.at, n * 12), U16 = new Uint16Array(buf.slice(head.at, head.at + n * 12)), pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), mat = new Uint8Array(n * 4), s = flip ? -1 : 1;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = U16[i * 6 + k] * head.k + head.lo[k]; nor[i * 3 + k] = (U8[i * 12 + 8 + k] << 24) >> 24; } pos[i * 3] *= s; nor[i * 3] *= s; mat[i * 4] = U8[i * 12 + 6]; mat[i * 4 + 1] = U8[i * 12 + 7]; mat[i * 4 + 2] = U8[i * 12 + 11]; }
  const I = head.big ? new Uint32Array(buf.slice(head.ix, head.ix + head.tri * 12)) : new Uint16Array(buf.slice(head.ix, head.ix + head.tri * 6)); if (flip) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
  // Clear parts go last, so that what is behind them is already there.
  const L = I.length, J = I.slice(); let a = 0; for (const last of [false, true]) for (let i = 0; i < L; i += 3) if ((mat[J[i] * 4] === 6) === last) { I[a] = J[i]; I[a + 1] = J[i + 1]; I[a + 2] = J[i + 2]; a += 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('mat', new THREE.BufferAttribute(mat, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// The simple shape of a model from tools/far.mjs: the same points with fewer faces between them.
export const thin = (g, F, name) => { const h = F.head[name], t = new THREE.BufferGeometry(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new THREE.BufferAttribute(h.big ? new Uint32Array(F.buf.slice(h.at, h.at + h.tri * 12)) : new Uint16Array(F.buf.slice(h.at, h.at + h.tri * 6)), 1)); g.boundingSphere ?? g.computeBoundingSphere(); t.boundingSphere = g.boundingSphere; return t; };
// Lets some meshes wear the real shape of a model up close and its simple one from `far` metres on. The simple shape is made when it is first needed.
const lean = { F: null };
export function wear(ms, full, name, d, far) {
  if (full.lite === undefined && lean.F) { const h = lean.F.head[name]; full.lite = h && (!h.n || h.n === full.attributes.position.count) ? thin(full, lean.F, name) : null; }
  const now = ms[0].geometry === full.lite, g = full.lite && d > far * (now ? 0.88 : 1) ? full.lite : full; if (ms[0].geometry !== g) for (const m of ms) m.geometry = g;
}
const ok = (r) => { if (!r.ok) throw new Error(`${r.url} did not arrive (${r.status})`); return r; };
const had = new Map();
// Each file is fetched once, whoever asks for it.
export const pack = (name) => { if (!had.has(name)) had.set(name, bring(name).catch((e) => { had.delete(name); throw e; })); return had.get(name); };
// Two files that are used as if they were one.
export const both = (a, b) => ({ head: { ...a.head, ...b.head }, get: (k, flip) => (a.head[k] ? a : b).get(k, flip) });
async function bring(name) { const [head, buf] = await Promise.all([fetch('/' + named(`${name}.json`.slice(1))).then((r) => ok(r).json()), fetch('/' + named(`${name}.bin`.slice(1))).then((r) => ok(r).arrayBuffer())]); const P = { head, buf, get: (k, flip) => unpack(head[k], buf, flip) }; if (name.endsWith('/far')) lean.F = P; return P; }
// Colour, then how rough, for each of the eight kinds of surface.
export const PAINT = { shell: [0.62, 0.595, 0.54], trim: [0.72, 0.30, 0.10], dark: [0.045, 0.05, 0.056], steel: [0.42, 0.44, 0.46], grip: [0.028, 0.03, 0.033], glow: [0.25, 1.0, 0.92], lens: [0.02, 0.05, 0.06], brass: [0.78, 0.50, 0.20] };
const ORDER = ['shell', 'trim', 'dark', 'steel', 'grip', 'glow', 'lens', 'brass'], ROUGH = [0.42, 0.46, 0.5, 0.3, 0.84, 0.5, 0.04, 0.32], METAL = [0.04, 0.1, 0.7, 1, 0, 0, 0.2, 1];
export function paint(colours = {}, o = {}) {
  const C = { ...PAINT, ...colours }, m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1, envMapIntensity: o.env ?? 1, side: o.side ?? THREE.FrontSide, transparent: true }), pal = ORDER.map((k, i) => new THREE.Vector4(...C[k], o.skin && i === 3 ? 0.62 : ROUGH[i]));
  m.own = { uPal: { value: pal }, uMet: { value: o.skin ? METAL.map((v, i) => (i === 3 ? 0 : v)) : METAL }, uSkin: { value: o.skin ? 1 : 0 }, uGlowK: { value: o.glow ?? 2.4 }, uWear: { value: o.wear ?? 0.5 }, uFine: { value: o.fine ?? 1 }, uTone: { value: 1 }, uGhost: { value: 0 }, uGhostC: { value: new THREE.Vector3(0.25, 0.9, 0.95) }, uGhostA: { value: 1 }, uMoss: { value: o.moss ?? 0 } };
  m.onBeforeCompile = (sh) => {
    share(sh); Object.assign(sh.uniforms, m.own);
    sh.vertexShader = 'attribute vec4 mat; flat varying float vM; varying vec2 vEA; varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = mat.x; vEA = mat.yz / 255.; vO = position;');
    sh.fragmentShader = 'flat varying float vM; varying vec2 vEA; varying vec3 vO; uniform vec4 uPal[8]; uniform float uMet[8], uGlowK, uWear, uFine, uTone, uGhost, uGhostA, uMoss, uSkin; uniform vec3 uGhostC; vec3 outgoingSpecularLens(vec3 c, float f) { return c * (1. + f) + vec3(.02, .09, .09); }\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `int im = int(vM + .5); vec4 pc = uPal[im]; float met = uMet[im]; vec3 q = vO * uFine; float na = n3(q * 90.), nb = fbm(q * 24. + 3.), nc = n3(q * vec3(700., 700., 60.));
        float worn = smoothstep(.62 - .25 * uWear, .95, vEA.x * (.45 + .75 * nb) + (na - .5) * .25) * step(vM, 4.5) * uWear, flesh = im == 3 ? uSkin : 0.; worn *= 1. - flesh; float dirt = (1. - vEA.y) * (.5 + nb) * (1. - flesh * .75);
        diffuseColor.rgb = pc.rgb * (im == 0 ? .90 + .16 * nb : .9 + .2 * nc); float isM = step(1.5, vM) * step(vM, 2.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, im == 0 ? vec3(.33, .32, .30) : vec3(.52, .50, .47), worn * (im == 4 ? .25 : .75)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .085, .065), clamp(dirt * .55, 0., .7) * step(vM, 4.5)); if (flesh > 0.) diffuseColor.rgb = pc.rgb * (.88 + .24 * nb) * mix(vec3(1.12, .86, .80), vec3(1.), smoothstep(.35, .9, vEA.y)); diffuseColor.rgb *= uTone;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float mossy = 0.; if (uMoss > 0.) { vec3 wn = inverseTransformDirection(normal, viewMatrix); float m1 = n3(vHaze * 1.3), m2 = n3(vHaze * 7.); mossy = smoothstep(.55, .95, wn.y * .8 + m1 * .55 + m2 * .18 - .25 + (1. - vEA.y) * .3) * uMoss * step(vM, 4.5); float low = smoothstep(1.6, -.2, vO.y + m1 * .8 - .3) * uMoss * .75; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .10, .075), low * step(vM, 4.5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.13, .15, .055), vec3(.21, .17, .06), m2), mossy); roughnessFactor = mix(roughnessFactor, .95, max(mossy, low * .7)); metalnessFactor *= 1. - max(mossy, low * .6);
          float streak = n3(vec3(vO.xz * 3.5, vO.y * .25)); diffuseColor.rgb *= 1. - .30 * smoothstep(.45, .8, streak) * (1. - abs(wn.y)) * uMoss; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(pc.a + (nb - .5) * .30 * step(vM, 4.5) + (na - .5) * .10 - worn * .12 + dirt * .2, .03, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(met + worn * .7 * step(.5, vM), 0., 1.);')
      .replace('#include <emissivemap_fragment>', 'if (im == 5) { totalEmissiveRadiance += pc.rgb * uGlowK * (.82 + .18 * sin(uTime * 2.6 - vO.z * 30.)); diffuseColor.rgb *= .1; }')
      .replace('#include <opaque_fragment>', 'if (im == 6) { float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); diffuseColor.a = clamp(.10 + fr * .7, 0., 1.); outgoingLight = outgoingSpecularLens(outgoingLight, fr); } outgoingLight = mix(outgoingLight, uGhostC * (.3 + pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.) * 2.), uGhost); diffuseColor.a *= (1. - uGhost * .6) * uGhostA;\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', `float ao = mix(1., vEA.y, .92); ao *= ao; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= mix(ao, 1., .15); reflectedLight.directDiffuse *= mix(1., ao, .45); reflectedLight.directSpecular *= mix(1., ao, .7);`);
  };
  m.customProgramCacheKey = () => 'metal'; return m;
}
