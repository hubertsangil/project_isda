import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import {
  createStyles,
  fixedColors,
  haptics,
  inset,
  motion,
  radius,
  shape,
  space,
  touch,
} from '../theme';
import { Text } from './Text';
import { Icon } from './Icon';
import { GPS_ACCURACY_REQUIRED_M } from '../services/capture/gpsFix';

/** Accuracy needed before a survey can be saved (PRD); the rule itself lives in services/capture/gpsFix. */
export const GPS_TARGET_M = GPS_ACCURACY_REQUIRED_M;
/** Accuracy at which the bar starts filling (anything worse reads as nearly empty). */
const GPS_FLOOR_M = 100;

interface Props {
  /** Current horizontal accuracy in metres; null while there is no fix yet. */
  accuracy: number | null;
  /** `dark` on the camera (dark material); `light` elsewhere. */
  on?: 'dark' | 'light';
  /** Line under the bar while searching. Camera: "Need ±20 m to save · keep framing". */
  helper?: string;
  /** When the current search started (epoch ms): while searching, the chip counts the seconds live. */
  searchingSince?: number;
}

/** Whole seconds since `since`, ticking once a second while `on`. */
function useElapsedSeconds(since: number | undefined, on: boolean): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on || since === undefined) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on, since]);
  if (!on || since === undefined) return null;
  return Math.max(0, Math.floor((now - since) / 1000));
}

/**
 * Searching: "Finding location…  ±34 m · 12 s", accent progress bar (transform:
 * scaleX only), helper line. The seconds count live, so a search that is still
 * working never looks frozen. Ready: ✔ "Location ready  ±14 m".
 * Fires a light haptic once when accuracy first reaches the target.
 */
export function GpsChip({
  accuracy,
  on = 'light',
  helper = `Need ±${GPS_TARGET_M} m to save`,
  searchingSince,
}: Props) {
  const s = useStyles();
  const ready = accuracy !== null && accuracy <= GPS_TARGET_M;
  const seconds = useElapsedSeconds(searchingSince, !ready);
  const progress = useRef(new Animated.Value(0)).current;
  const announced = useRef(false);

  const fraction =
    accuracy === null
      ? 0
      : Math.max(0.04, Math.min(1, (GPS_FLOOR_M - accuracy) / (GPS_FLOOR_M - GPS_TARGET_M)));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: fraction,
      duration: motion.progress.duration,
      easing: motion.progress.easing,
      useNativeDriver: true,
    }).start();
  }, [fraction, progress]);

  useEffect(() => {
    if (ready && !announced.current) {
      announced.current = true;
      haptics.light();
    }
  }, [ready]);

  const dark = on === 'dark';
  const primary = dark ? fixedColors.white : undefined;
  const secondary = dark ? fixedColors.materialDarkSecondary : undefined;
  const m = accuracy === null ? null : `±${Math.round(accuracy)} m`;
  const detail = [m, seconds === null ? null : `${seconds} s`].filter(Boolean).join(' · ');
  const title = ready ? 'Location ready' : 'Finding location…';
  // Without the seconds: a screen reader would otherwise re-read the chip every second.
  const spoken = [title, m, ready ? null : helper].filter(Boolean).join(', ');

  return (
    <View
      style={[s.chip, dark ? s.chipDark : s.chipLight]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={spoken}
      accessibilityLiveRegion="polite"
      accessibilityValue={ready ? undefined : { min: 0, max: 100, now: Math.round(fraction * 100) }}
    >
      <View style={s.row}>
        <Icon
          name={ready ? 'checkCircle' : 'location'}
          size={18}
          color={ready ? 'accent' : 'ink'}
          tint={primary}
          strokeWidth={2}
        />
        <Text variant="subhead" weight="600" tint={primary}>
          {title}
        </Text>
        {detail ? (
          <Text variant="subhead" weight="400" color="slate" tint={secondary} tabular>
            {detail}
          </Text>
        ) : null}
      </View>
      {!ready ? (
        <>
          <View style={[s.track, dark ? s.trackDark : s.trackLight]}>
            <Animated.View style={[s.bar, { transform: [{ scaleX: progress }] }]} />
          </View>
          <Text variant="footnote" color="slate" tint={secondary}>
            {helper}
          </Text>
        </>
      ) : null}
    </View>
  );
}

const BAR = 4;

const useStyles = createStyles(t => ({
  chip: {
    minHeight: touch.min,
    paddingHorizontal: inset.rowCompact,
    paddingVertical: inset.tight,
    borderRadius: radius.control,
    ...shape.continuous,
    justifyContent: 'center',
    gap: space[8],
  },
  chipLight: { backgroundColor: t.colors.surface },
  chipDark: { backgroundColor: t.materials.dark },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[8] },
  track: { height: BAR, borderRadius: radius.full, overflow: 'hidden' },
  trackLight: { backgroundColor: t.colors.hairline },
  trackDark: { backgroundColor: fixedColors.materialDarkTrack },
  bar: {
    height: BAR,
    width: '100%',
    backgroundColor: t.colors.accent,
    // scaleX grows from the left edge
    transformOrigin: 'left',
  },
}));
