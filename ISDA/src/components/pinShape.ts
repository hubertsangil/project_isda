/**
 * The map pin's outline as path data (09 · Map). The frame and its stem are
 * drawn in one colour, in one Skia group with one shadow, so the pin reads as
 * a single shape: the stem flares out of the frame on concave curves instead
 * of a triangle butting against a square.
 *
 * Angles are in radians in screen axes (y down): π/2 points straight down,
 * the way an ordinary pin's tip does. The helpers that the fan animates run on
 * the UI thread, so they are worklets and read only plain numbers.
 */
import { pin, radius } from '../theme';

/** Half the photo square, and its corner radius. */
const HALF = pin.body / 2;
const CORNER = radius.control;
/** Half the stem's width where it leaves the frame. */
const BASE = pin.stemBase / 2;
/** Half its width along a fanned pin's run to the spot. */
const NECK = pin.stemNeck / 2;

/** The pin view: the body plus the overhang on each side, and the tip's room under it. */
export const PIN_BOX = { width: pin.body + pin.overhang * 2, height: pin.overhang + pin.body + pin.tipHeight };
/** The body's centre inside the pin view. */
export const BODY_CENTER = { x: PIN_BOX.width / 2, y: pin.overhang + pin.body / 2 };
/** Straight down. */
export const DOWN = Math.PI / 2;
/** From the body's centre to an ordinary pin's point: the bottom of the pin view. */
export const TIP_REACH = HALF + pin.tipHeight;
/** Room round the shape for its shadow. */
export const SHADOW_ROOM = pin.shadow.blur * 2 + pin.shadow.dy;

/**
 * Distance from the body's centre to the edge of its rounded square along
 * `angle`, so the stem leaves from the frame's edge on a side or a corner alike.
 */
export function pinEdgeDistance(angle: number): number {
  'worklet';
  const a = Math.abs(Math.cos(angle));
  const b = Math.abs(Math.sin(angle));
  // Where the ray leaves the square without rounding.
  const flat = HALF / Math.max(a, b);
  const straight = HALF - CORNER;
  if (Math.min(flat * a, flat * b) <= straight) return flat;
  // Otherwise it leaves through the corner's arc, centred at (straight, straight).
  const sum = a + b;
  return straight * sum + Math.sqrt(straight * straight * sum * sum - 2 * straight * straight + CORNER * CORNER);
}

/** The frame: the body's rounded square round (cx, cy). */
export function pinBodyPath(cx: number, cy: number): string {
  'worklet';
  const x = cx - HALF;
  const y = cy - HALF;
  const w = pin.body;
  const r = CORNER;
  return (
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + w - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + w}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + w - r}V${y + r}` +
    `A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

/**
 * An ordinary pin's tip along `angle`, from inside the frame to a point
 * `reach` from the body's centre. It leaves the frame wide, on concave
 * curves, like a drop's tail, rather than as a triangle against a square.
 */
export function pinStemPath(cx: number, cy: number, angle: number, reach: number): string {
  'worklet';
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  // Local (along, across) to canvas.
  const at = (u: number, v: number) => `${cx + u * ux - v * uy} ${cy + u * uy + v * ux}`;
  const edge = pinEdgeDistance(angle);
  // Starts tucked inside the frame, which shares its colour.
  const start = edge - 3;
  const tip = Math.max(reach, edge + pin.tipHeight * 0.6);
  const reachIn = edge + (tip - edge) * 0.45;
  return (
    `M${at(start, -BASE)}C${at(edge + 1.5, -BASE * 0.4)} ${at(reachIn, -1.8)} ${at(tip, 0)}` +
    `C${at(reachIn, 1.8)} ${at(edge + 1.5, BASE * 0.4)} ${at(start, BASE)}Z`
  );
}

/**
 * A fanned pin's tail: it leaves from the middle of the frame's side that
 * faces the spot (never a corner), straight out like an ordinary pin's tip,
 * then bends on a smooth curve to the spot at (sx, sy). Drawn as a ribbon
 * that flares where it meets the frame and runs on thin, so frame and tail
 * read as one shape. Empty while the spot is still under the frame.
 */
export function pinTailPath(cx: number, cy: number, sx: number, sy: number): string {
  'worklet';
  const dx = sx - cx;
  const dy = sy - cy;
  // The side facing the spot: its outward normal.
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const nx = vertical ? 0 : Math.sign(dx);
  const ny = vertical ? Math.sign(dy) || 1 : 0;
  const x0 = cx + nx * (HALF - 3);
  const y0 = cy + ny * (HALF - 3);
  // How far past that side the spot lies; under or beside the frame, no tail yet.
  const past = (sx - cx) * nx + (sy - cy) * ny - HALF;
  if (past < pin.tipHeight) return '';
  const run = Math.hypot(sx - (cx + nx * HALF), sy - (cy + ny * HALF));
  // Leaves square to the side, then curves round to the spot.
  const lead = Math.min(run * 0.45, HALF + pin.tipHeight * 2);
  const x1 = cx + nx * (HALF + lead);
  const y1 = cy + ny * (HALF + lead);
  const x2 = (x1 + sx) / 2;
  const y2 = (y1 + sy) / 2;
  const flareEnd = Math.min(0.4, (pin.tipHeight * 1.4) / (run + 3));
  const steps = 24;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    // Denser near the frame, where the flare curves fastest.
    const t = Math.pow(i / steps, 1.6);
    const m = 1 - t;
    const bx = m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * sx;
    const by = m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * sy;
    let tx = 3 * m * m * (x1 - x0) + 6 * m * t * (x2 - x1) + 3 * t * t * (sx - x2);
    let ty = 3 * m * m * (y1 - y0) + 6 * m * t * (y2 - y1) + 3 * t * t * (sy - y2);
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    // Concave flare out of the frame, then a slow taper to the spot.
    const f = Math.min(t / flareEnd, 1);
    const half = t < flareEnd ? NECK + (BASE - NECK) * (1 - f) * (1 - f) : NECK * (1 - 0.4 * ((t - flareEnd) / (1 - flareEnd)));
    left.push(`${bx - ty * half} ${by + tx * half}`);
    right.push(`${bx + ty * half} ${by - tx * half}`);
  }
  return `M${left.join('L')}L${right.reverse().join('L')}Z`;
}

