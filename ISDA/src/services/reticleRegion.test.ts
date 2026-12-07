import { reticleRegionForCover } from './reticleRegion';

const stream = {width: 200, height: 200};
const photo = {width: 400, height: 400};

test('maps the reticle when cover crops the horizontal edges', () => {
  expect(reticleRegionForCover({width: 200, height: 400}, stream, photo,
    {x: 50, y: 100, width: 100, height: 100}))
    .toEqual({x: 150, y: 100, width: 100, height: 100});
});

test('maps the reticle when cover crops the vertical edges', () => {
  expect(reticleRegionForCover({width: 400, height: 200}, stream, photo,
    {x: 100, y: 50, width: 100, height: 100}))
    .toEqual({x: 100, y: 150, width: 100, height: 100});
});

test('rejects preview and photo formats with different aspect ratios', () => {
  expect(() => reticleRegionForCover({width: 400, height: 400}, {width: 1920, height: 1080}, photo,
    {x: 100, y: 100, width: 100, height: 100})).toThrow('same aspect ratio');
});

test('clamps fractional layout overshoot and rejects a genuinely outside reticle', () => {
  expect(reticleRegionForCover({width: 400, height: 400}, stream, photo,
    {x: -0.000001, y: 300, width: 100, height: 100.000001}))
    .toEqual({x: 0, y: 300, width: 100, height: 100});
  expect(() => reticleRegionForCover({width: 400, height: 400}, stream, photo,
    {x: 300, y: 300, width: 100.1, height: 100})).toThrow('inside');
});
