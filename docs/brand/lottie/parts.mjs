/** Moves and bits of water the pictures share. */
import { FPS, TAU, circle } from './lottie.mjs';

/** Tail phase: the beats per second can change, and the loop still ends on a whole beat. */
export function beat(rate, frames) {
  const sum = [0];
  for (let f = 0; f < frames; f++) sum.push(sum[f] + rate(f) / FPS);
  const whole = Math.round(sum[frames]) / sum[frames];
  return f => TAU * whole * (sum[Math.floor(f)] + ((sum[Math.floor(f) + 1] ?? sum[frames]) - sum[Math.floor(f)]) * (f % 1));
}
export const blink = at => at.flatMap(f => [[f, 0, 'linear'], [f + 3, 1, 'linear'], [f + 5, 1, 'linear'], [f + 8, 0]]);

/** Each [x, y, radius, start, life, rise]. */
export const bubbles = (s, all) => all.forEach(([x, y, r, start, life, rise]) => {
  const t = f => (f - start) / life;
  s.shape({ name: 'Bubble', d: circle(0, 0, r), fill: { from: [-r, -r], to: [r, r], stops: [[0, '#E6F6FF'], [1, '#7CC1EE']] }, ip: start, op: start + life, step: 4,
    at: f => [x + 5 * Math.sin(t(f) * TAU * 1.3 + r), y - rise * t(f) ** 1.15], scale: f => { const k = 100 * Math.min(1, t(f) * 6) * (t(f) > 0.92 ? 1.25 : 1); return [k, k]; }, opacity: f => 85 * Math.min(1, (1 - t(f)) * 8) });
});

/** The fish breaking the surface: a crown of water, drops thrown up, and a ripple. */
export function splash(s, { x, y, at, power }) {
  const life = 26, t = f => (f - at) / life, water = { from: [0, -44], to: [0, 6], stops: [[0, '#F2FBFF'], [1, '#79C2F0']] };
  s.shape({ name: 'Splash', d: 'M-44 6C-40 -8 -46 -20 -52 -28C-38 -24 -30 -14 -26 -8C-24 -24 -24 -36 -18 -46C-10 -34 -10 -20 -6 -10C0 -22 8 -36 20 -44C18 -30 20 -18 22 -8C28 -16 40 -24 54 -26C46 -16 42 -6 44 6Z', fill: water, at: [x, y + 4], ip: at, op: at + life, step: 1,
    scale: f => [power * (55 + 60 * t(f) ** 0.6), power * 105 * Math.sin(Math.PI * Math.min(1, t(f) ** 0.62))] });
  for (const [k, [vx, vy, r]] of [[-3.4, -5.4, 4.4], [-1.9, -7.6, 3.2], [-0.5, -6.2, 5], [1.1, -8.2, 3.4], [2.4, -6.4, 4.6], [3.9, -4.8, 3]].entries()) {
    const drop = f => Math.max(0, f - at - 1);
    s.shape({ name: 'Drop', d: circle(0, 0, r), fill: k % 2 ? '#DFF3FF' : '#A9DBF8', ip: at + 1, op: at + life + 4, step: 2,
      at: f => [x + vx * power * drop(f), y - 4 + vy * power * drop(f) + 0.3 * drop(f) ** 2], scale: f => { const z = 100 * (1 - 0.5 * (drop(f) / (life + 3)) ** 2); return [z, z]; } });
  }
  s.shape({ name: 'Ripple', d: 'M-40 0C-20 5 20 5 40 0', stroke: '#E6F6FF', width: 4, at: [x, y + 8], ip: at + 4, op: at + 36, step: 3,
    scale: f => [30 + 4.4 * (f - at - 4), 100], opacity: f => 90 * (1 - (f - at - 4) / 32) });
}

/** Fins that never stop: `n` flaps a loop. */
export const flaps = (n, frames, size = 16) => f => size * Math.sin((TAU * n * f) / frames);
