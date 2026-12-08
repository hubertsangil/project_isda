import React from 'react';
import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import {
  DISPLAY_FONT_SCALE,
  MAX_FONT_SCALE,
  tabularNums,
  typography,
  useTheme,
  type ColorRoles,
  type TextVariant,
} from '../theme';

export interface Props extends TextProps {
  /** Ramp step. Default `body` (18/26 — minimum for reading text). */
  variant?: TextVariant;
  /** Theme colour role. Default `ink`. */
  color?: keyof ColorRoles;
  /** Explicit colour from a token (data colours, fixedColors on dark material). Wins over `color`. */
  tint?: string;
  /** Emphasis within the family. */
  weight?: TextStyle['fontWeight'];
  /** Tabular numerals — every reading, score, distance and count. */
  tabular?: boolean;
  align?: TextStyle['textAlign'];
}

/** The only way to put text on screen. Carries size, leading, weight and tracking from the ramp. */
export function Text({
  variant = 'body',
  color = 'ink',
  tint,
  weight,
  tabular,
  align,
  style,
  maxFontSizeMultiplier = variant === 'display' ? DISPLAY_FONT_SCALE : MAX_FONT_SCALE,
  ...rest
}: Props) {
  const { colors } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typography[variant],
        { color: tint ?? colors[color] },
        weight ? { fontWeight: weight } : null,
        tabular ? tabularNums : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    />
  );
}
