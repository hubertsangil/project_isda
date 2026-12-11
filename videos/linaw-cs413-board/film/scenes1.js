// Scenes 1 to 4: opening, problem, architecture, components. Sentence indices match docs/shotlist.md.
(() => {
  const { U, COLOR: K, icon, fish, glyph, part, add, T, sub, tag, card, rowHtml, wellIcon, fcam, phone, padd, bubblesBG } = HH;
  const { put, sp, clamp, lerp } = C, B = HH.B;
  const swatches = (w = 80, h = 90) => `<div style="display:flex;gap:6px">${U.FU.map((c) => `<i style="display:block;width:${w}px;height:${h}px;border-radius:14px;background:${c}"></i>`).join('')}</div>`;
  const tile = (id, s) => `<div style="width:${s}px;height:${s}px;border-radius:28px;background:${U.TINT[id]};display:flex;align-items:center;justify-content:center">${fish(id, s * 0.86)}</div>`;

  // ------------------------------------------------------------------ 1. Opening: Lagoon brand surface, bubbles, three face-cams
  part('1', {
    bg: K.brand, dark: true,
    build(S, L) {
      T(S, 'Good day.', { x: 120, y: 110, size: 150, in: 0.3, out: L(1) - 0.1, color: '#fff' });
      ['SANGIL', 'BUSQUE', 'CUASAY'].forEach((who, i) => fcam(S, { who, x: 220 + i * 520, y: 400, w: 440, h: 380, in: 0.5 + i * 0.12, out: L(2) - 0.15 }));
      T(S, 'CS 413 final project', { x: 120, y: 110, size: 110, in: L(1), out: L(2) - 0.1, color: '#fff' });
      // the logo builds
      add(S, HH.mark('m1'), { x: 120, y: 150, w: 380, h: 380, in: L(2), out: L(6) - 0.1, kind: 'grow', s0: 0.5, css: 'filter:drop-shadow(0 16px 30px rgba(10,30,60,.35))' });
      add(S, U.wordHtml, { x: 560, y: 250, in: L(2) + 0.25, out: L(6) - 0.1, kind: 'rise', sp: 'heavy' });
      sub(S, 'Image-based Water Assessment and Fish Habitat Suitability Mapping System', { x: 120, y: 620, w: 1120, size: 46, color: K.mist, in: L(2) + 0.6, out: L(5) - 0.1 });
      fcam(S, { who: 'SANGIL', round: true, w: 230, x: 1520, y: 700, in: L(2), out: L(3) - 0.2, role: false });
      // Android and iOS, a phone, the camera
      const ph = phone(S, { x: 1300, y: 70, in: L(3), out: L(6) - 0.1, views: [[0, 'home'], [L(4), 'camera', 'push']] });
      tag(S, `${icon('phone', 34, '#fff')} Android`, { brand: true, x: 120, y: 780, in: L(3) + 0.1, out: L(6) - 0.1 });
      tag(S, `${icon('phone', 34, '#fff')} iOS`, { brand: true, x: 420, y: 780, in: L(3) + 0.3, out: L(6) - 0.1 });
      sub(S, 'Point at water. See which fish can live in it.', { x: 120, y: 870, w: 1000, size: 40, color: K.mist, in: L(4) + 0.2, out: L(6) - 0.1 });
      // five ranked fish fly out of the phone
      ['tilapia_nile', 'milkfish', 'catfish_african', 'snakehead_striped', 'carp_common'].forEach((id, i) => add(S, tile(id, 150), { x: 120 + i * 180, y: 600, in: L(5) + 0.15 * i, out: L(6) - 0.1, kind: 'fly', fx: 1050 - i * 180, fy: -60 }));
      // old name and what the name means
      card(S, { x: 200, y: 280, w: 640, h: 440, in: L(6), out: L(7) - 0.1, html: `<div class="cap" style="color:${K.slate}">Project</div><div style="font-size:190px;font-weight:700;letter-spacing:-0.04em;line-height:1;margin-top:30px">ISDA</div><div style="font-size:40px;color:${K.slate};margin-top:24px">The documentation name</div>` });
      tag(S, 'formerly Project ISDA', { brand: true, x: 120, y: 790, in: L(6) + 0.2 });
      card(S, { x: 1000, y: 260, w: 760, h: 500, in: L(7), out: L(8) - 0.1, html: `<div style="display:flex;justify-content:center;margin-top:20px">${fish('tilapia_nile', 400)}</div><div style="position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center">${icon('close', 330, '#D55E00', 1.6)}</div>` });
      sub(S, 'The app does not identify fish from photos.', { x: 1000, y: 800, w: 760, size: 42, color: '#fff', in: L(7) + 0.4, out: L(8) - 0.1 });
      T(S, 'Linaw means clarity.', { x: 120, y: 220, size: 130, w: 1700, in: L(8), color: '#fff' });
      add(S, swatches(78, 100), { x: 120, y: 520, in: L(8) + 0.3, kind: 'slide', dx: -300 });
      sub(S, 'Clarity, in Filipino. The 21 colours of water on the Forel-Ule scale.', { x: 120, y: 680, w: 1500, size: 42, color: K.mist, in: L(8) + 0.6 });
      fcam(S, { who: 'SANGIL', round: true, w: 230, x: 1520, y: 700, in: L(8), role: false });
    },
  });

  // ------------------------------------------------------------------ 2. Problem, objectives, scope: ink pond, then a paper circle
  part('2', {
    bg: K.dark, dark: true,
    build(S, L) {
      const W2 = 1920;
      T(S, 'Wrong species, slow fish.', { x: 120, y: 110, size: 104, w: 1100, in: L(0) - 0.1, out: L(3) - 0.2, color: '#EEF3F0' });
      const fishEl = add(S, fish('tilapia_nile', 560), { x: 1180, y: 250, in: L(0), out: L(3) - 0.2, kind: 'still' });
      S.fx.push((t) => { const k = clamp((t - L(0)) / (L(2) + 2 - L(0))); put(fishEl, { y: 170 * k * k, filter: `grayscale(${k}) brightness(${1 - 0.25 * k})` }); });
      // two ranges, the fish marker leaves the green band
      const rng = (label, unit, a, b, y, at) => card(S, { dark: true, x: 120, y, w: 960, h: 190, in: at, out: L(3) - 0.2, pad: 28, html: `<div style="font-size:38px;font-weight:600;display:flex;justify-content:space-between"><span>${label}</span><span style="color:${K.dim};font-weight:500">${unit}</span></div><div style="position:relative;height:26px;border-radius:13px;background:#2A3B38;margin-top:34px"><div style="position:absolute;left:${a}%;width:${b - a}%;top:0;bottom:0;border-radius:13px;background:#009E73"></div></div>` });
      rng('Temperature', '0 to 45 °C', 38, 66, 420, L(1));
      rng('Salinity', '0 to 35 ppt', 0, 18, 640, L(1) + 0.6);
      const mk = (y, x0, x1, at) => { const m = add(S, icon('droplet', 50, '#fff', 2.2), { x: 120, y, in: at, out: L(3) - 0.2, kind: 'still' }); S.fx.push((t) => put(m, { x: 148 + lerp(x0, x1, clamp((t - (L(1) + 1.4)) / 3.2)) * 9.6 })); };
      mk(486, 52, 90, L(1) + 0.8); mk(706, 8, 62, L(1) + 1.2);
      tag(S, `${icon('close', 32, '#D55E00', 2.4)} No water test kit`, { dark: true, x: 120, y: 880, in: L(2) });
      sub(S, 'Most small growers cannot buy test equipment.', { x: 560, y: 892, w: 900, size: 36, in: L(2) + 0.3, out: L(3) - 0.2 });
      // the paper circle opens
      const disc = add(S, '', { x: 960 - 1500, y: 540 - 1500, w: 3000, h: 3000, in: L(3) - 0.15, kind: 'still', css: `border-radius:50%;background:${K.paper}` });
      S.fx.push((t) => put(disc, { s: 0.001 + 0.999 * sp(t, B(L(3) - 0.15), 'default') }));
      T(S, 'Three objectives', { x: 120, y: 90, size: 104, in: L(3), color: K.ink, out: L(7) - 0.2 });
      const obj = (n, x, title, body, extra, at) => card(S, { x, y: 300, w: 520, h: 640, in: at, out: L(7) - 0.2, html: `<div style="font-size:40px;font-weight:700;color:${K.lagoon}">${n}</div><div style="font-size:50px;font-weight:700;letter-spacing:-0.02em;line-height:1.1;margin:10px 0 18px">${title}</div><div style="font-size:36px;line-height:1.3;color:${K.slate}">${body}</div><div style="margin-top:36px">${extra}</div>` });
      obj(1, 120, 'Water colour', 'Forel-Ule scale, 21 steps, from one photo.', `<div style="display:flex;flex-wrap:wrap;gap:6px">${U.FU.map((c) => `<i style="display:block;width:56px;height:56px;border-radius:12px;background:${c}"></i>`).join('')}</div>`, L(4));
      obj(2, 700, 'Habitat Suitability Index', 'HSI for five Philippine fish species.', `<div style="display:flex;gap:10px">${U.SPECIES.map((s) => tile(s.id, 82)).join('')}</div>`, L(5));
      obj(3, 1280, 'Map and export', 'Each survey on a map. GeoJSON for QGIS and ArcGIS.', `<div style="display:flex;gap:12px;align-items:center">${icon('location', 60, K.lagoon, 2)}<span class="tag">QGIS</span><span class="tag">ArcGIS</span></div>`, L(6));
      // who uses it
      [['user', 'Fishpond operators'], ['shield', 'LGU fisheries officers'], ['book', 'Fisheries students']].forEach(([ic, label], i) =>
        card(S, { x: 120 + i * 590, y: 380, w: 540, h: 360, in: L(7) + i * 0.25, out: L(8) - 0.1, html: `${wellIcon(ic, { size: 120 })}<div style="font-size:48px;font-weight:700;line-height:1.1;margin-top:34px;letter-spacing:-0.02em">${label}</div>` }));
      T(S, 'Who uses Linaw', { x: 120, y: 160, size: 80, in: L(7), out: L(8) - 0.1, color: K.ink });
      // offline
      card(S, { x: 120, y: 340, w: 1000, h: 440, in: L(8), out: L(9) - 0.1, html: `<div style="display:flex;align-items:center;gap:40px">${wellIcon('wifiOff', { size: 150 })}<div><div style="font-size:64px;font-weight:700;letter-spacing:-0.03em;line-height:1.05">All analysis is on the phone.</div><div style="font-size:40px;color:${K.slate};margin-top:18px">No network connection needed.</div></div></div>` });
      // does / does not
      card(S, { x: 120, y: 240, w: 780, h: 640, in: L(9), html: `<div class="cap" style="color:${K.lagoon};font-size:26px">Linaw does</div>${[['Water colour', 'Forel-Ule class'], ['Habitat suitability', 'five species'], ['Map and GeoJSON', 'every survey']].map(([a, b]) => `<div style="margin-top:34px;display:flex;gap:20px;align-items:center">${glyph('highly', 54)}<div><div style="font-size:44px;font-weight:700;line-height:1.1">${a}</div><div style="font-size:34px;color:${K.slate}">${b}</div></div></div>`).join('')}` });
      card(S, { x: 980, y: 240, w: 780, h: 640, in: L(9) + 0.35, html: `<div class="cap" style="color:#8A3B00;font-size:26px">Linaw does not measure</div>${['Dissolved oxygen', 'pH', 'Chemical contaminants'].map((a) => `<div style="margin-top:34px;display:flex;gap:20px;align-items:center">${glyph('unsuitable', 54)}<div style="font-size:44px;font-weight:700;line-height:1.1">${a}</div></div>`).join('')}` });
    },
  });

  // ------------------------------------------------------------------ 3. System architecture
  part('3', {
    bg: K.paper,
    build(S, L) {
      fcam(S, { who: 'BUSQUE', x: 120, y: 180, w: 380, h: 460, in: L(0) - 0.1, out: L(2) - 0.15 });
      ['HSI engine', 'Local database', 'GeoJSON export'].forEach((n, i) => card(S, { x: 620, y: 200 + i * 160, w: 640, h: 130, in: L(1) + i * 0.3, out: L(2) - 0.15, pad: 26, html: `<div style="font-size:46px;font-weight:700;letter-spacing:-0.02em;line-height:1.2">${['Wrote the', 'Wrote the', 'Wrote the'][i]} ${n}</div>` }));
      T(S, 'Layered MVC, offline first', { x: 120, y: 70, size: 76, in: L(2), w: 1500 });
      // device frame
      add(S, `<div style="position:absolute;left:36px;bottom:-34px;padding:6px 20px;border-radius:999px;background:${K.ink};color:#fff;font-size:30px;font-weight:600">On the phone</div>`, { x: 120, y: 210, w: 1090, h: 650, in: L(2), kind: 'grow', s0: 0.94, css: `border:6px solid ${K.ink};border-radius:56px;background:rgba(255,255,255,.4)` });
      const band = (i, key, label, chips, at) => card(S, { x: 170, y: 250 + i * 190, w: 990, h: 160, in: at, pad: 26, html: `<div style="display:flex;align-items:center;gap:26px;height:100%"><div style="width:230px;font-size:30px;font-weight:700;color:${K.lagoon};letter-spacing:.02em">${key}</div><div style="flex:1"><div style="font-size:42px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">${label}</div><div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap">${chips.map((c) => `<span class="tag" style="height:44px;font-size:26px;padding:0 18px">${c}</span>`).join('')}</div></div></div>` });
      band(0, 'VIEW', 'React Native screens', ['Capture', 'Results', 'Map'], L(2) + 0.2);
      band(1, 'CONTROLLER', 'TypeScript services', ['Assessment flow', 'Optical', 'HSI engine'], L(2) + 0.5);
      band(2, 'MODEL', 'SQLite database', ['Repository functions only'], L(2) + 0.8);
      const ring = (i, a, b) => add(S, '', { x: 160, y: 240 + i * 190, w: 1010, h: 180, in: a, out: b, kind: 'still', css: `border:8px solid ${K.lagoon};border-radius:34px` });
      ring(0, L(3), L(4) - 0.1); ring(1, L(4), L(5) - 0.1); ring(2, L(5), L(6) - 0.1);
      tag(S, `${icon('lock', 34, '#fff')} Only repository functions · parameterized SQL`, { dark: true, x: 330, y: 585, in: L(6), out: L(7) - 0.1 });
      // Supabase
      const cloud = card(S, { x: 1290, y: 210, w: 510, h: 270, in: L(7), out: L(14) - 0.1, html: `<div style="display:flex;gap:20px;align-items:center">${wellIcon('cloud', { size: 96 })}<div style="font-size:48px;font-weight:700;letter-spacing:-0.02em">Supabase</div></div><div style="font-size:34px;color:${K.slate};margin-top:22px">The cloud part</div>` });
      ['Sign-in', 'Species profile updates', 'Optional backup'].forEach((c, i) => tag(S, c, { x: 1290, y: 510 + i * 70, in: L(8) + i * 0.4, out: L(14) - 0.1 }));
      // the data flow
      [['Camera + GPS', 'photo and position', 'camera'], ['Optical service', 'water colour', 'sun'], ['HSI engine', 'scores for 5 species', 'fish'], ['One SQLite transaction', 'survey + 5 results', 'folder']].forEach(([a, b, ic], i) =>
        card(S, { x: 120 + i * 440, y: 890, w: 410, h: 150, in: [L(9), L(10), L(11), L(12)][i], pad: 22, html: `<div style="display:flex;gap:16px;align-items:center">${wellIcon(ic, { size: 76 })}<div><div style="font-size:32px;font-weight:700;line-height:1.1">${a}</div><div style="font-size:27px;color:${K.slate}">${b}</div></div></div>` }));
      // the transaction: six rows, then one fails
      const rows = card(S, { x: 1290, y: 520, w: 510, h: 330, in: L(12) + 0.3, out: L(14) - 0.1, pad: 22, html: `<div style="font-size:28px;font-weight:700;color:${K.slate};margin-bottom:12px">BEGIN TRANSACTION</div>${['survey', 'rec 1', 'rec 2', 'rec 3', 'rec 4', 'rec 5'].map((r, i) => `<div data-row style="display:flex;justify-content:space-between;height:36px;font-size:28px;font-weight:600"><span>${r}</span><span style="color:${K.lagoon}">written</span></div>`).join('')}` });
      add(S, `<div style="font-size:30px;font-weight:700;color:#8A3B00;background:#FBE9DD;border-radius:16px;padding:8px 18px;display:inline-flex;gap:10px;align-items:center">${icon('warning', 30, '#8A3B00', 2.2)}write failed: nothing saved</div>`, { x: 1290, y: 815, in: L(13), out: L(14) - 0.1 });
      add(S, '', { x: 1290, y: 520, w: 510, h: 330, in: L(13), out: L(14) - 0.1, kind: 'still', css: 'border:8px solid #D55E00;border-radius:32px' });
      // weak signal, everything is on the phone
      card(S, { x: 1290, y: 210, w: 510, h: 270, in: L(14), out: L(16) + 1, html: `<div style="display:flex;gap:20px;align-items:center">${wellIcon('wifiOff', { size: 96 })}<div style="font-size:44px;font-weight:700;line-height:1.1">Weak signal at fishponds</div></div>` });
      add(S, '', { x: 120, y: 210, w: 1090, h: 650, in: L(15), kind: 'still', css: `border:10px solid ${K.lagoon};border-radius:56px` });
      T(S, 'Offline.', { x: 1290, y: 600, size: 150, in: L(16), color: K.lagoon, out: 1e9 });
    },
  });

  // ------------------------------------------------------------------ 4. Reused and custom components
  part('4', {
    bg: K.paper,
    build(S, L) {
      T(S, 'Reused or custom-built', { x: 120, y: 60, size: 76, in: L(0) - 0.1, w: 1500 });
      add(S, `<div class="cap" style="font-size:28px;color:${K.lagoon}">5 reused</div>`, { x: 120, y: 190, in: L(0), kind: 'rise' });
      const re = [['RN', 'React Native', 'One code base for Android and iOS', 'phone', 1], ['SQL', 'op-sqlite', 'Fast database, works offline', 'folder', 2], ['MAP', 'MapLibre + OpenFreeMap', 'Map and offline areas, no cost', 'map', 3], ['SB', 'Supabase client', 'Sign-in: too risky to write ourselves', 'lock', 4], ['CAM', 'Vision Camera + Skia', 'Take the photo, read its pixels', 'camera', 5]];
      const rowY = (i) => 215 + i * 138;
      re.forEach(([, name, why, ic, k], i) => card(S, { x: 120, y: rowY(i), w: 840, h: 124, in: L(k), pad: 20, html: `<div style="display:flex;gap:22px;align-items:center;height:100%">${wellIcon(ic, { size: 76 })}<div><div style="font-size:38px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">${name}</div><div style="font-size:28px;color:${K.slate};line-height:1.2">${why}</div></div></div>` }));
      add(S, `<div class="cap" style="font-size:28px;color:${K.lagoon}">5 custom-built</div>`, { x: 1020, y: 190, in: L(6), kind: 'rise' });
      ['Optical analysis', 'HSI engine', 'GeoJSON serializer', 'Assessment flow', 'Capture screen'].forEach((n, i) => card(S, { x: 1020, y: rowY(i), w: 780, h: 124, in: L(6) + 0.25 * i, pad: 20, html: `<div style="display:flex;gap:22px;align-items:center;height:100%">${wellIcon(['sun', 'fish', 'share', 'sliders', 'camera'][i], { size: 76, bg: '#D9ECEA', color: '#2E5650' })}<div style="font-size:40px;font-weight:700;letter-spacing:-0.02em">${n}</div></div>` }));
      ['tilapia_nile', 'milkfish', 'catfish_african', 'snakehead_striped', 'carp_common'].forEach((id, i) => add(S, tile(id, 130), { x: 1020 + i * 160, y: 925, in: L(7) + 0.2 * i, kind: 'slide', dx: -400, out: L(8) - 0.1 }));
      sub(S, 'No library does this for Philippine fish.', { x: 120, y: 935, w: 900, size: 36, in: L(7), out: L(8) - 0.1 });
      // thin service sleeves round each reused tile
      re.forEach((_, i) => add(S, `<div style="position:absolute;right:16px;top:-18px;padding:2px 16px;border-radius:999px;background:${K.lagoon};color:#fff;font-size:26px;font-weight:700">service</div>`, { x: 108, y: rowY(i) - 8, w: 864, h: 138, in: L(8) + 0.15 * i, kind: 'still', css: `border:6px solid ${K.lagoon};border-radius:36px` }));
      // test or replace one library alone: the map row slides out, a stand-in slides in, the real one returns
      const swapIn = L(9) + 0.2, swapBack = L(9) + 2.2;
      add(S, '', { x: 108, y: rowY(2) - 12, w: 864, h: 148, in: swapIn, out: swapBack, kind: 'still', css: `background:${K.paper};border-radius:36px` });
      card(S, { x: 120, y: rowY(2), w: 840, h: 124, in: swapIn + 0.15, out: swapBack, kind: 'slide', dx: 500, pad: 20, html: `<div style="display:flex;gap:22px;align-items:center;height:100%">${wellIcon('map', { size: 76, bg: '#EBEAE3', color: K.slate })}<div><div style="font-size:38px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">Test stand-in</div><div style="font-size:28px;color:${K.slate}">Same service, a different map</div></div></div>` });
      card(S, { x: 120, y: rowY(2), w: 840, h: 124, in: swapBack, kind: 'slide', dx: 500, pad: 20, html: `<div style="display:flex;gap:22px;align-items:center;height:100%">${wellIcon('map', { size: 76 })}<div><div style="font-size:38px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">MapLibre + OpenFreeMap</div><div style="font-size:28px;color:${K.slate}">Back again, nothing else changed</div></div></div>` });
    },
  });
})();
