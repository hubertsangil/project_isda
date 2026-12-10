/**
 * Where the Lottie pictures sit in the space a screen gives them. Pure, so the
 * placement can be tested without drawing. The numbers describe the files in
 * src/assets/lottie, built by docs/brand/lottie/build-lottie.mjs: change them together.
 */

/**
 * water.json: 1200 × 520 with the waterline at y 160. The picture (sun and
 * leaping tilapia) is the 400 wide part around `focusX`; the water runs on either side of
 * it so a tablet is still covered edge to edge.
 */
export const WATER = { waterline: 160, focusX: 584, phone: 400, minScale: 0.75, maxScale: 1.25, stillFrame: 74 } as const;

/** Scale and offset that put water.json's waterline `top` pt down a scene `width` wide. */
export function placeWater(width: number, top: number): { scale: number; x: number; y: number } {
  const scale = Math.min(Math.max(width / WATER.phone, WATER.minScale), WATER.maxScale);
  return { scale, x: width / 2 - WATER.focusX * scale, y: top - WATER.waterline * scale };
}

/** Fish files: the 240 × 120 fish grid with padding around it, room for the loop and the dashes. */
export const FISH_LOTTIE = { padX: 60, padY: 64, stillFrame: 0 } as const;

/** phone.json: the phone stands in the middle and the water runs far past both sides. `stillFrame`: locked on, ticked. */
export const PHONE = { width: 1600, height: 240, stillFrame: 136 } as const;

/** Scale and offset that fill a scene's height with phone.json, the phone in the middle. */
export function placePhone(width: number, height: number): { scale: number; x: number } {
  const scale = height / PHONE.height;
  return { scale, x: (width - PHONE.width * scale) / 2 };
}

/** The empty states' pictures. Each still frame shows what the picture is about. */
export const EMPTY = { width: 240, height: 180, stillFrame: { checks: 80, areas: 70, trouble: 4, missing: 60 } } as const;
export type EmptyPictureName = keyof typeof EMPTY.stillFrame;
