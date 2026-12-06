// Renders Linaw launcher icons for the bare RN app (ISDA/android, ISDA/ios) and Expo-format files.
// Run: node docs/brand/build-app-icons.js  (needs the app-icon-gen skill's `npm --prefix scripts ci` for resvg)
const fs = require('fs'), path = require('path');
const { Resvg } = require(path.resolve(__dirname, '../../.claude/skills/app-icon-gen/scripts/node_modules/@resvg/resvg-js'));
const ROOT = path.resolve(__dirname, '../..');
const LAGOON = '#005A9C', WHITE = '#FFFFFF';

// Mark geometry, 1024 canvas, disc centred r300 (same as linaw-icon spec).
const WAVE = 'M196 404 C248 368 300 368 352 404 S456 440 508 404 S612 368 664 404 S768 440 828 404';
const FISH = 'M326 590 C326 520 520 450 640 566 L724 504 Q694 590 724 676 L640 614 C520 730 326 660 326 590 Z';
const EYE = { cx: 388, cy: 572, r: 18 };
const scaleAbout = (s) => `translate(512 512) scale(${s}) translate(-512 -512)`;
const markColour = (s) => `<g transform="${scaleAbout(s)}">
  <clipPath id="d"><circle cx="512" cy="512" r="300"/></clipPath>
  <circle cx="512" cy="512" r="300" fill="${WHITE}"/>
  <path clip-path="url(#d)" d="${WAVE}" fill="none" stroke="${LAGOON}" stroke-width="44"/>
  <path d="${FISH}" fill="${LAGOON}"/><circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${WHITE}"/></g>`;
// Single-colour silhouette with real cut-outs (for Android 13 themed icons).
const markMono = (s, colour = WHITE) => `<defs><mask id="m"><circle cx="512" cy="512" r="300" fill="#fff"/>
  <path d="${WAVE}" fill="none" stroke="#000" stroke-width="44"/><path d="${FISH}" fill="#000"/>
  <circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#fff"/></mask></defs>
  <g transform="${scaleAbout(s)}"><rect width="1024" height="1024" fill="${colour}" mask="url(#m)"/></g>`;
const svg = (body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${bg || ''}${body}</svg>`;
const full = svg(markColour(1), `<rect width="1024" height="1024" fill="${LAGOON}"/>`);
const square = svg(markColour(0.86), `<rect x="0" y="0" width="1024" height="1024" rx="180" fill="${LAGOON}"/>`);
const round = svg(markColour(0.86), `<circle cx="512" cy="512" r="512" fill="${LAGOON}"/>`);
// Adaptive: 108dp canvas, ~72dp visible, 66dp safe circle. Disc ~46dp -> 0.727 of the 600px disc.
const fgScale = (46 / 108 * 1024) / 600;
const adaptiveFg = svg(markColour(fgScale));
const adaptiveMono = svg(markMono(fgScale));

function png(svgText, size, out) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng());
}

// Android
const res = path.join(ROOT, 'ISDA/android/app/src/main/res');
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(dens)) {
  png(square, 48 * k, `${res}/mipmap-${d}/ic_launcher.png`);
  png(round, 48 * k, `${res}/mipmap-${d}/ic_launcher_round.png`);
  png(adaptiveFg, 108 * k, `${res}/mipmap-${d}/ic_launcher_foreground.png`);
  png(adaptiveMono, 108 * k, `${res}/mipmap-${d}/ic_launcher_monochrome.png`);
}
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
fs.mkdirSync(`${res}/mipmap-anydpi-v26`, { recursive: true });
fs.writeFileSync(`${res}/mipmap-anydpi-v26/ic_launcher.xml`, adaptiveXml);
fs.writeFileSync(`${res}/mipmap-anydpi-v26/ic_launcher_round.xml`, adaptiveXml);
fs.writeFileSync(`${res}/values/ic_launcher_background.xml`,
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${LAGOON}</color>\n</resources>\n`);

