// Scenes 6 to 8: quality and security, the three face-cam parts, the closing.
(() => {
  const { U, COLOR: K, icon, fish, glyph, part, add, T, sub, tag, card, wellIcon, fcam, bubblesBG } = HH;
  const { put, clamp, lerp } = C;
  const mono = 'font-family:ui-monospace,Consolas,monospace;';

  // 6. Quality assurance and security: dark ground
  part('6', {
    bg: K.dark, dark: true,
    build(S, L) {
      T(S, 'Tested and secured', { x: 120, y: 60, size: 72, in: L(0) - 0.1, w: 1200 });
      // npm test counters
      const term = card(S, { dark: true, x: 120, y: 190, w: 1060, h: 650, in: L(0), out: L(1) - 0.1, pad: 34, html: `<div style="${mono}font-size:30px;line-height:1.5;color:#B4C2BE"><div style="color:#EEF3F0">$ npm test</div>${['hsiEngine', 'optical/wacodi', 'repository', 'geojson', 'assessmentFlow', 'capture', 'auth', 'mapAreas'].map((f) => `<div><span style="color:#009E73">PASS</span> src/${f}.test.ts</div>`).join('')}<div style="margin-top:18px;color:#EEF3F0">Test Files  <b data-f>0</b> passed</div><div style="color:#EEF3F0">Tests       <b data-n>0</b> passed</div></div>` });
      const f = term.querySelector('[data-f]'), n = term.querySelector('[data-n]');
      S.fx.push((t) => { const k = clamp((t - L(0) - 0.4) / 2.6); put(f, { text: String(Math.round(51 * k)) }); put(n, { text: String(Math.round(556 * k)) }); });
      add(S, `<div style="font-size:200px;font-weight:700;letter-spacing:-0.045em;line-height:1;font-variant-numeric:tabular-nums">556</div><div style="font-size:48px;color:${K.dim};font-weight:600">tests in 51 files</div>`, { x: 1300, y: 330, in: L(0) + 0.3, out: L(1) - 0.1, kind: 'rise' });
      // Python reference against TypeScript
      const pts = [[120, 300], [260, 210], [380, 250], [520, 120], [640, 150], [780, 60]];
      card(S, { dark: true, x: 120, y: 190, w: 1060, h: 650, in: L(1), out: L(2) - 0.1, pad: 36, html: `<div style="font-size:44px;font-weight:700;margin-bottom:12px">Python WACODI against our code</div><svg width="960" height="400" viewBox="0 0 960 400"><path d="M60 360H900M60 360V20" stroke="#2A3B38" stroke-width="3"/>${pts.map(([x, y]) => `<circle cx="${x + 60}" cy="${y + 20}" r="22" fill="none" stroke="#5AAEEA" stroke-width="6"/><circle cx="${x + 60}" cy="${y + 20}" r="9" fill="#EEF3F0"/>`).join('')}</svg><div style="display:flex;gap:40px;font-size:32px;font-weight:600"><span style="color:#5AAEEA">○ Python reference</span><span>● TypeScript</span></div>` });
      // CI checks turn green one by one
      card(S, { dark: true, x: 120, y: 190, w: 1060, h: 480, in: L(2), out: L(3) - 0.1, pad: 36, html: `<div style="font-size:44px;font-weight:700;margin-bottom:20px">GitHub Actions · each pull request</div>${['Type check', 'Lint', 'All tests'].map((c, i) => `<div style="display:flex;gap:24px;align-items:center;height:96px;font-size:46px;font-weight:600">${glyph('highly', 58)}<span>${c}</span></div>`).join('')}` });
      // 200 surveys, then the disk fills and the save rolls back
      const grid = add(S, `<div style="display:grid;grid-template-columns:repeat(20,1fr);gap:8px;width:1060px">${Array.from({ length: 200 }, () => `<i style="display:block;aspect-ratio:1;border-radius:6px;background:#2B3B39"></i>`).join('')}</div>`, { x: 120, y: 190, in: L(3), out: L(4) - 0.1, kind: 'still' });
      const cells = [...grid.querySelectorAll('i')];
      S.fx.push((t) => cells.forEach((c, i) => put(c, { o: clamp((t - L(3) - i * 0.012) * 12), s: 0.6 + 0.4 * clamp((t - L(3) - i * 0.012) * 8) })));
      add(S, `<div style="font-size:120px;font-weight:700;letter-spacing:-0.04em;line-height:1">200 surveys</div><div style="font-size:44px;color:${K.dim};font-weight:600;margin-top:10px">saved without a problem</div>`, { x: 120, y: 640, in: L(3) + 0.5, out: L(4) - 0.1, kind: 'rise' });
      card(S, { dark: true, x: 120, y: 190, w: 1060, h: 640, in: L(4), out: L(5) - 0.1, pad: 36, html: `<div style="font-size:44px;font-weight:700;margin-bottom:22px">${icon('folder', 44, '#EEF3F0', 2)} Disk</div><div style="height:48px;border-radius:24px;background:#2B3B39;overflow:hidden"><div data-d style="width:0%;height:100%;background:#D55E00"></div></div><div style="margin-top:34px;font-size:36px;font-weight:600;${mono}">${['survey', 'rec 1', 'rec 2', 'rec 3'].map((r) => `<div data-r style="display:flex;justify-content:space-between;height:52px"><span>${r}</span><span>written</span></div>`).join('')}</div><div data-msg style="margin-top:26px;font-size:48px;font-weight:700;color:#FFB38A">Disk full. Transaction rolled back.</div>` });
      const disk = S.items.at(-1).e, bar = disk.querySelector('[data-d]'), rowsEl = [...disk.querySelectorAll('[data-r]')], msg = disk.querySelector('[data-msg]');
      S.fx.push((t) => { const k = clamp((t - L(4) - 0.4) / 1.6); put(bar, { css: { width: `${Math.round(k * 100)}%` } }); const back = clamp((t - L(4) - 2.2) / 0.6); rowsEl.forEach((r, i) => put(r, { x: -900 * clamp(back * 2 - i * 0.25), o: 1 - clamp(back * 2 - i * 0.25) })); put(msg, { o: clamp((t - L(4) - 2.4) * 6) }); });
      // row level security
      card(S, { dark: true, x: 120, y: 190, w: 520, h: 500, in: L(5), pad: 30, html: `<div style="font-size:40px;font-weight:700;color:#5AAEEA">User A</div>${[1, 2, 3].map(() => `<div style="margin-top:18px;height:80px;border-radius:18px;background:#1E3B37;display:flex;align-items:center;gap:16px;padding:0 20px;font-size:34px;font-weight:600">${icon('cloudCheck', 36, '#EEF3F0', 2)} own backup</div>`).join('')}` });
      card(S, { dark: true, x: 680, y: 190, w: 500, h: 500, in: L(5) + 0.3, pad: 30, html: `<div style="font-size:40px;font-weight:700;color:${K.dim}">User B</div>${[1, 2, 3].map(() => `<div style="margin-top:18px;height:80px;border-radius:18px;background:#1A2827;display:flex;align-items:center;gap:16px;padding:0 20px;font-size:34px;font-weight:600;color:${K.dim}">${icon('lock', 36, K.dim, 2)} locked</div>`).join('')}` });
      card(S, { dark: true, x: 120, y: 730, w: 1060, h: 190, in: L(5) + 0.6, pad: 26, html: `<div style="${mono}font-size:30px;line-height:1.4;color:#B4C2BE">create policy "read own backups"<br>on backups for select<br>using (auth.uid() = user_id);</div>` });
      // traceability matrix
      const reqs = ['R1 Capture', 'R2 Colour', 'R3 HSI', 'R4 Map', 'R5 Export', 'R6 Offline'];
      const m = card(S, { dark: true, x: 120, y: 190, w: 1100, h: 700, in: L(6), pad: 34, html: `<div style="font-size:44px;font-weight:700;margin-bottom:18px">Requirement → test cases</div>${reqs.map((r) => `<div style="display:flex;align-items:center;height:84px;font-size:36px;font-weight:600"><span style="width:300px">${r}</span>${[0, 1, 2, 3, 4].map(() => `<i data-t style="display:flex;width:64px;height:64px;margin-right:16px;border-radius:16px;background:#2B3B39;align-items:center;justify-content:center"></i>`).join('')}</div>`).join('')}` });
      const ticks = [...m.querySelectorAll('[data-t]')];
      S.fx.push((t) => ticks.forEach((c, i) => { const k = clamp((t - L(6) - 0.4 - i * 0.07) * 8); put(c, { css: { background: k > 0.5 ? '#1E3B37' : '#2B3B39' }, html: k > 0.5 ? `<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#7BD3A8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : '' }); }));
    },
  });

  // 7a. Technical decisions: Cuasay
  part('7a', {
    build(S, L) {
      fcam(S, { who: 'CUASAY', x: 120, y: 190, w: 420, h: 520, in: L(0) - 0.1 });
      T(S, 'Technical decisions', { x: 640, y: 60, size: 70, in: L(0), w: 1100 });
      card(S, { x: 640, y: 190, w: 1100, h: 200, in: L(0), pad: 30, html: `<div style="display:flex;gap:26px;align-items:center">${wellIcon('layers', { size: 100 })}<div><div style="font-size:30px;font-weight:700;color:${K.slate}">The plan</div><div style="font-size:50px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Fork a Forel-Ule module</div></div></div>` });
      add(S, `<div style="font-size:50px;font-weight:700;letter-spacing:.02em;color:#8A3B00;border:8px solid #8A3B00;border-radius:20px;padding:6px 26px;background:#FBE9DD">GPL-3.0 only</div>`, { x: 1380, y: 215, in: L(1), kind: 'grow', s0: 1.8 });
      card(S, { x: 640, y: 420, w: 1100, h: 200, in: L(2), pad: 30, html: `<div style="display:flex;gap:26px;align-items:center">${wellIcon('check', { size: 100, bg: '#D9ECEA', color: '#2E5650' })}<div><div style="font-size:30px;font-weight:700;color:${K.slate}">The decision</div><div style="font-size:50px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Our own code, from the published equations</div></div></div>` });
      card(S, { x: 640, y: 650, w: 1100, h: 200, in: L(3), pad: 30, html: `<div style="display:flex;gap:26px;align-items:center">${wellIcon('droplet', { size: 100, bg: '#FFF1D2', color: '#5C3D00' })}<div><div style="font-size:30px;font-weight:700;color:${K.slate}">Removed</div><div style="font-size:50px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">Turbidity: not in version 1</div></div></div>` });
      sub(S, 'No published method gets it from one phone photo without a grey card.', { x: 640, y: 890, w: 1100, size: 38, in: L(4), color: K.ink });
    },
  });

  // 7b. Challenges: San Gil
  part('7b', {
    build(S, L) {
      fcam(S, { who: 'SANGIL', x: 1360, y: 190, w: 400, h: 500, in: L(0) - 0.1 });
      T(S, 'Challenges', { x: 120, y: 60, size: 70, in: L(0), w: 1000 });
      const ch = (y, ic, title, body, at) => card(S, { x: 120, y, w: 1160, h: 200, in: at, kind: 'slide', dx: -500, pad: 30, html: `<div style="display:flex;gap:26px;align-items:center">${wellIcon(ic, { size: 100 })}<div><div style="font-size:46px;font-weight:700;letter-spacing:-0.025em;line-height:1.1">${title}</div><div style="font-size:34px;color:${K.slate};margin-top:6px">${body}</div></div></div>` });
      ch(190, 'locate', 'Android: the GPS search did not stop', 'The search ran after the fix.', L(0));
      ch(420, 'refresh', 'iOS: Retake closed the app', 'The button went back too far.', L(1));
      ch(650, 'map', 'OpenStreetMap tiles: no offline download', 'The tile server does not allow it.', L(3));
      [190, 420].forEach((y) => tag(S, `${icon('check', 32, '#fff', 2.6)} Repaired`, { dark: true, x: 1000, y: y + 80, in: L(2), kind: 'fly', fx: 0, fy: -60 }));
      tag(S, `${icon('arrowRight', 32, '#fff', 2.6)} OpenFreeMap`, { dark: true, x: 920, y: 735, in: L(4), kind: 'fly', fx: 0, fy: -60 });
    },
  });

  // 7c. Limitations and improvements: Busque
  part('7c', {
    build(S, L) {
      fcam(S, { who: 'BUSQUE', x: 120, y: 190, w: 420, h: 520, in: L(0) - 0.1 });
      const box = (y, h, title, at) => card(S, { x: 640, y, w: 1100, h, in: at, pad: 34, html: `<div class="cap" style="font-size:28px;color:${K.lagoon}">${title}</div>` });
      box(190, 340, 'Limitations', L(0)); box(570, 300, 'Next steps', L(3));
      const line = (y, text, at) => add(S, `<div style="display:flex;gap:18px;align-items:center;font-size:42px;font-weight:600;line-height:1.2">${icon('chevronRight', 38, K.lagoon, 2.6)}<span>${text}</span></div>`, { x: 680, y, w: 1020, in: at, kind: 'rise' });
      line(250, 'The HSI uses only two values.', L(0) + 0.2);
      line(320, 'Many species can score the same in fresh water.', L(1));
      line(390, 'Some smooth green or brown surfaces look like water.', L(2));
      line(630, 'Field tests at real fishponds.', L(3) + 0.1);
      line(700, 'A grey-card turbidity mode.', L(4));
      line(770, 'More species.', L(4) + 0.5);
    },
  });

  // 8. Closing: brand blue, the mark, three face-cams
  part('8', {
    bg: K.brand, dark: true,
    build(S, L) {
      add(S, HH.mark('m8'), { x: 200, y: 110, w: 360, h: 360, in: L(0) + 0.3, kind: 'grow', s0: 0.5, css: 'filter:drop-shadow(0 16px 30px rgba(10,30,60,.35))' });
      add(S, U.wordHtml, { x: 640, y: 210, in: L(0) + 0.6, kind: 'rise' });
      sub(S, 'Clarity for fishponds. Offline.', { x: 640, y: 380, w: 1000, size: 50, color: K.mist, in: L(0) + 1.0 });
      ['SANGIL', 'BUSQUE', 'CUASAY'].forEach((who, i) => fcam(S, { who, x: 330 + i * 480, y: 570, w: 400, h: 300, in: L(2) - 0.3 + 0.12 * i, role: false }));
      fcam(S, { who: 'SANGIL', x: 1380, y: 150, w: 440, h: 330, in: L(0) + 0.6, out: L(2) - 0.5, role: false });
      sub(S, 'CS 413 · github.com/hubertsangil/project_isda', { x: 330, y: 990, w: 1300, size: 36, color: K.mist, in: L(1) + 0.6 });
      T(S, 'Thank you.', { x: 1100, y: 110, size: 130, in: L(2) - 0.1, color: '#fff' });
    },
  });
})();
