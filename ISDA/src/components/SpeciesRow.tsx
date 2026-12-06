import React from 'react';
import { Pressable, View } from 'react-native';
import {
  classifyScore,
  createStyles,
  formatScore,
  hairline,
  inset,
  lanes,
  space,
  suitability,
} from '../theme';
import { Text } from './Text';
import { SuitabilityGlyph } from './SuitabilityGlyph';
import { ScoreBar, ScoreValue } from './ScoreBar';

export interface SpeciesResult {
  rank: number;
  name: string;
  /** Shown in parentheses, weight 400 slate. */
  commonName?: string;
  score: number;
  /** e.g. "cloudiness", "temperature", "salinity too low". null = no factor limiting. */
  limitingFactor: string | null;
}

interface Props extends SpeciesResult {
  /** Ranks 1–2 detailed (score bar), 3–5 compact. Defaults from rank. */
  detailed?: boolean;
  /** Rank 1 only, and never when everything is unsuitable. */
  bestMatch?: boolean;
  /** Last row also gets a bottom hairline. */
  last?: boolean;
  onPress?: () => void;
}

/**
 * Fixed lanes: rank 12 · glyph 28 · content flex · score 36.
 * Press highlights the background (rows never scale).
 */
export function SpeciesRow({
  rank,
  name,
  commonName,
  score,
  limitingFactor,
  detailed = rank <= 2,
  bestMatch = false,
  last = false,
  onPress,
}: Props) {
  const s = useStyles();
  const cls = classifyScore(score);
  const label = suitability[cls].label;

  const a11y = [
    `Rank ${rank}`,
    commonName ? `${name}, ${commonName}` : name,
    label + (bestMatch ? ', best match' : ''),
    `score ${formatScore(score)}`,
    limitingFactor ? `limited by ${limitingFactor}` : 'no factor limiting',
  ].join('. ');

  const title = (
    <Text variant={detailed ? 'title3' : 'headline'}>
      {name}
      {commonName ? (
        <Text variant={detailed ? 'title3' : 'headline'} weight="400" color="slate">
          {' '}({commonName})
        </Text>
      ) : null}
    </Text>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        s.row,
        detailed ? s.detailed : s.compact,
        last ? s.last : null,
        pressed ? s.pressed : null,
      ]}
    >
      <Text
        variant="callout"
        weight="600"
        color="slate"
        tabular
        style={[s.rank, detailed ? s.rankDetailed : null]}
      >
        {rank}
      </Text>
      <SuitabilityGlyph cls={cls} size={detailed ? 26 : 24} />
      {detailed ? (
        <View style={s.contentDetailed}>
          <View>
            {title}
            <Text variant="callout" weight="500">
              {label}
              {bestMatch ? ' · Best match' : ''}
            </Text>
          </View>
          <ScoreBar score={score} />
          {limitingFactor ? (
            <Text variant="subhead" weight="400" color="slate">
              Limited by:{' '}
              <Text variant="subhead" weight="600">
                {limitingFactor}
              </Text>
            </Text>
          ) : (
            <Text variant="subhead" weight="400" color="slate">
              No factor limiting
            </Text>
          )}
        </View>
      ) : (
        <>
          <View style={s.contentCompact}>
            {title}
            <Text variant="subhead" weight="400" color="slate">
              {limitingFactor ? `${label} · ${limitingFactor}` : label}
            </Text>
          </View>
          <ScoreValue score={score} />
        </>
      )}
    </Pressable>
  );
}

const useStyles = createStyles(t => ({
  row: {
    flexDirection: 'row',
    gap: space[12],
    borderTopWidth: hairline,
    borderTopColor: t.colors.hairline,
  },
  detailed: { paddingVertical: space[16], alignItems: 'flex-start' },
  compact: { paddingVertical: inset.rowCompact, alignItems: 'center' },
  last: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  rank: { width: lanes.rank, flexShrink: 0 },
  /** Align the rank with the 28 pt title line. */
  rankDetailed: { lineHeight: lanes.glyph },
  contentDetailed: { flex: 1, gap: space[8] },
  contentCompact: { flex: 1 },
}));
