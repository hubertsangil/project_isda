import React, { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, Image, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AssumedChip, Banner, Button, Card, EmptyState, SkeletonBlock, SuitabilityGlyph, Text, TextField,
} from '../../components';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type {
  SurveyHistoryCursor, SurveyHistoryDetail, SurveyHistoryItem, SurveyHistorySource,
} from '../../services/surveyHistoryV2';
import {
  createStyles, formatScore, lanes, radius, space, suitability, touch, type SuitabilityClass,
} from '../../theme';

const illuminationLabels: Record<string, string> = {sunny: 'Sunny', overcast: 'Overcast'};

function isSuitabilityClass(value: string): value is SuitabilityClass {
  return Object.prototype.hasOwnProperty.call(suitability, value);
}

function surveyTitle(item: SurveyHistoryItem) {
  return `${item.waterBodyType[0]?.toUpperCase() ?? ''}${item.waterBodyType.slice(1)} survey`;
}

function displayDate(value: string) {
  return new Date(value).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'});
}

function confirmDeletion(onConfirm: () => void) {
  const title = 'Delete this survey?';
  const message = 'This removes the survey and its results from this phone. If it was backed up, ' +
    'the backup copy is deleted the next time the app connects. This can’t be undone.';
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {title, message, options: ['Delete survey', 'Keep survey'], destructiveButtonIndex: 0, cancelButtonIndex: 1},
      index => { if (index === 0) onConfirm(); },
    );
  } else {
    Alert.alert(title, message, [
      {text: 'Keep survey', style: 'cancel'},
      {text: 'Delete survey', style: 'destructive', onPress: onConfirm},
    ]);
  }
}

function HistorySkeleton() {
  const s = useStyles();
  return (
    <View style={s.skeleton} accessible accessibilityRole="progressbar" accessibilityLabel="Loading surveys">
      {[0, 1, 2, 3].map(i => <SkeletonBlock key={i} height={touch.primary} />)}
    </View>
  );
}

function Photo({ survey }: {survey: SurveyHistoryDetail}) {
  const s = useStyles();
  const [failed, setFailed] = useState(false);
  if (survey.photoStatus !== 'present' || !survey.photoUri || failed) {
    return (
      <View style={s.photoPlaceholder}>
        <Text variant="body" color="slate">
          {survey.photoStatus === 'not_backed_up'
            ? 'Photo not available — backups don’t include photos'
            : 'Photo not available on this phone'}
        </Text>
      </View>
    );
  }
  // Found by name under today's photo folder: iOS moves the app container on update.
  const uri = toUri(resolvePhotoPath(survey.photoUri));
  return <Image source={{uri}} accessibilityLabel="Survey photo" style={s.photo} onError={() => setFailed(true)} />;
}

