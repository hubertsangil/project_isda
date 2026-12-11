/** The nine transition covers (L1 to L9). Each fills the frame at COVER and lifts after it. See kit.mjs. */
import { W, H, N, COVER, make, band, stack, swimmer, disc, iris, seeded, lerp, clamp, track, circle, roundRect, beat, blink, addFish, TAU } from './kit.mjs';
import { bubbles } from '../parts.mjs';

const WATER = ['#E6F6FF', '#A9CDEB', '#5FA3DA', '#1E73B5', '#005A9C'];     // fixedColors water ramp, ending on the brand surface
const FU = ['#2158BC', '#316DC5', '#327CBB', '#4B80A0', '#568F96', '#6D9298', '#698C86', '#759E72', '#7BA654', '#7DAE38', '#94B660', '#9DB55A', '#A5B249', '#A8A53E', '#AE9B3B', '#B48F3A', '#B88338', '#A9773A', '#A16C3A', '#96603A', '#8C5434'];
const out = (f, a, b, how = 'inOut') => track([[a, 0, how], [b, 1]])(f);

/** L1 School swim-by: five species cross left to right; the water follows; three small fish ride its trailing edge. */
export function l1() {
  const s = make('L1 School swim-by');
  const bands = stack(s, 'right', WATER, { len: 300, amp: 26 });
  const front = bands[0].lead;          // lightest band leads
  const kinds = ['tilapia_nile', 'milkfish', 'catfish_african', 'snakehead_striped', 'carp_common'];
  const ys = [330, 470, 600, 730, 860], ahead = [620, 380, 540, 300, 460], sz = [1.35, 1.2, 1.4, 1.3, 1.25];
  kinds.forEach((k, i) => swimmer(s, k, { x: f => front(f) + ahead[i] + 30 * Math.sin(f * 0.2 + i), y: f => ys[i] + 22 * Math.sin(f * 0.27 + i * 1.3), size: sz[i] * 1.15, ph: i * 1.1 }));
  // After the cover: three small fish ride the water as it drains away.
  const trail = bands[bands.length - 1].trail;
  ['milkfish', 'tilapia_nile', 'carp_common'].forEach((k, i) => swimmer(s, k, { x: f => (f < 46 ? -900 : trail(f) + 150 + i * 190), y: f => [420, 640, 800][i] + 18 * Math.sin(f * 0.3 + i), size: 0.95, ph: i }));
  return s;
}

/** L2 Wave wash: five bands rise past the frame with the sun on the crest, then drain upward. */
export function l2() {
  const s = make('L2 Wave wash');
  const bands = stack(s, 'up', WATER, { len: 280, amp: 24 });
  const lead = bands[0].lead;
  const sx = 1500, rot = f => f * 4;
  const rays = Array.from({ length: 8 }, (_, k) => { const a = (k * TAU) / 8; return `M${(Math.cos(a) * 62).toFixed(2)} ${(Math.sin(a) * 62).toFixed(2)}L${(Math.cos(a) * 80).toFixed(2)} ${(Math.sin(a) * 80).toFixed(2)}`; }).join('');
  const sy = f => lead(f) - 96;
  s.shape({ name: 'Sun rays', d: rays, stroke: '#F6C445', width: 9, at: f => [sx, sy(f)], rotate: rot, ip: 0, op: 44, step: 1 });
  s.shape({ name: 'Sun', d: circle(0, 0, 48), fill: { from: [-20, -34], to: [24, 40], stops: [[0, '#FFE070'], [1, '#FF8F4A']] }, at: f => [sx, sy(f)], ip: 0, op: 44, step: 1 });
  return s;
}

