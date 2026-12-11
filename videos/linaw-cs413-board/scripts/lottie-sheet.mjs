// Contact sheet of a transition Lottie over a loud background, so gaps in the cover show.
//   node scripts/lottie-sheet.mjs L1 [L2 ...] [--bg #ff3399] [--frames 0,6,12,...]
// Writes review/lottie/<id>.jpg (6 columns, 480 px frames, labelled by frame number).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const ROOT = process.cwd();
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const bg = opt('bg', '#ff3399');
const frames = (opt('frames', '0,6,12,18,24,30,34,37,39,42,45,47,50,56,62,70,78,88')).split(',').map(Number);
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/lottie/transitions.json'), 'utf8'));
const lib = fs.readFileSync(path.join(ROOT, 'assets/lib/lottie_light_canvas.min.js'), 'utf8');
fs.mkdirSync(path.join(ROOT, 'review/lottie'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.setContent(`<body style="margin:0;background:${bg}"><div id="c" style="width:1920px;height:1080px"></div></body>`);
await page.addScriptTag({ content: lib });
for (const id of ids) {
  const file = index.files[id];
  if (!file) { console.error('unknown id', id, Object.keys(index.files).join(' ')); continue; }
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/lottie', file), 'utf8'));
  await page.evaluate((d) => { document.getElementById('c').innerHTML = ''; window.anim = lottie.loadAnimation({ container: document.getElementById('c'), renderer: 'canvas', loop: false, autoplay: false, animationData: d, rendererSettings: { clearCanvas: true } }); }, data);
  const tmp = path.join(ROOT, 'review/lottie', `_${id}`); fs.mkdirSync(tmp, { recursive: true });
  for (let i = 0; i < frames.length; i++) {
    await page.evaluate((f) => window.anim.goToAndStop(f, true), frames[i]);
    fs.writeFileSync(path.join(tmp, `f${String(i).padStart(2, '0')}.png`), await page.screenshot());
  }
  const out = path.join(ROOT, 'review/lottie', `${id}.jpg`);
  const label = (i) => `drawtext=text='${frames[i]}':x=8:y=8:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4`;
  // label each frame with its number (separate pass per frame keeps this independent of drawtext's frame_num)
  const listArgs = []; frames.forEach((f, i) => listArgs.push('-i', path.join(tmp, `f${String(i).padStart(2, '0')}.png`)));
  const filter = frames.map((f, i) => `[${i}:v]scale=480:270,drawtext=text='${f}':x=8:y=8:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4[v${i}]`).join(';') + ';' + frames.map((f, i) => `[v${i}]`).join('') + `xstack=inputs=${frames.length}:layout=${frames.map((f, i) => `${(i % 6) * 480}_${Math.floor(i / 6) * 270}`).join('|')}`;
  let r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...listArgs, '-filter_complex', filter, '-frames:v', '1', '-q:v', '3', out]);
  if (r.status) { // no drawtext: tile without labels
    const plain = frames.map((f, i) => `[${i}:v]scale=480:270[v${i}]`).join(';') + ';' + frames.map((f, i) => `[v${i}]`).join('') + `xstack=inputs=${frames.length}:layout=${frames.map((f, i) => `${(i % 6) * 480}_${Math.floor(i / 6) * 270}`).join('|')}`;
    r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...listArgs, '-filter_complex', plain, '-frames:v', '1', '-q:v', '3', out]);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(r.status ? `ffmpeg failed for ${id}: ${r.stderr}` : `wrote review/lottie/${id}.jpg`);
}
await browser.close();
