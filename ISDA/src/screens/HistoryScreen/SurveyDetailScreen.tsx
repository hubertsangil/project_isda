/**
 * SurveyDetailScreen (#93). One saved survey exactly as it was assessed: the
 * photo (or a placeholder when it's gone), the stored ranking, the readings and
 * the model and profile versions that produced it (DATA_POLICY §3.1).
 *
 * Only notes can change. Saving notes never recalculates anything. Deleting is
 * confirmed in a native sheet that says what happens on the phone and in the
 * cloud. A survey that isn't the active account's reads as "not found" and
 * shows nothing about it.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Image, Platform, ScrollView, View, type ImageStyle } from 'react-native';
import {
  AssumedChip,
  Banner,
  Button,
  Card,
  EmptyState,
  Icon,
  LimitationsNote,
  RecordBadge,
  SectionLabel,
  SkeletonBlock,
  SpeciesRow,
  Text,
  TextField,
} from '../../components';
import { createStyles, radius, shape, space } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import { NOTES_MAX_CHARS, type SurveyDetail } from '../../services/surveyHistory';
import { useAuthState } from '../../app/auth/AuthProvider';
import { useBackup } from '../../app/backup/useBackup';
import { defaultHistoryApi, type HistoryApi } from './historyApi';
import {
  WATER_BODY_LABEL,
  formatCapturedAt,
  formatCoordinate,
  limitingFactor,
  recordState,
} from './historyFormat';

interface Props {
  surveyId: string;
  /** Leaves the screen after a delete (or from "not found"). */
  onClose: () => void;
  api?: HistoryApi;
}

type State = { status: 'loading' } | { status: 'error' } | { status: 'notFound' } | { status: 'ready'; survey: SurveyDetail };

export const DELETE_MESSAGE_LOCAL =
  'The survey, its results and its photo will be removed from this phone. This can’t be undone.';
export const DELETE_MESSAGE_CLOUD =
  'The survey, its results and its photo will be removed from this phone, and its backup will be removed from the cloud the next time you’re online. This can’t be undone.';

