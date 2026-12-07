/**
 * CaptureScreen - F-02: photo capture with GPS and a framing reticle (#90).
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 *
 * States: permission needed → camera → review (not saved yet) → saved.
 * Saving is held until the assessment flow (#92) supplies the v2 readings.
 * GPS runs while framing; the shutter is never blocked by GPS, but saving is,
 * until a precise (±20 m), fresh fix taken close to the shutter press is
 * pinned to the photo. The photo is kept while waiting (§7.1).
 *
 * Photo files: a new photo moves straight into captures/pending. Retake,
 * leaving the screen or a later rejection deletes it; Save moves it into
 * captures/photos with its metadata. See services/capture/photoStore.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, View, type LayoutRectangle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativePreviewView, useCamera, useCameraDevice, usePhotoOutput, usePreviewOutput } from 'react-native-vision-camera';
import { v4 as uuidv4 } from 'uuid';
import {
  ActionBar,
  Banner,
  Button,
  CameraHint,
  CameraIconButton,
  CameraIconSlot,
  Card,
  GPS_TARGET_M,
  GpsChip,
  Icon,
  Material,
  Reticle,
  Shutter,
  Text,
  type IconName,
} from '../../components';
import { createStyles, fixedColors, haptics, hairline, lanes, radius, space, touch } from '../../theme';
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
import { type CaptureMetadata, type PreviewGeometry } from '../../services/capture/captureMetadata';
import { analyseCapturedPhoto, captureSizes } from '../../services/analyseCapturedPhoto';
import type { Illumination, OpticalResult } from '../../services/opticalAnalysis';
import { adoptCapture, discardPending, toUri } from '../../services/capture/photoStore';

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
type LocationProblem = 'permission' | 'approximate' | 'off' | 'timedOut' | null;

const CAPTURE_TIPS = 'Sun behind you · Tilt phone down · Only water in the frame · Stand back from the edge';
const NO_GEOMETRY: PreviewGeometry = { preview: { width: 0, height: 0 }, reticle: null };

function locationProblemOf(access: LocationAccess, gps: GpsState): LocationProblem {
  if (access === 'approximate' || gps.approximate) return 'approximate';
  if (gps.status === 'denied' || access === 'blocked' || access === 'denied' || access === 'restricted') {
    return 'permission';
  }
  if (gps.status === 'unavailable') return 'off';
  if (gps.status === 'timedOut') return 'timedOut';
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
}

export const CaptureScreen = ({ onCancel, onPhotoTips }: Props): React.ReactElement => {
  const device = useCameraDevice('back');
  const camera = useCameraAccess();
  const photoOutput = usePhotoOutput({ quality: 1 });
  const previewOutput = usePreviewOutput();

  const [phase, setPhase] = useState<Phase>('camera');
  const [capture, setCapture] = useState<Capture | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // GPS runs while framing, and in review until a fix is pinned to the photo.
  const gpsWanted = camera.access === 'granted' && (phase === 'camera' || (phase === 'review' && !capture?.fix));
  const { state: gps, access: locationAccess, retry: retryGps } = useGpsFix(gpsWanted);
  const problem = locationProblemOf(locationAccess, gps);

  const gpsRef = useRef(gps);
  gpsRef.current = gps;
  const geometryRef = useRef<PreviewGeometry>(NO_GEOMETRY);
  const captureRef = useRef<Capture | null>(null);
  captureRef.current = capture;

  // Leaving the screen with an unsaved photo deletes it.
  useEffect(
    () => () => {
      const c = captureRef.current;
      if (c && !c.savedPath) discardPending(c.pendingPath);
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

  // While a photo waits for its location, keep a clock to close the match window.
  const waiting = phase === 'review' && capture !== null && capture.fix === null;
  useEffect(() => {
    if (!waiting) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [waiting]);
  const windowClosed = waiting && capture !== null && captureWindowClosed(capture.shutterAt, now);

  const takePhoto = useCallback(async () => {
    if (capturing) return;
    setCapturing(true);
    setCaptureFailed(false);
    const shutterAt = Date.now();
    // Snapshot the preview at the shutter press: a rotation or relayout during the
    // awaits below must not change the frame #91 crops from.
    const geometry = geometryRef.current;
    const previewStream = previewOutput.currentResolution;
    try {
      const file = await photoOutput.capturePhotoToFile({ flashMode: 'off', enableShutterSound: true }, {});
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
    } catch (error) {
      console.error('Capture error:', error);
      setCaptureFailed(true);
    } finally {
      setCapturing(false);
    }
  }, [capturing, photoOutput, previewOutput]);

  // Saving is held until the assessment flow (#92) hands over the optical readings
  // (#91) and the confirmed conditions that a v2 survey requires. It will commit the
  // photo with buildCaptureMetadata/commitCapture and save through
  // scoreAndSaveAssessmentV2 for the active account. Until then nothing is written
  // and the photo stays in captures/pending.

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
      />
    );
  }

  return (
    <CameraView
      hasDevice={device !== undefined && camera.access === 'granted'}
      active={phase === 'camera'}
      photoOutput={photoOutput}
      previewOutput={previewOutput}
      gpsAccuracy={chipAccuracy(gps)}
      problem={problem}
      capturing={capturing}
      captureFailed={captureFailed}
      onShutter={takePhoto}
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
  off: 'Location is off. Turn it on to save this survey.',
  timedOut: 'Still finding your location. You can take the photo now.',
};

function CapturePreview({ active, photoOutput, previewOutput }: {
  active: boolean;
  photoOutput: ReturnType<typeof usePhotoOutput>;
  previewOutput: ReturnType<typeof usePreviewOutput>;
}) {
  useCamera({
    device: 'back',
    isActive: active,
    outputs: [previewOutput, photoOutput],
    orientationSource: 'interface',
  });
  return <NativePreviewView style={StyleSheet.absoluteFill} previewOutput={previewOutput} resizeMode="cover" />;
}

function CameraView({
  hasDevice,
  active,
  photoOutput,
  previewOutput,
  gpsAccuracy,
  problem,
  capturing,
  captureFailed,
  onShutter,
  onGeometry,
  onCancel,
  onPhotoTips,
}: {
  hasDevice: boolean;
  active: boolean;
  photoOutput: ReturnType<typeof usePhotoOutput>;
  previewOutput: ReturnType<typeof usePreviewOutput>;
  gpsAccuracy: number | null;
  problem: LocationProblem;
  capturing: boolean;
  captureFailed: boolean;
  onShutter: () => void;
  onGeometry: (g: PreviewGeometry) => void;
  onCancel?: () => void;
  onPhotoTips?: () => void;
}) {
  const insets = useSafeAreaInsets();

  // Preview geometry, in the screen's own points: the preview fills the screen.
  const layout = useRef<{ screen?: LayoutRectangle; viewfinder?: LayoutRectangle; reticle?: LayoutRectangle }>({});
  const report = (key: 'screen' | 'viewfinder' | 'reticle', rect: LayoutRectangle) => {
    layout.current[key] = rect;
    const { screen, viewfinder, reticle } = layout.current;
    if (!screen) return;
    onGeometry({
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
    });
  };

  const hint = captureFailed
    ? 'The photo didn’t save. Tap the shutter to take it again.'
    : problem
    ? CAMERA_HINTS[problem]
    : CAPTURE_TIPS;

  return (
    <View style={cameraStyles.screen} onLayout={e => report('screen', e.nativeEvent.layout)}>
      {hasDevice ? (
        <CapturePreview active={active} photoOutput={photoOutput} previewOutput={previewOutput} />
      ) : null}

      <View style={[cameraStyles.top, { paddingTop: insets.top + space[4] }]}>
        {onCancel ? (
          <CameraIconButton icon="close" accessibilityLabel="Cancel" onPress={onCancel} />
        ) : (
          <CameraIconSlot />
        )}
        <View style={cameraStyles.chip}>
          <GpsChip on="dark" accuracy={gpsAccuracy} helper={`Need ±${GPS_TARGET_M} m to save · keep framing`} />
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
      </View>

      <View style={cameraStyles.hint}>
        <CameraHint icon={captureFailed || problem ? 'warning' : 'info'}>{hint}</CameraHint>
      </View>

      <Material kind="dark" style={[cameraStyles.bottom, { paddingBottom: Math.max(insets.bottom, space[16]) }]}>
        <View style={cameraStyles.side}>
          {onPhotoTips ? (
            <Button label="Photo tips" variant="plain" tone="onDark" icon="info" fit onPress={onPhotoTips} />
          ) : null}
        </View>
        <Shutter busy={capturing || !hasDevice} onPress={onShutter} />
        <View style={cameraStyles.side} />
      </Material>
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
  hint: { paddingHorizontal: space[24], paddingBottom: space.gutter },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: space[16],
    paddingHorizontal: space.gutter,
  },
  side: { flex: 1, alignItems: 'flex-start' },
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
  const ask = canAsk(access);
  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Card padding="content">
          <Icon name="info" size={28} />
          <Text variant="title2" accessibilityRole="header">
            Linaw needs the camera
          </Text>
          <Text variant="body">
            To check your water, Linaw needs the camera. Only the photo you take is used, and it stays on this phone.
          </Text>
          <Text variant="body">
            Linaw also asks for your precise location, so each result is saved with the pond it belongs to.
          </Text>
          {access === 'blocked' ? (
            <Text variant="body" color="slate">
              Camera access is off. Turn it on for Linaw in Settings.
            </Text>
          ) : null}
          {access === 'restricted' ? (
            <Text variant="body" color="slate">
              The camera is restricted on this phone, for example by Screen Time or a work profile. Ask whoever manages
              the phone to allow it.
            </Text>
          ) : null}
        </Card>
      </ScrollView>
      <ActionBar
        secondary={onCancel ? <Button label="Not now" variant="secondary" fit onPress={onCancel} /> : undefined}
        primary={<Button label={ask ? 'Continue' : 'Open Settings'} onPress={onContinue} />}
      />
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
      title: 'Location is off',
      detail: 'Turn on Location, then keep trying. Your photo is kept.',
      action: { label: 'Keep trying', onPress: onKeepTrying },
    };
  }
  if (problem === 'timedOut') {
    return {
      tone: 'warning',
      title: 'Still finding your location',
      detail: 'Move away from trees and roofs. Your photo is kept.',
      action: { label: 'Keep trying', onPress: onKeepTrying },
    };
  }
  if (located) {
    return {
      tone: 'warning',
      title: 'Not saved yet',
      detail: 'Saving comes with the water conditions step, which isn’t in this build yet.',
    };
  }
  return { tone: 'warning', title: 'Not saved yet' };
}

const OPTICAL_RETAKE_MESSAGES: Record<Extract<OpticalResult, { ok: false }>['reason'], string> = {
  glare: 'Too much glare. Retake with the sun behind you.',
  dark: 'The photo is too dark. Retake in better light.',
  no_valid_water: 'Couldn?t read the water colour. Retake with the reticle over water.',
  region_too_small: 'The analysed area is too small. Retake the photo.',
};

function Review({
  capture,
  gps,
  locationAccess,
  problem,
  windowClosed,
  onRetake,
  onKeepTrying,
}: {
  capture: Capture;
  gps: GpsState;
  locationAccess: LocationAccess;
  problem: LocationProblem;
  windowClosed: boolean;
  onRetake: () => void;
  onKeepTrying: () => void;
}) {
  const s = useStyles();
  const fix = capture.fix;
  const banner = reviewBanner({ problem, locationAccess, windowClosed, located: fix !== null, onKeepTrying });
  const searchingFix = gps.fix;
  const [analysing, setAnalysing] = useState(false);
  const analysingRef = useRef(false);
  const [opticalMessage, setOpticalMessage] = useState<string | null>(null);

  async function analyse(illumination: Illumination) {
    if (analysingRef.current) return;
    const { photo, geometry, previewStream } = capture;
    if (!previewStream || !geometry.reticle || photo.isMirrored) {
      setOpticalMessage('Couldn?t align the reticle with this photo. Retake the photo.');
      return;
    }
    const sizes = captureSizes(photo, previewStream);
    analysingRef.current = true;
    setAnalysing(true);
    setOpticalMessage(null);
    try {
      const result = await analyseCapturedPhoto({
        path: capture.pendingPath,
        preview: geometry.preview,
        ...sizes,
        reticle: geometry.reticle,
        illumination,
      });
      setOpticalMessage(result.optics.ok
        ? `Water colour FU ${result.optics.fuClass} ? Hue ${result.optics.hueAngle.toFixed(1)}?`
        : OPTICAL_RETAKE_MESSAGES[result.optics.reason]);
      if (__DEV__) console.info('Optical processing', {
        decodeMs: result.decodeMs,
        analysisMs: result.analysisMs,
        accepted: result.optics.ok,
        rejection: result.optics.ok ? undefined : result.optics.reason,
        image: sizes.orientedPhoto,
        region: result.region,
      });
    } catch (error) {
      if (__DEV__) console.info('Optical photo failed', {
        message: error instanceof Error ? error.message : 'Unknown error',
        ...sizes,
      });
      setOpticalMessage('Couldn?t read this photo. Retake it and try again.');
    } finally {
      analysingRef.current = false;
      setAnalysing(false);
    }
  }

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">
          Your photo
        </Text>

        <Banner {...banner} />

        <Image
          source={{ uri: toUri(capture.savedPath ?? capture.pendingPath) }}
          style={s.photo}
          resizeMode="cover"
          accessibilityLabel="The water photo you just took"
        />

        {fix || windowClosed ? null : <GpsChip accuracy={chipAccuracy(gps)} />}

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
        {Platform.OS === 'android' ? (
          <Card>
            <Text variant="headline">Sky conditions</Text>
            <Button label="Sunny" variant="secondary" disabled={analysing} onPress={() => analyse('sunny')} />
            <Button label="Overcast" variant="secondary" disabled={analysing} onPress={() => analyse('overcast')} />
            {analysing ? <Text variant="body" accessibilityLiveRegion="polite">Analysing water colour?</Text> : null}
            {opticalMessage ? <Text variant="body" accessibilityLiveRegion="polite">{opticalMessage}</Text> : null}
          </Card>
        ) : null}
      </ScrollView>

      <ActionBar
        secondary={<Button label="Retake" variant="secondary" fit disabled={analysing} onPress={onRetake} />}
        primary={<Button label="Save survey" disabled />}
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

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: {
    paddingHorizontal: space.gutter,
    paddingTop: space[64],
    paddingBottom: space[24],
    gap: space[24],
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
