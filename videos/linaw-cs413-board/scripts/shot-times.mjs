// Frame time for each script sentence: the middle of the sentence, nudged off any transition cover (t-1.4 .. t+1.6).
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..');
const { PARTS } = await import(pathToFileURL(path.join(ROOT, 'video/work/script.mjs')).href);
const { TRANSITIONS } = await import(pathToFileURL(path.join(HERE, '../board/shots.mjs')).href);
export function shotT(l) {
  let t = (l.t0 + l.t1) / 2;
  for (const x of TRANSITIONS) if (t > x.t - 1.5 && t < x.t + 1.7) {
    const before = x.t - 1.5, after = x.t + 1.7;
    t = (l.t1 - after) >= (before - l.t0) ? Math.min(after, l.t1 - 0.2) : Math.max(before, l.t0 + 0.2);
  }
  return +t.toFixed(2);
}
export { PARTS };
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(PARTS.flatMap((p) => p.lines.map(shotT)).join(','));
