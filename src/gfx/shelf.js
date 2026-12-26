// Your finds as real things: small pictures for cards and tiles, and one big model you can turn in the gear page.
import * as THREE from 'three';
import { pack, paint } from './metal.js';
import { SUN } from './light.js';
import { MAKERS, GUNS, dyes as colours } from '../sim/arms.js';
import { ease } from '../rng.js';

// What stands in for a small picture until it is there: nothing, of the right size, with the name of what is to come.
const BLANK = (key) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='252' height='140'/%3E#${key}`;
// How bright a half-float comes out on the screen, for every number there is.
const half = THREE.DataUtils.fromHalfFloat, film = (v) => { v = Math.max(0, v) * 1.7; return 255 * Math.pow(Math.min(1, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)), 1 / 2.2); };
const FILM = new Uint8ClampedArray(65536), W = 252, H = 140, S = 2, BOX = new THREE.Box3(), V = new THREE.Vector3();
export class Shelf {
  static async load(url, view) { return new Shelf(view, await pack(url + 'suit')); }
  constructor(view, suit) {
    this.view = view; this.hands = view.fp.h; this.suit = suit; this.geo = {}; this.kept = new Map(); for (let i = 0; i < 31744; i++) FILM[i] = film(half(i)); this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0, 1, 2); this.scene.environment = view.sky.soft; this.scene.environmentIntensity = 2.1;
    const a = new THREE.DirectionalLight(new THREE.Color(1, 0.80, 0.60), 8.5), b = new THREE.DirectionalLight(new THREE.Color(0.35, 0.8, 0.9), 4); a.position.set(-2.2, 3.2, 2.6); b.position.set(3, 0.6, -2.4); this.scene.add(a, b); this.stand = new THREE.Group(); this.scene.add(this.stand); this.cam = new THREE.PerspectiveCamera(22, 1, 0.05, 20); this.yaw = this.pitch = 0; this.spin = 0; this.come = 1;
    // Behind the big model: a dark room with a little light on the wall, so that dark guns still stand out.
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Vector2(0.8, 0.6) }, uR: { value: new THREE.Color() }, uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform vec2 uC; uniform vec3 uR; uniform float uA; void main() { vec2 d = (v - uC) * vec2(uA, 1.); float l = exp(-dot(d, d) * 5.5), h = exp(-dot(d, d) * 26.); gl_FragColor = vec4(vec3(.006, .012, .016) + vec3(.045, .075, .085) * l + uR * h * .07, 1.); }' })); this.wall.frustumCulled = false; this.back = new THREE.Scene(); this.back.add(this.wall);
  }
  // A model of its own for an item, standing with its middle at the origin and one unit long at most.
  build(it) {
    const g = new THREE.Group(); let m;
    if (it.slot === 'gun') { const q = this.hands.model(it.base, colours(it), { glow: 2 + it.r * 0.4, wear: it.r === 0 ? 0.8 : 0.45 }); m = q.mat; q.rotation.y = Math.PI / 2; g.add(q); }
    else if (it.slot === 'arms') { const H = this.hands; m = paint(colours(it), { glow: 2, wear: it.r === 0 ? 0.8 : 0.45 }); for (const x of [0, 1]) { const c = H.R.palm.clone(), a = H.R.arm.clone(); c.matrixAutoUpdate = true; c.position.set(0, 0, 0); c.quaternion.identity(); a.position.set(0, 0, 0); a.quaternion.identity(); const h = new THREE.Group(); h.add(c, a); h.scale.x = x ? -1 : 1; h.rotation.set(1.15, x ? 0.5 : -0.35, x ? 0.45 : -0.3, 'YXZ'); h.position.set(x ? 0.085 : -0.075, x ? 0.02 : 0, x ? -0.06 : 0.03); h.traverse((o) => { if (o.isMesh) { o.material = m; o.frustumCulled = false; } }); g.add(h); } }
    else { m = paint(colours(it), { glow: 2, wear: it.r === 0 ? 0.8 : 0.45 }); const q = new THREE.Mesh((this.geo[it.slot] ??= this.suit.get(it.slot)), m); q.frustumCulled = false; g.add(q); }
    m.side = it.slot === 'arms' ? THREE.DoubleSide : THREE.FrontSide; g.updateMatrixWorld(true); BOX.setFromObject(g); const c = BOX.getCenter(new THREE.Vector3()), s = BOX.getSize(V), k = (it.slot === 'gun' ? Math.min(1, 0.70 + 0.38 * s.x) : 1) / Math.max(s.x, s.y * 1.35, s.z * 0.9), o = new THREE.Group(); g.position.sub(c); o.add(g); o.scale.setScalar(k); o.mat = m; return o;
  }
  key(it) { return it.slot === 'gun' ? `${it.base}${GUNS[it.base].own ? '' : it.maker}${it.r >= 2 ? 'b' : it.r ? '' : 'w'}` : `${it.slot}${it.maker}${it.r ? '' : 'w'}`; }
  // The small picture, drawn once for each look and then kept. It is fetched from the graphics chip without waiting for it, because that wait is a hitch in the middle of a fight; where it is shown already, it is put in when it comes. Never more than one for each picture on the screen: a full bag, drawn at once, held the gear page still.
  thumb(it, tries = 6) {
    const key = this.key(it), had = this.kept.get(key); if (had) return had; this.kept.set(key, BLANK(key)); if (this.line) this.line.push([it, tries]); else { this.line = []; this.print(it, tries); requestAnimationFrame(() => this.next()); } return BLANK(key);
  }
  next() { const q = this.line.shift(); if (!q) { this.line = null; return; } requestAnimationFrame(() => this.next()); this.print(...q); }
  print(it, tries) {
    const key = this.key(it), blank = BLANK(key), r = this.view.r, w = W * S / 2, h = H * S / 2, rt = (this.rt ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })), o = this.build(it), cam = this.cam, pose = it.slot === 'gun' ? [0.10, 0.10] : it.slot === 'arms' ? [0, 0.1] : [2.55, 0.12];
    const keep = this.stand.children.slice(); this.stand.clear(); this.stand.add(o); this.stand.rotation.set(pose[1], pose[0], 0); this.stand.scale.setScalar(1); cam.clearViewOffset(); cam.aspect = w / h; cam.fov = 16; cam.position.set(0, 0, it.slot === 'gun' ? 2.15 : 2.75); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    const ca = r.getClearAlpha(), ac = r.autoClear; r.setClearAlpha(0); r.autoClear = true; r.setRenderTarget(rt); r.clear(); r.render(this.scene, cam); const come = r.readRenderTargetPixelsAsync(rt, 0, 0, w, h, new Uint16Array(w * h * 4)); r.setRenderTarget(null); r.setClearAlpha(ca); r.autoClear = ac; this.stand.clear(); keep.forEach((k) => this.stand.add(k)); o.mat.dispose();
    come.then((px) => this.develop(px, w, h)).then((url) => { this.kept.set(key, url); for (const e of document.images) if (e.getAttribute('src') === blank) e.src = url; }).catch(() => { this.kept.delete(key); if (tries > 1) setTimeout(() => this.thumb(it, tries - 1), 600); });
  }
  async develop(px, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), img = x.createImageData(w, h), D = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((h - 1 - j) * w + i) * 4, d = (j * w + i) * 4, A = px[s + 3]; if (!A) continue; const a = Math.min(1, half(A)); if (a <= 0.003) continue; for (let q = 0; q < 3; q++) D[d + q] = a > 0.995 ? FILM[px[s + q]] : film(half(px[s + q]) / a); D[d + 3] = a * 255; }
    x.putImageData(img, 0, 0); return URL.createObjectURL(await new Promise((ok) => c.toBlob(ok)));
  }
  // Draws one small picture ahead of time, your own finds first, so that neither the gear page nor a pick-up in a fight has to wait for one.
  warm(own) {
    const L = (this.todo ??= [...own, ...[1, 2, 0].flatMap((r) => MAKERS.flatMap((_, maker) => [...['tern', 'magpie', 'bittern', 'grebe', 'heron', 'swift', 'finch', 'rook', 'wren', 'coot', 'kestrel', 'dipper', 'ibis', 'raven', ...(r ? ['skua', 'gannet'] : [])].map((base) => ({ slot: 'gun', base, maker, r })), ...(r > 1 ? [] : ['helm', 'arms', 'chest', 'legs'].map((slot) => ({ slot, maker, r })))])), ...['echo', 'loud', 'rain', 'prime', 'twins', 'shrike'].map((base) => ({ slot: 'gun', base, maker: 0, r: 4 }))]);
    while (L.length) { const it = L.shift(); if (!this.kept.has(this.key(it))) { this.thumb(it); return; } }
  }
  // The big one. rect: where it should stand on the screen, in CSS pixels.
  show(it, rect) { if (it && this.item !== it) { this.stand.children[0]?.mat?.dispose(); this.stand.clear(); this.stand.add(this.build(it)); this.come = 0; this.yaw = 0; this.pitch = 0; } this.item = it; this.rect = rect; if (!it) { this.stand.children[0]?.mat?.dispose(); this.stand.clear(); } }
  turn(dx, dy) { this.yaw += dx; this.pitch = Math.max(-0.9, Math.min(0.9, this.pitch + dy)); }
  draw(dt, colour) {
    const v = this.view, r = v.r, P = v.post, R = this.rect, W2 = v.W, H2 = v.H, cam = this.cam; if (!R) return; this.come += (1 - this.come) * ease(9, dt); const it = this.item, base = !it || it.slot === 'gun' ? [0.32, 0.16] : it.slot === 'arms' ? [0, 0.1] : [2.6, 0.12];
    this.stand.rotation.set(base[1] + this.pitch, base[0] + this.yaw + (1 - this.come) * 1.1, 0); this.stand.scale.setScalar(0.88 + 0.12 * this.come); cam.fov = 22; const a = R.width / R.height; cam.position.set(0, 0, 1.24 / Math.tan(11 * Math.PI / 180) / 2 / Math.min(1.6, a) * 1.02); if (it && it.slot !== 'gun') cam.position.z *= 1.18; cam.lookAt(0, 0, 0); cam.aspect = a; cam.setViewOffset(R.width, R.height, -R.left, -R.top, W2, H2); cam.updateProjectionMatrix();
    this.wall.material.uniforms.uC.value.set((R.left + R.width / 2) / W2, 1 - (R.top + R.height / 2) / H2); this.wall.material.uniforms.uA.value = W2 / H2; this.wall.material.uniforms.uR.value.set(colour || '#5ff0df');
    r.info.reset(); r.setRenderTarget(P.main); r.autoClear = true; r.clear(); r.autoClear = false; r.render(this.back, cam); r.render(this.scene, cam); const u = P.u; u.uHurt.value = u.uStop.value = u.uLow.value = u.uPulse.value = u.uHeal.value = u.uSunK.value = 0; u.uFade.value = v.bright; P.run(); r.autoClear = true;
  }
}
