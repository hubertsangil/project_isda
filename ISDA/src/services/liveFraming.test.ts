import {
  checkFraming,
  checkFramingFrame,
  framingRegion,
  framingRegionFromFramePoints,
  framingRules,
  LIVE_TILE_PX,
  type FrameBuffer,
} from './liveFraming';
import { analyseRgba } from './opticalAnalysis';
import { opticalReferenceFixtures } from './opticalReferenceFixtures';

/** A width x height buffer of one colour with the same +/-1 jitter as opticalAnalysis.test.ts. */
function frame(
  rgb: readonly number[],
  {width = 96, height = 96, order = 'rgba', padding = 0, jitter = 1}:
    {width?: number; height?: number; order?: 'rgba' | 'bgra'; padding?: number; jitter?: number} = {},
): FrameBuffer {
  const bytesPerRow = width * 4 + padding;
  const pixels = new Uint8Array(bytesPerRow * height);
  let state = 13;
  const channels = order === 'rgba' ? [0, 1, 2] : [2, 1, 0];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = y * bytesPerRow + x * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        state = (state * 48271) % 2147483647;
        const noise = jitter ? state % (2 * jitter + 1) - jitter : 0;
        pixels[offset + channels[channel]] = Math.max(0, Math.min(255, rgb[channel] + noise));
      }
      pixels[offset + 3] = 255;
    }
  }
  return {pixels, width, height, bytesPerRow, order};
}

const whole = (buffer: FrameBuffer) => ({x: 0, y: 0, width: buffer.width, height: buffer.height});
const sunny = framingRules('sunny');
const verdictOf = (rgb: readonly number[], options?: Parameters<typeof frame>[1]) => {
  const buffer = frame(rgb, options);
  return checkFraming(buffer, whole(buffer), sunny);
};

const sunnyFixtures = opticalReferenceFixtures.filter(([light]) => light === 'sunny');

test.each(sunnyFixtures)(
  'agrees with the photo analysis in %s light at exposure %s for FU %s',
  (_light, _exposure, _fu, rgb, expected) => {
    const photo = analyseRgba(frame(rgb, {width: 64, height: 64}).pixels, 64, 64, 64, 'sunny');
    expect(photo.ok ? 'water' : photo.reason).toBe(typeof expected === 'number' ? 'water' : expected);
    const live = {water: 'water', no_valid_water: 'not_water', glare: 'glare', dark: 'dark'} as const;
    expect(verdictOf(rgb)).toBe(live[typeof expected === 'number' ? 'water' : expected as keyof typeof live]);
  },
);

test.each([
  ['overcast sky', [200, 205, 210]],
  ['concrete', [150, 150, 145]],
  ['blue tarp', [40, 90, 170]],
])('%s is not water', (_name, rgb) => {
  expect(verdictOf(rgb)).toBe('not_water');
});

test('strongly textured grass and soil fail the spread rule', () => {
  expect(verdictOf([86, 125, 70], {jitter: 20})).toBe('not_water');
  expect(verdictOf([120, 90, 60], {jitter: 20})).toBe('not_water');
});

// Known limit (docs/SCIENCE_MODEL.md section 1.2, O-6): a smooth surface in a
// water colour passes, live and in the photo analysis alike.
test.each([
  ['smooth grass', [86, 125, 70]],
  ['smooth soil', [120, 90, 60]],
])('%s still reads as water', (_name, rgb) => {
  expect(verdictOf(rgb)).toBe('water');
  expect(analyseRgba(frame(rgb, {width: 64, height: 64}).pixels, 64, 64, 64, 'sunny').ok).toBe(true);
});

test('BGRA and padded rows give the same verdict as RGBA', () => {
  const water = [68, 119, 70];
  expect(verdictOf(water)).toBe('water');
  expect(verdictOf(water, {order: 'bgra'})).toBe('water');
  expect(verdictOf(water, {order: 'bgra', padding: 64})).toBe('water');
  expect(verdictOf([150, 150, 145], {order: 'bgra', padding: 64})).toBe('not_water');
});

test('only the framing region is judged', () => {
  // Left half concrete, right half water: the verdict follows the region.
  const water = frame([68, 119, 70], {width: 64, height: 64});
  const concrete = frame([150, 150, 145], {width: 64, height: 64});
  for (let y = 0; y < 64; y += 1) {
    water.pixels.set(concrete.pixels.subarray(y * 256, y * 256 + 128), y * 256);
  }
  expect(checkFraming(water, {x: 0, y: 0, width: 32, height: 64}, sunny)).toBe('not_water');
  expect(checkFraming(water, {x: 32, y: 0, width: 32, height: 64}, sunny)).toBe('water');
});

test('a region smaller than one tile gives no verdict', () => {
  const buffer = frame([68, 119, 70]);
  expect(checkFraming(buffer, {x: 0, y: 0, width: LIVE_TILE_PX - 1, height: 64}, sunny)).toBeNull();
});

