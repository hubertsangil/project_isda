/**
 * Pieces the Map's pins share (PhotoPin, PhotoStack, the fanned pin), so a
 * single pin, a stack and a fanned pin keep the same frame, photo and stem.
 * Internal to the kit.
 *
 * The frame and its stem are one shape: drawn in Skia, in one colour, with
 * one shadow over both (`PinShape`). The photo sits on top in React Native.
 */
import React, { useState } from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, Circle, Group, Paint, Path, Shadow, type PathDef } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { createStyles, elevation, pin, radius, shape, useTheme } from '../theme';
import { Icon } from './Icon';
import { BODY_CENTER, DOWN, PIN_BOX, SHADOW_ROOM, TIP_REACH, pinBodyPath, pinStemPath } from './pinShape';

/** Body plus the overhang on each side, so the tip stays centred. */
export const PIN_WIDTH = PIN_BOX.width;
export const PIN_HEIGHT = PIN_BOX.height;

/**
 * The photo, inset by the frame. `framed` (default) gives it its own frame
 * and shadow, for the tilted photos behind a stack's front one; the front
 * photo of a pin sits on `PinSilhouette`, which draws the frame.
 */
export function PinPhoto({
  photo,
  frameColor,
  framed = true,
  style,
}: {
  photo: string | null;
  frameColor?: string;
  framed?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  const [failed, setFailed] = useState(false);
  return (
    <View style={[s.body, framed ? [s.framed, { backgroundColor: frameColor }] : null, style]}>
      <View style={s.photo}>
        {photo && !failed ? (
          <Image
            source={{ uri: photo }}
            style={s.image}
            resizeMethod="resize"
            onError={() => setFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Icon name="camera" size={22} color="slate" />
        )}
      </View>
    </View>
  );
}

type Animatable<T> = T | SharedValue<T>;

/**
 * The frame and stem as one shape, inside a Skia `Canvas`: one fill, one
 * shadow over the whole outline (so the stem never casts its own), and for a
 * fanned pin a hub with the Lagoon spot where its stem meets the others.
 */
export function PinShape({
  body,
  stem,
  color,
  hub,
}: {
  body: PathDef;
  stem: Animatable<string>;
  color: string;
  /** A fanned pin's spot, in canvas points. */
  hub?: { cx: Animatable<number>; cy: Animatable<number>; spotColor: string };
}) {
  return (
    <Group>
      <Group
        layer={
          <Paint>
            <Shadow dx={0} dy={pin.shadow.dy} blur={pin.shadow.blur} color={pin.shadow.color} />
          </Paint>
        }
      >
        <Path path={body} color={color} />
        <Path path={stem} color={color} />
        {hub ? <Circle cx={hub.cx} cy={hub.cy} r={pin.hub / 2} color={color} /> : null}
      </Group>
      {hub ? <Circle cx={hub.cx} cy={hub.cy} r={pin.spot / 2} color={hub.spotColor} /> : null}
    </Group>
  );
}

/** An ordinary pin's frame and pointed tip, filling its view, with room round it for the shadow. */
export function PinSilhouette({ color }: { color: string }) {
  const s = useStyles();
  const cx = BODY_CENTER.x + SHADOW_ROOM;
  const cy = BODY_CENTER.y + SHADOW_ROOM;
  return (
    <Canvas style={s.silhouette} pointerEvents="none">
      <PinShape body={pinBodyPath(cx, cy)} stem={pinStemPath(cx, cy, DOWN, TIP_REACH)} color={color} />
    </Canvas>
  );
}

/** The selected pin is Lagoon; every other pin's frame is the card colour. */
export function usePinColor(selected: boolean): string {
  const { colors } = useTheme();
  return selected ? colors.accent : colors.card;
}

const useStyles = createStyles(t => ({
  body: {
    width: pin.body,
    height: pin.body,
    padding: pin.frame,
    borderRadius: radius.control,
    ...shape.continuous,
  },
  framed: { ...elevation.floatControl },
  photo: {
    flex: 1,
    borderRadius: radius.thumb,
    ...shape.continuous,
    overflow: 'hidden',
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: pin.body - pin.frame * 2, height: pin.body - pin.frame * 2 },
  silhouette: {
    position: 'absolute',
    left: -SHADOW_ROOM,
    top: -SHADOW_ROOM,
    width: PIN_BOX.width + SHADOW_ROOM * 2,
    height: PIN_BOX.height + SHADOW_ROOM * 2,
  },
}));
