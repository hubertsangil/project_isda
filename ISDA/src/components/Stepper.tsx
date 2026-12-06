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
}

/**
 * − / field / + at 56 pt, unit outside the field (justified exception to
 * UIStepper 94×32). Press-and-hold repeats after 400 ms, then every 80 ms.
 */
export function Stepper({ value, onChange, min, max, step = 0.5, decimals = 1, unit, accessibilityLabel }: Props) {
  const s = useStyles();
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);

  const latest = useRef(value);
  latest.current = value;
  const timers = useRef<{ delay?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});

  const clamp = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(decimals))));

  const nudge = (dir: 1 | -1) => {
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

  const commitDraft = () => {
    if (draft !== null) {
      const parsed = parseFloat(draft.replace(',', '.'));
      if (!Number.isNaN(parsed)) onChange(clamp(parsed));
    }
    setDraft(null);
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
        onPressIn={() => start(dir)}
        onPressOut={stop}
        style={({ pressed }) => [s.stepBtn, pressed ? s.stepBtnPressed : null, disabled ? s.disabled : null]}
      >
        <Icon name={dir === 1 ? 'plus' : 'minus'} size={24} color="accent" strokeWidth={2.4} />
      </Pressable>
    );
  };

  return (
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
          value={draft ?? shown}
          onChangeText={setDraft}
          onFocus={() => setDraft(shown)}
          onBlur={commitDraft}
          onSubmitEditing={commitDraft}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[typography.title2, tabularNums, s.input, { color: colors.ink }]}
        />
      </View>
      {stepButton(1)}
      <Text variant="body" weight="500" style={s.unit}>
        {unit}
      </Text>
    </View>
  );
}

const useStyles = createStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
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
