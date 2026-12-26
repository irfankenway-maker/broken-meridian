// How a glass hunter holds itself: turns what it is doing into one matrix per bone. No drawing here; hits are tested against the same bones.
import { B, BONES, body } from '../glass/bodies.js';
import { clamp, lerp, smooth } from '../rng.js';
export const V = (x = 0, y = 0, z = 0) => [x, y, z], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const flip = (p) => [-p[0], p[1], p[2]], mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// Three axes from a direction and a hint which way is sideways.
export const frame = (d, hint) => { const y = unit(d), z = unit(sub(hint, y.map((v) => v * dot(hint, y)))), x = cross(y, z); return [x, y, z]; };
// Puts bone i so that its rest line a0-b0 lies on a1-b1. Stretching is not allowed: only the start and the direction count.
export function lay(out, i, a0, b0, h0, a1, b1, h1) {
  const F = frame(sub(b0, a0), h0), G = frame(sub(b1, a1), h1), o = i * 16, m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[c * 3 + r] = G[0][r] * F[0][c] + G[1][r] * F[1][c] + G[2][r] * F[2][c];
  for (let c = 0; c < 3; c++) { for (let r = 0; r < 3; r++) out[o + c * 4 + r] = m[c * 3 + r]; out[o + c * 4 + 3] = 0; } for (let r = 0; r < 3; r++) out[o + 12 + r] = a1[r] - (m[r] * a0[0] + m[3 + r] * a0[1] + m[6 + r] * a0[2]); out[o + 15] = 1;
}
export const through = (M, i, p) => { const o = i * 16; return [M[o] * p[0] + M[o + 4] * p[1] + M[o + 8] * p[2] + M[o + 12], M[o + 1] * p[0] + M[o + 5] * p[1] + M[o + 9] * p[2] + M[o + 13], M[o + 2] * p[0] + M[o + 6] * p[1] + M[o + 10] * p[2] + M[o + 14]]; };
// The middle joint of a limb with two parts.
export function bend(a, c, l1, l2, pole) { let d = sub(c, a), L = len(d); const m = (l1 + l2) * 0.999; if (L > m) { d = d.map((v) => v * m / L); c = add(a, d); L = m; } const u = unit(d), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(l1 * l1 - k * k, 0)), w = unit(sub(pole, u.map((v) => v * dot(pole, u)))); return [add(add(a, u, k), w, h), c]; }

