import { pin } from '../../../theme';
import { FAN_MIN_RADIUS, fanOffsets } from '../clusterPoints';
import { BODY_CENTER, DOWN, MIN_LEADER, PIN_BOX, POINTER_REACH, fanAngle, fanMarkerOffset, pinEdgeDistance, stemFrame } from '../fanGeometry';
import { TIP_REACH, pinBodyPath, pinStemPath, pinTailPath } from '../../../components/pinShape';

const HALF = pin.body / 2;
const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);
const pointsOf = (path: string) => {
  const n = numbers(path);
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  return pts;
};

test('the frame edge is half the body on each side and further out, but inside the square, at a corner', () => {
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) expect(pinEdgeDistance(angle)).toBeCloseTo(HALF);
  const corner = pinEdgeDistance(Math.PI / 4);
  expect(corner).toBeGreaterThan(HALF);
  expect(corner).toBeLessThan(HALF * Math.SQRT2);
  expect(pinEdgeDistance((3 * Math.PI) / 4)).toBeCloseTo(corner);
  expect(pinEdgeDistance(-Math.PI / 4)).toBeCloseTo(corner);
});

test('a fanned pin points back at its spot', () => {
  expect(fanAngle([0, -80])).toBeCloseTo(DOWN);
  expect(Math.abs(fanAngle([80, 0]))).toBeCloseTo(Math.PI);
  expect(fanAngle([-80, 0])).toBeCloseTo(0);
});

test('the frame and stem are each one closed outline', () => {
  for (const path of [pinBodyPath(40, 40), pinStemPath(40, 40, DOWN, TIP_REACH), pinTailPath(0, 0, -60, 50)]) {
    expect(path.match(/M/g)).toHaveLength(1);
    expect(path.endsWith('Z')).toBe(true);
  }
});

test('an ordinary pin comes to a point at the bottom of the pin view, under the middle', () => {
  const pts = pointsOf(pinStemPath(BODY_CENTER.x, BODY_CENTER.y, DOWN, TIP_REACH));
  const lowest = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
  expect(lowest[0]).toBeCloseTo(PIN_BOX.width / 2);
  expect(lowest[1]).toBeCloseTo(PIN_BOX.height);
  // It leaves the frame wider than it ends: a flare, not a triangle.
  const xs = pts.map(p => p[0]);
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(pin.stemBase - 1);
});

test('a fanned tail leaves from the middle of a side, never a corner, and ends on the spot', () => {
  for (const offset of fanOffsets(6)) {
    const spot: [number, number] = [-offset[0], -offset[1]];
    const pts = pointsOf(pinTailPath(0, 0, spot[0], spot[1]));
    // It starts across the middle of one side: the two first points straddle
    // the side's centre line, both inside the frame's straight part.
    const [a, z] = [pts[0], pts[pts.length - 1]];
    const mid = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
    const onSide = Math.abs(Math.abs(mid[0]) - (HALF - 3)) < 0.01 || Math.abs(Math.abs(mid[1]) - (HALF - 3)) < 0.01;
    expect(onSide).toBe(true);
    expect(Math.min(Math.abs(mid[0]), Math.abs(mid[1]))).toBeLessThan(0.01);
    // Its far end reaches the spot.
    const far = pts[Math.floor(pts.length / 2)];
    expect(Math.hypot(far[0] - spot[0], far[1] - spot[1])).toBeLessThan(pin.stemNeck);
  }
});

test('a fanned tail is empty while the spot is still under the frame', () => {
  expect(pinTailPath(0, 0, 0, 10)).toBe('');
});

test('the marker offset puts the body centre on the ring', () => {
  const [dx, dy] = fanMarkerOffset([50, -60]);
  // The view's centre plus the body's offset inside it lands on the ring point.
  expect(dx).toBe(50);
  expect(dy + (BODY_CENTER.y - PIN_BOX.height / 2)).toBe(-60);
});

test('every fanned pin keeps a run of stem past its flare', () => {
  expect(FAN_MIN_RADIUS).toBeGreaterThanOrEqual(POINTER_REACH + MIN_LEADER);
  for (const count of [2, 3, 6, 9]) {
    for (const offset of fanOffsets(count)) expect(Math.hypot(...offset)).toBeGreaterThanOrEqual(POINTER_REACH + MIN_LEADER - 1);
  }
});

test('the drawing canvas holds the frame, the stem and the spot', () => {
  const offset: [number, number] = [-70, 40];
  const frame = stemFrame(offset);
  const spotX = BODY_CENTER.x - offset[0] - frame.left;
  const spotY = BODY_CENTER.y - offset[1] - frame.top;
  expect(spotX).toBeGreaterThan(0);
  expect(spotX).toBeLessThan(frame.width);
  expect(spotY).toBeGreaterThan(0);
  expect(spotY).toBeLessThan(frame.height);
  expect(frame.width).toBeGreaterThanOrEqual(POINTER_REACH * 2);
});
