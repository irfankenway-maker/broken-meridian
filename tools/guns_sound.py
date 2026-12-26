# All guns and their handling: real recordings from the Free Firearm Sound Library (CC0, by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney),
# each with its own touch of ring-people power on top. usage: python guns_sound.py RECORDINGS OUT   RECORDINGS holds the wavs from "Master Tracks" of github.com/buddingmonkey/FreeFirearmsSFXLibrary
import sys; from ear import *; from ear import f as flt
SRC, OUT = sys.argv[1], sys.argv[2]; memo = {}
def load(k):
    if k not in memo: memo[k] = flt(np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{SRC}/{k}.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout, np.float32).reshape(-1, 2).astype(float), 28, 'high')
    return memo[k]
with ThreadPoolExecutor(4) as ex: list(ex.map(load, 'D_31 D_32 D_27 D_29 D_5 D_4 D_13 D_16 D_20 D_6 X_39 X_41 X_38 X_40 X_17 A_41 A_42 A_35 A_36 O_19 O_21 O_18 O_20 O_3 O_4 O_5 W_27 W_29 W_26 W_28 C_25 C_28 C_39 C_42 U_12 U_13 U_14 U_15 B_17 B_18 B_23 B_24 E_20 E_22 E_23 E_25 G_25 G_26 G_31 G_32 H_18 H_19 H_20 H_21 M_19 M_20 M_21 M_22 N_27 N_28 N_29 N_30 P_24 P_25 P_30 P_31'.split()))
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
# The blow you feel in your chest: a drum that falls from a to b Hz, driven hard, so that a phone's small speaker still plays its overtones.
def blow(d, a, b, r, drive=2.5): t = T(d); x = np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t / .016)) / SR) * np.minimum(1, t / .0008) * np.exp(-t / r) * np.clip((d - t) / .03, 0, 1); return st(flt(np.tanh(x * drive) / np.tanh(drive), 1500))
# Adds x so that it holds `share` as much energy as y already has in its first tenth of a second.
def under(y, x, at, share): n = int(.12 * SR); return put(y, x, at, np.sqrt(share * (y[:n] ** 2).sum() / (x[:n] ** 2).sum()))
# The air that rolls away after a big shot.
def roll(d, r, hz=(70, 420)): t = T(d); x = np.stack([flt(noise(d), hz, 'band') for _ in (0, 1)], 1); return x / abs(x).max() * (np.minimum(1, t / .02) * np.exp(-t / r))[:, None]
# weight: the low note under it. chest: (share, from Hz, to Hz, how long). air: (share, how long). want: how much low, body, middle, edge and air the first tenth of a second has.
def bang(near, behind, d, weight, ratio=2.7, tone=.8, rate=1, chest=None, air=None, want=(.15, .32, .30, .16, .07)):
    y = np.zeros((int(d * SR), 2)); put(y, squeeze(cut(*behind, d, rate=rate), ratio)); put(y, squeeze(cut(*near, d, rate=rate), ratio), 0, tone); put(y, low(.3, *weight[:3]), .0004, weight[3]); y = balance(y, want)
    if chest: under(y, blow(min(d, .4), *chest[1:]), 0, chest[0])
    if air: under(y, roll(d, air[1]), .012, air[0])
    return y
