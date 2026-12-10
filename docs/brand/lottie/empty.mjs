/** Empty states: a small round pond, one fish and one thing that says what's missing. */
import { Scene, TAU, circle, roundRect, track } from './lottie.mjs';
import { addFish } from './fish.mjs';
import { beat, blink, bubbles, flaps, splash } from './parts.mjs';

// Shared with EMPTY in ISDA/src/components/lottieLayout.ts.
const W = 240, H = 180, N = 210, cx = W / 2, TOP = 98;

const bowl = (() => {
  const step = 23;
  let d = `M28 ${TOP}`;
  for (let x = 28; x < 212; x += step) d += `C${x + step / 3} ${TOP} ${x + (step * 2) / 3} ${TOP} ${x + step} ${TOP}`;
  return `${d}C212 142 172 174 ${cx} 174C68 174 28 142 28 ${TOP}Z`;
})();
const ripple = (trips, size, lift = 0) => f => ([x, y]) => (y > TOP + 1 ? [x, y] : [x, y - lift + size * Math.sin(x * 0.075 + (TAU * trips * f) / N)]);
const pondBack = s => {
  s.shape({ name: 'Pond back', d: bowl, fill: { from: [0, 88], to: [0, 150], stops: [[0, '#B4E3FA'], [1, '#3A90D2']] }, bend: ripple(-2, 3.5, 7), bendStep: 6 });
  s.shape({ name: 'Pond', d: bowl, fill: { from: [0, 96], to: [0, 174], stops: [[0, '#56AEE6'], [0.5, '#1F74BB'], [1, '#0D4E8A']] }, bend: ripple(2, 3.5), bendStep: 6 });
};
const pondFront = s => s.shape({ name: 'Pond front', d: bowl, fill: { from: [0, 96], to: [0, 174], stops: [[0, '#5DB2EA', 0.1], [1, '#0A4A80', 0.26]] }, bend: ripple(2, 3.5), bendStep: 6 });

/** From side to side under the surface, turning at each end. */
const patrol = (reach, y, o = {}) => ({
  x: track([[0, cx - reach, 'inOut'], [80, cx + reach], [105, cx + reach, 'inOut'], [185, cx - reach], [N, cx - reach]]),
  y: f => y + 3 * Math.sin((TAU * 3 * f) / N),
  rotate: track([[0, 0], [30, 5], [70, -5], [90, 0], [135, -5], [175, 5], [195, 0], [N, 0]]),
  face: track([[0, 1], [86, 1, 'inOut'], [98, -1], [191, -1, 'inOut'], [203, 1], [N, 1]]),
  stretch: track([[0, 0.97], [40, 1.1], [80, 0.95], [105, 0.97], [145, 1.1], [185, 0.95], [N, 0.97]]),
  amp: track([[0, 0.3], [40, 0.55], [84, 0.3], [105, 0.3], [145, 0.55], [190, 0.3], [N, 0.3]]),
  phase: beat(track([[0, 1.6], [40, 3], [84, 1.6], [105, 1.6], [145, 3], [190, 1.6], [N, 1.6]]), N),
  lookX: () => 0.7,
  lid: track(blink([90, 195])),
  flap: flaps(10, N, 14),
  ...o,
});

