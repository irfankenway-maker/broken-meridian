// Turns keys, mouse, thumbs or a controller into what the player does.
import { save } from './save.js';
import { pad, poll, stick, isDown, B, setPad } from './pad.js';
import { map, keys } from './binds.js';
import { clamp, wrap } from './rng.js';

const DECK = !!window.deck; // the Steam Deck has a touchscreen, but it is played with its sticks
const ONCE = ['reload', 'swap', 'heavy', 'jump', 'dash', 'field', 'rewind', 'ult', 'gear'];

export class Input {
  constructor(canvas, { pause, gear }) {
    Object.assign(this, { c: canvas, onpause: pause, ongear: gear, yaw: 0, pitch: 0, wearing: false, held: new Set(), taps: new Set(), live: false, mouse: [0, 0], touchFire: false, aimOn: false, crouched: false, run: false, stickAt: null, eye: null, move: [0, 0], turn: 0, after: 0, dx: 0, dy: 0 });
    this.dev = DECK ? 'pad' : matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches ? 'touch' : 'keys';
    const dev = (d) => { if (this.dev === d) return; this.dev = d; dispatchEvent(new Event('device')); };
    addEventListener('device', () => { if (pad.on) this.dev = 'pad'; else if (this.dev === 'pad' && !DECK) this.dev = 'keys'; });
    const press = (code) => { this.held.add(code); for (const job of ONCE) if (keys[job] === code) this.taps.add(job); if (keys.fire === code) this.taps.add('fire'); if (keys.crouch === code) this.taps.add('crouch'); if (keys.aim === code) this.aimOn = !this.aimOn; if (code === 'Digit1') this.taps.add('gunA'); if (code === 'Digit2') this.taps.add('gunB'); };
    addEventListener('keydown', (e) => {
      if (e.metaKey || (e.altKey && e.code !== 'AltLeft')) return;
      setPad(false); dev('keys'); if (!this.live) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!document.pointerLockElement) this.onpause(); return; }
      if (['Space', 'Tab', 'ControlLeft', 'AltLeft', 'ArrowUp', 'ArrowDown', 'Quote', 'Slash'].includes(e.code)) e.preventDefault();
      if (!e.repeat) press(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code)); addEventListener('blur', () => { this.held.clear(); this.touchFire = this.wearing = false; });
    addEventListener('mousemove', (e) => { if (this.live && document.pointerLockElement === canvas && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this.mouse[0] += e.movementX; this.mouse[1] += e.movementY; } });
    addEventListener('mousedown', (e) => { if (!this.live || this.dev === 'touch') return; if (DECK && this.dev === 'pad') { if (document.pointerLockElement !== canvas) this.lock(); return; } setPad(false); dev('keys'); if (document.pointerLockElement !== canvas) { this.lock(); return; } press('Mouse' + e.button); });
    addEventListener('mouseup', (e) => this.held.delete('Mouse' + e.button));
    addEventListener('wheel', (e) => { const t = performance.now(); if (this.live && this.dev === 'keys' && Math.abs(e.deltaY) > 3 && t - (this.wheelAt || 0) > 260) { this.wheelAt = t; this.taps.add('swap'); } }, { passive: true });
    addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.live && this.dev === 'keys' && this.locked) this.onpause(); this.locked = !!document.pointerLockElement; });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !DECK) { setPad(false); dev('touch'); } }, true);
  }
  lock() {
    if (DECK) { window.deck.lock?.(); return; }
    try { this.c.requestPointerLock({ unadjustedMovement: true })?.catch?.(() => { try { this.c.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed now */ } }); } catch { /* not supported */ }
  }
  // Pulling down against the kick of a gun first takes the kick away, so that you don't end up below the target once the gun has settled.
  ease(p, I) { if (this.dy <= 0 || p.kp <= 0) return; const take = Math.min(p.kp * Math.PI / 180, this.dy); p.kp -= take * 180 / Math.PI; this.pitch += take; I.pitch = this.pitch; }
  start(yaw) { this.yaw = yaw; this.pitch = 0; this.clear(); }
  clear() { this.held.clear(); this.taps.clear(); this.wearing = this.touchFire = this.aimOn = this.crouched = this.run = this.floating = false; this.mouse = [0, 0]; this.move = [0, 0]; this.stickAt = this.eye = null; this.after = 0; this.soft = [0, 0]; this.stuckTo = null; this.slow = 1; this.up = 0; this.thumb?.(0, 0, false); }

  // Thumbs. One side is a stick that starts wherever the thumb lands; the other side looks around. Fire and Aim can be dragged to look, too.
  touch(root, stickEl) {
    const reach = () => Math.min(innerWidth * 0.075, innerHeight * 0.17), knob = stickEl.firstElementChild, fingers = new Map();
    this.thumb = (x, y, on, run) => { stickEl.classList.toggle('on', !!on); stickEl.classList.toggle('run', !!run); knob.style.transform = `translate(${x}px, ${y}px)`; };
    const down = (e) => {
      if (e.pointerType === 'mouse' || !this.live) return; e.preventDefault();
      const el = e.target.closest?.('[data-b]'), b = el?.dataset.b, f = { id: e.pointerId, x: e.clientX, y: e.clientY, b, el }; try { e.target.setPointerCapture?.(e.pointerId); } catch { /* gone already */ } fingers.set(e.pointerId, f);
      if (b) { el.classList.add('down'); this.press(b, true); f.still = b !== 'fire' && b !== 'aim'; if (!this.eye && !f.still) this.eye = f; return; }
      const x = save.set.lefty ? innerWidth - e.clientX : e.clientX;
      if (x < innerWidth * 0.42 && !this.stickAt) { this.stickAt = f; stickEl.style.left = clamp(f.x, 70, innerWidth - 70) + 'px'; stickEl.style.top = clamp(f.y, 70, innerHeight - 60) + 'px'; this.thumb(0, 0, true); } else if (!this.eye || this.eye.b) this.eye = f;
    };
    const move = (e) => {
      const f = fingers.get(e.pointerId); if (!f) return; e.preventDefault();
      if (f === this.stickAt) {
        const r = reach(); let x = e.clientX - f.x, y = e.clientY - f.y; const l = Math.hypot(x, y); if (l > r * 1.7) { f.x += (x / l) * (l - r * 1.7); f.y += (y / l) * (l - r * 1.7); }
        this.run = l > r * 1.28 && -y > Math.abs(x) * 1.1 ? true : l < r * 1.05 || -y < 0 ? false : this.run; const k = Math.min(l, r) / (l || 1);
        this.move = [clamp(x / r, -1, 1), clamp(-y / r, -1, 1)]; this.thumb(x * k, y * k, true, this.run);
      } else if (f === this.eye || (f.b && !f.still)) { this.mouse[0] += (e.clientX - (f.lx ?? f.x)) * 2.2; this.mouse[1] += (e.clientY - (f.ly ?? f.y)) * 2.2; f.lx = e.clientX; f.ly = e.clientY; }
    };
    const up = (e) => {
      const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.b) { f.el.classList.remove('down'); this.press(f.b, false); }
      if (f === this.stickAt) { this.stickAt = null; this.move = [0, 0]; this.run = false; this.thumb(0, 0, false); } if (f === this.eye) this.eye = [...fingers.values()].find((q) => q !== this.stickAt && !q.still) || null;
    };
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }
  press(b, on) {
    if (b === 'fire') { this.touchFire = on; if (on) { this.aimFirst = true; this.fresh = true; } else this.after = 0.45; }
    else if (b === 'wear') this.wearing = on; else if (b === 'jump' && !on) this.floating = false; else if (!on) return; else if (b === 'aim') this.aimOn = !this.aimOn; else if (b === 'pause') this.onpause(); else { if (b === 'jump') this.floating = true; this.taps.add(b); }
  }

  // Sticks and thumbs get help, in three ways that you should feel but never see. The view slows down over an enemy, and eases in and out of that. While you or the enemy move sideways, the view keeps part of the pace with it. And as the gun comes up it leans towards the light inside the one you were looking at.
  help(dt, w) {
    const k = save.set.help * (this.dev === 'touch' ? 1 : this.dev === 'pad' ? 0.8 : 0), p = w.p; if (!k || !p.alive) { this.slow = 1; this.stuckTo = null; return 1; }
    const e = w.eye(); let slow = 1, best = null, bd = 0.12;
    for (const f of w.foes) {
      if (f.dead || f.form > 0.2) continue; const c = f.kind === 'warden' && f.pane > 0 ? [f.x, f.mid - 0.3, f.z] : f.ember, dx = c[0] - e[0], dy = c[1] - e[1], dz = c[2] - e[2], d = Math.hypot(dx, dy, dz); if (d > 60 || d < 0.6) continue;
      const by = Math.atan2(-dx, -dz), bp = Math.asin(dy / d), yw = wrap(by - this.yaw), pt = bp - this.pitch, a = Math.max(0, Math.hypot(yw, pt) - (f.K.r * 1.1) / d); if (a > 0.14 || !f.sees) continue;
      slow = Math.min(slow, 1 - 0.5 * k * (1 - (a / 0.14) ** 2)); if (a < bd) { bd = a; best = [yw, pt, f, by, bp]; }
    }
    this.slow = (this.slow ?? 1) + (slow - (this.slow ?? 1)) * (1 - Math.exp(-dt * 16)); const busy = Math.hypot(this.dx, this.dy) > 0.02, S = this.stuckTo;
    // Keeping pace: only while your thumbs do something, and never faster than somebody could turn by hand.
    if (best && S && S.f === best[2] && (this.busyT > 0 || p.ads > 0.35)) { const g = k * (0.30 + 0.32 * p.ads) * (1 - bd / 0.12), top = dt * 1.5; this.yaw += clamp(wrap(best[3] - S.by) * g, -top, top); this.pitch += clamp((best[4] - S.bp) * g * 0.8, -top, top); }
    this.stuckTo = best ? { f: best[2], by: best[3], bp: best[4] } : null;
    // Coming up to the eye: a short clear pull at first, a soft one after it.
    this.up = p.ads > 0.35 ? (this.up ?? 0) + dt : 0; if (best && p.ads > 0.35) { const g = 1 - Math.exp(-dt * k * (this.up < 0.28 ? 7.5 : 2.8) * (0.4 + 0.6 * p.ads) * (busy ? 0.4 : 1)); this.yaw += best[0] * g; this.pitch += best[1] * g; }
    return this.slow;
  }
  // A stick gives a little jitter and a thumb on glass gives steps. Both are rounded off over about two pictures, short enough that nothing feels late; a flick goes straight through.
  even(dt, x, y, rate) { const s = (this.soft ??= [0, 0]), k = 1 - Math.exp(-dt * (rate + 260 * Math.hypot(x - s[0], y - s[1]))); s[0] += (x - s[0]) * k; s[1] += (y - s[1]) * k; if (Math.abs(s[0]) < 1e-5 && !x) s[0] = 0; if (Math.abs(s[1]) < 1e-5 && !y) s[1] = 0; return s; }

  read(dt, w) {
    const S = save.set, T = this.taps, p = w.p, H = this.held, inv = S.invert ? -1 : 1, zoom = 1 / (1 + p.ads * (w.gun.zoom - 1) * 0.85) * (1 + p.ads * (S.aim - 1)), slow = this.help(dt, w);
    const I = { mx: 0, mz: 0, sprint: false, aim: false, fire: false, fireHit: false, crouchHit: false, assist: S.help * (this.dev === 'touch' ? 1.5 : this.dev === 'pad' ? 1 : 0) }; let dyaw = 0, dpit = 0;
    if (this.dev === 'pad') {
      const n = S.sticks ? 2 : 0, [lx, ly] = stick(n), raw = stick(2 - n, 0.1), [rx, sy] = this.even(dt, raw[0], raw[1], 34), l = Math.min(1, Math.hypot(rx, sy)), c = l > 0 ? (0.22 * l + 0.78 * Math.pow(l, 2.1)) / l : 0, ry = sy * Math.min(1, 0.45 + Math.abs(sy) / (Math.abs(rx) * 0.3 + 1e-4) * 0.55); I.mx = lx; I.mz = -ly; this.busyT = Math.hypot(lx, ly) > 0.15 || l > 0.05 ? 0.2 : Math.max(0, (this.busyT ?? 0) - dt);
      this.turn += ((l > 0.93 ? 1 : 0) - this.turn) * Math.min(1, dt * 3.5); dyaw = -rx * c * (3.0 + 1.9 * this.turn * (1 - p.ads)) * S.look * zoom * slow * dt; dpit = -ry * c * 2.1 * S.look * zoom * slow * dt * inv; dyaw -= this.mouse[0] * 0.0021 * S.look * zoom; dpit -= this.mouse[1] * 0.0021 * S.look * zoom * inv;
      const h = pad.hit, M = map; if (h[M.run]) this.run = !this.run; if (-ly < 0.3) this.run = false; I.sprint = this.run || (S.autorun && -ly > 0.92); if (h[M.aim]) this.aimOn = !this.aimOn; I.aim = S.aimHold ? isDown(M.aim) : this.aimOn; I.fire = isDown(M.fire); I.fireHit = !!h[M.fire]; for (const job of ONCE) if (h[M[job]]) T.add(job); if (h[M.crouch]) T.add('crouch'); if (h[B.MENU]) this.onpause();
    } else if (this.dev === 'touch') {
      I.mx = this.move[0]; I.mz = this.move[1]; I.sprint = this.run || (S.autorun && this.move[1] > 0.95); const v = this.even(dt, this.mouse[0] / dt / 1000, this.mouse[1] / dt / 1000, 42), g = 0.0026 * S.look * zoom * slow * dt * 1000 * (0.88 + 0.34 * clamp((Math.hypot(v[0], v[1]) - 0.35) / 1.6)); dyaw = -v[0] * g; dpit = -v[1] * g * 0.85 * inv; this.busyT = I.mx || I.mz || v[0] || v[1] ? 0.2 : Math.max(0, (this.busyT ?? 0) - dt);
      // Fire brings the gun up first, then shoots; it stays up a moment, so that single shots don't make it bob. A shotgun does not wait: it is for hunters right in front of you.
      if (this.touchFire && !this.aimOn && S.fireAims) { this.after = 0.45; if (p.ads > 0.82 || p.reload > 0 || p.swap > 0 || w.gun.pellets) this.aimFirst = false; } else this.aimFirst = false;
      this.after = Math.max(0, this.after - dt); I.aim = this.aimOn || (S.fireAims && (this.touchFire || this.after > 0)); I.fire = this.touchFire && !this.aimFirst; if (I.fire && this.fresh) { I.fireHit = true; this.fresh = false; this.again = 0.34; }
      // Guns that fire once per press go on by themselves while the button is held.
      if (I.fire && !w.gun.auto && (this.again -= dt) <= 0 && p.cool <= 0) I.fireHit = true;
    } else {
      const d = (a, b) => H.has(a) || H.has(b); I.mx = d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'); I.mz = d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown'); I.sprint = H.has(keys.run) !== (S.autorun && I.mz > 0); I.aim = S.aimHold ? H.has(keys.aim) : this.aimOn; I.fire = H.has(keys.fire); I.fireHit = T.has('fire'); dyaw = -this.mouse[0] * 0.0021 * S.look * zoom; dpit = -this.mouse[1] * 0.0021 * S.look * zoom * inv;
    }
    this.mouse = [0, 0]; this.dx = -dyaw; this.dy = -dpit; this.yaw += dyaw; this.pitch = clamp(this.pitch + dpit, -1.45, 1.45);
    // Crouching. Pressed at a sprint it slides; starting to sprint stands you up again.
    if (T.has('crouch')) { I.crouchHit = true; this.crouched = !(this.crouched || (I.sprint && I.mz > 0.45)); } if (this.crouched && ((I.sprint && I.mz > 0.5) || T.has('jump'))) this.crouched = false; if (S.crouch === 'hold' && this.dev === 'keys') this.crouched = H.has(keys.crouch) && !I.sprint; I.crouch = this.crouched || p.slide > 0; if (I.sprint && this.aimOn && this.dev !== 'keys') this.aimOn = false;
    I.pick = T.has('gunA') ? 'a' : T.has('gunB') ? 'b' : null; for (const job of ['reload', 'swap', 'heavy', 'jump', 'dash', 'field', 'rewind', 'ult']) I[job] = T.has(job); const gear = T.has('gear'), on = (k) => (this.dev === 'pad' ? isDown(map[k]) : this.dev === 'keys' && H.has(keys[k])); I.hover = this.dev === 'touch' ? !!this.floating : on('jump'); I.wear = this.dev === 'touch' ? this.wearing : on('wear'); T.clear(); I.yaw = this.yaw; I.pitch = this.pitch; if (gear) this.ongear(); return I;
  }
}
export { poll };
