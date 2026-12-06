export const OPTICS_MODEL_VERSION = 'optics-wacodi-1';
export type Illumination = 'sunny' | 'overcast';

type Vector = readonly [number, number, number];
type Matrix = readonly [Vector, Vector, Vector];

const srgbToXyz: Matrix = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505],
];
const bradford: Matrix = [
  [0.8951, 0.2664, -0.1614],
  [-0.7502, 1.7135, 0.0367],
  [0.0389, -0.0685, 1.0296],
];
const inverseBradford: Matrix = [
  [0.9869929054667123, -0.1470542564209901, 0.1599626516637313],
  [0.4323052697233945, 0.5183602715367776, 0.0492912282128556],
  [-0.0085286645751773, 0.0400428216540849, 0.96848669578755],
];
const sourceWhite: Record<Illumination, Vector> = {
  sunny: [0.96, 1, 0.99],
  overcast: [0.98, 1, 1.05],
};
const hueLimits = [
  227.168, 220.977, 209.994, 190.779, 163.084, 132.999, 109.054,
  94.037, 83.346, 74.572, 67.957, 62.186, 56.435, 50.665, 45.129,
  39.769, 34.906, 30.439, 26.337, 22.741,
];

function multiply(matrix: Matrix, [x, y, z]: Vector): Vector {
  const dot = ([a, b, c]: Vector) => a * x + b * y + c * z;
  return [dot(matrix[0]), dot(matrix[1]), dot(matrix[2])];
}

function adaptationScale(white: Vector): Vector {
  const source = multiply(bradford, white);
  const target = multiply(bradford, [1, 1, 1]);
  return [target[0] / source[0], target[1] / source[1], target[2] / source[2]];
}

const channelToLinear = Array.from({length: 256}, (_, channel) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});

function percentile(sorted: number[], fraction: number): number {
  const rank = fraction * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.min(lower + 1, sorted.length - 1);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (rank - lower);
}

interface OpticalMetrics {
  glareRatio: number;
  darkRatio: number;
  illumination: Illumination;
  opticsModelVersion: typeof OPTICS_MODEL_VERSION;
}

export type OpticalResult = OpticalMetrics & (
  | {ok: true; fuClass: number; hueAngle: number}
  | {ok: false; reason: 'glare' | 'dark' | 'no_valid_water'}
);

export function analyseRgba(
  pixels: Uint8Array,
  width: number,
  height: number,
  imageWidth: number,
  illumination: Illumination,
): OpticalResult {
  if (![width, height, imageWidth].every(size => Number.isSafeInteger(size) && size > 0) ||
    pixels.length !== width * height * 4) {
    throw new Error('Invalid sRGB region dimensions');
  }
  let glareCount = 0;
  let darkCount = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    if (Math.max(red, green, blue) === 255) glareCount += 1;
    if (Math.min(red, green, blue) === 0) darkCount += 1;
  }
  const metrics: OpticalMetrics = {
    glareRatio: glareCount / (width * height),
    darkRatio: darkCount / (width * height),
    illumination,
    opticsModelVersion: OPTICS_MODEL_VERSION,
  };
  if (metrics.glareRatio > 0.4) return {...metrics, ok: false, reason: 'glare'};
  if (metrics.darkRatio > 0.4) return {...metrics, ok: false, reason: 'dark'};

  const [scaleL, scaleM, scaleS] = adaptationScale(sourceWhite[illumination]);
  const tileSize = Math.max(16, Math.round(41 * imageWidth / 4608));
  let selectedHue = Infinity;
  for (let top = 0; top + tileSize <= height; top += tileSize) {
    for (let left = 0; left + tileSize <= width; left += tileSize) {
      const hues: number[] = [];
      const saturations: number[] = [];
      for (let y = top; y < top + tileSize; y += 1) {
        for (let x = left; x < left + tileSize; x += 1) {
          const offset = (y * width + x) * 4;
          const red = pixels[offset];
          const green = pixels[offset + 1];
          const blue = pixels[offset + 2];
          if (Math.max(red, green, blue) === 255 || Math.min(red, green, blue) === 0) continue;
          const xyz = multiply(srgbToXyz, [channelToLinear[red], channelToLinear[green], channelToLinear[blue]]);
          const [l, m, s] = multiply(bradford, xyz);
          const [adaptedX, adaptedY, adaptedZ] = multiply(inverseBradford, [l * scaleL, m * scaleM, s * scaleS]);
          const total = adaptedX + adaptedY + adaptedZ;
          if (total <= 0) continue;
          const dx = adaptedX / total - 1 / 3;
          const dy = adaptedY / total - 1 / 3;
          hues.push((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360);
          saturations.push(Math.hypot(dx, dy));
        }
      }
      if (hues.length < tileSize * tileSize / 2) continue;
      hues.sort((a, b) => a - b);
      const spread = percentile(hues, 0.9) - percentile(hues, 0.1);
      if (percentile(hues, 0.05) <= 21 || percentile(hues, 0.95) >= 230 ||
        spread <= 0.8 || spread >= 4) continue;
      saturations.sort((a, b) => a - b);
      if (percentile(saturations, 0.5) <= 0.02) continue;
      selectedHue = Math.min(selectedHue, percentile(hues, 0.5));
    }
  }
  if (!Number.isFinite(selectedHue)) return {...metrics, ok: false, reason: 'no_valid_water'};
  const index = hueLimits.findIndex(limit => selectedHue > limit);
  return {
    ...metrics,
    ok: true,
    fuClass: index === -1 ? 21 : index + 1,
    hueAngle: Math.round(selectedHue * 100) / 100,
  };
}