/** No checks yet: the camera is waiting, and the tilapia comes up to have its photo taken. */
function checks() {
  const s = new Scene('linaw-empty-checks', W, H, N);
  pondBack(s);
  bubbles(s, [[60, 158, 4, 4, 50, 48], [70, 162, 5.5, 12, 50, 52], [52, 152, 3.6, 150, 50, 46]]);
  splash(s, { x: 92, y: TOP + 1, at: 44, power: 0.6 });
  splash(s, { x: 104, y: TOP + 1, at: 136, power: 0.55 });
  addFish(s, 'tilapia_nile', {
    x: track([[0, 104], [30, 98], [52, 90], [130, 90], [160, 106], [N, 104]]),
    y: f => track([[0, 134], [34, 139, 'inOut'], [54, 86, 'sine'], [64, 92], [128, 92, 'in'], [148, 138], [172, 131], [N, 134]])(f) + 2 * Math.sin((TAU * 4 * f) / N),
    rotate: track([[0, 0], [34, 8], [46, -38], [62, -22], [98, -22], [104, -32], [116, -20], [128, -22], [140, 24], [160, 0], [N, 0]]),
    stretch: track([[0, 1], [34, 0.88], [46, 1.14], [62, 0.96], [72, 1], [98, 1], [103, 0.9], [114, 1.03], [124, 1], [140, 1.08], [160, 1], [N, 1]]),
    curve: track([[0, 0], [34, 0.3], [50, -0.2], [66, 0.35], [126, 0.35], [144, -0.2], [164, 0], [N, 0]]),
    amp: track([[0, 0.3], [40, 0.5], [66, 0.22], [126, 0.22], [142, 0.5], [170, 0.3], [N, 0.3]]),
    phase: beat(track([[0, 1.2], [40, 3], [66, 1.6], [126, 1.6], [142, 3], [170, 1.2], [N, 1.2]]), N),
    lookX: () => 0.8,
    lookY: track([[0, -0.5], [50, 0], [128, 0], [150, 0.3], [N, -0.5]]),
    lid: track([...blink([14, 74]), [99, 0], [101, 1], [108, 1], [111, 0], [114, 0], [117, 1], [120, 0], ...blink([172])]),
    mouth: track([[0, 0], [78, 0], [86, 0.9], [100, 0.9], [106, 0], [N, 0]]),
    flap: flaps(12, N),
  }, 0.42);
  pondFront(s);
  const parent = s.handle({ name: 'Camera', step: 2, at: f => [164, 58 + 3.5 * Math.sin((TAU * 2 * f) / N)], rotate: f => -5 + 3 * Math.sin((TAU * 2 * f) / N + 1) + track([[0, 0], [98, 0, 'out'], [102, 7], [114, 0], [N, 0]])(f) });
  const on = o => s.shape({ parent, ...o }), down = track([[0, 0], [90, 0], [98, 4], [106, 0], [N, 0]]);
  on({ name: 'Button', d: roundRect(-28, -33, 18, 12, 4), fill: '#CBEA5B', at: f => [0, down(f)], step: 1 });
  on({ name: 'Viewfinder', d: roundRect(2, -34, 26, 16, 6), fill: '#22405F' });
  on({ name: 'Case', d: roundRect(-40, -26, 80, 54, 13), fill: { from: [0, -26], to: [0, 28], stops: [[0, '#4D7CA8'], [1, '#1E3B5C']] } });
  on({ name: 'Band', d: 'M-40 10L40 10L40 15C40 22 34 28 27 28L-27 28C-34 28 -40 22 -40 15Z', fill: { from: [0, 8], to: [0, 28], stops: [[0, '#FF9A5E'], [1, '#D9473F']] } });
  on({ name: 'Lens ring', d: circle(0, 2, 20), fill: '#FFFFFF' });
  on({ name: 'Lens', d: circle(0, 2, 14.5), fill: { from: [-8, -10], to: [8, 14], stops: [[0, '#3C6E9C'], [1, '#10203A']] } });
  on({ name: 'Lens glint', d: circle(-5, -4, 3.6), fill: '#FFFFFF' });
  const star = `${Array.from({ length: 16 }, (_, k) => {
    const q = (k * TAU) / 16, r = k % 2 ? 9 : 22;
    return `${k ? 'L' : 'M'}${(Math.cos(q) * r).toFixed(2)} ${(Math.sin(q) * r).toFixed(2)}`;
  }).join('')}Z`;
  const pop = track([[97, 0, 'out'], [101, 1.25], [106, 1], [114, 0]]);
  on({ name: 'Flash', d: star, fill: '#FFE27A', at: [15, -27], ip: 97, op: 114, step: 1, scale: f => [100 * pop(f), 100 * pop(f)], rotate: f => (f - 97) * 4 });
  return s;
}

