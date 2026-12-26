// The light every material shares: where the sun is, what the sky looks like in each direction, and how far things fade into it.
import * as THREE from 'three';
import { MOODS } from './moods.js';
export const SUN = new THREE.Vector3(0.52, 0.30, -0.80).normalize();
export const U = { uTime: { value: 0 }, uSun: { value: SUN }, uSunC: { value: new THREE.Color(1.0, 0.74, 0.47).multiplyScalar(5.2) }, uEnv: { value: null }, uFogK: { value: 1 }, uSlow: { value: new THREE.Vector4(0, -999, 0, 0) }, uStop: { value: 0 }, uLampP: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uLampC: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) }, uLampN: { value: 0 }, uShadeT: { value: null }, uShadeM: { value: new THREE.Matrix4() }, uShadeK: { value: 0 }, uShadeP: { value: new THREE.Vector2(1 / 4096, 1 / 2048) }, uAir: { value: Array.from({ length: 11 }, () => new THREE.Vector3()) }, uCloud: { value: 1 }, uFill: { value: new THREE.Vector3() }, uTide: { value: new THREE.Vector4(-135, 60, 190, 0) } };
const AIR = ['low', 'lowSun', 'high', 'highSun', 'mid', 'midSun', 'glow', 'disc', 'under', 'cloud', 'cloudSun'];
// Gives every shader the light of one land.
export function light(name) { const M = MOODS[name]; SUN.set(...M.sun).normalize(); const [r, g, b, k] = M.sunC; U.uSunC.value.setRGB(r * k, g * k, b * k); U.uFogK.value = M.fog; U.uCloud.value = M.clouds; U.uFill.value.set(...(M.fill ?? [0, 0, 0])); AIR.forEach((n, i) => U.uAir.value[i].set(...M[n])); return M; }
// Colour of the clear sky towards d. Warm near the sun, deep blue-green above, a band of haze along the horizon.
export const SKY = /* glsl */`
uniform vec3 uSun, uSunC, uAir[11]; uniform float uTime; uniform vec4 uTide;
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 air(vec3 d) {
  float y = d.y, s = max(dot(d, uSun), 0.), up = 1. - exp(-max(y, 0.) * 3.2);
  vec3 low = mix(uAir[0], uAir[1], pow(s, 3.5)), high = mix(uAir[2], uAir[3], s);
  vec3 c = mix(low, mix(uAir[4], uAir[5], pow(s, 4.)), smoothstep(.0, .34, up)); c = mix(c, high, smoothstep(.22, .95, up));
  c += uAir[6] * pow(s, 16.) + uAir[7] * pow(s, 140.);
  return mix(c, uAir[8] * (.75 + .6 * s), smoothstep(0., -.5, y));
}
// The wave that stopped over the Held Tide, as every other surface sees it: where it stands, how high it is there, and what it looks like in a mirror.
float tideTop(float x) { return uTide.y * exp(-x * x / (uTide.z * uTide.z)) * smoothstep(-172., -88., x); }
float tideZ(float x) { return uTide.x + .0014 * x * x; }
vec4 tideSeen(vec3 p, vec3 d) { if (uTide.w < .5 || d.z > -.03) return vec4(0.); float t = (p.z - tideZ(p.x + d.x * 40.)) / -d.z, x = p.x + d.x * t; t = (p.z - tideZ(x)) / -d.z; x = p.x + d.x * t; if (t < 0.) return vec4(0.); float y = p.y + d.y * t, h = tideTop(x), k = clamp(y / h, 0., 1.); vec3 c = mix(vec3(.012, .070, .080), vec3(.10, .52, .47), k * k) * (.6 + .9 * pow(max(dot(d, uSun), 0.), 6.)); return vec4(c, smoothstep(h, h * .93, y)); }
`;
// Everything far away sinks into the haze of its own direction. Lower ground is hazier.
export const FOG = /* glsl */`
uniform float uFogK;
vec3 haze(vec3 c, vec3 p, vec3 cam) { vec3 v = p - cam; float L = length(v); vec3 d = v / L; float k = 1. - exp(-pow(L * .0032 * uFogK, 1.35)); float dip = 1. - exp(-max(-p.y - 1.5, 0.) * .035); k = max(k, dip * smoothstep(8., 60., L)); return mix(c, air(normalize(vec3(d.x, max(d.y, .02), d.z))) * .92, min(k, .97)); }
`;
// three's own materials use the same haze: their fog code is replaced.
THREE.ShaderChunk.fog_pars_vertex = 'varying vec3 vHaze;';
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_INSTANCING
  vHaze = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
  vHaze = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`;
// The sun never moves, so the shadows of the land and the ruins are drawn once, into one big picture that everything looks up.
export const SHADE = /* glsl */`
uniform vec3 uFill; uniform vec4 uLampP[12]; uniform vec3 uLampC[12]; uniform int uLampN;
uniform highp sampler2DShadow uShadeT; uniform mat4 uShadeM; uniform float uShadeK; uniform vec2 uShadeP;
float landShade(vec3 p) { if (uShadeK < .5) return 1.; vec3 q = (uShadeM * vec4(p, 1.)).xyz * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. || q.z > 1.) return 1.; q.z -= .00045; vec2 e = uShadeP * .9;
  return (texture(uShadeT, vec3(q.xy + e * vec2(-1., -.4), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(.4, -1.), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(1., .4), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(-.4, 1.), q.z))) * .25; }
