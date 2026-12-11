// Helpers for the Linaw board film: items that enter and leave on script sentences, phones with screens, face-cam cards.
// Everything is a pure function of t. Times are seconds on the script's own clock; the grid is 120 BPM so 1 s = 2 beats.
(() => {
  const { W, H, el, reg, put, sp, clamp, lerp, inset, trkObj } = C;
  const U = window.UI, B = (s) => s * 2;
  const PART = Object.fromEntries(U.parts.map((p) => [p.key, p]));
  const Ls = (k, i) => PART[k].lines[i].t0, Le = (k, i) => PART[k].lines[i].t1;
  const COLOR = { paper: '#F4F3EE', ink: '#0F1E1C', slate: '#45514F', lagoon: '#00548F', brand: '#005A9C', lime: '#CBEA5B', card: '#FFFFFF', fill: '#EBEAE3', dark: '#0A1312', dcard: '#152120', mist: '#D3E5F4', dim: '#B4C2BE' };
  const SPK = { SANGIL: ['San Gil', 'Front-end · UI/UX', '#00548F', '#0B4E84'], BUSQUE: ['Busque', 'Full-stack', '#2E5650', '#1E3B37'], CUASAY: ['Cuasay', 'Back-end', '#566A26', '#3D4A1C'] };

  const icon = (n, size = 32, color = 'currentColor', sw = 1.9) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${U.ICONS[n].map((d) => `<path d="${d}"/>`).join('')}</svg>`;
  const fish = (id, w, extra = '') => `<img src="../assets/species/${id}.svg" width="${w}" style="display:block;${extra}">`;
  const glyph = (c, s = 40) => U.GLYPH[c].replace(/width="44" height="44"/, `width="${s}" height="${s}"`);

  /** One scene for a script part. build(S, L) adds items; L(i) is sentence i's start in seconds. */
  function part(key, o) {
    const p = PART[key];
    return C.scene({
      name: key, from: B(p.t0), to: B(p.t1), items: [], phones: [], fx: [],
      build(root, S) {
        root.style.background = o.bg || COLOR.paper;
        S.L = (i) => Ls(key, i); S.E = (i) => Le(key, i); S.p = p; S.dark = !!o.dark;
        o.build(S, S.L, S.E);
      },
      run(t, b, S) {
        for (const it of S.items) anim(t, it);
        for (const ph of S.phones) runPhone(t, ph);
        for (const f of S.fx) f(t, S);
        if (o.run) o.run(t, S);
        // every held frame drifts: a slow push over the whole part
        const k = clamp((t - p.t0) / (p.t1 - p.t0));
        put(S.root, { s: 1 + 0.025 * k, css: { transformOrigin: '50% 50%' } });
      },
    });
  }

  // ------------------------------------------------------------------ items
  function add(S, html, o = {}) {
    const style = `left:${o.x || 0}px;top:${o.y || 0}px;${o.w ? `width:${o.w}px;` : ''}${o.h ? `height:${o.h}px;` : ''}${o.css || ''}`;
    const e = el('div', { class: `abs ${o.cls || ''}`, style }, o.parent || S.root, html);
    reg(e, { o: 0 });
    const it = { e, o };
    (o.list || S.items).push(it);
    return e;
  }
  function anim(t, it) {
    const { e, o } = it, kind = o.kind || 'grow';
    const p = o.in == null ? 1 : sp(t, B(o.in), o.sp || (kind === 'rise' ? 'heavy' : 'default'));
    const q = o.out == null ? 0 : sp(t, B(o.out), 'snappy');
    const vis = p > 0.002 && q < 0.998;
    const snap = Math.min(1, p * 7) * (1 - Math.min(1, q * 7));
    if (!vis) return put(e, { o: 0 });
    const d = o.dx ?? 160;
    if (kind === 'rise') return put(e, { o: 1, y: (1 - p) * 60 - 50 * q, clip: inset((1 - p) * 100, 0, q * 100, 0) });
    if (kind === 'slide') return put(e, { o: snap, x: d * (1 - p) - d * 0.5 * q });
    if (kind === 'drop') return put(e, { o: snap, y: -(o.dy ?? 240) * (1 - p) - 30 * q });
    if (kind === 'fly') return put(e, { o: snap, x: (o.fx || 0) * (1 - p), y: (o.fy || 0) * (1 - p), s: 0.7 + 0.3 * p });
    if (kind === 'still') return put(e, { o: snap });
    if (kind === 'pulse') return put(e, { o: snap, s: (0.86 + 0.14 * p) * (1 + 0.02 * Math.sin(t * 5)) });
    return put(e, { o: snap, s: (o.s0 ?? 0.86) + (1 - (o.s0 ?? 0.86)) * p - 0.08 * q, y: (1 - p) * 28 - 20 * q });
  }

  const T = (S, text, o) => add(S, text, { cls: o.cls || 'big', kind: 'rise', ...o, css: `font-size:${o.size || 72}px;line-height:${o.lh || 1.06};color:${o.color || (S.dark ? '#EEF3F0' : COLOR.ink)};font-weight:${o.weight || 700};letter-spacing:-0.03em;${o.css || ''}` });
  const sub = (S, text, o) => add(S, text, { cls: 'lab', kind: 'grow', ...o, css: `font-size:${o.size || 40}px;line-height:1.28;color:${o.color || (S.dark ? COLOR.dim : COLOR.slate)};font-weight:${o.weight || 500};${o.css || ''}` });
  const tag = (S, html, o = {}) => add(S, html, { cls: 'tag ' + (o.dark ? 'tag-d' : o.brand ? 'tag-b' : o.lime ? 'tag-lime' : ''), ...o });
  const card = (S, o) => add(S, o.html || '', { cls: o.dark ? 'tile tile-d' : o.brand ? 'tile tile-b' : 'tile', ...o, css: `padding:${o.pad ?? 32}px;${o.css || ''}` });
  const rowHtml = (ic, text, color = 'currentColor', size = 40) => `<div style="display:flex;align-items:center;gap:20px;font-size:${size}px;line-height:1.2;font-weight:600;margin-bottom:18px">${ic ? icon(ic, size, color, 2.1) : ''}<span>${text}</span></div>`;
  const wellIcon = (ic, o = {}) => `<div style="width:${o.size || 84}px;height:${o.size || 84}px;border-radius:50%;background:${o.bg || '#E3EEF7'};display:flex;align-items:center;justify-content:center;flex:none">${icon(ic, (o.size || 84) * 0.5, o.color || COLOR.lagoon, 2)}</div>`;

  // ------------------------------------------------------------------ face-cams (placeholders until the takes exist)
  // frames of the recorded takes: assets/fc/<id>/00001.jpg at 24 fps. seek() awaits HH.ensure(t) so every frame is decoded before it paints.
  const FRAMES = new Map(), LIVE = [];
  const frameUrl = (id, i) => `../assets/fc/${id}/${String(i).padStart(5, '0')}.jpg`;
  /** Which take frame does this face-cam show at time t? null = no footage (placeholder). */
  function takeFrame(S, who, t) {
    const P = S.p;
    if (P.thanks && t >= P.lines[2].t0 - 0.4) { const k = P.thanks.find((x) => x.who === who); if (k) return { id: k.id, i: Math.max(1, Math.min(k.frames, Math.floor((t - P.t0 - k.off) * 24) + 1)) }; }
    if (P.take.who === who) return { id: P.take.id, i: Math.max(1, Math.min(P.take.frames, Math.floor((t - P.t0) * 24) + 1)) };
    return null;
  }
  const visible = (o, t, P) => t >= (o.in ?? P.t0) - 0.05 && t <= (o.out ?? P.t1) + 0.05;
  async function ensure(t) {
    const want = [];
    for (const e of LIVE) { const { S, o } = e; if (t < S.p.t0 - 0.5 || t > S.p.t1 + 0.5 || !visible(o, t, S.p)) continue; const f = takeFrame(S, o.who, t); if (f) want.push(f); }
    if (S_REC.active && t >= S_REC.t0 - 0.5 && t <= S_REC.t1 + 0.5) want.push(...S_REC.need(t));
    await Promise.all(want.map(({ id, i, url }) => {
      const u = url || frameUrl(id, i);
      if (FRAMES.has(u)) return 0;
      return new Promise((ok) => { const im = new Image(); im.onload = () => { FRAMES.set(u, im); ok(); }; im.onerror = () => { console.warn('missing frame ' + u); FRAMES.set(u, null); ok(); }; im.src = u; });
    }));
    if (FRAMES.size > 600) for (const k of [...FRAMES.keys()].slice(0, FRAMES.size - 300)) FRAMES.delete(k);
  }
  const S_REC = { active: false, t0: 0, t1: 0, need: () => [] };
  function drawCover(ctx, im, w, h) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function fcam(S, o) {
    const [name, role, c1, c0] = SPK[o.who], w = o.w || 360, h = o.h || (o.round ? w : 440);
    const talk = [0, 1, 2, 3].map((i) => `<i data-bar="${i}" style="display:block;width:6px;height:18px;border-radius:3px;background:${COLOR.ink}"></i>`).join('');
    const html = `<div style="position:relative;width:${w}px;height:${h}px;border-radius:${o.round ? '50%' : '36px'};overflow:hidden;background:linear-gradient(160deg,${c0},${c1});box-shadow:0 2px 4px rgba(15,30,28,.06),0 16px 40px rgba(15,30,28,.18)">
<canvas data-cam width="${w}" height="${h}" style="position:absolute;left:0;top:0;width:${w}px;height:${h}px"></canvas></div>
<div style="position:absolute;left:${o.round ? '50%' : '16px'};${o.round ? 'transform:translateX(-50%);' : ''}top:${h + 14}px;height:52px;padding:0 20px;border-radius:999px;background:#fff;color:${COLOR.ink};display:flex;align-items:center;gap:14px;font-size:28px;font-weight:700;white-space:nowrap;box-shadow:0 6px 20px rgba(15,30,28,.16)">${name}${o.role === false ? '' : `<span style="font-weight:500;color:${COLOR.slate}">${o.role || role}</span>`}<span style="display:flex;gap:4px;align-items:center;height:22px">${talk}</span></div>`;
    const e = add(S, html, { kind: 'grow', s0: 0.6, sp: 'default', ...o, w, h });
    const bars = [...e.querySelectorAll('[data-bar]')], ctx = e.querySelector('[data-cam]').getContext('2d');
    LIVE.push({ S, o });
    S.fx.push((t) => {
      const on = (o.in ?? 0) <= t && (o.out == null || t < o.out);
      bars.forEach((bar, i) => put(bar, { sy: on ? 0.45 + 0.55 * Math.abs(Math.sin(t * 9 + i * 1.7)) : 0.3 }));
      if (!visible(o, t, S.p)) return;
      const f = takeFrame(S, o.who, t), im = f && FRAMES.get(frameUrl(f.id, f.i));
      ctx.clearRect(0, 0, w, h);
      if (im) drawCover(ctx, im, w, h);
    });
    return e;
  }

  // ------------------------------------------------------------------ phone with screens
  /**
   * o: { x, y, s (scale), in, out, views: [[sec, key, how]], cam: [[sec, {s, x, y}], ...] }
   * how: 'push' (default, slides in from the right), 'cut', 'rise'. The first view is always there.
   */
  function phone(S, o) {
    const e = el('div', { class: 'abs', style: `left:${o.x}px;top:${o.y}px;width:455px;height:955px;transform-origin:0 0` }, S.root,
      `<div class="ph-s" style="transform-origin:0 0"><div class="scr">${o.views.map(([, key]) => `<div class="view pv" data-v>${U.screens[key]}</div>`).join('')}</div></div>`);
    reg(e, { o: 0 });
    const scr = e.querySelector('.scr'), views = [...e.querySelectorAll('[data-v]')];
    views.forEach((v) => { v.style.background = 'transparent'; reg(v, {}); });
    const ph = { e, o, views, scr, items: [] };
    S.phones.push(ph);
    return ph;
  }
  function runPhone(t, ph) {
    const o = ph.o, p = o.in == null ? 1 : sp(t, B(o.in), 'default'), q = o.out == null ? 0 : sp(t, B(o.out), 'snappy');
    const cam = o.cam ? trkObj(t, o.cam.map(([s, v, pr]) => [B(s), v, pr]), 'default') : { s: 1, x: 0, y: 0 };
    const vis = p > 0.002 && q < 0.998;
    put(ph.e, vis ? { o: Math.min(1, p * 7) * (1 - Math.min(1, q * 7)), s: (o.s ?? 1) * cam.s * (0.9 + 0.1 * p), x: cam.x, y: (1 - p) * 60 - 40 * q + cam.y } : { o: 0 });
    ph.views.forEach((v, k) => {
      if (k === 0) return;
      const [sec, , how = 'push'] = o.views[k], pk = sp(t, B(sec), how === 'cut' ? 'snappy' : 'default');
      if (pk < 0.002) return put(v, { o: 0 });
      if (how === 'cut') return put(v, { o: 1 });
      if (how === 'rise') return put(v, { o: 1, y: 844 * (1 - pk) });
      put(v, { o: 1, x: 390 * (1 - pk) });
    });
    for (const it of ph.items) anim(t, it);
  }
  /** A phone that plays the screen recording (assets/rec, 24 fps). o.map = [[scene seconds, recording seconds], ...] piecewise linear. */
  const recUrl = (r) => `../assets/rec/${String(Math.max(1, Math.min(312, Math.floor(r * 24) + 1))).padStart(4, '0')}.jpg`;
  function recPhone(S, o) {
    const e = el('div', { class: 'abs', style: `left:${o.x}px;top:${o.y}px;width:455px;height:955px;transform-origin:0 0` }, S.root,
      '<div class="ph-s" style="transform-origin:0 0"><div class="scr"><canvas width="780" height="1688" style="width:390px;height:844px;display:block"></canvas></div></div>');
    reg(e, { o: 0 });
    const ctx = e.querySelector('canvas').getContext('2d'), scr = e.querySelector('.scr');
    const ph = { e, o, views: [], scr, items: [] };
    S.phones.push(ph);
    const r = (t) => { const m = o.map; if (t <= m[0][0]) return m[0][1]; for (let i = 1; i < m.length; i++) if (t <= m[i][0]) return lerp(m[i - 1][1], m[i][1], (t - m[i - 1][0]) / (m[i][0] - m[i - 1][0])); return m[m.length - 1][1]; };
    S_REC.active = true; S_REC.t0 = S.p.t0; S_REC.t1 = S.p.t1;
    S_REC.need = (t) => [{ url: recUrl(r(t)) }];
    S.fx.push((t) => { const im = FRAMES.get(recUrl(r(t))); if (im) ctx.drawImage(im, 0, 0, 780, 1688); });
    return ph;
  }
  /** Things that live inside the phone's screen, in the screen's own 390 x 844 space. */
  const padd = (ph, html, o = {}) => add({ items: ph.items, root: ph.scr }, html, { ...o, parent: ph.scr, list: ph.items });
  const tap = (ph, x, y, sec) => padd(ph, `<div style="width:90px;height:90px;border-radius:50%;border:5px solid ${COLOR.lagoon};background:rgba(0,84,143,.18)"></div>`, { x: x - 45, y: y - 45, in: sec, out: sec + 0.5, kind: 'grow', s0: 0.3 });

  // ------------------------------------------------------------------ rising bubbles for the brand scenes (canvas, seeded)
  function bubblesBG(S, o = {}) {
    const ctx = C.canvas(S.root), r = C.mulberry32(o.seed || 5), n = o.n || 16;
    const bs = Array.from({ length: n }, () => ({ x: r() * W, ph: r(), sp: 0.04 + r() * 0.07, R: 14 + r() * 44, w: r() * 6 }));
    S.fx.push((t) => {
      ctx.clearRect(0, 0, W, H);
      for (const b of bs) {
        const y = H + b.R - (((t * b.sp + b.ph) % 1) * (H + 2 * b.R)), x = b.x + Math.sin(t * 0.8 + b.w) * 22;
        ctx.beginPath(); ctx.arc(x, y, b.R, 0, 6.2832); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${o.a ?? 0.28})`; ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${(o.a ?? 0.28) * 0.28})`; ctx.fill();
      }
    });
  }

  const mark = (pfx) => U.markHtml.replace(/mk-/g, pfx + '-');
  window.HH = { ensure, S_REC, FRAMES, drawCover, mark, U, B, PART, Ls, Le, COLOR, SPK, icon, fish, glyph, part, add, anim, T, sub, tag, card, rowHtml, wellIcon, fcam, phone, padd, tap, bubblesBG, recPhone };
})();
