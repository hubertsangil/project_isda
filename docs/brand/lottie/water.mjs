import { Scene, TAU, circle, track } from './lottie.mjs';
import { addFish } from './fish.mjs';
import { beat, blink, bubbles, splash } from './parts.mjs';

/** Home's hero and the guide: the tilapia races in, stops to look at you, leaps past the sun and is gone. */
export function water() {
  const N = 220, W = 1200, H = 520, TOP = 160, s = new Scene('linaw-water', W, H, N);
  const loop = (n, ph = 0) => f => Math.sin(TAU * ((n * f) / N + ph));
  // The sun jumps as the fish goes by.
  const pop = track([[0, 1], [164, 1, 'out'], [171, 1.2, 'sine'], [182, 0.94], [194, 1.03], [206, 1], [N, 1]]), sunAt = [724, 82];
  const rays = Array.from({ length: 8 }, (_, k) => { const a = (k * TAU) / 8; return `M${Math.cos(a) * 41} ${Math.sin(a) * 41}L${Math.cos(a) * 49} ${Math.sin(a) * 49}`; }).join('');
  const big = f => { const k = 100 * pop(f) * (1 + 0.025 * loop(3)(f)); return [k, k]; };
  s.shape({ name: 'Sun rays', d: rays.replace(/-?\d+\.\d+(e-\d+)?/g, n => Number(n).toFixed(2)), stroke: '#FFC24A', width: 6.5, at: sunAt, rotate: track([[0, 0, 'linear'], [160, 45, 'out'], [200, 135, 'linear'], [N, 135]]), scale: big });
  s.shape({ name: 'Sun', d: circle(0, 0, 30), fill: { from: [-14, -24], to: [16, 28], stops: [[0, '#FFE070'], [1, '#FF8F4A']] }, at: sunAt, scale: big });

  const wave = (len, amp) => {
    let d = `M${-2 * len} 380L${-2 * len} ${-amp}`, up = true;
    for (let x = -2 * len; x < W + 2 * len; x += len / 2, up = !up) { const a = up ? -amp : amp, t = len * 0.182; d += `C${x + t} ${a} ${x + len / 2 - t} ${-a} ${x + len / 2} ${-a}`; }
    return `${d}L${W + 2 * len} 380Z`;
  };
  const band = (name, { len, amp, y, trips, bob, ph, stops, depth }) => s.shape({ name, d: wave(len, amp), fill: { from: [0, -amp], to: [0, depth], stops }, step: 4,
    at: f => [(trips * len * f) / N, y + bob * loop(2, ph)(f) + 1.5 * loop(3, ph * 2)(f)] });
  band('Water back', { len: 170, amp: 7, y: TOP - 1, trips: -2, bob: 2.5, ph: 0, depth: 70, stops: [[0, '#A6DCF7'], [1, '#2E86CB']] });
  band('Water', { len: 220, amp: 8, y: TOP + 20, trips: 2, bob: 3, ph: 0.3, depth: 130, stops: [[0, '#3F9ADB'], [0.45, '#1769AE'], [1, '#0A4A80']] });

  const pose = {
    x: track([[0, 30, 'linear'], [10, 280, 'out'], [66, 560, 'sine'], [84, 548], [112, 556], [128, 556, 'inOut'], [142, 544, 'in'], [158, 632, 'linear'], [186, 736, 'linear'], [206, 1000, 'linear'], [218, 1320], [N, 1320]]),
    y: f => (f >= 158 && f <= 186 ? 170 - 76 * (1 - ((f - 172) / 14) ** 2) : track([[0, 232], [30, 216], [60, 228], [84, 222], [106, 229], [128, 224], [142, 236, 'in'], [158, 170]])(Math.min(f, 158)) + (f > 186 ? track([[186, 0, 'out'], [204, 72], [218, 80]])(f) : 0)),
    rotate: track([[0, -4], [24, 8], [44, 4], [60, -13, 'sine'], [74, 4], [92, -3], [112, -2], [128, 0], [142, 13, 'sine'], [152, -46], [160, -44], [172, 0], [184, 48], [192, 34], [206, 4], [N, 0]]),
    stretch: track([[0, 1.14], [24, 1.12], [58, 0.9, 'back'], [72, 1.03], [84, 1], [128, 1], [142, 0.82, 'out'], [152, 1.2], [164, 1.06], [172, 0.98], [184, 1.12], [204, 1.12], [N, 1.14]]),
    face: () => 1,
    // Smaller in the air, so it clears the words on Home's card.
    grow: track([[0, 1], [148, 1], [164, 0.86], [180, 0.86], [194, 1], [N, 1]]),
    curve: track([[0, 0], [48, 0], [62, -0.5], [76, 0.1], [128, 0], [142, 0.7], [152, -0.3], [160, -0.2], [172, -0.95], [186, -0.5], [198, 0], [N, 0]]),
    amp: track([[0, 0.6], [46, 0.55], [72, 0.26], [126, 0.26], [142, 0.3], [150, 0.75], [160, 0.3], [184, 0.3], [194, 0.7], [N, 0.6]]),
    phase: beat(track([[0, 3.4], [44, 3], [70, 1.2], [126, 1.2], [144, 4], [160, 3], [186, 4], [N, 3.4]]), N),
    lookX: track([[0, 0.8], [62, 0.8], [70, 0.1], [104, 0.1], [112, 1], [N, 0.8]]),
    lookY: track([[0, 0], [62, 0], [70, 0.25], [104, 0.25], [112, -0.8], [146, -0.8], [172, 0.2], [N, 0]]),
    lid: track([...blink([80, 90]), [128, 0], [138, 0.35], [146, 0]]),
    mouth: track([[0, 0], [146, 0], [156, 1], [178, 1], [187, 0], [N, 0]]),
    flap: f => 16 * Math.sin((TAU * 12 * f) / N) + track([[0, 10], [60, -18], [80, 0], [142, 24], [160, -38], [180, -30], [192, 12], [N, 10]])(f),
  };
  splash(s, { x: 634, y: TOP + 4, at: 155, power: 1 });
  bubbles(s, [[430, 246, 4, 16, 40, 60], [462, 240, 6, 24, 44, 62], [500, 248, 3.4, 34, 40, 58], [524, 238, 5, 42, 44, 56], [540, 258, 5, 144, 44, 76], [566, 246, 3.6, 149, 40, 62], [520, 266, 4, 152, 46, 80], [742, 226, 5, 188, 32, 38], [720, 240, 4, 190, 30, 48], [760, 246, 6, 189, 31, 50], [470, 300, 4, 164, 56, 110], [520, 304, 6, 172, 48, 112]]);
  addFish(s, 'tilapia_nile', pose, 0.74);
  splash(s, { x: 738, y: TOP + 8, at: 183, power: 1.3 });
  // Thin water in front, so the fish is in it and not on it.
  band('Water front', { len: 260, amp: 6, y: TOP + 44, trips: -2, bob: 3, ph: 0.6, depth: 110, stops: [[0, '#5DB2EA', 0.12], [1, '#0A4A80', 0.24]] });
  bubbles(s, [[626, 232, 3.6, 92, 44, 58], [632, 230, 6, 99, 46, 58], [628, 228, 4.4, 108, 44, 54]]);
  return s;
}