// e: { kind, x, y, z, yaw, pitch, vx, vz, gait, act, at, lean, hurt } ; act names a move and at runs 0..1 through it.
export function pose(e, out) {
  const b = e.body ?? body(e.kind), J = b.J, h = b.h, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), world = (p) => [e.x + p[0] * cy + p[2] * sy, e.y + p[1], e.z - p[0] * sy + p[2] * cy], turn = (p) => [p[0] * cy + p[2] * sy, p[1], -p[0] * sy + p[2] * cy];
  const fwd = e.vx * sy + e.vz * cy, side = e.vx * cy - e.vz * sy, sp = Math.hypot(fwd, side), g = e.gait, run = clamp(sp / (h * 1.6)), act = e.act || '', t = e.at || 0, breath = Math.sin(e.age * 1.7 + (e.n ?? e.id)) * 0.006 * h;
  if (b.plan) return PLAN[b.plan](e, b, out, { world, turn, fwd, side, sp, run, act, t, breath });
  if (b.four) return crawl(e, b, out, { world, turn, fwd, side, run, act, t, breath }); if (b.giant) return rise(e, b, out, { world, turn, act, t });
  const wind = act === 'slam' ? smooth(0, 0.45, t) * (1 - smooth(0.5, 0.6, t)) : 0, down = act === 'slam' ? smooth(0.5, 0.6, t) * (1 - smooth(0.8, 1, t)) : 0, kneel = act === 'stagger' ? smooth(0, 0.12, t) * (1 - smooth(0.85, 1, t)) : 0, dash = act === 'dash' ? Math.sin(Math.PI * clamp(t)) : 0, mend = act === 'mend' ? smooth(0, 0.2, t) * (1 - smooth(0.9, 1, t)) : 0, toss = act === 'throw' ? smooth(0, 0.5, t) * (1 - smooth(0.55, 0.7, t)) : 0, tossed = act === 'throw' ? smooth(0.55, 0.68, t) * (1 - smooth(0.8, 1, t)) : 0, bash = act === 'bash' ? smooth(0.3, 0.45, t) * (1 - smooth(0.6, 1, t)) : 0;
  // What people do with their hands when nobody shoots. ek: how much of it, et: how long already.
  const em = e.ek > 0 ? e.em : '', ek = e.ek > 0 ? smooth(0, 1, e.ek) : 0, et = e.et ?? 0, hop = em === 'cheer' ? Math.abs(Math.sin(et * 6.5)) * ek : 0, sway = em === 'dance' ? Math.sin(et * 3.6) * ek : 0, beat = em === 'dance' ? Math.abs(Math.sin(et * 7.2)) * ek : 0, nod = em === 'nod' ? Math.sin(et * 11) * 0.34 * ek : 0;
  const low = (0.055 + (b.low ?? 0) + 0.03 * run + 0.2 * kneel + 0.10 * dash + 0.13 * down) * h, bob = Math.abs(Math.sin(g)) * 0.022 * h * run + hop * 0.022 * h - beat * 0.030 * h, hx = (e.hurt || 0) * (e.hx || 0), hz = (e.hurt || 0) * (e.hz || 0), rock = b.rock ?? (e.kind === 'glazier' ? 0.3 : 0.62);
  const lean = clamp(fwd / (h * 3), -0.35, 0.5) * 0.4 + 0.06 + (b.hunch ?? 0) * (1 - 0.4 * (e.ready || 0)) + 0.5 * kneel + 0.55 * down - 0.28 * wind - 0.2 * toss + 0.3 * tossed + 0.5 * dash + 0.25 * bash, tilt = clamp(side / (h * 3), -0.4, 0.4) * 0.25;
  const hips = [Math.sin(g) * 0.012 * h * run + sway * 0.045 * h, J.hips[1] - low + bob, -0.02 * h - lean * 0.05 * h], up = unit([-tilt - sway * 0.10 + hx * rock, 1, lean + hz * rock]), aim = clamp(e.pitch || 0, -0.9, 0.9), twist = Math.sin(g) * 0.16 * run + (toss - tossed) * -0.7 + (wind - down) * 0 - (e.two ? (0.2 + 0.3 * (e.ready || 0)) * (1 - ek) : 0) + sway * 0.32;
  const fz = [Math.sin(twist), 0, Math.cos(twist)], W = (p) => world(p), put = (i, a0, b0, h0, a1, b1, h1) => lay(out, i, a0, b0, h0, W(a1), W(b1), turn(h1));
  put(B.hips, J.hips, add(J.hips, [0, 0.1 * h, 0]), [0, 0, 1], hips, add(hips, up, 0.1 * h), [0, 0, 1]);
  const spine = J.neck[1] - J.chest[1], base = add(hips, up, J.chest[1] - J.hips[1]), top = add(base, unit([up[0], up[1], up[2] + 0.02 - aim * 0.25]), spine + breath); put(B.chest, J.chest, J.neck, [0, 0, 1], base, top, fz);
  const S = frame(sub(top, base), fz), at = (p) => { const q = sub(p, J.chest); return add(add(add(base, S[0], q[0]), S[1], q[1]), S[2], q[2]); }; // a point that rides on the chest
  const look = unit([Math.sin(e.glance || 0), Math.sin(aim) * 0.8 - 0.1 * kneel + nod, Math.cos(e.glance || 0)]), nk = at(J.head), ht = add(nk, unit(add(S[1], look, 0.12)), 0.1 * h); put(B.head, J.head, add(J.head, [0, 0.1 * h, 0]), [0, 0, 1], nk, ht, look);
  const l1 = len(sub(J.elbow, J.shoulder)), l2 = len(sub(J.hand, J.elbow)), swing = Math.sin(g) * 0.16 * h * run, dir = unit([0, Math.sin(aim), Math.cos(aim)]), ready = e.ready || 0, kick = (e.kick || 0) * 0.05 * h;
  // Two hands on one gun: across the body while it walks, at the shoulder when it shoots.
  let gunD = e.two ? unit(mix([0.42, -0.55 + 0.06 * Math.sin(g * 2) * run, 0.62], dir, smooth(0, 1, ready))) : null; let holdR = e.two ? mix(at([-0.115 * h, J.hips[1] + 0.135 * h + 0.010 * h * Math.sin(g * 2) * run, 0.115 * h]), add(add(at([-0.075 * h, J.shoulder[1] - 0.045 * h, 0.03 * h]), dir, 0.155 * h - kick * 0.6), [0, -0.012 * h, 0]), smooth(0, 1, ready)) : null; let holdL = e.two ? add(add(holdR, gunD, 0.150 * h), [0, -0.004 * h, 0]) : null;
  if (ek && e.two) {
    const up = em === 'cheer', T = em === 'dance' ? Math.sin(et * 7.2) : 0, to = em === 'wave' ? [(0.245 + 0.060 * Math.sin(et * 10)) * h, 1.01 * h, 0.12 * h] : up ? [0.17 * h, (1.02 + 0.03 * Math.sin(et * 13)) * h, 0.08 * h] : em === 'dance' ? [0.19 * h, (0.70 + 0.07 * T) * h, 0.17 * h] : em === 'point' ? [0.06 * h, 0.80 * h, 0.36 * h] : null;
    const by = up ? [-0.17 * h, 1.00 * h, 0.10 * h] : em === 'dance' ? [-0.17 * h, (0.66 - 0.07 * T) * h, 0.15 * h] : em === 'nod' ? null : [-0.155 * h, 0.55 * h, 0.09 * h]; if (to) holdL = mix(holdL, at(to), ek); if (by) { holdR = mix(holdR, at(by), ek); gunD = unit(mix(gunD, up ? [0.15, 0.95, 0.25] : em === 'dance' ? [0.30, 0.10 - 0.25 * T, 0.8] : [0.10, -0.72, 0.62], ek)); }
  }
  const arms = [];
  for (const s of [1, -1]) {
    const f = s > 0 ? (p) => p : flip, sh = at(f(J.shoulder)); let hand = add(sh, [s * 0.075 * h, -(l1 + l2) * 0.9, 0.05 * h - s * swing]);
    const gun = add(add(sh, dir, (l1 + l2) * 0.62 - kick), [0.03 * h, -0.05 * h, 0]);
    if (s < 0) hand = mix(hand, gun, ready); else if (b.shield) hand = mix(hand, at([0.14 * h, 0.6 * h, 0.24 * h]), 1); else hand = mix(hand, add(add(sh, dir, (l1 + l2) * 0.75), [-0.17 * h, -0.10 * h, 0]), ready * (b.both || e.kind === 'lancer' || e.kind === 'manifold' ? 1 : 0.35));
    const high = add(sh, [s * 0.06 * h, (l1 + l2) * 0.9, -0.04 * h]), hit = add(sh, [s * -0.03 * h, -(l1 + l2) * 0.72, (l1 + l2) * 0.62]), wide = add(sh, [s * (l1 + l2) * 0.75, (l1 + l2) * 0.4, (l1 + l2) * 0.35]), back = add(sh, [s * 0.10 * h, 0.15 * h, -(l1 + l2) * 0.7]), front = add(sh, [0, 0.0, (l1 + l2) * 0.95]);
    hand = mix(hand, high, wind); hand = mix(hand, hit, down); hand = mix(hand, wide, mend); hand = mix(hand, add(sh, [s * 0.05 * h, -(l1 + l2) * 0.8, 0.12 * h]), kneel * 0.9); if (s < 0) { hand = mix(hand, back, toss); hand = mix(hand, front, tossed); } if (dash) hand = mix(hand, back, dash * 0.7); if (e.two) hand = s < 0 ? holdR : holdL;
    const [el, hd] = bend(sh, hand, l1, l2, [s * 0.7, -0.5, -0.6]), palm = [s * -0.2, 0.2, 1]; put(s > 0 ? B.uarmL : B.uarmR, f(J.shoulder), f(J.elbow), [0, 0, 1], sh, el, [s * 0.2, 0.1, 1]); put(s > 0 ? B.farmL : B.farmR, f(J.elbow), f(J.hand), [0, 0, 1], el, hd, add(palm, dir, ready)); arms.push(hd);
  }
  if (b.shield) { const p = [0.02 * h, 0.56 * h - low * 0.6 + 0.02 * h * Math.sin(g * 2) * run, (0.27 + 0.16 * bash) * h], tip = unit([0, 1, -0.10 + 0.35 * bash - aim * 0.4]); put(B.extra, [0, 0.56 * h, 0.27 * h], [0, 0.7 * h, 0.27 * h], [0, 0, 1], p, add(p, tip, 0.1 * h), [Math.sin(-0.12), 0, Math.cos(0.12)]); }
  else { const hR = flip(J.hand), d = gunD ?? unit(mix(mix(mix([0.05, -0.75, 0.6], dir, ready), [0.1, 0.75, -0.7], b.both ? wind : 0), [0, -0.35, 1], b.both ? down : 0)); put(B.extra, hR, add(hR, [0, 0, 0.1 * h]), [0, 1, 0], arms[1], add(arms[1], d, 0.1 * h), [0, 1, 0.01]); }
  const L1 = len(sub(J.knee, J.hip)), L2 = len(sub(J.ankle, J.knee)), step = stride(b, sp / (e.big ?? 1)), ux = sp > 0.01 ? side / sp : 0, uz = sp > 0.01 ? fwd / sp : 1;
  for (const s of [1, -1]) {
    const f = s > 0 ? (p) => p : flip, ph = g + (s > 0 ? 0 : Math.PI), c = tread(ph) * step, lift = Math.max(0, -Math.sin(ph)) * run, spread = 0.02 + 0.07 * (1 - run) + 0.05 * (down + kneel), toe = [J.toe[0] * s + s * spread * h + ux * c, lift * 0.14 * h + (e.air || 0), J.toe[2] + (s > 0 ? 0.05 : -0.05) * h * (1 - run) + uz * c - (kneel && s < 0 ? 0.16 * h * kneel : 0)];
    if (beat && s * sway > 0) toe[1] += beat * 0.035 * h;
    const pitch = lift * 0.7 + dash * 0.6, ak = add(toe, [0, (J.ankle[1] - J.toe[1]) * (1 - pitch * 0.12) + lift * 0.03 * h - kneel * 0.05 * h, (J.ankle[2] - J.toe[2]) * (1 + pitch * 0.5)]), hp = add(add(hips, [s * J.hip[0], J.hip[1] - J.hips[1], 0]), up, 0);
    const [kn, an] = bend(hp, ak, L1, L2, [s * 0.25, 0.1, 1]); put(s > 0 ? B.thighL : B.thighR, f(J.hip), f(J.knee), [0, 0, 1], hp, kn, [0, 0.2, 1]); put(s > 0 ? B.shinL : B.shinR, f(J.knee), f(J.ankle), [0, 0, 1], kn, an, [0, 0.4, 1]); put(s > 0 ? B.footL : B.footR, f(J.ankle), f(J.toe), [0, 1, 0], an, add(toe, sub(an, ak)), [0, 1, 0.1]);
  }
  return through(out, b.ember.bone, b.ember.at);
}
function crawl(e, b, out, { world, turn, fwd, side, run, act, t, breath }) {
  const J = b.J, h = b.h, g = e.gait, crouch = act === 'coil' ? smooth(0, 0.8, t) : act === 'stagger' ? Math.sin(Math.PI * clamp(t)) * 0.9 : (e.dug ?? 0) * (b.dig ?? 0.9), fly = act === 'leap' ? 1 : 0, y0 = J.chest[1] - 0.10 * h - crouch * 0.24 * h + breath + Math.abs(Math.sin(g * 2)) * 0.03 * h * run, nose = (e.air ? clamp((e.vy || 0) * 0.08, -0.5, 0.5) : 0) - crouch * 0.12 + 0.05 * Math.sin(g * 2) * run;
  const c = [0, y0, 0.1 * h], f = unit([0, nose, 1]), put = (i, a0, b0, h0, a1, b1, h1) => lay(out, i, a0, b0, h0, world(a1), world(b1), turn(h1)), at = (p) => { const q = sub(p, J.chest), u = [0, f[2], -f[1]]; return add(add([c[0] + q[0], c[1], c[2]], u, q[1]), f, q[2]); };
  put(B.chest, J.chest, add(J.chest, [0, 0, 0.1]), [0, 1, 0], c, add(c, f, 0.1), [0, 1, 0]); const hp = at(J.hips); put(B.hips, J.hips, add(J.hips, [0, 0, 0.1]), [0, 1, 0], hp, add(hp, unit([Math.sin(g) * 0.15 * run, nose - 0.25 * crouch, 1]), 0.1), [0, 1, 0]); const hd = at(J.head); put(B.head, J.head, add(J.head, [0, 0, 0.1]), [0, 1, 0], hd, add(hd, unit([Math.sin(e.glance || 0) * 0.5, nose + 0.2 * crouch, 1]), 0.1), [0, 1, 0]); for (const i of [B.footL, B.footR]) lay(out, i, J.toe, J.ankle, [0, 0, 1], world(J.toe), world(J.ankle), turn([0, 0, 1])); if (b.turret) { const q = at(b.turret), k = clamp(e.pitch || 0, -0.5, 0.7) + (e.lift || 0), g0 = clamp(e.glance || 0, -0.6, 0.6); put(B.extra, b.turret, add(b.turret, [0, 0, 0.1]), [0, 1, 0], add(q, [0, 0, -(e.kick || 0) * 0.10 * h]), add(add(q, [0, 0, -(e.kick || 0) * 0.10 * h]), unit([Math.sin(g0), Math.sin(k), Math.cos(k) * Math.cos(g0)]), 0.1), [0, 1, 0]); } else put(B.extra, J.toe, J.ankle, [0, 0, 1], J.toe, J.ankle, [0, 0, 1]);
  const step = stride(b, Math.hypot(fwd, side) / (e.big ?? 1)), sp = Math.hypot(fwd, side) || 1;
  [[J.shoulder, J.elbow, J.hand, 1, 0, B.uarmL, B.farmL], [J.shoulder, J.elbow, J.hand, -1, Math.PI, B.uarmR, B.farmR], [J.hip, J.knee, J.toe, 1, Math.PI, B.thighL, B.shinL], [J.hip, J.knee, J.toe, -1, 0, B.thighR, B.shinR]].forEach(([a, k, d, s, off, i, j], n) => {
    const F = s > 0 ? (p) => p : flip, ph = g + off, q = tread(ph) * step, A = at(F(a)); let foot = [d[0] * s + (side / sp) * q, Math.max(0, -Math.sin(ph)) * 0.2 * h * run, d[2] + (fwd / sp) * q]; if (fly) foot = add(A, n < 2 ? [s * 0.25 * h, -0.05 * h, 0.75 * h] : [s * 0.2 * h, -0.3 * h, -0.75 * h]);
    const [m, z] = bend(A, foot, len(sub(k, a)), len(sub(d, k)), [s * 0.5, 1, n < 2 ? 0.2 : -0.2]); put(i, F(a), F(k), [0, 1, 0], A, m, [0, 1, 0]); put(j, F(k), F(d), [0, 0, 1], m, z, [0, 0, 1]);
  });
  return through(out, b.ember.bone, b.ember.at);
}
// The Toller. up: how far it has come out of the deep. open: how far the door over its heart is open. rim: how high its floor lies above its own zero, and how far in front of it the floor begins.
function rise(e, b, out, { world, turn, act, t }) {
  const J = b.J, h = b.h, up = e.up ?? 1, open = e.gape ?? 0, a = e.age, rim = e.rim ?? [12.5, 8], y0 = -(1 - smooth(0, 1, up)) * h, s0 = e.arm ?? 1, wind = act === 'slam' ? smooth(0, 0.42, t) * (1 - smooth(0.50, 0.57, t)) : 0, down = act === 'slam' ? smooth(0.50, 0.57, t) * (1 - smooth(0.78, 1, t)) : 0, lift = act === 'end' ? smooth(0, 0.2, t) * (0.62 + 0.1 * Math.sin(a * 5)) : act === 'toll' || act === 'rain' ? smooth(0, 0.42, t) * (1 - smooth(0.52, 0.62, t)) : 0, fell = act === 'toll' || act === 'rain' ? smooth(0.52, 0.62, t) * (1 - smooth(0.8, 1, t)) * (act === 'rain' ? 0.45 : 1) : 0, back = act === 'fan' ? smooth(0, 0.45, t) * (1 - smooth(0.5, 0.6, t)) : 0, cast = act === 'fan' ? smooth(0.5, 0.6, t) * (1 - smooth(0.78, 1, t)) : 0, hurt = e.hurt || 0;
  const put = (i, a0, b0, h0, a1, b1, h1) => lay(out, i, a0, b0, h0, world(a1), world(b1), turn(h1)), sway = Math.sin(a * 0.42) * 0.035, side = s0 * (wind * 0.10 - down * 0.10), lean = 0.10 + 0.05 * Math.sin(a * 0.6) + 0.20 * down + 0.34 * open - 0.16 * lift + 0.24 * fell - 0.10 * back + 0.18 * cast - 0.12 * hurt;
  const base = [Math.sin(a * 0.31) * 0.02 * h + (act === 'end' ? Math.sin(a * 37) * 0.006 * h * (0.3 + t) : 0) + side * 0.05 * h, J.chest[1] + y0 + Math.sin(a * 0.9) * 0.008 * h - open * 0.095 * h - fell * 0.03 * h, (0.01 + 0.10 * open + 0.05 * down + 0.05 * fell) * h], u = unit([sway + side + (e.hx || 0) * hurt * 0.1, 1, lean]), spine = J.neck[1] - J.chest[1], top = add(base, u, spine), tw = s0 * (-0.24 * wind + 0.20 * down) + 0.05 * Math.sin(a * 0.5), fz = [Math.sin(tw), 0, Math.cos(tw)]; put(B.chest, J.chest, J.neck, [0, 0, 1], base, top, fz);
  const S = frame(sub(top, base), fz), at = (p) => { const q = sub(p, J.chest); return add(add(add(base, S[0], q[0]), S[1], q[1]), S[2], q[2]); }, flat = (p) => { const q = sub(p, [e.x, e.y, e.z]), c = Math.cos(e.yaw), n = Math.sin(e.yaw); return [q[0] * c - q[2] * n, q[1], q[0] * n + q[2] * c]; };
  put(B.hips, J.chest, add(J.chest, [0, -0.1 * h, 0]), [0, 0, 1], add(base, u, 0.01 * h), add(base, unit([Math.sin(a * 0.7) * 0.10 - sway, -1, -0.10 + 0.05 * Math.sin(a * 0.53) - lean * 0.4]), 0.1 * h), [0, 0, 1]);
  const g = e.glance || 0, look = unit([Math.sin(g), Math.sin(e.pitch || 0) - 0.10 - 0.55 * open + 0.55 * lift, Math.cos(g)]), nk = at(J.head); put(B.head, J.head, add(J.head, [0, 0.1 * h, 0]), [0, 0, 1], nk, add(nk, unit(add(S[1], look, 0.15)), 0.1 * h), look);
  const l1 = len(sub(J.elbow, J.shoulder)), l2 = len(sub(J.hand, J.elbow)), goal = e.to ? flat(e.to) : [0, rim[0], 0.4 * h];
  for (const s of [1, -1]) {
    const f = s > 0 ? (p) => p : flip, sh = at(f(J.shoulder)), mine = s === s0 ? 1 : 0, bob = Math.sin(a * 0.8 + s) * 0.012 * h; let hand = [s * 0.36 * h, 0.70 * h + y0 + bob, 0.24 * h];
    hand = mix(hand, [s * 0.30 * h, rim[0] + 0.03 * h + y0, 0.36 * h], open); hand = mix(hand, [s * 0.24 * h, 1.16 * h + y0, 0.12 * h], wind * mine); hand = mix(hand, add(goal, [0, 0.045 * h, -0.02 * h]), down * mine); hand = mix(hand, [s * 0.17 * h, 1.24 * h + y0, 0.02 * h], lift); hand = mix(hand, [s * 0.26 * h, rim[0] + 0.05 * h + y0, 0.38 * h], fell); hand = mix(hand, [s * 0.52 * h, 0.86 * h + y0, -0.14 * h], back); hand = mix(hand, [s * 0.16 * h, 0.74 * h + y0, 0.52 * h], cast);
    // Too far for the arm: the hand leaves it, strikes and comes back.
    let [el, hd] = bend(sh, hand, l1, l2, [s * 0.9, 0.25, -0.5]); const up0 = el; if (mine && act === 'slam') { const o = sub(hand, hd); const q = sub(el, hd), k = Math.min(1, len(o) / 6); hd = add(hd, o); el = add(hd, unit([q[0], q[1] + l2 * 1.1 * k, q[2]]), l2); } put(s > 0 ? B.uarmL : B.uarmR, f(J.shoulder), f(J.elbow), [0, 0, 1], sh, up0, [s * 0.2, 0.2, 1]); put(s > 0 ? B.farmL : B.farmR, f(J.elbow), f(J.hand), [0, 0, 1], el, hd, [0, 0.35, 1]);
    // The short pair holds the rim; until it is up there, its hands reach.
    const hp = at(f(J.hip)), k = smooth(0.62, 0.95, up), hold = mix([s * 0.24 * h, J.ankle[1] + y0 + 0.1 * h, 0.30 * h], [s * 0.235 * h, rim[0] + 0.045 * h, rim[1] - 0.01 * h], k), [kn, wr] = bend(hp, hold, len(sub(J.knee, J.hip)), len(sub(J.ankle, J.knee)), [s * 0.8, 0.7, -0.1]); put(s > 0 ? B.thighL : B.thighR, f(J.hip), f(J.knee), [0, 0, 1], hp, kn, [0, 0.3, 1]); put(s > 0 ? B.shinL : B.shinR, f(J.knee), f(J.ankle), [0, 0, 1], kn, wr, [0, 0.4, 1]); put(s > 0 ? B.footL : B.footR, f(J.ankle), f(J.toe), [0, 1, 0], wr, add(wr, unit([s * 0.05, lerp(0.2, -0.30, k), 1]), len(sub(J.toe, J.ankle))), [0, 1, 0.2]);
  }
  const E = b.ember.at, dr = at(add(E, [0, -0.17 * h * open, 0.02 * h * open])); put(B.extra, E, add(E, [0, 0.1 * h, 0]), [0, 0, 1], dr, add(dr, unit(add(S[1], S[2], 0.5 * open)), 0.1 * h), S[2]);
  return through(out, b.ember.bone, b.ember.at);
}
export { BONES, flip, mix };
// Bodies that stand or move in a way of their own. Other files add theirs: PLAN[name](e, b, out, tools).
export const PLAN = {};
// How far a foot swings to either side of where it rests, at this speed. Whoever moves the legs on (gait) uses the same number, so that a foot on the ground stays where it is.
export const stride = (b, sp) => { const v = sp < 1 ? Math.sqrt(sp) : sp; return b.plan === 'fort' ? clamp(v * 0.42, 0, 0.17 * b.h) : b.four ? clamp(v * 0.11, 0, 0.34 * b.h) : clamp(v * 0.17, 0, 0.42 * b.h); };
// Where in its swing a foot is: from 1 back to -1 at an even speed while it stands, and forward again in the air.
export const tread = (ph) => { const u = (((ph / Math.PI) % 2) + 2) % 2; return u < 1 ? 1 - 2 * u : 2 * smooth(0, 1, u - 1) - 1; };
