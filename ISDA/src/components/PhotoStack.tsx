import React from 'react';
import { View } from 'react-native';
import { createStyles, elevation, pin, radius, useTheme } from '../theme';
import { PIN_HEIGHT, PIN_WIDTH, PinPhoto, PinSilhouette } from './pinParts';
import { Text } from './Text';

interface Props {
  /** Photos of the surveys here, newest first (file:// uris, or null when not on this phone). */
  photos: ReadonlyArray<string | null>;
  /** How many surveys the stack holds. */
  count: number;
  /** "12 surveys here. 5 highly suitable, …": the count and the classes in words. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  onAccessibilityTap?: () => void;
}

/**
 * Map cluster (09 · Map): pins that would overlap at this zoom, as a stack of
 * their photos in the same frame and tip as PhotoPin, with the number of
 * surveys on the top corner. The newest photo is in front; up to two more
 * fan behind it, tilted. No glyph or fish here: the label says the classes,
 * and tapping zooms in until the pins stand alone.
 *
 * Place it in a MapLibre `Marker` with `anchor="bottom"`.
 */
export function PhotoStack({ photos, count, accessibilityLabel, accessibilityHint, onAccessibilityTap }: Props) {
  const s = useStyles();
  const { colors } = useTheme();
  const shown = photos.slice(0, pin.stackPhotos);
  // Back to front, so the nearer one draws over the further.
  const behind = shown
    .map((photo, i) => ({ photo, depth: i }))
    .slice(1)
    .reverse();
  return (
    <View
      style={s.pin}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onAccessibilityTap={onAccessibilityTap}
    >
      {/* The photos behind, each in its own frame, tilted out from under the front one. */}
      <View style={s.behind} pointerEvents="none">
        {behind.map(({ photo, depth }) => (
          <PinPhoto
            key={depth}
            photo={photo}
            frameColor={colors.card}
            style={[
              s.layer,
              {
                transform: [
                  { translateX: (depth === 1 ? -1 : 1) * pin.stackOffset },
                  { translateY: -pin.stackOffset * depth },
                  { rotate: `${(depth === 1 ? -1 : 1) * pin.stackTilt}deg` },
                ],
              },
            ]}
          />
        ))}
      </View>
      {/* The front photo's frame and tip are one shape, over them. */}
      <PinSilhouette color={colors.card} />
      <PinPhoto photo={shown[0] ?? null} framed={false} />
      <View style={s.tipSlot} />
      <View style={s.count}>
        <Text variant="footnote" weight="700" color="onPrimary" tabular maxFontSizeMultiplier={1}>
          {count > 99 ? '99+' : String(count)}
        </Text>
      </View>
    </View>
  );
}

const useStyles = createStyles(t => ({
  pin: { width: PIN_WIDTH, height: PIN_HEIGHT, alignItems: 'center', paddingTop: pin.overhang },
  behind: { position: 'absolute', top: pin.overhang, left: pin.overhang, width: pin.body, height: pin.body },
  tipSlot: { width: pin.tipWidth, height: pin.tipHeight },
  layer: { position: 'absolute', top: 0, left: 0 },
  count: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: pin.bubble,
    height: pin.bubble,
    paddingHorizontal: pin.bubbleRing * 2,
    borderRadius: radius.full,
    backgroundColor: t.colors.primary,
    borderWidth: pin.bubbleRing,
    borderColor: t.colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floatControl,
  },
}));