/** Destructive confirmation: an action sheet on iOS, a dialog on Android. */
function confirmDelete(message: string): Promise<boolean> {
  return new Promise(resolve => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Delete this survey?',
          message,
          options: ['Delete survey', 'Cancel'],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
        },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      'Delete this survey?',
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Delete survey', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

const charCount = (value: string) => Array.from(value.trim()).length;

export function SurveyDetailScreen({ surveyId, onClose, api = defaultHistoryApi }: Props): React.ReactElement {
  const s = useStyles();
  const auth = useAuthState();
  const ownerId = auth.status === 'signedIn' ? auth.account.userId : null;
  const { settings } = useBackup(ownerId);
  const backupEverEnabled = settings.enabled || settings.epoch !== null;

  const [state, setState] = useState<State>({ status: 'loading' });
  const [draft, setDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async () => {
    if (!ownerId) return;
    setState({ status: 'loading' });
    try {
      const survey = await api.getDetail(ownerId, surveyId);
      if (!mounted.current) return;
      if (!survey) {
        setState({ status: 'notFound' });
        return;
      }
      setState({ status: 'ready', survey });
      setDraft(survey.notes ?? '');
    } catch (error) {
      console.warn('Survey detail: could not read survey', error);
      if (mounted.current) setState({ status: 'error' });
    }
  }, [api, ownerId, surveyId]);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  if (state.status === 'loading') {
    return (
      <ScrollView contentContainerStyle={s.content} testID="survey-loading" accessibilityLabel="Loading survey">
        <SkeletonBlock height={220} />
        <SkeletonBlock width="50%" height={34} shape="chip" />
        <SkeletonBlock height={96} />
        <SkeletonBlock height={96} />
      </ScrollView>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={s.center} testID="survey-error">
        <EmptyState
          icon="warning"
          title="Couldn’t open this survey"
          message="Nothing was lost. It’s still saved on this phone."
          actionLabel="Try again"
          onAction={load}
        />
      </View>
    );
  }

  if (state.status === 'notFound') {
    return (
      <View style={s.center} testID="survey-not-found">
        <EmptyState
          icon="info"
          title="Survey not found"
          message="It may have been deleted, or it belongs to another account."
          actionLabel="Back to History"
          onAction={onClose}
        />
      </View>
    );
  }

  const survey = state.survey;
  const showPhoto = survey.photoStatus === 'present' && survey.photoUri && !photoFailed;
  const allUnsuitable = survey.recommendations.every(r => r.suitabilityClass === 'unsuitable');
  const tooLong = charCount(draft) > NOTES_MAX_CHARS;
  const dirty = (draft.trim() || null) !== survey.notes;

  const saveNotes = async () => {
    if (!ownerId || tooLong || savingNotes) return;
    setSavingNotes(true);
    setNotesError(false);
    setNotesSaved(false);
    try {
      const result = await api.saveNotes(ownerId, survey.surveyId, draft);
      if (!mounted.current) return;
      if (result.status === 'notFound') {
        setState({ status: 'notFound' });
        return;
      }
      const syncState = result.status === 'updated' && survey.syncState !== 'never' ? 'pending' : survey.syncState;
      setState({ status: 'ready', survey: { ...survey, notes: result.notes, syncState } });
      setDraft(result.notes ?? '');
      setNotesSaved(true);
    } catch (error) {
      console.warn('Survey detail: notes not saved', error);
      if (mounted.current) setNotesError(true);
    } finally {
      if (mounted.current) setSavingNotes(false);
    }
  };

  const dismissSuperseded = async () => {
    if (!ownerId) return;
    await api.dismissSuperseded(ownerId, survey.surveyId).catch(() => undefined);
    if (mounted.current) setState({ status: 'ready', survey: { ...survey, supersededNotes: null } });
  };

  const remove = async () => {
    if (!ownerId || deleting) return;
    const cloud = backupEverEnabled || survey.syncState !== 'never' || survey.restored;
    if (!(await confirmDelete(cloud ? DELETE_MESSAGE_CLOUD : DELETE_MESSAGE_LOCAL))) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      await api.remove(ownerId, survey.surveyId, backupEverEnabled);
      // Deleted, or already gone: either way there's nothing left to show.
      onClose();
    } catch (error) {
      console.warn('Survey detail: delete failed', error);
      if (mounted.current) {
        setDeleteError(true);
        setDeleting(false);
      }
    }
  };

  const profileVersions = survey.recommendations
    .map(r => `${r.commonName} v${r.profileVersion}`)
    .join(' · ');

  return (
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" testID="survey-detail">
      {showPhoto ? (
        <Image
          source={{ uri: toUri(resolvePhotoPath(survey.photoUri!)) }}
          style={s.photo as ImageStyle}
          onError={() => setPhotoFailed(true)}
          accessibilityLabel="Photo of the water"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[s.photo, s.photoMissing]} accessible testID="photo-placeholder">
          <Icon name="camera" size={32} color="slate" />
          <Text variant="callout" color="slate" align="center">
            {survey.photoStatus === 'not_backed_up' || survey.restored
              ? 'Photo not available — backups don’t include photos'
              : 'Photo not available on this phone'}
          </Text>
        </View>
      )}

      <View style={s.titleBlock}>
        <Text variant="title1" accessibilityRole="header">
          {WATER_BODY_LABEL[survey.waterBodyType]}
        </Text>
        <Text variant="callout" color="slate" tabular>
          {formatCapturedAt(survey.capturedAt)}
        </Text>
        <RecordBadge state={recordState(survey.syncState)} />
      </View>

      <View>
        <SectionLabel first>Results</SectionLabel>
        {allUnsuitable ? (
          <Text variant="title2" style={s.inset}>
            None of the 5 species suit these conditions
          </Text>
        ) : null}
        <View>
          {survey.recommendations.map((r, i) => (
            <SpeciesRow
              key={r.speciesId}
              rank={r.rank}
              name={r.localName || r.commonName}
              commonName={r.localName ? r.commonName : undefined}
              score={r.hsiScore}
              limitingFactor={limitingFactor(r)}
              bestMatch={r.rank === 1 && !allUnsuitable}
              last={i === survey.recommendations.length - 1}
            />
          ))}
        </View>
      </View>

      <LimitationsNote tone="surface" />

      <Card>
        <Text variant="headline" accessibilityRole="header">
          Readings
        </Text>
        <Reading label="Location" value={`${formatCoordinate(survey.latitude)}, ${formatCoordinate(survey.longitude)} ±${Math.round(survey.gpsAccuracyM)} m`} />
        <Reading label="Water colour" value={`Forel-Ule ${survey.fuClass} · hue ${survey.hueAngle.toFixed(1)}°`} />
        <Reading label="Light" value={`${survey.illumination === 'sunny' ? 'Sunny' : 'Overcast'} · glare ${Math.round(survey.glareRatio * 100)}%`} />
        <Reading
          label="Temperature"
          value={`${survey.temperatureC} °C`}
          assumed={survey.temperatureSource === 'assumed'}
        />
        <Reading label="Salinity" value={`${survey.salinityPpt} ppt`} assumed={survey.salinitySource === 'assumed'} />
        <Text variant="footnote" color="slate" selectable>
          Scored with {survey.hsiModelVersion} and {survey.opticsModelVersion}. Profiles: {profileVersions}. Results are
          kept as they were saved and are never recalculated.
        </Text>
      </Card>

      <Card>
        {survey.supersededNotes ? (
          <View style={s.notesBlock}>
            <Banner tone="warning" title="These notes were replaced by a newer edit from another device." detail={survey.supersededNotes} />
            <View style={s.buttonRow}>
              <Button variant="secondary" fit label="Use my notes" onPress={() => setDraft(survey.supersededNotes ?? '')} />
              <Button variant="plain" fit label="Dismiss" onPress={dismissSuperseded} />
            </View>
          </View>
        ) : null}
        <TextField
          label="Notes"
          value={draft}
          onChangeText={text => {
            setDraft(text);
            setNotesSaved(false);
          }}
          multiline
          textAlignVertical="top"
          helper={`${charCount(draft)}/${NOTES_MAX_CHARS} characters. Notes don’t change the results.`}
          error={tooLong ? `Keep notes to ${NOTES_MAX_CHARS} characters or fewer.` : null}
          testID="notes-field"
        />
        {notesError ? (
          <Banner tone="error" title="Couldn’t save notes. Nothing was lost." action={{ label: 'Try again', onPress: saveNotes }} />
        ) : null}
        {notesSaved && !dirty ? (
          <Text variant="subhead" color="slate" accessibilityLiveRegion="polite">
            Notes saved on this phone
          </Text>
        ) : null}
        <Button
          variant="secondary"
          label="Save notes"
          busy={savingNotes}
          disabled={!dirty || tooLong}
          onPress={saveNotes}
        />
      </Card>

      {deleteError ? <Banner tone="error" title="Couldn’t delete this survey. Nothing was changed." /> : null}
      <Button variant="destructive" label="Delete survey" busy={deleting} busyLabel="Deleting…" onPress={remove} />
    </ScrollView>
  );
}

function Reading({ label, value, assumed }: { label: string; value: string; assumed?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.reading}>
      <Text variant="callout" color="slate">
        {label}
      </Text>
      <View style={s.readingValue}>
        <Text variant="body" tabular selectable>
          {value}
        </Text>
        {assumed ? <AssumedChip /> : null}
      </View>
    </View>
  );
}

const useStyles = createStyles(t => ({
  content: { padding: space.gutter, gap: space[24], paddingBottom: space[48], backgroundColor: t.colors.bg },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: space[16], backgroundColor: t.colors.bg },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card, ...shape.continuous },
  photoMissing: {
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
    padding: space[24],
  },
  titleBlock: { gap: space[8] },
  inset: { paddingBottom: space[8] },
  reading: { gap: space[4] },
  readingValue: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[8] },
  notesBlock: { gap: space[12] },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
}));
