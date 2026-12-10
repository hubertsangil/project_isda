/**
 * The app's Lotties, built by docs/brand/lottie/build-lottie.mjs. Each is read
 * the first time it's shown: together they're over 2 MB, too much to parse at launch.
 */

/** The parts of a Lottie file the player reads itself. */
export interface LottieSource {
  /** Frames per second. */
  fr: number;
  /** The frame after the last one: the loop's length. */
  op: number;
  w: number;
  h: number;
}

export const lotties = {
  water: () => require('./water.json') as LottieSource,
  phone: () => require('./phone.json') as LottieSource,
  tilapia_nile: () => require('./tilapia_nile.json') as LottieSource,
  milkfish: () => require('./milkfish.json') as LottieSource,
  catfish_african: () => require('./catfish_african.json') as LottieSource,
  snakehead_striped: () => require('./snakehead_striped.json') as LottieSource,
  carp_common: () => require('./carp_common.json') as LottieSource,
  'empty-checks': () => require('./empty-checks.json') as LottieSource,
  'empty-areas': () => require('./empty-areas.json') as LottieSource,
  'empty-trouble': () => require('./empty-trouble.json') as LottieSource,
  'empty-missing': () => require('./empty-missing.json') as LottieSource,
};

export type LottieName = keyof typeof lotties;
