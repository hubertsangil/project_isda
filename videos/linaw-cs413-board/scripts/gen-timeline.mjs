// Re-times the whole film to the recorded face-cam takes. Reads audio/vo/tx/<take>.json (whisper words) and the script,
// lays the takes end to end (each part as long as its take, rounded up to a quarter second so covers stay on the beat grid),
// spreads the script's sentences over each take by word count, and writes board/timeline.json.
//   python scripts/transcribe.py && node scripts/gen-timeline.mjs && node scripts/gen-ui.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJ = path.resolve(HERE, '..'), ROOT = path.resolve(PROJ, '../..');
const { PARTS } = await import(pathToFileURL(path.join(ROOT, 'video/work/script.mjs')).href);
const SH = await import(pathToFileURL(path.join(PROJ, 'board/shots.mjs')).href);
const tx = (id) => JSON.parse(fs.readFileSync(path.join(PROJ, `audio/vo/tx/${id}.json`), 'utf8'));
const frames = (id) => fs.readdirSync(path.join(PROJ, `assets/fc/${id}`)).length;
const q = (x) => Math.ceil(x * 4 - 1e-9) / 4;
const WHO = { '1': 'SANGIL', '2': 'SANGIL', '3': 'BUSQUE', '4': 'BUSQUE', '5a': 'CUASAY', '5b': 'SANGIL', '5c': 'CUASAY', '5d': 'BUSQUE', '5e': 'BUSQUE', '5f': 'SANGIL', '5g': 'CUASAY', '6': 'CUASAY', '7a': 'CUASAY', '7b': 'SANGIL', '7c': 'BUSQUE', '8': 'SANGIL', '8bu': 'BUSQUE', '8sg': 'SANGIL', '8cu': 'CUASAY' };

/** line i of n script lines (word counts wc) -> start second inside a take, from the take's own word times. */
function spread(words, wc, dur) {
  const tot = wc.reduce((a, b) => a + b, 0), N = words.length, starts = [];
  let acc = 0;
  wc.forEach((c, i) => { const k = Math.min(N - 1, Math.round((acc / tot) * N)); starts.push(i === 0 ? 0 : Math.max(0, words[k].t0 - 0.15)); acc += c; });
  return starts;
}

let t = 0;
const parts = [];
for (const p of PARTS) {
  const key = p.key, w = tx(key), lines = p.lines;
  let dur = w.dur, thanks = null, wc = lines.map((l) => l.words), starts;
  if (key === '8') {
    const last = w.words[w.words.length - 1];
    const T = last.t1 + 0.9; // the three thank-yous start together here, each take shifted so its "Thank" lands on T + 0.3
    const ids = ['8bu', '8sg', '8cu'];
    const tk = ids.map((id) => { const d = tx(id), th = d.words[0]; return { id, who: WHO[id], off: T + 0.3 - th.t0, frames: frames(id), dur: d.dur, end: T + 0.3 - th.t0 + d.words[d.words.length - 1].t1 + 0.7 }; });
    dur = Math.max(...tk.map((x) => x.end));
    thanks = tk;
    starts = spread(w.words, wc.slice(0, 2), w.dur).concat([T]);
  } else starts = spread(w.words, wc, w.dur);
  const len = q(dur), t0 = t, t1 = t0 + len;
  parts.push({
    key, title: p.title, t0, t1, take: { id: key, who: WHO[key], frames: frames(key), dur: w.dur }, thanks: thanks && thanks.map((x) => ({ ...x, off: +x.off.toFixed(3) })),
    lines: lines.map((l, i) => ({ who: l.speaker, text: l.text, t0: +(t0 + starts[i]).toFixed(2), t1: +(i + 1 < lines.length ? t0 + starts[i + 1] : t1).toFixed(2) })),
  });
  t = t1;
}
const byKey = Object.fromEntries(parts.map((p) => [p.key, p]));
const TR = SH.TRANSITIONS.map((x) => ({ ...x, t: byKey[x.to].t0 }));
fs.writeFileSync(path.join(PROJ, 'board/timeline.json'), JSON.stringify({ total: t, parts, TR }, null, 1));
console.log('total', t.toFixed(2), 's', mm(t));
for (const p of parts) console.log(p.key.padEnd(3), p.t0.toFixed(2).padStart(7), p.t1.toFixed(2).padStart(7), p.take.who);
function mm(x) { return `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`; }