/** No saved areas: a blank map on the water, the pin looking for a place to land. */
function areas() {
  const s = new Scene('linaw-empty-areas', W, H, N);
  pondBack(s);
  bubbles(s, [[86, 160, 4, 20, 50, 48], [150, 162, 5, 120, 50, 50], [140, 158, 3.6, 128, 46, 44]]);
  addFish(s, 'milkfish', patrol(26, 136, { lookY: () => -0.5 }), 0.39);
  pondFront(s);
  const parent = s.handle({ name: 'Map', step: 2, at: f => [cx, 78 + 2.5 * Math.sin((TAU * 2 * f) / N) + track([[0, 0], [48, 0, 'out'], [52, 6], [66, 0], [N, 0]])(f)], rotate: f => 2.5 * Math.sin((TAU * 2 * f) / N + 0.8) });
  const on = o => s.shape({ parent, ...o });
  const panel = (name, x, up, a, b) => on({ name, d: `M${x} ${up ? -26 : -18}L${x + 38} ${up ? -18 : -26}L${x + 38} ${up ? 30 : 22}L${x} ${up ? 22 : 30}Z`, fill: { from: [0, -26], to: [0, 30], stops: [[0, a], [1, b]] } });
  panel('Panel 1', -57, true, '#FFF6DC', '#F2DDAE');
  panel('Panel 2', -19, false, '#EBD39C', '#DDBE7F');
  panel('Panel 3', 19, true, '#FFF6DC', '#F2DDAE');
  on({ name: 'Field', d: 'M-57 4C-48 -2 -36 2 -28 8C-24 12 -21 18 -19 27L-19 30L-57 22Z', fill: { from: [0, 0], to: [0, 30], stops: [[0, '#A9CF7A'], [1, '#6FA656']] } });
  on({ name: 'River', d: 'M53 -11C40 -13 36 -2 24 2C14 6 6 -4 -8 -8', stroke: '#5FB2E6', width: 7 });
  const drop = track([[0, 0], [28, 0, 'in'], [48, 1], [150, 1, 'inOut'], [172, 0], [N, 0]]);
  const squash = track([[0, 1], [40, 1.12], [48, 1.1, 'out'], [52, 0.7, 'back'], [66, 1], [150, 1], [156, 0.86], [166, 1.1], [180, 1], [N, 1]]);
  on({ name: 'Pin shadow', d: circle(0, 0, 9, 3.4), fill: '#7A5A2A', at: [4, 12], opacity: f => 45 * drop(f), scale: f => [40 + 60 * drop(f), 40 + 60 * drop(f)] });
  const pin = { at: f => [4 + track([[0, 0], [14, -16], [28, 0], [172, 0], [192, 16], [N, 0]])(f), 12 - 26 * (1 - drop(f))], scale: f => [100 / squash(f), 100 * squash(f)], step: 1 };
  on({ ...pin, name: 'Pin', d: 'M0 0C-5 -11 -17 -18 -17 -31C-17 -41 -9 -48 0 -48C9 -48 17 -41 17 -31C17 -18 5 -11 0 0Z', fill: { from: [0, -48], to: [0, 0], stops: [[0, '#FF9A5E'], [1, '#D9473F']] } });
  on({ ...pin, name: 'Pin eye', d: circle(0, -31, 7.5), fill: '#FFFFFF' });
  return s;
}

