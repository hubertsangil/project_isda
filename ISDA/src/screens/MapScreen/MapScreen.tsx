/**
 * MapScreen (#95, docs/screens 09 · Map, after docs/brand/inspo). The active
 * account's surveys as photo pins on an OpenFreeMap basemap: each pin is the
 * survey's photo with a pointed tip on the spot, fish bubbles for the suitable
 * species and the class glyph. Pins that would overlap at the current zoom
 * cluster into a photo stack with the number of surveys. Tapping a pin or a
 * stack zooms in just far enough that no pins overlap (a pin then opens its
 * preview sheet); a stack of surveys all at the very same spot fans out around
 * it instead.
 *
 * The area pill at the top frames All surveys or a saved area (the default one
 * when the Map opens), pins a default, and starts New area: frame the map and
 * save that area for offline use within the provider's limits. The filter card
 * above the tab bar narrows the pins by suitability, species and water body.
 *
 * The map never blocks anything else: when the basemap can't load (offline with
 * no saved area, provider down), pins stay on a plain ground with a banner,
 * and every survey's coordinates stay in History. Reloads surveys on focus, so a
 * save or delete shows at once; an account switch remounts the tabs.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Platform, Pressable, View, useWindowDimensions } from 'react-native';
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
import { Banner, Button, Icon, Material, PhotoPin, PhotoStack, Text } from '../../components';
import {
  camera,
  createStyles,
  elevation,
  hairline,
  haptics,
  motion,
  radius,
  shape,
  space,
  touch,
  useAnnouncement,
  useTheme,
  withTap,
} from '../../theme';
import { useAuthState } from '../../app/auth/AuthProvider';
import { getDatabase } from '../../services/database';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import { configureMapRequests, mapProvider, offlineTerms } from '../../services/map/mapProvider';
import { boundsOf, listSurveyMapPoints, type SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { areaName, covers, formatBytes, planRegion, type Bounds } from '../../services/map/offlineRegion';
import { getOfflineAreas, OfflineAreaError, type OfflineAreas, type SavedArea } from '../../services/map/offlineAreas';
import {
  ALL_SURVEYS,
  loadDefaultMapArea,
  resolveDefaultArea,
  saveDefaultMapArea,
} from '../../services/preferences/mapAreaPreference';
import { clusterLabel, mapLabel, markerClass, markerLabel } from './mapFormat';
import { NO_FILTERS, activeCount, filterPoints, setFilterSource, setMapFilters, shownLine, useMapFilters } from './mapFilters';
import { AreaMenu, AreaPill, areaLabel } from './AreaPicker';
import { MapFilterCard } from './MapFilterCard';
import { FannedPin } from './FannedPin';
import { fanMarkerOffset } from './fanGeometry';
import { MIN_PIN_ZOOM, MAX_ZOOM, clusterPoints, clusterZoom, fanOffsets, pinZoom, sameSpot, type Cluster } from './clusterPoints';
import { AboveTabBar } from '../../app/navigation/tabBar';

interface Props {
  onOpenPoint: (point: SurveyMapPoint) => void;
  onSavedAreas: () => void;
  /** Injected in tests; otherwise the signed-in account's surveys. */
  loadPoints?: () => Promise<SurveyMapPoint[]>;
  areas?: OfflineAreas;
  /** Injected in tests; otherwise the default stored on this phone. */
  loadDefaultArea?: () => Promise<string>;
  saveDefaultArea?: (id: string) => Promise<boolean>;
}

/** Philippines overview, before there's a survey to fit. */
const DEFAULT_CENTER: [number, number] = [121.0, 12.9];
const DEFAULT_ZOOM = 5;
/** Room for the top chrome and the tab bar when framing. */
const FRAME_PADDING = { top: 140, bottom: 200, left: 48, right: 48 };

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

const photoFor = (point: SurveyMapPoint) =>
  point.hasPhoto && point.photoUri ? toUri(resolvePhotoPath(point.photoUri)) : null;