function Notes({survey, source, onEditingChange}: {
  survey: SurveyHistoryDetail;
  source: SurveyHistorySource;
  onEditingChange: (editing: boolean) => void;
}) {
  const [saved, setSaved] = useState(survey.notes);
  const [draft, setDraftState] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setDraft(value: string | null) {
    setDraftState(value);
    onEditingChange(value !== null);
  }

  async function saveNotes() {
    if (draft === null || saving) return;
    if (Array.from(draft.trim()).length > 500) {
      setError('Use 500 characters or fewer.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      setSaved(await source.updateNotes(survey.id, draft));
      setDraft(null);
    } catch {
      setError('Couldn’t save notes. Nothing was lost.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <Text variant="headline" accessibilityRole="header">Notes</Text>
      {draft === null ? (
        <>
          <Text variant="body" color={saved ? undefined : 'slate'}>{saved || 'No notes saved.'}</Text>
          <Button label="Edit notes" variant="plain" fit onPress={() => setDraft(saved ?? '')} />
        </>
      ) : (
        <>
          <TextField label="Survey notes" value={draft} onChangeText={value => {
            setDraftState(value);
            setError(null);
          }} multiline editable={!saving} error={error} helper="Up to 500 characters" />
          <Button label="Save notes" busy={saving} onPress={saveNotes} />
          <Button label="Cancel edit" variant="plain" disabled={saving} onPress={() => {
            setDraft(null);
            setError(null);
          }} />
        </>
      )}
    </Card>
  );
}

function DeleteSurvey({onDelete}: {onDelete: () => Promise<void>}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);

  async function deleteSurvey() {
    if (deleting) return;
    setDeleting(true);
    setError(false);
    try {
      await onDelete();
    } catch {
      setError(true);
      setDeleting(false);
    }
  }

  return (
    <>
      {error ? <Banner tone="error" title="Couldn’t delete this survey." detail="Nothing was lost." /> : null}
      <Button label="Delete survey" variant="destructive" busy={deleting} busyLabel="Deleting…"
        onPress={() => confirmDeletion(deleteSurvey)} />
    </>
  );
}

function Condition({label, assumed}: {label: string; assumed: boolean}) {
  const s = useStyles();
  return (
    <View style={s.condition}>
      <Text variant="body" tabular>{label}</Text>
      {assumed ? <AssumedChip /> : null}
    </View>
  );
}

function Details({survey, source, onDeleted}: {
  survey: SurveyHistoryDetail;
  source: SurveyHistorySource;
  onDeleted: () => void;
}) {
  const s = useStyles();
  const [editingNotes, setEditingNotes] = useState(false);
  return (
    <>
      <Text variant="title2" accessibilityRole="header">{surveyTitle(survey)}</Text>
      <Text variant="callout" color="slate">{displayDate(survey.capturedAt)}</Text>
      <Card><Photo key={survey.id} survey={survey} /></Card>
      <Card>
        <Text variant="headline" accessibilityRole="header">Saved conditions</Text>
        <Text variant="body" tabular>{survey.latitude.toFixed(5)}, {survey.longitude.toFixed(5)}</Text>
        <Condition label={`Temperature ${survey.temperatureC} °C`} assumed={survey.temperatureSource === 'assumed'} />
        <Condition label={`Salinity ${survey.salinityPpt} ppt`} assumed={survey.salinitySource === 'assumed'} />
        <Text variant="body" tabular>
          Water colour FU {survey.fuClass} · Hue {survey.hueAngle}° · {illuminationLabels[survey.illumination] ?? survey.illumination}
        </Text>
        <Text variant="callout" color="slate">Optical model {survey.opticsModelVersion}</Text>
      </Card>
      <Card>
        <Text variant="headline" accessibilityRole="header">Saved recommendations</Text>
        <Text variant="callout" color="slate">Scoring model {survey.hsiModelVersion}</Text>
        {survey.results.map(result => {
          const cls = isSuitabilityClass(result.suitability) ? result.suitability : null;
          return (
            <View key={result.speciesId} style={s.result}>
              <Text variant="subhead" tabular style={s.rank}>{result.rank}</Text>
              {cls ? <SuitabilityGlyph cls={cls} size={24} /> : <View style={s.glyphLane} />}
              <View style={s.resultText}>
                <Text variant="headline">{result.name}</Text>
                <Text variant="callout" color="slate">
                  {cls ? suitability[cls].label : result.suitability}
                  {result.tied ? ' · Equally suitable' : ''}
                </Text>
                <Text variant="callout" color="slate" tabular>
                  Score {formatScore(result.score)} · Profile version {result.profileVersion}
                </Text>
              </View>
            </View>
          );
        })}
      </Card>
      <Notes key={survey.id} survey={survey} source={source} onEditingChange={setEditingNotes} />
      {editingNotes ? null : (
        <DeleteSurvey key={`delete-${survey.id}`} onDelete={async () => {
          await source.deleteSurvey(survey.id);
          onDeleted();
        }} />
      )}
    </>
  );
}

type Request =
  | { kind: 'list'; cursor?: SurveyHistoryCursor; /** Quiet reload: keep the shown list until it arrives. */ refresh?: true }
  | { kind: 'detail'; id: string };
const initialRequest: Request = {kind: 'list'};

export function SurveyHistoryScreen({ source, onStartAssessment, reloadToken = 0 }: {
  source: SurveyHistorySource;
  onStartAssessment?: () => void;
  /** Change it to reload what's shown, e.g. when the tab regains focus after a save. */
  reloadToken?: number;
}) {
  const s = useStyles();
  const [selection, setSelection] = useState({source, request: initialRequest});
  const request = selection.source === source ? selection.request : initialRequest;
  const [seenToken, setSeenToken] = useState(reloadToken);
  if (reloadToken !== seenToken) {
    setSeenToken(reloadToken);
    // A new request object reruns the load: the first page again, or the open survey.
    setSelection({source, request: request.kind === 'list' ? {kind: 'list', refresh: true} : {...request}});
  }
  const [items, setItems] = useState<SurveyHistoryItem[]>([]);
  const [next, setNext] = useState<SurveyHistoryCursor>();
  const [detail, setDetail] = useState<SurveyHistoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [loadedSource, setLoadedSource] = useState<SurveyHistorySource | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    async function load() {
      try {
        if (request.kind === 'detail') {
          const survey = await source.detail(request.id);
          if (active) setDetail(survey);
        } else {
          const page = await source.list(request.cursor);
          if (active) {
            setItems(current => request.cursor ? [...current, ...page.items] : page.items);
            setNext(page.next);
          }
        }
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) {
          setLoadedSource(source);
          setLoading(false);
        }
      }
    }
    load();
    return () => { active = false; };
  }, [request, source]);

  function open(nextRequest: Request) {
    setLoading(true);
    setSelection({source, request: nextRequest});
  }

  const showingDetail = request.kind === 'detail';
  // Loading another page keeps the surveys already shown in place.
  const appending = request.kind === 'list' && request.cursor !== undefined && loadedSource === source;
  const refreshing = request.kind === 'list' && request.refresh === true && items.length > 0;
  const blocking = loadedSource !== source || (loading && !appending && !refreshing);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">Survey history</Text>
        {showingDetail ? <Button label="Back to surveys" variant="plain" fit onPress={() => open({kind: 'list'})} /> : null}
        {blocking ? (
          <HistorySkeleton />
        ) : failed && !appending ? (
          <EmptyState
            title={showingDetail ? 'Couldn’t open this survey' : 'Couldn’t load surveys'}
            message="Your saved surveys are still on this phone."
            actionLabel={showingDetail ? 'Open survey' : 'Reload surveys'}
            onAction={() => open({...request})} />
        ) : showingDetail ? (
          detail ? <Details survey={detail} source={source} onDeleted={() => open({kind: 'list'})} />
            : <EmptyState title="Survey unavailable" message="This survey couldn’t be opened." />
        ) : items.length === 0 ? (
          <EmptyState onAction={onStartAssessment} />
        ) : (
          <>
            {items.map(item => (
              <Button key={item.id} label={`${surveyTitle(item)} · ${displayDate(item.capturedAt)}`}
                variant="secondary" onPress={() => open({kind: 'detail', id: item.id})} />
            ))}
            {failed ? (
              <Banner tone="error" title="Couldn’t load more surveys." detail="The surveys above are unchanged."
                action={{label: 'Load more surveys', onPress: () => open({...request})}} />
            ) : next ? (
              <Button label="Load more surveys" variant="plain" busy={loading} busyLabel="Loading…"
                onPress={() => open({kind: 'list', cursor: next})} />
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: {flex: 1, backgroundColor: theme.colors.bg},
  content: {padding: space.gutter, gap: space[12]},
  skeleton: {gap: space[12]},
  condition: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[8]},
  result: {flexDirection: 'row', alignItems: 'flex-start', gap: space[8]},
  rank: {width: lanes.rank},
  glyphLane: {width: lanes.glyph},
  resultText: {flex: 1, gap: space[4]},
  photo: {width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card},
  photoPlaceholder: {
    width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card, justifyContent: 'center',
    padding: space[16], backgroundColor: theme.colors.surface,
  },
}));
