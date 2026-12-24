// The light every material shares: where the sun is, what the sky looks like in each direction, and how far things fade into it.
import * as THREE from 'three';
export const SUN = new THREE.Vector3(0.52, 0.30, -0.80).normalize();
export const U = { uTime: { value: 0 }, uSun: { value: SUN }, uSunC: { value: new THREE.Color(1.0, 0.74, 0.47).multiplyScalar(5.2) }, uEnv: { value: null }, uFogK: { value: 1 }, uSlow: { value: new THREE.Vector4(0, -999, 0, 0) }, uStop: { value: 0 }, uShadeT: { value: null }, uShadeM: { value: new THREE.Matrix4() }, uShadeK: { value: 0 }, uShadeP: { value: new THREE.Vector2(1 / 4096, 1 / 2048) } };
// Colour of the clear sky towards d. Warm near the sun, deep blue-green above, a band of haze along the horizon.
export const SKY = /* glsl */`
uniform vec3 uSun, uSunC; uniform float uTime;
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 air(vec3 d) {
  float y = d.y, s = max(dot(d, uSun), 0.), up = 1. - exp(-max(y, 0.) * 3.2);
  vec3 low = mix(vec3(.40, .40, .41), vec3(1.12, .58, .27), pow(s, 3.)), high = mix(vec3(.018, .075, .135), vec3(.045, .12, .19), s);
  vec3 c = mix(low, mix(vec3(.13, .27, .34), vec3(.42, .38, .34), pow(s, 4.)), smoothstep(.0, .34, up)); c = mix(c, high, smoothstep(.22, .95, up));
  c += vec3(1.3, .56, .18) * pow(s, 14.) * .42 + vec3(1.4, .80, .40) * pow(s, 120.) * 1.0;
  return mix(c, vec3(.22, .27, .33) * (.75 + .6 * s), smoothstep(0., -.5, y));
}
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
uniform highp sampler2DShadow uShadeT; uniform mat4 uShadeM; uniform float uShadeK; uniform vec2 uShadeP;
float landShade(vec3 p) { if (uShadeK < .5) return 1.; vec3 q = (uShadeM * vec4(p, 1.)).xyz * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1. || q.z > 1.) return 1.; q.z -= .00045; vec2 e = uShadeP * .9;
  return (texture(uShadeT, vec3(q.xy + e * vec2(-1., -.4), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(.4, -1.), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(1., .4), q.z)) + texture(uShadeT, vec3(q.xy + e * vec2(-.4, 1.), q.z))) * .25; }
`;
THREE.ShaderChunk.fog_pars_fragment = 'varying vec3 vHaze;' + SKY + FOG + SHADE;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= landShade( vHaze );');
THREE.ShaderChunk.fog_fragment = 'gl_FragColor.rgb = haze(gl_FragColor.rgb, vHaze, cameraPosition);';
export const share = (sh) => { for (const k in U) sh.uniforms[k] = U[k]; };
THREE.MeshStandardMaterial.prototype.onBeforeCompile = share;
