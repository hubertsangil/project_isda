/**
 * CaptureScreen - F-02: photo capture with GPS and a framing reticle (#90).
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 *
 * States: permission needed → camera → review (not saved yet).
 * In review the user picks the sky (sunny or overcast) and Continue hands the
 * photo to the assessment flow (#92), which analyses, scores and saves it.
 * GPS runs while framing; the shutter is never blocked by GPS, but Continue is,
 * until a precise (±20 m), fresh fix taken close to the shutter press is
 * pinned to the photo. The photo is kept while waiting (§7.1).
 *
 * Photo files: a new photo moves straight into captures/pending. Retake or
 * leaving the screen deletes it; once handed off, the assessment flow owns it
 * (it deletes it on rejection, retake or cancel, and commits it on save into
 * captures/photos with its metadata). See services/capture/photoStore.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutRectangle } from 'react-native';
import { callback as nitroCallback } from 'react-native-nitro-modules';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CommonResolutions,
  NativePreviewView,
  useCamera,
  useCameraDevice,
  useFrameOutput,
  usePhotoOutput,
  usePreviewOutput,
  type Frame,
  type PreviewView,
} from 'react-native-vision-camera';
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';
import { v4 as uuidv4 } from 'uuid';
import {
  ActionBar,
  Banner,
  Button,
  CameraHint,
  CameraIconButton,
  CameraIconSlot,
  Card,
  FieldGroup,
  GPS_TARGET_M,
  GpsChip,
  Icon,
  Material,
  PhoneScene,
  Reticle,
  SegmentedControl,
  Shutter,
  Text,
  type IconName,
  CapturedPhoto,
  ShutterFlash,
} from '../../components';
import { createStyles, fixedColors, haptics, hairline, inset, lanes, radius, shape, space, touch, useAnnouncement } from '../../theme';
import {
  captureWindowClosed,
  fixMatchesCapture,
  isPrecise,
  type GpsFix,
  type GpsState,
} from '../../services/capture/gpsFix';
import { useGpsFix } from '../../services/capture/useGpsFix';
import {
  canAsk,
  openSettings,
  useCameraAccess,
  type Access,
  type LocationAccess,
} from '../../services/capture/permissions';
import { type CaptureMetadata, type PreviewGeometry, type Rect } from '../../services/capture/captureMetadata';
import type { Illumination } from '../../services/opticalAnalysis';
import {
  checkFramingFrame,
  framingRegion,
  framingRegionFromFramePoints,
  framingRules,
  type FramingVerdict,
} from '../../services/liveFraming';
import { useFramingHint, type FramingProblem } from './useFramingHint';
import { adoptCapture, discardPending, toUri } from '../../services/capture/photoStore';
import { type CapturedPhotoHandoff } from '../../services/assessment/assessmentFlow';

interface Capture {
  /** Also the survey's id: generated once per photo, so a repeated save can't duplicate it. */
  surveyId: string;
  /** Shutter press, epoch ms. */
  shutterAt: number;
  /** The not-yet-saved file in captures/pending. */
  pendingPath: string;
  /** Set once the photo has moved into captures/photos (a retried save reuses it). */
  savedPath: string | null;
  photo: CaptureMetadata['photo'];
  geometry: PreviewGeometry;
  previewStream: PreviewGeometry['preview'] | undefined;
  /** The fix pinned to this photo. Null until a matching precise fix arrives. */
  fix: GpsFix | null;
}

type Phase = 'camera' | 'review' | 'saved';

/** What, if anything, stops Linaw from getting a precise location. */
type LocationProblem = 'permission' | 'approximate' | 'off' | 'slow' | null;

const SKY_OPTIONS: ReadonlyArray<{ value: Illumination; label: string }> = [
  { value: 'sunny', label: 'Sunny' },
  { value: 'overcast', label: 'Overcast' },
];

const NO_GEOMETRY: PreviewGeometry = { preview: { width: 0, height: 0 }, reticle: null };

function locationProblemOf(access: LocationAccess, gps: GpsState, slow: boolean): LocationProblem {
  if (access === 'approximate' || gps.approximate) return 'approximate';
  if (gps.status === 'denied' || access === 'blocked' || access === 'denied' || access === 'restricted') {
    return 'permission';
  }
  if (gps.status === 'unavailable') return 'off';
  if (slow) return 'slow';
  return null;
}

