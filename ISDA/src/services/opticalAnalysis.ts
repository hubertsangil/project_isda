export const OPTICS_MODEL_VERSION = 'optics-wacodi-1';
export type Illumination = 'sunny' | 'overcast';

type Vector = readonly [number, number, number];
export type Matrix = readonly [Vector, Vector, Vector];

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

export function fuClassFromHue(hue: number): number {
  const index = hueLimits.findIndex(limit => hue > limit);
  return index === -1 ? 21 : index + 1;
}

function multiply(matrix: Matrix, [x, y, z]: Vector): Vector {
  const dot = ([a, b, c]: Vector) => a * x + b * y + c * z;
  return [dot(matrix[0]), dot(matrix[1]), dot(matrix[2])];
}

function adaptationScale(white: Vector): Vector {
  const source = multiply(bradford, white);
  const target = multiply(bradford, [1, 1, 1]);
  return [target[0] / source[0], target[1] / source[1], target[2] / source[2]];
}

function adaptedRgbMatrix(white: Vector): Matrix {
  const [scaleL, scaleM, scaleS] = adaptationScale(white);
  const convert = (rgb: Vector) => {
    const [l, m, s] = multiply(bradford, multiply(srgbToXyz, rgb));
    return multiply(inverseBradford, [l * scaleL, m * scaleM, s * scaleS]);
  };
  const red = convert([1, 0, 0]);
  const green = convert([0, 1, 0]);
  const blue = convert([0, 0, 1]);
  return [
    [red[0], green[0], blue[0]],
    [red[1], green[1], blue[1]],
    [red[2], green[2], blue[2]],
  ];
}

const adaptedRgb: Record<Illumination, Matrix> = {
  sunny: adaptedRgbMatrix(sourceWhite.sunny),
  overcast: adaptedRgbMatrix(sourceWhite.overcast),
};

const channelToLinear = Array.from({length: 256}, (_, channel) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});

function percentile(sorted: Float64Array, fraction: number): number {
  'worklet';
  const rank = fraction * (sorted.length - 1);
  const lower = Math.floor(rank);
  const upper = Math.min(lower + 1, sorted.length - 1);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (rank - lower);
}

/** Where a tile's samples sit in a byte buffer: one sample every `sampleBytes`, one row every `rowBytes`. */
export interface PixelLayout {
  rowBytes: number;
  sampleBytes: number;
  /** Byte offsets of each channel inside a pixel (RGBA: 0, 1, 2; BGRA: 2, 1, 0). */
  red: number;
  green: number;
  blue: number;
}

/** The adapted sRGB-to-XYZ matrix for one illumination, as plain arrays a worklet can capture. */
export function adaptedMatrix(illumination: Illumination): Matrix {
  return adaptedRgb[illumination];
}

export const linearChannel: readonly number[] = channelToLinear;

/**
 * Applies the optics-wacodi-1 tile rules to one tileSize x tileSize block of
 * samples starting at byte `origin`. Returns the tile's median hue if it
 * passes, otherwise NaN. `hues` and `saturations` are scratch buffers of at
 * least tileSize^2 entries. Shared by the photo analysis and the live
 * framing check so both apply the same rules.
 */