/** L3 Dive-in: a phone grows out of the middle and the camera falls into its screen; a round hole opens and a fish leaps through. */
export function l3() {
  const s = make('L3 Dive-in');
  const CX = W / 2, CY = H / 2, PW = 390, PH = 844, ax = PW / 2, ay = PH / 2;
  const zoom = f => { const pop = f < 12 ? 0.42 * (1 + 0.25 * Math.sin(Math.PI * clamp((f - 2) / 10)) ) * clamp(f / 5) : 0.42; const p = clamp((f - 12) / 27); const q = p * p * (3 - 2 * p); return f < 12 ? pop : Math.exp(Math.log(0.42) + (Math.log(11) - Math.log(0.42)) * q); };
  const sc = f => { const k = zoom(f) * 100; return [k, k]; };
  const at = [CX, CY];
  const body = o => s.shape({ anchor: [ax, ay], at, scale: sc, ip: 0, op: 46, step: 1, ...o });
  s.shape({ name: 'Shadow', d: roundRect(0, 30, PW, PH, 62), fill: '#0F1E1C', opacity: 18, anchor: [ax, ay], at, scale: sc, ip: 0, op: 46, step: 1 });
  body({ name: 'Phone', d: roundRect(0, 0, PW, PH, 62), fill: '#0F1E1C' });
  body({ name: 'Screen', d: roundRect(12, 12, PW - 24, PH - 24, 50), fill: '#F4F3EE' });
  body({ name: 'Header', d: roundRect(32, 70, 190, 18, 9), fill: '#EBEAE3' });
  body({ name: 'Hero card', d: roundRect(20, 250, PW - 40, 360, 32), fill: '#005A9C' });
  body({ name: 'Hero wave', d: 'M30 300C80 270 130 270 180 300S280 330 360 300', stroke: '#FFFFFF', width: 14 });
  body({ name: 'Tab bar', d: roundRect(28, PH - 120, PW - 56, 64, 32), fill: '#0F1E1C' });
  // The cover: one brand-blue field, then a round hole opening where the phone was.
  s.shape({ name: 'Brand field', d: `M-100 -100L${W + 100} -100L${W + 100} ${H + 100}L-100 ${H + 100}Z`, fill: '#005A9C', ip: 40, op: 41 });
  iris(s, { cx: CX, cy: CY, color: '#005A9C', radius: f => 1500 * out(f, 46, 78, 'out'), ip: 41, edge: '#A9CDEB', edgeWidth: 22 });
  // The leap, over the hole.
  const jump = f => clamp((f - 48) / 30);
  swimmer(s, 'tilapia_nile', { x: f => (f < 47 ? -900 : 330 + (1260 * (f - 48)) / 30), y: f => 820 - 640 * Math.sin(Math.PI * Math.min(1, jump(f)) ** 0.9), size: 1.7, ph: 0.4, rock: 0 });
  return s;
}

/** L4 Forel-Ule sweep: 21 bars in the scale's own colours grow down, fill the frame and peel off the other way. */
export function l4() {
  const s = make('L4 Forel-Ule sweep');
  const w = W / FU.length, Hr = H + 160;
  FU.forEach((color, i) => {
    const l0 = 1 + i * 0.8, t0 = 47 + (FU.length - 1 - i) * 0.8;
    const bot = track([[l0, -80, 'inOut'], [l0 + 20, H + 80]]), top = track([[t0, -80, 'inOut'], [t0 + 20, H + 80]]);
    s.shape({ name: `FU ${i + 1}`, d: roundRect(0, 0, w + 6, Hr, 46), fill: color, at: f => [i * w - 3, top(f) - 0], scale: f => [100, Math.max(0.2, (100 * (bot(f) - top(f))) / Hr)], step: 2 });
  });
  return s;
}

/** L5 Lime ripple: ink grows from the shutter, lime rings spread over it, and the ink opens again from the same point. */
export function l5() {
  const s = make('L5 Lime ripple');
  const PX = W / 2, PY = 800;
  disc(s, { cx: PX, cy: PY, r: 100, color: '#0F1E1C', grow: f => (120 + 1330 * out(f, 1, 34, 'out')) / 100, op: 44 });
  [0, 1, 2, 3].forEach(k => {
    const a = 6 + k * 5, p = f => clamp((f - a) / 22);
    s.shape({ name: 'Ring', d: circle(0, 0, 100), stroke: '#CBEA5B', width: 14 - k * 2, at: [PX, PY], ip: a, op: a + 24, step: 1, scale: f => { const r = 40 + 560 * (1 - (1 - p(f)) ** 2.2); return [r, r]; }, opacity: f => 100 * (1 - p(f) ** 2) });
  });
  s.shape({ name: 'Shutter', d: circle(0, 0, 60), fill: '#CBEA5B', at: [PX, PY], ip: 2, op: 44, step: 1, scale: f => { const k = 100 * (1 + 0.5 * Math.sin(Math.PI * clamp((f - 2) / 9))) * clamp((f - 2) / 3); return [k, k]; } });
  s.shape({ name: 'Ink field', d: `M-100 -100L${W + 100} -100L${W + 100} ${H + 100}L-100 ${H + 100}Z`, fill: '#0F1E1C', ip: 41, op: 42 });
  iris(s, { cx: PX, cy: PY, color: '#0F1E1C', radius: f => 1500 * out(f, 46, 78), ip: 42, edge: '#CBEA5B', edgeWidth: 16 });
  return s;
}

