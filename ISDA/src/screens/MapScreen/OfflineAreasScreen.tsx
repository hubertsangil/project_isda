/**
 * Saved areas (#95): the map areas kept on this phone for offline use. Each
 * shows its state and size; an unfinished download can be resumed or paused,
 * and any area removed after a confirmation. A finished area can be made the
 * Map's default: the Map opens framed on it. Removing an area frees map tiles
 * only: surveys and photos are in the app database and photo folder, untouched.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Banner, Button, Card, EmptyState, Icon, SkeletonBlock, Text } from '../../components';
import { createStyles, radius, space } from '../../theme';
import { mapProvider } from '../../services/map/mapProvider';
import { formatBytes } from '../../services/map/offlineRegion';
import { getOfflineAreas, OfflineAreaError, type OfflineAreas, type SavedArea } from '../../services/map/offlineAreas';
import {
  ALL_SURVEYS,
  loadDefaultMapArea,
  resolveDefaultArea,
  saveDefaultMapArea,
} from '../../services/preferences/mapAreaPreference';

interface Props {
  /** Injected in tests. */
  areas?: OfflineAreas;
  loadDefaultArea?: () => Promise<string>;
  saveDefaultArea?: (id: string) => Promise<boolean>;
}

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; areas: SavedArea[] };

export const REMOVE_AREA_MESSAGE =
  'The map of this area won’t be available offline. Your surveys and photos stay on this phone.';