export function MapScreen({
  onOpenPoint,
  onSavedAreas,
  loadPoints: injected,
  areas: injectedAreas,
  loadDefaultArea = loadDefaultMapArea,
  saveDefaultArea = saveDefaultMapArea,
}: Props): React.ReactElement {
  const s = useStyles();
  const { colors, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { isConnected } = useNetInfo();
  const offline = isConnected === false;
  const loadPoints = useMapPoints(injected);
  const areas = useMemo(() => injectedAreas ?? getOfflineAreas(), [injectedAreas]);
  const filters = useMapFilters();

  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const fitted = useRef(false);
  const request = useRef(0);
  const opening = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [points, setPoints] = useState<Points>({ status: 'loading' });
  const [saved, setSaved] = useState<SavedArea[] | null>(null);
  const [storedDefault, setStoredDefault] = useState<string | null>(null);
  const [currentArea, setCurrentArea] = useState<string>(ALL_SURVEYS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [framing, setFraming] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Bounds | null>(null);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [download, setDownload] = useState<Download>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const unwatch = useRef<(() => void) | null>(null);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  /** Surveys at one spot, spread around it after their stack was tapped. */
  const [fanned, setFanned] = useState<Cluster | null>(null);
  /** The fanned pins are flying back into their spot; the stack returns when they land. */
  const [folding, setFolding] = useState(false);
  /** The map data's credit, shown from the ⓘ control. */
  const [creditsOpen, setCreditsOpen] = useState(false);
  const foldTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Measured, so the compass sits under the controls and framing clears the filter card. */
  const [controlsHeight, setControlsHeight] = useState<number>(touch.segment);
  const [cardHeight, setCardHeight] = useState(0);
  /** Framing padding read by the camera helpers, kept clear of the filter card. */
  const framePadding = useRef(FRAME_PADDING);
  // Over the filter sheet when it's up (it already counts the tab bar), else over the tab bar.
  framePadding.current = { ...FRAME_PADDING, bottom: cardHeight > 0 ? cardHeight + space[48] : FRAME_PADDING.bottom };

  const list = useMemo(() => (points.status === 'ready' ? points.points : []), [points]);
  const visible = useMemo(() => filterPoints(list, filters), [list, filters]);
  // Fanned surveys draw as their spread-out pins, so they never also cluster.
  const clusters = useMemo(
    () => clusterPoints(fanned ? visible.filter(p => !fanned.members.some(m => m.id === p.id)) : visible, zoom),
    [visible, zoom, fanned],
  );

  /** Put the fan away at once (the camera is about to move, or the pins changed). */
  const closeFan = useCallback(() => {
    if (foldTimer.current) clearTimeout(foldTimer.current);
    foldTimer.current = null;
    setFolding(false);
    setFanned(null);
  }, []);
  /** Fly the fanned pins back into their spot, then show the stack again. */
  const foldFan = useCallback(() => {
    if (!fanned || foldTimer.current) return;
    setFolding(true);
    foldTimer.current = setTimeout(
      () => {
        foldTimer.current = null;
        setFolding(false);
        setFanned(null);
      },
      reduceMotion ? motion.crossfade.duration : motion.map.fold,
    );
  }, [fanned, reduceMotion]);
  useEffect(() => () => {
    if (foldTimer.current) clearTimeout(foldTimer.current);
  }, []);

  // A filter change redraws the clusters: put any fanned pins away.
  useEffect(() => closeFan(), [filters, closeFan]);
  useAnnouncement(fanned ? `${fanned.members.length} surveys spread out` : null);
  const filtering = activeCount(filters) > 0;
  const areaList = useMemo(() => saved ?? [], [saved]);
  const defaultArea = storedDefault == null ? ALL_SURVEYS : resolveDefaultArea(storedDefault, areaList.map(a => a.id));

  // Spoken when filters change what's on the map.
  useAnnouncement(filtering && points.status === 'ready' ? shownLine(visible.length, list.length) : null);

  const frameDuration = (animate: boolean) => (animate && !reduceMotion ? motion.map.frame : 0);

  const fitAll = useCallback(
    (pts: SurveyMapPoint[], animate: boolean) => {
      const b = boundsOf(pts);
      if (b) cameraRef.current?.fitBounds(b, { padding: framePadding.current, duration: animate && !reduceMotion ? motion.map.frame : 0 });
    },
    [reduceMotion],
  );

  const frameArea = useCallback(
    (id: string, animate: boolean) => {
      const area = areaList.find(a => a.id === id);
      if (area) cameraRef.current?.fitBounds(area.bounds, { padding: framePadding.current, duration: frameDuration(animate) });
      else fitAll(visible.length > 0 ? visible : list, animate);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [areaList, visible, list, fitAll, reduceMotion],
  );

  const refreshAreas = useCallback(() => {
    areas
      .list()
      .then(setSaved)
      .catch(() => setSaved(prev => prev ?? []));
  }, [areas]);

  const load = useCallback(() => {
    if (!loadPoints) return;
    const id = ++request.current;
    loadPoints()
      .then(pts => {
        if (id !== request.current) return;
        setPoints({ status: 'ready', points: pts });
        setFilterSource(pts);
      })
      .catch(error => {
        console.warn('Map: could not read surveys', error);
        if (id === request.current) setPoints(prev => (prev.status === 'ready' ? prev : { status: 'error' }));
      });
    refreshAreas();
  }, [loadPoints, refreshAreas]);

  // Read on every focus: the default can also be set in Saved areas.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadDefaultArea()
        .then(id => live && setStoredDefault(id))
        .catch(() => live && setStoredDefault(prev => prev ?? ALL_SURVEYS));
      return () => {
        live = false;
      };
    }, [loadDefaultArea]),
  );

  // The first framing waits for the surveys, the saved areas and the default,
  // then opens on the default area (or every survey).
  useEffect(() => {
    if (fitted.current || points.status !== 'ready' || saved === null || storedDefault === null) return;
    const id = resolveDefaultArea(storedDefault, saved.map(a => a.id));
    if (id === ALL_SURVEYS && list.length === 0) return;
    fitted.current = true;
    setCurrentArea(id);
    frameArea(id, false);
  }, [points.status, saved, storedDefault, list.length, frameArea]);

  useFocusEffect(
    useCallback(() => {
      configureMapRequests();
      load();
      // Back from a pin's preview: the pin is no longer the one in focus.
      setSelected(null);
    }, [load]),
  );

  useFocusEffect(
    useCallback(
      () => () => {
        unwatch.current?.();
        unwatch.current = null;
        if (opening.current) clearTimeout(opening.current);
        opening.current = null;
      },
      [],
    ),
  );

  // Android Back closes the area list or leaves New area before it leaves the tab.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (pickerOpen) {
          setPickerOpen(false);
          return true;
        }
        if (framing) {
          setFraming(false);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [pickerOpen, framing]),
  );

  // Plain ground for when the basemap can't load: pins still show where surveys are.
  const fallbackStyle = useMemo<StyleSpecification>(
    () => ({ version: 8, sources: {}, layers: [{ id: 'ground', type: 'background', paint: { 'background-color': colors.surface } }] }),
    [colors.surface],
  );

  const coveredHere = viewport != null && areaList.some(a => a.state === 'complete' && covers(a.bounds, viewport));

  /**
   * Fly in on the pin, just far enough that no other pin overlaps it (and at
   * least to street level), then open its preview below it. A fanned-out pin
   * is already apart from its neighbours, so it opens where it is.
   */
  const openPin = (point: SurveyMapPoint, inFan = false) => {
    if (opening.current) clearTimeout(opening.current);
    setPickerOpen(false);
    setSelected(point.id);
    if (inFan) {
      onOpenPoint(point);
      return;
    }
    closeFan();
    const view = {
      center: [point.longitude, point.latitude] as [number, number],
      zoom: pinZoom(point, visible, zoom),
      // Keeps the pin in the top half, clear of the preview sheet.
      padding: { top: insets.top, bottom: Math.round(height * 0.45), left: 0, right: 0 },
    };
    if (reduceMotion) {
      cameraRef.current?.jumpTo(view);
      onOpenPoint(point);
      return;
    }
    cameraRef.current?.flyTo({ ...view, duration: motion.map.pin });
    opening.current = setTimeout(() => {
      opening.current = null;
      onOpenPoint(point);
    }, motion.map.pin);
  };

  /**
   * A stack: zoom in just past the level where its pins stand apart, leaving
   * any taken at one spot as a smaller stack. When the whole stack is at one
   * spot, the map comes in close and fans it out around the spot instead.
   */
  const openCluster = (cluster: Cluster) => {
    if (opening.current) clearTimeout(opening.current);
    setPickerOpen(false);
    setSelected(null);
    closeFan();
    const together = sameSpot(cluster.members);
    const view = {
      center: cluster.center,
      zoom: together ? Math.min(Math.max(zoom, MIN_PIN_ZOOM), MAX_ZOOM) : clusterZoom(cluster, zoom),
      padding: framePadding.current,
    };
    if (reduceMotion) {
      cameraRef.current?.jumpTo(view);
      if (together) setFanned(cluster);
      return;
    }
    cameraRef.current?.flyTo({ ...view, duration: motion.map.pin });
    if (together) {
      opening.current = setTimeout(() => {
        opening.current = null;
        setFanned(cluster);
      }, motion.map.pin);
    }
  };

  const pickArea = (id: string) => {
    setCurrentArea(id);
    frameArea(id, true);
  };

  const setDefault = async (id: string) => {
    haptics.selection();
    setStoredDefault(id);
    if (!(await saveDefaultArea(id))) {
      Alert.alert('Couldn’t save the default area', 'It applies until Linaw restarts.');
    }
  };

  const onAreaUpdate = useCallback(
    (area: SavedArea) => {
      setDownload({ area });
      if (area.state === 'complete') {
        unwatch.current?.();
        unwatch.current = null;
        refreshAreas();
      }
    },
    [refreshAreas],
  );

  const startDownload = async (bounds: Bounds) => {
    const plan = planRegion(bounds);
    if (!plan.ok) return;
    setDownloadError(null);
    try {
      const area = await areas.download(plan, areaName(plan.bounds), onAreaUpdate);
      setCurrentArea(area.id);
      refreshAreas();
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
        {
          text: 'Save area',
          onPress: () => {
            setFraming(false);
            startDownload(plan.bounds);
          },
        },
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

  // The selected pin draws last, so it sits over its neighbours.
  const shownClusters = [...clusters].sort(
    (a, b) => Number(a.members[0].id === selected) - Number(b.members[0].id === selected),
  );
  const offsets = fanned ? fanOffsets(fanned.members.length) : [];

  const pinMarker = (point: SurveyMapPoint) => (
    <Marker
      key={point.id}
      id={point.id}
      lngLat={[point.longitude, point.latitude]}
      // The tip touches the spot where the survey was taken.
      anchor="bottom"
      onPress={withTap(() => openPin(point))}
    >
      {/* One tap handler (the Marker's), so a tap can't open the sheet twice. */}
      <PhotoPin
        photo={photoFor(point)}
        species={point.suitable.map(sp => sp.speciesId)}
        cls={markerClass(point)}
        selected={point.id === selected}
        accessibilityLabel={markerLabel(point)}
        accessibilityHint="Zooms in and shows the survey"
        onAccessibilityTap={() => openPin(point)}
      />
    </Marker>
  );

  /** A pin spread out from its stack: it sits on the ring and points back at the spot. */
  const fannedMarker = (point: SurveyMapPoint, index: number, offset: [number, number]) => (
    <Marker
      key={point.id}
      id={point.id}
      lngLat={[point.longitude, point.latitude]}
      anchor="center"
      offset={fanMarkerOffset(offset)}
      onPress={withTap(() => openPin(point, true))}
    >
      <FannedPin offset={offset} index={index} folding={folding} selected={point.id === selected}>
        <PhotoPin
          photo={photoFor(point)}
          species={point.suitable.map(sp => sp.speciesId)}
          cls={markerClass(point)}
          selected={point.id === selected}
          silhouette={false}
          accessibilityLabel={markerLabel(point)}
          accessibilityHint="Shows the survey"
          onAccessibilityTap={() => openPin(point, true)}
        />
      </FannedPin>
    </Marker>
  );

  const controlsHidden = pickerOpen || framing;
  // The filter sheet stays up unless saving an area takes the bottom.
  const showSheet = list.length > 0 && !download && !framing;
  useEffect(() => {
    if (!showSheet) setCardHeight(0);
  }, [showSheet]);
  const downloadBanner = downloadError ? (
    <Banner
      tone="error"
      title="Area not saved"
      detail={downloadError}
      action={{ label: 'Dismiss', onPress: () => setDownloadError(null) }}
    />
  ) : null;

  return (
    <View style={s.screen}>
      <Map
        ref={mapRef}
        testID="survey-map"
        // MapLibre gives its Android markers no size, so TalkBack can't reach the pins: say where the surveys are.
        accessibilityLabel={Platform.OS === 'android' ? mapLabel(visible.length) : undefined}
        style={s.map}
        mapStyle={basemapFailed ? fallbackStyle : mapProvider.styleUrl}
        // TextureView, not GLSurfaceView: a surface is torn down whenever another
        // screen covers the map, so coming back flashed an empty map.
        androidView="texture"
        attribution={false}
        logo={false}
        compass
        compassHiddenFacingNorth
        // Under the right-hand controls, clear of the area pill.
        compassPosition={{ top: insets.top + space[4] + controlsHeight + space[8], right: space[16] }}
        onDidFailLoadingMap={() => setBasemapFailed(true)}
        onPress={() => {
          foldFan();
          setPickerOpen(false);
          setCreditsOpen(false);
        }}
        onRegionDidChange={e => {
          const next = e.nativeEvent;
          setViewport(next.bounds);
          // Quarter steps, so clusters don't redraw on every tiny zoom.
          const stepped = Math.round(next.zoom * 4) / 4;
          setZoom(prev => (prev === stepped ? prev : stepped));
          // The person zoomed or panned away: fold the fan back into its stack.
          if (next.userInteraction) foldFan();
        }}
      >
        <Camera ref={cameraRef} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />
        {shownClusters.map(cluster =>
          cluster.single ? (
            pinMarker(cluster.members[0])
          ) : (
            <Marker
              key={cluster.key}
              id={cluster.key}
              lngLat={cluster.center}
              anchor="bottom"
              onPress={withTap(() => openCluster(cluster))}
            >
              <PhotoStack
                photos={cluster.members.map(photoFor)}
                count={cluster.members.length}
                accessibilityLabel={clusterLabel(cluster.members)}
                accessibilityHint={sameSpot(cluster.members) ? 'Spreads them out' : 'Zooms in to separate them'}
                onAccessibilityTap={() => openCluster(cluster)}
              />
            </Marker>
          ),
        )}
        {fanned ? fanned.members.map((point, i) => fannedMarker(point, i, offsets[i])) : null}
      </Map>

      {framing ? <FramingOverlay top={insets.top} /> : null}

      {pickerOpen ? (
        // Tapping anywhere outside the list closes it.
        <Pressable
          style={s.backdrop}
          onPress={() => setPickerOpen(false)}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : null}

      <View style={[s.top, { paddingTop: insets.top + space[4] }]} pointerEvents="box-none">
        {/* The pill sits centred between two equal side columns. */}
        <View style={s.topRow} pointerEvents="box-none">
          {/* Same width as the controls, so the pill stays centred. */}
          <View style={s.sideSlot} pointerEvents="none" />
          <View style={s.centre} pointerEvents="box-none">
            {framing ? (
              <Material kind="float" style={s.pill} accessibilityRole="text">
                <Text variant="headline">New area</Text>
              </Material>
            ) : (
              <AreaPill label={areaLabel(areaList, currentArea)} open={pickerOpen} onOpenChange={setPickerOpen} />
            )}
            {!pickerOpen && offline ? (
              <Material kind="float" style={s.statusChip} accessibilityRole="text">
                <Icon name="wifiOff" size={16} color="slate" strokeWidth={1.5} />
                <Text variant="subhead">{coveredHere ? 'Offline · saved map' : 'Offline · no saved map here'}</Text>
              </Material>
            ) : null}
          </View>
          <Material
            kind="float"
            style={[s.controls, controlsHidden ? s.hidden : null]}
            // Hidden, not removed, so the pill stays centred; Android would still take taps.
            pointerEvents={controlsHidden ? 'none' : 'auto'}
            accessibilityElementsHidden={controlsHidden}
            importantForAccessibility={controlsHidden ? 'no-hide-descendants' : 'auto'}
            testID="map-controls"
            onLayout={e => setControlsHeight(e.nativeEvent.layout.height)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Show all surveys"
              disabled={list.length === 0}
              onPress={withTap(() => {
                setCurrentArea(ALL_SURVEYS);
                fitAll(visible.length > 0 ? visible : list, true);
              })}
              style={({ pressed }) => [s.control, pressed ? s.pressed : null]}
            >
              <Icon name="location" size={22} color="accent" />
            </Pressable>
            <View style={s.controlDivider} />
            {/* The map data's credit, off the map until asked for (ODbL needs it reachable). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Map credits"
              accessibilityState={{ expanded: creditsOpen }}
              onPress={withTap(() => setCreditsOpen(open => !open))}
              style={({ pressed }) => [s.control, pressed ? s.pressed : null]}
            >
              <Icon name="info" size={22} color="slate" />
            </Pressable>
          </Material>
        </View>

        {creditsOpen && !pickerOpen && !framing ? (
          <Material kind="float" style={s.credits} accessibilityLiveRegion="polite" testID="map-credits">
            <Text variant="footnote" weight="600">
              Map data
            </Text>
            <Text variant="footnote" color="slate">
              {`${mapProvider.attribution}. Tiles from ${mapProvider.name}.`}
            </Text>
          </Material>
        ) : null}

        {pickerOpen ? (
          // Full width below the whole top row, so long names and many areas fit.
          <AreaMenu
            areas={areaList}
            current={currentArea}
            defaultId={defaultArea}
            maxHeight={Math.round(height * 0.6)}
            onClose={() => setPickerOpen(false)}
            onPick={pickArea}
            onSetDefault={setDefault}
            onNewArea={() => setFraming(true)}
            onManage={onSavedAreas}
            offline={offline}
          />
        ) : null}

        {basemapFailed ? (
          <Banner
            tone="warning"
            title="Map not available here"
            detail={
              offline
                ? 'This area isn’t saved for offline use. Your surveys and their coordinates are still in History.'
                : 'The map couldn’t load. Your surveys and their coordinates are still in History.'
            }
            action={{ label: 'Try again', onPress: () => setBasemapFailed(false) }}
          />
        ) : null}
        {points.status === 'error' ? (
          <Banner
            tone="error"
            title="Couldn’t load surveys"
            detail="Your saved surveys are still on this phone."
            action={{ label: 'Try again', onPress: load }}
          />
        ) : null}
        {points.status === 'ready' && list.length === 0 ? (
          <Material kind="float" style={s.note}>
            <Text variant="callout">Saved surveys appear here, where you took them.</Text>
          </Material>
        ) : null}
        {points.status === 'ready' && list.length > 0 && visible.length === 0 ? (
          <Material kind="float" style={s.note}>
            <Text variant="headline">No surveys match these filters</Text>
            <Button label="Clear filters" variant="plain" size="compact" fit onPress={() => setMapFilters(NO_FILTERS)} />
          </Material>
        ) : null}
      </View>

      {showSheet ? (
        <MapFilterCard
          points={list}
          shown={visible.length}
          onRestHeight={setCardHeight}
          above={downloadBanner}
        />
      ) : (
        <AboveTabBar style={s.bottom}>
          {downloadBanner}
          {download ? (
            <DownloadCard area={download.area} onCancel={cancelDownload} onDone={() => setDownload(null)} onManage={onSavedAreas} />
          ) : framing ? (
            <Material kind="float" style={s.framingBar}>
              <Text variant="callout" align="center">
                {offline
                  ? 'Connect to the internet to save an area.'
                  : 'Move and zoom the map until the frame holds the area you work in.'}
              </Text>
              <View style={s.actionRow}>
                <Button label="Cancel" variant="secondary" fit onPress={() => setFraming(false)} />
                <Button label="Save this area" icon="download" onPress={saveThisArea} disabled={offline} style={s.flex} />
              </View>
            </Material>
          ) : null}
        </AboveTabBar>
      )}
    </View>
  );
}

/** New area: a Lagoon frame over the map shows what "Save this area" will keep. */
function FramingOverlay({ top }: { top: number }) {
  const s = useStyles();
  return (
    <View style={[s.frameWrap, { paddingTop: top + FRAME_PADDING.top / 2 }]} pointerEvents="none">
      <View style={s.frame} accessible={false} importantForAccessibility="no-hide-descendants" />
    </View>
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
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: space[16], gap: space[12] },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space[8] },
  sideSlot: { width: touch.segment },
  centre: { flex: 1, alignItems: 'center', gap: space[8] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.primary,
    paddingHorizontal: space[16],
    borderRadius: radius.full,
    ...shape.continuous,
    ...elevation.floatControl,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.min,
    paddingHorizontal: space[12],
    borderRadius: radius.full,
    ...shape.continuous,
    ...elevation.floatControl,
  },
  controls: { borderRadius: radius.control, ...shape.continuous, overflow: 'hidden', ...elevation.floatControl },
  hidden: { opacity: 0 },
  control: { width: touch.segment, height: touch.segment, alignItems: 'center', justifyContent: 'center' },
  controlDivider: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  note: { gap: space[4], padding: space[12], borderRadius: radius.control, ...shape.continuous, ...elevation.floatControl },
  frameWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: space[32],
    paddingBottom: FRAME_PADDING.bottom,
  },
  frame: {
    flex: 1,
    borderWidth: camera.bracketStroke,
    borderColor: t.colors.accent,
    borderRadius: radius.card,
    ...shape.continuous,
  },
  bottom: { paddingHorizontal: space[16], gap: space[8] },
  credits: {
    alignSelf: 'flex-end',
    maxWidth: 280,
    gap: space[4],
    padding: space[12],
    borderRadius: radius.control,
    ...shape.continuous,
    ...elevation.floatControl,
  },
  framingBar: { gap: space[12], padding: space[12], borderRadius: radius.card, ...shape.continuous, ...elevation.sheet },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  downloadCard: { gap: space[8], padding: space[12], borderRadius: radius.card, ...shape.continuous, ...elevation.sheet },
  downloadHead: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  flex: { flex: 1 },
  track: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.surface, overflow: 'hidden' },
  fill: { height: space[8], borderRadius: radius.full, backgroundColor: t.colors.accent },
}));
