// Builds docs/STORYBOARD_7MIN.html from the rendered keyframes (review/stills/16x9) and the transition clips
// (renders/transitions). Frames and clips are copied into docs/storyboard_7min/.
//   node scripts/gen-board.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJ = path.resolve(HERE, '..'), ROOT = path.resolve(PROJ, '../..');
const { TL, shotT } = await import(pathToFileURL(path.join(HERE, 'shot-times.mjs')).href);
const TOTAL = TL.total;
const SCRIPT = TL.parts.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l, speaker: l.who, words: l.text.split(/\s+/).length })) }));
const SH = await import(pathToFileURL(path.join(PROJ, 'board/shots.mjs')).href);
const DIR = 'storyboard_7min', OUT = path.join(ROOT, 'docs', DIR);
const FR = path.join(OUT, 'frames'), CL = path.join(OUT, 'clips');
for (const d of [FR, CL]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
for (const f of ['clip-t1.mp4', 'clip-t2.mp4', 'clip-t3.mp4', 'clip-t4.mp4']) fs.rmSync(path.join(OUT, f), { force: true });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const WHO = { 'SAN GIL': 'San Gil', SANGIL: 'San Gil', BUSQUE: 'Busque', CUASAY: 'Cuasay', ALL: 'All three' };
const SPK = { 'San Gil': 'sg', Busque: 'bu', Cuasay: 'cu', 'All three': 'al' };

// frames: PNG -> 960 px JPEG
const stills = path.join(PROJ, 'review/stills/16x9');
const frameName = (mid) => `f${mid.toFixed(2).replace('.', '_')}.jpg`;
const conv = [];
for (const p of SCRIPT) for (const l of p.lines) {
  const mid = shotT(l), src = path.join(stills, `t${mid.toFixed(3)}.png`);
  if (fs.existsSync(src)) conv.push([src, path.join(FR, frameName(mid))]);
}
fs.writeFileSync(path.join(PROJ, 'review/_conv.json'), JSON.stringify(conv));
const py = spawnSync('python', ['-c', `import json;from PIL import Image
for a,b in json.load(open(r'${path.join(PROJ, 'review/_conv.json')}')):
    Image.open(a).convert('RGB').resize((960,540),Image.LANCZOS).save(b,quality=84,optimize=True)`], { stdio: 'inherit' });
if (py.status) throw new Error('frame conversion failed');
fs.rmSync(path.join(PROJ, 'review/_conv.json'));

// clips: H.264 copies (already yuv420p) with faststart
const TR = TL.TR, LOT = SH.LOTTIES;
const clipFiles = fs.readdirSync(path.join(PROJ, 'renders/transitions')).filter((f) => f.endsWith('.mp4')).sort();
const clips = TR.map((x, i) => {
  const src = clipFiles[i] && path.join(PROJ, 'renders/transitions', clipFiles[i]);
  const name = `${String(i + 1).padStart(2, '0')}-${x.id}.mp4`;
  if (src) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-c:v', 'copy', '-movflags', '+faststart', path.join(CL, name)]);
  const from = SCRIPT.find((p) => p.key === x.from), to = SCRIPT.find((p) => p.key === x.to);
  return { id: x.id, name, t: x.t, ok: !!src, title: LOT[x.id].name, does: LOT[x.id].does, from: from && from.title, to: to && to.title, why: x.why };
});

// timeline strip
const pct = (t) => (t / TOTAL * 100).toFixed(3) + '%';
const segs = SCRIPT.map((p) => { const who = WHO[p.lines[0].speaker] || 'All three'; return `<a class="seg ${SPK[who]}" href="#p${p.key}" style="left:${pct(p.t0)};width:${pct(p.t1 - p.t0)}" title="${esc(p.key + ' · ' + p.title)}">${esc(p.key)}</a>`; }).join('');
const txl = TR.map((x) => `<i class="txm" style="left:${pct(x.t)}" title="${esc(x.id + ' · ' + LOT[x.id].name)}">${x.id}</i>`).join('');
const ticks = Array.from({ length: 8 }, (_, k) => `<span style="left:${pct(k * 60)}">${k}:00</span>`).join('');

const parts = SCRIPT.map((p) => {
  const meta = SH.PARTS[p.key] || {}, sents = SH.SENTENCES[p.key] || [];
  const who = [...new Set(p.lines.map((l) => WHO[l.speaker]))].join(', ');
  const rows = p.lines.map((l, i) => {
    const mid = shotT(l), sp = WHO[l.speaker], s = sents[i];
    const img = fs.existsSync(path.join(FR, frameName(mid))) ? `<img loading="lazy" src="${DIR}/frames/${frameName(mid)}" alt="Frame at ${mmss(mid)}" width="960" height="540">` : '<div class="miss">frame not rendered</div>';
    return `<li class="row"><figure>${img}<figcaption>${mmss(mid)}</figcaption></figure>
<div class="say"><div class="meta"><span class="who ${SPK[sp]}">${esc(sp)}</span><span class="tc">${mmss(l.t0)} – ${mmss(l.t1)}</span></div><p class="line">${esc(l.text)}</p>${s ? `<p class="fc"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></p>` : ''}</div></li>`;
  }).join('');
  const out = TR.find((x) => Math.abs(x.t - p.t1) < 0.3);
  return `<section class="part" id="p${p.key}"><header><div class="k">${esc(p.key)}</div><div><h2>${esc(p.title)}</h2><p class="pm"><span>${mmss(p.t0)} – ${mmss(p.t1)}</span><span>${esc(who)}</span><span>${p.lines.length} sentences</span>${out ? `<span>Out: ${esc(out.id)} · ${esc(LOT[out.id].name)}</span>` : '<span>End</span>'}</p></div></header>
${meta.ground ? `<p class="motion"><b>Ground</b> ${esc(meta.ground)}</p><p class="motion"><b>Picture</b> ${esc(meta.picture)}</p>${meta.inside && meta.inside !== '-' ? `<p class="brief"><b>Lottie inside</b> ${esc(meta.inside)}</p>` : ''}` : ''}<ol class="rows">${rows}</ol></section>`;
}).join('');

const clipHtml = clips.map((c) => `<figure>${c.ok ? `<video src="${DIR}/clips/${c.name}" muted loop playsinline controls preload="metadata"></video>` : '<div class="miss">clip not rendered</div>'}<figcaption><b>${esc(c.id)} · ${esc(c.title)}</b> <span>${esc(c.from || '')} to ${esc(c.to || '')} at ${mmss(c.t)}</span><br><span>${esc(c.does)}</span></figcaption></figure>`).join('');
const nav = SCRIPT.map((p) => `<a href="#p${p.key}">${p.key}</a>`).join('');
const words = SCRIPT.reduce((a, p) => a + p.lines.reduce((b, l) => b + l.words, 0), 0);
const sentences = SCRIPT.reduce((a, p) => a + p.lines.length, 0);

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Linaw CS 413 video storyboard</title>
<meta name="description" content="A storyboard for a 7 minute 20 second student project video about Linaw, a water assessment app: every script sentence next to a rendered keyframe, plus the nine custom Lottie transitions.">
<style>
/* VOICE: a working production board, calm and exact, in the app's own brand.
   IDEA: the shot list a director tapes to the wall: frame left, the words to say right.
   COLOUR and TYPE: Linaw paper #F4F3EE, ink #0F1E1C, Lagoon #00548F, lime #CBEA5B for the face-cam marker only; Linaw Rounded. */
@font-face{font-family:'Linaw Rounded';src:url('${DIR}/fonts/linaw_rounded_regular.ttf');font-weight:400}
@font-face{font-family:'Linaw Rounded';src:url('${DIR}/fonts/linaw_rounded_semibold.ttf');font-weight:600}
@font-face{font-family:'Linaw Rounded';src:url('${DIR}/fonts/linaw_rounded_bold.ttf');font-weight:700}
:root{color-scheme:light dark;--bg:light-dark(#F4F3EE,#0F1E1C);--card:light-dark(#fff,#152120);--ink:light-dark(#0F1E1C,#EEF3F0);--sl:light-dark(#45514F,#B4C2BE);--line:light-dark(#DDDCD4,#2A3B38);--fill:light-dark(#EBEAE3,#1E2C2A);--ac:light-dark(#00548F,#8FC3EC);--lime:#CBEA5B;--sg:#00548F;--bu:#2E5650;--cu:#566A26}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 'Linaw Rounded',system-ui,sans-serif;overflow-x:clip}
.band{padding:clamp(24px,4vw,56px) max(5vw,16px)}.wrap{max-width:1240px;margin:0 auto}
h1{font-size:clamp(32px,5vw,52px);line-height:1.05;margin:0 0 12px;text-wrap:balance;letter-spacing:-.02em}
h2{font-size:28px;line-height:1.1;margin:0;letter-spacing:-.015em}h3{font-size:20px;margin:0 0 8px}
.lede{font-size:18px;max-width:70ch;color:var(--sl);margin:0}
.facts{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0;padding:0;list-style:none}.facts li{background:var(--card);border-radius:999px;padding:8px 16px;font-weight:600}
.facts b{color:var(--ac)}
.strip{margin-top:28px;background:var(--card);border-radius:24px;padding:18px 18px 12px}
.lane{position:relative;height:44px;margin-bottom:8px}.lane.s{height:20px}.lab{font-size:13px;color:var(--sl);margin:0 0 4px}
.seg{position:absolute;top:0;bottom:0;border-radius:8px;color:#fff;text-decoration:none;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;overflow:hidden;border-right:2px solid var(--card)}
.seg.sg,.who.sg{background:var(--sg)}.seg.bu,.who.bu{background:var(--bu)}.seg.cu,.who.cu{background:var(--cu)}.seg.al,.who.al{background:#0F1E1C}
.seg:focus-visible,a:focus-visible,button:focus-visible{outline:3px solid var(--lime);outline-offset:2px}
.txm{position:absolute;top:0;font-style:normal;font-size:11px;font-weight:700;transform:translateX(-50%);color:var(--sl)}
.ticks{position:relative;height:18px;font-size:12px;color:var(--sl)}.ticks span{position:absolute;transform:translateX(-50%)}.ticks span:first-child{transform:none}
.key{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;color:var(--sl);margin-top:6px}.key i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:6px}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:16px;margin-top:20px}
.card{background:var(--card);border-radius:24px;padding:22px}
.card ul{margin:0;padding-left:20px}.card li{margin:4px 0}
.clips{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:18px;margin-top:14px}
.clips figure{margin:0}.clips video{width:100%;border-radius:14px;display:block;background:#000;aspect-ratio:16/9}.clips figcaption{font-size:14px;margin-top:6px}.clips figcaption span{color:var(--sl)}
nav.scroll{position:sticky;top:0;z-index:5;background:var(--bg);display:flex;gap:6px;padding:10px max(5vw,16px);overflow-x:auto;border-bottom:1px solid var(--line);align-items:center}
nav.scroll a{flex:none;min-width:44px;height:40px;padding:0 12px;border-radius:999px;background:var(--card);display:flex;align-items:center;justify-content:center;color:var(--ink);text-decoration:none;font-weight:600}
nav.scroll button{flex:none;margin-left:auto;height:40px;padding:0 16px;border-radius:999px;border:0;background:var(--ink);color:var(--bg);font:inherit;font-weight:600;cursor:pointer}
@media(max-width:900px){nav.scroll{position:static}}
.part{margin-top:44px;scroll-margin-top:70px}.part header{display:flex;gap:16px;align-items:center}
.part .k{flex:none;width:64px;height:64px;border-radius:50%;background:var(--ac);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700}
.pm{display:flex;flex-wrap:wrap;gap:6px 16px;margin:4px 0 0;color:var(--sl);font-size:14px}
.motion,.brief{max-width:80ch;margin:10px 0 0}.brief{color:var(--sl);font-size:14px}.motion b,.brief b{margin-right:6px}
.rows{list-style:none;margin:18px 0 0;padding:0;display:flex;flex-direction:column;gap:14px}
.row{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px;background:var(--card);border-radius:24px;padding:14px;align-items:center}
.row figure{margin:0;position:relative}.row img,.miss{width:100%;height:auto;aspect-ratio:16/9;border-radius:14px;display:block;background:var(--fill)}
.miss{display:flex;align-items:center;justify-content:center;color:var(--sl)}
.row figcaption{position:absolute;left:10px;bottom:10px;background:rgba(15,30,28,.78);color:#fff;font-size:13px;font-weight:600;border-radius:999px;padding:2px 10px;font-variant-numeric:tabular-nums}
.meta{display:flex;gap:10px;align-items:center}.who{color:#fff;border-radius:999px;padding:2px 12px;font-size:14px;font-weight:700}.tc{color:var(--sl);font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.line{font-size:21px;line-height:1.4;margin:10px 0;font-weight:600}
.fc{margin:0;font-size:14px;color:var(--sl)}.fc b{display:inline-block;margin-right:6px;padding:1px 8px;border-radius:6px;background:var(--fill);color:var(--ink)}
body.script .row{grid-template-columns:1fr}body.script .row figure{display:none}body.script .line{font-size:24px}
@media(max-width:700px){.row{grid-template-columns:1fr}.line{font-size:19px}}
footer{color:var(--sl);font-size:14px}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}
</style></head><body>
<div class="band"><div class="wrap">
<h1>Linaw CS 413 video: a 7:20 storyboard the presenters can read from</h1>
<p class="lede">Every sentence of <b>docs/VIDEO_SCRIPT.md</b> appears below, word for word, beside a keyframe rendered from the same scene code the film uses. Read the script top to bottom. The frame shows what is on screen while you say that line. Nine custom Lottie transitions, drawn from the Linaw brand, cover the 15 scene changes.</p>
<ul class="facts"><li><b>${mmss(TOTAL)}</b> runtime</li><li><b>${SCRIPT.length}</b> parts · <b>${sentences}</b> sentences · <b>${words}</b> words</li><li><b>9</b> Lottie transitions · <b>${TR.length}</b> cuts</li><li>1920×1080 · 120 BPM grid</li></ul>
<div class="strip" aria-label="Timeline of the whole video">
<p class="lab">Speaker by part (click a part to jump to it)</p><div class="lane">${segs}</div>
<p class="lab">Transitions</p><div class="lane s">${txl}</div><div class="ticks">${ticks}</div>
<div class="key"><span><i style="background:var(--sg)"></i>San Gil</span><span><i style="background:var(--bu)"></i>Busque</span><span><i style="background:var(--cu)"></i>Cuasay</span><span>L1–L9: Lottie transitions</span></div></div>
<div class="grid2">
<div class="card"><h3>Look</h3><ul>
<li>Linaw design system v1.0: Lagoon on paper, ink for the problem scene, brand blue for the opening and the close.</li>
<li>Screens are the app's own views, shown in a phone that is an object in the scene.</li>
<li>No crossfades. Scene changes are a Lottie cover or a hard cut on a half-beat.</li>
<li>Lime only marks capture, progress and the forward button.</li></ul></div>
<div class="card"><h3>Face-cams</h3><ul>
<li>The face-cams are the team's recorded takes, one per part.</li>
<li>The trio opens and closes the video. Each presenter gets a card on their own parts.</li>
<li>Lists and demo steps give the frame to the phone and the graphics.</li></ul></div>
</div>
<div class="card" style="margin-top:16px"><h3>Transitions in motion</h3><p class="lede" style="font-size:15px">Three-second clips, one second before the cover to one second after. Each cover lands on a half-beat so a sound effect can hit it.</p><div class="clips">${clipHtml}</div></div>
</div></div>
<nav class="scroll" aria-label="Parts">${nav}<button id="mode" type="button" aria-pressed="false">Script only</button></nav>
<div class="band" style="padding-top:0"><div class="wrap">${parts}
<footer><p style="margin-top:40px">Times come from the recorded takes: each sentence starts where it is spoken in the take. The face-cams are the real footage; the capture screen in part 5b is the screen recording from testing at a pond. Scores on screen come from the app's scoring rules for the script's reading (29 °C, 0 ppt). Built by videos/linaw-cs413-board/scripts/gen-board.mjs.</p></footer>
</div></div>
<script>{const b=document.getElementById('mode');b.addEventListener('click',()=>{const on=document.body.classList.toggle('script');b.setAttribute('aria-pressed',on);b.textContent=on?'Show frames':'Script only'});}</script>
</body></html>`;
fs.writeFileSync(path.join(ROOT, 'docs/STORYBOARD_7MIN.html'), html);
console.log('docs/STORYBOARD_7MIN.html:', SCRIPT.length, 'parts,', conv.length, 'frames,', clips.filter((c) => c.ok).length, 'clips');
