/**
 * SpeciesScreen (#94 / PROF-01)
 * Reads the five current species profiles from SQLite v2 (`readCurrentProfilesV2`),
 * derives readable optimum and tolerance ranges from the stored suitability curves,
 * and shows version metadata, sources, water-appearance notes, and model limitations.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Banner,
  Card,
  EmptyState,
  Icon,
  LimitationsNote,
  SkeletonBlock,
  Text,
} from '../../components';
import { getDatabase } from '../../services/database';
import { readCurrentProfilesV2 } from '../../services/updateProfilesV2';
import { createStyles, radius, space, touch } from '../../theme';
import {
  SPECIES_PRESENTATION_NOTES,
  summarizeCurve,
  type CurvePoint,
} from './curveSummary';

export type StoredSpeciesProfile = Awaited<ReturnType<typeof readCurrentProfilesV2>>[number];

interface Props {
  /** Injectable async loader for testing read, empty, and corrupt-data states. */
  loadProfiles?: () => Promise<StoredSpeciesProfile[]>;
}

async function defaultLoadProfiles(): Promise<StoredSpeciesProfile[]> {
  const db = await getDatabase();
  return readCurrentProfilesV2(db);
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; profiles: StoredSpeciesProfile[] }
  | { status: 'error'; message: string };

function CurveRangeBlock({
  label,
  unit,
  points,
  styles,
}: {
  label: string;
  unit: string;
  points: readonly CurvePoint[];
  styles: ReturnType<typeof useStyles>;
}) {
  const summary = summarizeCurve(points, unit);
  return (
    <View style={styles.section}>
      <Text variant="headline" accessibilityRole="header">
        {label}
      </Text>
      {summary.optimum ? (
        <View style={styles.metricRow}>
          <Text variant="body" color="slate">Optimum</Text>
          <Text variant="body">{summary.optimum}</Text>
        </View>
      ) : null}
      <View style={styles.metricRow}>
        <Text variant="body" color="slate">Tolerance</Text>
        <Text variant="body">{summary.tolerance}</Text>
      </View>
      {summary.endpointNote ? (
        <Text variant="callout" color="slate">
          {summary.endpointNote}
        </Text>
      ) : null}
    </View>
  );
}

