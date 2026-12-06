/**
 * CaptureScreen - F-02: photo capture with GPS and a framing reticle.
 * Built on the Linaw kit (.claude/skills/linaw-design-system).
 *
 * States: permission needed → camera → review (not saved yet) → saved.
 * GPS runs while framing; the shutter is never blocked by GPS, but saving is,
 * until accuracy reaches ±20 m. The photo is kept while waiting (§7.1).
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, useCameraPermission, usePhotoOutput } from 'react-native-vision-camera';
import Geolocation from '@react-native-community/geolocation';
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

interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

interface Capture {
  /** Native file path (stored in the database). */
  path: string;
  capturedAt: number;
}

type Phase = 'camera' | 'review' | 'saved';
type LocationProblem = 'denied' | 'unavailable' | null;

const CAPTURE_TIPS = 'Sun behind you · Tilt phone down · Only water in the frame · Stand back from the edge';

interface Props {
  /** Shown as the Cancel button when the screen is presented as the assessment modal. */
  onCancel?: () => void;
  /** Opens the Photo tips sheet. */
  onPhotoTips?: () => void;
}

export const CaptureScreen = ({ onCancel, onPhotoTips }: Props): React.ReactElement => {
  const device = useCameraDevice('back');
  const permission = useCameraPermission();
  const photoOutput = usePhotoOutput({ quality: 1 });

  const [phase, setPhase] = useState<Phase>('camera');
  const [gps, setGps] = useState<GPSLocation | null>(null);
  const [locationProblem, setLocationProblem] = useState<LocationProblem>(null);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureFailed, setCaptureFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedFix, setSavedFix] = useState<GPSLocation | null>(null);

  const watchId = useRef<number | null>(null);

  // GPS starts as soon as the screen mounts, so the wait overlaps framing.
  useEffect(() => {
    const onPosition = (p: { coords: { latitude: number; longitude: number; accuracy: number }; timestamp: number }) =>
      setGps({
        latitude: p.coords.latitude,
        longitude: p.coords.longitude,
        accuracy: p.coords.accuracy,
        timestamp: p.timestamp,
      });

    Geolocation.requestAuthorization(
      () => {
        setLocationProblem(null);
        Geolocation.getCurrentPosition(onPosition, () => {}, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        });
        watchId.current = Geolocation.watchPosition(onPosition, () => setLocationProblem('unavailable'), {
          enableHighAccuracy: true,
          distanceFilter: 5,
        });
      },
      () => setLocationProblem('denied'),
    );

    return () => {
      if (watchId.current !== null) Geolocation.clearWatch(watchId.current);
      watchId.current = null;
    };
  }, []);

  const gpsReady = gps !== null && gps.accuracy <= GPS_TARGET_M;

  const takePhoto = useCallback(async () => {
    if (capturing) return;
    setCapturing(true);
    setCaptureFailed(false);
    try {
      const file = await photoOutput.capturePhotoToFile({ flashMode: 'off', enableShutterSound: true }, {});
      setCapture({ path: file.filePath, capturedAt: Date.now() });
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
    if (!capture || !gps || !gpsReady || saving) return;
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
      const now = new Date().toISOString();
      await createSurvey({
        survey_id: uuidv4(),
        owner_uid: account.userId,
        captured_at: new Date(capture.capturedAt).toISOString(),
        latitude: gps.latitude,
        longitude: gps.longitude,
        gps_accuracy_m: gps.accuracy,
        photo_uri: capture.path,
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
        updated_at: now,
      });
      setSavedFix(gps);
      haptics.success();
      setPhase('saved');
    } catch (error) {
      console.error('Save error:', error);
      setSaveError('Couldn’t save. Nothing was lost.');
      haptics.error();
    } finally {
      setSaving(false);
    }
  }, [capture, gps, gpsReady, saving]);

  const retake = useCallback(() => {
    setCapture(null);
    setSaveError(null);
    setPhase('camera');
  }, []);

  const newSurvey = useCallback(() => {
    setCapture(null);
    setSavedFix(null);
    setPhase('camera');
  }, []);

  if (!permission.hasPermission) {
    return (
      <PermissionNeeded
        canAsk={permission.canRequestPermission}
        onContinue={() =>
          permission.canRequestPermission ? permission.requestPermission() : Linking.openSettings()
        }
        onCancel={onCancel}
      />
    );
  }

  if (phase === 'saved' && capture && savedFix) {
    return <Saved capture={capture} fix={savedFix} onNewSurvey={newSurvey} />;
  }

  if (phase === 'review' && capture) {
    return (
      <Review
        capture={capture}
        gps={gps}
        gpsReady={gpsReady}
        locationProblem={locationProblem}
        saving={saving}
        saveError={saveError}
        onRetake={retake}
        onSave={saveSurvey}
      />
    );
  }

  return (
    <CameraView
      hasDevice={device !== undefined}
      active={phase === 'camera'}
      photoOutput={photoOutput}
      gpsAccuracy={gps?.accuracy ?? null}
      locationProblem={locationProblem}
      capturing={capturing}
      captureFailed={captureFailed}
      onShutter={takePhoto}
      onCancel={onCancel}
      onPhotoTips={onPhotoTips}
    />
  );
};

