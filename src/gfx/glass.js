// Draws a glass hunter: first what burns inside, then the clear body over it. Every piece can crack, come loose, and fly when the hunter shatters.
import * as THREE from 'three';
import { U, SKY, FOG } from './light.js';
import { wear } from './metal.js';
import { BONES } from '../glass/bodies.js';
export const MAXP = 192;
export const POSE = /* glsl */`
attribute vec3 core; attribute vec4 info; uniform mat4 uBone[${BONES}]; uniform vec4 uPiece[${MAXP / 4}]; uniform vec4 uHit, uPush; uniform float uTime, uFloor, uDead;
float r1(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
mat3 spin(vec3 a, float g) { float c = cos(g), s = sin(g), q = 1. - c; return mat3(q*a.x*a.x+c, q*a.x*a.y-s*a.z, q*a.z*a.x+s*a.y, q*a.x*a.y+s*a.z, q*a.y*a.y+c, q*a.y*a.z-s*a.x, q*a.z*a.x-s*a.y, q*a.y*a.z+s*a.x, q*a.z*a.z+c); }
// state of a piece: 0..1 how cracked it is, 9 gone. Once dead, uDead seconds have passed since the hunter broke.
float place(out vec3 p, out vec3 n, out vec3 c) {
  int id = int(info.y + .5); vec4 q = uPiece[id >> 2]; int m = id & 3; float s = m == 0 ? q.x : m == 1 ? q.y : m == 2 ? q.z : q.w; mat4 b = uBone[int(info.x + .5)];
  c = (b * vec4(core, 1.)).xyz; mat3 b3 = mat3(b); vec3 d = b3 * (position - core); n = normalize(b3 * normal); float open = s < 5. ? s * .10 : 0.; d *= 1. - open;
  if (uDead > 0. && s < 5.) {
    vec3 a = c - uHit.xyz; float L = length(a) + .02, t = max(uDead - L * .045 * uHit.w, 0.), f = info.y * 7.31; vec3 e = vec3(r1(f), r1(f + 1.7), r1(f + 3.1)) * 2. - 1.;
    vec3 v = (a / L) * (1.2 + 2.6 / (.35 + L)) + uPush.xyz * (.35 + .9 * r1(f + 5.)) * (1.2 / (.6 + L)) + e * 1.1 + vec3(0., 1.1, 0.); v *= uPush.w;
    float g = 9.8, y0 = c.y - uFloor - .03, tl = (v.y + sqrt(v.y * v.y + 2. * g * max(y0, 0.))) / g, w = 0.; vec3 o = vec3(v.x, 0., v.z);
    if (t < tl) { c += o * t; c.y += v.y * t - .5 * g * t * t; w = t; } else { float tb = t - tl, vb = (g * tl - v.y) * .32; float yb = max(vb * tb - .5 * g * tb * tb, 0.); c += o * (tl + (1. - exp(-3.5 * tb)) / 3.5 * .55); c.y = uFloor + .03 + yb; w = tl + (1. - exp(-4. * tb)) / 4.; }
    mat3 S = spin(normalize(e + .01), w * (3. + 9. * r1(f + 8.))); d = S * d; n = S * n; d *= 1. - smoothstep(4.2, 5.6, uDead - r1(f + 9.) * .8);
  }
  p = c + d; return s;
}`;
const uniforms = (own) => ({ ...U, uBone: own.bones, uPiece: own.piece, uHit: own.hit, uPush: own.push, uFloor: own.floor, uDead: own.dead, uEmber: own.ember, uEmberC: own.emberC, uFlash: own.flash, uGlassC: own.glassC, uAlpha: own.alpha, uRim: own.rim, uBig: own.big });
const BODY_VS = 'invariant gl_Position;\n' + POSE + /* glsl */`
varying vec3 vP, vN; varying vec4 vI; varying float vS;
void main() { vec3 p, n, c; float s = place(p, n, c); vP = p; vN = n; vI = vec4(info.z, info.w, info.y, c.y); vS = s; gl_Position = s > 5. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const BODY_FS = SKY + FOG + /* glsl */`
uniform samplerCube uEnv; uniform vec4 uEmber; uniform vec3 uEmberC, uGlassC; uniform float uFlash, uDead, uAlpha, uRim, uBig; varying vec3 vP, vN; varying vec4 vI; varying float vS;
void main() {
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; vec3 j = h33(vec3(vI.z, 3., 7.)) - .5, k = h33(vec3(vI.z, 11., 5.)) - .5;
  float nv = max(dot(N, V), 0.), F = .045 + .955 * pow(1. - nv, 4.2);
  // The back of the stone is not drawn; each piece pretends to have its own facet there, so light bends differently through every one.
  vec3 n1 = normalize(N + j * .9), n2 = normalize(N + k * 1.1); n1 = normalize(n1 + V * max(0., .3 - dot(n1, V)) * 1.6); n2 = normalize(n2 + V * max(0., .3 - dot(n2, V)) * 1.6); vec3 R = reflect(-V, N), T1 = refract(-V, n1, .67), T2 = refract(-V, n2, .69);
  vec3 refl = textureLod(uEnv, R, 1.).rgb, in1 = textureLod(uEnv, reflect(T1, normalize(k + N * .4)), 1.5).rgb, in2 = textureLod(uEnv, T2, 2.5).rgb; float big = uBig > 1. ? 1. : 0.; refl *= 1. - .62 * big; in1 *= 1. - .55 * big; in2 *= 1. - .55 * big;  // a giant is thick, dark glass
  float wide = max(fwidth(vI.x), .0015), edge = 1. - smoothstep(wide * .4, wide * 1.6, vI.x), bev = 1. - smoothstep(.001, .012, vI.x); float crack = clamp(vS, 0., 1.) * (uDead > 0. ? .28 : 1.), line = vI.y < 0. ? 0. : 1. - smoothstep(.002, .006 + .010 * crack, vI.y);
  float dE = distance(vP, uEmber.xyz) / uEmber.w; vec3 hot = uEmberC * (1.15 / (1. + dE * dE * .5) + .10 / (1. + dE * .4)) * (1. - smoothstep(0., .5, uDead));
  vec3 deep = mix(uGlassC, uGlassC * uGlassC, clamp(.35 + .9 * nv * nv, 0., 1.)) * (.55 + .9 * h13(vec3(vI.z, 4., 9.))); vec3 body = deep * (min(in1, vec3(1.1)) * .34 + min(in2, vec3(1.1)) * .15) + uGlassC * uGlassC * .05 + hot * uGlassC.ggg * (.35 + .9 * h13(vec3(vI.z, 1., 2.))) * (.4 + .6 * nv);
  vec3 H = normalize(uSun + V); float sp = pow(max(dot(N, H), 0.), 420.) * 7. + pow(max(dot(N, H), 0.), 40.) * .22, thr = pow(max(dot(-V, uSun), 0.), 5.); body += uSunC * uGlassC * thr * .10 * (.5 + j.x);
  vec3 c = mix(body, min(refl, vec3(1.4)) * 1.15, F * .85) + uSunC * sp;
  c += (refl * .16 + vec3(.2, .5, .55) * .03 + hot * .22) * bev + (refl * .30 + .02) * edge;                                  // cut edges catch the light
  c += (vec3(1., .97, .92) * .9 + hot * .6) * crack * (line * 1.3 + smoothstep(.62, .9, n3(vP * 34. + vI.z)) * .35) + vec3(.35, .8, .85) * line * .035;  // cracked glass turns white along the break
  c += vec3(1., .92, .8) * uFlash * (.5 + F * 1.5);
  float far = smoothstep(9., 24., distance(vP, cameraPosition) / uBig) * (1. - smoothstep(0., .3, uDead)); c = mix(c, min(c, vec3(.9)) * (.36 - .24 * pow(1. - nv, 1.5)), far); c += hot * far * .5 * exp(-dE * .5);  // from afar: a darker body around a stronger light
  if (uRim > 0.) { float q = pow(1. - nv, 2.2); c = mix(c, c * (.45 + .4 * bev), .8 * uRim) + uEmberC * (q * .55 + edge * .045 + bev * .012) * uRim * (1. - smoothstep(0., .5, uDead)); }  // a dark body with burning edges
  float a = clamp(.92 + F * .3 + bev * .2 + crack * .22 + uFlash * .5, 0., 1.); if (vI.y < 0.) { a *= .8; c += hot * .2; } a = mix(a, 1., big);
  gl_FragColor = vec4(mix(haze(c, vP, cameraPosition), c, max(far * .55, big * .78)), a * uAlpha);
}`;
const CORE_VS = /* glsl */`uniform mat4 uBone[${BONES}]; uniform vec4 uEmber; uniform float uTime, uDead; attribute vec4 fib; varying vec3 vP, vN; varying float vK;
void main() { vec3 p = position, n = normal; if (fib.x < 0.) { float b = 1. + .10 * sin(uTime * 7. + p.y * 9.) * sin(uTime * 5.3 + p.x * 11.); p = uEmber.xyz + p * uEmber.w * b * mix(1., 1.4, smoothstep(9., 24., distance(uEmber.xyz, cameraPosition))); vK = 1.; } else { p = (uBone[int(fib.x + .5)] * vec4(p, 1.)).xyz; n = mat3(uBone[int(fib.x + .5)]) * n; vK = fib.y; } vP = p; vN = normalize(n); gl_Position = uDead > .06 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const CORE_FS = SKY + FOG + /* glsl */`uniform vec3 uEmberC; uniform float uFlash; varying vec3 vP, vN; varying float vK; void main() { vec3 V = normalize(cameraPosition - vP); float f = max(dot(normalize(vN), V), 0.); vec3 c; if (vK > .99) { float q = fbm(vN * 3.2 + vec3(0., -uTime * 1.3, uTime * .4)); c = uEmberC * (.7 + 1.9 * f * f) * (.45 + q) + vec3(1., .85, .6) * pow(f, 5.) * 1.5; } else { float w = .6 + .4 * sin(uTime * 3. - vK * 40.); c = uEmberC * (.10 + .55 * w * vK) * (.5 + f); } gl_FragColor = vec4(haze(c * (1. + uFlash * 2.), vP, cameraPosition), 1.); }`;
// A soft glow around the light, never smaller than a few dots on the screen, so that you can find a hunter across a whole place.
const HALO_VS = 'uniform vec4 uEmber; uniform float uDead; varying vec2 v; varying float vD; void main() { v = position.xy; vec4 p = viewMatrix * vec4(uEmber.xyz, 1.); vD = -p.z; float r = max(uEmber.w * 2.6, vD * .021); p.xyz += normalize(-p.xyz) * uEmber.w * 1.6; p.xy += v * r; gl_Position = uDead > .06 ? vec4(2., 2., 2., 1.) : projectionMatrix * p; }';
const HALO_FS = 'uniform vec3 uEmberC; uniform float uAlpha; varying vec2 v; varying float vD; void main() { float d = length(v), k = smoothstep(7., 20., vD); gl_FragColor = vec4(uEmberC * exp(-d * d * 5.) * smoothstep(1., .6, d) * k * .62 * uAlpha, 1.); }';
const DEPTH_VS = 'invariant gl_Position;\n' + POSE + 'void main() { vec3 p, n, c; float s = place(p, n, c); gl_Position = s > 5. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }';

const geos = {}, QUAD = new THREE.PlaneGeometry(2, 2);
function geometry(b, kind) {
  if (geos[kind]) return geos[kind]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.M.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.M.nor, 3)); g.setAttribute('core', new THREE.BufferAttribute(b.M.core, 3)); g.setAttribute('info', new THREE.BufferAttribute(b.M.info, 4));
  // Inside: the ember, and thin threads of light that run down every limb.
  const ico = new THREE.IcosahedronGeometry(1, 3), pos = [...ico.attributes.position.array], nor = [...ico.attributes.position.array], fib = []; for (let i = 0; i < pos.length / 3; i++) fib.push(-1, 0, 0, 0);
  const J = b.J, m = (p) => [-p[0], p[1], p[2]], E = b.ember.at, w = b.h * 0.0052, L = b.four ? [[E, J.hips, 0], [E, J.head, 2], [E, J.shoulder, 3], [J.shoulder, J.elbow, 3], [J.elbow, J.hand, 4], [J.hips, J.hip, 7], [J.hip, J.knee, 7], [J.knee, J.toe, 8], [E, m(J.shoulder), 5], [m(J.shoulder), m(J.elbow), 5], [m(J.elbow), m(J.hand), 6], [J.hips, m(J.hip), 10], [m(J.hip), m(J.knee), 10], [m(J.knee), m(J.toe), 11]] : [[J.hips, E, 1], [E, J.neck, 1], [J.neck, J.crown, 2], [E, J.shoulder, 1], [E, m(J.shoulder), 1], [J.shoulder, J.elbow, 3], [J.elbow, J.hand, 4], [m(J.shoulder), m(J.elbow), 5], [m(J.elbow), m(J.hand), 6], [J.hips, J.hip, 0], [J.hips, m(J.hip), 0], [J.hip, J.knee, 7], [J.knee, J.ankle, 8], [J.ankle, J.toe, 9], [m(J.hip), m(J.knee), 10], [m(J.knee), m(J.ankle), 11], [m(J.ankle), m(J.toe), 12]];
  for (const [a, c, bone] of L) { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), d = C.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), s = new THREE.OctahedronGeometry(1, 0), P = s.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = v.clone().setY(0).normalize().applyQuaternion(q); v.set(v.x * w, v.y * d.length() * 0.52, v.z * w).applyQuaternion(q).add(A).addScaledVector(d, 0.5); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); fib.push(bone, 1 / (1 + Math.hypot(v.x - E[0], v.y - E[1], v.z - E[2]) * 2.4 / b.h) * 0.9, 0, 0); } }
  const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); k.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); k.setAttribute('fib', new THREE.Float32BufferAttribute(fib, 4)); return (geos[kind] = [g, k]);
}
export class Glass {
  constructor(b, kind) {
    const v4 = () => ({ value: new THREE.Vector4() }), I = new Float32Array(BONES * 16); for (let i = 0; i < BONES; i++) I[i * 16] = I[i * 16 + 5] = I[i * 16 + 10] = I[i * 16 + 15] = 1;
    this.own = { bones: { value: I }, piece: { value: new Float32Array(MAXP) }, hit: v4(), push: v4(), floor: { value: 0 }, dead: { value: 0 }, ember: v4(), emberC: { value: new THREE.Color(2.2, 0.72, 0.16) }, flash: { value: 0 }, glassC: { value: new THREE.Color(0.13, 0.52, 0.62) }, alpha: { value: 1 }, rim: { value: 0 }, big: { value: b.giant ? 5 : 1 } }; const u = uniforms(this.own), [g, k] = geometry(b, kind);
    const depth = new THREE.ShaderMaterial({ uniforms: u, vertexShader: DEPTH_VS, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }', colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 40 }), body = new THREE.ShaderMaterial({ uniforms: u, vertexShader: BODY_VS, fragmentShader: BODY_FS, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, side: THREE.DoubleSide }), core = new THREE.ShaderMaterial({ uniforms: u, vertexShader: CORE_VS, fragmentShader: CORE_FS }); depth.transparent = body.transparent = true;
    this.group = new THREE.Group(); const add = (geo, m, o) => { const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = o; this.group.add(q); return q; }; this.core = add(k, core, 0); this.pre = add(g, depth, 10); this.body = add(g, body, 11); this.lean = (d) => wear([this.pre, this.body], g, kind + ':', d, 5.5 * Math.min(b.h, 3));
    const shade = new THREE.ShaderMaterial({ uniforms: u, vertexShader: DEPTH_VS, fragmentShader: '#include <packing>\nvoid main() { gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }', side: THREE.DoubleSide }); this.pre.castShadow = true; this.pre.customDepthMaterial = shade; const halo = new THREE.ShaderMaterial({ uniforms: u, vertexShader: HALO_VS, fragmentShader: HALO_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.halo = add(QUAD, halo, 12); this.mats = [depth, body, core, shade, halo];
  }
  dispose() { this.mats.forEach((m) => m.dispose()); this.group.removeFromParent(); }
}