# The power inside the guns: a short falling voltage under the bang and a warm breath after it.
def power(d, a, b, r, dirt=.5, wide=.12): t = T(d); s = sweep(d, a, b, 9) + dirt * np.sign(sweep(d, a * .5, b * .5, 9)) * .4; y = flt(s, 2600) * np.minimum(1, t / .002) * np.exp(-t / r); return np.stack([y, np.roll(y, int(.0004 * SR))], 1)
# The first hundredths of a second stand well above the rest: that is what makes a shot hit instead of hiss. What rolls on after it is dull, so that nothing rings.
def gun(name, y, p, g, a, b, soft=2.2, peak=.98, hit=.75): z = y.copy(); under(z, p, .001, g); z = z / abs(z).max(); z = np.tanh(z * soft) / np.tanh(soft); t = T(len(z) / SR)[:len(z)]; z = z * (1 + hit * np.exp(-np.maximum(0, t - .012) / .022))[:, None]; w = np.clip((t - .05) / .08, 0, 1)[:, None]; z = z * (1 - w) + flt(z, 1700) * w; save(name, fade(z, a, b), peak, 112)
BIG = (.27, .34, .24, .10, .05); MID = (.22, .33, .27, .12, .06)
for i in range(3):
    j = i % 2
    gun('tern', bang(((('D_31', 'D_32')[j]), i), (('D_27', 'D_29')[j], i), .62, (50, 90, .040, .74), chest=(.62, 290, 74, .060, 2.8), air=(.18, .15), want=MID), power(.3, 1300, 140, .038), .15, .11, .46, 6, hit=.9)
    gun('magpie', bang(((('X_39', 'X_41')[j]), i), (('X_38', 'X_40')[j], i), .48, (62, 85, .024, .62), rate=.98, chest=(.55, 310, 84, .042, 2.8), air=(.12, .09), want=MID), power(.2, 1600, 220, .024, .3), .13, .070, .30, 5, hit=.9)
    gun('bittern', bang(((('A_41', 'A_42')[j]), i), (('A_35', 'A_36')[j], i), 1.2, (44, 100, .060, .90), rate=.78, chest=(.85, 310, 48, .13, 3.4), air=(.32, .32), want=BIG), power(.5, 900, 70, .085, .8), .16, .24, 1.1, 6, hit=1)
    gun('grebe', bang(((('O_19', 'O_21')[j]), i), (('O_18', 'O_20')[j], i), 1.3, (38, 95, .068, .95), rate=.82, chest=(.95, 270, 42, .16, 3.6), air=(.40, .36), want=BIG), power(.5, 620, 55, .10, 1), .16, .26, 1.2, 8, hit=1)
    gun('heron', bang(((('W_27', 'W_29')[j]), i), (('W_26', 'W_28')[j], i), 1.6, (37, 110, .075, .92), rate=.92, tone=.95, chest=(.80, 330, 44, .15, 3.2), air=(.40, .46), want=BIG), power(.9, 2100, 80, .13, .4), .22, .30, 1.3, 13, hit=1)
    e = bang(((('C_25', 'C_28')[j]), i), (('C_39', 'U_15')[j], i), .65, (47, 95, .042, .78), chest=(.62, 290, 70, .070, 2.8), air=(.18, .16), want=MID); t = T(.4); ring = np.sin(2 * np.pi * 311 * t) + .6 * np.sin(2 * np.pi * 466 * t) + .3 * np.sin(2 * np.pi * 622 * t); gun('echo', e, st(flt(ring, 900) * np.exp(-t / .06)) * .4 + power(.4, 1200, 150, .04), .22, .11, .40, 6)
    # The ghost pays the shot back: the same bang, breathed in instead of out, then a soft knock.
    b = flt(e[:int(.16 * SR)][::-1], 1500); z = np.zeros((int(.45 * SR), 2)); put(z, b, 0, .55); put(z, flt(e, 1900)[:int(.28 * SR)], .15, .8); put(z, st(ring * np.exp(-t / .09)), .15, .3); save('ghost', fade(z, .25, .45), .8, 72, 1.6)
# --- The twelve of version 0.7.0. near: beside the barrel, behind: from the shooter's back. Two takes of each, in turns.
def pair(near, behind): return lambda i: ((near[i % 2], i), (behind[i % 2], i))
SW, RV, WR, FI, CO, TW, SH, RO = pair(('U_12', 'U_14'), ('U_13', 'U_15')), pair(('M_19', 'M_21'), ('M_20', 'M_22')), pair(('E_22', 'E_25'), ('E_20', 'E_23')), pair(('P_24', 'P_30'), ('P_25', 'P_31')), pair(('G_25', 'G_31'), ('G_26', 'G_32')), pair(('B_23', 'B_24'), ('B_17', 'B_18')), pair(('H_19', 'H_21'), ('H_18', 'H_20')), pair(('N_28', 'N_30'), ('N_27', 'N_29'))
# A laser is a blow of air and current, not a whistle: it falls from high to low in a few hundredths of a second, with a real bang far under it.
def ray(d, a, b, r, dirt, fall=34, top=3000): t = T(d); hz = b + (a - b) * np.exp(-t * fall); p = 2 * np.pi * np.cumsum(hz) / SR; x = np.sin(p + 1.6 * np.sin(p * .5) * np.exp(-t / .03)) + dirt * np.sign(np.sin(p * .5)) * .5; x = np.tanh(1.8 * flt(x, top)) * np.minimum(1, t / .0012) * np.exp(-t / r); return np.stack([x, np.roll(x, int(.0005 * SR))], 1)
def laser(name, d, src, rate, a, b, r, dirt, weight, chest, airs, want, ends, share=.8, fall=34):
    y = np.zeros((int(d * SR), 2)); n, k = src; put(y, flt(squeeze(cut(*k, d, rate=rate), 2.6), 900), 0, .9); put(y, flt(squeeze(cut(*n, d, rate=rate), 2.2), 1500), 0, .5); put(y, st(flt(noise(.03), (900, 4200), 'band') * np.exp(-T(.03) / .004)), 0, .16); put(y, low(.3, *weight[:3]), .0004, weight[3]); y = balance(y, want); under(y, blow(min(d, .4), *chest[1:]), 0, chest[0]); under(y, ray(d, a, b, r, dirt, fall), 0, share); under(y, roll(d, airs[1], (90, 700)), .015, airs[0]); gun(name, y, power(.3, a * .7, b, r * .8, dirt), .10, *ends, 4, hit=.7)