// Sunlight that has come through the wave: sea green, with the bright net that water throws. It does not move, because the water does not.
vec3 tideLight(vec3 p) { if (uTide.w < .5) return vec3(1.); float t = (p.z - tideZ(p.x)) / -uSun.z, x = p.x + uSun.x * t, y = p.y + uSun.y * t, h = tideTop(x), m = smoothstep(h + 1., h - 9., y); if (m <= 0. || t < 0.) return vec3(1.);
  vec3 q = vec3((p.xz - uSun.xz * (p.y / uSun.y)) * .30, 1.); q.xy += n3(q * .8) * 1.1; float a = 1. - abs(n3(q) * 2. - 1.), b = 1. - abs(n3(q * 1.9 + 7.) * 2. - 1.), k = a * b; k *= k; return mix(vec3(1.), mix(vec3(.05, .30, .31), vec3(.20, .62, .55), smoothstep(.2, 1., y / h)) * (.42 + 2.6 * k * k), m); }
`;
THREE.ShaderChunk.fog_pars_fragment = 'varying vec3 vHaze;' + SKY + FOG + SHADE;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= landShade( vHaze ) * tideLight( vHaze );');
THREE.ShaderChunk.fog_fragment = 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vHaze, cameraPosition);';
// uFill: the light that leaves throw back into the shadows, in a land that has any.
// Lamps: up to twelve small warm lights that a land can have. They cost nothing where there are none.
THREE.ShaderChunk.lights_fragment_end += `
#ifdef STANDARD
reflectedLight.indirectDiffuse += material.diffuseContribution * uFill * (.62 + .38 * dot(geometryNormal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz));
for (int i = 0; i < uLampN; i++) { vec3 lL = (viewMatrix * vec4(uLampP[i].xyz, 1.)).xyz - geometryPosition; float lD = dot(lL, lL), lR = uLampP[i].w * uLampP[i].w; if (lD >= lR) continue; float lK = 1. - lD / lR; lK *= lK / (.7 + lD * .42); lL = normalize(lL);
  reflectedLight.directDiffuse += material.diffuseContribution * uLampC[i] * lK * (.18 + .82 * max(dot(geometryNormal, lL), 0.)); reflectedLight.directSpecular += uLampC[i] * lK * pow(max(dot(geometryNormal, normalize(lL + geometryViewDir)), 0.), 36.) * .22 * (1. - material.roughness); }
#endif
`;
export const share = (sh) => { for (const k in U) sh.uniforms[k] = U[k]; };
THREE.MeshStandardMaterial.prototype.onBeforeCompile = share;
light('gold');
