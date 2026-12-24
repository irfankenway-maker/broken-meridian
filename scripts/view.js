// A bench for looking at single things: view.html?hunters, ?sky, ?gun=name. Only for making the game, not part of it.
import * as THREE from 'three'; import { Sky } from '../src/gfx/sky.js'; import { Post } from '../src/gfx/post.js'; import { Glass } from '../src/gfx/glass.js'; import { body } from '../src/glass/bodies.js'; import { pose } from '../src/sim/pose.js'; import { U, SUN } from '../src/gfx/light.js';
const Q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false }); r.setSize(W, H, false); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
const sky = new Sky(r), post = new Post(r), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(+Q.get('fov') || 60, W / H, 0.05, 2000); post.size(W, H, 4); scene.environment = sky.soft; scene.fog = new THREE.Fog(0, 1, 2);
window.V = { THREE, scene, cam, sky, post, r, U, SUN, Glass, body, list: [] };
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8474, roughness: 0.9 })); ground.receiveShadow = true;
V.draw = (t = 1) => { U.uTime.value = t; r.setRenderTarget(post.main); r.autoClear = true; r.clear(); sky.draw(cam); r.autoClear = false; r.clearDepth(); r.render(scene, cam); post.run(); };
V.look = (x, y, z, a, b, c) => { cam.position.set(x, y, z); cam.lookAt(a, b, c); };
V.floor = () => { scene.add(ground); const s = new THREE.DirectionalLight(new THREE.Color(1, 0.74, 0.47), 5); s.position.copy(SUN).multiplyScalar(30); scene.add(s); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 80 }); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; };
V.hunter = (kind, x, z, yaw = 0, o = {}) => { const b = body(kind), g = new Glass(b, kind); g.e = { kind, x, y: 0, z, yaw, vx: 0, vz: 0, gait: 0, age: 1, id: V.list.length, pitch: 0, ready: 0, ...o }; V.set(g); g.own.push.value.set(0, 0, 0, 1); scene.add(g.group); V.list.push(g); return g; };
V.set = (g, o = {}) => { Object.assign(g.e, o); const p = pose(g.e, g.own.bones.value); g.own.ember.value.set(...p, body(g.e.kind).ember.r); };
V.clear = () => { V.list.forEach((g) => g.dispose()); V.list = []; };
window.ready = 1;
