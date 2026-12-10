/**
 * HistoryScreen (#93, docs/screens 08 · History).
 * The active account's saved surveys, newest first, 25 at a time. Two facts per
 * row: the saved result and where the record lives. No swipe-to-delete; deleting
 * is confirmed from Survey detail. Reloads whenever the tab regains focus, so a
 * new save or a delete shows at once; an account switch remounts the tabs.
 *
 * Select picks surveys to export as GeoJSON (#95, F-07): a privacy notice
 * (DATA_POLICY §7), then the file is written on the phone and offered to the
 * system share sheet. Exporting never changes or removes a survey.
 */

import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  Banner,
  Button,
  EmptyState,
  FishTile,
  Icon,
  Material,
  RecordBadge,
  SkeletonBlock,
  StatusBarScrim,
  SuitabilityGlyph,
  Text,
  PressableScale,
  recordLabel,
} from '../../components';
import { createStyles, elevation, inset, outline, radius, shape, space, touch, useAnnouncement, withTap } from '../../theme';
import { AboveTabBar, useTabScreenInsets } from '../../app/navigation/tabBar';
import { speciesIdOf } from '../SpeciesScreen/speciesInfo';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveyHistoryCursor, SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';
import { formatCapturedAt, isSuitabilityClass, recordState, resultLine, waterBodyLabel } from './historyFormat';
import { useHistorySource } from './useHistorySource';
import {
  EXPORT_DISCLOSURE,
  ExportError,
  exportMessages,
  shareSurveyExport,
  writeSurveyExport,
} from '../../services/export/exportSurveys';

interface Props {
  onOpen: (surveyId: string) => void;
  onStartAssessment: () => void;
  /** Injected in tests; otherwise the signed-in account's history. */
  source?: SurveyHistorySource;
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      items: SurveyHistoryItem[];
      next?: SurveyHistoryCursor;
      loadingMore: boolean;
      moreFailed: boolean;
    };

