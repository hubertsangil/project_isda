import React from 'react';
import { View } from 'react-native';
import { space } from '../theme';
import { Text } from './Text';
import { Button } from './Button';

interface Props {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Empty state (§6): Title 2 + Body slate + one primary action. */
export function EmptyState({
  title = 'No assessments yet',
  message = 'Your first takes about 2 minutes.',
  actionLabel = 'Start assessment',
  onAction,
}: Props) {
  return (
    <View style={{ gap: space[24], paddingHorizontal: space.gutter, paddingVertical: space[32] }}>
      <View style={{ gap: space[8] }}>
        <Text variant="title2" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" color="slate">
          {message}
        </Text>
      </View>
      {onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}
