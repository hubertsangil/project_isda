import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import {
  MAX_FONT_SCALE,
  createStyles,
  haptics,
  lanes,
  motion,
  outline,
  radius,
  shape,
  space,
  tabularNums,
  touch,
  typography,
  useTextScale,
  useTheme,
} from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  decimals?: number;
  /** Shown outside the field ("°C", "ppt"). */
  unit: string;
  /** Spoken name, e.g. "Water temperature". */
  accessibilityLabel: string;
  /** True while the field is empty or holds no number, so there's no reading to save. */
  onBlankChange?: (blank: boolean) => void;
}

/**
 * − / field / + at 56 pt, unit outside the field (justified exception to
 * UIStepper 94×32). Press-and-hold repeats after 400 ms, then every 80 ms.
 *
 * A typed reading counts as it's typed, not when the field loses focus: the
 * save button sits outside the scroll view, so pressing it doesn't blur the field.
 * At large text sizes the unit moves under the row.
 */
export function Stepper({ value, onChange, min, max, step = 0.5, decimals = 1, unit, accessibilityLabel, onBlankChange }: Props) {
  const s = useStyles();
  const { large } = useTextScale();
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);

  const latest = useRef(value);
  latest.current = value;
  const timers = useRef<{ delay?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});

  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(decimals))));

  const blank = useRef(false);
  const reportBlank = useRef(onBlankChange);
  reportBlank.current = onBlankChange;
  const setBlank = (next: boolean) => {
    if (blank.current === next) return;
    blank.current = next;
    reportBlank.current?.(next);
  };
  // Leaving the screen with an empty field mustn't leave the form blocked.
  useEffect(
    () => () => {
      if (blank.current) reportBlank.current?.(false);
    },
    [],
  );

  const endDraft = () => {
    setDraft(null);
    setBlank(false);
  };

  const nudge = (dir: 1 | -1) => {
    endDraft();
    const next = clamp(latest.current + dir * step);
    if (next !== latest.current) {
      latest.current = next;
      haptics.selection();
      onChange(next);
    }
  };

  const stop = () => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.repeat);
  };
  useEffect(() => stop, []);

  const start = (dir: 1 | -1) => {
    stop();
    nudge(dir); // respond on press, not release
    timers.current.delay = setTimeout(() => {
      timers.current.repeat = setInterval(() => nudge(dir), motion.repeat.interval);
    }, motion.repeat.delay);
  };

  // Touch nudges on press-in; a screen reader or a keyboard sends only `onPress`.
  const touched = useRef(false);
  const release = () => {
    stop();
    // After the `onPress` of this same release.
    setTimeout(() => {
      touched.current = false;
    }, 0);
  };

  const type = (text: string) => {
    // The whole text must be a number: parseFloat alone reads a pasted "28abc" as 28.
    const parsed = NUMBER.test(text.trim()) ? parseFloat(text.replace(',', '.')) : NaN;
    if (Number.isNaN(parsed)) {
      setDraft(text);
      setBlank(true);
      return;
    }
    const next = clamp(parsed);
    // Out of range, the field shows the limit, so it never differs from what's saved.
    // A positive number under the minimum stays: more digits can still bring it in range.
    const outOfRange = parsed > max || (parsed < min && parsed < 0);
    setDraft(outOfRange ? next.toFixed(decimals) : text);
    setBlank(false);
    latest.current = next;
    onChange(next);
  };

  const atMin = value <= min;
  const atMax = value >= max;
  const shown = value.toFixed(decimals);

  const stepButton = (dir: 1 | -1) => {
    const disabled = dir === 1 ? atMax : atMin;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${dir === 1 ? 'Increase' : 'Decrease'} ${accessibilityLabel}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPressIn={() => {
          touched.current = true;
          start(dir);
        }}
        onPressOut={release}
        onPress={() => {
          if (!touched.current) nudge(dir);
        }}
        style={({ pressed }) => [s.stepBtn, pressed ? s.stepBtnPressed : null, disabled ? s.disabled : null]}
      >
        <Icon name={dir === 1 ? 'plus' : 'minus'} size={24} color="accent" strokeWidth={2.4} />
      </Pressable>
    );
  };

  const row = (
    <View style={s.row}>
      {stepButton(-1)}
      <View
        style={s.field}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${shown} ${unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <TextInput
          accessibilityLabel={`${accessibilityLabel}, ${unit}`}
          value={draft ?? shown}
          onChangeText={type}
          onFocus={() => setDraft(shown)}
          onBlur={endDraft}
          onSubmitEditing={endDraft}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[typography.title2, tabularNums, s.input, { color: colors.ink }]}
        />
      </View>
      {stepButton(1)}
      {large ? null : (
        <Text variant="body" weight="500" style={s.unit}>
          {unit}
        </Text>
      )}
    </View>
  );
  if (!large) return row;
  return (
    <View style={s.stacked}>
      {row}
      <Text variant="body" weight="500" align="center">
        {unit}
      </Text>
    </View>
  );
}

/** A typed reading, whole or part way: "28", "28.", ",5", "-5". */
const NUMBER = /^-?(\d+([.,]\d*)?|[.,]\d+)$/;

const useStyles = createStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  stacked: { gap: space[4] },
  stepBtn: {
    width: touch.primary,
    height: touch.primary,
    flexShrink: 0,
    borderRadius: radius.control,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPressed: { backgroundColor: t.colors.hairline },
  disabled: { opacity: 0.4 },
  field: {
    flex: 1,
    minHeight: touch.primary,
    borderRadius: radius.control,
    ...shape.continuous,
    borderWidth: outline,
    borderColor: t.colors.hairline,
    justifyContent: 'center',
  },
  input: { textAlign: 'center', paddingVertical: 0 },
  unit: { width: lanes.unit, flexShrink: 0 },
}));