/** The ±m the chip shows. A stale fix never reads as "Location ready". */
function chipAccuracy(gps: GpsState): number | null {
  if (!gps.fix) return null;
  if (gps.status === 'ready') return gps.fix.accuracy;
  return isPrecise(gps.fix) ? null : gps.fix.accuracy;
}

interface Props {
  /** Shown as the Cancel button when the screen is presented as the assessment modal. */
  onCancel?: () => void;
  /** Opens the Photo tips sheet. */
  onPhotoTips?: () => void;
  /** Hands the photo, its precise GPS fix and the chosen sky to the assessment flow (#92). */
  onCaptured?: (capture: CapturedPhotoHandoff, illumination: Illumination) => void;
}

export const CaptureScreen = ({ onCancel, onPhotoTips, onCaptured }: Props): React.ReactElement => {
  const device = useCameraDevice('back');
  const camera = useCameraAccess();
  // The outputs belong to the live camera session (CapturePreview), never to this
  // screen: iOS exits if Retake re-attaches outputs from a previous session. They
  // arrive only once that session is running, which is what arms the shutter.
  const outputsRef = useRef<CameraOutputs | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const onOutputs = useCallback((outputs: CameraOutputs | null) => {
    outputsRef.current = outputs;
    setCameraReady(outputs !== null);
  }, []);
  // The live framing check is advisory: a phone that can't stream it next to the
  // preview and photo drops it for the rest of this screen (Retake included).
  const [liveFraming, setLiveFraming] = useState(true);
  const onFramesFailed = useCallback(() => setLiveFraming(false), []);

  /** Bumped at each shutter press: plays the viewfinder flash. */
  const [flash, setFlash] = useState(0);
  const [phase, setPhase] = useState<Phase>('camera');
  const [capture, setCapture] = useState<Capture | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // While a photo waits for its location, keep a clock to close the match window.
  const waiting = phase === 'review' && capture !== null && capture.fix === null;
  useEffect(() => {
    if (!waiting) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [waiting]);
  const windowClosed = waiting && capture !== null && captureWindowClosed(capture.shutterAt, now);

  // GPS runs while framing, and in review until a fix is pinned to the photo or the
  // photo's match window closes (then only a Retake, which restarts it, can save).
  const gpsWanted =
    camera.access === 'granted' && (phase === 'camera' || (phase === 'review' && !capture?.fix && !windowClosed));
  const { state: gps, access: locationAccess, retry: retryGps, slow: gpsSlow } = useGpsFix(gpsWanted);
  const problem = locationProblemOf(locationAccess, gps, gpsSlow);

  const gpsRef = useRef(gps);
  gpsRef.current = gps;
  const geometryRef = useRef<PreviewGeometry>(NO_GEOMETRY);
  const captureRef = useRef<Capture | null>(null);
  captureRef.current = capture;
  const handedOffRef = useRef(false);

  // Leaving the screen with an unsaved photo deletes it unless handed off to #92.
  useEffect(
    () => () => {
      const c = captureRef.current;
      if (c && !c.savedPath && !handedOffRef.current) discardPending(c.pendingPath);
    },
    [],
  );

  // In review, pin the first precise fix that matches the shutter press.
  const latestFix = gps.fix;
  useEffect(() => {
    if (!capture || capture.fix || !latestFix) return;
    if (fixMatchesCapture(latestFix, capture.shutterAt, Date.now())) {
      setCapture(c => (c && !c.fix ? { ...c, fix: latestFix } : c));
      haptics.light();
    }
  }, [capture, latestFix]);

  const takePhoto = useCallback(async () => {
    const outputs = outputsRef.current;
    if (capturing || !outputs) return;
    setCapturing(true);
    setCaptureFailed(false);
    setFlash(n => n + 1);
    const shutterAt = Date.now();
    // Snapshot the preview at the shutter press: a rotation or relayout during the
    // awaits below must not change the frame #91 crops from.
    const geometry = geometryRef.current;
    const previewStream = outputs.previewOutput.currentResolution;
    try {
      const file = await outputs.photoOutput.capturePhotoToFile({ flashMode: 'off', enableShutterSound: true }, {});
      const surveyId = uuidv4();
      const pendingPath = await adoptCapture(file.filePath, surveyId);
      const current = gpsRef.current.fix;
      setCapture({
        surveyId,
        shutterAt,
        pendingPath,
        savedPath: null,
        photo: { width: file.width, height: file.height, orientation: file.orientation, isMirrored: file.isMirrored },
        geometry,
        previewStream,
        fix: current && fixMatchesCapture(current, shutterAt, Date.now()) ? current : null,
      });
      setPhase('review');
      // The photo is safely on the phone: same frame as the review's photo landing.
      haptics.success();
    } catch (error) {
      console.error('Capture error:', error);
      setCaptureFailed(true);
    } finally {
      setCapturing(false);
    }
  }, [capturing]);

  const retake = useCallback(() => {
    if (capture && !capture.savedPath) discardPending(capture.pendingPath);
    setCapture(null);
    setPhase('camera');
  }, [capture]);

  const newSurvey = useCallback(() => {
    setCapture(null);
    setPhase('camera');
  }, []);

  const onGeometry = useCallback((g: PreviewGeometry) => {
    geometryRef.current = g;
  }, []);

  const continueToConditions = useCallback(
    (illumination: Illumination) => {
      if (!capture?.fix || !onCaptured || handedOffRef.current) return;
      handedOffRef.current = true;
      onCaptured(
        {
          surveyId: capture.surveyId,
          shutterAt: capture.shutterAt,
          pendingPath: capture.pendingPath,
          photo: capture.photo,
          geometry: capture.geometry,
          previewStream: capture.previewStream ?? null,
          fix: capture.fix,
        },
        illumination,
      );
    },
    [capture, onCaptured],
  );

  if (camera.access !== null && camera.access !== 'granted') {
    return (
      <PermissionNeeded
        access={camera.access}
        onContinue={() => (canAsk(camera.access ?? 'blocked') ? camera.request() : openSettings())}
        onCancel={onCancel}
      />
    );
  }

  if (phase === 'saved' && capture?.fix) {
    return <Saved capture={capture} fix={capture.fix} onNewSurvey={newSurvey} />;
  }

  if (phase === 'review' && capture) {
    return (
      <Review
        capture={capture}
        gps={gps}
        locationAccess={locationAccess}
        problem={problem}
        windowClosed={windowClosed}
        onRetake={retake}
        onKeepTrying={retryGps}
        onContinue={onCaptured ? continueToConditions : undefined}
      />
    );
  }

  return (
    <CameraView
      hasDevice={device !== undefined && camera.access === 'granted'}
      active={phase === 'camera'}
      ready={cameraReady}
      withFrames={liveFraming}
      onFramesFailed={onFramesFailed}
      onOutputs={onOutputs}
      gpsAccuracy={chipAccuracy(gps)}
      searchingSince={gps.searchStartedAt}
      problem={problem}
      framingActive={liveFraming && phase === 'camera' && cameraReady && !capturing}
      capturing={capturing}
      captureFailed={captureFailed}
      onShutter={takePhoto}
      flash={flash}
      onGeometry={onGeometry}
      onCancel={onCancel}
      onPhotoTips={onPhotoTips}
    />
  );
};

/* ---------------------------------------------------------------- camera */

const CAMERA_HINTS: Record<Exclude<LocationProblem, null>, string> = {
  permission: 'Linaw saves where each photo was taken. Turn on Precise location in Settings.',
  approximate: 'Linaw needs your precise location. Turn on Precise location for Linaw in Settings.',
  off: 'No location yet. Check that Location is on to save this survey.',
  slow: 'Still finding your location. Move away from trees and roofs. You can take the photo now.',
};

/** Live framing hints: advisory only, the shutter stays usable. The photo analysis has the last word. */
const FRAMING_HINTS: Record<FramingProblem, string> = {
  not_water: 'Point the camera at open water. Keep banks and sky out of the square.',
  glare: 'Too much glare. Put the sun behind you and tilt the phone down.',
  dark: 'Too dark to read the water colour. Move into clearer daylight.',
};

/** How often the preview is checked. Each check reads at most 64 small tiles. */
const FRAMING_INTERVAL_MS = 150;
/** The live sky setting isn't chosen until review; sunny is the photo analysis default. */
const LIVE_RULES = framingRules('sunny');

interface CameraOutputs {
  photoOutput: ReturnType<typeof usePhotoOutput>;
  previewOutput: ReturnType<typeof usePreviewOutput>;
}

/** The framing check only needs a few frames a second; dropped frames are expected. */
const ignoreDroppedFrame = () => {};

type Point = { x: number; y: number };

/** The framing square's corners, in the preview view's own points. */
function reticleCorners({ x, y, width, height }: NonNullable<PreviewGeometry['reticle']>): Point[] {
  return [
    { x, y },
    { x: x + width, y },
    { x, y: y + height },
    { x: x + width, y: y + height },
  ];
}

/**
 * Android maps the framing square through CameraX's own transforms (view → sensor
 * → frame buffer): there the preview and frame streams may be cropped differently,
 * and only those transforms know how. iOS streams both from the one active format,
 * so the cover mapping holds; there VisionCamera 5.2's frame transform also turns
 * its points by the frame's orientation while the preview's are in sensor space,
 * so the two don't compose.
 */
const MAP_THROUGH_CAMERA = Platform.OS === 'android';
const LOG_FRAMING_ERRORS = __DEV__;

/**
 * One camera session and its own outputs: each mount (first open, every Retake)
 * starts fresh. The session configures and starts natively and asynchronously, so
 * the outputs are handed up only while it is running (onStarted), and taken back
 * when it stops or unmounts: a quick tap after Retake can't reach an unready session.
 *
 * `withFrames` adds the advisory framing stream. A phone that can't run it next to
 * preview and photo fails before the session starts: `onFramesFailed` then asks for
 * a fresh session without it, so the user can still take the photo.
 */
function CapturePreview({
  active,
  withFrames,
  onFramesFailed,
  onOutputs,
  geometry,
  onVerdict,
}: {
  active: boolean;
  withFrames: boolean;
  onFramesFailed: () => void;
  onOutputs: (outputs: CameraOutputs | null) => void;
  geometry: PreviewGeometry;
  onVerdict: (verdict: FramingVerdict | null) => void;
}) {
  const photoOutput = usePhotoOutput({ quality: 1 });
  const previewOutput = usePreviewOutput();
  const [running, setRunning] = useState(false);
  const { preview, reticle } = geometry;

  // Android: the square's corners in sensor coordinates, from the preview view.
  // Recomputed when the square moves or the preview (re)starts; until then, no hint.
  const previewView = useRef<PreviewView | null>(null);
  const setPreviewView = useMemo(() => nitroCallback((view: PreviewView) => {
    previewView.current = view;
  }), []);
  const [previewStarted, setPreviewStarted] = useState(0);
  const onPreviewStarted = useMemo(() => nitroCallback(() => setPreviewStarted(n => n + 1)), []);
  const [cameraCorners, setCameraCorners] = useState<Point[] | null>(null);
  useEffect(() => {
    if (!MAP_THROUGH_CAMERA || !withFrames) return;
    const view = previewView.current;
    if (!view || !reticle || !running) {
      setCameraCorners(null);
      return;
    }
    try {
      setCameraCorners(reticleCorners(reticle).map(p => view.convertViewPointToCameraPoint(p)));
    } catch {
      // The preview isn't showing yet: onPreviewStarted runs this again.
      setCameraCorners(null);
    }
  }, [withFrames, reticle, running, previewStarted]);

  // iOS: the preview stream the cover mapping must match.
  const previewStream = running ? previewOutput.currentResolution ?? null : null;

  // Same session rule as the other outputs: created per mount, never re-attached.
  const lastCheck = useMemo(() => createSynchronizable(0), []);
  const reportedReadError = useRef(false);
  const reportReadError = useCallback((message: string) => {
    if (reportedReadError.current) return;
    reportedReadError.current = true;
    console.warn('Camera framing frame could not be read:', message);
  }, []);
  const onFrame = useCallback(
    (frame: Frame) => {
      'worklet';
      try {
        const now = Date.now();
        if (reticle === null || now - lastCheck.getDirty() < FRAMING_INTERVAL_MS) return;
        lastCheck.setBlocking(now);
        const size = { width: frame.width, height: frame.height };
        let region: Rect | null = null;
        if (MAP_THROUGH_CAMERA) {
          if (cameraCorners !== null) {
            const corners = cameraCorners.map(p => frame.convertCameraPointToFramePoint(p));
            region = framingRegionFromFramePoints(corners, size);
          }
        } else if (previewStream !== null) {
          region = framingRegion(preview, reticle, size, frame.orientation, previewStream);
        }
        // The square can't be placed in this frame: say nothing rather than judge other pixels.
        const verdict = region === null
          ? null
          : checkFramingFrame(frame, region, LIVE_RULES, MAP_THROUGH_CAMERA);
        scheduleOnRN(onVerdict, verdict);
      } catch (error) {
        if (LOG_FRAMING_ERRORS) scheduleOnRN(reportReadError, String(error));
        // Advisory only: a frame we can't read gives no hint, and clears an old one.
        scheduleOnRN(onVerdict, null);
      } finally {
        frame.dispose();
      }
    },
    [lastCheck, preview, reticle, cameraCorners, previewStream, onVerdict, reportReadError],
  );
  // Created on every mount so the hooks stay in order, but attached only `withFrames`.
  const frameOutput = useFrameOutput({
    // 4:3 like the preview and photo: the cover mapping on iOS needs the same shape.
    targetResolution: CommonResolutions.VGA_4_3,
    pixelFormat: 'rgb',
    dropFramesWhileBusy: true,
    onFrame,
    onFrameDropped: ignoreDroppedFrame,
  });
  const outputs = useMemo(
    () => (withFrames ? [previewOutput, photoOutput, frameOutput] : [previewOutput, photoOutput]),
    [withFrames, previewOutput, photoOutput, frameOutput],
  );

  // Any error before the session first starts is a configuration failure.
  const startedRef = useRef(false);
  const onStarted = useCallback(() => {
    startedRef.current = true;
    setRunning(true);
  }, []);
  const onStopped = useCallback(() => setRunning(false), []);
  const onError = useCallback(
    (error: Error) => {
      console.warn('Camera error:', error);
      if (withFrames && !startedRef.current) {
        console.warn('Camera: retrying without the live framing check.');
        onFramesFailed();
      }
    },
    [withFrames, onFramesFailed],
  );
  useCamera({
    device: 'back',
    isActive: active,
    outputs,
    orientationSource: 'interface',
    onError,
    onStarted,
    onStopped,
  });
  useEffect(() => {
    onOutputs(running ? { photoOutput, previewOutput } : null);
    return () => onOutputs(null);
  }, [running, photoOutput, previewOutput, onOutputs]);
  return (
    <NativePreviewView
      style={StyleSheet.absoluteFill}
      previewOutput={previewOutput}
      resizeMode="cover"
      hybridRef={setPreviewView}
      onPreviewStarted={onPreviewStarted}
    />
  );
}

function CameraView({
  hasDevice,
  active,
  ready,
  withFrames,
  onFramesFailed,
  onOutputs,
  gpsAccuracy,
  searchingSince,
  problem,
  framingActive,
  capturing,
  captureFailed,
  onShutter,
  flash,
  onGeometry,
  onCancel,
  onPhotoTips,
}: {
  hasDevice: boolean;
  active: boolean;
  ready: boolean;
  withFrames: boolean;
  onFramesFailed: () => void;
  onOutputs: (outputs: CameraOutputs | null) => void;
  gpsAccuracy: number | null;
  searchingSince: number;
  problem: LocationProblem;
  framingActive: boolean;
  capturing: boolean;
  captureFailed: boolean;
  onShutter: () => void;
  flash: number;
  onGeometry: (g: PreviewGeometry) => void;
  onCancel?: () => void;
  onPhotoTips?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const framing = useFramingHint(framingActive);
  // The live check reads the same geometry the photo is cropped with.
  const [geometry, setGeometry] = useState<PreviewGeometry>(NO_GEOMETRY);

  // Preview geometry, in the screen's own points: the preview fills the screen.
  const layout = useRef<{ screen?: LayoutRectangle; viewfinder?: LayoutRectangle; reticle?: LayoutRectangle }>({});
  const report = (key: 'screen' | 'viewfinder' | 'reticle', rect: LayoutRectangle) => {
    layout.current[key] = rect;
    const { screen, viewfinder, reticle } = layout.current;
    if (!screen) return;
    const next: PreviewGeometry = {
      preview: { width: screen.width, height: screen.height },
      reticle:
        viewfinder && reticle
          ? {
              x: viewfinder.x + reticle.x,
              y: viewfinder.y + reticle.y,
              width: reticle.width,
              height: reticle.height,
            }
          : null,
    };
    onGeometry(next);
    setGeometry(next);
  };

  // Only something to act on: the habits themselves are one tap away in Photo tips.
  // Framing comes before location: it's what matters while aiming, and GPS still
  // gates Continue in review.
  const hint = captureFailed
    ? 'The photo didn’t save. Tap the shutter to take it again.'
    : framing.problem
    ? FRAMING_HINTS[framing.problem]
    : problem
    ? CAMERA_HINTS[problem]
    : null;

  return (
    <View style={cameraStyles.screen} onLayout={e => report('screen', e.nativeEvent.layout)}>
      {hasDevice ? (
        // A new key on fallback: a fresh session with fresh outputs, never ones re-attached from the failed one.
        <CapturePreview
          key={withFrames ? 'framed' : 'plain'}
          active={active}
          withFrames={withFrames}
          onFramesFailed={onFramesFailed}
          onOutputs={onOutputs}
          geometry={geometry}
          onVerdict={framing.onVerdict}
        />
      ) : null}

      <View style={[cameraStyles.top, { paddingTop: insets.top + space[4] }]}>
        {onCancel ? (
          <CameraIconButton icon="close" accessibilityLabel="Cancel" onPress={onCancel} />
        ) : (
          <CameraIconSlot />
        )}
        <View style={cameraStyles.chip}>
          <GpsChip
            on="dark"
            accuracy={gpsAccuracy}
            searchingSince={searchingSince}
            helper={`Need ±${GPS_TARGET_M} m to save · keep framing`}
          />
        </View>
        <CameraIconSlot />
      </View>

      <View style={cameraStyles.viewfinder} onLayout={e => report('viewfinder', e.nativeEvent.layout)}>
        {hasDevice ? (
          <View onLayout={e => report('reticle', e.nativeEvent.layout)}>
            <Reticle />
          </View>
        ) : (
          <Text variant="body" weight="500" tint={fixedColors.white}>
            Starting camera…
          </Text>
        )}
        {/* Overlaid, not stacked: a hint must never move the reticle the photo is cropped from. */}
        {hint ? (
          <View style={cameraStyles.hint} pointerEvents="box-none">
            <CameraHint icon="warning">{hint}</CameraHint>
          </View>
        ) : null}
      </View>


      <Material kind="dark" style={[cameraStyles.bottom, { paddingBottom: Math.max(insets.bottom, space[16]) }]}>
        <View style={cameraStyles.side}>
          {onPhotoTips ? (
            // A round control with a short caption, centred in its own column, clear of the shutter.
            <View style={cameraStyles.sideControl}>
              <CameraIconButton icon="info" accessibilityLabel="Photo tips" onPress={onPhotoTips} />
              <Text variant="footnote" weight="600" tint={fixedColors.white} accessibilityElementsHidden importantForAccessibility="no">
                Tips
              </Text>
            </View>
          ) : null}
        </View>
        <Shutter busy={capturing || !hasDevice || !ready} onPress={onShutter} />
        <View style={cameraStyles.side} />
      </Material>
      <ShutterFlash trigger={flash} />
    </View>
  );
}

const cameraStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: fixedColors.black },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[12],
    paddingHorizontal: space[16],
  },
  chip: { flex: 1 },
  viewfinder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hint: { position: 'absolute', left: space[24], right: space[24], bottom: space.gutter, alignItems: 'center' },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: space[16],
    paddingHorizontal: space.gutter,
  },
  side: { flex: 1, alignItems: 'center' },
  sideControl: { alignItems: 'center', gap: space[4] },
});

