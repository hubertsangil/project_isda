import React from 'react';
import { View, type DimensionValue } from 'react-native';
import { createStyles, hairline, inset, lanes, radius, shape, space, touch } from '../theme';

interface BlockProps {
  width?: DimensionValue;
  height: number;
  /** `chip` (8) or `control` (14, default). */
  shape?: 'chip' | 'control' | 'full';
}

/** A surface-coloured placeholder. No shimmer — Reduce Motion safe. */
export function SkeletonBlock({ width = '100%', height, shape: kind = 'control' }: BlockProps) {
  const s = useStyles();
  return <View style={[s.block, { width, height, borderRadius: radius[kind] }]} />;
}

/** Title line heights from the ramp. */
const LINE = { largeTitle: 40, title3: 28, headline: 24, subhead: 20 } as const;

/**
 * Analyzing state: matches the Results layout exactly —
 * title bar, 4 chip blocks, 2 tall rows, 3 short rows.
 */
export function ResultsSkeleton() {
  const s = useStyles();
  return (
    <View
      style={s.screen}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Analyzing the photo"
      accessibilityLiveRegion="polite"
    >
      <SkeletonBlock width="70%" height={LINE.largeTitle} />
      <View style={s.chips}>
        {[96, 120, 84, 108].map((w, i) => (
          <SkeletonBlock key={i} width={w} height={touch.chip} shape="chip" />
        ))}
      </View>
      <View>
        {[0, 1].map(i => (
          <View key={`tall-${i}`} style={[s.row, s.tall]}>
            <View style={{ width: lanes.rank }} />
            <SkeletonBlock width={lanes.glyph} height={lanes.glyph} shape="full" />
            <View style={s.content}>
              <SkeletonBlock width="60%" height={LINE.title3} />
              <SkeletonBlock width="45%" height={LINE.subhead} />
              <SkeletonBlock height={6} shape="full" />
              <SkeletonBlock width="50%" height={LINE.subhead} />
            </View>
          </View>
        ))}
        {[0, 1, 2].map(i => (
          <View key={`short-${i}`} style={[s.row, s.short, i === 2 ? s.last : null]}>
            <View style={{ width: lanes.rank }} />
            <SkeletonBlock width={lanes.glyph} height={lanes.glyph} shape="full" />
            <View style={s.content}>
              <SkeletonBlock width="50%" height={LINE.headline} />
              <SkeletonBlock width="65%" height={LINE.subhead} />
            </View>
            <SkeletonBlock width={lanes.score} height={LINE.subhead} shape="chip" />
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = createStyles(t => ({
  block: { backgroundColor: t.colors.surface, ...shape.continuous },
  screen: { gap: space[24], paddingHorizontal: space.gutter, paddingTop: space[16] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  row: {
    flexDirection: 'row',
    gap: space[12],
    borderTopWidth: hairline,
    borderTopColor: t.colors.hairline,
  },
  tall: { paddingVertical: space[16], alignItems: 'flex-start' },
  short: { paddingVertical: inset.rowCompact, alignItems: 'center' },
  last: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  content: { flex: 1, gap: space[8] },
}));
