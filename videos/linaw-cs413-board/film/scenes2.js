// Scenes 5a to 5g: the demonstration. A phone on the right, one idea at a time on the left.
(() => {
  const { U, COLOR: K, icon, fish, glyph, part, add, T, sub, tag, card, wellIcon, fcam, phone, padd, tap } = HH;
  const { put, sp, clamp, lerp } = C, B = HH.B;
  const PX = 1250, PY = 60;
  const tile = (id, s) => `<div style="width:${s}px;height:${s}px;border-radius:24px;background:${U.TINT[id]};display:flex;align-items:center;justify-content:center;flex:none">${fish(id, s * 0.86)}</div>`;
  /** Left-column idea: one tile at a time, in and out on sentences. */
  const idea = (S, o) => card(S, { x: 120, y: o.y ?? 330, w: o.w ?? 900, h: o.h ?? 330, pad: 34, ...o, html: `<div style="display:flex;gap:28px;align-items:center">${o.ic ? wellIcon(o.ic, { size: 110, bg: o.bg, color: o.color }) : ''}<div><div style="font-size:${o.size ?? 54}px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">${o.title}</div>${o.body ? `<div style="font-size:36px;line-height:1.3;color:${K.slate};margin-top:14px">${o.body}</div>` : ''}</div></div>${o.extra || ''}` });
  const intro = (S, L, who, name, role, mods, until) => {
    fcam(S, { who, x: 120, y: 150, w: 380, h: 460, in: L(0) - 0.1, out: L(until) - 0.15 });
    mods.forEach((m, i) => card(S, { x: 580, y: 170 + i * 120, w: 520, h: 100, pad: 20, in: L(1) + 0.3 * i, out: L(until) - 0.15, html: `<div style="font-size:40px;font-weight:700;letter-spacing:-0.02em;line-height:1.3">${m}</div>` }));
  };
  const head = (S, text, at, out) => T(S, text, { x: 120, y: 80, size: 70, w: 1000, in: at, out });

  // 5a. Sign-in and offline session
  part('5a', {
    build(S, L) {
      intro(S, L, 'CUASAY', 'Genesis Cuasay', 'Back-end', ['Authentication', 'Optical analysis', 'Species profiles', 'Backup'], 2);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'auth'], [L(3) + 0.3, 'shade', 'rise'], [L(3) + 2.4, 'launcher', 'cut'], [L(4) - 0.1, 'home', 'cut']] });
      tap(ph, 195, 520, L(2) - 0.3);
      idea(S, { in: L(2), out: L(3) - 0.1, title: 'Session in the Keychain or Keystore', body: 'The Supabase session stays on the phone, in secure storage.', ic: 'lock', y: 300 });
      tag(S, `${icon('user', 34)} Supabase session`, { x: 160, y: 700, in: L(2) + 0.4, out: L(3) - 0.1, kind: 'fly', fx: 1000, fy: -200 });
      idea(S, { in: L(3), out: L(4) - 0.1, title: 'Airplane mode is on', body: 'Close the app. Open it again.', ic: 'wifiOff', brand: true, y: 300, h: 300 });
      idea(S, { in: L(4), title: 'The user stays signed in', body: 'No network. The session is still there.', ic: 'checkCircle', y: 300, h: 300 });
    },
  });

  // 5b. Geotagged photo capture
  part('5b', {
    build(S, L) {
      intro(S, L, 'SANGIL', 'Hubert San Gil', 'Front-end', ['Capture screen', 'Map'], 2);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'camera'], [L(5) - 0.2, 'reviewLight', 'cut']] });
      idea(S, { in: L(2), out: L(3) - 0.1, title: 'Put the water in the frame', body: 'The frame decides what the app reads.', ic: 'frame' });
      idea(S, { in: L(3), out: L(4) - 0.1, title: 'No water in the frame?', body: 'A hint shows at once. Move the phone.', ic: 'warning', bg: '#FFF1D2', color: '#5C3D00' });
      padd(ph, `<div style="padding:14px 20px;border-radius:18px;background:rgba(0,0,0,.55);color:#fff;font-size:20px;font-weight:600;line-height:1.3">Point the camera at water</div>`, { x: 40, y: 640, w: 310, in: L(3), out: L(4) - 0.1, kind: 'rise' });
      idea(S, { in: L(4), out: L(5) - 0.1, title: 'Wait for the GPS fix', body: '20 meters or better.', ic: 'locate', extra: `<div style="position:absolute;right:40px;bottom:30px"><span class="tag tag-lime" style="height:64px;font-size:32px">Location ready ±9 m</span></div>` });
      padd(ph, `<div style="padding:10px 16px;border-radius:16px;background:rgba(0,0,0,.55);color:#fff;font-size:20px;font-weight:600">Location ready ±9 m</div>`, { x: 78, y: 62, in: L(4) + 0.5, out: L(5) - 0.2, kind: 'rise' });
      card(S, { x: 120, y: 330, w: 900, h: 330, in: L(5), pad: 34, html: `<div style="font-size:42px;font-weight:700;letter-spacing:-0.02em;margin-bottom:24px">Light correction</div><div style="display:flex;gap:14px;padding:10px;border-radius:30px;background:${K.fill}"><div style="flex:1;height:110px;border-radius:22px;background:#fff;display:flex;align-items:center;justify-content:center;gap:16px;font-size:44px;font-weight:700;box-shadow:0 1px 3px rgba(15,30,28,.14)">${icon('sun', 46, K.ink, 2)} Sunny</div><div style="flex:1;height:110px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:16px;font-size:44px;font-weight:500;color:${K.slate}">${icon('cloud', 46, K.slate, 2)} Overcast</div></div>` });
    },
  });

  // 5c. Optical analysis
  part('5c', {
    build(S, L) {
      head(S, 'Optical analysis', L(0) - 0.1, L(3) - 0.1);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'checking'], [L(1) + 0.5, 'review', 'push'], [L(3) - 0.1, 'glare', 'push']] });
      // frame area only, glare removed
      card(S, { x: 120, y: 260, w: 900, h: 420, in: L(0), out: L(1) - 0.1, pad: 34, html: `<div style="display:flex;gap:44px;align-items:center"><div style="position:relative;width:300px;height:300px;border-radius:50%;background:#7BA654;border:10px solid ${K.ink};flex:none;overflow:hidden"><i style="position:absolute;left:70px;top:60px;width:40px;height:40px;border-radius:50%;background:#fff"></i><i style="position:absolute;left:180px;top:150px;width:56px;height:56px;border-radius:50%;background:#fff"></i></div><div><div style="font-size:50px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">Reads only the framed area</div><div style="font-size:36px;color:${K.slate};margin-top:14px">Glare pixels are removed first.</div></div></div>` });
      // hue angle over 21 colours
      card(S, { x: 120, y: 260, w: 1000, h: 420, in: L(1), out: L(3) - 0.1, pad: 34, html: `<div style="font-size:50px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">WACODI gives the hue angle</div><div style="font-size:36px;color:${K.slate};margin:10px 0 36px">The angle picks one of 21 Forel-Ule colours.</div><div style="display:flex;gap:4px">${U.FU.map((c) => `<i style="display:block;width:41px;height:96px;border-radius:10px;background:${c}"></i>`).join('')}</div>` });
      const needle = add(S, icon('chevronDown', 64, K.ink, 3), { x: 150, y: 590, in: L(1), out: L(3) - 0.1, kind: 'still' });
      S.fx.push((t) => put(needle, { x: 150 + 45 * lerp(0, 8, C.ease.inOut(clamp((t - L(1) - 0.3) / (L(2) + 1 - L(1) - 0.3)))) + (t < L(2) ? 70 * Math.sin((t - L(1)) * 4) * (1 - clamp((t - L(1)) / 2)) : 0) }));
      add(S, `<div style="display:flex;align-items:baseline;gap:20px"><span style="font-size:140px;font-weight:700;letter-spacing:-0.04em;line-height:1">FU 9</span><span style="font-size:42px;color:${K.slate};font-weight:600">class 1 to 21</span></div>`, { x: 130, y: 740, in: L(2), out: L(3) - 0.1, kind: 'rise' });
      // glare rejection
      card(S, { x: 120, y: 280, w: 900, h: 340, in: L(3), out: L(4) - 0.05, pad: 34, html: `<div style="display:flex;gap:40px;align-items:center"><div style="position:relative;width:280px;height:280px;border-radius:32px;background:#7BA654;border:10px solid #D55E00;overflow:hidden"><i style="position:absolute;left:30px;top:40px;width:220px;height:130px;border-radius:50%;background:rgba(255,255,255,.92)"></i></div><div><div style="font-size:54px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Too much glare</div><div style="font-size:36px;color:${K.slate};margin-top:14px">The app stops.</div></div></div>` });
      idea(S, { in: L(4), title: 'Retake. Nothing is saved.', body: 'The app asks for a new photo.', ic: 'refresh', y: 280, h: 340 });
      tap(ph, 195, 700, L(4) + 0.3);
    },
  });

  // 5d. Conditions and HSI results
  part('5d', {
    build(S, L) {
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'conditions'], [L(3) - 0.2, 'results', 'push'], [L(5), 'provenance', 'push']] });
      head(S, 'Conditions and results', L(0) - 0.1, L(3) - 0.1);
      card(S, { x: 120, y: 240, w: 450, h: 270, in: L(0), out: L(2) - 0.1, pad: 30, html: `<div style="font-size:30px;font-weight:700;color:${K.slate}">${icon('thermometer', 34, K.slate, 2)} Temperature</div><div style="font-size:120px;font-weight:700;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;line-height:1.1;margin-top:10px">29 °C</div>` });
      card(S, { x: 610, y: 240, w: 450, h: 270, in: L(0) + 0.3, out: L(2) - 0.1, pad: 30, html: `<div style="font-size:30px;font-weight:700;color:${K.slate}">${icon('droplet', 34, K.slate, 2)} Salinity</div><div style="font-size:120px;font-weight:700;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;line-height:1.1;margin-top:10px">0 ppt</div>` });
      card(S, { x: 120, y: 560, w: 940, h: 260, in: L(1), out: L(2) - 0.1, pad: 30, html: `<div style="font-size:40px;font-weight:700;margin-bottom:20px">Each value is recorded as</div><div style="display:flex;gap:14px;padding:10px;border-radius:30px;background:${K.fill}"><div style="flex:1;height:96px;border-radius:22px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:42px;font-weight:700;box-shadow:0 1px 3px rgba(15,30,28,.14)">Measured</div><div style="flex:1;height:96px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:42px;font-weight:500;color:${K.slate}">Assumed</div></div>` });
      tap(ph, 195, 500, L(1) + 0.4);
      card(S, { x: 120, y: 260, w: 1000, h: 380, in: L(2), out: L(3) - 0.1, pad: 40, html: `<div class="cap" style="font-size:26px;color:${K.lagoon}">Habitat Suitability Index</div><div style="font-size:112px;font-weight:700;letter-spacing:-0.035em;line-height:1.1;margin:24px 0 10px">HSI = √(T × S)</div><div style="font-size:38px;color:${K.slate}">temperature index × salinity index</div>` });
      // four classes
      card(S, { x: 120, y: 200, w: 1000, h: 560, in: L(3), out: L(5) - 0.1, pad: 36, html: `<div style="font-size:44px;font-weight:700;margin-bottom:20px">Four classes</div>${['highly', 'moderately', 'marginally', 'unsuitable'].map((c) => `<div style="display:flex;gap:24px;align-items:center;height:96px;font-size:46px;font-weight:600">${glyph(c, 56)}<span>${U.CLASS_LABEL[c]}</span></div>`).join('')}` });
      tag(S, `${icon('check', 34, '#fff', 2.4)} Equal scores show as equal`, { dark: true, x: 120, y: 810, in: L(4), out: L(5) - 0.1 });
      card(S, { x: 120, y: 230, w: 1000, h: 330, in: L(5), pad: 36, html: `<div style="display:flex;gap:26px;align-items:center">${wellIcon('info', { size: 100 })}<div><div style="font-size:52px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">The Forel-Ule class does not change the score</div></div></div>` });
      sub(S, 'No published source connects water colour to these five species.', { x: 120, y: 620, w: 1000, size: 40, in: L(6), color: K.ink });
    },
  });

  // 5e. Survey history and GeoJSON export
  part('5e', {
    build(S, L) {
      head(S, 'Survey history', L(0) - 0.1, L(2) - 0.1);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'history'], [L(1) - 0.2, 'detail', 'push']] });
      idea(S, { in: L(0), out: L(1) - 0.1, title: 'The survey is in History', body: 'It is the newest card in the list.', ic: 'history', y: 250 });
      idea(S, { in: L(1), out: L(2) - 0.1, title: 'Add a note. Or delete it.', body: 'The user decides what to keep.', ic: 'note', y: 250 });
      tap(ph, 195, 640, L(1) + 0.5);
      card(S, { x: 120, y: 200, w: 1000, h: 250, in: L(2), out: L(3) + 0.3, pad: 34, html: `<div style="display:flex;gap:28px;align-items:center">${wellIcon('share', { size: 110 })}<div><div style="font-size:54px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Export 3 surveys</div><div class="mono" style="font-size:36px;color:${K.slate};margin-top:12px">surveys.geojson</div></div></div>` });
      // the file opens in QGIS: three points on a basemap
      const map = card(S, { x: 120, y: 480, w: 1000, h: 520, in: L(3), pad: 0, html: `<div style="position:absolute;inset:0;border-radius:32px;overflow:hidden;background:#A9CDEB"><i style="position:absolute;left:60px;top:90px;width:360px;height:240px;border-radius:40px;background:#F4F3EE"></i><i style="position:absolute;left:520px;top:60px;width:420px;height:200px;border-radius:40px;background:#F4F3EE"></i><i style="position:absolute;left:380px;top:320px;width:500px;height:170px;border-radius:40px;background:#F4F3EE"></i><div style="position:absolute;left:0;right:0;top:0;height:64px;background:${K.ink};color:#fff;font-size:30px;font-weight:600;display:flex;align-items:center;padding:0 24px">QGIS · surveys.geojson</div></div>` });
      [[260, 260], [620, 220], [560, 400]].forEach(([x, y], i) => add(S, icon('location', 110, K.lagoon, 2), { x: 120 + x, y: 480 + y - 40, in: L(3) + 0.3 + 0.35 * i, kind: 'drop', dy: 260, css: 'filter:drop-shadow(0 8px 10px rgba(15,30,28,.3))' }));
    },
  });

  // 5f. GIS habitat map
  part('5f', {
    build(S, L) {
      head(S, 'Habitat map', L(0) - 0.1, L(1) - 0.1);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'map'], [L(1) + 0.2, 'areas', 'push']] });
      idea(S, { in: L(0), out: L(1) - 0.1, title: 'Each survey is a pin', body: 'It shows the top species and the photo.', ic: 'location', y: 250, extra: `<div style="position:absolute;right:34px;top:34px;display:flex;gap:12px">${tile('milkfish', 120)}</div>` });
      card(S, { x: 120, y: 250, w: 1000, h: 360, in: L(1), out: L(2) - 0.1, pad: 36, html: `<div style="display:flex;gap:28px;align-items:center">${wellIcon('download', { size: 110 })}<div><div style="font-size:54px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Download an area before field work</div></div></div><div style="margin-top:34px;height:30px;border-radius:15px;background:${K.fill};overflow:hidden"><div data-bar style="width:0%;height:100%;border-radius:15px;background:${K.lime}"></div></div><div data-pct style="font-size:34px;font-weight:700;margin-top:14px;font-variant-numeric:tabular-nums">0%</div>` });
      const bar = S.items.at(-1).e.querySelector('[data-bar]'), pct = S.items.at(-1).e.querySelector('[data-pct]');
      S.fx.push((t) => { const k = clamp((t - L(1) - 0.3) / 2.4); put(bar, { css: { width: `${Math.round(k * 100)}%` } }); put(pct, { text: `${Math.round(k * 100)}%` }); });
      idea(S, { in: L(2), title: 'Airplane mode: the map still shows', body: 'Saved areas stay on the phone.', ic: 'wifiOff', y: 250 });
      tag(S, `${icon('wifiOff', 34)} Offline`, { x: 120, y: 640, in: L(2) + 0.5 });
    },
  });

  // 5g. Species library and backup
  part('5g', {
    build(S, L) {
      head(S, 'Species library', L(0) - 0.1, L(1) - 0.1);
      const ph = phone(S, { x: PX, y: PY, in: L(0), views: [[0, 'fishTab'], [L(0) + 1.2, 'fishMilk', 'push'], [L(2) - 0.2, 'settings', 'push']] });
      card(S, { x: 120, y: 230, w: 1000, h: 560, in: L(0), out: L(1) - 0.1, pad: 36, html: `<div style="font-size:46px;font-weight:700;letter-spacing:-0.02em">Tolerance curves for Bangus</div><svg width="930" height="380" viewBox="0 0 930 380" style="margin-top:20px"><g fill="none" stroke-linecap="round" stroke-width="8"><path data-c d="M20 340C160 340 220 60 330 60S470 340 640 340" stroke="${K.lagoon}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><path data-c d="M20 60C220 60 300 60 420 90S640 340 900 340" stroke="#009E73" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></g></svg><div style="display:flex;gap:20px;font-size:30px;font-weight:600"><span style="color:${K.lagoon}">Temperature</span><span style="color:#009E73">Salinity</span></div>` });
      const paths = [...S.items.at(-1).e.querySelectorAll('[data-c]')];
      S.fx.push((t) => paths.forEach((p, i) => put(p, { css: { strokeDashoffset: String(1 - clamp((t - L(0) - 0.5 - i * 0.6) / 1.8)) } })));
      card(S, { x: 120, y: 280, w: 1000, h: 300, in: L(1), out: L(2) - 0.1, pad: 36, html: `<div style="display:flex;gap:28px;align-items:center">${wellIcon('cloud', { size: 110 })}<div><div style="font-size:50px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Administrators update the curves in Supabase</div></div></div>` });
      tag(S, `${icon('download', 34)} New profile`, { x: 560, y: 640, in: L(1) + 0.5, out: L(2) - 0.1, kind: 'fly', fx: 700, fy: -100 });
      card(S, { x: 120, y: 250, w: 1000, h: 360, in: L(2), pad: 36, html: `<div style="display:flex;align-items:center;justify-content:space-between"><div style="font-size:54px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Backup is off<br>until the user turns it on</div><div style="width:150px;height:84px;border-radius:42px;background:#C9C8C0;position:relative;flex:none"><i style="position:absolute;left:8px;top:8px;width:68px;height:68px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(15,30,28,.3)"></i></div></div><div style="font-size:38px;color:${K.slate};margin-top:26px">${icon('image', 38, K.slate, 2)} The photos stay on the phone.</div>` });
    },
  });
})();
