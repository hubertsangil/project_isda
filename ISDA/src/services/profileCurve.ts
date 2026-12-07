type Breakpoint = readonly [input: number, suitability: number];

export function validateProfileCurve(curve: unknown): Breakpoint[] {
  if (!Array.isArray(curve) || curve.length < 2) {
    throw new Error('A profile is missing its suitability curve');
  }
  let previous = -Infinity;
  for (const point of curve) {
    if (
      !Array.isArray(point) || point.length !== 2 ||
      typeof point[0] !== 'number' || !Number.isFinite(point[0]) || point[0] <= previous ||
      typeof point[1] !== 'number' || !Number.isFinite(point[1]) || point[1] < 0 || point[1] > 1
    ) {
      throw new Error('A profile has an invalid suitability curve');
    }
    previous = point[0];
  }
  return curve as Breakpoint[];
}
