/**
 * MapScreen (#95, docs/screens 09 · Map). The active account's surveys as
 * glyph + colour markers on an OpenFreeMap basemap. A marker opens the preview
 * sheet; "Save this area" downloads the visible area for offline use within the
 * provider's limits.
 *
 * The map never blocks anything else: when the basemap can't load (offline with
 * no saved area, provider down), markers stay on a plain ground with a banner,
 * and every survey's coordinates stay in History. Reloads surveys on focus, so a
 * save or delete shows at once; an account switch remounts the tabs.
 */

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useNetInfo } from '@react-native-community/netinfo';
import {
  Camera,
  Map,
  Marker,
  type CameraRef,
  type MapRef,
  type StyleSpecification,
} from '@maplibre/maplibre-react-native';
import { Banner, Button, Icon, Material, SuitabilityGlyph, Text } from '../../components';
import { createStyles, elevation, hairline, radius, shape, space, suitability, touch, useTheme, withTap } from '../../theme';
import { useAuthState } from '../../app/auth/AuthProvider';
import { getDatabase } from '../../services/database';
import { configureMapRequests, mapProvider, offlineTerms } from '../../services/map/mapProvider';
import { boundsOf, listSurveyMapPoints, type SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { areaName, covers, formatBytes, planRegion, type Bounds } from '../../services/map/offlineRegion';
import { getOfflineAreas, OfflineAreaError, type OfflineAreas, type SavedArea } from '../../services/map/offlineAreas';
import { markerClass, markerLabel } from './mapFormat';
import { AboveTabBar } from '../../app/navigation/tabBar';

interface Props {
  onOpenPoint: (point: SurveyMapPoint) => void;
  onSavedAreas: () => void;
  /** Injected in tests; otherwise the signed-in account's surveys. */
  loadPoints?: () => Promise<SurveyMapPoint[]>;
  areas?: OfflineAreas;
}

/** Philippines overview, before there's a survey to fit. */
const DEFAULT_CENTER: [number, number] = [121.0, 12.9];
const DEFAULT_ZOOM = 5;

type Points = { status: 'loading' } | { status: 'error' } | { status: 'ready'; points: SurveyMapPoint[] };
type Download = { area: SavedArea } | null;

function useMapPoints(injected?: () => Promise<SurveyMapPoint[]>) {
  const auth = useAuthState();
  const ownerUid = auth.status === 'signedIn' ? auth.account.userId : null;
  return useMemo(
    () =>
      injected ??
      (ownerUid ? async () => listSurveyMapPoints(await getDatabase(), ownerUid) : null),
    [injected, ownerUid],
  );
}

export function MapScreen({ onOpenPoint, onSavedAreas, loadPoints: injected, areas: injectedAreas }: Props): React.ReactElement {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  const offline = isConnected === false;
  const loadPoints = useMapPoints(injected);
  const areas = useMemo(() => injectedAreas ?? getOfflineAreas(), [injectedAreas]);

  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const fitted = useRef(false);
  const request = useRef(0);

  const [points, setPoints] = useState<Points>({ status: 'loading' });
  const [saved, setSaved] = useState<SavedArea[]>([]);
  const [viewport, setViewport] = useState<Bounds | null>(null);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [download, setDownload] = useState<Download>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const unwatch = useRef<(() => void) | null>(null);

  const fitAll = useCallback((list: SurveyMapPoint[], animate: boolean) => {
    const b = boundsOf(list);
    if (b) cameraRef.current?.fitBounds(b, { padding: { top: 120, bottom: 200, left: 48, right: 48 }, duration: animate ? 300 : 0 });
  }, []);

  const load = useCallback(() => {
    if (!loadPoints) return;
    const id = ++request.current;
    loadPoints()
      .then(list => {
        if (id !== request.current) return;
        setPoints({ status: 'ready', points: list });
        if (!fitted.current && list.length > 0) {
          fitted.current = true;
          fitAll(list, false);
        }
      })
      .catch(error => {
        console.warn('Map: could not read surveys', error);
        if (id === request.current) setPoints(prev => (prev.status === 'ready' ? prev : { status: 'error' }));
      });
    areas.list().then(setSaved).catch(() => undefined);
  }, [loadPoints, areas, fitAll]);

  useFocusEffect(
    useCallback(() => {
      configureMapRequests();
      load();
    }, [load]),
  );

  useFocusEffect(
    useCallback(
      () => () => {
        unwatch.current?.();
        unwatch.current = null;
      },
      [],
    ),
  );

  // Plain ground for when the basemap can't load: markers still show where surveys are.
  const fallbackStyle = useMemo<StyleSpecification>(
    () => ({ version: 8, sources: {}, layers: [{ id: 'ground', type: 'background', paint: { 'background-color': colors.surface } }] }),
    [colors.surface],
  );

  const coveredHere = viewport != null && saved.some(a => a.state === 'complete' && covers(a.bounds, viewport));

  const onAreaUpdate = useCallback(
    (area: SavedArea) => {
      setDownload({ area });
      if (area.state === 'complete') {
        unwatch.current?.();
        unwatch.current = null;
        areas.list().then(setSaved).catch(() => undefined);
      }
    },
    [areas],
  );

  const startDownload = async (bounds: Bounds) => {
    const plan = planRegion(bounds);
    if (!plan.ok) return;
    setDownloadError(null);
    try {
      const area = await areas.download(plan, areaName(plan.bounds), onAreaUpdate);
      unwatch.current?.();
      unwatch.current = areas.watch(area.id, onAreaUpdate);
    } catch (error) {
      setDownload(null);
      setDownloadError(error instanceof OfflineAreaError ? error.message : 'Couldn’t start the download.');
    }
  };

  const saveThisArea = async () => {
    let bounds: Bounds | null = viewport;
    try {
      bounds = (await mapRef.current?.getBounds()) ?? bounds;
    } catch {
      // Keep the last known viewport.
    }
    const plan = bounds ? planRegion(bounds) : ({ ok: false, reason: 'invalid' } as const);
    if (!plan.ok) {
      Alert.alert(
        'Zoom in to save this area',
        plan.reason === 'tooLarge'
          ? `This view needs about ${formatBytes(plan.estimatedBytes)}. One saved area can be up to ${formatBytes(offlineTerms.maxBytes)}.`
          : 'Move the map to the area you work in, then save it.',
      );
      return;
    }
    Alert.alert(
      'Save this area for offline use?',
      `About ${formatBytes(plan.estimatedBytes)} on this phone. Map data ${mapProvider.attribution}, from ${mapProvider.name}. You can remove it in Settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save area', onPress: () => void startDownload(plan.bounds) },
      ],
    );
  };

  const cancelDownload = () => {
    const current = download?.area;
    unwatch.current?.();
    unwatch.current = null;
    setDownload(null);
    if (current) areas.remove(current.id).catch(error => console.warn('Map: could not cancel a download', error));
  };

  const list = points.status === 'ready' ? points.points : [];

  return (
    <View style={s.screen}>
      <Map
        ref={mapRef}
        testID="survey-map"
        style={s.map}
        mapStyle={basemapFailed ? fallbackStyle : mapProvider.styleUrl}
        // TextureView, not GLSurfaceView: a surface is torn down whenever another
        // screen covers the map, so coming back flashed an empty map.
        androidView="texture"
        attribution={false}
        logo={false}
        compass
        onDidFailLoadingMap={() => setBasemapFailed(true)}
        onRegionDidChange={e => setViewport(e.nativeEvent.bounds)}
      >
        <Camera ref={cameraRef} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />
        {list.map(point => (
          <Marker
            key={point.id}
            id={point.id}
            lngLat={[point.longitude, point.latitude]}
            anchor="center"
            onPress={withTap(() => onOpenPoint(point))}
          >
            {/* One tap handler (the Marker's), so a tap can't open the sheet twice. */}
            <View
              accessible
              accessibilityRole="button"
              accessibilityLabel={markerLabel(point)}
              accessibilityHint="Shows the survey"
              onAccessibilityTap={() => onOpenPoint(point)}
              style={s.marker}
            >
              <MarkerGlyph point={point} />
            </View>
          </Marker>
        ))}
      </Map>

      <View style={[s.top, { paddingTop: insets.top + space[4] }]} pointerEvents="box-none">
        <View style={s.topRow} pointerEvents="box-none">
          <View style={s.statusSlot} pointerEvents="box-none">
            {offline ? (
              <Material kind="float" style={s.pill} accessibilityRole="text">
                <Icon name="wifiOff" size={16} color="slate" strokeWidth={1.5} />
                <Text variant="subhead">{coveredHere ? 'Offline · saved map' : 'Offline · no saved map here'}</Text>
              </Material>
            ) : null}
          </View>
          <Material kind="float" style={s.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showLegend ? 'Hide legend' : 'Show legend'}
              onPress={withTap(() => setShowLegend(v => !v))}
              style={({ pressed }) => [s.control, s.controlDivider, pressed ? s.pressed : null]}
            >
              <Icon name="legend" size={22} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Show all surveys"
              disabled={list.length === 0}
              onPress={withTap(() => fitAll(list, true))}
              style={({ pressed }) => [s.control, pressed ? s.pressed : null]}
            >
              <Icon name="location" size={22} color="accent" />
            </Pressable>
          </Material>
        </View>

        {showLegend ? <Legend /> : null}

        {basemapFailed ? (
          <Banner
            tone="warning"
            title="Map not available here"
            detail={
              offline
                ? 'This area isn’t saved for offline use. Your surveys and their coordinates are still in History.'
                : 'The map couldn’t load. Your surveys and their coordinates are still in History.'
            }
            action={{ label: 'Load map again', onPress: () => setBasemapFailed(false) }}
          />
        ) : null}
        {points.status === 'error' ? (
          <Banner
            tone="error"
            title="Couldn’t load surveys"
            detail="Your saved surveys are still on this phone."
            action={{ label: 'Reload surveys', onPress: load }}
          />
        ) : null}
        {points.status === 'ready' && list.length === 0 ? (
          <Material kind="float" style={s.note}>
            <Text variant="callout">Saved surveys appear here, where you took them.</Text>
          </Material>
        ) : null}
      </View>

      <AboveTabBar style={s.bottom}>
        <View style={s.attribution} pointerEvents="none">
          <Text variant="footnote" color="slate">
            {mapProvider.attribution}
          </Text>
        </View>
        {downloadError ? (
          <Banner
            tone="error"
            title="Area not saved"
            detail={downloadError}
            action={{ label: 'Dismiss', onPress: () => setDownloadError(null) }}
          />
        ) : null}
        {download ? (
          <DownloadCard area={download.area} onCancel={cancelDownload} onDone={() => setDownload(null)} onManage={onSavedAreas} />
        ) : (
          <Material kind="float" style={[s.actions, offline ? s.actionsTall : null]}>
            <View style={s.actionRow}>
              <Button
                label="Save this area"
                icon="download"
                variant="secondary"
                size="compact"
                onPress={saveThisArea}
                disabled={offline}
                style={s.flex}
              />
              <Button label="Saved areas" variant="plain" size="compact" fit onPress={onSavedAreas} />
            </View>
            {offline ? (
              <Text variant="footnote" color="slate" align="center">
                Connect to the internet to save an area.
              </Text>
            ) : null}
          </Material>
        )}
      </AboveTabBar>
    </View>
  );
}

function MarkerGlyph({ point }: { point: SurveyMapPoint }) {
  const cls = markerClass(point);
  return cls ? <SuitabilityGlyph cls={cls} size={24} /> : <Icon name="info" size={22} color="slate" />;
}

function Legend() {
  const s = useStyles();
  return (
    <Material kind="float" style={s.legend} accessibilityLabel="Legend">
      {(Object.keys(suitability) as (keyof typeof suitability)[]).map(cls => (
        <View key={cls} style={s.legendRow}>
          <SuitabilityGlyph cls={cls} size={24} />
          <Text variant="subhead">{cls === 'unsuitable' ? 'Unsuitable · none suit' : suitability[cls].label}</Text>
        </View>
      ))}
      <Text variant="footnote" color="slate">
        Each marker shows the best match saved for that survey.
      </Text>
    </Material>
  );
}

function DownloadCard({
  area,
  onCancel,
  onDone,
  onManage,
}: {
  area: SavedArea;
  onCancel: () => void;
  onDone: () => void;
  onManage: () => void;
}) {
  const s = useStyles();
  const pct = Math.round(area.percentage);
  const title =
    area.state === 'complete'
      ? 'Area saved for offline use'
      : area.state === 'sizeLimit'
        ? 'Area too big for one download'
        : area.state === 'failed'
          ? 'Download stopped'
          : area.state === 'paused'
            ? 'Download paused'
            : 'Saving map area…';
  const detail =
    area.state === 'complete'
      ? `${formatBytes(area.bytes)} · ${area.name}`
      : area.state === 'sizeLimit'
        ? 'Remove it in Saved areas and save a smaller area.'
        : area.state === 'failed'
          ? 'Nothing else was affected. Resume it from Saved areas.'
          : `${pct}% · ${formatBytes(area.bytes)} of about ${formatBytes(area.estimatedBytes)}`;
  return (
    <Material kind="float" style={s.downloadCard} accessibilityLiveRegion="polite">
      <View style={s.downloadHead}>
        {area.state === 'complete' ? <Icon name="checkCircle" size={22} color="accent" /> : null}
        <View style={s.flex}>
          <Text variant="headline">{title}</Text>
          <Text variant="subhead" weight="400" color="slate" tabular>
            {detail}
          </Text>
        </View>
      </View>
      {area.state === 'downloading' || area.state === 'paused' ? (
        <View
          style={s.track}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Map download"
          accessibilityValue={{ min: 0, max: 100, now: pct }}
        >
          <View style={[s.fill, { width: `${pct}%` }]} />
        </View>
      ) : null}
      {area.state === 'complete' ? (
        <Button label="Done" variant="plain" onPress={onDone} />
      ) : area.state === 'downloading' ? (
        <Button label="Cancel download" variant="plain" onPress={onCancel} />
      ) : (
        <Button label="Saved areas" variant="plain" onPress={onManage} />
      )}
    </Material>
  );
}

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.surface },
  map: { flex: 1 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: space[16], gap: space[12] },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space[12] },
  statusSlot: { flex: 1, alignItems: 'flex-start' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.min - space[4],
    paddingHorizontal: space[12],
    borderRadius: radius.full,
    ...elevation.floatControl,
  },
  controls: { borderRadius: radius.control, ...shape.continuous, overflow: 'hidden', ...elevation.floatControl },
  control: { width: touch.segment, height: touch.segment, alignItems: 'center', justifyContent: 'center' },
  controlDivider: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  legend: { alignSelf: 'flex-end', gap: space[8], padding: space[12], borderRadius: radius.control, ...shape.continuous, ...elevation.floatControl },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  note: { padding: space[12], borderRadius: radius.control, ...shape.continuous, ...elevation.floatControl },
  marker: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.full,
    backgroundColor: t.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floatControl,
  },
  bottom: { paddingHorizontal: space[16], gap: space[8] },
  attribution: {
    alignSelf: 'flex-start',
    paddingHorizontal: space[8],
    borderRadius: radius.chip,
    backgroundColor: t.colors.bg,
  },
  actions: { gap: space[8], padding: space[8], borderRadius: radius.full, ...shape.continuous, ...elevation.floatControl },
  actionsTall: { borderRadius: radius.card, paddingBottom: space[12] },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  downloadCard: { gap: space[8], padding: space[12], borderRadius: radius.card, ...shape.continuous, ...elevation.sheet },
  downloadHead: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  flex: { flex: 1 },
  track: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.surface, overflow: 'hidden' },
  fill: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.accent },
}));
