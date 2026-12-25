// The frame limit, and what the game reads from the clock. No drawing, tested in node.
export const LIMITS = [30, 45, 60, 90, 120];
const N = 48, HEAR = 16, TRY = 74, near = (r) => { const k = [30, 36, 40, 45, 48, 50, 60, 72, 75, 80, 90, 120].reduce((a, b) => (Math.abs(r / b - 1) < Math.abs(r / a - 1) ? b : a)); return Math.abs(r / k - 1) < 0.045 ? k : 0; }, at = (L, k) => L[Math.min(L.length - 1, Math.floor(L.length * k))];
// Which of the screen's refreshes should be drawn. Always every one, every second one, every third one and so on: a picture that stands for one refresh and the next
// for two looks like stutter, however many there are. So 60 on a 90 Hz screen is an even 45. Never fewer than 28: 30 on a 72 Hz screen is 36, not 24.
export const evenly = (hz, limit) => { const r = hz / limit; let n = r < 1.2 ? 1 : Math.ceil(r - 0.08); while (n > 1 && hz / n < 28) n--; return n; };
const HALT = 12, SLIP = 0.0005, DOWN = 0.7; // refreshes that show a full row; how much slower than the told number the pictures come; below this share of the usual step the pictures have become quicker
export class Pace {
  // probe: is this a device where something outside the game may hold pictures back without telling? On phones there is no such thing, and a slow moment would be taken for it.
  constructor(probe = true) { this.tick = 0; this.rate = 0; this.prev = 0; this.last = -1e9; this.n = 1; this.mean = 0; this.owed = 0; this.panel = 0; this.lim = 0; this.busy = this.half = 0; this.few = []; this.was = 0; this.probe = probe; this.soft = 0; this.top = 0; this.rest = 2e4; this.poor = 0; this.ask(); }
  // hz: what the screen itself really does, when somebody can tell (the Steam Deck's window can). lim: the number on the limiter; it may be an old one, so a new number only means: look again. The browser there goes on believing in 90 after the Deck's limiter has turned the screen down to 60.
  told(hz, lim = 0) { if (hz === this.panel && lim === this.lim) return; this.panel = hz > 20 && hz < 400 ? hz : 0; this.lim = lim; this.ask(); }
  // Look again how the screen beats, and whether something outside the game holds the pictures back. Where the screen's own number is known and no limiter stands below it, there is nothing to look for.
  ask() { this.hear = this.tick ? 0 : HEAR; this.try = (this.panel ? this.lim > 9 && this.lim < this.panel * 0.97 : this.probe) ? TRY : 0; this.calm = 3e3; this.rare = 12e3; this.cap = 0; this.again = 1e12; this.slip = SLIP; this.vain = 0; this.tied = 0; this.held = 4e3; this.back(); }
  // Play goes on after a page. What is known of the screen stays known, so the first picture is as even as the last; only a look that was cut short starts over.
  back() { this.next = this.prev = this.beat = this.poor = 0; this.gaps = []; this.full = []; this.clean = 0; if (this.hear) this.hear = HEAR; if (this.try) this.try = TRY; }
  // Is the look over? Until then slow pictures say nothing about the device.
  get sure() { return !this.hear && !this.try && !(this.panel && !this.cap && this.again < 1e12 && this.calm < 50e3); }
  // How many pictures a second there are places for.
  get real() { const b = this.tick ? 1000 / this.tick : 0, r = Math.min(this.panel || 1e3, this.cap || 1e3); return r < b * 0.97 ? r : b; }
  // The refreshes of the last moment: their usual gap, and how many really arrive.
  heard() { const q = this.gaps.slice().sort((a, b) => a - b), m = q.reduce((a, b) => a + b, 0) / q.length; this.gaps = []; return [at(q, 0.3), 1000 / m]; }
  // Fewer pictures come through than the screen and the game could show: a limiter outside. L: how many came through in the first and in the second half of a look, busy: ms the game itself needs for one.
  // A page that is busy for a second looks much the same, so: where the Deck tells its limit only that number counts; elsewhere both halves must agree, the game itself must have been quick, and it looks again later.
  // known: does the graphics chip tell its time? Where it doesn't, a slow chip looks like a limiter, so only a limit that fits the game's own is believed.
  outside(L, busy, known = true, limit = 60) { const [p, q] = L, k = near((p + q) / 2); if (this.panel) return Math.abs(q / this.lim - 1) < 0.04 ? this.lim : 0; if (!(p > 9 && q > 9) || Math.abs(p / q - 1) > 0.04) return 0; if (!k || Math.abs(q / k - 1) > 0.03 || (!known && k > limit * 1.1)) return 0; return q < 930 / this.tick && q < 970 / (busy * 1.06 || 1) ? k : 0; }
  // Three finished pictures may be waiting for the screen, and each makes the controls 17 ms later. Two are left out: one still waits, so nobody sees a gap. The game's clock catches up over the next pictures instead of jumping.
  drain(t) { this.next = t + 2200 / this.real; this.full = []; this.clean = this.dry = t; this.skip = true; return false; }
  // t: time of this refresh, in ms. busy: ms the game itself needs for one, on the processor or the graphics chip. True when a new picture is wanted.
  // Something outside (the Deck's limiter) can only be noticed while every refresh is drawn: leave some out and it has nothing to hold back. A game that then drew every second of 90 believed ones
  // gave 45 pictures to a screen doing 60, which is as uneven as it gets. So, where nobody tells, it listens for a moment, then draws every refresh for a moment, and looks how many come through.
  wants(t, limit, { draws = true, busy = 0, known = true } = {}) {
    if (!draws) { this.back(); if (t - this.last < 1000 / limit - 3) return false; this.last = t; return true; }
    const gap = this.prev ? t - this.prev : 0, yes = () => { this.last = t; return true; }; this.prev = t; if (gap > 2 && gap < 100) this.gaps.push(gap);
    if (this.hear > 0) { if (--this.hear === 0) { this.tick = this.heard()[0] || 1000 / 60; this.mean = this.tick / 1000; this.top = Math.max(this.top, near(1000 / this.tick)); } return this.hear & 1 && gap < 40 ? false : yes(); }
    if (this.try > 0) {
      if (--this.try === TRY - 14) { this.gaps = []; this.busy = 0; } else if (this.try === (TRY - 14) >> 1) this.half = this.heard()[1]; if (this.try < TRY - 14) this.busy = Math.max(this.busy, Math.min(busy, 200));
      if (this.try === 0) { const got = this.heard()[1]; this.rate = got; this.cap = this.outside([this.half, got], this.busy, known, limit); this.again = this.panel && this.cap ? 1e12 : this.cap ? t + this.rare : got < 930 / this.tick ? t + this.calm : 1e12; if (this.cap) this.rare = Math.min(this.rare * 2, 240e3); else this.calm = Math.min(this.calm * 2.7, 240e3); if (this.real < 990 / this.tick) return this.drain(t); } return yes();
    }
    const ms = this.tick, real = this.real, own = Math.abs((real * ms) / 1000 - 1) < 0.03; this.n = evenly(real, limit) + (t < this.soft ? 1 : 0); const k = this.n / real; if (k !== this.beat) { this.beat = k; this.mean = k; this.owed = 0; this.few = []; }
    if (this.gaps.length >= N) {
      const [q, got] = this.heard(); this.rate = got; // slower refreshes only count as another screen where they would otherwise be left out; else it may as well be a slow device
      if (q < ms * 0.9 || (own && this.n > 1 && q > ms * 1.15 && q < (this.n - 0.4) * ms && busy < ms * 0.7 && !(this.again < 1e12 && !this.cap))) { this.tick = q; this.top = Math.max(this.top, near(1000 / q)); return yes(); }
      if (own && this.n === 1 && real > 110 && got < real * 0.88) { if (++this.poor > 9) { this.poor = 0; this.soft = t + this.rest; this.rest = Math.min(this.rest * 2, 240e3); } } else this.poor = 0; // 120 were asked for and 80 come, some long and some short: an even 60 looks far better, and later it tries again
    }
    if (t > this.again && (this.panel ? !this.cap : this.cap || this.n > 1)) { this.try = TRY; this.gaps = []; return yes(); } // was it really a limiter, or only a busy moment?
    if (own) return this.n > 1 && t - this.last < (this.n - 0.4) * ms ? false : yes();
    // The screen shows fewer than the browser believes: pictures at the screen's own beat, each on the nearest refresh. So the row of finished pictures that wait for the screen stays short; a long row is what makes the controls feel late.
    const F = this.full, b = 1000 / real, avg = () => F.reduce((x, y) => x + y, 0) / F.length, P = b * this.n * (1 + this.slip); if (gap && gap < 100) { F.push(gap); if (F.length > HALT) F.shift(); }
    // Every refresh now comes at the screen's beat and no longer at the browser's own: the row is full, the browser waits for a place in it. The number told is a whole one, 60 for a screen that does 59.9, so this happens; how soon it happens says how much slower the pictures must come.
    if (this.tied) { if (this.n === 1 && F.length === HALT && t > this.tied && avg() > b * 0.93) { this.tied = 0; this.vain = 1; return this.drain(t); } if (this.n === 1 && (F.length < HALT || avg() > b * 0.93)) return yes(); this.tied = 0; }
    if (this.n === 1 && F.length === HALT && busy < b * 0.8 && t - (this.dry || 0) > 1000) { const m = avg(); if (m > ms * 1.06 && m > b * 0.95 && m < b * 1.12) return this.halt(t, b); }
    if (this.slip > SLIP && t - (this.dry || 0) > 9e4) { this.slip = Math.max(SLIP, this.slip * 0.8); this.dry = t; }
    if (!this.next || t - this.next > P * 0.6) { if (this.next) this.clean = 0; this.next = t; } if (t < this.next - ms / 2) return false; // too late for its place: go on from here. Catching up would only fill the row
    this.next += P; return yes();
  }
  // The row is full: empty it. If that changes nothing twice in a row, there was no row: something holds the refreshes themselves back, and then every one of them is wanted. It may also have been a slow moment, so it is tried again, more and more rarely.
  halt(t, b) { const since = this.dry ? t - this.dry : 1e9; if (since < 1600) { if (++this.vain > 1) { this.vain = 0; this.held = Math.min(this.held * 2, 240e3); this.tied = t + this.held; this.last = t; return true; } } else { this.vain = 0; if (this.clean && t - this.clean > 2500) this.slip = Math.min(0.01, this.slip + (2.2 * b) / (t - this.clean)); } return this.drain(t); }
  // How long a picture may take to be made, in seconds.
  want(limit) { return this.tick ? Math.max(1 / limit, this.n / this.real) : 1 / limit; }
  // The same, for judging the device. One that is too slow makes its own refreshes come late and looks like a slower screen; so the fastest this screen ever was is what counts, unless a limiter is known to be at work.
  goal(limit) { const r = this.cap || this.panel ? this.real : Math.max(this.real, this.top); return r ? Math.max(1 / limit, evenly(r, limit) / r) : 1 / limit; }
  // The clock reports 11, 22, 11, 22 ms while the pictures reach the eye evenly: whoever moves by those numbers jerks. This gives even steps that add up to the same time; a real hitch is passed on as it is.
  // owed: how far the game's clock is behind the real one. It may run ahead by half a picture, never more, or the world would race after a slow moment.
  even(real) {
    const R = this.few; R.push(real); if (R.length > 6) R.shift(); const p = R.length > 1 ? R[R.length - 2] : 0, m = this.mean;
    if (this.skip) { this.skip = false; if (m && real < m * 6) { this.owed += real - m; R.length = 0; return m; } }
    // Four pictures, or three pairs of them, all clearly longer or all clearly shorter: another beat. Follow at once, or the game would crawl or race. After a slow moment the old beat comes back with the first quick picture.
    const Q = R.slice(-4), T = R.length > 5 ? [R[0] + R[1], R[2] + R[3], R[4] + R[5]].map((x) => x / 2) : [], other = (L, n) => L.length === n && (Math.max(...L) < m * 0.86 || Math.min(...L) > m * 1.16), L = m ? (other(Q, 4) ? Q : other(T, 3) ? T : null) : null;
    if (L) { const w = this.was || m; this.mean = Math.min(0.1, L.reduce((x, y) => x + y, 0) / L.length); this.was = this.mean > w * 1.9 ? w : 0; }
    else if (m && real < m * DOWN) { if (this.was && real < this.was * 1.6) { this.mean = this.was; this.was = 0; } else if (p && p < m * DOWN) this.mean = (real + p) / 2; }
    if (!this.mean) this.mean = Math.min(real, 0.1); this.owed = Math.max(-this.mean, Math.min(this.mean * 3, this.owed)); if (real > this.mean * 2.6 || real > 0.1) return real;
    this.mean += (real - this.mean) * 0.04; const o = this.owed + real, c = o - this.mean, out = Math.max(real * 0.5, Math.min(o + real * 0.7, this.mean + Math.max(-this.mean * 0.15, Math.min(this.mean * 0.15, c * 0.06)))); this.owed = o - out; return out;
  }
  get hz() { return near(this.real) || Math.round(this.real); }
  // What a limit really gives on this screen.
  gives(limit) { return this.hz ? Math.min(this.hz, Math.round(this.hz / evenly(this.hz, limit))) : limit; }
}
// How sharp the picture may be. Fewer lines only when the graphics chip is what makes pictures late.
// Pictures also come late when the Deck's limiter or the phone holds them back, and then fewer lines cost sharpness and win nothing.
export class Sharp {
  constructor() { this.reset(); }
  reset() { this.slow = this.fine = 0; this.cap = 0; this.trial = null; this.ceil = 1e9; this.until = 0; this.fails = 0; }
  // gaps: seconds between the pictures of the last moment; chip: ms the graphics chip needs for one, 0 when the device doesn't tell. Gives the new number of lines.
  // full: the lines this quality level promises; top: what may be tried above that when the chip has room.
  look({ gaps, chip, want, px, min, top, full = top, work = 0, now, step = 20 }) {
    // Two gaps are taken together: with a limiter outside the clock says short, long, short, long while the pictures come evenly.
    const g = gaps.map((x, i) => (x + gaps[i ? i - 1 : 1]) / 2).sort((a, b) => a - b), mid = at(g, 0.5), hi = at(g, 0.85), mean = (gaps.reduce((a, b) => a + b, 0) - Math.max(...gaps)) / (gaps.length - 1), to = (n) => Math.max(min, Math.min(top, Math.round(n / step) * step)); this.mid = mean;
    if (this.cap && mean < this.cap * 0.88) this.cap = 0; const W = Math.max(want, this.cap), late = mean > W * (chip ? 1.1 : 1.04) || mid > W * 1.13 || hi > W * 1.6;
    if (!chip && work > want * 700) { this.slow = this.fine = 0; return px; } // the processor is what is slow, and fewer lines don't help it
    if (this.trial) { const T = this.trial; if (T.skip) { T.skip--; return px; } this.trial = null; if (mean > Math.max(T.mean * 0.94, W * 1.02)) { this.cap = mean; this.slow = this.fine = 0; return T.px; } } // fewer lines did not help: they come back, and this is as fast as it gets here
    // Even one picture in thirty that comes too late is seen, so with a chip that says it is at its end two in a hundred are enough.
    const heavy = chip ? chip > want * 850 : late; if ((late && heavy) || (chip > want * 930 && mean > W * 1.02)) { this.slow++; this.fine = 0; } else if (!late || chip < want * 600) { this.fine++; this.slow = 0; } else this.slow = 0;
    if (this.slow >= 2 && px > min) { this.slow = 0; const n = to(px * (chip && mean > want * 1.6 ? 0.72 : 0.86)); if (n === px) return px; this.ceil = px; this.fails++; this.until = now + Math.min(24e4, 2e4 * 2 ** this.fails); if (!chip) this.trial = { px, mean, skip: 1 }; return n; }
    // More lines only when the chip has room for them. A chip that slows itself down to save power always looks busy, so what the level promises is tried again after a minute all the same.
    if (this.fine >= 8 && px < top) { const long = this.fine >= 75; if (long || this.fine % 8 === 0) { const n = to(px * 1.12); if ((n < this.ceil * 0.95 || now > this.until) && (!chip || chip * (n / px) ** 2 < want * 780 || (n <= full && long))) { this.fine = 0; return n; } if (long) this.fine = 0; } }
    return px;
  }
}