/** L6 Pin-drop pan: a pin drops and bounces, its ripples swallow the frame in map blue, and the map pans away. */
export function l6() {
  const s = make('L6 Pin-drop pan');
  const PX = W / 2, PY = 700, DROP = 14;
  const hit = track([[2, -820, 'in'], [DROP, 0, 'out'], [DROP + 5, -120, 'in'], [DROP + 11, 0, 'out'], [DROP + 15, -26, 'in'], [DROP + 19, 0]]);
  const squash = track([[0, 1], [DROP, 1], [DROP + 2, 0.72, 'out'], [DROP + 5, 1.1], [DROP + 11, 0.82, 'out'], [DROP + 14, 1.04], [DROP + 18, 1]]);
  [0, 1, 2].forEach(k => {
    const a = DROP + k * 7, p = f => clamp((f - a) / 24);
    s.shape({ name: 'Ripple', d: circle(0, 0, 100, 36), stroke: '#5FA3DA', width: 10, at: [PX, PY], ip: a, op: a + 26, step: 1, scale: f => { const r = 20 + 360 * (1 - (1 - p(f)) ** 2); return [r, r]; }, opacity: f => 100 * (1 - p(f)) });
  });
  s.shape({ name: 'Pin shadow', d: circle(0, 0, 54, 18), fill: '#0F1E1C', at: [PX, PY + 6], opacity: 24, ip: 3, op: 44, step: 2, scale: f => { const k = 100 * (1 - 0.5 * clamp(-hit(f) / 700)); return [k, k]; } });
  s.shape({ name: 'Pin', d: 'M0 0C-14 -30 -60 -70 -60 -120C-60 -153 -33 -180 0 -180C33 -180 60 -153 60 -120C60 -70 14 -30 0 0Z', fill: '#005A9C', stroke: '#FFFFFF', width: 6, at: f => [PX, PY + hit(f)], scale: f => [100 / Math.sqrt(squash(f)), 100 * squash(f)], ip: 0, op: 44, step: 1 });
  s.shape({ name: 'Pin eye', d: circle(0, -120, 26), fill: '#FFFFFF', at: f => [PX, PY + hit(f)], scale: f => [100 / Math.sqrt(squash(f)), 100 * squash(f)], ip: 0, op: 44, step: 1 });
  disc(s, { cx: PX, cy: PY, r: 100, color: '#A9CDEB', grow: f => (30 + 1750 * out(f, DROP + 12, 38, 'in')) / 100, ip: DROP + 10, op: 46, name: 'Map swell' });
  // The map: map blue with land blocks and roads, panning off to the left.
  const pan = f => -2700 * out(f, 48, 80);
  const H0 = s.handle({ name: 'Map', at: f => [pan(f), 0], ip: 40, step: 2 });
  const map = o => s.shape({ parent: H0, ip: 40, step: 2, ...o });
  map({ name: 'Water', d: `M0 -40L${W + 300} -40L${W + 300} ${H + 40}L0 ${H + 40}Z`, fill: '#A9CDEB' });
  const r = seeded(6);
  for (let i = 0; i < 9; i++) map({ name: 'Land', d: roundRect(120 + (i % 5) * 440 + r() * 60, 80 + Math.floor(i / 5) * 520 + r() * 80, 300 + r() * 120, 240 + r() * 120, 40), fill: '#F4F3EE' });
  [['M-40 300C400 260 700 420 1100 330S1800 260 2200 380', 26], ['M300 -40C340 300 520 560 480 1120', 20], ['M1100 -40C1180 300 1020 640 1200 1120', 20]].forEach(([d, w]) => map({ name: 'Road', d, stroke: '#FFFFFF', width: w }));
  return s;
}

/** L7 Card hop: a milkfish hops ahead of a card edge; the card colour is the next speaker's. Three variants. */
export function l7(color, dir) {
  const s = make('L7 Card hop');
  const face = dir === 'right' ? 1 : -1;
  const bands = [band(s, { dir, color: '#FFFFFF', name: 'Card edge', len: 420, amp: 10, lead: [3, 31], trail: [53, 81], wob: 4 }),
    band(s, { dir, color, name: 'Card', len: 420, amp: 10, lead: [6, 34], trail: [49, 77], wob: 4 })];
  const hop = (f, a, b, h) => (f > a && f < b ? -h * Math.sin((Math.PI * (f - a)) / (b - a)) : 0);
  const lead = bands[0].lead, trail = bands[1].trail;
  swimmer(s, 'milkfish', { x: f => lead(f) + face * 190, y: f => 640 + hop(f, 4, 15, 230) + hop(f, 15, 26, 250) + hop(f, 26, 37, 220), size: 1.5, face, rock: 1 });
  swimmer(s, 'milkfish', { x: f => (f < 48 ? (face > 0 ? -900 : 2800) : trail(f) + face * 230), y: f => 560 + hop(f, 50, 62, 200) + hop(f, 62, 74, 200) + hop(f, 74, 86, 160), size: 1.2, face, ph: 2 });
  return s;
}