/* ------------------------------------------------------- permission state */

function PermissionNeeded({
  access,
  onContinue,
  onCancel,
}: {
  access: Access;
  onContinue: () => void;
  onCancel?: () => void;
}) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ask = canAsk(access);
  const notice =
    access === 'blocked'
      ? 'Camera access is off. Turn it on for Linaw in Settings.'
      : access === 'restricted'
        ? 'The camera is restricted on this phone, for example by Screen Time or a work profile. Ask whoever manages the phone to allow it.'
        : null;
  // Why the camera won't open is spoken, not only shown (VoiceOver skips live regions).
  useAnnouncement(notice);
  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.primer, { paddingTop: insets.top + space[16] }]}>
        <View style={s.primerArt}>
          <PhoneScene width={width - space.gutter * 2} height={PRIMER_ART} />
        </View>
        <Text variant="title1" accessibilityRole="header">
          Linaw needs the camera
        </Text>
        <View style={s.facts}>
          <PrimerFact icon="camera">
            To check your water, Linaw needs the camera. Only the photo you take is used, and it stays on this phone.
          </PrimerFact>
          <PrimerFact icon="location">
            Linaw also asks for your precise location, so each result is saved with the pond it belongs to.
          </PrimerFact>
        </View>
        {notice ? (
          <View style={s.notice} accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Icon name="warning" size={20} color="warningFg" strokeWidth={2} />
            <Text variant="callout" color="warningFg" style={s.rowText}>
              {notice}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <ActionBar
        secondary={onCancel ? <Button label="Not now" variant="secondary" fit onPress={onCancel} /> : undefined}
        primary={<Button label={ask ? 'Continue' : 'Open Settings'} onPress={onContinue} />}
      />
    </View>
  );
}

