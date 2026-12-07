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
} from '../../components';
import type { CompletedAssessment } from '../../services/saveAssessmentV2';
import type { SavedHsiResult } from '../../services/scoreAssessmentV2';
import { bundledSpeciesProfiles } from '../../services/seedProfilesV2';
import { createStyles, space } from '../../theme';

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

function limitingFactorFor(siTemperature: number, siSalinity: number, tied: boolean): string | null {
  if (siTemperature === 0 && siSalinity === 0) return 'temperature and salinity';
  if (siTemperature === 0) return 'temperature';
  if (siSalinity === 0) return 'salinity';
  if (siTemperature < 1 && siSalinity < 1) {
    return siTemperature <= siSalinity ? 'temperature' : 'salinity';
  }
  if (siTemperature < 1) return 'temperature';
  if (siSalinity < 1) return 'salinity';
  return tied ? 'equally suitable' : null;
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
        <Text variant="largeTitle" accessibilityRole="header">
          Assessment results
        </Text>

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
                limitingFactor={limitingFactorFor(rec.siTemperature, rec.siSalinity, rec.tied)}
                bestMatch={!result.allUnsuitable && !rec.tied && rec.rank === 1}
                last={index === result.recommendations.length - 1}
              />
            );
          })}
        </Card>

        <Card>
          <View style={styles.provenanceBody}>
            <Text variant="headline" accessibilityRole="header">
              Conditions and provenance
            </Text>

            <View style={styles.metricRow}>
              <Text variant="body" color="slate">Water body</Text>
              <Text variant="body">{WATER_BODY_LABELS[assessment.waterBodyType]}</Text>
            </View>

            <View style={styles.metricRow}>
              <Text variant="body" color="slate">Temperature</Text>
              {assessment.temperatureSource === 'assumed' ? (
                <AssumedChip value={`${assessment.temperatureC} °C`} />
              ) : (
                <Text variant="body">{assessment.temperatureC} °C (measured)</Text>
              )}
            </View>

            <View style={styles.metricRow}>
              <Text variant="body" color="slate">Salinity</Text>
              {assessment.salinitySource === 'assumed' ? (
                <AssumedChip value={`${assessment.salinityPpt} ppt`} />
              ) : (
                <Text variant="body">{assessment.salinityPpt} ppt (measured)</Text>
              )}
            </View>

            <View style={styles.metricRow}>
              <Text variant="body" color="slate">Water appearance</Text>
              <Text variant="body">
                {`FU ${assessment.fuClass} (${assessment.illumination} · not scored)`}
              </Text>
            </View>

            <View style={styles.metricRow}>
              <Text variant="body" color="slate">Location accuracy</Text>
              <Text variant="body">±{Math.round(assessment.gpsAccuracyM)} m</Text>
            </View>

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
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space[12],
  },
  notesBlock: { gap: space[4], paddingTop: space[8] },
}));