/** L8 Lens roll: the app mark grows until its lens is the whole frame; the wave rolls through and lifts off the top. */
export function l8() {
  const s = make('L8 Lens roll');
  const mark = make('mark'); mark.w = 600; mark.h = 600;
  mark.shape({ name: 'Lens', d: circle(300, 300, 300), fill: '#005A9C' });
  const roll = f => 2 * Math.PI * (f / 40);
  const WAVE = Array.from({ length: 53 }, (_, i) => `${i ? 'L' : 'M'}${40 + i * 10} 192`).join('');
  mark.shape({ name: 'Wave', d: WAVE, stroke: '#FFFFFF', width: 44, bend: f => ([x, y]) => [x, y + 36 * Math.sin((TAU * (x - 40 - 260 * (f / 40))) / 260)], bendStep: 2, bendTol: 0.5 });
  mark.shape({ name: 'Fish', d: 'M114 378C114 308 308 238 428 354L512 292C492 349.33 492 406.67 512 464L428 402C308 518 114 448 114 378Z', fill: '#FFFFFF' });
  mark.shape({ name: 'Fish eye', d: circle(176, 360, 18), fill: '#005A9C' });
  const zoom = f => (f < 38 ? lerp(0.5, 3.9, out(f, 0, 38, 'in')) : lerp(3.9, 8, out(f, 38, 90, 'in')));
  // Under the mark: once the lens fills the frame the field holds the brand blue, so the mark can roll off the top.
  s.shape({ name: 'Brand field', d: `M-100 -100L${W + 100} -100L${W + 100} ${H + 100}L-100 ${H + 100}Z`, fill: '#005A9C', ip: 38, op: N });
  s.comp(mark, { name: 'Mark', at: [W / 2, H / 2], scale: f => { const k = 100 * zoom(f); return [k, k]; }, rotate: f => -6 * (1 - out(f, 0, 30, 'out')), step: 1 });
  return s;
}

/** L9 Bubble stamp: bubbles swell until they fill the frame, hold for the title, then pop from the middle outward. */
export function l9() {
  const s = make('L9 Bubble stamp');
  const r = seeded(9), cols = 10, rows = 6, dx = W / (cols - 1), dy = H / (rows - 1), items = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) items.push({ x: i * dx + (r() - 0.5) * 50, y: j * dy + (r() - 0.5) * 50, R: 215 + r() * 40, j, i });
  const mid = [W / 2, H / 2], dist = b => Math.hypot(b.x - mid[0], b.y - mid[1]);
  const maxd = Math.max(...items.map(dist));
  items.forEach((b, n) => {
    const a = 1 + ((rows - 1 - b.j) * 4 + r() * 6), pop = 46 + 14 * (dist(b) / maxd) + r() * 2;
    const k = f => (f < pop ? Math.min(1, Math.max(0, (f - a) / 14)) * (1 + 0.06 * Math.sin(f * 0.3 + n)) * (f > a + 14 ? 1 : 1) : Math.max(0, 1.18 - (f - pop) * 0.4));
    const sc = f => { const g = f < a + 14 ? out(f, a, a + 14, 'back') : 1; const z = f < pop ? g : Math.max(0, 1.15 - (f - pop) * 0.4); const v = 100 * b.R / 100 * z; return [v, v]; };
    s.shape({ name: 'Bubble', d: circle(0, 0, 100), fill: { from: [-100, -100], to: [100, 100], stops: [[0, '#E6F6FF'], [0.55, '#A9CDEB'], [1, '#5FA3DA']] }, stroke: '#FFFFFF', width: 3, at: [b.x, b.y], scale: sc, ip: a, op: pop + 6, step: 1 });
    s.shape({ name: 'Sheen', d: circle(-44, -50, 26, 18), fill: '#FFFFFF', opacity: 70, at: [b.x, b.y], scale: sc, ip: a, op: pop + 6, step: 1 });
  });
  return s;
}