export function SpeciesScreen({ loadProfiles = defaultLoadProfiles }: Props): React.ReactElement {
  const styles = useStyles();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState(false);

  const fetchProfiles = useCallback(async () => {
    setState({ status: 'loading' });
    setSelectedId(null);
    setSourceError(false);
    try {
      const profiles = await loadProfiles();
      setState({ status: 'ready', profiles });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not read offline species profiles.';
      setState({ status: 'error', message });
    }
  }, [loadProfiles]);

  useEffect(() => {
    let active = true;
    loadProfiles()
      .then(profiles => {
        if (active) setState({ status: 'ready', profiles });
      })
      .catch(error => {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'Could not read offline species profiles.';
        setState({ status: 'error', message });
      });
    return () => {
      active = false;
    };
  }, [loadProfiles]);

  const openSource = async (url: string) => {
    setSourceError(false);
    try {
      await Linking.openURL(url);
    } catch {
      setSourceError(true);
    }
  };

  if (state.status === 'loading') {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text variant="largeTitle" accessibilityRole="header">
            Species profiles
          </Text>
          <SkeletonBlock height={84} />
          <SkeletonBlock height={84} />
          <SkeletonBlock height={84} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (state.status === 'error') {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text variant="largeTitle" accessibilityRole="header">
            Species profiles
          </Text>
          <Banner tone="error" title="Approved profiles unavailable" detail={state.message} />
          <EmptyState
            title="Cannot show species benchmarks"
            message="Unreadable or invalid profile data is blocked so unverified thresholds are never shown as approved benchmarks."
            actionLabel="Try again"
            onAction={fetchProfiles}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="largeTitle" accessibilityRole="header">
          Species profiles
        </Text>
        <Text variant="body" color="slate">
          Offline hsi-ts-1 benchmarks for water temperature and salinity. Suitability ranges from 0 to 1.
        </Text>

        {state.profiles.map(profile => {
          const expanded = selectedId === profile.id;
          const tempSummary = summarizeCurve(profile.temperature, '°C');
          const salinitySummary = summarizeCurve(profile.salinity, 'ppt');
          const notes = SPECIES_PRESENTATION_NOTES[profile.id];

          return (
            <Card key={profile.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${profile.commonName}, ${profile.localName}`}
                accessibilityState={{ expanded }}
                onPress={() => {
                  setSelectedId(expanded ? null : profile.id);
                  setSourceError(false);
                }}
                style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
              >
                <View style={styles.rowHeader}>
                  <View style={styles.rowTitles}>
                    <Text variant="headline">
                      {profile.commonName} · {profile.localName}
                    </Text>
                    <Text variant="callout" color="slate" style={styles.scientific}>
                      {profile.scientificName}
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={20} color="slate" />
                </View>

                <View style={styles.summaryRow}>
                  <Text variant="subhead" color="slate">
                    Temp: {tempSummary.optimum ?? tempSummary.tolerance}
                  </Text>
                  <Text variant="subhead" color="slate">
                    Salinity: {salinitySummary.optimum ?? salinitySummary.tolerance}
                  </Text>
                </View>
              </Pressable>

              {expanded ? (
                <View style={styles.details}>
                  <Text variant="callout" color="slate">
                    Profile version {profile.version} · Published {profile.publishedAt.slice(0, 10)}
                  </Text>

                  <CurveRangeBlock
                    label="Temperature"
                    unit="°C"
                    points={profile.temperature}
                    styles={styles}
                  />

                  <CurveRangeBlock
                    label="Salinity"
                    unit="ppt"
                    points={profile.salinity}
                    styles={styles}
                  />

                  {notes ? (
                    <View style={styles.section}>
                      <Text variant="headline" accessibilityRole="header">
                        Water appearance
                      </Text>
                      <Text variant="body" color="slate">
                        {notes.waterAppearanceNote}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.section}>
                    <Text variant="headline" accessibilityRole="header">
                      Sources
                    </Text>
                    {notes ? (
                      <Text variant="callout" color="slate">
                        {notes.sourceSummary}
                      </Text>
                    ) : null}
                    {profile.citations.map(url => (
                      <Pressable
                        key={url}
                        accessibilityRole="link"
                        onPress={() => openSource(url)}
                        style={({ pressed }) => [styles.source, pressed && styles.pressed]}
                      >
                        <Text variant="callout" color="accent">
                          {url}
                        </Text>
                      </Pressable>
                    ))}
                    {sourceError ? (
                      <Text variant="callout" accessibilityRole="alert">
                        Couldn’t open this source.
                      </Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </Card>
          );
        })}

        <LimitationsNote
          tone="surface"
          lead="HSI (hsi-ts-1) scores water temperature and salinity for grow-out juveniles and adults at the time of survey only."
          notMeasured="Dissolved oxygen, ammonia, pH, contaminants, disease, Forel–Ule color, and turbidity are not scored."
          advice="Use as a screening guide and confirm with your MAO or BFAR officer before stocking."
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: space.gutter, gap: space[12] },
  profileButton: {
    minHeight: touch.min,
    justifyContent: 'center',
    gap: space[8],
    borderRadius: radius.card,
  },
  pressed: { backgroundColor: theme.colors.surface },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
  },
  rowTitles: { flex: 1, gap: space[4] },
  scientific: { fontStyle: 'italic' },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space[12] },
  details: { gap: space[16], paddingTop: space[12] },
  section: { gap: space[8] },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  source: { minHeight: touch.min, justifyContent: 'center', borderRadius: radius.card },
}));