/** One reason on the camera primer: an icon in a soft Lagoon well, then the sentence. */
function PrimerFact({ icon, children }: { icon: IconName; children: string }) {
  const s = useStyles();
  return (
    <View style={s.fact}>
      <View style={s.factWell}>
        <Icon name={icon} size={22} color="accent" strokeWidth={2} />
      </View>
      <Text variant="body" style={s.rowText}>
        {children}
      </Text>
    </View>
  );
}

/* ----------------------------------------------------------- review state */

function reviewBanner({
  problem,
  locationAccess,
  windowClosed,
  located,
  onKeepTrying,
}: {
  problem: LocationProblem;
  locationAccess: LocationAccess;
  windowClosed: boolean;
  located: boolean;
  onKeepTrying: () => void;
}): React.ComponentProps<typeof Banner> {
  if (windowClosed) {
    return {
      tone: 'warning',
      title: 'Retake the photo to save it',
      detail: 'Your location wasn’t found within a minute of the photo, so it might not match where you took it.',
    };
  }
  if (problem === 'permission' || problem === 'approximate') {
    return {
      tone: 'warning',
      title: 'Turn on precise location to save',
      detail: 'Linaw saves where each photo was taken so results match the right pond. Your photo is kept.',
      action:
        problem === 'permission' && canAsk(locationAccess)
          ? { label: 'Allow location', onPress: onKeepTrying }
          : { label: 'Open Settings', onPress: openSettings },
    };
  }
  if (problem === 'off') {
    return {
      tone: 'warning',
      title: 'No location yet',
      detail: 'Check that Location is on, then keep trying. Your photo is kept.',
      action: { label: 'Keep trying', onPress: onKeepTrying },
    };
  }
  if (problem === 'slow') {
    // The search keeps running on its own, so there is nothing to tap.
    return {
      tone: 'warning',
      title: 'Still finding your location',
      detail: 'Move away from trees and roofs. Your photo is kept.',
    };
  }
  if (located) {
    return {
      tone: 'warning',
      title: 'Not saved yet',
      detail: 'Check the sky, then continue to the water conditions.',
    };
  }
  return { tone: 'warning', title: 'Not saved yet' };
}

