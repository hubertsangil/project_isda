// Writes cues.json: transition sound effects only. Each cover gets a whoosh that peaks on the cover frame,
// a thump or pop as the new scene lands, and a per-motif extra. No music, no voiceover.
//   node scripts/gen-cues.mjs && node scripts/sfx.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const TL = JSON.parse(fs.readFileSync('board/timeline.json', 'utf8'));
const TRANSITIONS = TL.TR;
const cues = [];
const add = (t, type, gain, pan, what, pitch = 1) => cues.push({ t: +t.toFixed(3), type, gain, pitch, pan, what });
for (const x of TRANSITIONS) {
  const t = x.t, tag = `${x.id} ${x.from} to ${x.to}`;
  const long = ['L2', 'L1', 'L3'].includes(x.id);
  add(t, 'whoosh', long ? 0.8 : 0.65, 0, `${tag}: cover peaks`, long ? 0.9 : 1.05);
  if (x.id === 'L9') [-0.75, -0.5, -0.25].forEach((d, i) => add(t + d, 'pop', 0.5, -0.5 + i * 0.5, `${tag}: bubbles pop`, 0.9 + i * 0.12));
  if (x.id === 'L5') add(t - 0.4, 'click', 0.7, 0.3, `${tag}: shutter press`);
  if (x.id === 'L6') add(t - 0.5, 'thump', 0.55, 0.2, `${tag}: pin lands`, 1.4);
  if (x.id === 'L8') add(t + 0.5, 'thump', 0.8, 0, `${tag}: end card lands`);
  if (x.id === 'L7') add(t - 0.5, 'pop', 0.6, 0, `${tag}: fish hops`, 1.1);
  add(t + 0.75, 'pop', 0.55, 0, `${tag}: new scene lands`);
}
cues.sort((a, b) => a.t - b.t);
fs.writeFileSync('cues.json', JSON.stringify({ sr: 48000, duration: Math.ceil(TL.total), measured: false, cues }, null, 1));
console.log(cues.length, 'cues');