function confirmRemove(name: string): Promise<boolean> {
  return new Promise(resolve => {
    const title = `Remove ${name}?`;
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title, message: REMOVE_AREA_MESSAGE, options: ['Remove area', 'Keep area'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
        index => resolve(index === 0),
      );
      return;
    }
    Alert.alert(
      title,
      REMOVE_AREA_MESSAGE,
      [
        { text: 'Keep area', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Remove area', style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

export function stateLine(area: SavedArea): string {
  switch (area.state) {
    case 'complete':
      return `Available offline · ${formatBytes(area.bytes)}`;
    case 'downloading':
      return `Downloading · ${Math.round(area.percentage)}% · ${formatBytes(area.bytes)}`;
    case 'paused':
      return `Paused · ${Math.round(area.percentage)}% · ${formatBytes(area.bytes)}`;
    case 'failed':
      return `Download stopped · ${Math.round(area.percentage)}%`;
    case 'sizeLimit':
      return 'Too big for one download · remove it and save a smaller area';
  }
}

export function OfflineAreasScreen({
  areas: injected,
  loadDefaultArea = loadDefaultMapArea,
  saveDefaultArea = saveDefaultMapArea,
}: Props): React.ReactElement {
  const s = useStyles();
  const [storedDefault, setStoredDefault] = useState<string>(ALL_SURVEYS);
  useEffect(() => {
    let live = true;
    loadDefaultArea()
      .then(id => live && setStoredDefault(id))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [loadDefaultArea]);
  const areas = useMemo(() => injected ?? getOfflineAreas(), [injected]);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [error, setError] = useState<string | null>(null);
  const makeDefault = async (id: string) => {
    setStoredDefault(id);
    if (!(await saveDefaultArea(id))) setError('Couldn’t save the default area. It applies until Linaw restarts.');
  };
  const defaultId = resolveDefaultArea(
    storedDefault,
    state.status === 'ready' ? state.areas.map(a => a.id) : [],
  );
  const [busy, setBusy] = useState<string | null>(null);
  const watchers = useRef(new Map<string, () => void>());

  const update = useCallback((area: SavedArea) => {
    setState(prev =>
      prev.status === 'ready' ? { ...prev, areas: prev.areas.map(a => (a.id === area.id ? area : a)) } : prev,
    );
  }, []);

  const load = useCallback(() => {
    areas
      .list()
      .then(list => {
        setState({ status: 'ready', areas: list });
        for (const area of list) {
          if (area.state !== 'complete' && !watchers.current.has(area.id)) {
            watchers.current.set(area.id, areas.watch(area.id, update));
          }
        }
      })
      .catch(e => {
        console.warn('Map: could not list saved areas', e);
        setState({ status: 'error' });
      });
  }, [areas, update]);

  useFocusEffect(load);

  useEffect(() => {
    const current = watchers.current;
    return () => current.forEach(stop => stop());
  }, []);

  const run = async (id: string, action: () => Promise<void>) => {
    setError(null);
    setBusy(id);
    try {
      await action();
    } catch (e) {
      setError(e instanceof OfflineAreaError ? e.message : 'Something went wrong. Your surveys are unchanged.');
    } finally {
      setBusy(null);
      load();
    }
  };

  const remove = async (area: SavedArea) => {
    if (!(await confirmRemove(area.name))) return;
    watchers.current.get(area.id)?.();
    watchers.current.delete(area.id);
    await run(area.id, () => areas.remove(area.id));
  };

  if (state.status === 'loading') {
    return (
      <View style={s.screen} accessible accessibilityRole="progressbar" accessibilityLabel="Loading saved areas">
        <View style={s.content}>
          <SkeletonBlock width="100%" height={120} shape="control" />
        </View>
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View style={[s.screen, s.center]}>
        <EmptyState
          picture="trouble"
          title="Couldn’t load saved areas"
          message="Your surveys are not affected."
          actionLabel="Try again"
          onAction={load}
        />
      </View>
    );
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {error ? <Banner tone="error" title="That didn’t work" detail={error} /> : null}
      {state.areas.length === 0 ? (
        <EmptyState
          picture="areas"
          title="No saved areas"
          message="On the Map, open the area list at the top and choose New area. It then works without internet."
        />
      ) : (
        state.areas.map(area => (
          <Card key={area.id} style={s.card}>
            {/* Name, state and whether it's the default read as one element. */}
            <View
              accessible
              accessibilityLabel={`${area.name}. ${stateLine(area)}.${defaultId === area.id ? ' Default map area.' : ''}`}
            >
              <Text variant="headline">{area.name}</Text>
              <Text variant="callout" color="slate" tabular>
                {stateLine(area)}
              </Text>
              {defaultId === area.id ? (
                <View style={s.defaultRow}>
                  <Icon name="star" size={18} color="accent" strokeWidth={2.2} />
                  <Text variant="callout" color="accent" weight="600">
                    Default map area
                  </Text>
                </View>
              ) : null}
            </View>
            {area.state === 'downloading' || area.state === 'paused' || area.state === 'failed' ? (
              <View
                style={s.track}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={`${area.name} download`}
                accessibilityValue={{ min: 0, max: 100, now: Math.round(area.percentage) }}
              >
                <View style={[s.fill, { width: `${Math.round(area.percentage)}%` }]} />
              </View>
            ) : null}
            <View style={s.actions}>
              {area.state === 'paused' || area.state === 'failed' ? (
                <Button
                  label="Resume download"
                  accessibilityLabel={busy === area.id ? `Resuming ${area.name}` : `Resume download, ${area.name}`}
                  variant="plain"
                  fit
                  busy={busy === area.id}
                  busyLabel="Resuming…"
                  onPress={() => run(area.id, () => areas.resume(area.id))}
                />
              ) : null}
              {area.state === 'downloading' ? (
                <Button
                  label="Pause download"
                  accessibilityLabel={`Pause download, ${area.name}`}
                  variant="plain"
                  fit
                  onPress={() => run(area.id, () => areas.pause(area.id))}
                />
              ) : null}
              {area.state === 'complete' && defaultId !== area.id ? (
                <Button
                  label="Set as default map"
                  accessibilityLabel={`Set as default map, ${area.name}`}
                  variant="plain"
                  fit
                  onPress={() => makeDefault(area.id)}
                />
              ) : null}
              <Button
                label="Remove area"
                accessibilityLabel={`Remove area, ${area.name}`}
                variant="destructive"
                fit
                onPress={() => remove(area)}
              />
            </View>
          </Card>
        ))
      )}
      <Text variant="footnote" color="slate">
        {`Removing an area frees map space only. Your surveys and photos stay on this phone. Places outside saved areas show no map offline. Map data ${mapProvider.attribution}, from ${mapProvider.name}.`}
      </Text>
    </ScrollView>
  );
}

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  center: { justifyContent: 'center', paddingHorizontal: space[16] },
  content: { padding: space.gutter, gap: space[16] },
  card: { gap: space[8] },
  defaultRow: { flexDirection: 'row', alignItems: 'center', gap: space[4], paddingTop: space[4] },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
  track: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.bg, overflow: 'hidden' },
  fill: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.accent },
}));
