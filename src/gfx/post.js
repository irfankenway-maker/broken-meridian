// The camera: glow around bright things, the film look, and what happens to the picture when time stops or you are hurt.
import * as THREE from 'three';
const VS = 'out vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: 'layout(location=0) out vec4 o; in vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
const px = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null });
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.down = mat(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 d) { return min(texture(t, v + d * px).rgb, vec3(30.)); } void main() { vec3 a = s(vec2(-1.)), b = s(vec2(1., -1.)), c = s(vec2(-1., 1.)), d = s(vec2(1.)); if (first > .5) { float A = 1. / (1. + a.g), B = 1. / (1. + b.g), C = 1. / (1. + c.g), D = 1. / (1. + d.g); vec3 q = (a * A + b * B + c * C + d * D) / (A + B + C + D); float l = max(q.r, max(q.g, q.b)); o = vec4(q * smoothstep(.95, 2.8, l), 1.); } else o = vec4((a + b + c + d) * .1875 + s(vec2(0.)) * .25, 1.); }`, { t: T(), px: px(), first: { value: 0 } });
    this.up = mat(`uniform sampler2D t; uniform vec2 px; uniform float k; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(t, v + vec2(x, y) * px).rgb * float((2 - abs(x)) * (2 - abs(y))); o = vec4(c / 16. * k, 1.); }`, { t: T(), px: px(), k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.end = mat(`uniform sampler2D t, glow; uniform vec2 size; uniform float uTime, uHurt, uStop, uFade, uLow, uGlow, uPulse, uHeal, uHush, uAura; uniform vec3 uAuraC; uniform vec2 uSunP; uniform float uSunK;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 film(vec3 x) { x = max(x, 0.) * .92; vec3 a = x * (2.51 * x + .03), b = x * (2.43 * x + .59) + .14; return clamp(a / b, 0., 1.); }
      void main() { vec2 p = v - .5; float r2 = dot(p, p), asp = size.x / size.y; vec2 ca = p * r2 * (.0022 + uHurt * .02 + uStop * .022 + uPulse * .03); vec2 u = v - p * uPulse * .035 * (1. - r2 * 2.);
        vec3 c = vec3(texture(t, u + ca).r, texture(t, u).g, texture(t, u - ca).b), b = texture(glow, u).rgb; c *= mix(1., .20 + .8 * smoothstep(1.1, 2.6, max(c.r, max(c.g, c.b))), uHush); c += b * uGlow * (1. + uHush * .6);
        vec2 s = v - uSunP; s.x *= asp; c += uSunK * (vec3(1., .62, .30) * .09 * exp(-dot(s, s) * 3.5) + vec3(1., .7, .4) * .06 * exp(-abs(s.y) * 60.) * exp(-abs(s.x) * 2.2));
        vec3 k = pow(film(c), vec3(1. / 2.2)); float l = dot(k, vec3(.3, .59, .11));
        k = mix(k, k * k * (3. - 2. * k), .32); k += (vec3(-.012, .006, .016) * (1. - smoothstep(0., .45, l)) + vec3(.014, .004, -.014) * smoothstep(.5, 1., l)); k = mix(vec3(dot(k, vec3(.3, .59, .11))), k, 1.09);
        vec3 z = vec3(l) * vec3(.62, .93, 1.05); z = mix(z, k, smoothstep(.05, .22, k.r - k.b)); k = mix(k, z, uStop * .86);
        k *= 1. - r2 * (.62 + uStop * .5); k = mix(k, k * vec3(1.05, .30, .22) + vec3(.16, .01, .0) * r2 * 2.4, clamp((uHurt + uLow * .6) * r2 * 3.4, 0., 1.)); k += vec3(.05, .22, .20) * uHeal * r2 * 1.6; k += uAuraC * uAura * r2 * r2 * .62; k += (h(v * size + fract(uTime) * 61.) - .5) * .016; o = vec4(k * uFade, 1.); }`,
    { t: T(), glow: T(), size: px(), uTime: { value: 0 }, uHurt: { value: 0 }, uStop: { value: 0 }, uFade: { value: 1 }, uLow: { value: 0 }, uGlow: { value: 0.62 }, uPulse: { value: 0 }, uHeal: { value: 0 }, uHush: { value: 0 }, uAura: { value: 0 }, uAuraC: { value: new THREE.Vector3(0.5, 1.3, 3.4) }, uSunP: px(), uSunK: { value: 0 } });
    this.u = this.end.uniforms;
  }
  size(w, h, samples) {
    if (this.w === w && this.h === h && this.sm === samples) return; this.w = w; this.h = h; this.sm = samples; this.main?.dispose(); this.lv?.forEach((t) => t.dispose()); this.main = new THREE.WebGLRenderTarget(w, h, { ...half, depthBuffer: true, samples }); this.lv = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.lv.push(new THREE.WebGLRenderTarget(a, b, half)); }
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  run(out = null) {
    const r = this.r, ac = r.autoClear; r.autoClear = false; const L = this.lv, D = this.down.uniforms, Q = this.up.uniforms; let src = this.main.texture, w = this.w, h = this.h;
    for (let i = 0; i < L.length; i++) { D.t.value = src; D.px.value.set(1 / w, 1 / h); D.first.value = i ? 0 : 1; this.pass(this.down, L[i]); src = L[i].texture; w = L[i].width; h = L[i].height; }
    for (let i = L.length - 1; i > 0; i--) { Q.t.value = L[i].texture; Q.px.value.set(1 / L[i].width, 1 / L[i].height); Q.k.value = 0.8; this.pass(this.up, L[i - 1]); }
    this.u.t.value = this.main.texture; this.u.glow.value = L[0].texture; this.u.size.value.set(this.w, this.h); this.pass(this.end, out); r.setRenderTarget(null); r.autoClear = ac;
  }
}
