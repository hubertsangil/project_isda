/**
 * FishDetailScreen — a fish's page (#94 / PROF-01; DESIGN_SYSTEM v1.0 §7 · Fish).
 *
 * The fish swims on its tint at the top (static under Reduce Motion); the
 * sheet under it leads with the local name, then the best and tolerated
 * temperature and salinity read from the stored curves, what the water's look
 * means for this fish, the sources, and the model's limits. Back stays pinned
 * top left, and the paper ground fades in behind the status bar once the
 * sheet scrolls up to it.
 */

import React, { useRef, useState } from 'react';
import { Animated, Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Banner,
  Card,
  EmptyState,
  FishIllustration,
  Icon,
  IconButton,
  LimitationsNote,
  SkeletonBlock,
  StatusBarScrim,
  Text,
  type IconName,
  Stagger,
} from '../../components';
import { createStyles, inset, radius, shape, space, speciesTintFor, touch, useTheme, withTap } from '../../theme';
import { getPresentationNotes, summarizeCurve, type CurvePoint } from './curveSummary';
import { LOAD_ERROR_COPY, useSpeciesProfiles, type StoredSpeciesProfile } from './useSpeciesProfiles';
import { speciesNamesFor } from './speciesInfo';

interface Props {
  speciesId: string;
  onBack: () => void;
  /** Injectable async loader (tests). */
  loadProfiles?: () => Promise<StoredSpeciesProfile[]>;
}

/** One factor's card: best range, tolerated range, and what happens past the ends. */
function RangeCard({ icon, title, unit, points }: { icon: IconName; title: string; unit: string; points: readonly CurvePoint[] }) {
  const s = useStyles();
  const summary = summarizeCurve(points, unit);
  return (
    <Card>
      <View style={s.rangeHead}>
        <View style={s.well}>
          <Icon name={icon} size={20} strokeWidth={2} />
        </View>
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={s.rangeRow}>
        <View style={s.rangeCell} accessible accessibilityLabel={`Best: ${summary.optimum ?? 'no single best range'}`}>
          <Text variant="subhead" weight="400" color="slate">
            Best
          </Text>
          <Text variant="title3" tabular>
            {summary.optimum ?? '—'}
          </Text>
        </View>
        <View style={s.rangeCell} accessible accessibilityLabel={`Tolerates: ${summary.tolerance}`}>
          <Text variant="subhead" weight="400" color="slate">
            Tolerates
          </Text>
          <Text variant="title3" tabular>
            {summary.tolerance}
          </Text>
        </View>
      </View>
      {summary.endpointNote ? (
        <Text variant="callout" color="slate">
          {summary.endpointNote}
        </Text>
      ) : null}
    </Card>
  );
}

function Sources({ profile }: { profile: StoredSpeciesProfile }) {
  const s = useStyles();
  const [failed, setFailed] = useState(false);
  const notes = getPresentationNotes(profile.id, profile.version);
  const open = async (url: string) => {
    setFailed(false);
    try {
      await Linking.openURL(url);
    } catch {
      setFailed(true);
    }
  };
  return (
    <View style={s.section}>
      <Text variant="title3" accessibilityRole="header">
        Sources
      </Text>
      {notes ? (
        <Text variant="callout" color="slate">
          {notes.sourceSummary}
        </Text>
      ) : null}
      <View>
        {profile.citations.map(url => (
          <Pressable
            key={url}
            accessibilityRole="link"
            onPress={withTap(() => open(url))}
            style={({ pressed }) => [s.source, pressed ? s.sourcePressed : null]}
          >
            <Text variant="callout" color="accent" style={s.flex}>
              {url}
            </Text>
          </Pressable>
        ))}
      </View>
      {failed ? (
        <Text variant="callout" accessibilityRole="alert">
          Couldn’t open this source.
        </Text>
      ) : null}
    </View>
  );
}

