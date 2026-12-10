/**
 * The title of one of the assessment's scenes. The flow swaps scenes in place,
 * with no navigation for a screen reader to notice, so the title takes its
 * focus once the scene has faded in.
 */

import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Text } from '../../components';
import { motion } from '../../theme';

export function SceneTitle({ children }: { children: string }): React.ReactElement {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
    }, motion.scene.duration);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View ref={ref} accessible accessibilityRole="header" accessibilityLabel={children}>
      <Text variant="largeTitle">{children}</Text>
    </View>
  );
}
