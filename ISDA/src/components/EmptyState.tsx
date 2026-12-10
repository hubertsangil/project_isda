import React from 'react';
import { View } from 'react-native';
import { createStyles, space } from '../theme';
import { Text } from './Text';
import { Button } from './Button';
import { EmptyPicture } from './EmptyPicture';
import type { EmptyPictureName } from './lottieLayout';

interface Props {
  title?: string;
  message?: string;
  /** Above the title: no checks yet, no saved areas, something went wrong, or not found. */
  picture?: EmptyPictureName;
  actionLabel?: string;
  onAction?: () => void;
}

/** Empty state (§6, 02 — Capture): optional picture, Title 2 + Body slate, centred; then one primary action. */
export function EmptyState({
  title = 'No assessments yet',
  message = 'Your first takes about 2 minutes.',
  picture,
  actionLabel = 'Start assessment',
  onAction,
}: Props) {
  const s = useStyles();
  return (
    <View style={s.wrap}>
      <View style={s.text}>
        {picture ? <EmptyPicture name={picture} /> : null}
        <Text variant="title2" align="center" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" color="slate" align="center">
          {message}
        </Text>
      </View>
      {onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const useStyles = createStyles(() => ({
  wrap: { gap: space[24], paddingHorizontal: space.gutter, paddingVertical: space[32] },
  text: { alignItems: 'center', gap: space[16] },
}));
