/**
 * SurveyDetailScreen (#93). One saved survey exactly as it was assessed: the
 * photo (or a placeholder when it's gone), the stored ranking with the
 * limitations note beside it, the readings, and the model and profile versions
 * that produced it (DATA_POLICY §3.1).
 *
 * Only notes can change. Saving notes never recalculates anything. Deleting is
 * confirmed in a native sheet that says what happens on the phone and in the
 * cloud. A survey that isn't the active account's reads as unavailable and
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
  SkeletonBlock,
  SpeciesRow,
  StatGrid,
  StatTile,
  Text,
  TextField,
  Stagger,
} from '../../components';
import { createStyles, forelUleScale, radius, shape, space } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveyHistoryDetail, SurveyHistorySource } from '../../services/surveyHistoryV2';
import { useAuthState } from '../../app/auth/AuthProvider';
import { useBackup } from '../../app/backup/useBackup';
import { formatCapturedAt, formatCoordinate, limitingFactor, recordState, waterBodyLabel } from './historyFormat';
import { useHistorySource } from './useHistorySource';

export const NOTES_MAX_CHARS = 500;

interface Props {
  surveyId: string;
  /** Leaves the screen after a delete (or from "unavailable"). */
  onClose: () => void;
  /** Injected in tests; otherwise the signed-in account's history. */
  source?: SurveyHistorySource;
}

type State = { status: 'loading' } | { status: 'error' } | { status: 'notFound' } | { status: 'ready'; survey: SurveyHistoryDetail };

export const DELETE_MESSAGE_LOCAL =
  'This removes the survey, its results and its photo from this phone. This can’t be undone.';
export const DELETE_MESSAGE_CLOUD =
  'This removes the survey, its results and its photo from this phone. Its backup copy is deleted the next time the app connects. This can’t be undone.';

