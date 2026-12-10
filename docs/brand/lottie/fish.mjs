/**
 * The fish rig: the art in ISDA/src/theme/species.ts hung from one handle. A
 * pose moves the handle; the body, fins and tail bend along a spine.
 */
import { FISH_PUPIL, FISH_SMILE, circlePath as circle, fishArt } from '../../../ISDA/src/theme/species.ts';

/** The point map for a spine bent by `curve` (whole body) and a tail beat of `amp` at `phase`, in radians. */
function spine({ curve, amp, phase }) {
  const X0 = 24, LEN = 130, STEP = 2, pts = [];
  let x = 0, y = 0;
  for (let k = 0; k <= 80; k++) {
    const s = (k * STEP) / LEN, a = curve * s + amp * s ** 1.3 * Math.sin(phase - 2 * s);
    // The fan turns away from us at each end of the beat, so it looks shorter.
    const turn = s > 0.65 ? 1 - Math.min(amp, 0.8) * 0.55 * Math.abs(Math.cos(phase - 2)) : 1;
    pts.push([X0 + x, y, a]);
    x -= STEP * turn * Math.cos(a);
    y -= STEP * turn * Math.sin(a);
  }
  return ([px, py]) => {
    if (px >= X0) return [px, py];
    const t = Math.min((X0 - px) / STEP, 79.99), k = Math.floor(t), u = t - k, [A, B] = [pts[k], pts[k + 1]], m = i => A[i] + (B[i] - A[i]) * u;
    return [m(0) - Math.sin(m(2)) * py, m(1) + Math.cos(m(2)) * py];
  };
}

const none = () => 0, one = () => 1;
const rest = { x: none, y: none, rotate: none, face: one, stretch: one, grow: one, curve: none, amp: () => 0.28, phase: none, lookX: none, lookY: none, lid: none, mouth: none, flap: none };

/**
 * pose: tracks by frame: x, y, rotate (degrees), face (1 right, -1 left, between while turning), stretch (1 = rest),
 * grow (1 = its own size),
 * curve, amp, phase (radians), lookX, lookY (-1..1), lid (0 open, 1 shut), mouth (0 smile, 1 open), flap (degrees)
 */
export function addFish(scene, species, given, size, { sad = false } = {}) {
  const pose = { ...rest, ...given };
  const F = fishArt[species], bend = f => spine({ curve: pose.curve(f), amp: pose.amp(f), phase: pose.phase(f) });
  const parent = scene.handle({
    name: 'Fish', step: 1,
    at: f => [pose.x(f), pose.y(f)],
    rotate: pose.rotate,
    // Mid-turn it flips from thin to thin: at zero width it would vanish for a frame.
    scale: f => {
      const k = size * 100 * pose.grow(f), face = pose.face(f);
      return [k * pose.stretch(f) * (face < 0 ? -1 : 1) * Math.max(0.2, Math.abs(face)), k / pose.stretch(f)];
    },
  });
  const part = o => scene.shape({ parent, lineColor: F.lineColor, lineWidth: 3.2, bendTol: 0.5 / size, ...o });
  part({ ...F.tail, bend });
  for (const fin of F.fins) part({ ...fin, bend });
  part({ name: 'Body', d: F.body, fill: F.bodyFill, bend });
  part({ name: 'Back', d: F.back, fill: F.backFill, bend });
  const { d, color, opacity, stroke: thick } = F.marks;
  part({ name: 'Markings', d, ...(thick ? { stroke: color, width: thick } : { fill: color }), opacity: opacity * 100, bend });
  // Whiskers swing from the corner of the mouth.
  if (F.barbels) {
    const [mx, my] = F.mouth.at;
    part({ name: 'Whiskers', d: F.barbels.d, stroke: F.barbels.color, width: F.barbels.width, anchor: [mx, my], at: [mx, my], rotate: f => pose.flap(f) * 0.35 });
  }
  part({ name: 'Side fin', d: F.side.d, fill: F.side.fill, lines: F.side.lines, at: F.side.at, rotate: pose.flap, scale: f => [100 - Math.abs(pose.flap(f)) * 0.5, 100] });
  const { at: [ex, ey], r } = F.eye, look = f => [ex + r * 0.12 + pose.lookX(f) * 4.5, ey + pose.lookY(f) * 4.5];
  part({ name: 'Eye', d: circle(0, 0, r), fill: '#FFFFFF', at: [ex, ey] });
  part({ name: 'Pupil', d: circle(0, 0, r * 0.61), fill: FISH_PUPIL, at: look });
  part({ name: 'Glint', d: circle(r * 0.22, -r * 0.24, r * 0.18), fill: '#FFFFFF', at: look });
  // The lid drops from the top of the eye; shut, its edge is a smile.
  const R = r + 0.8;
  part({ name: 'Eyelid', d: circle(0, R, R), fill: F.lid, lines: `M${-R + 5} ${R + 2}C-7 ${R + 11} 7 ${R + 11} ${R - 5} ${R + 2}`, lineColor: '#16424D', lineWidth: 3.6, at: [ex, ey - R], scale: f => [100, 100 * pose.lid(f)], opacity: f => (pose.lid(f) > 0.03 ? 100 : 0), step: 1 });
  part({ name: 'Mouth', d: FISH_SMILE, stroke: F.mouth.color, width: 3.6, at: sad ? [F.mouth.at[0], F.mouth.at[1] + 6] : F.mouth.at, scale: sad ? [100, -100] : [100, 100], opacity: f => (pose.mouth(f) > 0.15 ? 0 : 100), step: 1 });
  const open = { at: F.mouth.at, scale: f => [40 + 60 * pose.mouth(f), 100 * pose.mouth(f)], opacity: f => (pose.mouth(f) > 0.15 ? 100 : 0), step: 1 };
  part({ ...open, name: 'Open mouth', d: 'M9 -5C2 -2 -8 -2 -15 -3C-15 9 -6 17 2 14C8 11 10 2 9 -5Z', fill: '#5B1A2B' });
  part({ ...open, name: 'Tongue', d: 'M-11 7C-7 4 1 4 5 9C4 12 3 13.5 2 14C-4 16.5 -9 12 -11 7Z', fill: '#FF7B6B' });
  return parent;
}
