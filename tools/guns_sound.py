# The six guns and their handling: real recordings from the Free Firearm Sound Library (CC0, by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney),
# each with its own touch of ring-people power on top. usage: python guns_sound.py RECORDINGS OUT   RECORDINGS holds the wavs from "Master Tracks" of github.com/buddingmonkey/FreeFirearmsSFXLibrary
import sys; from ear import *; from ear import f as flt
SRC, OUT = sys.argv[1], sys.argv[2]; memo = {}
def load(k):
    if k not in memo: memo[k] = flt(np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{SRC}/{k}.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout, np.float32).reshape(-1, 2).astype(float), 28, 'high')
    return memo[k]
with ThreadPoolExecutor(4) as ex: list(ex.map(load, 'D_31 D_32 D_27 D_29 D_5 D_4 D_13 D_16 D_20 D_6 X_39 X_41 X_38 X_40 X_17 A_41 A_42 A_35 A_36 O_19 O_21 O_18 O_20 O_3 O_4 O_5 W_27 W_29 W_26 W_28 C_25 C_28 C_39 U_15'.split()))
def onsets(k, gap=.5, th=.3):
    m = abs(load(k)).max(1); n = 96; e = m[:len(m) // n * n].reshape(-1, n).max(1); out = []; last = -1e9
    for i in np.where(e > e.max() * th)[0]:
        if (i - last) * n > gap * SR: out.append(i * n + int(np.argmax(m[i * n:i * n + n] > e.max() * th)))
        last = i
    return out
def cut(k, n=0, d=.5, pre=.0012, rate=1, gap=.5, th=.3):
    x = load(k); L = onsets(k, gap, th); i = L[n % len(L)]; a = max(0, i - int(pre * SR)); y = x[a:a + int(d * rate * SR) + 2].copy(); y /= abs(y).max(0) + 1e-9
    if rate != 1: t = np.arange(int(d * SR)) * rate; y = np.stack([np.interp(t, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1)
    y = y[:int(d * SR)]; return np.pad(y, ((0, int(d * SR) - len(y)), (0, 0)))
def squeeze(x, ratio, top=30, rel=.014):  # a microphone hears a spike and then almost nothing; ears hear the gas, the steel and the room as well
    m = abs(x).max(1); n = 48; e = m[:len(m) // n * n].reshape(-1, n).max(1); g = 0; k = np.exp(-n / (rel * SR)); q = np.zeros(len(e))
    for i in range(len(e)): g = max(e[i], g * k); q[i] = g
    e = np.interp(np.arange(len(m)), np.arange(len(q)) * n + n / 2, q); return x * np.minimum(10 ** (top / 20), np.maximum(e, 1e-6) ** (1 / ratio - 1))[:, None]
def fade(x, a, b): t = np.arange(len(x)) / SR; return x * np.clip((b - t) / (b - a), 0, 1)[:, None] ** 1.5
def low(d, f0, drop, r): t = T(d); return st(np.sin(2 * np.pi * (f0 * t + drop * .018 * (1 - np.exp(-t / .018)))) * np.minimum(1, t / .0012) * np.exp(-t / r))
EDGE = (120, 500, 2000, 5000)
def balance(x, want=(.14, .31, .31, .17, .07)):
    n = int(.12 * SR); Hz = np.fft.rfftfreq(n, 1 / SR); mask = [(Hz >= a) & (Hz < b) for a, b in zip((0, *EDGE), (*EDGE, 1e9))]
    for _ in range(10):
        F = (abs(np.fft.rfft(x[:n], axis=0)) ** 2).sum(1); have = np.array([F[m].sum() for m in mask]); g = np.clip((np.array(want) / (have / have.sum() + 1e-9)) ** .3, .5, 2); y = 0; rest = x
        for hz, k in zip(EDGE, g): part = flt(rest, hz, 'low', 2); y = y + part * k; rest = rest - part
        x = y + rest * g[-1]; x = x / abs(x).max()
    return x
def bang(near, behind, d, weight, ratio=2.7, tone=.8, rate=1): y = np.zeros((int(d * SR), 2)); put(y, squeeze(cut(*behind, d, rate=rate), ratio)); put(y, squeeze(cut(*near, d, rate=rate), ratio), 0, tone); put(y, low(.3, *weight[:3]), .0004, weight[3]); return balance(y)
# The power inside the guns: a short falling voltage under the bang and a warm breath after it.
def power(d, a, b, r, dirt=.5, wide=.12): t = T(d); s = sweep(d, a, b, 9) + dirt * np.sign(sweep(d, a * .5, b * .5, 9)) * .4; y = flt(s, 2600) * np.minimum(1, t / .002) * np.exp(-t / r); return np.stack([y, np.roll(y, int(.0004 * SR))], 1)
def gun(name, y, p, g, a, b, soft=2.2, peak=.95): z = y.copy(); put(z, p, .001, g); save(name, fade(z, a, b), peak, 104, soft)
for i in range(3):
    j = i % 2
    gun('tern', bang(((('D_31', 'D_32')[j]), i), (('D_27', 'D_29')[j], i), .5, (56, 90, .03, .54)), power(.3, 1500, 170, .035), .34, .07, .24)
    gun('magpie', bang(((('X_39', 'X_41')[j]), i), (('X_38', 'X_40')[j], i), .4, (76, 80, .017, .42), rate=1.12), power(.2, 2100, 320, .022, .3), .30, .045, .16)
    gun('bittern', bang(((('A_41', 'A_42')[j]), i), (('A_35', 'A_36')[j], i), .8, (50, 100, .045, .72), rate=.86), power(.5, 900, 80, .085, .8), .50, .14, .52, 2.8)
    gun('grebe', bang(((('O_19', 'O_21')[j]), i), (('O_18', 'O_20')[j], i), .85, (44, 95, .05, .76), rate=.94), power(.5, 620, 60, .10, 1), .42, .14, .55, 3)
    gun('heron', bang(((('W_27', 'W_29')[j]), i), (('W_26', 'W_28')[j], i), 1.1, (42, 110, .055, .74), tone=.95), power(.9, 2300, 90, .13, .4), .48, .2, .8, 2.6)
    e = bang(((('C_25', 'C_28')[j]), i), (('C_39', 'U_15')[j], i), .55, (52, 95, .033, .6)); t = T(.4); ring = np.sin(2 * np.pi * 311 * t) + .6 * np.sin(2 * np.pi * 466 * t) + .3 * np.sin(2 * np.pi * 622 * t); gun('echo', e, st(ring * np.exp(-t / .07)) * .5 + power(.4, 1200, 150, .04), .42, .08, .32)
    # The ghost pays the shot back: the same bang, breathed in instead of out, then a soft knock.
    b = flt(e[:int(.16 * SR)][::-1], 1500); z = np.zeros((int(.45 * SR), 2)); put(z, b, 0, .55); put(z, flt(e, 1900)[:int(.28 * SR)], .15, .8); put(z, st(ring * np.exp(-t / .09)), .15, .3); save('ghost', fade(z, .25, .45), .8, 72, 1.6)
def steel(k, n, d=.12, hz=700): return fade(squeeze(flt(cut(k, n, d, .002, gap=.35), hz, 'high'), 1.7), d * .5, d)
def handle(name, k, n, d, at, peak, th=.5, hum=None):  # at: when the loudest knock comes, so that it falls together with the hands
    x = load(k); L = onsets(k, .4, th); i = L[n % len(L)]; a = i - int(at * SR); y = np.pad(x[max(0, a):a + int(d * SR)], ((max(0, -a), 0), (0, 0))); y = y / (abs(y).max(0) + 1e-9); y = squeeze(y, 1.6, 18); y = flt(y * np.clip(T(d)[:len(y)] / .01, 0, 1)[:, None], 90, 'high')
    if hum: t = T(d); put(y, st(np.sin(2 * np.pi * np.cumsum(np.linspace(hum[0], hum[1], len(t))) / SR) * np.exp(-np.maximum(0, t - at) / .06) * (t > at)), 0, hum[2])
    y = .55 * y + .45 * flt(y, 2200); y = flt(y, 5200, 'low', 1); save(name, fade(y, d * .6, d), peak, 64)
for h in [('magout', 'D_5', 0, .34, .035, .6), ('magin', 'D_4', 0, .34, .1, .8), ('bolt', 'D_13', 0, .3, .055, .85), ('slide', 'X_17', 0, .28, .04, .75), ('dry', 'D_16', 0, .14, .002, .5), ('pump', 'O_4', 0, .28, .07, .8), ('pump', 'O_4', 1, .28, .07, .8), ('pump2', 'O_5', 0, .3, .065, .85), *[('shell', 'O_3', i, .28, .1, .6) for i in range(3)], ('swap', 'D_20', 0, .12, .004, .5)]: handle(*h)
handle('ready', 'D_20', 0, .22, .01, .5, hum=(180, 360, .5)); report(); pack(OUT)
