import React, { forwardRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import {
  MAX_FONT_SCALE,
  createStyles,
  inset,
  outline,
  radius,
  shape,
  space,
  touch,
  typography,
  useAnnouncement,
  useTheme,
  withTap,
} from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Always-visible label (never placeholder-only). */
  label: string;
  /** Helper under the field, Subhead slate (e.g. password rules). */
  helper?: string;
  /** Validation message; shown on blur, cleared on fix. Replaces the helper. */
  error?: string | null;
  /** Adds a "Show"/"Hide" toggle and masks the value. */
  secure?: boolean;
}

export type TextFieldRef = React.ComponentRef<typeof TextInput>;

/**
 * Single-line field: 56 pt, radius 14 (fields share the action radius),
 * 1.5 hairline border, Body text. Focus = accent border (active state).
 * Error = errorFg border + icon + message (never colour alone).
 */
export const TextField = forwardRef<TextFieldRef, TextFieldProps>(function TextFieldImpl(
  { label, helper, error, secure = false, onFocus, onBlur, ...rest },
  ref,
) {
  const s = useStyles();
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  // Android reads the live region below; VoiceOver needs telling.
  useAnnouncement(error ? `${label}: ${error}` : null);

  return (
    <View style={s.group}>
      <Text variant="headline" nativeID={`${label}-label`}>
        {label}
      </Text>
      <View style={[s.field, focused ? s.focused : null, error ? s.invalid : null]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityLabelledBy={`${label}-label`}
          accessibilityHint={error ?? undefined}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          secureTextEntry={secure && !revealed}
          placeholderTextColor={colors.slate}
          selectionColor={colors.accent}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[typography.body, s.input, { color: colors.ink }]}
          {...rest}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onPress={withTap(() => setRevealed(v => !v))}
            style={s.reveal}
          >
            <Text variant="callout" weight="600" color="accent">
              {revealed ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={s.message} accessibilityLiveRegion="polite">
          <Icon name="warning" size={18} color="errorFg" strokeWidth={2} />
          <Text variant="subhead" color="errorFg" style={s.messageText}>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="subhead" weight="400" color="slate">
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

const useStyles = createStyles(t => ({
  group: { gap: space[8] },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.primary,
    borderRadius: radius.control,
    ...shape.continuous,
    borderWidth: outline,
    borderColor: t.colors.hairline,
    backgroundColor: t.colors.bg,
  },
  focused: { borderColor: t.colors.accent },
  invalid: { borderColor: t.colors.errorFg },
  input: { flex: 1, paddingHorizontal: space[16], paddingVertical: space[12] },
  reveal: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: space[16] },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: inset.chipGap },
  messageText: { flex: 1 },
}));
