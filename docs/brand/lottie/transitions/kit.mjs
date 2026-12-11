/**
 * Shared parts for the video-board transitions: full-frame 1920x1080 covers.
 * Every transition is N frames at 30 fps and is fully opaque from COVER_FROM to COVER_TO, so the film swaps scenes
 * at frame COVER without a visible seam. Placement numbers are read by videos/linaw-cs413-board/film/film.js through
 * transitions.json (written by build.mjs).
 */
import { Scene, TAU, track, circle, roundRect } from '../lottie.mjs';
import { addFish } from '../fish.mjs';
import { beat, blink } from '../parts.mjs';

export const W = 1920, H = 1080, N = 90, COVER = 42, COVER_FROM = 39, COVER_TO = 46;
export { Scene, TAU, track, circle, roundRect, beat, blink, addFish };
export const make = name => new Scene(name, W, H, N);

const MARG = 200;
const place = {
  up: (m, a) => [a, H + MARG - m], down: (m, a) => [a, m - MARG],
  right: (m, a) => [m - MARG, a], left: (m, a) => [W + MARG - m, a],
};
const AXIS = { up: H, down: H, right: W, left: W };
const ACROSS = { up: W, down: W, right: H, left: H };
/** Mean edge position on screen along the motion axis, for things that ride an edge. */
export const edgeAt = (dir, e) => place[dir](e, 0)[dir === 'up' || dir === 'down' ? 1 : 0];

/** Half-wave anchors along the edge, joined by the same cubic shape water.mjs uses. */
function waveEdge(a0, a1, len, amp, base) {
  const pts = [];
  let up = true;
  for (let a = a0; a < a1 + len / 2; a += len / 2, up = !up) pts.push([base + (up ? -amp : amp), a]);
  const t = len * 0.182, segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [m0, p0] = pts[i], [m1, p1] = pts[i + 1];
    segs.push([[m0, p0 + t], [m1, p1 - t], [m1, p1]]);
  }
  return { pts, segs };
}
const cubic = ([a, b, c]) => `C${a[0].toFixed(2)} ${a[1].toFixed(2)} ${b[0].toFixed(2)} ${b[1].toFixed(2)} ${c[0].toFixed(2)} ${c[1].toFixed(2)}`;
const reversed = ([a, b, c], from) => `C${b[0].toFixed(2)} ${b[1].toFixed(2)} ${a[0].toFixed(2)} ${a[1].toFixed(2)} ${from[0].toFixed(2)} ${from[1].toFixed(2)}`;

/**
 * A band of water (or card, or colour) that sweeps across the frame in direction `dir`.
 * Its leading edge goes from nothing to past the far side over lead:[f0, f1]; its trailing edge follows over
 * trail:[f0, f1]. Between the two it covers the frame. Both edges are waves of `len` and `amp`.
 * lead/trail positions are returned so riders (fish, the sun) can follow the edge.
 */
