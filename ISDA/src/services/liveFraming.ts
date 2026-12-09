import type {Rect, Size} from './capture/captureMetadata';
import {
  acceptedTileHue,
  adaptedMatrix,
  linearChannel,
  type Illumination,
  type Matrix,
  type PixelLayout,
} from './opticalAnalysis';
import {reticleRegionForCover} from './reticleRegion';

/**
 * A live, advisory guess at whether the framing square shows readable water.
 * It applies the optics-wacodi-1 glare, dark and tile rules to a sample of
 * preview pixels, so it predicts the after-capture rejection. It never blocks
 * the shutter: the photo analysis stays the authority.
 */
export type FramingVerdict = 'water' | 'not_water' | 'glare' | 'dark';

/** How the buffer's pixels are rotated relative to upright (VisionCamera's Frame.orientation). */
export type BufferOrientation = 'up' | 'right' | 'down' | 'left';

export interface FrameBuffer {
  pixels: Uint8Array;
  width: number;
  height: number;
  bytesPerRow: number;
  order: 'rgba' | 'bgra';
}

/** Same minimum as the photo analysis. Live tiles use full-resolution pixels so the spread rule sees real pixel noise. */
export const LIVE_TILE_PX = 16;
/** At most GRID x GRID tiles are checked, spread evenly over the framing square. */
const GRID = 8;
const CLIPPED_LIMIT = 0.4;

export interface FramingRules {
  matrix: Matrix;
  linear: readonly number[];
}

/** Precomputed colour tables for one illumination, safe to capture in a worklet. */
export function framingRules(illumination: Illumination): FramingRules {
  return {matrix: adaptedMatrix(illumination), linear: linearChannel};
}

/**
 * Maps the on-screen framing square into the unrotated frame buffer.
 * `preview` and `reticle` are in screen points; the preview is drawn with
 * resizeMode "cover" from a stream with the frame's aspect ratio.
 */
export function framingRegion(
  preview: Size,
  reticle: Rect,
  buffer: Size,
  orientation: BufferOrientation,
): Rect {
  'worklet';
  const sideways = orientation === 'left' || orientation === 'right';
  const upright = sideways ? {width: buffer.height, height: buffer.width} : buffer;
  const r = reticleRegionForCover(preview, upright, upright, reticle);
  if (orientation === 'down') {
    return {x: upright.width - r.x - r.width, y: upright.height - r.y - r.height, width: r.width, height: r.height};
  }
  // 'right': upright top is the buffer's right edge. 'left': it is the buffer's left edge.
  if (orientation === 'right') {
    return {x: upright.height - r.y - r.height, y: r.x, width: r.height, height: r.width};
  }
  if (orientation === 'left') {
    return {x: r.y, y: upright.width - r.x - r.width, width: r.height, height: r.width};
  }
  return r;
}

/** Returns null when the region is too small to judge. */
export function checkFraming(
  buffer: FrameBuffer,
  region: Rect,
  rules: FramingRules,
): FramingVerdict | null {
  'worklet';
  const {pixels, bytesPerRow, order} = buffer;
  const left = Math.max(0, Math.floor(region.x));
  const top = Math.max(0, Math.floor(region.y));
  const right = Math.min(buffer.width, Math.floor(region.x + region.width));
  const bottom = Math.min(buffer.height, Math.floor(region.y + region.height));
  const across = Math.min(GRID, Math.floor((right - left) / LIVE_TILE_PX));
  const down = Math.min(GRID, Math.floor((bottom - top) / LIVE_TILE_PX));
  if (across < 1 || down < 1) return null;
  const layout: PixelLayout = order === 'bgra'
    ? {rowBytes: bytesPerRow, sampleBytes: 4, red: 2, green: 1, blue: 0}
    : {rowBytes: bytesPerRow, sampleBytes: 4, red: 0, green: 1, blue: 2};
  // Spread the tiles evenly so the check sees the whole square, not one corner.
  const stepX = across > 1 ? (right - left - LIVE_TILE_PX) / (across - 1) : 0;
  const stepY = down > 1 ? (bottom - top - LIVE_TILE_PX) / (down - 1) : 0;
  const origins: number[] = [];
  for (let row = 0; row < down; row += 1) {
    for (let column = 0; column < across; column += 1) {
      const x = left + Math.round(column * stepX);
      const y = top + Math.round(row * stepY);
      origins.push(y * bytesPerRow + x * 4);
    }
  }

  let glare = 0;
  let dark = 0;
  for (const origin of origins) {
    for (let row = 0; row < LIVE_TILE_PX; row += 1) {
      let offset = origin + row * bytesPerRow;
      for (let column = 0; column < LIVE_TILE_PX; column += 1, offset += 4) {
        const red = pixels[offset + layout.red];
        const green = pixels[offset + layout.green];
        const blue = pixels[offset + layout.blue];
        if (Math.max(red, green, blue) === 255) glare += 1;
        if (red === 0 || green === 0 || blue === 0) dark += 1;
      }
    }
  }
  const sampled = origins.length * LIVE_TILE_PX * LIVE_TILE_PX;
  if (glare / sampled > CLIPPED_LIMIT) return 'glare';
  if (dark / sampled > CLIPPED_LIMIT) return 'dark';

  const hues = new Float64Array(LIVE_TILE_PX * LIVE_TILE_PX);
  const saturations = new Float64Array(LIVE_TILE_PX * LIVE_TILE_PX);
  for (const origin of origins) {
    const hue = acceptedTileHue(pixels, layout, origin, LIVE_TILE_PX, rules.matrix, rules.linear, hues, saturations);
    if (!Number.isNaN(hue)) return 'water';
  }
  return 'not_water';
}
