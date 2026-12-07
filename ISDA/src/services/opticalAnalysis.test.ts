import { analyseRgba, fuClassFromHue } from './opticalAnalysis';
import { opticalReferenceFixtures } from './opticalReferenceFixtures';

function region(rgb: readonly number[], width = 64, height = width, jitter = true) {
  let state = 13;
  const pixels = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < pixels.length; offset += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      state = (state * 48271) % 2147483647;
      pixels[offset + channel] = Math.max(0, Math.min(255, rgb[channel] + (jitter ? state % 3 - 1 : 0)));
    }
    pixels[offset + 3] = 255;
  }
  return pixels;
}

const rgbFu8 = opticalReferenceFixtures[7][3];
const rgbFu12 = opticalReferenceFixtures[11][3];

test.each(opticalReferenceFixtures)(
  'matches the Python reference in %s light at exposure %s for FU %s',
  (light, _exposure, _fu, rgb, expected, hueAngle) => {
    const result = analyseRgba(region(rgb), 64, 64, 64, light);
    expect(result).toMatchObject(typeof expected === 'number'
      ? {ok: true, fuClass: expected, hueAngle}
      : {ok: false, reason: expected});
  },
);

test.each([
  [227.168 + 0.000001, 1], [227.168, 2],
  [94.037 + 0.000001, 8], [94.037, 9],
  [22.741 + 0.000001, 20], [22.741, 21],
])('maps hue %s to FU %s using strict reference cutoffs', (hue, fu) => {
  expect(fuClassFromHue(hue)).toBe(fu);
});

test.each([[255, 'glare', 'glareRatio'], [0, 'dark', 'darkRatio']] as const)(
  'rejects channel %s clipping above 40 percent',
  (channel, reason, metric) => {
    for (const share of [0.4, 0.41]) {
      const pixels = region(rgbFu12, 100);
      for (let offset = 0; offset < share * 10000 * 4; offset += 4) pixels[offset] = channel;
      const result = analyseRgba(pixels, 100, 100, 100, 'sunny');
      expect(result[metric]).toBe(share);
      if (share > 0.4) expect(result).toMatchObject({ok: false, reason});
      else expect(result).not.toMatchObject({ok: false, reason});
    }
  },
);

test('rejects a uniformly coloured water tile under the reference spread rule', () => {
  expect(analyseRgba(region(rgbFu12, 64, 64, false), 64, 64, 64, 'sunny'))
    .toMatchObject({ok: false, reason: 'no_valid_water'});
});

test('returns a distinct rejection when the region cannot fit a tile', () => {
  expect(analyseRgba(region(rgbFu12, 32), 32, 32, 4608, 'sunny'))
    .toMatchObject({ok: false, reason: 'region_too_small'});
});

test('keeps the lowest median hue when two accepted colours are present', () => {
  const pixels = region(rgbFu12);
  const bluer = region(rgbFu8);
  for (let y = 0; y < 64; y += 1) {
    const right = (y * 64 + 32) * 4;
    pixels.set(bluer.subarray(right, right + 32 * 4), right);
  }
  expect(analyseRgba(pixels, 64, 64, 64, 'sunny')).toMatchObject({ok: true, fuClass: 12});
});