for i in range(3):
    gun('swift', bang(*SW(i), .52, (58, 88, .030, .62), rate=1.06, chest=(.50, 320, 88, .044, 2.6), air=(.14, .11), want=MID), power(.2, 1800, 260, .022, .3), .11, .080, .34, 5, hit=.9)
    gun('raven', bang(*RV(i), 1.2, (40, 105, .066, .92), rate=.86, chest=(.90, 300, 46, .13, 3.4), air=(.36, .34), want=BIG), power(.5, 700, 70, .08, .7), .15, .24, 1.1, 7, hit=1)
    gun('wren', bang(*WR(i), .55, (54, 92, .034, .70), rate=1.04, chest=(.60, 310, 80, .050, 2.8), air=(.16, .13), want=MID), power(.25, 1500, 200, .028, .4), .13, .090, .38, 6, hit=.95)
    gun('finch', bang(*FI(i), .40, (72, 80, .020, .54), rate=1.10, chest=(.46, 330, 100, .032, 2.4), air=(.09, .07), want=MID), power(.18, 2000, 320, .018, .2), .10, .055, .23, 5, hit=.85)
    gun('coot', bang(*CO(i), .52, (50, 84, .034, .74), rate=.84, chest=(.68, 280, 68, .056, 3), air=(.16, .13), want=BIG), power(.2, 1100, 160, .03, .5), .12, .085, .36, 5, hit=.9)
    gun('twins', bang(*TW(i), .46, (60, 90, .028, .66), rate=1.08, chest=(.58, 320, 82, .042, 2.8), air=(.12, .09), want=MID), power(.3, 2300, 240, .040, .4), .26, .075, .30, 6, hit=.9)
    # Two barrels, one after the other, faster than an ear can count.
    e = bang(*SH(i), 1.5, (34, 95, .085, 1.05), rate=.74, chest=(1.1, 260, 38, .19, 3.8), air=(.5, .44), want=BIG); put(e, bang(*SH(i + 1), 1.3, (40, 95, .06, .9), rate=.80, chest=(.7, 270, 46, .12, 3.4), air=(.3, .3), want=BIG), .021, .8); gun('shrike', e, power(.5, 420, 50, .13, 1), .14, .30, 1.45, 9, hit=1)
    gun('rook', bang(*RO(i), .72, (44, 92, .050, .88), rate=.92, chest=(.85, 280, 54, .095, 3.4), air=(.22, .18), want=BIG), power(.3, 700, 80, .06, .9), .15, .14, .58, 7, hit=1)
    laser('kestrel', .50, ((('D_31', 'D_32')[i % 2], i), (('D_27', 'D_29')[i % 2], i)), .8, 1500, 120, .050, .5, (54, 90, .034, .8), (.62, 300, 76, .06, 2.8), (.16, .12), MID, (.10, .40))
    laser('dipper', .34, ((('X_39', 'X_41')[i % 2], i), (('X_38', 'X_40')[i % 2], i)), .95, 1900, 210, .030, .35, (70, 85, .022, .62), (.50, 320, 96, .038, 2.6), (.10, .07), MID, (.055, .24), .7, 46)
    laser('prime', .60, ((('W_27', 'W_29')[i % 2], i), (('W_26', 'W_28')[i % 2], i)), .8, 1150, 84, .070, .8, (46, 95, .044, .95), (.80, 290, 58, .085, 3.2), (.22, .18), BIG, (.13, .52), .9, 26)
    laser('ibis', .95, ((('O_19', 'O_21')[i % 2], i), (('O_18', 'O_20')[i % 2], i)), .8, 900, 58, .120, 1., (40, 95, .064, 1.), (.95, 270, 44, .15, 3.6), (.34, .30), BIG, (.20, .88), .9, 18)
