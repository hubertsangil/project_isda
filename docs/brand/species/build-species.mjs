#!/usr/bin/env node
/**
 * Writes the five species illustrations as SVG (docs/brand/species/*.svg) and a
 * preview sheet (preview.html) from the app's own art in
 * ISDA/src/theme/species.ts, so docs and app never drift.
 *
 * Usage (Node 23.6+ strips TypeScript types natively):
 *   node docs/brand/species/build-species.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '..', '..', '..', 'ISDA', 'src', 'theme', 'species.ts');
const { fishArt, fishShapes, speciesTints, SPECIES_IDS, FISH_GRID } = await import(pathToFileURL(source).href);

const NAMES = {
  tilapia_nile: ['Nile Tilapia', 'Tilapia', 'Oreochromis niloticus'],
  milkfish: ['Milkfish', 'Bangus', 'Chanos chanos'],
  catfish_african: ['African Catfish', 'Hito', 'Clarias gariepinus'],
  snakehead_striped: ['Striped Snakehead', 'Dalag', 'Channa striata'],
  carp_common: ['Common Carp', 'Carpa', 'Cyprinus carpio'],
};

function svg(id) {
  const { width, height, scale, x, y } = FISH_GRID;
  // Gradient ids carry the species: the preview inlines all five.
  const defs = [];
  const paint = fill => {
    if (!fill || typeof fill === 'string') return fill ?? 'none';
    const ref = `${id}-${defs.length}`;
    const [[x1, y1], [x2, y2]] = [fill.from, fill.to];
    defs.push(`<linearGradient id="${ref}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${fill.stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient>`);
    return `url(#${ref})`;
  };
  const shapes = fishShapes(fishArt[id]).map(s =>
    `<path d="${s.d}" fill="${paint(s.fill)}"${s.at ? ` transform="translate(${s.at.join(' ')})"` : ''}${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.opacity != null ? ` opacity="${s.opacity}"` : ''}/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 2}" height="${height * 2}"><title>${NAMES[id][0]}</title><defs>${defs.join('')}</defs><g transform="translate(${x} ${y}) scale(${scale})">${shapes.join('')}</g></svg>`;
}

for (const id of SPECIES_IDS) writeFileSync(join(here, `${id}.svg`), svg(id) + '\n');

const card = (id, scheme) => {
  const [common, local, sci] = NAMES[id];
  const dark = scheme === 'dark';
  return `<figure style="margin:0;background:${dark ? '#152120' : '#fff'};border-radius:24px;padding:12px;width:300px">
  <div style="background:${speciesTints[id][scheme]};border-radius:20px;padding:8px">${svg(id).replace(/width="\d+" height="\d+"/, 'width="100%"')}</div>
  <figcaption style="font:600 18px system-ui;color:${dark ? '#EEF3F0' : '#0F1E1C'};padding:10px 4px 0">${common} <span style="font-weight:400;color:${dark ? '#B4C2BE' : '#45514F'}">· ${local}</span><div style="font:italic 400 14px system-ui;color:${dark ? '#B4C2BE' : '#45514F'}">${sci}</div></figcaption></figure>`;
};

const thumbs = scheme =>
  SPECIES_IDS.map(
    id => `<div style="width:56px;height:56px;border-radius:16px;background:${speciesTints[id][scheme]};display:flex;align-items:center;justify-content:center">${svg(id).replace(/width="\d+" height="\d+"/, 'width="52"')}</div>`,
  ).join('');

writeFileSync(
  join(here, 'preview.html'),
  `<!doctype html><meta charset="utf-8"><title>Linaw species art</title>
<body style="margin:0;padding:24px;background:#F4F3EE;font-family:system-ui">
<div style="display:flex;flex-wrap:wrap;gap:16px">${SPECIES_IDS.map(id => card(id, 'light')).join('')}</div>
<div style="display:flex;gap:10px;margin:20px 0">${thumbs('light')}</div>
<div style="background:#0A1312;padding:20px;border-radius:24px;margin-top:8px">
<div style="display:flex;flex-wrap:wrap;gap:16px">${SPECIES_IDS.map(id => card(id, 'dark')).join('')}</div>
<div style="display:flex;gap:10px;margin-top:20px">${thumbs('dark')}</div></div>
</body>\n`,
);
console.log(`Wrote ${SPECIES_IDS.length} SVGs and preview.html to ${here}`);
