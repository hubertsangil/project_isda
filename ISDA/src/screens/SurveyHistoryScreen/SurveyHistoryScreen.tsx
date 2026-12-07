import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, EmptyState, Text, TextField } from '../../components';
import type {
  SurveyHistoryCursor, SurveyHistoryDetail, SurveyHistoryItem, SurveyHistorySource,
} from '../../services/surveyHistoryV2';
import { createStyles, radius, space } from '../../theme';

const classLabels: Record<string, string> = {
  highly: 'Highly suitable',
  moderately: 'Moderately suitable',
  marginally: 'Marginally suitable',
  unsuitable: 'Unsuitable',
};

function surveyTitle(item: SurveyHistoryItem) {
  return `${item.waterBodyType[0]?.toUpperCase() ?? ''}${item.waterBodyType.slice(1)} survey`;
}

function displayDate(value: string) {
  return new Date(value).toLocaleString();
}

function Photo({ survey }: {survey: SurveyHistoryDetail}) {
  const s = useStyles();
  const [failed, setFailed] = useState(false);
  if (survey.photoStatus !== 'present' || !survey.photoUri || failed) {
    return (
      <Text variant="body" color="slate">
        {survey.photoStatus === 'not_backed_up'
          ? 'Photo unavailable. Backups exclude photos.'
          : 'Photo missing from this phone.'}
      </Text>
    );
  }
  const uri = survey.photoUri.startsWith('/') ? `file://${survey.photoUri}` : survey.photoUri;
  return <Image source={{uri}} accessibilityLabel="Survey photo" style={s.photo} onError={() => setFailed(true)} />;
}

function Notes({survey, source}: {survey: SurveyHistoryDetail; source: SurveyHistorySource}) {
  const [saved, setSaved] = useState(survey.notes);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setError('Couldn’t save notes. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <Text variant="headline" accessibilityRole="header">Notes</Text>
      {draft === null ? (
        <>
          <Text variant="body">{saved || 'No notes saved.'}</Text>
          <Button label="Edit notes" variant="plain" fit onPress={() => setDraft(saved ?? '')} />
        </>
      ) : (
        <>
          <TextField label="Survey notes" value={draft} onChangeText={value => {
            setDraft(value);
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
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(false);

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setError(false);
    try {
      await onDelete();
    } catch {
      setError(true);
    } finally {
      setDeleting(false);
    }
  }

  return confirming ? (
    <Card>
      <Text variant="headline" accessibilityRole="header">Delete this survey?</Text>
      <Text variant="body">
        This removes the survey and its results from this phone. If the survey was backed up,
        the app will request deletion from cloud backup when it connects.
      </Text>
      {error ? <Text variant="body" accessibilityRole="alert">Couldn’t delete this survey. Try again.</Text> : null}
      <Button label="Confirm deletion" variant="destructive" busy={deleting} busyLabel="Deleting…" onPress={confirmDelete} />
      <Button label="Keep survey" variant="plain" disabled={deleting} onPress={() => {
        setConfirming(false);
        setError(false);
      }} />
    </Card>
  ) : <Button label="Delete survey" variant="destructive" onPress={() => setConfirming(true)} />;
}

function Details({survey, source, onDeleted}: {
  survey: SurveyHistoryDetail;
  source: SurveyHistorySource;
  onDeleted: () => void;
}) {
  const s = useStyles();
  return (
    <>
      <Text variant="title2" accessibilityRole="header">{surveyTitle(survey)}</Text>
      <Text variant="callout" color="slate">{displayDate(survey.capturedAt)}</Text>
      <Card><Photo key={survey.id} survey={survey} /></Card>
      <Card>
        <Text variant="headline" accessibilityRole="header">Saved conditions</Text>
        <Text variant="body">{survey.latitude.toFixed(5)}, {survey.longitude.toFixed(5)}</Text>
        <Text variant="body">Temperature {survey.temperatureC} °C ({survey.temperatureSource})</Text>
        <Text variant="body">Salinity {survey.salinityPpt} ppt ({survey.salinitySource})</Text>
        <Text variant="body">Water colour FU {survey.fuClass} · Hue {survey.hueAngle}° · {survey.illumination}</Text>
        <Text variant="callout" color="slate">Optical model {survey.opticsModelVersion}</Text>
      </Card>
      <Card>
        <Text variant="headline" accessibilityRole="header">Saved recommendations</Text>
        <Text variant="callout" color="slate">Scoring model {survey.hsiModelVersion}</Text>
        {survey.results.map(result => (
          <View key={result.speciesId} style={s.result}>
            <Text variant="headline">{result.rank}. {result.name} · {result.score.toFixed(2)}</Text>
            <Text variant="callout" color="slate">
              {classLabels[result.suitability] ?? result.suitability} · Profile version {result.profileVersion}
              {result.tied ? ' · Equally suitable' : ''}
            </Text>
          </View>
        ))}
      </Card>
      <Notes key={survey.id} survey={survey} source={source} />
      <DeleteSurvey key={`delete-${survey.id}`} onDelete={async () => {
        await source.deleteSurvey(survey.id);
        onDeleted();
      }} />
    </>
  );
}

type Request = { kind: 'list'; cursor?: SurveyHistoryCursor } | { kind: 'detail'; id: string };
const initialRequest: Request = {kind: 'list'};

export function SurveyHistoryScreen({ source }: {source: SurveyHistorySource}) {
  const s = useStyles();
  const [selection, setSelection] = useState({source, request: initialRequest});
  const request = selection.source === source ? selection.request : initialRequest;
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
  const isLoading = loading || loadedSource !== source;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">Survey history</Text>
        {showingDetail ? <Button label="Back to surveys" variant="plain" fit onPress={() => open({kind: 'list'})} /> : null}
        {isLoading ? (
          <ActivityIndicator accessibilityLabel="Loading surveys" />
        ) : failed ? (
          <EmptyState title="Couldn’t load surveys" message="Try opening your saved surveys again."
            actionLabel="Try again" onAction={() => open({...request})} />
        ) : showingDetail ? (
          detail ? <Details survey={detail} source={source} onDeleted={() => open({kind: 'list'})} />
            : <EmptyState title="Survey unavailable" message="This survey couldn’t be opened." />
        ) : items.length === 0 ? (
          <EmptyState title="No saved surveys" message="Completed assessments will appear here." />
        ) : (
          <>
            {items.map(item => (
              <Button key={item.id} label={`${surveyTitle(item)} · ${displayDate(item.capturedAt)}`}
                variant="secondary" onPress={() => open({kind: 'detail', id: item.id})} />
            ))}
            {next ? <Button label="Load more surveys" variant="plain" onPress={() => open({kind: 'list', cursor: next})} /> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: {flex: 1, backgroundColor: theme.colors.bg},
  content: {padding: space.gutter, gap: space[12]},
  result: {gap: space[4]},
  photo: {width: '100%', aspectRatio: 4 / 3, borderRadius: radius.card},
}));
