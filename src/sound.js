// Everything you hear. Sounds come from where they happen: louder near you, duller far away and behind you, with the echo of the cliffs. The music has four layers that follow the fight.
import { save } from './save.js';
import { named } from './files.js';
const S = save.set, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), LAP = 38.4;
// name: how loud, how far it carries (m), the shortest gap between two (s), how much echo.
const MIX = {
  tern: [0.72, 0, 0, 0.10], magpie: [0.62, 0, 0, 0.08], bittern: [0.85, 0, 0, 0.16], grebe: [0.88, 0, 0, 0.16], heron: [0.88, 0, 0, 0.20], echo: [0.74, 0, 0, 0.12], ghost: [0.50, 0, 0.03, 0.4],
  crack: [0.62, 30, 0.045, 0.12], ember: [0.84, 60, 0.05, 0.08], shatter: [0.80, 46, 0.05, 0.24], bigshatter: [1, 60, 0.1, 0.42], bossbreak: [1, 200, 1, 0.5], chip: [0.26, 12, 0.09, 0.1], pane: [0.9, 50, 0.1, 0.3], smash: [0.42, 14, 0.05, 0.2],
  stone: [0.42, 13, 0.05, 0.2], soil: [0.40, 12, 0.05, 0.05], whiz: [0.5, 0, 0.12, 0], bolt: [0.52, 22, 0.05, 0.25], charge: [0.34, 14, 0.12, 0.1], bigcharge: [0.55, 34, 0.2, 0.2], leap: [0.42, 14, 0.12, 0.15], form: [0.42, 18, 0.12, 0.25], bash: [0.7, 14, 0.1, 0.15], rear: [0.62, 24, 0.2, 0.3], slam: [1, 45, 0.2, 0.4], roar: [0.85, 90, 0.6, 0.6], hum: [0.5, 30, 0.8, 0.3], skate: [0.26, 12, 0.3, 0.1], mend: [0.6, 24, 0.3, 0.3],
  step: [0.15, 0, 0.1, 0.05], jump: [0.2, 0, 0.1, 0], jump2: [0.36, 0, 0.1, 0.15], land: [0.42, 0, 0.1, 0.08], slide: [0.32, 0, 0.2, 0.05], dash: [0.72, 0, 0.1, 0.25], ready: [0.22, 0, 0.3, 0], lob: [0.42, 0, 0.1, 0.1], field: [0.85, 50, 0.1, 0.4], rewind: [0.85, 0, 0.3, 0.3], stop: [1, 0, 0.3, 0.4], resume: [1, 0, 0.3, 0.45],
  hurt: [0.55, 0, 0.09, 0], shieldbreak: [0.72, 0, 0.3, 0.1], refill: [0.34, 0, 0.8, 0], heart: [0.55, 0, 0.3, 0], brink: [0.95, 0, 0.5, 0.1], dead: [0.9, 0, 0.5, 0.3], back: [0.6, 0, 0.5, 0.2],
  drop0: [0.32, 12, 0.05, 0.1], drop1: [0.42, 16, 0.05, 0.15], drop2: [0.55, 24, 0.05, 0.2], drop3: [0.8, 60, 0.05, 0.3], drop4: [1, 0, 0.5, 0.3], got: [0.40, 0, 0.05, 0], got4: [0.8, 0, 0.3, 0.2], open: [0.8, 20, 0.2, 0.25], chest: [0.7, 24, 0.2, 0.3], veil: [0.6, 60, 0.3, 0.4],
  enter: [0.75, 0, 0.5, 0.2], wave: [0.5, 0, 0.5, 0.2], clear: [0.72, 0, 0.5, 0.1], won: [0.95, 0, 0.5, 0.1], row: [0.28, 0, 0.05, 0.1], magout: [0.36, 0, 0, 0], magin: [0.50, 0, 0, 0], bolt2: [0.5, 0, 0, 0], slide2: [0.4, 0, 0, 0], shell: [0.42, 0, 0, 0], pump: [0.5, 0, 0, 0], pump2: [0.5, 0, 0, 0], swap: [0.3, 0, 0.08, 0], dry: [0.3, 0, 0.1, 0],
  press: [0.42, 0, 0.03, 0], tick: [0.32, 0, 0.03, 0], shut: [0.36, 0, 0.03, 0], wear: [0.65, 0, 0.05, 0], scrap: [0.6, 0, 0.05, 0], raise: [0.75, 0, 0.05, 0],
};
// When the hands knock against the gun while loading, as parts of the whole.
const LOAD = { mag: [['magout', 0.27], ['magin', 0.655], ['bolt2', 0.80]], top: [['magout', 0.27], ['magin', 0.655]], wheel: [['slide2', 0.12], ['magin', 0.50], ['swap', 0.77]], shells: [['shell', 0.25], ['shell', 0.47], ['shell', 0.69], ['pump', 0.90], ['pump2', 0.97]] };
const HOW = { tern: 'mag', echo: 'mag', heron: 'mag', magpie: 'top', bittern: 'wheel', grebe: 'shells' };
const you = new Set(['tern', 'magpie', 'bittern', 'grebe', 'heron', 'echo', 'ghost', 'magout', 'magin', 'bolt2', 'slide2', 'shell', 'pump', 'pump2', 'swap', 'dry', 'step', 'jump', 'jump2', 'land', 'slide', 'dash', 'lob', 'ready', 'stop', 'resume', 'rewind', 'heart', 'brink', 'hurt', 'shieldbreak', 'refill', 'dead', 'back', 'got', 'got4', 'drop4', 'enter', 'wave', 'clear', 'won', 'row']);
// What your shots do to glass goes past the hush that every shot lays over the world. Behind a loud gun it comes a little later, so that both are heard.
const HITS = new Set(['ember', 'crack', 'shatter', 'bigshatter', 'bossbreak', 'pane']), LOUD = new Set(['bittern', 'grebe', 'heron']);
export class Sound {
  constructor() { this.raw = new Map(); this.buf = new Map(); this.last = new Map(); this.turnOf = new Map(); this.live = 0; this.mode = 'title'; this.loops = {}; this.at = null; this.knocks = []; this.beat = 0; this.mood = {}; this.heat = 0; }
  // Fetched while the game loads, unpacked after the first press, when the browser allows sound. The music may come a little later.
  async load(tell = () => {}) {
    const get = async (n) => { const [h, b] = await Promise.all([fetch('/' + named(`audio/${n}.json`)).then((r) => r.json()), fetch('/' + named(`audio/${n}.bin`)).then((r) => r.arrayBuffer())]); for (const k in h) this.raw.set(n === 'guns' && (k === 'bolt' || k === 'slide') ? k + '2' : k, h[k].map(([a, l]) => b.slice(a, a + l))); };
    try { await get('guns'); tell(0.4); await get('sounds'); tell(1); } catch { /* the game also works in silence */ } get('music').then(() => this.unpack()).catch(() => {}); if (this.ctx) this.unpack();
  }
  wake() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.held) this.ctx.resume().catch(() => {}); return; } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; const c = (this.ctx = new C({ latencyHint: 'interactive' })), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, low = (to) => { const n = c.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = 20000; n.Q.value = 0.4; n.connect(to); return n; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 3; lim.ratio.value = 12; lim.attack.value = 0.001; lim.release.value = 0.06; lim.connect(c.destination); this.main = g(0, lim); this.worldShot = g(1, this.main); this.worldCut = low(this.worldShot); this.world = g(1, this.worldCut); this.blowCut = low(this.main); this.blows = g(1, this.blowCut); this.near = g(1, this.main); this.uiBus = g(1, this.main); this.shotG = g(1, this.main); this.musCut = low(this.shotG); this.duckG = g(1, this.musCut); this.mus = g(0, this.duckG);
    // The echo of the cliffs: three slaps, then a long soft tail.
    const v = c.createConvolver(), n = Math.floor(c.sampleRate * 1.9), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let q = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; q += (Math.random() * 2 - 1 - q) * (0.10 + 0.32 * Math.exp(-t * 3)); d[i] = q * Math.exp(-t * 3.6) * 0.11 * Math.min(1, t / 0.03); } for (const [t, a] of [[0.071 + ch * 0.009, 0.5], [0.133 - ch * 0.012, 0.34], [0.236 + ch * 0.017, 0.22]]) { const at = Math.floor(t * c.sampleRate); for (let i = 0; i < 260; i++) d[at + i] += (Math.random() * 2 - 1) * a * 0.09 * (1 - i / 260); } } v.normalize = false; v.buffer = b; v.connect(this.worldCut); this.echo = g(0.9, v);
    this.levels(); this.unpack();
  }
  async unpack() {
    if (!this.ctx || this.busy) return; this.busy = true; const first = ['press', 'tick', 'wind', 'calm', 'tern', 'step'], L = [...this.raw.entries()].filter(([k]) => !this.buf.has(k)).sort((a, b) => first.includes(b[0]) - first.includes(a[0]));
    for (const [k, v] of L) { try { this.buf.set(k, await Promise.all(v.map((q) => this.ctx.decodeAudioData(q)))); this.raw.delete(k); } catch { this.raw.delete(k); } } this.busy = false; this.score(); this.loop('wind', this.mus, 0, true); if ([...this.raw.keys()].some((k) => !this.buf.has(k))) this.unpack();
  }
  // The four layers start together and never stop; only their loudness changes.
  score() { if (this.layers || !['calm', 'pulse', 'drums', 'boss'].every((k) => this.buf.has(k))) return; this.layers = {}; const t = this.ctx.currentTime + 0.1; for (const k of ['calm', 'pulse', 'drums', 'boss']) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf.get(k)[0]; s.loop = true; s.loopEnd = Math.min(LAP, s.buffer.duration); g.gain.value = 0; s.connect(g); g.connect(this.mus); s.start(t); this.layers[k] = g; } }
  loop(k, to, v = 0) { if (this.loops[k] || !this.buf.has(k)) return this.loops[k]; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner(); s.buffer = this.buf.get(k)[0]; s.loop = true; g.gain.value = v; s.connect(g); g.connect(p); p.connect(to); s.start(); return (this.loops[k] = { g, p, v }); }
  set(k, v, t = 0.12) { const L = this.loops[k]; if (L && Math.abs(L.v - v) > 0.004) { L.v = v; L.g.gain.setTargetAtTime(v, this.ctx.currentTime, t); } }
  levels() { if (!this.ctx) return; const t = this.ctx.currentTime; this.main.gain.setTargetAtTime(S.vol * S.vol * 1.5, t, 0.04); this.mus.gain.setTargetAtTime(S.mus * S.mus * 1.6, t, 0.04); }
  hush(on) { this.held = on; if (this.ctx) (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  scene(k) { this.mode = k; if (k !== 'play') { this.drop(); this.heat = 0; } }
  drop() { for (const s of this.knocks) try { s.stop(); } catch { /* it has already ended */ } this.knocks = []; }
  // Every shot pushes the music and the rest of the world down for a moment, so that it has the ears to itself.
  room(big) { const n = this.ctx.currentTime, to = (g, k) => { g.cancelScheduledValues(n); g.setTargetAtTime(k, n, 0.004); g.setTargetAtTime(1, n + (big ? 0.11 : 0.05), big ? 0.16 : 0.09); }; to(this.shotG.gain, big ? 0.4 : 0.66); to(this.worldShot.gain, big ? 0.62 : 0.88); }
  duck(k, t) { if (!this.ctx) return; const n = this.ctx.currentTime, g = this.duckG.gain; g.cancelScheduledValues(n); g.setTargetAtTime(1 - k, n, 0.03); g.setTargetAtTime(1, n + t, 0.7); }
  // o: at [x, y, z], g loudness, rate, wait seconds, cut Hz, pick which one of several
  play(k, o = {}) {
    const c = this.ctx, L = this.buf.get(k), M = MIX[k]; if (!L || !M || c.state !== 'running') return null; const now = c.currentTime; if (!o.wait && now - (this.last.get(k) ?? -9) < M[2]) return null; let G = M[0] * (o.g ?? 1), cut = o.cut ?? 20000, pan = 0;
    if (o.at && !o.at.every(Number.isFinite)) { if (import.meta.env.DEV) console.log('sound without a place', k); o.at = null; } if (o.at && this.at) { const A = this.at, dx = o.at[0] - A.x, dz = o.at[2] - A.z, d = Math.hypot(dx, o.at[1] - A.y, dz), far = M[1] || 20; G *= far / (far + Math.max(0, d - 2)); if (d > 0.5) { const f = (-Math.sin(A.yaw) * dx - Math.cos(A.yaw) * dz) / d, r = (Math.cos(A.yaw) * dx - Math.sin(A.yaw) * dz) / d; pan = r * 0.8 * Math.min(1, d / 4); cut = Math.min(cut, 20000 / (1 + d / 30)) * (f < 0 ? 1 + f * 0.45 : 1); } }
    if (G < 0.012 || (this.live > 34 && G < 0.3) || this.live > 60) return null; this.last.set(k, now); let i = o.pick ?? Math.floor(Math.random() * L.length); if (o.pick === undefined && L.length > 1 && i === this.turnOf.get(k)) i = (i + 1) % L.length; this.turnOf.set(k, i);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[Math.min(i, L.length - 1)]; s.playbackRate.value = (o.rate ?? 1) * (o.exact ? 1 : 0.965 + Math.random() * 0.07); g.gain.value = G; let q = s; if (cut < 15000) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3; q.connect(f); q = f; } if (pan) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); q.connect(p); q = p; }
    q.connect(g); g.connect(o.ui ? this.uiBus : you.has(k) ? this.near : HITS.has(k) ? this.blows : this.world); if (M[3] && !o.ui) { const w = c.createGain(); w.gain.value = M[3]; g.connect(w); w.connect(this.echo); } this.live++; s.onended = () => { this.live--; g.disconnect(); }; s.start(now + (o.wait ?? 0)); return s;
  }
  ui(k) { if (this.ctx) this.play(k, { ui: 1, exact: 1 }); }
  hear(said, w) {
    if (!this.ctx) return; const p = w.p, still = p.stop > 0; this.at = { x: p.x, y: p.y + p.eye, z: p.z, yaw: p.yaw }; const f3 = (f, h = f.mid) => [f.x, h ?? f.y + 1, f.z], xyz = (s) => [s.x, s.y, s.z];
    for (const s of said) {
      const f = s.foe; switch (s.t) {
        case 'shot': { const b = s.gun.base; this.drop(); this.play(b, still ? { cut: 1500, g: 0.8, rate: 0.9 } : { rate: 1 }); if (!still) this.room(b === 'grebe' || b === 'heron' || b === 'bittern'); if (b === 'grebe') { this.knock('pump', 0.24); this.knock('pump2', 0.42); } else if (b === 'heron') this.knock('bolt2', 0.27, 0.7); break; }
        case 'debt': this.play('ghost'); break; case 'reload': this.drop(); for (const [k, t] of LOAD[HOW[p.guns[p.cur].base] ?? 'mag']) this.knock(k, t * s.len); break; case 'swap': this.drop(); this.play('swap'); break;
        case 'hit': if (s.ember) this.play('ember', { at: xyz(s), rate: f?.K?.boss ? 0.86 : 1 }); else this.play('crack', { at: xyz(s), rate: f?.K?.boss ? 0.8 : 1 }); break;
        case 'mark': this.play(s.soil ? 'soil' : 'stone', { at: xyz(s) }); break; case 'chip': this.play('chip', { at: xyz(s), g: 0.5 + Math.min(1, s.size ?? 0.5) }); break; case 'pane': this.play('pane', { at: f3(f) }); break; case 'bare': this.play('pane', { at: f3(f), rate: 0.8 }); this.play('roar', { at: f3(f), g: 0.6, rate: 1.15 }); break;
        case 'shatter': if (s.boss) { this.play('bossbreak', { wait: 0.18 }); this.duck(0.8, 3); } else { this.play(f?.max > 260 ? 'bigshatter' : 'shatter', { at: xyz(s), wait: LOUD.has(s.src) ? 0.08 : 0.05 }); if (s.combo >= 3) this.play('row', { pick: Math.min(2, s.combo - 3), exact: 1, wait: 0.06 }); } break;
        case 'split': this.play('shatter', { at: xyz(s), rate: 1.15, g: 0.7 }); break; case 'fade': this.play('leap', { at: f3(f), g: 0.5 }); break; case 'burst': this.play('smash', { at: xyz(s), g: 1.4, rate: 0.8 }); break;
        case 'bolt': this.play('bolt', { at: f3(f), rate: f?.K?.boss ? 0.7 : s.b?.kind === 'lance' ? 0.78 : 1, g: s.b?.kind === 'lance' ? 1.5 : 1 }); break; case 'smash': this.play('smash', { at: s.you ? undefined : xyz(s) }); break; case 'whiz': this.play('whiz', { at: s.b ? [s.b.x, s.b.y, s.b.z] : undefined }); break;
        case 'charge': this.play(s.big ? 'bigcharge' : 'charge', { at: f3(f), rate: s.big ? 1.25 / Math.max(0.6, s.secs) : 0.5 / s.secs, exact: 1 }); break; case 'form': this.play('form', { at: f3(f) }); break; case 'leap': this.play('leap', { at: f3(f) }); break; case 'land': this.play('land', { at: f3(f, f.y) }); break;
        case 'bash': this.play('bash', { at: f3(f) }); break; case 'coil': this.play('charge', { at: f3(f), rate: 0.8 }); break; case 'skate': this.play('skate', { at: f3(f) }); break; case 'tread': this.play('slam', { at: f3(f, f.y), g: s.hard ? 0.30 : 0.16, rate: 1.25, cut: 1400 }); break; case 'rush': this.play('roar', { at: f3(f), g: 0.55, rate: 1.1 }); break; case 'rear': this.play('rear', { at: f3(f), rate: f?.K?.boss ? 0.8 : 1 }); break; case 'slam': this.play('slam', { at: xyz(s) }); break;
        case 'sing': this.play('hum', { at: f3(f), g: 1.5 }); this.play('mend', { at: f3(f), rate: 0.8 }); break; case 'mended': this.play('mend', { at: f3(f) }); break; case 'hush': this.play('pane', { at: f3(f), rate: 0.9 }); break; case 'raise': this.play('form', { at: f3(f), g: 1.3, rate: 0.85 }); break; case 'stage': this.play('roar', { at: f3(f) }); break;
        case 'step': this.play('step', { g: s.run ? 1.3 : p.crouch ? 0.5 : 1 }); break; case 'jump': this.play(s.two ? 'jump2' : 'jump'); break; case 'fall': this.play('land', { g: clamp(s.v / 11, 0.4, 1.2) }); break; case 'slide': this.play('slide'); break;
        case 'dash': this.play('dash'); break; case 'ready': this.play('ready'); break; case 'lob': this.play('lob'); break; case 'field': this.play('field', { at: xyz(s) }); break; case 'rewind': this.play('rewind'); this.duck(0.7, 1); break;
        case 'stop': this.play('stop'); this.duck(0.5, 0.6); break; case 'resume': this.play('resume'); break; case 'brink': this.play('brink'); this.duck(0.7, 1.4); break; case 'dead': this.play('dead'); this.duck(0.9, 2); break; case 'back': case 'pulled': this.play('back'); break; case 'through': this.play('smash', { at: f3(f), g: 1.5, rate: 1.2 }); break; case 'empty': this.play('dry', { wait: 0.07, g: 1.2 }); break;
        case 'hurt': this.play('hurt', { at: [s.x, p.y + 1.6, s.z], g: clamp(0.6 + s.dmg / 50, 0.6, 1.3) }); if (s.broke) this.play('shieldbreak'); break; case 'refill': this.play('refill'); break;
        case 'drop': if (s.r === 4) { this.play('drop4'); this.duck(0.75, 2.6); } break; case 'landed': { const d = s.d, r = d.item?.r ?? d.r ?? 0; if (r < 4) this.play('drop' + r, { at: [d.x, d.y, d.z] }); break; } case 'got': this.play(s.item.r > 2 ? 'got4' : 'got', { g: s.item.r === 3 ? 0.7 : 1 }); break;
        case 'chest': this.play('chest', { at: [s.c.x, s.c.y ?? p.y, s.c.z], g: 1.4 }); break; case 'open': this.play('open', { at: [s.c.x, s.c.y ?? p.y, s.c.z], g: 1.2 }); break; case 'veil': this.play('veil'); break;
        case 'enter': this.play('enter'); break; case 'wave': if (s.n > 1) this.play('wave'); break; case 'clear': this.play('clear'); this.duck(0.6, 1.6); break; case 'won': this.play('won', { wait: 1.6 }); break;
      }
    }
  }
  knock(k, wait, g = 1) { const s = this.play(k, { wait, g }); if (s) this.knocks.push(s); if (this.knocks.length > 8) this.knocks.shift(); }
  // Once a frame.
  update(dt, w) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const p = w?.p, play = !!p && this.mode === 'play', still = play && p.stop > 0, brink = play && p.brink > 0, foes = play ? w.foes.filter((f) => !f.dead).length : 0, boss = play && w.place === 4 && w.state === 'fight', fight = play && w.state === 'fight', last = fight && w.queue?.length === 0;
    this.heat += ((fight ? (boss ? 1 : foes ? 0.72 + Math.min(0.28, foes * 0.05) : 0.45) : 0) - this.heat) * Math.min(1, dt * (fight ? 1.6 : 0.5));
    const h = this.heat, dim = this.mode === 'pause' ? 0.55 : 1; this.mix('calm', (this.mode === 'title' ? 1 : 0.85 - 0.45 * h) * dim); this.mix('pulse', this.mode === 'pause' ? 0 : h * 0.9); this.mix('drums', this.mode === 'pause' ? 0 : Math.max(0, h - 0.25) * 1.15); this.mix('boss', boss && this.mode !== 'pause' ? 0.95 : 0);
    for (const [n, f] of [['world', this.worldCut], ['blow', this.blowCut]]) this.cut(n, f, still ? 520 : brink ? 300 : p?.rew ? 700 : 20000); this.cut('mus', this.musCut, still ? 420 : brink ? 260 : this.mode === 'pause' ? 900 : 20000); this.set('wind', this.mode === 'title' ? 0.55 : 0.75, 0.6);
    if (still) this.loop('stoploop', this.near); this.set('stoploop', still ? 0.55 : 0, 0.05); const F = play && !still ? w.fields[0] : null; if (F) this.loop('fieldloop', this.world); const L = this.loops.fieldloop; if (L) { let v = 0; if (F) { const d = Math.hypot(F.x - p.x, F.z - p.z); v = 0.6 * 12 / (12 + d); } this.set('fieldloop', v); }
    if (play && p.alive && !brink && p.hp < p.maxHp * 0.35) { this.beat -= dt; if (this.beat <= 0) { this.beat = 0.7 + p.hp / p.maxHp; this.play('heart', { exact: 1 }); } } else this.beat = 0;
  }
  mix(k, v) { const g = this.layers?.[k]; if (g && Math.abs((this.mood[k] ?? 0) - v) > 0.012) { this.mood[k] = v; g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.35); } }
  cut(k, n, hz) { if (this.mood['c' + k] !== hz) { this.mood['c' + k] = hz; n.frequency.setTargetAtTime(hz, this.ctx.currentTime, hz > 5000 ? 0.12 : 0.04); } }
}
