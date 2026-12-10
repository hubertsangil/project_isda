/**
 * ConditionsStep (#92 / FLOW-01)
 * Confirms water body type, temperature (0–45 °C), salinity (0–40 ppt),
 * assumed/measured provenance, and optional notes (≤ 500 chars) before scoring.
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActionBar,
  AssumedChip,
  Banner,
  Button,
  Card,
  FieldGroup,
  SegmentedControl,
  SourceChoice,
  Stepper,
  Text,
  TextField,
  Stagger,
} from '../../components';
import {
  ASSUMED_SALINITY_PPT,
  ASSUMED_TEMPERATURE_C,
  INITIAL_CONDITIONS,
  MAX_NOTES_LENGTH,
  WATER_BODY_OPTIONS,
  validateManualConditions,
  type AcceptedOpticalMetrics,
  type ManualConditionsInput,
} from '../../services/assessment/assessmentFlow';
import { SALINITY_RANGE_PPT, TEMPERATURE_RANGE_C } from '../../services/hsiEngine';
import { createStyles, space } from '../../theme';
import { SceneTitle } from './SceneTitle';

interface Props {
  optical: AcceptedOpticalMetrics;
  busy: boolean;
  saveError: string | null;
  onRetake: () => void;
  onSave: (input: ManualConditionsInput) => void;
}

export function ConditionsStep({
  optical,
  busy,
  saveError,
  onRetake,
  onSave,
}: Props): React.ReactElement {
  const styles = useStyles();
  const [input, setInput] = useState<ManualConditionsInput>(INITIAL_CONDITIONS);

  /** Readings whose field is empty right now: nothing to save yet. */
  const [blank, setBlank] = useState({ temperature: false, salinity: false });

  const notesCount = useMemo(() => Array.from(input.notes.trim()).length, [input.notes]);
  const notesTooLong = notesCount > MAX_NOTES_LENGTH;
  const validation = useMemo(() => validateManualConditions(input), [input]);

  const handleTempSource = (source: 'measured' | 'assumed') => {
    setInput(prev => ({
      ...prev,
      temperatureSource: source,
      temperatureC: source === 'assumed' ? ASSUMED_TEMPERATURE_C : prev.temperatureC,
    }));
  };

  const handleSalinitySource = (source: 'measured' | 'assumed') => {
    setInput(prev => ({
      ...prev,
      salinitySource: source,
      salinityPpt: source === 'assumed' ? ASSUMED_SALINITY_PPT : prev.salinityPpt,
    }));
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Stagger>
        <SceneTitle>Water conditions</SceneTitle>
        <Text variant="body" color="slate">
          Confirm the water body, temperature, and salinity before scoring and saving this survey.
        </Text>

        {saveError ? (
          <Banner tone="error" title="Couldn’t save survey" detail={saveError} />
        ) : (
          <Banner
            tone="warning"
            title="Not saved yet"
            detail={`Photo accepted · Water appearance FU ${optical.fuClass} (${optical.illumination}).`}
          />
        )}

        <Card>
          <View style={styles.cardBody}>
            <FieldGroup label="Water body" required tight helper="Choose where the photo was taken.">
              <SegmentedControl
                options={WATER_BODY_OPTIONS}
                value={input.waterBodyType}
                onChange={waterBodyType => setInput(prev => ({ ...prev, waterBodyType }))}
                accessibilityLabel="Water body type"
              />
            </FieldGroup>

            <FieldGroup
              label="Water temperature (°C)"
              required
              helper="Measured with a thermometer, or confirm the assumed 28 °C default."
            >
              <SourceChoice
                value={input.temperatureSource}
                onChange={handleTempSource}
                assumedValue={`${ASSUMED_TEMPERATURE_C} °C`}
                accessibilityLabel="Water temperature source"
              />
              {input.temperatureSource === 'measured' ? (
                <Stepper
                  value={input.temperatureC}
                  onChange={temperatureC => setInput(prev => ({ ...prev, temperatureC }))}
                  min={TEMPERATURE_RANGE_C.min}
                  max={TEMPERATURE_RANGE_C.max}
                  step={0.5}
                  decimals={1}
                  unit="°C"
                  accessibilityLabel="Water temperature"
                  onBlankChange={temperature => setBlank(prev => ({ ...prev, temperature }))}
                />
              ) : input.temperatureSource === 'assumed' ? (
                <AssumedChip value={`${ASSUMED_TEMPERATURE_C} °C`} />
              ) : null}
            </FieldGroup>

            <FieldGroup
              label="Salinity (ppt)"
              required
              helper="Measured with a refractometer, or confirm the assumed 0 ppt freshwater default."
            >
              <SourceChoice
                value={input.salinitySource}
                onChange={handleSalinitySource}
                assumedValue={`${ASSUMED_SALINITY_PPT} ppt`}
                accessibilityLabel="Salinity source"
              />
              {input.salinitySource === 'measured' ? (
                <Stepper
                  value={input.salinityPpt}
                  onChange={salinityPpt => setInput(prev => ({ ...prev, salinityPpt }))}
                  min={SALINITY_RANGE_PPT.min}
                  max={SALINITY_RANGE_PPT.max}
                  step={0.5}
                  decimals={1}
                  unit="ppt"
                  accessibilityLabel="Salinity"
                  onBlankChange={salinity => setBlank(prev => ({ ...prev, salinity }))}
                />
              ) : input.salinitySource === 'assumed' ? (
                <AssumedChip value={`${ASSUMED_SALINITY_PPT} ppt`} />
              ) : null}
            </FieldGroup>

            <TextField
              label="Field notes (optional)"
              value={input.notes}
              onChangeText={notes => setInput(prev => ({ ...prev, notes }))}
              placeholder="Weather, pond condition, or stocking notes"
              multiline
              helper={`${notesCount} / ${MAX_NOTES_LENGTH} characters`}
              error={notesTooLong ? `Keep notes to ${MAX_NOTES_LENGTH} characters or fewer.` : undefined}
            />
          </View>
        </Card>
        </Stagger>
      </ScrollView>

      <ActionBar
        secondary={<Button label="Retake" variant="secondary" fit disabled={busy} onPress={onRetake} />}
        primary={
          <Button
            label="Save and score"
            busy={busy}
            busyLabel="Saving…"
            disabled={!validation.ok || blank.temperature || blank.salinity || busy}
            onPress={() => onSave(input)}
          />
        }
      />
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: space.gutter, gap: space[16] },
  cardBody: { gap: space[24] },
}));
