import React from 'react';
import { View } from 'react-native';
import { createStyles, elevation, pin, radius, type SuitabilityClass } from '../theme';
import { FishTile } from './FishIllustration';
import { Icon } from './Icon';
import { PIN_HEIGHT, PIN_WIDTH, PinPhoto, PinSilhouette, usePinColor } from './pinParts';
import { SuitabilityGlyph } from './SuitabilityGlyph';
import { Text } from './Text';

interface Props {
  /** The survey's photo as a file:// uri, or null when it isn't on this phone. */
  photo: string | null;
  /** Suitable species ids, best first. Empty when nothing suits. */
  species: ReadonlyArray<string>;
  /** The best match's class, `unsuitable` when nothing suits, null without a stored result. */
  cls: SuitabilityClass | null;
  /** The pin the camera flew to: framed in Lagoon. */
  selected?: boolean;
  /** Says the place, time, class in words, the species and the photo state. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** A screen reader's double tap. The map marker handles ordinary taps. */
  onAccessibilityTap?: () => void;
  /**
   * Draw the frame and its pointed tip (default). A fanned-out pin turns this
   * off and draws them itself, its stem running to the spot; the room stays,
   * so the pin keeps its size.
   */
  silhouette?: boolean;
}

/**
 * Map pin (09 · Map, after docs/brand/inspo): the survey's photo in a framed
 * square with a pointed tip on the spot where it was taken. Fish bubbles for
 * the suitable species sit on its top edge (best first, then "+N"), and the
 * class glyph sits on its bottom corner, so the class is a shape and, in the
 * label, a word, never colour alone. The fish are identity, never data.
 *
 * Place it in a MapLibre `Marker` with `anchor="bottom"`: the pin is laid out
 * symmetrically around the tip.
 */
export function PhotoPin({
  photo,
  species,
  cls,
  selected = false,
  accessibilityLabel,
  accessibilityHint,
  onAccessibilityTap,
  silhouette = true,
}: Props) {
  const s = useStyles();
  const frameColor = usePinColor(selected);
  const shown = species.slice(0, pin.maxBubbles);
  const more = species.length - shown.length;

  return (
    <View
      style={s.pin}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      onAccessibilityTap={onAccessibilityTap}
    >
      {silhouette ? <PinSilhouette color={frameColor} /> : null}
      <PinPhoto photo={photo} framed={false} />
      <View style={s.tipSlot} />

      {shown.length > 0 ? (
        <View style={s.bubbles}>
          {shown.map((id, i) => (
            <View key={id} style={[s.bubble, i > 0 ? s.overlap : null]}>
              <FishTile species={id} size={pin.bubble - pin.bubbleRing * 2} shape="circle" />
            </View>
          ))}
          {more > 0 ? (
            <View style={[s.bubble, s.overlap, s.more]}>
              <Text variant="footnote" weight="700" color="onPrimary" tabular maxFontSizeMultiplier={1}>
                {`+${more}`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={s.glyph}>
        {cls ? <SuitabilityGlyph cls={cls} size={24} /> : <Icon name="info" size={20} color="slate" />}
      </View>
    </View>
  );
}

const useStyles = createStyles(t => ({
  pin: { width: PIN_WIDTH, height: PIN_HEIGHT, alignItems: 'center', paddingTop: pin.overhang },
  tipSlot: { width: pin.tipWidth, height: pin.tipHeight },
  bubbles: {
    position: 'absolute',
    top: 0,
    right: 0,
    flexDirection: 'row',
  },
  bubble: {
    width: pin.bubble,
    height: pin.bubble,
    padding: pin.bubbleRing,
    borderRadius: radius.full,
    backgroundColor: t.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floatControl,
  },
  /** Later bubbles tuck under the edge of the one before (and draw over it). */
  overlap: { marginLeft: -pin.overlap },
  more: { backgroundColor: t.colors.primary, padding: 0 },
  glyph: {
    position: 'absolute',
    left: 0,
    top: pin.overhang + pin.body - pin.bubble + pin.frame,
    width: pin.bubble,
    height: pin.bubble,
    borderRadius: radius.full,
    backgroundColor: t.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floatControl,
  },
}));