# Air that rushes past: a band of noise that slides from a to b Hz.
def rush(d, a, b, up, r):
    t = T(d); x = np.stack([noise(d), noise(d)], 1); y = np.zeros_like(x); n = 10
    for i in range(n): hz = a * (b / a) ** (i / (n - 1)); w = np.clip(1 - abs(t / d * (n - 1) - i), 0, 1)[:, None]; y += flt(x, (hz * .7, hz * 1.5), 'band') * w
    return y / abs(y).max() * (np.minimum(1, t / up) * np.exp(-np.maximum(0, t - up) / r))[:, None]
for i in range(3):
    j = i % 2
    # The repeater: the rifle's bang, slower and with far more chest.
    gun('gannet', bang(((('D_31', 'D_32')[j]), i), (('W_26', 'W_28')[j], i), .55, (46, 95, .034, 1.0), rate=.78, chest=(.95, 300, 52, .075, 3), air=(.14, .10), want=BIG), power(.3, 1000, 110, .045), .16, .10, .40, 6, hit=.9)
    # Loud Goodbye: a shotgun in a barrel organ, and glass that falls after it.
    e = bang(((('O_19', 'O_21')[j]), i), (('O_18', 'O_20')[j], i), 1.2, (38, 90, .06, .82), rate=.76, chest=(.80, 260, 44, .15, 3.6), air=(.34, .30), want=BIG)
    for k in range(9): d = .10 + .05 * R.random(); t = T(d); hz = 700 + 1500 * R.random(); put(e, st(flt(noise(d), (hz * .8, hz * 1.3), 'band') * np.exp(-t / .018)), .10 + .045 * k + .03 * R.random(), .10, (R.random() - .5) * 1.2)
    gun('loud', e, power(.5, 480, 60, .12, 1), .18, .26, 1.05, 8, hit=.95)
for i in range(2):
    # Launchers: a hollow thump, a kick in the chest, and the round that leaves.
    e = bang((('O_19', 'O_21')[i], i), (('A_35', 'A_36')[i], i), 1.1, (40, 60, .07, .9), rate=.55, tone=.5, chest=(.9, 190, 42, .16, 3.2), air=(.2, .2), want=(.30, .38, .22, .07, .03)); put(e, rush(.8, 900, 260, .05, .22), .03, .34); gun('skua', e, power(.4, 300, 60, .10), .10, .4, 1.05, 5, hit=.7)
    e = bang((('O_19', 'O_21')[i], i), (('A_35', 'A_36')[i], i), 1.2, (42, 60, .07, .85), rate=.62, tone=.4, chest=(.8, 200, 46, .15, 3), air=(.2, .2), want=(.30, .40, .22, .06, .02)); put(e, rush(1.0, 300, 1100, .3, .25), .05, .30); t = T(.9); put(e, st((np.sin(2 * np.pi * 174.6 * t) + .6 * np.sin(2 * np.pi * 261.6 * t) + .4 * np.sin(2 * np.pi * 349.2 * t)) * np.minimum(1, t / .02) * np.exp(-t / .22)), .03, .10); gun('rain', e, power(.4, 260, 90, .12), .10, .45, 1.15, 5, hit=.6)
    # The burst: a crack, a mountain under it, and the cliffs that answer.
    e = bang((('W_27', 'W_29')[i], i), (('O_18', 'O_20')[i], i), 2.4, (34, 80, .10, 1.0), rate=.46, tone=.9, chest=(1.3, 210, 34, .30, 4), air=(.7, .62), want=(.34, .34, .20, .08, .04)); put(e, roll(2.3, .75, (45, 260)), .05, .5); [put(e, st(flt(noise(.05), (300, 1600), 'band') * np.exp(-T(.05) / .012)), .28 + .11 * k + .06 * R.random(), .10 * .86 ** k, (R.random() - .5) * 1.4) for k in range(10)]; gun('boom', e, power(.5, 220, 40, .2, 1), .14, 1.2, 2.35, 5, hit=.9)
    e = np.zeros((int(.42 * SR), 2)); put(e, rush(.40, 420, 1500, .30, .05), 0, .8); save('coming', fade(e, .36, .42), .55, 64)
    e = np.zeros((int(.40 * SR), 2)); put(e, rush(.30, 700, 1700, .06, .08), 0, .6); [put(e, st(flt(noise(.04), (900 + 300 * k, 1700 + 400 * k), 'band') * np.exp(-T(.04) / .010)), .02 + .035 * k, .22, (k % 2 - .5)) for k in range(5)]; save('goodbye', fade(e, .22, .38), .7, 64)