/** Something went wrong: one small cloud, and the catfish under it. */
function trouble() {
  const s = new Scene('linaw-empty-trouble', W, H, N);
  pondBack(s);
  const drift = f => 8 * Math.sin((TAU * f) / N);
  addFish(s, 'catfish_african', {
    x: f => cx - 4 + 0.7 * drift(f - 14),
    y: f => 134 + 3 * Math.sin((TAU * 3 * f) / N),
    rotate: f => -12 + 4 * Math.sin((TAU * 2 * f) / N) + track([[0, 0], [118, 0], [122, 1], [136, 0], [N, 0]])(f) * 8 * Math.sin(f * 1.5),
    curve: () => 0.25,
    amp: () => 0.3,
    phase: beat(() => 1.15, N),
    lookX: track([[0, 0.5], [60, 0.5], [72, 0], [104, 0], [116, 0.5], [N, 0.5]]),
    lookY: track([[0, -0.9], [60, -0.9], [72, 0.5], [104, 0.5], [116, -0.9], [N, -0.9]]),
    lid: track([[0, 0.3], [26, 0.3], [29, 1], [31, 1], [34, 0.3], [78, 0.3], [81, 1], [86, 1], [90, 0.3], [118, 0.3], [121, 1], [134, 1], [138, 0.3], [N, 0.3]]),
    flap: flaps(8, N, 12),
  }, 0.46, { sad: true });
  // Three drops a second; each has landed and gone before the loop ends.
  const fall = 12, ring = 12;
  for (let k = 0, at = 0; at + fall + ring <= N; at = ++k * 10) {
    const x = cx + [-30, 14, -8, 34, -22, 24, 2][k % 7] + drift(at), start = at;
    s.shape({ name: 'Rain', d: 'M0 -7C3 -2 4.5 1 4.5 3.5C4.5 6 2.5 8 0 8C-2.5 8 -4.5 6 -4.5 3.5C-4.5 1 -3 -2 0 -7Z', fill: { from: [0, -7], to: [0, 8], stops: [[0, '#BFE6FA'], [1, '#5AAFE4']] }, ip: start, op: start + fall, step: 2, at: f => [x, 50 + 44 * ((f - start) / fall) ** 1.6] });
    s.shape({ name: 'Ring', d: 'M-9 0C-4 2 4 2 9 0', stroke: '#E6F6FF', width: 2.6, ip: start + fall, op: start + fall + ring, step: 3, at: [x, TOP], scale: f => [40 + 9 * (f - start - fall), 100], opacity: f => 90 * (1 - (f - start - fall) / ring) });
  }
  pondFront(s);
  const puff = track([[0, 1], [52, 1.04], [105, 1], [157, 1.04], [N, 1]]);
  s.shape({ name: 'Cloud', d: 'M-44 20C-60 20 -64 -2 -46 -6C-46 -24 -22 -32 -10 -20C2 -36 32 -30 33 -9C54 -10 58 20 38 20Z', fill: { from: [0, -30], to: [0, 20], stops: [[0, '#D5E0EA'], [1, '#7F95AB']] }, at: f => [cx + drift(f), 38 + 2 * Math.sin((TAU * 2 * f) / N)], scale: f => [100 * puff(f), 100 / puff(f)] });
  return s;
}

/** Not found: the glass searches one side of the pond while the snakehead keeps to the other. */
function missing() {
  const s = new Scene('linaw-empty-missing', W, H, N);
  pondBack(s);
  bubbles(s, [[74, 160, 4, 30, 50, 50], [82, 162, 5.5, 38, 50, 52], [160, 160, 4.4, 134, 50, 50], [168, 158, 3.6, 142, 48, 46]]);
  addFish(s, 'snakehead_striped', patrol(28, 137, { lookY: () => -0.6 }), 0.38);
  pondFront(s);
  const parent = s.handle({
    name: 'Glass', step: 2,
    at: f => [cx + track([[0, 44, 'inOut'], [80, -46], [105, -46, 'inOut'], [185, 44], [N, 44]])(f), 70 + 6 * Math.sin((TAU * 4 * f) / N) - track([[0, 0], [40, 14], [80, 0], [105, 0], [145, 14], [185, 0], [N, 0]])(f)],
    rotate: track([[0, 8], [40, -10], [80, -14], [105, -10], [145, 12], [185, 14], [N, 8]]),
  });
  const on = o => s.shape({ parent, ...o });
  on({ name: 'Handle', d: 'M22 22L42 42', stroke: '#D9473F', width: 13 });
  on({ name: 'Collar', d: 'M20 20L25 25', stroke: '#22405F', width: 10 });
  on({ name: 'Lens', d: circle(0, 0, 27), fill: { from: [-18, -22], to: [18, 24], stops: [[0, '#FFFFFF', 0.75], [1, '#BFE6FA', 0.3]] } });
  on({ name: 'Rim', d: circle(0, 0, 27), stroke: '#2F5478', width: 7 });
  on({ name: 'Shine', d: 'M-15 -6C-13 -12 -9 -15 -4 -16', stroke: '#FFFFFF', width: 4.5 });
  return s;
}

export const empties = [['empty-checks', checks()], ['empty-areas', areas()], ['empty-trouble', trouble()], ['empty-missing', missing()]];
