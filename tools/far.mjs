// Makes the simple shapes of everything that stands around in the lands: `name1` for a few steps away, `name2` for far away, and of every gun for those who walk beside you. Run it after kit.py, tide.py, station.py, guns.py or guns7.py: node tools/far.mjs
// A simple shape uses some of the points of the real one, so colours and light stay the same and only the list of faces has to be kept. It may not be further off than the size of about one dot on the screen at the distance where it is used.
import fs from 'node:fs'; import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; const D = new URL('../public/data/', import.meta.url).pathname;
// How far the shape may be off in metres, how much a change of light counts, and the share of the faces it may not go below.
const LAND = [[0.012, 0.035, 0.08], [0.045, 0.06, 0.02]], GUN = [[0.003, 0.012, 0.08]], MAN = [[0.004, 0.02, 0.05]], SKIP = /^(rock|lid)$/, PEOPLE = /^(ilse|bo|quill)(_|$)/;
// The simple houses of tide.py get a still simpler one for the other side of the harbour. A tree keeps three of four leaves, each without its thickness.
const FAR = [null, [0.11, 0.09, 0.02]], TREE = [null, [0.045, 0.06, 0.02]], leaves = (I) => { const L = []; for (let i = 0; i < I.length; i += 18) if (i / 18 % 4) { const [a, , d, b] = [I[i + 6], 0, I[i + 8], I[i + 9]], c = I[i + 12]; L.push(...I.subarray(i, i + 6), d, a, b, d, b, c); } return L; };
const head = {}, out = []; let size = 0;
for (const [f, WAYS] of [['land', LAND], ['tide', LAND], ['station', LAND], ['guns', GUN], ['guns7', GUN], ['mate', MAN], ['station', MAN]]) {
  const H = JSON.parse(fs.readFileSync(`${D}${f}.json`)), B = fs.readFileSync(`${D}${f}.bin`);
  for (const k in H) {
    const h = H[k]; if (SKIP.test(k) || (f === 'station' && PEOPLE.test(k) !== (WAYS === MAN)) || h.tri < (WAYS === MAN ? 300 : 700)) continue; const n = h.n, pos = new Float32Array(n * 3), att = new Float32Array(n * 5), I = new Uint32Array(h.tri * 3), clear = (i) => B[h.at + i * 12 + 6] === 6;
    for (let i = 0; i < n; i++) { const o = h.at + i * 12; for (let a = 0; a < 3; a++) { pos[i * 3 + a] = B.readUInt16LE(o + a * 2) * h.k + h.lo[a]; att[i * 5 + a] = B.readInt8(o + 8 + a) / 127; } att[i * 5 + 3] = B[o + 6]; att[i * 5 + 4] = B[o + 7] / 255; } for (let i = 0; i < I.length; i++) I[i] = h.big ? B.readUInt32LE(h.ix + i * 4) : B.readUInt16LE(h.ix + i * 2);
    const line = [k, h.tri], green = k === 'tree' ? [0, 1].map((q) => I.filter((_, i) => (B[h.at + I[i - i % 3] * 12 + 6] === 1 ? 1 : 0) === q)) : null; let last = h.tri; (/l$/.test(k) && WAYS === LAND && /^(housel|talll)$/.test(k) ? FAR : green ? TREE : WAYS).forEach((way, j) => {
      if (!way) return; const [off, light, least] = way, [J0, err] = S.simplifyWithAttributes(green ? green[0] : I, pos, 3, att, 5, [light, light, light, 1, light], null, Math.floor(h.tri * least) * 3, off, ['ErrorAbsolute', 'Prune', 'Permissive']), J = green ? [...J0, ...leaves(green[1])] : J0, tri = J.length / 3; line.push(tri, err.toFixed(3)); if (tri > last * 0.62) return; last = tri;
      // Clear parts go last, as in the real shape.
      const L = [[], []]; for (let i = 0; i < J.length; i += 3) L[clear(J[i]) ? 1 : 0].push(J[i], J[i + 1], J[i + 2]); const b = Buffer.from((h.big ? Uint32Array : Uint16Array).from(L.flat()).buffer); head[k + (j + 1)] = { of: k, n: h.n, at: size, tri, big: h.big ? 1 : 0 }; out.push(b); size += b.length; if (size % 4) { out.push(Buffer.alloc(2)); size += 2; }
    }); console.log(line.join(' '));
  }
}
// Every enemy, piece by piece, because a dead one breaks into its pieces. `kind:` is used from a few steps on; up close it is the real one. n: how many points the body had, so that a body that was changed later never gets the faces of the old one.
const { MAKE, body } = await import('../src/glass/bodies.js'); await import('../src/glass/reef.js'); await import('../src/glass/stone.js'); const { KIND } = await import('../src/sim/foes.js');
for (const kind of Object.keys(MAKE)) {
  const b = body(kind), M = b.M, n = M.pos.length / 3, W = 11, seen = new Map(), at = new Uint32Array(n), P = []; for (let i = 0; i < n; i++) { const key = [...M.pos.subarray(i * 3, i * 3 + 3), ...M.nor.subarray(i * 3, i * 3 + 3), ...M.info.subarray(i * 4, i * 4 + 4), ...(M.skin?.subarray(i * 4, i * 4 + 4) ?? [])].map((v) => Math.round(v * 2e4)).join(); at[i] = seen.has(key) ? seen.get(key) : (seen.set(key, i), i); }
  for (let i = 0; i < n; i += 3) (P[Math.round(M.info[i * 4 + 1])] ??= []).push(at[i], at[i + 1], at[i + 2]);
  const size0 = Math.min(b.h, 3), att = new Float32Array(n * W); for (let i = 0; i < n; i++) { att.set(M.nor.subarray(i * 3, i * 3 + 3), i * W); att.set(M.info.subarray(i * 4, i * 4 + 4), i * W + 3); if (M.skin) att.set(M.skin.subarray(i * 4, i * 4 + 4), i * W + 7); }
  const line = [kind, n / 3]; {
    const off = 0.0055, light = 0.018, L = []; let worst = 0; for (const I of P) { if (!I) continue; const [J, err] = S.simplifyWithAttributes(Uint32Array.from(I), M.pos, 3, att, W, [light, light, light, 1, 1, KIND[kind]?.race === 'reef' || !M.skin ? light : 1, 1, 1, light, light, 1], null, 12, off * size0, ['ErrorAbsolute', 'Permissive', 'Sparse']); worst = Math.max(worst, err); L.push(...(J.length ? J : I)); }
    const b4 = Buffer.from(Uint32Array.from(L).buffer); head[kind + ':'] = { n, at: size, tri: L.length / 3, big: 1 }; out.push(b4); size += b4.length; line.push(L.length / 3, new Set(L).size, worst.toFixed(4));
  } console.log(line.join(' '));
}
fs.writeFileSync(`${D}far.bin`, Buffer.concat(out)); fs.writeFileSync(`${D}far.json`, JSON.stringify(head)); console.log(Math.round(size / 1024), 'KB');
