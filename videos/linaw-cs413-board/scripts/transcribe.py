# Transcribes every face-cam take with word timestamps -> audio/vo/tx/<name>.json   (python scripts/transcribe.py)
import os, json, glob, sys
import soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
src = 'audio/vo'
m = WhisperModel('small.en', device='cpu', compute_type='int8')
for f in sorted(glob.glob(os.path.join(src, '*.wav'))):
    name = os.path.splitext(os.path.basename(f))[0]
    out = f'audio/vo/tx/{name}.json'
    if os.path.exists(out): continue
    a, sr = sf.read(f, dtype='float32'); a = a.mean(axis=1) if a.ndim > 1 else a; a = resample_poly(a, 16000, sr).astype('float32')
    segs, info = m.transcribe(a, word_timestamps=True, vad_filter=True, language='en')
    words = [{'w': w.word.strip(), 't0': round(w.start, 2), 't1': round(w.end, 2)} for s in segs for w in s.words]
    json.dump({'file': os.path.basename(f), 'dur': round(len(a) / 16000, 2), 'words': words}, open(out, 'w'))
    print(name, len(words), flush=True)
