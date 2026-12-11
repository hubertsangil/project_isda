// The Linaw CS 413 board film. Scenes live in scenes1.js to scenes3.js; this file lays the nine Lottie covers over them.
// Pure function of time: a Lottie is parked on frame (t - start) * 30 each paint, and the scene underneath swaps at the cover.
(() => {
  const { W, H, el, put, reg, sp, clamp } = C;
  const U = window.UI, B = (s) => s * 2, FPS = U.TRI.fps;
  C.fonts = ['700 100px "Linaw Rounded"', '600 40px "Linaw Rounded"', '500 40px "Linaw Rounded"', '400 40px "Linaw Rounded"'];

  const host = el('div', { class: 'abs', style: `left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:50` }, C.stage);
  const stamp = el('div', { class: 'abs', style: `left:0;top:${H / 2 - 90}px;width:${W}px;text-align:center;font-size:150px;font-weight:700;letter-spacing:-0.035em;color:#0F1E1C;line-height:1;z-index:60;white-space:nowrap` }, host);
  reg(stamp, { o: 0 });
  const live = {};          // file -> { anim, box }

  // the app's illustration grain: light and dark specks, laid only where the Lottie drew (source-atop)
  const grain = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'), r = C.mulberry32(413), img = g.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) { const n = r() - 0.5, a = Math.abs(n) * 2 * 0.14 * 255; img.data.set(n > 0 ? [255, 255, 255, a] : [0, 0, 0, a], i * 4); }
    g.putImageData(img, 0, 0);
    return c;
  })();

  async function load() {
    const files = [...new Set(U.TR.map((x) => x.file))];
    await Promise.all(files.map(async (file) => {
      const data = await (await fetch(`../assets/lottie/${file}`)).json();
      const box = el('div', { class: 'abs', style: `left:0;top:0;width:${W}px;height:${H}px;visibility:hidden` }, host);
      const anim = lottie.loadAnimation({ container: box, renderer: 'canvas', loop: false, autoplay: false, animationData: data, rendererSettings: { clearCanvas: true, preserveAspectRatio: 'xMidYMid slice' } });
      live[file] = { anim, box, pattern: null };
    }));
  }

  C.hooks.after.push((t) => {
    let on = null;
    for (const tr of U.TR) { const f = (t - (tr.t - U.TRI.cover / FPS)) * FPS; if (f >= 0 && f <= U.TRI.frames - 1) on = { tr, f }; }
    for (const [file, L] of Object.entries(live)) {
      const here = on && on.tr.file === file;
      L.box.style.visibility = here ? 'visible' : 'hidden';
      if (!here) continue;
      L.anim.goToAndStop(0, true); // always come to frame f from frame 0, so the render does not depend on the frame before
      L.anim.goToAndStop(on.f, true);
      const ctx = L.anim.renderer.canvasContext;
      if (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = L.pattern || (L.pattern = ctx.createPattern(grain, 'repeat')); ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
    }
    // the bubble stamp carries the next part's name while the bubbles hold the frame
    const s = U.TR.find((x) => x.stamp && Math.abs(t - x.t) < 1.6);
    if (s) {
      const p = sp(t, B(s.t - 0.35), 'heavy'), q = sp(t, B(s.t + 0.75), 'snappy');
      put(stamp, { text: s.stamp, o: p > 0.002 && q < 0.998 ? 1 : 0, y: (1 - p) * 120 - 100 * q, clip: C.inset((1 - p) * 100, 0, q * 100, 0) });
    } else put(stamp, { o: 0 });
    C.commit();
  });

  C.start();
  const ready = window.READY;
  const paintNow = window.seek;
  window.seek = async (t) => { await HH.ensure(Math.max(0, t)); paintNow(t); };
  window.READY = load().then(() => ready).then(() => window.seek(0)).then(() => true);
})();
