// Writes docs/shotlist.md from the script (video/work/script.mjs) and board/shots.mjs.
//   node scripts/gen-shotlist.mjs
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const { PARTS: SCRIPT } = await import(pathToFileURL(path.join(ROOT, 'video/work/script.mjs')).href);
const { LOTTIES, TRANSITIONS, PARTS, SENTENCES } = await import(pathToFileURL(path.join(HERE, '../board/shots.mjs')).href);
const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'video/work/timeline.json'), 'utf8'));

const WHO = { 'SAN GIL': 'San Gil', SANGIL: 'San Gil', BUSQUE: 'Busque', CUASAY: 'Cuasay', ALL: 'All three' };
const mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const snap = t => Math.round(t * 4) / 4;           // quarter-second = half-beat at 120 bpm
const beat = t => +(snap(t) * 2).toFixed(1);
const esc = s => String(s).replace(/\|/g, '\\|');
const SFX = { '5b:5': 'shutter', '5e:1': 'tick (typing)', '7a:1': 'slam (stamp)', '5a:1': 'pop (key into vault)', '6:2': 'pop x3 (checks)' };
const fc = l => {
  const on = T.facecams.filter(f => f.t0 < l.t1 && f.t1 > l.t0);
  if (!on.length) return 'off';
  return [...new Set(on.map(f => `${WHO[f.who]} ${f.mode}`))].join(', ');
};
const bad = [];
let rows = 0;

const LONG = SCRIPT.flatMap(p => p.lines).filter(l => l.t1 - l.t0 > 4.5).length;
let out = `# Shotlist: Linaw CS 413 video board · 440 s · 120 BPM · 880 beats · 16x9

STATUS: DRAFT, waiting for the user's OK. Nothing gets built until this says APPROVED.

Scope you chose: the board (one rendered keyframe per sentence) plus nine new Lottie transition clips. No full-length render. Sound: transition SFX only, no music. The team records the narration, so there is no voiceover track; the exact narration line is the "VO" column.

Grid: 120 BPM, so 1 s = 2 beats. Without music there are no bar lines to cut on, so every cover, hit and new element lands on a half-beat (0.25 s). Rule check: something new every 2 to 4 s (each sentence brings a new element; the ${LONG} sentences longer than 4.5 s get a second event at their midpoint); the end card holds under 2 s and keeps moving.

Design: Linaw design system v1.0 (Lagoon #00548F on paper #F4F3EE, ink #0F1E1C, Linaw Rounded). Lime #CBEA5B only on capture, progress and the forward button. No crossfades; every scene change is a Lottie cover or a hard cut on the beat.

## Lottie transitions (new, drawn with the docs/brand/lottie generator, 1920x1080, 30 fps JSON)
| Id | Name | Motion |
|---|---|---|
${Object.entries(LOTTIES).map(([k, v]) => `| ${k} | ${v.name} | ${v.does} |`).join('\n')}

## Where each transition falls (15 scene boundaries)
Cover time = the beat when the screen is 100 percent covered; the scene swaps there. A clip is rendered from 1.0 s before the cover to 1.0 s after.

| # | Script time | Cover (beat) | Id | From to | Why here |
|---|---|---|---|---|---|
${TRANSITIONS.map((x, i) => `| ${i + 1} | ${mmss(x.t)} | ${beat(x.t)} | ${x.id} ${LOTTIES[x.id].name} | ${x.from} to ${x.to} | ${x.why} |`).join('\n')}

`;

for (const p of SCRIPT) {
  const d = PARTS[p.key], s = SENTENCES[p.key];
  if (!s || s.length !== p.lines.length) { bad.push(`${p.key}: ${s ? s.length : 0} entries for ${p.lines.length} sentences`); continue; }
  const tin = TRANSITIONS.find(x => Math.abs(x.t - p.t0) < 0.6 && x.to === p.key);
  out += `## ${p.key}. ${p.title} (${mmss(p.t0)} to ${mmss(p.t1)}, beats ${beat(p.t0)} to ${beat(p.t1)})

- Ground: ${d.ground}
- Pictures: ${d.picture}
- Lotties inside the scene: ${d.inside}
${tin ? `- Enters through: ${tin.id} ${LOTTIES[tin.id].name} (cover at beat ${beat(tin.t)})\n` : ''}
| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
${p.lines.map((l, i) => { rows++; return `| ${p.key}.${i + 1} | ${mmss(snap(l.t0))} | ${beat(l.t0)} | ${WHO[l.speaker]} | ${esc(l.text)} | ${esc(s[i][0])} | ${esc(s[i][1])} | ${fc(l)} | ${SFX[`${p.key}:${i}`] || ''} |`; }).join('\n')}

`;
}
out += `## Sound
Synthesized in code (sfx.mjs), declared in timeline.json: a soft whoosh on every cover entry (peak on the cover beat), bubble pops on L3 and L9, a lime shutter click on L5 and 5b.6, ticks while the note types, a stamp slam on the GPL card. Mix at -14 LUFS, true peak at most -1 dBTP, for the transition clips only. The narration needs headroom: SFX sit 12 dB under speech level and are deliberately small.

## Decisions for you
1. L7 (Card hop) runs three times in a row at 6:20, 6:37.5 and 6:51.5. I kept it because the three face-cam parts are one run, and each hop changes direction and card colour. Say if you want three different covers instead.
2. 397.3 s is snapped to 397.5 s (beat 795) so the cover lands on a beat. The storyboard times shift by 0.2 s there.
3. Scene 1 uses a Lagoon brand-surface ground (as in the old board). Scene 2 starts on ink for the fishpond, not paper, so the first Lottie (L2) has a clear colour change to cover.
4. Face-cams are dashed placeholders until the real clips exist.

## Open questions
- None blocking. Reply "approved" and I will author the nine Lotties, build the film, run the critique rounds and rebuild docs/STORYBOARD_7MIN.html.
`;
if (bad.length) { console.error('MISMATCH\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(HERE, '../docs/shotlist.md'), out);
console.log(`docs/shotlist.md written: ${rows} sentence rows, ${TRANSITIONS.length} transitions`);
