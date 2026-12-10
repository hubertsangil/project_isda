/**
 * Builds the app's Lotties into ISDA/src/assets/lottie (Node 23.6+, which reads the app's TypeScript).
 *   node docs/brand/lottie/build-lottie.mjs
 * Placement numbers are shared with ISDA/src/components/lottieLayout.ts: change them together.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { water } from './water.mjs';
import { swims } from './swims.mjs';
import { phone } from './phone.mjs';
import { empties } from './empty.mjs';

const out = new URL('../../../ISDA/src/assets/lottie/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const [file, scene] of [['water', water()], ...swims, ['phone', phone()], ...empties]) {
  const text = JSON.stringify(scene.json());
  writeFileSync(new URL(`${file}.json`, out), `${text}\n`);
  console.log(`${file}.json  ${Math.round(text.length / 1024)} KB, ${scene.layers.length} layers`);
}