/* ---------------------------------------------------------------- camera */

function CameraView({
  hasDevice,
  active,
  photoOutput,
  gpsAccuracy,
  locationProblem,
  capturing,
  captureFailed,
  onShutter,
  onCancel,
  onPhotoTips,
}: {
  hasDevice: boolean;
  active: boolean;
  photoOutput: ReturnType<typeof usePhotoOutput>;
  gpsAccuracy: number | null;
  locationProblem: LocationProblem;
  capturing: boolean;
  captureFailed: boolean;
  onShutter: () => void;
  onCancel?: () => void;
  onPhotoTips?: () => void;
}) {
  const insets = useSafeAreaInsets();

  const hint = captureFailed
    ? 'The photo didn’t save. Tap the shutter to take it again.'
    : locationProblem === 'denied'
    ? 'Linaw saves where each photo was taken. Turn on Precise location in Settings.'
    : CAPTURE_TIPS;

  return (
    <View style={cameraStyles.screen}>
      {hasDevice ? (
        <Camera style={StyleSheet.absoluteFill} device="back" isActive={active} outputs={[photoOutput]} />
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

      <View style={cameraStyles.viewfinder}>
        {hasDevice ? (
          <Reticle />
        ) : (
          <Text variant="body" weight="500" tint={fixedColors.white}>
            Starting camera…
          </Text>
        )}
      </View>

      <View style={cameraStyles.hint}>
        <CameraHint icon={captureFailed || locationProblem ? 'warning' : 'info'}>{hint}</CameraHint>
      </View>

      <Material kind="dark" style={[cameraStyles.bottom, { paddingBottom: Math.max(insets.bottom, space[16]) }]}>
        <View style={cameraStyles.side}>
          {onPhotoTips ? (
            <Button label="Photo tips" variant="plain" tone="onDark" icon="info" fit onPress={onPhotoTips} />
          ) : null}
        </View>
        <Shutter busy={capturing} onPress={onShutter} />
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
  canAsk,
  onContinue,
  onCancel,
}: {
  canAsk: boolean;
  onContinue: () => void;
  onCancel?: () => void;
}) {
  const s = useStyles();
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
          {!canAsk ? (
            <Text variant="body" color="slate">
              Camera access is off. Turn it on for Linaw in Settings.
            </Text>
          ) : null}
        </Card>
      </ScrollView>
      <ActionBar
        secondary={onCancel ? <Button label="Not now" variant="secondary" fit onPress={onCancel} /> : undefined}
        primary={<Button label={canAsk ? 'Continue' : 'Open Settings'} onPress={onContinue} />}
      />
    </View>
  );
}

/* ----------------------------------------------------------- review state */

function Review({
  capture,
  gps,
  gpsReady,
  locationProblem,
  saving,
  saveError,
  onRetake,
  onSave,
}: {
  capture: Capture;
  gps: GPSLocation | null;
  gpsReady: boolean;
  locationProblem: LocationProblem;
  saving: boolean;
  saveError: string | null;
  onRetake: () => void;
  onSave: () => void;
}) {
  const s = useStyles();
  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">
          Your photo
        </Text>

        {saveError ? (
          <Banner
            tone="error"
            title={saveError}
            action={saveError.startsWith('Couldn’t save') ? { label: 'Try again', onPress: onSave } : undefined}
          />
        ) : (
          <Banner tone="warning" title="Not saved yet" />
        )}

        <Image
          source={{ uri: `file://${capture.path}` }}
          style={s.photo}
          resizeMode="cover"
          accessibilityLabel="The water photo you just took"
        />

        {gpsReady ? null : <GpsChip accuracy={gps?.accuracy ?? null} />}
        {locationProblem === 'denied' ? (
          <Text variant="body" color="slate">
            Linaw saves where each photo was taken so results match the right pond. Turn on Precise location in
            Settings.
          </Text>
        ) : null}

        <Card padding="list">
          <SummaryRow
            icon="location"
            title={gps ? formatCoords(gps) : 'Finding location…'}
            detail={gps ? `±${Math.round(gps.accuracy)} m${gpsReady ? '' : ` · need ±${GPS_TARGET_M} m`}` : undefined}
            selectable
          />
          <SummaryRow icon="clock" title={formatTime(capture.capturedAt)} detail="Photo taken" last />
        </Card>
      </ScrollView>

      <ActionBar
        secondary={<Button label="Retake" variant="secondary" fit onPress={onRetake} disabled={saving} />}
        primary={<Button label="Save survey" busy={saving} disabled={!gpsReady && !saving} onPress={onSave} />}
      />
    </View>
  );
}

/* ------------------------------------------------------------ saved state */

function Saved({ capture, fix, onNewSurvey }: { capture: Capture; fix: GPSLocation; onNewSurvey: () => void }) {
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
          <SummaryRow icon="clock" title={formatTime(capture.capturedAt)} detail="Photo taken" last />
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

const formatCoords = (g: GPSLocation) => `${g.latitude.toFixed(5)}, ${g.longitude.toFixed(5)}`;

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
