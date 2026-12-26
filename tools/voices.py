# Records every line of src/sim/story.js with the free Kokoro speech model and packs them into public/audio/voices.bin/json.
# usage: python3 tools/voices.py MODEL_DIR [START,START] [strikes]   With strikes as third word it makes the lines of src/sim/strikes.js instead (public/audio/strikes.bin/json).
#   Only lines whose id starts so are made again (new lines always are).   (pip install kokoro-onnx; needs ffmpeg and node)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from kokoro_onnx import Kokoro
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); d = sys.argv[1]; out = f'{here}/public/audio'
k = Kokoro(f'{d}/kokoro-v1.0.int8.onnx', f'{d}/voices-v1.0.bin')
PACK = 'strikes' if sys.argv[3:4] == ['strikes'] else 'voices'
LINES = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ LINES }} from '{here}/src/sim/story.js'; import {{ STRIKE_LINES as S }} from '{here}/src/sim/strikes.js'; console.log(JSON.stringify('{PACK}' === 'strikes' ? S : Object.fromEntries(Object.entries(LINES).filter(([k]) => !(k in S)))))"], stdout=subprocess.PIPE, check=True).stdout)
RADIO = 'highpass=f=330,lowpass=f=3600,equalizer=f=1700:t=q:w=1:g=3,acompressor=threshold=-24dB:ratio=5:makeup=7,asoftclip=type=tanh,loudnorm=I=-17:TP=-2'
CLOSE = 'highpass=f=80,acompressor=threshold=-22dB:ratio=3:makeup=4,loudnorm=I=-17:TP=-2'
BRASS = 'highpass=f=140,lowpass=f=6200,chorus=0.7:0.9:12|19:0.35|0.28:0.4|0.7:0.6|0.9,equalizer=f=900:t=q:w=1.4:g=4,aecho=0.8:0.5:9|17:0.28|0.18,acompressor=threshold=-24dB:ratio=4:makeup=5,loudnorm=I=-17:TP=-2'
GLASS = 'highpass=f=90,chorus=0.7:0.9:26|41:0.4|0.3:0.35|0.6:1.4|2,equalizer=f=3200:t=q:w=1:g=5,aecho=0.8:0.6:70|130|210:0.32|0.22|0.14,loudnorm=I=-16:TP=-2'
HELD = 'highpass=f=240,lowpass=f=5200,aecho=0.8:0.7:90|170|310|470:0.42|0.30|0.22|0.14,loudnorm=I=-18:TP=-2'
# voice (or a mix of voices), speed, pitch
CAST = {'ilse': ({'bf_isabella': .55, 'bf_alice': .45}, .98, .95), 'bo': ({'am_puck': .7, 'am_fenrir': .3}, 1.1, .97), 'quill': ({'bm_george': .7, 'bm_fable': .3}, .92, .93), 'juno': ({'af_bella': .55, 'af_sky': .45}, 1.1, 1.0), 'harrow': ({'am_onyx': .7, 'am_michael': .3}, .94, .93), 'vael': ({'bf_lily': .5, 'bm_lewis': .5}, .84, .84)}
HOUR = {'h1': ('bf_lily', .95, 1.16), 'h2': ('am_michael', 1.02, 1), 'h3': ('am_fenrir', 1.2, 1), 'h4': ('bf_alice', .84, .93), 'h5': ('bm_fable', .9, .95), 'h6': ('bm_daniel', 1.06, 1), 'h7': ('af_nova', .92, 1), 'h8': ({'af_heart': .6, 'bf_emma': .4}, .9, .98), 'h9': ('af_nova', 1.12, 1), 'h10': ('bm_fable', .98, .97), 'h11': ('bf_emma', .9, 1.02), 'h12': ('bf_lily', .95, 1.16), 'h13': ('am_michael', .98, 1), 'h14': ('af_heart', .84, .97), 'h15': ('bm_daniel', 1.12, 1), 'h16': ('bf_alice', .9, .95), 'm4_voice': ({'af_heart': .6, 'bf_emma': .4}, .9, .98)}
def rec(id):
    who, text = LINES[id]; v, s, p = HOUR[id] if who == 'held' else CAST[who]; home = id.startswith('s_'); f = HELD if who == 'held' else GLASS if who == 'vael' else BRASS if who == 'quill' else CLOSE if home else RADIO
    lead = v if isinstance(v, str) else max(v, key=v.get); a, sr = k.create(text, voice=v if isinstance(v, str) else sum(x * k.get_voice_style(n) for n, x in v.items()), speed=s / p, lang='en-gb' if lead[0] == 'b' else 'en-us')
    f = f'asetrate={int(sr * p)},aresample=48000,silenceremove=start_periods=1:start_threshold=-45dB,apad=pad_dur={0.9 if who in ("held", "vael") else 0.12},' + f
    b = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', f, '-ar', '48000', '-c:a', 'libopus', '-b:a', '26k', '-f', 'ogg', '-'], input=a.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout
    return b, round(len(a) / sr / p, 2)
only = tuple(x for x in (sys.argv + [''])[2].split(',') if x); old, raw = {}, b''
if only: old = json.load(open(f'{out}/{PACK}.json')); raw = open(f'{out}/{PACK}.bin', 'rb').read()
def take(id): o = old.get(id); return (raw[o[0]:o[0] + o[1]], o[2]) if o and not id.startswith(only) else rec(id)
idx, pack = {}, bytearray()
with ThreadPoolExecutor(3) as ex:
    for id, (b, t) in zip(LINES, ex.map(take, LINES)): idx[id] = [len(pack), len(b), t]; pack += b
open(f'{out}/{PACK}.bin', 'wb').write(pack); json.dump(idx, open(f'{out}/{PACK}.json', 'w'), separators=(',', ':')); print(len(idx), 'lines', len(pack) // 1024, 'KB', round(sum(v[2] for v in idx.values())), 's')