describe('framingRegion', () => {
  // A 100 x 200 pt preview showing a 480 x 960 upright stream: scale 1/4.8.
  const preview = {width: 100, height: 200};
  const reticle = {x: 10, y: 20, width: 50, height: 50};
  const upright = {x: 48, y: 96, width: 240, height: 240};

  // The preview stream is reported in its own (sensor) axes; only its shape matters.
  const stream = {width: 2000, height: 1000};

  test('up maps through the cover crop', () => {
    expect(framingRegion(preview, reticle, {width: 480, height: 960}, 'up', stream)).toEqual(upright);
    expect(framingRegion(preview, reticle, {width: 480, height: 960}, 'up', {width: 1000, height: 2000}))
      .toEqual(upright);
  });

  test('a preview stream of another shape gives no region', () => {
    // 4:3 preview, 2:1 frame: the two show different crops, so the square can't be placed.
    expect(framingRegion(preview, reticle, {width: 480, height: 960}, 'up', {width: 1440, height: 1080}))
      .toBeNull();
  });

  test('down mirrors both axes', () => {
    expect(framingRegion(preview, reticle, {width: 480, height: 960}, 'down', stream))
      .toEqual({x: 480 - 48 - 240, y: 960 - 96 - 240, width: 240, height: 240});
  });

  test('right puts the upright top on the buffer’s right edge', () => {
    expect(framingRegion(preview, reticle, {width: 960, height: 480}, 'right', stream))
      .toEqual({x: 960 - 96 - 240, y: 48, width: 240, height: 240});
  });

  test('left puts the upright top on the buffer’s left edge', () => {
    expect(framingRegion(preview, reticle, {width: 960, height: 480}, 'left', stream))
      .toEqual({x: 96, y: 480 - 48 - 240, width: 240, height: 240});
  });
});

describe('framingRegionFromFramePoints', () => {
  const buffer = {width: 640, height: 480};

  test('bounds the mapped corners, in any order', () => {
    const corners = [{x: 400.4, y: 100.2}, {x: 200.6, y: 100.2}, {x: 400.4, y: 300.7}, {x: 200.6, y: 300.7}];
    expect(framingRegionFromFramePoints(corners, buffer)).toEqual({x: 200, y: 100, width: 201, height: 201});
  });

  test('clamps corners a rounding error outside the frame', () => {
    const corners = [{x: -3, y: -2}, {x: 643, y: 482}];
    expect(framingRegionFromFramePoints(corners, buffer)).toEqual({x: 0, y: 0, width: 640, height: 480});
  });

  test('gives no region when the frame does not contain the square', () => {
    // The frame stream is cropped tighter than the preview: part of the square isn't in it.
    expect(framingRegionFromFramePoints([{x: -80, y: 100}, {x: 300, y: 300}], buffer)).toBeNull();
    expect(framingRegionFromFramePoints([{x: 100, y: 100}, {x: 300, y: 560}], buffer)).toBeNull();
    expect(framingRegionFromFramePoints([{x: NaN, y: 0}, {x: 10, y: 10}], buffer)).toBeNull();
    expect(framingRegionFromFramePoints([], buffer)).toBeNull();
  });
});

test('reads the packed Android RGB plane even when the HardwareBuffer path fails', () => {
  const rgb = frame([150, 150, 145], {width: 32, height: 32, padding: 16});
  const plane = {
    bytesPerRow: rgb.bytesPerRow,
    getPixelBuffer: () => rgb.pixels.buffer as ArrayBuffer,
  };
  const getPixelBuffer = jest.fn(() => {
    throw new Error('ArrayBuffer(HardwareBuffer) requires minSdk >= 26');
  });
  const verdict = checkFramingFrame(
    {
      width: rgb.width,
      height: rgb.height,
      pixelFormat: 'rgb-rgba-8-bit',
      bytesPerRow: 0,
      getPixelBuffer,
      getPlanes: () => [plane],
    },
    {x: 0, y: 0, width: rgb.width, height: rgb.height},
    framingRules('sunny'),
    true,
  );
  expect(verdict).toBe('not_water');
  expect(getPixelBuffer).not.toHaveBeenCalled();
});

test('reads an iOS BGRA frame in the right channel order without checking planes', () => {
  const rgb = [40, 60, 80];
  const buffer = frame(rgb, {order: 'bgra'});
  const getPlanes = jest.fn(() => []);
  const getPixelBuffer = jest.fn(() => buffer.pixels.buffer as ArrayBuffer);
  expect(verdictOf([rgb[2], rgb[1], rgb[0]])).toBe('not_water');
  expect(checkFramingFrame(
    {...buffer, pixelFormat: 'rgb-bgra-8-bit', getPlanes, getPixelBuffer},
    whole(buffer), sunny, false,
  )).toBe('water');
  expect(getPixelBuffer).toHaveBeenCalledTimes(1);
  expect(getPlanes).not.toHaveBeenCalled();
});

test('skips non-RGB frames without reading their pixels', () => {
  const buffer = frame([120, 90, 60]);
  const getPlanes = jest.fn(() => []);
  const getPixelBuffer = jest.fn(() => buffer.pixels.buffer as ArrayBuffer);
  expect(checkFramingFrame(
    {...buffer, pixelFormat: 'yuv-420-8-bit-full', getPlanes, getPixelBuffer},
    whole(buffer), sunny, true,
  )).toBeNull();
  expect(getPlanes).not.toHaveBeenCalled();
  expect(getPixelBuffer).not.toHaveBeenCalled();
});

test('reads the Android frame when no RGB plane is available', () => {
  const buffer = frame([120, 90, 60], {padding: 16});
  const getPixelBuffer = jest.fn(() => buffer.pixels.buffer as ArrayBuffer);
  expect(checkFramingFrame(
    {...buffer, pixelFormat: 'rgb-rgba-8-bit', getPlanes: () => [], getPixelBuffer},
    whole(buffer), sunny, true,
  )).toBe('water');
  expect(getPixelBuffer).toHaveBeenCalledTimes(1);
});
