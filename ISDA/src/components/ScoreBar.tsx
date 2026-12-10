import React from 'react';
import { View } from 'react-native';
import { classifyScore, createStyles, formatScore, inset, lanes, radius, suitability, useTextScale } from '../theme';
import { Text } from './Text';

const TICKS = [0.25, 0.5, 0.75];

interface Props {
  score: number;
  /** Hide the 36 pt score lane when the row renders it elsewhere. */
  showValue?: boolean;
}

/**
 * Supporting score bar (words lead, numbers support). Renders at its final
 * width — data the user is reading never animates for style.
 */
export function ScoreBar({ score, showValue = true }: Props) {
  const s = useStyles();
  const clamped = Math.max(0, Math.min(1, score));
  const color = suitability[classifyScore(clamped)].color;
  return (
    <View style={s.row} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={s.track}>
        <View style={[s.fill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
        {TICKS.map(t => (
          <View key={t} style={[s.tick, { left: `${t * 100}%` }]} />
        ))}
      </View>
      {showValue ? <ScoreValue score={clamped} /> : null}
    </View>
  );
}

/** Right-aligned score lane, Callout 600 tabular: 36 pt, growing with the text size. */
export function ScoreValue({ score }: { score: number }) {
  const { scale } = useTextScale();
  return (
    <Text variant="callout" weight="600" tabular align="right" style={[laneStyle, { width: lanes.score * scale }]}>
      {formatScore(score)}
    </Text>
  );
}

const laneStyle = { flexShrink: 0 } as const;

const BAR = 6;
const TICK_W = 1.5;

const useStyles = createStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: inset.tight },
  track: {
    flex: 1,
    height: BAR,
    borderRadius: radius.full,
    backgroundColor: t.colors.surface,
  },
  fill: { height: BAR, borderRadius: radius.full },
  tick: {
    position: 'absolute',
    top: -3,
    width: TICK_W,
    marginLeft: -TICK_W / 2,
    height: BAR * 2,
    backgroundColor: t.colors.slate,
  },
}));
