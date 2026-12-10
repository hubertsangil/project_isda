import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { LottiePicture } from './LottiePicture';
import { EMPTY, type EmptyPictureName } from './lottieLayout';

/** An empty state's picture: a small pond, a fish, and the thing that's missing. Decorative: the title says it. */
export function EmptyPicture({ name }: { name: EmptyPictureName }) {
  const { height, fontScale } = useWindowDimensions();
  // A short phone or large text needs the room for the words and the button.
  const scale = height < 640 || fontScale >= 1.5 ? 0.7 : 1;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <LottiePicture name={`empty-${name}`} width={EMPTY.width * scale} height={EMPTY.height * scale} scale={scale} stillFrame={EMPTY.stillFrame[name]} />
    </View>
  );
}
