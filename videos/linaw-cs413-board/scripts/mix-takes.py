# audio/mix.wav = the recorded takes laid on the timeline (board/timeline.json) + the transition SFX (audio/sfx.wav, quieter).
# Each take is high-passed at 80 Hz and levelled to a common speech loudness so the three voices sit together.
import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000
TL = json.load(open('board/timeline.json'))
N = int(np.ceil(TL['total'])) * SR
out = np.zeros((N, 2), dtype=np.float32)
sos = butter(2, 80, 'hp', fs=SR, output='sos')
def level(x, target=-21.0):
    m = x.mean(axis=1); w = SR // 20
    rms = np.sqrt(np.convolve(m * m, np.ones(w) / w, 'same')); act = rms > 10 ** (-48 / 20)
    if act.sum() < SR // 2: return x
    cur = 20 * np.log10(np.sqrt((m[act] ** 2).mean()) + 1e-9)
    g = min(10 ** ((target - cur) / 20), 6.0)
    return x * g
def put(id, at):
    x, sr = sf.read(f'audio/vo/{id}.wav', dtype='float32'); assert sr == SR
    x = level(sosfilt(sos, x, axis=0)).astype(np.float32)
    i = int(round(at * SR)); j = min(N, i + len(x)); k = max(0, -i)
    out[max(i, 0):j] += x[k:j - i]
for p in TL['parts']:
    put(p['take']['id'], p['t0'])
    for k in (p.get('thanks') or []): put(k['id'], p['t0'] + k['off'])
sfx, sr = sf.read('audio/sfx.wav', dtype='float32'); n = min(N, len(sfx)); out[:n] += 0.5 * sfx[:n]
pk = np.abs(out).max(); print('peak before', round(20 * np.log10(pk), 1), 'dBFS')
out *= min(1.0, 0.89 / pk)
sf.write('audio/mix.wav', out, SR, subtype='PCM_16'); print('audio/mix.wav', round(N / SR), 's')
