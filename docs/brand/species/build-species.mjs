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
const { fishArt, speciesTints, SPECIES_IDS, FISH_GRID } = await import(pathToFileURL(source).href);

const NAMES = {
  tilapia_nile: ['Nile Tilapia', 'Tilapia', 'Oreochromis niloticus'],
  milkfish: ['Milkfish', 'Bangus', 'Chanos chanos'],
  catfish_african: ['African Catfish', 'Hito', 'Clarias gariepinus'],
  snakehead_striped: ['Striped Snakehead', 'Dalag', 'Channa striata'],
  carp_common: ['Common Carp', 'Carpa', 'Cyprinus carpio'],
};

let clips = [];
const shape = s => {
  const path = `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.strokeWidth ?? 1}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.opacity != null ? ` opacity="${s.opacity}"` : ''}/>`;
  if (!s.clip) return path;
  const id = `clip-${clips.length}`;
  clips.push(`<clipPath id="${id}"><path d="${s.clip}"/></clipPath>`);
  return `<g clip-path="url(#${id})">${path}</g>`;
};

function svg(id, { tint } = {}) {
  const art = fishArt[id];
  const { width, height } = FISH_GRID;
  clips = [];
  const fins = art.fins.map(shape).join('');
  const tail = art.tail.map(shape).join('');
  const skin = art.skin.map(shape).join('');
  const face = art.face.map(shape).join('');
  // Clip ids must be unique per document: the preview inlines all five.
  const uniq = str => str.replace(/clip-(\d+)/g, `clip-${id}-$1`);
  return uniq([
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 2}" height="${height * 2}">`,
    `<title>${NAMES[id]?.[0] ?? id}</title>`,
    `<defs><clipPath id="body-${id}"><path d="${art.body}"/></clipPath>${clips.join('')}</defs>`,
    tint ? `<rect width="${width}" height="${height}" rx="24" fill="${tint}"/>` : '',
    `<g id="fins">${fins}</g>`,
    `<g id="tail" data-pivot="${art.pivot.join(',')}">${tail}</g>`,
    `<path d="${art.body}" fill="${art.bodyFill}"/>`,
    `<g clip-path="url(#body-${id})">${skin}</g>`,
    `<g id="face">${face}</g>`,
    '</svg>',
  ].join(''));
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