/** Destructive confirmation: an action sheet on iOS, a dialog on Android. */
function confirmDelete(message: string): Promise<boolean> {
  return new Promise(resolve => {
    const title = 'Delete this survey?';
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title, message, options: ['Delete survey', 'Keep survey'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      title,
      message,
      [
        { text: 'Keep survey', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Delete survey', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

const charCount = (value: string) => Array.from(value.trim()).length;

export function SurveyDetailScreen({ surveyId, onClose, source: injected }: Props): React.ReactElement {
  const s = useStyles();
  const source = useHistorySource(injected);
  const auth = useAuthState();
  const ownerId = auth.status === 'signedIn' ? auth.account.userId : null;
  const { settings } = useBackup(ownerId);
  // The epoch is fetched only when backup is turned on, so it marks "ever enabled".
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
    if (!source) return;
    setState({ status: 'loading' });
    try {
      const survey = await source.detail(surveyId);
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
  }, [source, surveyId]);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  if (state.status === 'loading') {
    return (
      <ScrollView contentContainerStyle={s.content} accessible accessibilityRole="progressbar" accessibilityLabel="Loading survey">
        <SkeletonBlock height={220} />
        <SkeletonBlock width="50%" height={34} shape="chip" />
        <SkeletonBlock height={96} />
        <SkeletonBlock height={96} />
      </ScrollView>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={s.center}>
        <EmptyState
          picture="trouble"
          title="Couldn’t open this survey"
          message="Your saved surveys are still on this phone."
          actionLabel="Try again"
          onAction={load}
        />
      </View>
    );
  }

  if (state.status === 'notFound') {
    return (
      <View style={s.center}>
        <EmptyState
          picture="missing"
          title="Survey unavailable"
          message="It may have been deleted, or it belongs to another account."
          actionLabel="Back to History"
          onAction={onClose}
        />
      </View>
    );
  }

  const survey = state.survey;
  const showPhoto = survey.photoStatus === 'present' && survey.photoUri !== null && !photoFailed;
  const allUnsuitable = survey.results.every(r => r.suitability === 'unsuitable');
  const tooLong = charCount(draft) > NOTES_MAX_CHARS;
  const dirty = (draft.trim() || null) !== survey.notes;

  const saveNotes = async () => {
    if (!source || tooLong || savingNotes) return;
    setSavingNotes(true);
    setNotesError(false);
    setNotesSaved(false);
    try {
      const notes = await source.updateNotes(survey.id, draft);
      if (!mounted.current) return;
      const syncState = survey.syncState === 'never' ? 'never' : 'pending';
      setState({ status: 'ready', survey: { ...survey, notes, syncState } });
      setDraft(notes ?? '');
      setNotesSaved(true);
    } catch (error) {
      console.warn('Survey detail: notes not saved', error);
      if (mounted.current) setNotesError(true);
    } finally {
      if (mounted.current) setSavingNotes(false);
    }
  };

  const dismissSuperseded = async () => {
    if (!source) return;
    await source.dismissSupersededNotes(survey.id).catch(() => undefined);
    if (mounted.current) setState({ status: 'ready', survey: { ...survey, supersededNotes: null } });
  };

  const remove = async () => {
    if (!source || deleting) return;
    const cloud = backupEverEnabled || survey.syncState !== 'never' || survey.restored;
    if (!(await confirmDelete(cloud ? DELETE_MESSAGE_CLOUD : DELETE_MESSAGE_LOCAL))) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      // The photo goes at the next launch clean-up, once no survey refers to it.
      await source.deleteSurvey(survey.id, { backupEverEnabled });
      onClose();
    } catch (error) {
      console.warn('Survey detail: delete failed', error);
      if (mounted.current) {
        setDeleteError(true);
        setDeleting(false);
      }
    }
  };

  const profileVersions = survey.results.map(r => `${r.name} v${r.profileVersion}`).join(' · ');

  return (
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Stagger>
      {showPhoto ? (
        // Found by name under today's photo folder: iOS moves the app container on update.
        <Image
          source={{ uri: toUri(resolvePhotoPath(survey.photoUri!)) }}
          style={s.photo as ImageStyle}
          onError={() => setPhotoFailed(true)}
          accessibilityLabel="Survey photo"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[s.photo, s.photoMissing]} accessible>
          <Icon name="camera" size={32} color="slate" />
          <Text variant="callout" color="slate" align="center">
            {survey.photoStatus === 'not_backed_up'
              ? 'Photo not available — backups don’t include photos'
              : 'Photo not available on this phone'}
          </Text>
        </View>
      )}

      <View style={s.titleBlock}>
        <Text variant="title1" accessibilityRole="header">
          {waterBodyLabel(survey.waterBodyType)}
        </Text>
        <Text variant="callout" color="slate" tabular>
          {formatCapturedAt(survey.capturedAt)}
        </Text>
        <RecordBadge state={recordState(survey.syncState)} />
      </View>

      <Card>
        <Text variant="headline" accessibilityRole="header">
          Saved conditions
        </Text>
        {/* Selectable, as people copy readings and coordinates. Location comes last so it gets a full row. */}
        <StatGrid>
          <StatTile icon="thermometer" label="Temperature" value={`${survey.temperatureC} °C`} selectable>
            {survey.temperatureSource === 'assumed' ? <AssumedChip /> : null}
          </StatTile>
          <StatTile icon="droplet" label="Salinity" value={`${survey.salinityPpt} ppt`} selectable>
            {survey.salinitySource === 'assumed' ? <AssumedChip /> : null}
          </StatTile>
          <StatTile
            icon="droplet"
            swatch={forelUleScale[survey.fuClass - 1]}
            label="Water colour"
            value={`Forel-Ule ${survey.fuClass} · hue ${survey.hueAngle}°`}
            selectable
          />
          <StatTile
            icon={survey.illumination === 'sunny' ? 'sun' : 'cloud'}
            label="Light"
            value={`${survey.illumination === 'sunny' ? 'Sunny' : 'Overcast'} · glare ${Math.round(survey.glareRatio * 100)}%`}
            selectable
          />
          <StatTile
            icon="location"
            label="Location"
            value={`${formatCoordinate(survey.latitude)}, ${formatCoordinate(survey.longitude)} ±${Math.round(survey.gpsAccuracyM)} m`}
            selectable
          />
        </StatGrid>
        <Text variant="footnote" color="slate" selectable>
          Scoring model {survey.hsiModelVersion} · Optical model {survey.opticsModelVersion} · Profiles {profileVersions}.
          Results are kept as they were saved and are never recalculated.
        </Text>
      </Card>

      <Card padding="list">
        <Text variant="headline" accessibilityRole="header" style={s.listHeading}>
          Saved recommendations
        </Text>
        {allUnsuitable ? (
          <Text variant="title2" style={s.allUnsuitable}>
            None of the 5 species suit these conditions
          </Text>
        ) : null}
        {survey.results.map((r, i) => (
          <SpeciesRow
            key={r.speciesId}
            rank={r.rank}
            name={r.name}
            commonName={r.commonName !== r.name ? r.commonName : undefined}
            score={r.score}
            speciesId={r.speciesId}
            limitingFactor={limitingFactor(r)}
            bestMatch={r.rank === 1 && !allUnsuitable}
            separator={i < survey.results.length - 1}
          />
        ))}
        {/* The caveat stays one tap away: the short lead shows, the rest opens in place. */}
        <View style={s.caveat}>
          <LimitationsNote tone="compact" />
        </View>
      </Card>

      <Card>
        {survey.supersededNotes ? (
          <View style={s.notesBlock}>
            <Banner
              tone="warning"
              title="These notes were replaced by a newer edit from another device."
              detail={survey.supersededNotes}
            />
            <View style={s.buttonRow}>
              <Button variant="secondary" fit label="Use my notes" onPress={() => setDraft(survey.supersededNotes ?? '')} />
              <Button variant="plain" fit label="Dismiss" onPress={dismissSuperseded} />
            </View>
          </View>
        ) : null}
        <TextField
          label="Survey notes"
          value={draft}
          onChangeText={text => {
            setDraft(text);
            setNotesSaved(false);
          }}
          multiline
          editable={!savingNotes}
          textAlignVertical="top"
          helper={`${charCount(draft)}/${NOTES_MAX_CHARS} characters. Notes don’t change the results.`}
          error={tooLong ? `Use ${NOTES_MAX_CHARS} characters or fewer.` : null}
        />
        {notesError ? (
          <Banner tone="error" title="Couldn’t save notes. Nothing was lost." action={{ label: 'Try again', onPress: saveNotes }} />
        ) : null}
        {notesSaved && !dirty ? (
          <Text variant="subhead" color="slate" accessibilityLiveRegion="polite">
            Notes saved on this phone
          </Text>
        ) : null}
        <Button variant="secondary" label="Save notes" busy={savingNotes} disabled={!dirty || tooLong} onPress={saveNotes} />
      </Card>

      {deleteError ? <Banner tone="error" title="Couldn’t delete this survey." detail="Nothing was lost." /> : null}
      <Button variant="destructive" label="Delete survey" busy={deleting} busyLabel="Deleting…" onPress={remove} />
      </Stagger>
    </ScrollView>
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
  /** A list card's rows bring their own padding; its heading needs room above (6 + 12 = the 18 side inset). */
  listHeading: { paddingTop: space[12] },
  allUnsuitable: { paddingTop: space[8], paddingBottom: space[8] },
  caveat: { paddingTop: space[4], paddingBottom: space[8] },
  notesBlock: { gap: space[12] },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
}));
