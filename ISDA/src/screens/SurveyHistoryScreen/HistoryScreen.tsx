/**
 * HistoryScreen (#93, docs/screens 08 · History).
 * The active account's saved surveys, newest first, 25 at a time. Two facts per
 * row: the saved result and where the record lives. No swipe-to-delete; deleting
 * is confirmed from Survey detail. Reloads whenever the tab regains focus, so a
 * new save or a delete shows at once; an account switch remounts the tabs.
 */

import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Banner, Button, EmptyState, Icon, RecordBadge, SkeletonBlock, SuitabilityGlyph, Text } from '../../components';
import { createStyles, hairline, radius, shape, space, touch } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveyHistoryCursor, SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';
import { formatCapturedAt, isSuitabilityClass, recordState, resultLine, waterBodyLabel } from './historyFormat';
import { useHistorySource } from './useHistorySource';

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
  const source = useHistorySource(injected);
  const [state, setState] = useState<State>({ status: 'loading' });
  const request = useRef(0);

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

  const header = (
    <View style={s.header}>
      <Text variant="largeTitle" accessibilityRole="header">
        History
      </Text>
      {state.status === 'ready' && state.items.length > 0 && !state.next ? (
        <Text variant="callout" color="slate" tabular>
          {state.items.length === 1 ? '1 survey' : `${state.items.length} surveys`}
        </Text>
      ) : null}
    </View>
  );

  if (state.status === 'loading') {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]} accessible accessibilityRole="progressbar" accessibilityLabel="Loading surveys">
        {header}
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={[s.row, s.separator]}>
            <SkeletonBlock width={touch.primary} height={touch.primary} shape="chip" />
            <View style={s.rowText}>
              <SkeletonBlock width="60%" height={22} shape="chip" />
              <SkeletonBlock width="40%" height={18} shape="chip" />
              <SkeletonBlock width="70%" height={18} shape="chip" />
            </View>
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
            icon="warning"
            title="Couldn’t load surveys"
            message="Your saved surveys are still on this phone."
            actionLabel="Reload surveys"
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
          <EmptyState icon="clock" onAction={onStartAssessment} />
        </View>
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
      <FlatList
        testID="history-list"
        data={state.items}
        keyExtractor={item => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => <HistoryRow item={item} onPress={() => onOpen(item.id)} />}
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
        contentContainerStyle={s.listContent}
      />
    </View>
  );
}

function HistoryRow({ item, onPress }: { item: SurveyHistoryItem; onPress: () => void }) {
  const s = useStyles();
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = item.photoStatus === 'present' && item.photoUri !== null && !photoFailed;
  const when = formatCapturedAt(item.capturedAt);
  const title = waterBodyLabel(item.waterBodyType);
  const result = resultLine(item);
  const cls = item.allUnsuitable ? 'unsuitable' : item.top?.suitability;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${when}${showPhoto ? '' : ', photo not available'}. ${result}.`}
      accessibilityHint="Opens the survey"
      onPress={onPress}
      style={({ pressed }) => [s.row, s.separator, pressed ? s.pressed : null]}
    >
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
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" weight="400" color="slate" tabular>
          {showPhoto ? when : `${when} · photo not available`}
        </Text>
        <View style={s.result}>
          {cls && isSuitabilityClass(cls) ? <SuitabilityGlyph cls={cls} size={24} /> : null}
          <Text variant="subhead" style={s.flex}>
            {result}
          </Text>
        </View>
        <RecordBadge state={recordState(item.syncState)} />
      </View>
      <Icon name="chevronRight" size={20} color="slate" />
    </Pressable>
  );
}

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  header: { paddingHorizontal: space.gutter, paddingBottom: space[8], gap: space[4] },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: space[16] },
  listContent: { paddingBottom: space[32] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    minHeight: touch.primary,
    paddingVertical: space[12],
    paddingHorizontal: space.gutter,
  },
  separator: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  thumb: {
    width: touch.primary,
    height: touch.primary,
    borderRadius: radius.chip,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: touch.primary, height: touch.primary },
  rowText: { flex: 1, gap: space[4] },
  result: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  flex: { flex: 1 },
  footer: { padding: space[16], alignItems: 'stretch' },
}));
