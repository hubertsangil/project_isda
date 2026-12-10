/** The guide's second page and the camera primer: the phone hunts over the water, locks on, takes the photo. */
import { Scene, TAU, circle, roundRect, track } from './lottie.mjs';
import { addFish } from './fish.mjs';
import { beat, blink, bubbles } from './parts.mjs';

const LIME = '#CBEA5B';
const wave = (from, to, len, amp, deep) => {
  let d = `M${from} ${deep}L${from} ${-amp}`, up = true;
  for (let x = from; x < to; x += len / 2, up = !up) {
    const a = up ? -amp : amp, t = len * 0.182;
    d += `C${x + t} ${a} ${x + len / 2 - t} ${-a} ${x + len / 2} ${-a}`;
  }
  return `${d}L${to} ${deep}Z`;
};

export function phone() {
  // Shared with PHONE in ISDA/src/components/lottieLayout.ts. Wide, so a tablet's water still reaches both edges.
  const N = 210, W = 1600, H = 240, CX = W / 2, s = new Scene('linaw-phone', W, H, N);
  const band = (name, y, len, amp, trips, ph, stops) => s.shape({ name, d: wave(-2 * len, W + 2 * len, len, amp, 130), fill: { from: [0, -amp], to: [0, 90], stops }, step: 4,
    at: f => [(trips * len * f) / N, y + 2.5 * Math.sin(TAU * ((2 * f) / N + ph))] });
  band('Water back', 138, 200, 7, -1, 0, [[0, '#A6DCF7'], [1, '#2E86CB']]);
  band('Water', 160, 250, 8, 1, 0.3, [[0, '#3F9ADB'], [0.5, '#1769AE'], [1, '#0A4A80']]);
  bubbles(s, [[CX - 110, 226, 4, 10, 60, 56], [CX - 98, 230, 6, 20, 64, 60], [CX + 112, 228, 5, 96, 60, 58], [CX + 124, 232, 3.6, 106, 56, 52], [CX - 128, 230, 5, 130, 60, 58]]);

  // What the camera sees.
  const sw = 92, sh = 182, view = new Scene('view', sw, sh, N), aim = 78;
  view.shape({ name: 'Sky', d: roundRect(0, 0, sw, 60, 1), fill: { from: [0, 0], to: [0, 50], stops: [[0, '#FFD98A'], [1, '#FFF1CE']] } });
  view.shape({ name: 'Seen water', d: wave(-120, 260, 60, 4, 160), fill: { from: [0, 0], to: [0, 140], stops: [[0, '#7CC8F0'], [0.5, '#2C82C9'], [1, '#0C4C86']] }, step: 4,
    at: f => [(60 * f) / N, 32 + 1.5 * Math.sin((TAU * 3 * f) / N)] });
  addFish(view, 'tilapia_nile', {
    x: track([[0, -50], [14, -50, 'out'], [60, 44], [78, 46], [146, 46, 'in'], [176, 150], [N, 150]]),
    y: f => 80 + 2.5 * Math.sin((TAU * 5 * f) / N),
    rotate: track([[0, 0], [50, 4], [62, -8], [76, 0], [146, 0], [154, -6], [N, 0]]),
    stretch: track([[0, 1.1], [50, 1.08], [62, 0.92], [76, 1], [140, 1], [148, 0.86], [160, 1.14], [N, 1.1]]),
    amp: track([[0, 0.55], [50, 0.5], [76, 0.24], [144, 0.24], [156, 0.6], [N, 0.55]]),
    phase: beat(track([[0, 3], [50, 2.6], [76, 1.2], [144, 1.2], [156, 4], [N, 3]]), N),
    lid: track([...blink([80]), [98, 0], [101, 1], [108, 1], [112, 0], [N, 0]]),
    mouth: track([[0, 0], [112, 0], [118, 0.9], [138, 0.9], [144, 0], [N, 0]]),
    flap: f => 14 * Math.sin((TAU * 10 * f) / N),
  }, 0.33);

  const parent = s.handle({
    name: 'Phone', step: 1,
    at: f => [CX + track([[0, 0], [22, -26], [52, 22], [72, 0], [N, 0]])(f), 112 + 3 * Math.sin((TAU * 3 * f) / N) + track([[0, 0], [96, 0, 'out'], [99, 5], [110, 0], [N, 0]])(f)],
    rotate: track([[0, -6], [22, -13], [52, 5], [72, -6], [96, -6], [99, -8.5], [110, -5], [120, -6], [N, -6]]),
    scale: f => { const k = 100 * track([[0, 1], [96, 1, 'out'], [99, 0.965], [112, 1.015], [122, 1], [N, 1]])(f); return [k, k]; },
  });
  const on = o => s.shape({ parent, ...o });
  s.comp(view, { name: 'Screen', parent, at: [0, 0] });
  const reticle = track([[0, 1.4], [16, 1.5], [34, 1.36], [52, 1.52], [66, 1.48, 'out'], [76, 1.12], [84, 1.28], [90, 1.24], [150, 1.24], [166, 1.4], [N, 1.4]]);
  const q = 25, a = 10;
  const corners = `M${-q} ${-q + a}L${-q} ${-q}L${-q + a} ${-q}M${q - a} ${-q}L${q} ${-q}L${q} ${-q + a}M${q} ${q - a}L${q} ${q}L${q - a} ${q}M${-q + a} ${q}L${-q} ${q}L${-q} ${q - a}`;
  const frame = { d: corners, width: 4.5, at: [0, aim - sh / 2], scale: f => [100 * reticle(f), 100 * reticle(f)], step: 1 };
  const locked = f => (f >= 75 && f < 152 ? 100 : 0);
  on({ ...frame, name: 'Reticle', stroke: '#FFFFFF', opacity: f => 100 - locked(f) });
  on({ ...frame, name: 'Reticle locked', stroke: LIME, opacity: locked });
  const press = track([[0, 1], [90, 1], [96, 0.78, 'back'], [106, 1], [N, 1]]), low = 66;
  on({ name: 'Shutter ring', d: circle(0, 0, 14.5), stroke: '#FFFFFF', width: 3, at: [0, low] });
  on({ name: 'Shutter', d: circle(0, 0, 10.5), fill: LIME, at: [0, low], scale: f => [100 * press(f), 100 * press(f)], step: 1 });
  on({ name: 'Flash', d: roundRect(-sw / 2, -sh / 2, sw, sh, 12), fill: '#FFFFFF', ip: 96, op: 114, step: 1, opacity: track([[96, 0, 'linear'], [98, 95, 'out'], [114, 0]]) });
  // The case, with the screen cut out of it: it covers the screen's square corners.
  on({ name: 'Case', hole: true, d: roundRect(-53, -98, 106, 196, 21) + roundRect(-sw / 2 + 1, -sh / 2 + 1, sw - 2, sh - 2, 15), fill: { from: [-50, -98], to: [50, 98], stops: [[0, '#33475F'], [1, '#0F1B2E']] } });
  // Got it.
  const tick = track([[112, 0, 'back'], [122, 1], [146, 1, 'in'], [154, 0]]), badge = { at: [44, -78], ip: 112, op: 154, step: 1, scale: f => [100 * tick(f), 100 * tick(f)] };
  on({ ...badge, name: 'Badge', d: circle(0, 0, 19), fill: { from: [0, -19], to: [0, 19], stops: [[0, '#DDF583'], [1, '#A9D136']] } });
  on({ ...badge, name: 'Tick', d: 'M-8 1L-2 7L9 -6', stroke: '#16301F', width: 5, trim: [() => 0, track([[112, 0], [118, 0, 'out'], [128, 100], [154, 100]])] });
  return s;
}