def steel(k, n, d=.12, hz=700): return fade(squeeze(flt(cut(k, n, d, .002, gap=.35), hz, 'high'), 1.7), d * .5, d)
def handle(name, k, n, d, at, peak, th=.5, hum=None):  # at: when the loudest knock comes, so that it falls together with the hands
    x = load(k); L = onsets(k, .4, th); i = L[n % len(L)]; a = i - int(at * SR); y = np.pad(x[max(0, a):a + int(d * SR)], ((max(0, -a), 0), (0, 0))); y = y / (abs(y).max(0) + 1e-9); y = squeeze(y, 1.6, 18); y = flt(y * np.clip(T(d)[:len(y)] / .01, 0, 1)[:, None], 90, 'high')
    if hum: t = T(d); put(y, st(np.sin(2 * np.pi * np.cumsum(np.linspace(hum[0], hum[1], len(t))) / SR) * np.exp(-np.maximum(0, t - at) / .06) * (t > at)), 0, hum[2])
    y = .55 * y + .45 * flt(y, 2200); y = flt(y, 5200, 'low', 1); save(name, fade(y, d * .6, d), peak, 64)
for h in [('magout', 'D_5', 0, .34, .035, .6), ('magin', 'D_4', 0, .34, .1, .8), ('bolt', 'D_13', 0, .3, .055, .85), ('slide', 'X_17', 0, .28, .04, .75), ('dry', 'D_16', 0, .14, .002, .5), ('pump', 'O_4', 0, .28, .07, .8), ('pump', 'O_4', 1, .28, .07, .8), ('pump2', 'O_5', 0, .3, .065, .85), *[('shell', 'O_3', i, .28, .1, .6) for i in range(3)], ('swap', 'D_20', 0, .12, .004, .5)]: handle(*h)
# The lasers let their heat out: a valve, steam, and the shell that shuts again. The double barrel breaks open and snaps shut.
for i in range(2): y = np.zeros((int(.8 * SR), 2)); put(y, steel('O_4', i, .10, 400), 0, .5); put(y, rush(.75, 1500, 420, .03, .16), .03, .55); put(y, blow(.2, 190, 90, .035), .02, .16); save('vent', fade(y, .45, .78), .6, 64, 1.3)
y = np.zeros((int(.3 * SR), 2)); put(y, steel('D_13', 0, .16, 180), .02, .9); put(y, blow(.18, 210, 95, .035), .02, .35); save('ventshut', fade(y, .16, .3), .75, 64, 1.4)
y = np.zeros((int(.32 * SR), 2)); put(y, steel('X_17', 0, .16, 220), .01, .9); put(y, blow(.2, 180, 85, .04), .03, .35); save('crackopen', fade(y, .16, .3), .75, 64, 1.4); y = np.zeros((int(.3 * SR), 2)); put(y, steel('O_5', 0, .2, 150), .0, 1); put(y, blow(.2, 220, 80, .045), .0, .55); save('snapshut', fade(y, .16, .3), .85, 64, 1.5)
y = np.zeros((int(.5 * SR), 2)); put(y, rush(.45, 1300, 340, .015, .12), 0, .9); put(y, blow(.3, 190, 80, .06), 0, .4); save('tooHot', fade(y, .25, .48), .75, 64, 1.4)
handle('rounds', 'D_4', 0, .40, .05, .8); handle('ready', 'D_20', 0, .22, .01, .5, hum=(180, 360, .5)); report(); pack(OUT)
