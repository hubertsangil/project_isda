/**
 * Motion tokens — Linaw design system §8.
 * Animate transform/opacity only, on the native driver.
 */
import { Easing } from 'react-native';

export const motion = {
  /** Button press: scale 0.97 over 120 ms. Rows highlight instead (no scale). */
  press: {
    scale: 0.97,
    duration: 120,
    reducedOpacity: 0.85,
    /** Press-in: down fast on the UI thread, so the feedback lands with the finger. */
    in: 90,
    /** Release: a spring with a little overshoot, so the control pops back. */
    release: { duration: 340, dampingRatio: 0.55 },
  },
  /** Banner: fade + 8 pt rise, 200 ms. */
  banner: { duration: 200, rise: 8, easing: Easing.bezier(0.23, 1, 0.32, 1) },
  /** Results crossfade in. */
  crossfade: { duration: 200 },
  /** App-triggered exits are faster than entrances. */
  exit: { duration: 150 },
  /** GPS bar progress toward 20 m (scaleX only). */
  progress: { duration: 300, easing: Easing.bezier(0.23, 1, 0.32, 1) },
  /** First save ✔ stroke draw, once. */
  checkDraw: { duration: 300 },
  /** Stepper press-and-hold. */
  repeat: { delay: 400, interval: 80 },
  /** Sheet presented by the app: critically damped, no overshoot. */
  sheetPresent: { dampingRatio: 1.0, response: 0.35 },
  /** After a drag release that carried velocity. */
  sheetRelease: { dampingRatio: 0.8, response: 0.3 },
  /**
   * Fish idle swim (species detail hero and onboarding only; never in lists):
   * the tail sways ±7° around its joint while the body counter-rotates ±1.2°.
   * One cycle is 4 × `quarter`. Static under Reduce Motion.
   */
  swim: { quarter: 520, tailDeg: 7, bodyDeg: 1.2 },
  /**
   * Onboarding page change: the new page fades in while sliding 32 pt from the
   * side it came from. Crossfade only under Reduce Motion.
   */
  page: { duration: 280, shift: 32, easing: Easing.bezier(0.23, 1, 0.32, 1) },
  /**
   * Scene change inside one route (the assessment's phases, signing in or
   * out): the new scene fades in while rising `rise` pt; the old one fades out
   * in `exit` ms, faster than the entrance. Crossfade only under Reduce Motion.
   */
  scene: { duration: 260, rise: 16, exit: 140, easing: Easing.bezier(0.23, 1, 0.32, 1) },
  /**
   * A section or card appearing when its screen mounts: fades in rising
   * `rise` pt, each one `stagger` ms after the one above it, capped at
   * `maxDelay` so a long screen never waits on its last card.
   */
  enter: { duration: 300, rise: 12, stagger: 40, maxDelay: 240 },
  /**
   * A successful capture (rare, so it may delight): the shutter flash, then on
   * review the photo springs up from `photoFrom` and the "Photo captured" badge
   * pops from `badgeFrom`, `badgeDelay` ms later.
   */
  capture: {
    flashPeak: 0.85,
    flashIn: 40,
    flashOut: 260,
    fade: 180,
    photoFrom: 0.94,
    badgeFrom: 0.6,
    badgeDelay: 180,
    land: { duration: 450, dampingRatio: 0.65 },
  },
  /** Tab switch: a quick crossfade. Tabs are peers, so they never slide. */
  tab: { duration: 180 },
  /**
   * Map camera. `pin`: tapping a pin flies in just far enough that no other
   * pin overlaps it, never closer than `minPinZoom` (street level) nor past
   * `maxZoom`, before its preview opens. `frame`: framing an area, a cluster
   * or every survey. `fan`: pins at the same spot flying out from it along
   * their leader lines (a spring, each `fanStagger` ms after the one before),
   * their pointers swinging round to aim at the spot. `fold`: flying back
   * in, faster, before the stack returns. `fanFade`: how fast they appear.
   * Under Reduce Motion the camera jumps and the fan only fades.
   */
  map: {
    pin: 650,
    minPinZoom: 16,
    maxZoom: 20,
    frame: 300,
    fan: { duration: 380, dampingRatio: 0.72 },
    fanStagger: 30,
    fanFade: 120,
    fold: 180,
  },
  /**
   * Launch: the animated hand-off from the native launch screen. The wave in
   * the lens rolls one wavelength every `wave` ms and bobs; the fish glides
   * (`swim` per sway); the wordmark rises in after `wordDelay`. The overlay
   * stays at least `min` ms (one roll), at most `max`, then the mark swells to
   * `exitScale` while the overlay fades in `exit` ms. Under Reduce Motion the
   * mark holds still and the overlay only fades.
   */
  launch: { wave: 1800, bob: 6, swim: 900, glide: 10, wordDelay: 250, word: 420, rise: 8, min: 1200, max: 3000, exit: 320, exitScale: 1.12 },
  /** The area pill's list cascading down: fade + a short drop. */
  dropdown: { duration: 200, drop: 8, easing: Easing.bezier(0.23, 1, 0.32, 1) },
} as const;

/** Convert an iOS-style (dampingRatio, response) spring to stiffness/damping for mass 1. */
export function springConfig({ dampingRatio, response }: { dampingRatio: number; response: number }) {
  const stiffness = Math.pow((2 * Math.PI) / response, 2);
  const damping = (4 * Math.PI * dampingRatio) / response;
  return { stiffness, damping, mass: 1 };
}

const DECELERATION = 0.998;

/** Where a released drag would come to rest. Pick the detent from this, not the release point. */
export function projectRelease(position: number, velocityPerSecond: number): number {
  return position + ((velocityPerSecond / 1000) * DECELERATION) / (1 - DECELERATION);
}

/** Rubber-band offset past the top detent; never a hard stop. d = dimension (e.g. sheet height). */
export function rubberBand(offset: number, dimension: number, coefficient = 0.55): number {
  return (offset * dimension * coefficient) / (dimension + coefficient * Math.abs(offset));
}
