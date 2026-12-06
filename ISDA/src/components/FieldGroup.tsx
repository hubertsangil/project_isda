import React from 'react';
import { StyleSheet, View } from 'react-native';
import { inset, space } from '../theme';
import { Text } from './Text';

interface Props {
  label: string;
  required?: boolean;
  /** Below the control, Subhead slate (range helpers, "0–45 °C"). */
  helper?: string;
  /** 10 for the segmented control, 12 (default) for pills / stepper. */
  tight?: boolean;
  children: React.ReactNode;
}

/** Header (Headline ink + optional "Required") above an input; helper below. */
export function FieldGroup({ label, required, helper, tight, children }: Props) {
  return (
    <View style={tight ? styles.tight : styles.loose}>
      <View style={styles.header}>
        <Text variant="headline" accessibilityRole="header" style={styles.label}>
          {label}
        </Text>
        {required ? (
          <Text variant="subhead" color="slate" weight="400">
            Required
          </Text>
        ) : null}
      </View>
      {children}
      {helper ? (
        <Text variant="subhead" color="slate" weight="400">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tight: { gap: inset.tight },
  loose: { gap: space[12] },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space[8] },
  label: { flexShrink: 1 },
});
