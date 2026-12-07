/**
 * HistoryScreen (#93, docs/screens 08 · History).
 * The active account's saved surveys, newest first, 50 at a time. Two facts per
 * row: the result and where the record lives. No swipe-to-delete; deleting is
 * confirmed from Survey detail. Reloads whenever the tab comes back into focus,
 * so a new save or a delete shows at once; an account switch remounts the tabs.
 */

import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Button, EmptyState, Icon, RecordBadge, SkeletonBlock, SuitabilityGlyph, Text } from '../../components';
import { createStyles, hairline, radius, shape, space, touch } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveySummary } from '../../services/surveyHistory';
import { useAuthState } from '../../app/auth/AuthProvider';
import { defaultHistoryApi, type HistoryApi } from './historyApi';
import { WATER_BODY_LABEL, formatCapturedAt, recordState, resultLine } from './historyFormat';

interface Props {
  onOpen: (surveyId: string) => void;
  onStart: () => void;
  api?: HistoryApi;
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: SurveySummary[]; hasMore: boolean; loadingMore: boolean; moreFailed: boolean };

export function HistoryScreen({ onOpen, onStart, api = defaultHistoryApi }: Props): React.ReactElement {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const auth = useAuthState();
  const ownerId = auth.status === 'signedIn' ? auth.account.userId : null;
  const [state, setState] = useState<State>({ status: 'loading' });
  const request = useRef(0);

  const loadFirst = useCallback(
    (showSkeleton: boolean) => {
      if (!ownerId) return;
      const id = ++request.current;
      if (showSkeleton) setState({ status: 'loading' });
      api
        .listPage(ownerId, 0)
        .then(page => {
          if (id === request.current) {
            setState({ status: 'ready', items: page.items, hasMore: page.hasMore, loadingMore: false, moreFailed: false });
          }
        })
        .catch(error => {
          console.warn('History: could not read surveys', error);
          if (id === request.current) setState({ status: 'error' });
        });
    },
    [api, ownerId],
  );

  useFocusEffect(
    useCallback(() => {
      loadFirst(false);
    }, [loadFirst]),
  );

  const loadMore = () => {
    if (state.status !== 'ready' || !state.hasMore || state.loadingMore || !ownerId) return;
    const id = request.current;
    setState({ ...state, loadingMore: true, moreFailed: false });
    api
      .listPage(ownerId, state.items.length)
      .then(page => {
        if (id !== request.current) return;
        setState(prev =>
          prev.status === 'ready'
            ? {
                ...prev,
                // Guard against a row arriving twice if a save moved the window.
                items: [...prev.items, ...page.items.filter(n => !prev.items.some(o => o.surveyId === n.surveyId))],
                hasMore: page.hasMore,
                loadingMore: false,
              }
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
      {state.status === 'ready' && state.items.length > 0 && !state.hasMore ? (
        <Text variant="callout" color="slate" tabular>
          {state.items.length === 1 ? '1 survey' : `${state.items.length} surveys`}
        </Text>
      ) : null}
    </View>
  );

  if (state.status === 'loading') {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]} testID="history-loading" accessibilityLabel="Loading your surveys">
        {header}
        <View>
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
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]} testID="history-error">
        {header}
        <View style={s.center}>
          <EmptyState
            icon="warning"
            title="Couldn’t load your surveys"
            message="Nothing was lost. Your surveys are still on this phone."
            actionLabel="Try again"
            onAction={() => loadFirst(true)}
          />
        </View>
      </View>
    );
  }

  if (state.items.length === 0) {
    return (
      <View style={[s.screen, { paddingTop: insets.top + space[8] }]} testID="history-empty">
        {header}
        <View style={s.center}>
          <EmptyState
            icon="clock"
            title="No assessments yet"
            message="Your first takes about 2 minutes."
            actionLabel="Start assessment"
            onAction={onStart}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top + space[8] }]}>
      <FlatList
        testID="history-list"
        data={state.items}
        keyExtractor={item => item.surveyId}
        ListHeaderComponent={header}
        renderItem={({ item }) => <HistoryRow item={item} onPress={() => onOpen(item.surveyId)} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          state.loadingMore ? (
            <View style={s.footer}>
              <ActivityIndicator accessibilityLabel="Loading more surveys" />
            </View>
          ) : state.moreFailed ? (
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

function HistoryRow({ item, onPress }: { item: SurveySummary; onPress: () => void }) {
  const s = useStyles();
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = item.photoStatus === 'present' && item.photoUri && !photoFailed;
  const when = formatCapturedAt(item.capturedAt);
  const title = WATER_BODY_LABEL[item.waterBodyType];
  const result = resultLine(item);
  const glyph = item.top ? (item.allUnsuitable ? 'unsuitable' : item.top.suitabilityClass) : null;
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
          {glyph ? <SuitabilityGlyph cls={glyph} size={24} /> : null}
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
  footer: { padding: space[16], alignItems: 'center' },
}));