export function HistoryScreen({ onOpen, onStartAssessment, source: injected }: Props): React.ReactElement {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const tab = useTabScreenInsets();
  const source = useHistorySource(injected);
  const [state, setState] = useState<State>({ status: 'loading' });
  const request = useRef(0);
  /** null: not selecting. Otherwise the IDs picked for export. */
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProblem, setExportProblem] = useState<{ title: string; detail: string } | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  useAnnouncement(exportNote);

  const toggle = (id: string) =>
    setSelected(prev => {
      if (!prev) return prev;
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const startSelecting = () => {
    setExportProblem(null);
    setExportNote(null);
    setSelected(new Set());
  };

  const runExport = async (ids: string[]) => {
    if (!source) return;
    setExporting(true);
    setExportProblem(null);
    try {
      const file = await writeSurveyExport(source, ids);
      setSelected(null);
      setExportNote(`Saved ${file.name} on this phone. It holds survey records, not photos, so it isn’t a backup.`);
      try {
        await shareSurveyExport(file);
      } catch (error) {
        // The file is written; only the share sheet failed.
        console.warn('History: share failed', error);
        setExportProblem({ title: 'Couldn’t open sharing', detail: 'The file is still saved on this phone. Your surveys are unchanged.' });
      }
    } catch (error) {
      setExportProblem(error instanceof ExportError ? exportMessages[error.reason] : exportMessages.writeFailed);
    } finally {
      setExporting(false);
    }
  };

  const confirmExport = () => {
    const ids = selected ? [...selected] : [];
    if (ids.length === 0) {
      setExportProblem(exportMessages.empty);
      return;
    }
    Alert.alert(
      ids.length === 1 ? 'Export 1 survey?' : `Export ${ids.length} surveys?`,
      `${EXPORT_DISCLOSURE} GeoJSON is for maps and GIS tools; it isn’t a backup.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Export and share', onPress: () => void runExport(ids) },
      ],
    );
  };

  const loadFirst = useCallback(
    (showSkeleton: boolean) => {
      if (!source) return;
      const id = ++request.current;
      if (showSkeleton) setState({ status: 'loading' });
      source
        .list()
        .then(page => {
          if (id === request.current) {
            setState({ status: 'ready', items: page.items, next: page.next, loadingMore: false, moreFailed: false });
          }
        })
        .catch(error => {
          console.warn('History: could not read surveys', error);
          if (id === request.current) setState({ status: 'error' });
        });
    },
    [source],
  );

  useFocusEffect(
    useCallback(() => {
      // Quiet reload: the list already shown stays until the new one arrives.
      loadFirst(false);
    }, [loadFirst]),
  );

  const loadMore = () => {
    if (state.status !== 'ready' || !state.next || state.loadingMore || !source) return;
    const id = request.current;
    const cursor = state.next;
    setState({ ...state, loadingMore: true, moreFailed: false });
    source
      .list(cursor)
      .then(page => {
        if (id !== request.current) return;
        setState(prev =>
          prev.status === 'ready'
            ? { ...prev, items: [...prev.items, ...page.items], next: page.next, loadingMore: false }
            : prev,
        );
      })
      .catch(() => {
        if (id !== request.current) return;
        setState(prev => (prev.status === 'ready' ? { ...prev, loadingMore: false, moreFailed: true } : prev));
      });
  };

  const canSelect = state.status === 'ready' && state.items.length > 0;
  const header = (
    <View style={s.header}>
      <View style={s.titleRow}>
        <Text variant="largeTitle" accessibilityRole="header" style={s.flex}>
          History
        </Text>
        {canSelect ? (
          selected ? (
            <Button label="Cancel" variant="plain" fit onPress={() => setSelected(null)} disabled={exporting} />
          ) : (
            <Button label="Select" variant="plain" fit onPress={startSelecting} />
          )
        ) : null}
      </View>
      {selected ? (
        <View style={s.titleRow}>
          <Text variant="callout" color="slate" tabular style={s.flex}>
            {selected.size === 0 ? 'Select surveys to export' : selected.size === 1 ? '1 selected' : `${selected.size} selected`}
          </Text>
          {state.status === 'ready' ? (
            <Button
              label="Select all"
              variant="plain"
              fit
              onPress={() => setSelected(new Set(state.items.map(i => i.id)))}
            />
          ) : null}
        </View>
      ) : state.status === 'ready' && state.items.length > 0 && !state.next ? (
        <Text variant="callout" color="slate" tabular>
          {state.items.length === 1 ? '1 survey' : `${state.items.length} surveys`}
        </Text>
      ) : null}
      {exportProblem ? (
        <Banner
          tone="error"
          title={exportProblem.title}
          detail={exportProblem.detail}
          action={{ label: 'Dismiss', onPress: () => setExportProblem(null) }}
        />
      ) : null}
      {exportNote && !selected ? (
        <Text variant="subhead" weight="400" color="slate" accessibilityLiveRegion="polite">
          {exportNote}
        </Text>
      ) : null}
    </View>
  );

  if (state.status === 'loading') {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]} accessible accessibilityRole="progressbar" accessibilityLabel="Loading surveys">
        {header}
        {[0, 1, 2].map(i => (
          <View key={i} style={s.skeletonCard}>
            <SkeletonBlock height={THUMB + inset.card * 2 + space[24]} />
          </View>
        ))}
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
        {header}
        <View style={s.center}>
          <EmptyState
            picture="trouble"
            title="Couldn’t load surveys"
            message="Your saved surveys are still on this phone."
            actionLabel="Try again"
            onAction={() => loadFirst(true)}
          />
        </View>
      </View>
    );
  }

  if (state.items.length === 0) {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
        {header}
        <View style={s.center}>
          <EmptyState picture="checks" onAction={onStartAssessment} />
        </View>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <FlatList
        testID="history-list"
        {...tab.scroll}
        data={state.items}
        keyExtractor={item => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <HistoryRow
            item={item}
            selected={selected ? selected.has(item.id) : undefined}
            onPress={() => (selected ? toggle(item.id) : onOpen(item.id))}
          />
        )}
        extraData={selected}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          state.loadingMore ? (
            <View style={s.footer}>
              <ActivityIndicator accessibilityLabel="Loading more surveys" />
            </View>
          ) : state.moreFailed ? (
            <View style={s.footer}>
              <Banner
                tone="error"
                title="Couldn’t load more surveys."
                detail="The surveys above are unchanged."
                action={{ label: 'Load more surveys', onPress: loadMore }}
              />
            </View>
          ) : state.next ? (
            <View style={s.footer}>
              <Button variant="plain" label="Load more surveys" onPress={loadMore} />
            </View>
          ) : undefined
        }
        contentContainerStyle={[s.listContent, { paddingTop: tab.top, paddingBottom: tab.bottom + (selected ? EXPORT_BAR : 0) }]}
      />
      <StatusBarScrim />
      {selected ? (
        <AboveTabBar style={s.exportWrap}>
          <Material kind="float" style={s.exportBar}>
            <Button
              label="Export GeoJSON"
              icon="share"
              busy={exporting}
              busyLabel="Exporting…"
              onPress={confirmExport}
            />
          </Material>
        </AboveTabBar>
      ) : null}
    </View>
  );
}

function HistoryRow({ item, onPress, selected }: { item: SurveyHistoryItem; onPress: () => void; selected?: boolean }) {
  const s = useStyles();
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = item.photoStatus === 'present' && item.photoUri !== null && !photoFailed;
  const when = formatCapturedAt(item.capturedAt);
  const title = waterBodyLabel(item.waterBodyType);
  const result = resultLine(item);
  const record = recordState(item.syncState);
  const cls = item.allUnsuitable ? 'unsuitable' : item.top?.suitability;
  const fish = item.top && !item.allUnsuitable ? speciesIdOf(item.top) : null;
  return (
    <PressableScale
      scaleTo={0.98}
      accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      accessibilityLabel={`${title}, ${when}${showPhoto ? '' : ', photo not available'}. ${result}. ${recordLabel(record)}.`}
      accessibilityHint={selected === undefined ? 'Opens the survey' : 'Selects the survey for export'}
      onPress={withTap(onPress)}
      style={({ pressed }) => [s.card, selected ? s.cardSelected : null, pressed ? s.pressed : null]}
    >
      {selected !== undefined ? (
        <View style={[s.check, selected ? s.checkOn : null]}>
          {selected ? <Icon name="check" size={18} color="onAccent" strokeWidth={2.4} /> : null}
        </View>
      ) : null}
      <View style={s.thumb}>
        {showPhoto ? (
          // Found by name under today's photo folder: iOS moves the app container on update.
          <Image
            source={{ uri: toUri(resolvePhotoPath(item.photoUri!)) }}
            style={s.thumbImage}
            onError={() => setPhotoFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <Icon name="camera" size={22} color="slate" />
        )}
      </View>
      <View style={s.rowText}>
        <View style={s.titleLine}>
          <View style={s.flex}>
            <Text variant="headline">{title}</Text>
            <Text variant="subhead" weight="400" color="slate" tabular>
              {showPhoto ? when : `${when} · photo not available`}
            </Text>
          </View>
          {fish ? <FishTile species={fish} size={FISH} /> : null}
        </View>
        <View style={s.result}>
          {cls && isSuitabilityClass(cls) ? <SuitabilityGlyph cls={cls} size={24} /> : null}
          <Text variant="subhead" style={s.flex}>
            {result}
          </Text>
        </View>
        <RecordBadge state={record} />
      </View>
    </PressableScale>
  );
}

/** Photo thumbnail and best-match fish in a survey card. */
const THUMB = 64;
const FISH = 48;
/** Room the floating export bar takes under the list while selecting. */
const EXPORT_BAR = touch.primary + space[24];

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  header: { paddingHorizontal: space.gutter, paddingBottom: space[8], gap: space[4] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  check: {
    width: space[24],
    height: space[24],
    borderRadius: radius.full,
    borderWidth: outline,
    borderColor: t.colors.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: space[16] },
  listContent: { gap: space[12] },
  skeletonCard: { paddingHorizontal: space.gutter, paddingTop: space[12] },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: inset.rowCompact,
    marginHorizontal: space.gutter,
    padding: inset.card,
    borderRadius: radius.card,
    backgroundColor: t.colors.card,
    ...shape.continuous,
    ...(t.scheme === 'light' ? elevation.card : null),
  },
  cardSelected: { borderWidth: outline, borderColor: t.colors.accent },
  pressed: { backgroundColor: t.colors.pressed },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.thumb,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: THUMB, height: THUMB },
  rowText: { flex: 1, gap: space[8] },
  titleLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space[8] },
  result: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  flex: { flex: 1 },
  footer: { padding: space[16], alignItems: 'stretch' },
  exportWrap: { paddingHorizontal: space.gutter },
  exportBar: { padding: space[8], borderRadius: radius.full, ...shape.continuous, ...elevation.floatControl },
}));