export function acceptedTileHue(
  pixels: Uint8Array,
  layout: PixelLayout,
  origin: number,
  tileSize: number,
  matrix: Matrix,
  linear: readonly number[],
  hues: Float64Array,
  saturations: Float64Array,
): number {
  'worklet';
  const [[xr, xg, xb], [yr, yg, yb], [zr, zg, zb]] = matrix;
  const {rowBytes, sampleBytes} = layout;
  let valid = 0;
  for (let row = 0; row < tileSize; row += 1) {
    let offset = origin + row * rowBytes;
    for (let column = 0; column < tileSize; column += 1, offset += sampleBytes) {
      const red = pixels[offset + layout.red];
      const green = pixels[offset + layout.green];
      const blue = pixels[offset + layout.blue];
      if (Math.max(red, green, blue) === 255 || Math.min(red, green, blue) === 0) continue;
      const r = linear[red];
      const g = linear[green];
      const b = linear[blue];
      const adaptedX = xr * r + xg * g + xb * b;
      const adaptedY = yr * r + yg * g + yb * b;
      const adaptedZ = zr * r + zg * g + zb * b;
      const total = adaptedX + adaptedY + adaptedZ;
      if (total <= 0) continue;
      const dx = adaptedX / total - 1 / 3;
      const dy = adaptedY / total - 1 / 3;
      const hue = Math.atan2(dy, dx) * 180 / Math.PI;
      hues[valid] = hue < 0 ? hue + 360 : hue;
      saturations[valid] = Math.hypot(dx, dy);
      valid += 1;
    }
  }
  if (valid < tileSize * tileSize / 2) return NaN;
  const tileHues = hues.subarray(0, valid).sort();
  const spread = percentile(tileHues, 0.9) - percentile(tileHues, 0.1);
  // The reference rejects both overly uniform and heterogeneous tiles.
  if (percentile(tileHues, 0.05) <= 21 || percentile(tileHues, 0.95) >= 230 ||
    spread <= 0.8 || spread >= 4) return NaN;
  const tileSaturations = saturations.subarray(0, valid).sort();
  if (percentile(tileSaturations, 0.5) <= 0.02) return NaN;
  return percentile(tileHues, 0.5);
}

interface OpticalMetrics {
  glareRatio: number;
  darkRatio: number;
  illumination: Illumination;
  opticsModelVersion: typeof OPTICS_MODEL_VERSION;
}

export type OpticalResult = OpticalMetrics & (
  | {ok: true; fuClass: number; hueAngle: number}
  | {ok: false; reason: 'glare' | 'dark' | 'no_valid_water' | 'region_too_small'}
);

/** imageWidth is the orientation-corrected full frame width at the same pixel scale as the ROI. */
export function analyseRgba(
  pixels: Uint8Array,
  width: number,
  height: number,
  imageWidth: number,
  illumination: Illumination,
): OpticalResult {
  if (![width, height, imageWidth].every(size => Number.isSafeInteger(size) && size > 0) ||
    imageWidth < width || pixels.length !== width * height * 4) {
    throw new Error('Invalid sRGB region dimensions');
  }
  const scaledTile = 41 * imageWidth / 4608;
  const floor = Math.floor(scaledTile);
  const roundedTile = scaledTile - floor === 0.5 ? floor + floor % 2 : Math.round(scaledTile);
  const tileSize = Math.max(16, roundedTile);
  let glareCount = 0;
  let darkCount = 0;
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    if (Math.max(red, green, blue) === 255) glareCount += 1;
    // optics-wacodi-1 treats a clipped low channel as unreliable, even in saturated pixels.
    if (red === 0 || green === 0 || blue === 0) darkCount += 1;
  }
  const metrics: OpticalMetrics = {
    glareRatio: glareCount / (width * height),
    darkRatio: darkCount / (width * height),
    illumination,
    opticsModelVersion: OPTICS_MODEL_VERSION,
  };
  if (width < tileSize || height < tileSize) {
    return {...metrics, ok: false, reason: 'region_too_small'};
  }
  if (metrics.glareRatio > 0.4) return {...metrics, ok: false, reason: 'glare'};
  if (metrics.darkRatio > 0.4) return {...metrics, ok: false, reason: 'dark'};

  const matrix = adaptedRgb[illumination];
  const layout: PixelLayout = {rowBytes: width * 4, sampleBytes: 4, red: 0, green: 1, blue: 2};
  const hues = new Float64Array(tileSize * tileSize);
  const saturations = new Float64Array(tileSize * tileSize);
  let selectedHue = Infinity;
  for (let top = 0; top + tileSize <= height; top += tileSize) {
    for (let left = 0; left + tileSize <= width; left += tileSize) {
      const hue = acceptedTileHue(
        pixels, layout, (top * width + left) * 4, tileSize, matrix, channelToLinear, hues, saturations,
      );
      // WACODI uses the lowest accepted tile median to reduce blue sky reflection.
      if (!Number.isNaN(hue)) selectedHue = Math.min(selectedHue, hue);
    }
  }
  if (!Number.isFinite(selectedHue)) return {...metrics, ok: false, reason: 'no_valid_water'};
  return {
    ...metrics,
    ok: true,
    fuClass: fuClassFromHue(selectedHue),
    hueAngle: Math.round(selectedHue * 100) / 100,
  };
}