function Review({
  capture,
  gps,
  locationAccess,
  problem,
  windowClosed,
  onRetake,
  onKeepTrying,
  onContinue,
}: {
  capture: Capture;
  gps: GpsState;
  locationAccess: LocationAccess;
  problem: LocationProblem;
  windowClosed: boolean;
  onRetake: () => void;
  onKeepTrying: () => void;
  onContinue?: (illumination: Illumination) => void;
}) {
  const s = useStyles();
  const fix = capture.fix;
  const banner = reviewBanner({ problem, locationAccess, windowClosed, located: fix !== null, onKeepTrying });
  const searchingFix = gps.fix;
  const [sky, setSky] = useState<Illumination>('sunny');

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">
          Your photo
        </Text>

        <Banner {...banner} />

        <CapturedPhoto
          uri={toUri(capture.savedPath ?? capture.pendingPath)}
          style={s.photo}
          accessibilityLabel="The water photo you just took"
        />

        {fix || windowClosed ? null : <GpsChip accuracy={chipAccuracy(gps)} searchingSince={gps.searchStartedAt} />}

        <Card padding="list">
          <SummaryRow
            icon="location"
            title={fix ? formatCoords(fix) : 'Finding location…'}
            detail={
              fix
                ? `±${Math.round(fix.accuracy)} m`
                : searchingFix
                ? `±${Math.round(searchingFix.accuracy)} m · need ±${GPS_TARGET_M} m`
                : undefined
            }
            selectable={fix !== null}
          />
          <SummaryRow icon="clock" title={formatTime(capture.shutterAt)} detail="Photo taken" last />
        </Card>
        {onContinue ? (
          <FieldGroup
            label="Sky"
            required
            tight
            helper="Sunny includes scattered cloud. Choose Overcast only when cloud covers most of the sky."
          >
            <SegmentedControl
              options={SKY_OPTIONS}
              value={sky}
              onChange={setSky}
              accessibilityLabel="Sky when the photo was taken"
            />
          </FieldGroup>
        ) : null}
      </ScrollView>

      <ActionBar
        secondary={<Button label="Retake" variant="secondary" fit onPress={onRetake} />}
        primary={
          onContinue ? (
            <Button
              label="Continue"
              disabled={!fix}
              onPress={() => {
                if (fix) onContinue(sky);
              }}
            />
          ) : (
            <Button label="Save survey" disabled />
          )
        }
      />
    </View>
  );
}

