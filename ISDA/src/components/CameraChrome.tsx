/**
 * Camera chrome (03 — Camera): everything that floats over the viewfinder.
 * White marks, the dark material, text weight 500+ (vibrancy rule).
 */
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { withTap, camera, fixedColors, inset, motion, radius, space, touch, useTheme } from '../theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

/** 44 pt round icon button on the dark material (Cancel). */
export function CameraIconButton({
  icon,
  accessibilityLabel,
  onPress,
}: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  const { materials } = useTheme();
  return (
    <PressableScale
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={withTap(onPress)}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: materials.dark },
        pressed ? styles.pressed : null,
      ]}
    >
      <Icon name={icon} size={22} tint={fixedColors.white} strokeWidth={2.2} />
    </PressableScale>
  );
}

/** Spacer the same size as CameraIconButton, to keep a centred element centred. */
export const CameraIconSlot = () => <View style={styles.iconSlot} />;

/**
 * Manual shutter (80 ring, 62 disc). Always tappable except while busy,
 * which prevents a double capture (§7.1).
 */
export function Shutter({ busy, onPress }: { busy: boolean; onPress: () => void }) {
  return (
    <PressableScale
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel="Take photo"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={withTap(onPress)}
      style={styles.shutter}
    >
      {({ pressed }) =>
        busy ? (
          <ActivityIndicator color={fixedColors.white} size="large" />
        ) : (
          <View style={[styles.shutterDisc, pressed ? styles.shutterDiscPressed : null]} />
        )
      }
    </PressableScale>
  );
}

/** Four white corner brackets marking the area that must hold only water. */
export function Reticle() {
  return (
    <View style={styles.reticle} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.bracket, styles.topLeft]} />
      <View style={[styles.bracket, styles.topRight]} />
      <View style={[styles.bracket, styles.bottomLeft]} />
      <View style={[styles.bracket, styles.bottomRight]} />
    </View>
  );
}

/** One live hint line on the dark material, Callout 500 white. */
export function CameraHint({ icon = 'info', children }: { icon?: IconName; children: string }) {
  const { materials } = useTheme();
  return (
    <View
      style={[styles.hint, { backgroundColor: materials.dark }]}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={children}
    >
      <Icon name={icon} size={20} tint={fixedColors.white} strokeWidth={2} />
      <Text variant="callout" weight="500" tint={fixedColors.white} style={styles.hintText}>
        {children}
      </Text>
    </View>
  );
}

const B = camera.bracketStroke;

const styles = StyleSheet.create({
  iconButton: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSlot: { width: touch.min, height: touch.min },
  pressed: { opacity: 0.7 },
  shutter: {
    width: camera.shutter,
    height: camera.shutter,
    borderRadius: radius.full,
    borderWidth: camera.shutterRing,
    borderColor: fixedColors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterDisc: {
    width: camera.shutterInner,
    height: camera.shutterInner,
    borderRadius: radius.full,
    backgroundColor: fixedColors.white,
  },
  /** Press feedback on press-in: the disc takes the button press scale, the ring stays put. */
  shutterDiscPressed: { transform: [{ scale: motion.press.scale }] },
  reticle: { width: camera.reticle, height: camera.reticle },
  bracket: { position: 'absolute', width: camera.bracket, height: camera.bracket, borderColor: fixedColors.white },
  topLeft: { left: 0, top: 0, borderTopWidth: B, borderLeftWidth: B, borderTopLeftRadius: radius.control },
  topRight: { right: 0, top: 0, borderTopWidth: B, borderRightWidth: B, borderTopRightRadius: radius.control },
  bottomLeft: { left: 0, bottom: 0, borderBottomWidth: B, borderLeftWidth: B, borderBottomLeftRadius: radius.control },
  bottomRight: { right: 0, bottom: 0, borderBottomWidth: B, borderRightWidth: B, borderBottomRightRadius: radius.control },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: inset.tight,
    paddingVertical: inset.tight,
    paddingHorizontal: space[16],
    borderRadius: radius.full,
  },
  hintText: { flexShrink: 1 },
});
