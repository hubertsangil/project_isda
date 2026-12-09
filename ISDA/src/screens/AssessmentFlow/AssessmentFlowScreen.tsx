/**
 * AssessmentFlowScreen (#92 / FLOW-01–FLOW-04)
 * Full-screen assessment modal coordinating CaptureScreen (photo, GPS, sky) ->
 * optical analysis (#91) -> ConditionsStep -> atomic save -> ResultsStep.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { v4 as uuidv4 } from 'uuid';
import {
  ActionBar,
  Banner,
  Button,
  ResultsSkeleton,
  SceneTransition,
  Text,
} from '../../components';
import { useAuthState } from '../../app/auth/AuthProvider';
import { useBackup } from '../../app/backup/useBackup';
import {
  AssessmentFlowController,
  opticalRejectionCopy,
  type AssessmentFlowState,
  type AssessmentProviders,
  type CapturedPhotoHandoff,
} from '../../services/assessment/assessmentFlow';
import { analyzeHandoffPhoto } from '../../services/assessment/opticalProvider';
import { buildCaptureMetadata } from '../../services/capture/captureMetadata';
import { commitCapture, discardPending, toUri } from '../../services/capture/photoStore';
import { getDatabase } from '../../services/database';
import { scoreAndSaveAssessmentV2 } from '../../services/scoreAssessmentV2';
import { createStyles, haptics, space } from '../../theme';
import { CaptureScreen } from '../CaptureScreen/CaptureScreen';
import { ConditionsStep } from './ConditionsStep';
import { outcomeHaptic } from './outcomeHaptic';
import { ResultsStep } from './ResultsStep';

interface Props {
  onClose: () => void;
  onPhotoTips: () => void;
  /** Injectable provider overrides, for tests. */
  providers?: Partial<AssessmentProviders>;
}

export function AssessmentFlowScreen({
  onClose,
  onPhotoTips,
  providers: overrides,
}: Props): React.ReactElement {
  const styles = useStyles();
  const auth = useAuthState();
  const ownerUid = auth.status === 'signedIn' ? auth.account.userId : null;
  const ownerRef = useRef<string | null>(ownerUid);
  ownerRef.current = ownerUid;

  const backup = useBackup(ownerUid);
  const recordState = backup.settings.enabled ? 'pending' : 'local';

  const controller = useMemo(() => {
    const resolved: AssessmentProviders = {
      analyzePhoto: overrides?.analyzePhoto ?? analyzeHandoffPhoto,
      commitPhoto:
        overrides?.commitPhoto ??
        (async (capture: CapturedPhotoHandoff) => {
          const metadata = buildCaptureMetadata({
            surveyId: capture.surveyId,
            shutterAt: capture.shutterAt,
            fix: capture.fix,
            photo: capture.photo,
            geometry: capture.geometry,
          });
          const committedPath = await commitCapture(capture.pendingPath, metadata);
          return { photoUri: toUri(committedPath) };
        }),
      discardPhoto:
        overrides?.discardPhoto ??
        (async (pendingPath: string) => {
          await discardPending(pendingPath);
        }),
      scoreAndSave:
        overrides?.scoreAndSave ??
        (async (uid, assessment) => {
          const db = await getDatabase();
          return scoreAndSaveAssessmentV2(db, uid, assessment, uuidv4);
        }),
      getActiveOwnerUid: overrides?.getActiveOwnerUid ?? (() => ownerRef.current),
    };
    return new AssessmentFlowController(resolved);
  }, [overrides]);

  const [state, setState] = useState<AssessmentFlowState>(() => controller.getState());

  useEffect(() => {
    setState(controller.getState());
    return controller.subscribe(setState);
  }, [controller]);

  // Leaving the modal any other way than Cancel (Android back, a dismissed
  // modal) must not strand the handed-off photo in captures/pending.
  useEffect(
    () => () => {
      controller.abandon();
    },
    [controller],
  );

  // Survey saved → success, photo rejected → warning, save failed → error.
  const prevState = useRef(state);
  useEffect(() => {
    const event = outcomeHaptic(prevState.current, state);
    prevState.current = state;
    if (event) haptics[event]();
  }, [state]);

  useEffect(() => {
    if (state.phase === 'cancelled') {
      onClose();
    }
  }, [state.phase, onClose]);

  // Each phase is a scene; changing phase fades the new one in (motion §scene).
  // The camera leaves at once: its native preview mustn't outlive the session.
  const sceneKey = sceneKeyFor(state.phase);
  return (
    <SceneTransition sceneKey={sceneKey} exit={sceneKey !== 'camera'}>
      {renderPhase()}
    </SceneTransition>
  );

  function renderPhase(): React.ReactElement {
    if (state.phase === 'acquisition' || state.phase === 'cancelled') {
      return (
        <CaptureScreen
          onCancel={() => {
            controller.cancel();
          }}
          onPhotoTips={onPhotoTips}
          onCaptured={(capture, illumination) => {
            controller.submitCapture(capture, illumination);
          }}
        />
      );
    }

    if (state.phase === 'analyzing') {
      return (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text variant="largeTitle" accessibilityRole="header">
              Checking water photo
            </Text>
            <Text variant="body" color="slate">
              Checking glare, lighting, and water colour inside the framing circle.
            </Text>
            <ResultsSkeleton />
          </ScrollView>
          <ActionBar
            primary={
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => {
                  controller.cancel();
                }}
              />
            }
          />
        </SafeAreaView>
      );
    }

    if (state.phase === 'rejected') {
      const copy = opticalRejectionCopy(state.reason);
      return (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text variant="largeTitle" accessibilityRole="header">
              Photo could not be used
            </Text>
            <Banner tone="error" title={copy.title} detail={copy.detail} />
            <View style={styles.hintBlock}>
              <Text variant="body" color="slate">
                The rejected photo was removed from this phone. Retake with clear water filling the framing circle.
              </Text>
            </View>
          </ScrollView>
          <ActionBar
            secondary={
              <Button
                label="Photo tips"
                variant="secondary"
                fit
                onPress={onPhotoTips}
              />
            }
            primary={
              <Button
                label="Retake photo"
                onPress={() => {
                  controller.retake();
                }}
              />
            }
          />
        </SafeAreaView>
      );
    }

    if (state.phase === 'parameter_confirmation' || state.phase === 'scoring') {
      return (
        <ConditionsStep
          optical={state.optical}
          busy={state.phase === 'scoring'}
          saveError={state.phase === 'parameter_confirmation' ? state.saveError : null}
          onRetake={() => {
            controller.retake();
          }}
          onSave={input => {
            controller.saveAssessment(input);
          }}
        />
      );
    }

    return (
      <ResultsStep
        assessment={state.assessment}
        result={state.result}
        recordState={recordState}
        onNewAssessment={() => controller.startNew()}
        onDone={onClose}
      />
    );
  }
}

/** Conditions and its saving state are one scene, so Save and score doesn't animate the screen. */
function sceneKeyFor(phase: AssessmentFlowState['phase']): string {
  switch (phase) {
    case 'acquisition':
    case 'cancelled':
      return 'camera';
    case 'parameter_confirmation':
    case 'scoring':
      return 'conditions';
    default:
      return phase;
  }
}

const useStyles = createStyles(theme => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: space.gutter, gap: space[16] },
  hintBlock: { gap: space[8] },
}));
