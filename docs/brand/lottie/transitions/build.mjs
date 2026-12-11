/**
 * Builds the nine video-board transitions into a project's assets/lottie (Node 23.6+, which reads the app's TypeScript).
 *   node docs/brand/lottie/transitions/build.mjs [outDir]
 * Default outDir: videos/linaw-cs413-board/assets/lottie
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { N, COVER, COVER_FROM, COVER_TO } from './kit.mjs';
import * as T from './covers.mjs';
import { FPS } from '../lottie.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || path.join(here, '../../../../videos/linaw-cs413-board/assets/lottie'));
mkdirSync(out, { recursive: true });
const SPEAKER = { cuasay: '#566A26', sangil: '#00548F', busque: '#2E5650' };
const all = [
  ['L1', 'tr-l1', T.l1()], ['L2', 'tr-l2', T.l2()], ['L3', 'tr-l3', T.l3()], ['L4', 'tr-l4', T.l4()], ['L5', 'tr-l5', T.l5()], ['L6', 'tr-l6', T.l6()],
  ['L7a', 'tr-l7-cuasay', T.l7(SPEAKER.cuasay, 'right')], ['L7b', 'tr-l7-sangil', T.l7(SPEAKER.sangil, 'left')], ['L7c', 'tr-l7-busque', T.l7(SPEAKER.busque, 'right')],
  ['L8', 'tr-l8', T.l8()], ['L9', 'tr-l9', T.l9()],
];
const index = { fps: FPS, frames: N, cover: COVER, coverFrom: COVER_FROM, coverTo: COVER_TO, files: {} };
for (const [id, file, scene] of all) {
  const text = JSON.stringify(scene.json());
  writeFileSync(path.join(out, `${file}.json`), text + '\n');
  index.files[id] = `${file}.json`;
  console.log(`${id.padEnd(4)} ${file}.json  ${Math.round(text.length / 1024)} KB, ${scene.layers.length} layers`);
}
writeFileSync(path.join(out, 'transitions.json'), JSON.stringify(index, null, 1) + '\n');