export function band(s, { dir, color, lead, trail, len = 260, amp = 22, foam, wob = 10, name = 'Band', how = 'inOut' }) {
  const L = AXIS[dir] + 2 * MARG, across = ACROSS[dir], START = -140, END = L + 140;
  const eLead = track([[lead[0], START, how], [lead[1], END]]);
  const eTrail = track([[trail[0], START, how], [trail[1], END]]);
  const a0 = -320, a1 = across + 320;
  const lead_ = waveEdge(a0, a1, len, amp, 0), trail_ = waveEdge(a0, a1, len, amp, 5000);
  const first = lead_.pts[0], last = lead_.pts.at(-1), tfirst = trail_.pts[0], tlast = trail_.pts.at(-1);
  let d = `M${first[0].toFixed(2)} ${first[1].toFixed(2)}${lead_.segs.map(cubic).join('')}L${tlast[0].toFixed(2)} ${tlast[1].toFixed(2)}`;
  for (let i = trail_.segs.length - 1; i >= 0; i--) d += reversed(trail_.segs[i], trail_.pts[i]);
  d += 'Z';
  const bend = f => ([x, y]) => {
    const tr = x > 2500, e = (tr ? eTrail(f) + (x - 5000) : eLead(f) + x) + wob * Math.sin(y / 95 + f * 0.42 + (tr ? 1.7 : 0));
    return place[dir](e, y);
  };
  s.shape({ name, d, fill: color, bend, bendStep: 3, bendTol: 0.7 });
  if (foam) {
    const open = `M${first[0].toFixed(2)} ${first[1].toFixed(2)}${lead_.segs.map(cubic).join('')}`;
    s.shape({ name: `${name} foam`, d: open, stroke: foam, width: 9, bend, bendStep: 3, bendTol: 0.7 });
  }
  const mean = f => place[dir](eLead(f), 0), meanT = f => place[dir](eTrail(f), 0);
  return { lead: f => edgeAt(dir, eLead(f)), trail: f => edgeAt(dir, eTrail(f)), at: mean, atT: meanT };
}

/** Stacked bands, lightest first, darkest on top. Each lags the one before it, and leaves in the reverse order. */
export function stack(s, dir, colors, { foam = '#F2FBFF', gap = 2.2, sweep = 26, startLead = 3, startTrail = 47, ...o } = {}) {
  const n = colors.length;
  return colors.map((color, k) => band(s, {
    dir, color, name: `Band ${k}`, foam: k === n - 1 ? foam : undefined,
    lead: [startLead + gap * k, startLead + gap * k + sweep],
    trail: [startTrail + gap * (n - 1 - k), startTrail + gap * (n - 1 - k) + sweep + 4],
    ...o,
  }));
}

/** A fish that crosses the frame. x, y are functions of frame; `face` is 1 (right) or -1 (left). */
export function swimmer(s, species, { x, y, size = 1.3, face = 1, ph = 0, rock = 1 }) {
  const wag = f => Math.sin(f * 0.5 + ph);
  return addFish(s, species, {
    x, y, face: () => face,
    rotate: f => face * 4 * rock * wag(f),
    stretch: () => 1.1, curve: f => 0.1 * Math.sin(f * 0.3 + ph), amp: () => 0.55,
    phase: f => ph + f * 0.9, lookX: () => 0.8, lookY: () => 0, mouth: () => 0,
    lid: track(blink([8 + (ph * 7 | 0) % 9, 30])), flap: f => 14 * Math.sin(f * 0.9 + ph),
  }, size);
}

/** A solid disc growing from (cx, cy). */
export function disc(s, { cx, cy, r, color, grow, ip = 0, op = N, name = 'Disc', ...o }) {
  return s.shape({ name, d: circle(0, 0, r), fill: color, at: [cx, cy], scale: f => { const k = 100 * grow(f); return [k, k]; }, ip, op, step: 2, ...o });
}

/** A full-frame colour with a round hole that grows from (cx, cy): the reveal. */
export function iris(s, { cx, cy, color, radius, ip, op = N, edge, edgeWidth = 18, name = 'Iris' }) {
  const R = 100, d = `M-100 -100L${W + 100} -100L${W + 100} ${H + 100}L-100 ${H + 100}Z${circle(cx, cy, R)}`;
  const map = f => ([x, y]) => { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy > 150 * 150) return [x, y]; const k = Math.max(0.02, radius(f)) / R; return [cx + dx * k, cy + dy * k]; };
  s.shape({ name, d, fill: color, hole: true, bend: map, bendStep: 2, bendTol: 0.8, ip, op });
  if (edge) s.shape({ name: `${name} edge`, d: circle(0, 0, 100), stroke: edge, width: edgeWidth, at: [cx, cy], scale: f => { const k = Math.max(0.02, radius(f)); return [k, k]; }, ip, op, step: 2 });
}

export const seeded = seed => { let a = seed; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
