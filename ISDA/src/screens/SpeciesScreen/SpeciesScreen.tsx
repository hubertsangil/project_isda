/**
 * SpeciesScreen — the Fish tab (#94 / PROF-01; DESIGN_SYSTEM v1.0 §7 · Fish).
 *
 * The five current species profiles from SQLite v2 as a catalog: each card
 * leads with the local name, shows the best temperature and salinity read
 * from the stored suitability curves, and draws the fish on its tint. A card
 * opens the fish's page (FishDetailScreen) with the full ranges and sources.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import {
  Banner,
  EmptyState,
  FishIllustration,
  Icon,
  LimitationsNote,
  SkeletonBlock,
  StatusBarScrim,
  Text,
  type IconName,
  PressableScale,
  Stagger,
} from '../../components';
import { createStyles, elevation, inset, radius, shape, space, speciesTintFor, useTextScale, useTheme, withTap } from '../../theme';
import { useTabScreenInsets } from '../../app/navigation/tabBar';
import { summarizeCurve, type CurveSummary } from './curveSummary';
import {
  LOAD_ERROR_COPY,
  useSpeciesProfiles,
  type StoredSpeciesProfile,
} from './useSpeciesProfiles';

export type { StoredSpeciesProfile } from './useSpeciesProfiles';

interface Props {
  /** Opens a fish's page. */
  onOpen?: (speciesId: string) => void;
  /** Injectable async loader for testing read, empty, and corrupt-data states. */
  loadProfiles?: () => Promise<StoredSpeciesProfile[]>;
}

/** "25–30 °C" when there's an optimum, else "tolerates 10–40 °C". */
export function bestOrTolerance(summary: CurveSummary): string {
  return summary.optimum ?? `tolerates ${summary.tolerance}`;
}

function Reading({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const s = useStyles();
  return (
    <View style={s.reading}>
      <Icon name={icon} size={18} color="slate" strokeWidth={2} />
      <Text variant="subhead" weight="600" tabular accessibilityLabel={`${label}: ${value}`}>
        {value}
      </Text>
    </View>
  );
}

function FishCard({ profile, onPress }: { profile: StoredSpeciesProfile; onPress?: () => void }) {
  const s = useStyles();
  const { scheme } = useTheme();
  const { large } = useTextScale();
  const temp = bestOrTolerance(summarizeCurve(profile.temperature, '°C'));
  const salinity = bestOrTolerance(summarizeCurve(profile.salinity, 'ppt'));
  return (
    <PressableScale
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={`${profile.localName}, ${profile.commonName}`}
      accessibilityHint={`Best temperature ${temp}. Best salinity ${salinity}. Opens the fish.`}
      onPress={withTap(onPress)}
      style={({ pressed }) => [s.card, large ? s.cardLarge : null, pressed ? s.pressed : null]}
    >
      <View style={s.cardText}>
        <View>
          <Text variant="title3">
            {profile.localName}
          </Text>
          <Text variant="callout" color="slate">
            {profile.commonName}
          </Text>
          <Text variant="subhead" weight="400" color="slate" style={s.scientific}>
            {profile.scientificName}
          </Text>
        </View>
        <View style={s.readings}>
          <Reading icon="thermometer" label="Best temperature" value={temp} />
          <Reading icon="droplet" label="Best salinity" value={salinity} />
        </View>
      </View>
      <View style={[s.art, large ? s.artLarge : null, { backgroundColor: speciesTintFor(profile.id, scheme) }]}>
        <FishIllustration species={profile.id} width={ART_WIDTH} flip />
      </View>
    </PressableScale>
  );
}

const ART_WIDTH = 148;

export function SpeciesScreen({ onOpen, loadProfiles }: Props): React.ReactElement {
  const s = useStyles();
  const insets = useTabScreenInsets();
  const { state, reload } = useSpeciesProfiles(loadProfiles);

  return (
    <View style={s.screen}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        {...insets.scroll}
      >
        <Stagger>
        <View style={s.heading}>
          <Text variant="largeTitle" accessibilityRole="header">
            Fish
          </Text>
          <Text variant="body" color="slate">
            The five fish Linaw scores, and the water each one does best in.
          </Text>
        </View>

        {state.status === 'loading' ? (
          <>
            <SkeletonBlock height={CARD_HEIGHT} />
            <SkeletonBlock height={CARD_HEIGHT} />
            <SkeletonBlock height={CARD_HEIGHT} />
          </>
        ) : state.status === 'error' ? (
          <>
            <Banner tone="error" title="Approved profiles unavailable" detail={LOAD_ERROR_COPY} />
            <EmptyState
              picture="trouble"
              title="Cannot show species benchmarks"
              message="Unreadable or invalid profile data is blocked so unverified thresholds are never shown as approved benchmarks."
              actionLabel="Try again"
              onAction={reload}
            />
          </>
        ) : (
          <>
            {state.profiles.map(profile => (
              <FishCard key={profile.id} profile={profile} onPress={onOpen ? () => onOpen(profile.id) : undefined} />
            ))}
            <LimitationsNote
              tone="surface"
              lead="Linaw scores water temperature and salinity for grow-out juveniles and adults, at the time of the survey."
              notMeasured="Dissolved oxygen, ammonia, pH, contaminants, disease, water colour and cloudiness are not scored."
              advice="Use it to screen, and confirm with your MAO or BFAR officer before stocking."
            />
          </>
        )}
        </Stagger>
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}

const CARD_HEIGHT = 156;

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: space.gutter, gap: space[16] },
  heading: { gap: space[8], paddingBottom: space[8] },
  card: {
    flexDirection: 'row',
    minHeight: CARD_HEIGHT,
    borderRadius: radius.card,
    backgroundColor: t.colors.card,
    overflow: 'hidden',
    ...shape.continuous,
    ...(t.scheme === 'light' ? elevation.card : null),
  },
  /** Large text takes the full width, with the fish under it. */
  cardLarge: { flexDirection: 'column' },
  artLarge: { width: 'auto', paddingVertical: space[16] },
  pressed: { opacity: 0.85 },
  cardText: { flex: 1, padding: inset.card, paddingRight: space[8], justifyContent: 'space-between', gap: space[12] },
  scientific: { fontStyle: 'italic' },
  readings: { gap: space[4] },
  reading: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  art: {
    width: ART_WIDTH,
    margin: space[8],
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    ...shape.continuous,
  },
}));
