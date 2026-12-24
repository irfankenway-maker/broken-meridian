# Helpers for making sounds: filters, envelopes, glass, air, and packing everything as small Opus files in one bin.
import numpy as np, json, subprocess
from scipy.signal import butter, sosfilt, fftconvolve
from concurrent.futures import ThreadPoolExecutor
SR = 48000; R = np.random.default_rng(5); bank = {}
T = lambda d: np.arange(int(d * SR)) / SR
def f(x, hz, kind='low', o=2): return sosfilt(butter(o, hz, kind, fs=SR, output='sos'), x, axis=0)
def st(x): return x if x.ndim == 2 else np.stack([x, x], 1)
def put(y, x, at=0, g=1, pan=0):
    i = int(at * SR); x = x[:max(0, len(y) - i)]
    if len(x) == 0: return y
    if y.ndim == 2: x = st(x) * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    y[i:i + len(x)] += x * g; return y
def env(d, a=.004, r=None, hold=0): t = T(d); return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a - hold) / (r or d / 4))
def noise(d): return R.standard_normal(int(d * SR))
def sweep(d, a, b, k=3): t = T(d) / d; hz = b + (a - b) * np.exp(-k * t); return np.sin(2 * np.pi * np.cumsum(hz) / SR)
# One piece of glass: a few notes that do not belong together and die at once, so that nothing rings on.
def shard(size=1., d=.16, hard=1.):
    t = T(d); base = R.uniform(900, 1500) / size ** .8; y = np.zeros(len(t))
    for m, g in ((1, 1), (R.uniform(1.4, 1.7), .7), (R.uniform(2.1, 2.7), .42), (R.uniform(3.1, 3.6), .2)): y += np.sin(2 * np.pi * base * m * t + R.uniform(0, 6)) * g * np.exp(-t / (R.uniform(.010, .030) * size ** .6))
    k = noise(d) * np.exp(-t / .0018); return y * .55 + f(k, (1200, 6500), 'band') * hard
def glass(d, n, size=(.5, 1.6), spread=.05, tail=.25, wide=.8):
    y = np.zeros((int(d * SR), 2))
    for _ in range(n): s = R.uniform(*size); put(y, shard(s), min(d - .02, abs(R.exponential(spread) if R.random() < .7 else R.uniform(0, tail))), R.uniform(.25, 1) * s ** .5, R.uniform(-wide, wide))
    return y
def thump(d=.3, a=120, b=44, r=.09): return sweep(d, a, b, 7) * np.minimum(1, T(d) / .0015) * np.exp(-T(d) / r)
def air(d, lo, hi, a, r, hold=0): return f(noise(d), (lo, hi), 'band') * env(d, a, r, hold)
def move(x, path):  # a filter whose top moves: path gives Hz over 0..1
    n = 960; out = np.zeros(len(x) + n); w = np.hanning(n * 2 + 1)[:-1]; hop = n
    for i in range(0, len(x), hop):
        a = max(0, i - n); seg = x[a:i + n]; hz = float(np.clip(path(i / len(x)), 60, 18000)); z = f(np.pad(seg, (400, 0)), hz, 'low', 2)[400:]; k = w[n - (i - a):][:len(z)]; out[a:a + len(z)] += z * k
    return out[:len(x)]
def hall(x, d=1.6, bright=3800, g=.35, pre=.012):
    t = T(d); ir = np.stack([f(R.standard_normal(len(t)), bright) for _ in (0, 1)], 1) * np.exp(-t / (d / 5))[:, None]; ir[:, :] /= np.sqrt((ir ** 2).sum(0)); x = st(x); y = np.pad(x, ((0, int((d + pre) * SR)), (0, 0))); w = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1); i = int(pre * SR); n = min(len(w), len(y) - i); y[i:i + n] += w[:n] * g; return y
def save(name, y, peak=.9, br=64, soft=1., keep=False):  # everything above 9 kHz is softened: nothing may hurt
    y = st(np.asarray(y, float)); y = y - .45 * f(y, 7000, 'high', 1); y = y / (abs(y).max() + 1e-9); y = np.tanh(y * soft) / np.tanh(soft) if soft > 1 else y
    if not keep: n = min(480, len(y)); y[-n:] *= np.linspace(1, 0, n)[:, None]
    bank.setdefault(name, []).append(((y * peak).astype(np.float32), br))
def enc(a): y, br = a; return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', f'{br}k', '-f', 'ogg', '-'], input=y.tobytes(), stdout=subprocess.PIPE, check=True).stdout
def pack(out):  # name -> [[start, length, seconds], ...]
    L = [(k, a) for k, v in sorted(bank.items()) for a in v]; idx, data = {}, bytearray()
    with ThreadPoolExecutor(4) as ex:
        for (k, a), b in zip(L, ex.map(enc, [a for _, a in L])): idx.setdefault(k, []).append([len(data), len(b), round(len(a[0]) / SR, 4)]); data += b
    open(out + '.bin', 'wb').write(data); json.dump(idx, open(out + '.json', 'w'), separators=(',', ':')); print(out, len(L), 'sounds', len(data) // 1024, 'KB')
def report():  # what ears would mind: how bright, and the longest clear note above 2.5 kHz
    for k, v in sorted(bank.items()):
        y = v[0][0].mean(1); F = abs(np.fft.rfft(y)) ** 2; hz = np.fft.rfftfreq(len(y), 1 / SR); c = (F * hz).sum() / F.sum(); n = 2048; ring = 0
        for i in range(0, max(1, len(y) - n), n // 2):
            w = y[i:i + n]
            if len(w) < n or abs(w).max() < .05: continue
            q = abs(np.fft.rfft(w * np.hanning(n))); h = q[int(2500 * n / SR):]; ring += (h.max() > 12 * np.median(h) + 1e-9) and (h.max() > .5 * q.max())
        print(f'{k:10s} x{len(v)} {len(y) / SR:5.2f}s centre {c:6.0f} Hz  clear high note {ring * n / 2 / SR * 1000:4.0f} ms')
