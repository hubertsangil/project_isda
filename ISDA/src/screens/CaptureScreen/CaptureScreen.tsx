/**
 * CaptureScreen - F-02: photo capture with GPS and a framing reticle (#90).
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 *
 * States: permission needed → camera → review (not saved yet) → saved.
 * GPS runs while framing; the shutter is never blocked by GPS, but saving is,
 * until a precise (±20 m), fresh fix taken close to the shutter press is
 * pinned to the photo. The photo is kept while waiting (§7.1).
 *
 * Photo files: a new photo moves straight into captures/pending. Retake,
 * leaving the screen or a later rejection deletes it; Save moves it into
 * captures/photos with its metadata. See services/capture/photoStore.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View, type LayoutRectangle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, usePhotoOutput } from 'react-native-vision-camera';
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
import { initDatabase, createSurvey } from '../../services/database';
import { authService } from '../../services/AuthService';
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
import {
  buildCaptureMetadata,
  type CaptureMetadata,
  type PreviewGeometry,
} from '../../services/capture/captureMetadata';
import { adoptCapture, commitCapture, discardPending, toUri } from '../../services/capture/photoStore';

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

  const [phase, setPhase] = useState<Phase>('camera');
  const [capture, setCapture] = useState<Capture | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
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
        fix: current && fixMatchesCapture(current, shutterAt, Date.now()) ? current : null,
      });
      setSaveError(null);
      setPhase('review');
    } catch (error) {
      console.error('Capture error:', error);
      setCaptureFailed(true);
    } finally {
      setCapturing(false);
    }
  }, [capturing, photoOutput]);

  const saveSurvey = useCallback(async () => {
    if (!capture || !capture.fix || saving) return;
    const fix = capture.fix;
    setSaving(true);
    setSaveError(null);
    try {
      await initDatabase();
      // The active account is local state: saving works offline.
      const account = authService.getActiveAccount();
      if (!account) {
        setSaveError('Sign in to save this survey. Your photo is kept.');
        haptics.error();
        return;
      }
      const metadata = buildCaptureMetadata({
        surveyId: capture.surveyId,
        shutterAt: capture.shutterAt,
        photo: capture.photo,
        geometry: capture.geometry,
        fix,
      });
      const savedPath = capture.savedPath ?? (await commitCapture(capture.pendingPath, metadata));
      setCapture(c => (c ? { ...c, savedPath } : c));
      // A sign-out or account switch during the file write must not let the old
      // account's save land. The committed photo is left for the launch clean-up.
      if (authService.getActiveAccount()?.userId !== account.userId) {
        setCapture(null);
        setPhase('camera');
        return;
      }
      await createSurvey({
        survey_id: capture.surveyId,
        owner_uid: account.userId,
        captured_at: metadata.capturedAt,
        latitude: fix.latitude,
        longitude: fix.longitude,
        gps_accuracy_m: fix.accuracy,
        photo_uri: savedPath,
        fu_index: null, // TODO: F-03
        hue_angle: null, // TODO: F-03
        turbidity_index: null, // TODO: F-03
        glare_ratio: null, // TODO: F-03
        water_temp_c: null, // TODO: Confirm conditions screen
        salinity_ppt: null, // TODO: Confirm conditions screen
        // TODO(D-07): water body must be chosen by the user on Confirm conditions; no default.
        water_body_type: 'pond',
        notes: '',
        sync_status: 'pending' as const,
        updated_at: new Date().toISOString(),
      });
      haptics.success();
      setPhase('saved');
    } catch (error) {
      console.error('Save error:', error);
      setSaveError('Couldn’t save. Nothing was lost.');
      haptics.error();
    } finally {
      setSaving(false);
    }
  }, [capture, saving]);

  const retake = useCallback(() => {
    if (capture && !capture.savedPath) discardPending(capture.pendingPath);
    setCapture(null);
    setSaveError(null);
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
        saving={saving}
        saveError={saveError}
        onRetake={retake}
        onSave={saveSurvey}
        onKeepTrying={retryGps}
      />
    );
  }

  return (
    <CameraView
      hasDevice={device !== undefined && camera.access === 'granted'}
      active={phase === 'camera'}
      photoOutput={photoOutput}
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

function CameraView({
  hasDevice,
  active,
  photoOutput,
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
        <Camera
          style={StyleSheet.absoluteFill}
          device="back"
          isActive={active}
          outputs={[photoOutput]}
          resizeMode="cover"
        />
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
  saveError,
  onSave,
  onKeepTrying,
}: {
  problem: LocationProblem;
  locationAccess: LocationAccess;
  windowClosed: boolean;
  saveError: string | null;
  onSave: () => void;
  onKeepTrying: () => void;
}): React.ComponentProps<typeof Banner> {
  if (saveError) {
    return {
      tone: 'error',
      title: saveError,
      action: saveError.startsWith('Couldn’t save') ? { label: 'Try again', onPress: onSave } : undefined,
    };
  }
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
  return { tone: 'warning', title: 'Not saved yet' };
}

function Review({
  capture,
  gps,
  locationAccess,
  problem,
  windowClosed,
  saving,
  saveError,
  onRetake,
  onSave,
  onKeepTrying,
}: {
  capture: Capture;
  gps: GpsState;
  locationAccess: LocationAccess;
  problem: LocationProblem;
  windowClosed: boolean;
  saving: boolean;
  saveError: string | null;
  onRetake: () => void;
  onSave: () => void;
  onKeepTrying: () => void;
}) {
  const s = useStyles();
  const fix = capture.fix;
  const banner = reviewBanner({ problem, locationAccess, windowClosed, saveError, onSave, onKeepTrying });
  const searchingFix = gps.fix;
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
      </ScrollView>

      <ActionBar
        secondary={<Button label="Retake" variant="secondary" fit onPress={onRetake} disabled={saving} />}
        primary={<Button label="Save survey" busy={saving} disabled={!fix && !saving} onPress={onSave} />}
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