export function FishDetailScreen({ speciesId, onBack, loadProfiles }: Props): React.ReactElement {
  const s = useStyles();
  const { scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, reload } = useSpeciesProfiles(loadProfiles);
  const names = speciesNamesFor(speciesId);
  const profile = state.status === 'ready' ? state.profiles.find(p => p.id === speciesId) : undefined;
  const localName = profile?.localName ?? names?.localName ?? 'Fish';
  const commonName = profile?.commonName ?? names?.commonName;
  const scientificName = profile?.scientificName ?? names?.scientificName;
  const notes = profile ? getPresentationNotes(profile.id, profile.version) : null;
  const fishWidth = Math.min(width - space[48] * 2, 340);

  const scrollY = useRef(new Animated.Value(0)).current;
  const onScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }),
  ).current;
  const [heroHeight, setHeroHeight] = useState(0);
  // The sheet overlaps the hero by SHEET_OVERLAP; its top meets the status bar at `under`.
  const under = Math.max(heroHeight - SHEET_OVERLAP - insets.top, space[24]);
  const scrim = scrollY.interpolate({ inputRange: [under - space[24], under], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <View style={s.screen}>
      {/* First, so a screen reader reaches Back first; zIndex keeps it over the content and the scrim. */}
      <View style={[s.back, { top: insets.top + space[8] }]}>
        <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={onBack} />
      </View>
      <Animated.ScrollView
        style={s.flex}
        contentContainerStyle={{ paddingBottom: insets.bottom + space[24] }}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <View
          style={[s.hero, { backgroundColor: speciesTintFor(speciesId, scheme), paddingTop: insets.top + space[8] }]}
          onLayout={e => setHeroHeight(e.nativeEvent.layout.height)}
        >
          <View style={s.heroBar} />
          <FishIllustration
            species={speciesId}
            width={fishWidth}
            animated
            accessibilityLabel={`Illustration of a ${commonName ?? localName}`}
            style={s.heroFish}
          />
        </View>

        <View style={s.sheet}>
          <Stagger>
          <View style={s.names}>
            <Text variant="display" accessibilityRole="header">
              {localName}
            </Text>
            {commonName ? (
              <Text variant="title3" color="slate">
                {commonName}
              </Text>
            ) : null}
            {scientificName ? (
              <Text variant="callout" color="slate" style={s.scientific}>
                {scientificName}
              </Text>
            ) : null}
          </View>

          {state.status === 'loading' ? (
            <>
              <SkeletonBlock height={RANGE_CARD} />
              <SkeletonBlock height={RANGE_CARD} />
            </>
          ) : state.status === 'error' ? (
            <>
              <Banner tone="error" title="Approved profiles unavailable" detail={LOAD_ERROR_COPY} />
              <EmptyState
                title="Cannot show this fish’s benchmarks"
                message="Unreadable or invalid profile data is blocked so unverified thresholds are never shown as approved benchmarks."
                actionLabel="Try again"
                onAction={reload}
              />
            </>
          ) : !profile ? (
            <EmptyState title="Not in the current profiles" message="This fish isn’t in the profiles on this phone." />
          ) : (
            <>
              <RangeCard icon="thermometer" title="Water temperature" unit="°C" points={profile.temperature} />
              <RangeCard icon="droplet" title="Salinity" unit="ppt" points={profile.salinity} />

              {notes ? (
                <View style={s.section}>
                  <Text variant="title3" accessibilityRole="header">
                    Water appearance
                  </Text>
                  <Text variant="body" color="slate">
                    {notes.waterAppearanceNote}
                  </Text>
                </View>
              ) : null}

              <Sources profile={profile} />

              <Text variant="footnote" color="slate">
                Profile version {profile.version} · Published {profile.publishedAt.slice(0, 10)}
              </Text>

              <LimitationsNote
                tone="surface"
                lead="These ranges are for grow-out juveniles and adults."
                notMeasured="Dissolved oxygen, ammonia, pH, contaminants and disease are not scored."
                advice="Confirm with your MAO or BFAR officer before stocking."
              />
            </>
          )}
          </Stagger>
        </View>
      </Animated.ScrollView>
      {heroHeight > 0 ? <StatusBarScrim visible={scrim} /> : null}
    </View>
  );
}

const RANGE_CARD = 168;
/** How far the sheet's rounded top rides up over the hero. */
const SHEET_OVERLAP = space[32];

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  flex: { flex: 1 },
  hero: { paddingBottom: space[48], alignItems: 'center' },
  /** Room for the pinned back button, which floats over the hero. */
  heroBar: { height: touch.min },
  back: { position: 'absolute', left: space[16], zIndex: 1 },
  heroFish: { marginTop: space[8] },
  sheet: {
    marginTop: -SHEET_OVERLAP,
    borderTopLeftRadius: radius.hero,
    borderTopRightRadius: radius.hero,
    backgroundColor: t.colors.bg,
    paddingTop: space[24],
    paddingHorizontal: space.gutter,
    gap: space[16],
    ...shape.continuous,
  },
  names: { gap: space[4], paddingBottom: space[8] },
  scientific: { fontStyle: 'italic' },
  rangeHead: { flexDirection: 'row', alignItems: 'center', gap: inset.tight },
  well: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeRow: { flexDirection: 'row', gap: space[16] },
  rangeCell: { flex: 1, gap: 2 },
  section: { gap: space[8], paddingTop: space[8] },
  source: { minHeight: touch.min, justifyContent: 'center', flexDirection: 'row', alignItems: 'center' },
  sourcePressed: { opacity: 0.6 },
}));