// iOS: full-bleed, opaque, the system applies the mask.
const set = path.join(ROOT, 'ISDA/ios/ISDA/Images.xcassets/AppIcon.appiconset');
const contents = JSON.parse(fs.readFileSync(`${set}/Contents.json`, 'utf8'));
for (const img of contents.images) {
  const pt = parseFloat(img.size), sc = parseInt(img.scale), px = Math.round(pt * sc);
  img.filename = `AppIcon-${img.size.split('x')[0]}@${sc}x.png`;
  png(full, px, `${set}/${img.filename}`);
}
fs.writeFileSync(`${set}/Contents.json`, JSON.stringify(contents, null, 2) + '\n');

// Expo-format files, for an Expo build (app.json "icon", "android.adaptiveIcon", splash plugin, web favicon).
const expo = path.join(__dirname, 'expo');
png(full, 1024, `${expo}/icon.png`);
png(adaptiveFg, 1024, `${expo}/adaptive-icon.png`);
png(adaptiveMono, 1024, `${expo}/adaptive-icon-monochrome.png`);
png(svg(markColour(1).replace(/#FFFFFF/g, 'TMP').replace(/#005A9C/g, WHITE).replace(/TMP/g, LAGOON)
  .replace(`fill="${LAGOON}"/>\n  <path clip`, `fill="${LAGOON}"/>\n  <path clip`)), 1024, `${expo}/splash-icon.png`);
png(svg(markColour(1).replace(/#FFFFFF/g, 'TMP').replace(/#005A9C/g, '#000000').replace(/TMP/g, '#4DA3E8')), 1024, `${expo}/splash-icon-dark.png`);
png(full, 48, `${expo}/favicon.png`);

// Review sheet
const tile = (file, x, y, s, bg) => `<rect x="${x - 10}" y="${y - 10}" width="${s + 20}" height="${s + 20}" fill="${bg}"/><image href="data:image/png;base64,${fs.readFileSync(file).toString('base64')}" x="${x}" y="${y}" width="${s}" height="${s}"/>`;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="300"><defs><clipPath id="c1"><circle cx="740" cy="130" r="90"/></clipPath><clipPath id="c2"><circle cx="950" cy="130" r="90"/></clipPath></defs><rect width="1240" height="300" fill="#F5F5F7"/>
${tile(`${set}/AppIcon-60@3x.png`, 20, 40, 180, '#F5F5F7')}
${tile(`${res}/mipmap-xxxhdpi/ic_launcher.png`, 230, 40, 180, '#F5F5F7')}
${tile(`${res}/mipmap-xxxhdpi/ic_launcher_round.png`, 440, 40, 180, '#F5F5F7')}
<circle cx="740" cy="130" r="90" fill="${LAGOON}"/><image href="data:image/png;base64,${fs.readFileSync(`${res}/mipmap-xxxhdpi/ic_launcher_foreground.png`).toString('base64')}" x="605" y="-5" width="270" height="270" clip-path="url(#c1)"/>
<circle cx="950" cy="130" r="90" fill="#3F4E5A"/><image href="data:image/png;base64,${fs.readFileSync(`${res}/mipmap-xxxhdpi/ic_launcher_monochrome.png`).toString('base64')}" x="815" y="-5" width="270" height="270" clip-path="url(#c2)"/>
<rect x="1060" y="40" width="160" height="180" fill="#FFFFFF"/><image href="data:image/png;base64,${fs.readFileSync(`${expo}/splash-icon.png`).toString('base64')}" x="1090" y="80" width="100" height="100"/>
<g font-family="sans-serif" font-size="14" fill="#424245"><text x="20" y="260">iOS 60@3x</text><text x="230" y="260">Android legacy</text><text x="440" y="260">Android round</text><text x="650" y="260">Adaptive (72dp visible)</text><text x="860" y="260">Themed (monochrome)</text><text x="1060" y="260">Splash</text></g></svg>`;
png(sheet, 1240, path.join(__dirname, 'app-icons-sheet.png'));
console.log('done; adaptive fg scale', fgScale.toFixed(3));
