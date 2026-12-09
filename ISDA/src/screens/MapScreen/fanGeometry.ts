/**
 * Geometry for pins fanned out round one spot (09 · Map). Each fanned pin
 * keeps its photo upright and its stem runs from the frame to the spot, so
 * every pin still says where its survey was taken. The outline itself is in
 * `components/pinShape`.
 *
 * Offsets are in screen points from the spot to a pin's body centre (see
 * `fanOffsets`). Angles are in radians, screen axes (y down).
 */
import { pin } from '../../theme';
import { BODY_CENTER, PIN_BOX, SHADOW_ROOM, pinEdgeDistance } from '../../components/pinShape';

export { BODY_CENTER, DOWN, PIN_BOX, pinEdgeDistance } from '../../components/pinShape';

/** How far the stem's flare reaches from the body's centre at most (at a corner). */
export const POINTER_REACH = pinEdgeDistance(Math.PI / 4) + pin.tipHeight;

/** The shortest run of stem a fanned pin shows past its flare, so the link to the spot always reads. */
export const MIN_LEADER = 16;

/** The angle from a pin's body back to the spot. */
export function fanAngle(offset: readonly [number, number]): number {
  return Math.atan2(-offset[1], -offset[0]);
}

/**
 * The Marker `offset` for a fanned pin anchored at its view's centre, so its
 * body's centre lands `offset` from the spot. The view's centre sits a little
 * off the body's: the bubbles overhang the top and the tip slot is under it.
 */
export function fanMarkerOffset(offset: readonly [number, number]): [number, number] {
  return [offset[0], offset[1] - (BODY_CENTER.y - PIN_BOX.height / 2)];
}

/**
 * Where a fanned pin's drawing canvas sits inside its pin view: round the
 * body's reach and the spot, with room for the line's outline.
 */
export function stemFrame(offset: readonly [number, number]): { left: number; top: number; width: number; height: number } {
  const pad = SHADOW_ROOM + pin.hub;
  const spotX = BODY_CENTER.x - offset[0];
  const spotY = BODY_CENTER.y - offset[1];
  const left = Math.min(BODY_CENTER.x - POINTER_REACH, spotX) - pad;
  const top = Math.min(BODY_CENTER.y - POINTER_REACH, spotY) - pad;
  const right = Math.max(BODY_CENTER.x + POINTER_REACH, spotX) + pad;
  const bottom = Math.max(BODY_CENTER.y + POINTER_REACH, spotY) + pad;
  return { left, top, width: right - left, height: bottom - top };
}
