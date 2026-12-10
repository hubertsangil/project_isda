/**
 * ResultsStep (#92 / FLOW-04)
 * Displays ranked HSI results for all five species with provenance, tie and
 * all-unsuitable states, explicit limitations, and local-save vs backup status.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActionBar,
  AssumedChip,
  Banner,
  Button,
  Card,
  LimitationsNote,
  RecordBadge,
  SpeciesRow,
  Text,
  type RecordState,
  Stagger,
} from '../../components';
import type { CompletedAssessment } from '../../services/saveAssessmentV2';
import type { SavedHsiResult } from '../../services/scoreAssessmentV2';
import { bundledSpeciesProfiles } from '../../services/seedProfilesV2';
import { createStyles, space } from '../../theme';
import { SceneTitle } from './SceneTitle';

interface Props {
  assessment: CompletedAssessment;
  result: SavedHsiResult;
  /** 'local' when backup is off; 'pending' only when the account opted in to backup. */
  recordState: RecordState;
  onNewAssessment: () => void;
  onDone: () => void;
}

const SPECIES_LABELS = new Map<string, { commonName: string; localName: string }>(
  bundledSpeciesProfiles.map(p => [p.id, { commonName: p.commonName, localName: p.localName }]),
);

const WATER_BODY_LABELS: Record<CompletedAssessment['waterBodyType'], string> = {
  pond: 'Pond',
  river: 'River',
  lake: 'Lake',
  coastal: 'Coastal',
};

/** The lower suitability index limits the HSI; null when neither limits it. Ties are noted above the list. */
export function limitingFactorFor(siTemperature: number, siSalinity: number): string | null {
  if (siTemperature >= 1 && siSalinity >= 1) return null;
  if (siTemperature === siSalinity) return 'temperature and salinity';
  return siTemperature < siSalinity ? 'temperature' : 'salinity';
}

/** A saved reading: one element to a screen reader. A value too long for its row drops under the label. */
function Metric({ label, value, source }: { label: string; value: string; source?: 'measured' | 'assumed' }) {
  const styles = useStyles();
  return (
    <View
      style={styles.metricRow}
      accessible
      accessibilityLabel={`${label}: ${value}${source ? `, ${source}` : ''}`}
    >
      <Text variant="body" color="slate" style={styles.shrink}>
        {label}
      </Text>
      {source === 'assumed' ? (
        <AssumedChip value={value} />
      ) : (
        <Text variant="body" tabular style={styles.shrink}>
          {source ? `${value} (measured)` : value}
        </Text>
      )}
    </View>
  );
}

export function ResultsStep({
  assessment,
  result,
  recordState,
  onNewAssessment,
  onDone,
}: Props): React.ReactElement {
  const styles = useStyles();
  const topTied = !result.allUnsuitable && result.recommendations[0]?.tied === true;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Stagger>
        <SceneTitle>Assessment results</SceneTitle>

        <RecordBadge state={recordState} />

        {result.allUnsuitable ? (
          <Banner
            tone="warning"
            title="No suitable species"
            detail="All five species scored 0 under these temperature and salinity readings."
          />
        ) : topTied ? (
          <Text variant="callout" color="slate">
            Top-ranked species have equal scores and are equally suitable under these conditions.
          </Text>
        ) : null}

        <Card padding="list">
          {result.recommendations.map((rec, index) => {
            const names = SPECIES_LABELS.get(rec.speciesId);
            return (
              <SpeciesRow
                key={rec.id}
                rank={rec.rank}
                name={names?.localName ?? rec.speciesId}
                commonName={names?.commonName}
                score={rec.hsiScore}
                speciesId={rec.speciesId}
                limitingFactor={limitingFactorFor(rec.siTemperature, rec.siSalinity)}
                bestMatch={!result.allUnsuitable && !rec.tied && rec.rank === 1}
                separator={index < result.recommendations.length - 1}
              />
            );
          })}
        </Card>

        <Card>
          <View style={styles.provenanceBody}>
            <Text variant="headline" accessibilityRole="header">
              Conditions and provenance
            </Text>

            <Metric label="Water body" value={WATER_BODY_LABELS[assessment.waterBodyType]} />
            <Metric
              label="Temperature"
              value={`${assessment.temperatureC} °C`}
              source={assessment.temperatureSource}
            />
            <Metric label="Salinity" value={`${assessment.salinityPpt} ppt`} source={assessment.salinitySource} />
            <Metric
              label="Water appearance"
              value={`FU ${assessment.fuClass} (${assessment.illumination} · not scored)`}
            />
            <Metric label="Location accuracy" value={`±${Math.round(assessment.gpsAccuracyM)} m`} />

            <Text variant="callout" color="slate">
              Models: {result.hsiModelVersion} · {assessment.opticsModelVersion}
            </Text>

            {assessment.notes ? (
              <View style={styles.notesBlock}>
                <Text variant="headline" accessibilityRole="header">
                  Notes
                </Text>
                <Text variant="body" color="slate">
                  {assessment.notes}
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        <LimitationsNote
          tone="surface"
          lead="HSI (hsi-ts-1) evaluates temperature and salinity only. Forel–Ule water appearance is a qualitative relative index and is not scored."
          notMeasured="Dissolved oxygen, ammonia, pH, contaminants, and disease were not measured."
          advice="Use as a field screening guide and confirm with your MAO or BFAR officer before stocking."
        />
        </Stagger>
      </ScrollView>

      <ActionBar
        secondary={<Button label="New survey" variant="secondary" fit onPress={onNewAssessment} />}
        primary={<Button label="Done" onPress={onDone} />}
      />
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: space.gutter, gap: space[16] },
  provenanceBody: { gap: space[12] },
  metricRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: space[12],
  },
  shrink: { flexShrink: 1 },
  notesBlock: { gap: space[4], paddingTop: space[8] },
}));