/* ------------------------------------------------------------ saved state */

function Saved({ capture, fix, onNewSurvey }: { capture: Capture; fix: GpsFix; onNewSurvey: () => void }) {
  const s = useStyles();
  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.confirmation}>
          <View style={s.savedMark} accessible accessibilityLabel="Saved">
            <Icon name="check" size={34} color="onAccent" strokeWidth={3.4} />
          </View>
          <Text variant="largeTitle" accessibilityRole="header">
            Saved on this phone
          </Text>
          <Text variant="body" color="slate">
            Find it later in History or on the Map.
          </Text>
        </View>
        <Card padding="list">
          <SummaryRow icon="location" title={formatCoords(fix)} detail={`±${Math.round(fix.accuracy)} m`} selectable />
          <SummaryRow icon="clock" title={formatTime(capture.shutterAt)} detail="Photo taken" last />
        </Card>
      </ScrollView>
      <ActionBar primary={<Button label="New survey" onPress={onNewSurvey} />} />
    </View>
  );
}

/* --------------------------------------------------------------- helpers */

function SummaryRow({
  icon,
  title,
  detail,
  selectable,
  last,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  selectable?: boolean;
  last?: boolean;
}) {
  const s = useStyles();
  return (
    <View style={[s.row, last ? null : s.rowDivider]}>
      <View style={s.rowIcon}>
        <Icon name={icon} size={22} />
      </View>
      <View style={s.rowText}>
        <Text variant="headline" tabular selectable={selectable}>
          {title}
        </Text>
        {detail ? (
          <Text variant="subhead" weight="400" color="slate" tabular>
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const formatCoords = (g: GpsFix) => `${g.latitude.toFixed(5)}, ${g.longitude.toFixed(5)}`;

const formatTime = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const SAVED_MARK = 72;
/** Height of the brand picture on the camera primer. */
const PRIMER_ART = 196;
/** Same well as the range cards on a fish's page. */
const FACT_WELL = 40;

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: {
    paddingHorizontal: space.gutter,
    paddingTop: space[64],
    paddingBottom: space[24],
    gap: space[24],
  },
  primer: { paddingHorizontal: space.gutter, paddingBottom: space[24], gap: space[24] },
  primerArt: {
    height: PRIMER_ART,
    borderRadius: radius.hero,
    backgroundColor: t.colors.brand,
    overflow: 'hidden',
    ...shape.continuous,
  },
  facts: { gap: space[16] },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: inset.rowCompact },
  factWell: {
    width: FACT_WELL,
    height: FACT_WELL,
    borderRadius: radius.full,
    backgroundColor: t.colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[12],
    padding: space[16],
    borderRadius: radius.control,
    backgroundColor: t.colors.warningBg,
    ...shape.continuous,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.card,
    backgroundColor: t.colors.surface,
  },
  confirmation: { gap: space[12], paddingTop: space[24] },
  savedMark: {
    width: SAVED_MARK,
    height: SAVED_MARK,
    borderRadius: radius.full,
    backgroundColor: t.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[12], paddingVertical: space[12], minHeight: touch.primary },
  rowDivider: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  rowIcon: { width: lanes.glyph, alignItems: 'center' },
  rowText: { flex: 1 },
}));
