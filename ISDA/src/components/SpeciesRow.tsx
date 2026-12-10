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
  useTextScale,
  withTap,
} from '../theme';
import { Text } from './Text';
import { FishTile } from './FishIllustration';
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
  /** Draws the fish on its tint in the lead lane (v1.0); the glyph moves beside the class label. */
  speciesId?: string;
}

interface Props extends SpeciesResult {
  /** Ranks 1–2 detailed (score bar), 3–5 compact. Defaults from rank. */
  detailed?: boolean;
  /** Rank 1 only, and never when everything is unsuitable. */
  bestMatch?: boolean;
  /**
   * Hairline under the row. Rows sit in a `Card padding="list"`, so set it on
   * every row but the last: rules go between rows, never against the card's edge.
   */
  separator?: boolean;
  onPress?: () => void;
}

/**
 * Fixed lanes: rank 12 · glyph 28 · content flex · score 36. With a species id
 * (v1.0): rank 12 · fish 56 (44 compact) · content flex · score 36, and the
 * glyph leads the class label, so the data encoding stays beside its words.
 * Press highlights the background (rows never scale). The text lanes grow with
 * the text size; at large sizes a compact row's score moves under its class.
 */
export function SpeciesRow({
  rank,
  name,
  commonName,
  score,
  limitingFactor,
  speciesId,
  detailed = rank <= 2,
  bestMatch = false,
  separator = false,
  onPress,
}: Props) {
  const s = useStyles();
  const { scale, large } = useTextScale();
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
      onPress={withTap(onPress)}
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        s.row,
        detailed ? s.detailed : s.compact,
        separator ? s.separator : null,
        pressed ? s.pressed : null,
      ]}
    >
      <Text
        variant="callout"
        weight="600"
        color="slate"
        tabular
        style={[s.rank, { width: lanes.rank * scale }, detailed ? s.rankDetailed : null]}
      >
        {rank}
      </Text>
      {speciesId ? (
        <FishTile species={speciesId} size={detailed ? lanes.fish : FISH_COMPACT} />
      ) : (
        <SuitabilityGlyph cls={cls} size={detailed ? 26 : 24} />
      )}
      {detailed ? (
        <View style={s.contentDetailed}>
          <View>
            {title}
            <View style={s.classLine}>
              {speciesId ? <SuitabilityGlyph cls={cls} size={24} /> : null}
              <Text variant="callout" weight="500" style={s.flex}>
                {label}
                {bestMatch ? ' · Best match' : ''}
              </Text>
            </View>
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
            <View style={s.classLine}>
              {speciesId ? <SuitabilityGlyph cls={cls} size={24} /> : null}
              <Text variant="subhead" weight="400" color="slate" style={s.flex}>
                {limitingFactor ? `${label} · ${limitingFactor}` : label}
              </Text>
            </View>
            {large ? (
              <Text variant="callout" weight="600" tabular>
                {formatScore(score)}
              </Text>
            ) : null}
          </View>
          {large ? null : <ScoreValue score={score} />}
        </>
      )}
    </Pressable>
  );
}

const useStyles = createStyles(t => ({
  row: { flexDirection: 'row', gap: space[12] },
  detailed: { paddingVertical: space[16], alignItems: 'flex-start' },
  compact: { paddingVertical: inset.rowCompact, alignItems: 'center' },
  separator: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  rank: { flexShrink: 0 },
  /** Align the rank with the 28 pt title line. */
  rankDetailed: { lineHeight: lanes.glyph },
  contentDetailed: { flex: 1, gap: space[8] },
  contentCompact: { flex: 1 },
  classLine: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  flex: { flex: 1 },
}));

/** Fish tile in a compact (rank 3–5) row. */
const FISH_COMPACT = 44;
