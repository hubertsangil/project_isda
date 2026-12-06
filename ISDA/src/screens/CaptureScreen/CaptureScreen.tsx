/**
 * CaptureScreen - F-02: Photo Capture with GPS + Framing Reticle
 * VisionCamera + GPS + framing reticle for water body surveys
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { Camera, useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
import * as Location from '@react-native-community/geolocation';
import { initDatabase, createSurvey } from '../../services/database';
import { authService } from '../../services/AuthService';
import { v4 as uuidv4 } from 'uuid';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Reticle configuration
const RETICLE_SIZE = 200;
const RETICLE_THICKNESS = 2;
const GPS_ACCURACY_THRESHOLD = 20; // meters

interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

interface SurveyData {
  photoUri: string;
  gpsLocation: GPSLocation;
  waterTempC: number | null;
  salinityPpt: number | null;
  waterBodyType: string;
  notes: string;
}

export const CaptureScreen = (): React.ReactElement => {
  const device = useCameraDevice('wide-angle-camera');
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [gpsLocation, setGpsLocation] = useState<GPSLocation | null>(null);
  const [gpsLoading, setGpsLoading] = useState(true);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [surveyData, setSurveyData] = useState<SurveyData | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  // Camera ref for frame processor
  const cameraRef = useRef<Camera>(null);

  // Request camera and location permissions
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        // Request camera permission
        const cameraPermission = await Camera.requestCameraPermission();
        setPermissionGranted(cameraPermission === 'granted');

        // Request location permission
        if (Platform.OS === 'android') {
          const locationPermission = await Location.requestAuthorization();
          if (locationPermission !== 'granted') {
            setGpsError('Location permission denied');
          }
        }

        // Start GPS tracking
        startGpsTracking();
      } catch (error) {
        console.error('Permission error:', error);
        setGpsError('Failed to request permissions');
      }
    };

    requestPermissions();

    return () => {
      stopGpsTracking();
    };
  }, []);

  // GPS tracking
  const gpsWatchId = useRef<number | null>(null);

  const startGpsTracking = useCallback(() => {
    setGpsLoading(true);
    setGpsError(null);

    // Get initial position
    Location.getCurrentPosition(
      (position) => {
        setGpsLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
        setGpsLoading(false);
      },
      (error) => {
        setGpsError(`GPS Error: ${error.message}`);
        setGpsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );

    // Watch for position updates
    gpsWatchId.current = Location.watchPosition(
      (position) => {
        setGpsLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        console.warn('GPS watch error:', error);
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
      }
    );
  }, []);

  const stopGpsTracking = useCallback(() => {
    if (gpsWatchId.current !== null) {
      Location.clearWatch(gpsWatchId.current);
      gpsWatchId.current = null;
    }
  }, []);

  // Check GPS accuracy
  const isGpsAccurate = gpsLocation !== null && gpsLocation.accuracy <= GPS_ACCURACY_THRESHOLD;

  // Frame processor for real-time analysis (placeholder for F-03)
  const frameProcessor = useFrameProcessor((frame) => {
    // TODO: F-03 - Implement optical classification here
    // For now, just pass through
    frame;
  }, []);

  // Capture photo
  const capturePhoto = useCallback(async () => {
    if (!device || !cameraRef.current || capturing) return;

    // Validate GPS
    if (!gpsLocation) {
      Alert.alert('GPS Required', 'Waiting for GPS location...');
      return;
    }

    if (!isGpsAccurate) {
      Alert.alert(
        'GPS Accuracy Low',
        `GPS accuracy is ${gpsLocation.accuracy.toFixed(1)}m. Required: ≤${GPS_ACCURACY_THRESHOLD}m. Move to open area for better signal.`
      );
      return;
    }

    setCapturing(true);

    try {
      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
        enableShutterSound: true,
        enableAutoRedEyeReduction: true,
        enableAutoStabilization: true,
      });

      setPreviewUri(photo.path);
      setSurveyData({
        photoUri: photo.path,
        gpsLocation,
        waterTempC: null, // TODO: F-03 sensor input
        salinityPpt: null, // TODO: F-03 sensor input
        waterBodyType: 'pond', // Default, user can change in preview
        notes: '',
      });
      setShowPreview(true);
    } catch (error) {
      console.error('Capture error:', error);
      Alert.alert('Capture Failed', 'Failed to take photo. Please try again.');
    } finally {
      setCapturing(false);
    }
  }, [device, gpsLocation, isGpsAccurate]);

  // Save survey
  const saveSurvey = useCallback(async () => {
    if (!surveyData) return;

    setSaving(true);

    try {
      // Initialize database
      await initDatabase();

      // Get current user
      const user = await authService.getCurrentUser();
      if (!user) {
        Alert.alert('Authentication Required', 'Please sign in to save surveys.');
        setSaving(false);
        return;
      }

      const surveyId = uuidv4();
      const now = new Date().toISOString();

      const survey = {
        survey_id: surveyId,
        owner_uid: user.id,
        captured_at: now,
        latitude: surveyData.gpsLocation.latitude,
        longitude: surveyData.gpsLocation.longitude,
        gps_accuracy_m: surveyData.gpsLocation.accuracy,
        photo_uri: surveyData.photoUri,
        fu_index: null, // TODO: F-03
        hue_angle: null, // TODO: F-03
        turbidity_index: null, // TODO: F-03
        glare_ratio: null, // TODO: F-03
        water_temp_c: surveyData.waterTempC,
        salinity_ppt: surveyData.salinityPpt,
        water_body_type: surveyData.waterBodyType,
        notes: surveyData.notes,
        sync_status: 'pending' as const,
        updated_at: now,
      };

      await createSurvey(survey);

      Alert.alert('Success', 'Survey saved locally. It will sync when online.');
      setShowPreview(false);
      setPreviewUri(null);
      setSurveyData(null);
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Save Failed', 'Failed to save survey. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [surveyData]);

  // Retake photo
  const retakePhoto = useCallback(() => {
    setShowPreview(false);
    setPreviewUri(null);
    setSurveyData(null);
  }, []);

  if (!permissionGranted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            ISDA needs camera access to capture water body photos for analysis.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={() => Camera.requestCameraPermission()}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!device) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading camera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Camera View */}
      <Camera
        ref={cameraRef}
        style={styles.camera}
        device={device}
        isActive={!showPreview}
        frameProcessor={frameProcessor}
        videoStabilizationMode="cinematicExtended"
      />

      {/* GPS Status Bar */}
      <View style={styles.gpsStatusBar}>
        <View style={styles.gpsIndicator}>
          <View
            style={[
              styles.gpsDot,
              {
                backgroundColor: gpsLoading
                  ? '#FF9F0A'
                  : isGpsAccurate
                  ? '#34C759'
                  : gpsError || !gpsLocation
                  ? '#FF3B30'
                  : '#FF9F0A',
              },
            ]}
          />
          <Text style={styles.gpsText}>
            {gpsLoading
              ? 'Acquiring GPS...'
              : gpsError
              ? 'GPS Error'
              : !gpsLocation
              ? 'No GPS'
              : isGpsAccurate
              ? `GPS: ±${gpsLocation.accuracy.toFixed(1)}m ✓`
              : `GPS: ±${gpsLocation.accuracy.toFixed(1)}m (need ≤${GPS_ACCURACY_THRESHOLD}m)`}
          </Text>
        </View>
      </View>

      {/* Framing Reticle */}
      {!showPreview && (
        <View style={styles.reticleContainer}>
          <View style={styles.reticle}>
            {/* Corner brackets */}
            <View style={styles.corner} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
            {/* Center crosshair */}
            <View style={styles.crosshairHorizontal} />
            <View style={styles.crosshairVertical} />
          </View>
          <Text style={styles.reticleLabel}>Center water body in frame</Text>
          <Text style={styles.reticleHint}>Keep device steady • Avoid glare</Text>
        </View>
      )}

      {/* Capture Button / Controls */}
      {!showPreview ? (
        <View style={styles.bottomControls}>
          <TouchableOpacity
            style={[
              styles.captureButton,
              !isGpsAccurate && styles.captureButtonDisabled,
            ]}
            onPress={capturePhoto}
            disabled={capturing || !isGpsAccurate || gpsLoading}
            activeOpacity={0.8}
          >
            {capturing ? (
              <ActivityIndicator size="large" color="white" />
            ) : (
              <View style={styles.captureButtonInner} />
            )}
          </TouchableOpacity>

          <View style={styles.hintContainer}>
            <Text style={styles.hintText}>
              {gpsLoading
                ? 'Acquiring GPS signal...'
                : !gpsLocation
                ? 'Waiting for GPS...'
                : !isGpsAccurate
                ? `Move to improve GPS accuracy (currently ±${gpsLocation.accuracy.toFixed(1)}m)`
                : 'Tap to capture'}
            </Text>
          </View>
        </View>
      ) : (
        // Preview Mode
        <View style={styles.previewOverlay}>
          <View style={styles.previewImageContainer}>
            {previewUri && (
              <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="cover" />
            )}
            <View style={styles.previewInfo}>
              <Text style={styles.previewInfoLabel}>
                GPS: {surveyData?.gpsLocation.latitude.toFixed(6)}, {surveyData?.gpsLocation.longitude.toFixed(6)}
              </Text>
              <Text style={styles.previewInfoLabel}>
                Accuracy: ±{surveyData?.gpsLocation.accuracy.toFixed(1)}m
              </Text>
              <Text style={styles.previewInfoLabel}>
                Time: {new Date(surveyData?.gpsLocation.timestamp || Date.now()).toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={styles.previewActions}>
            <TouchableOpacity style={[styles.actionButton, styles.actionButtonSecondary]} onPress={retakePhoto} disabled={saving}>
              <Text style={styles.actionButtonText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.actionButtonPrimary]} onPress={saveSurvey} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="large" color="white" />
              ) : (
                <Text style={styles.actionButtonText}>Save Survey</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

// Need to import Image for preview
import { Image } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#000000',
  },
  permissionTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    color: '#8E8E93',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    marginTop: 16,
    fontSize: 16,
  },
  gpsStatusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 50,
    paddingHorizontal: 16,
    zIndex: 10,
  },
  gpsIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'center',
  },
  gpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  gpsText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },
  reticleContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  reticle: {
    width: RETICLE_SIZE,
    height: RETICLE_SIZE,
    borderWidth: RETICLE_THICKNESS,
    borderColor: '#007AFF',
    borderStyle: 'solid',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 3,
    borderColor: '#007AFF',
    borderStyle: 'solid',
  },
  cornerTopRight: {
    top: -3,
    right: -3,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  cornerBottomLeft: {
    bottom: -3,
    left: -3,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  cornerBottomRight: {
    bottom: -3,
    right: -3,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  crosshairHorizontal: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: [{ translateX: '-50%' }, { translateY: '-50%' }],
    width: 30,
    height: 1,
    backgroundColor: '#007AFF',
  },
  crosshairVertical: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: [{ translateX: '-50%' }, { translateY: '-50%' }],
    width: 1,
    height: 30,
    backgroundColor: '#007AFF',
  },
  reticleLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 16,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  reticleHint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 50,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  captureButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  hintContainer: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  hintText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
    zIndex: 20,
  },
  previewImageContainer: {
    flex: 1,
    position: 'relative',
  },
  previewImage: {
    flex: 1,
    width: '100%',
  },
  previewInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  previewInfoLabel: {
    color: '#FFFFFF',
    fontSize: 13,
    marginBottom: 4,
  },
  previewActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    minWidth: 140,
  },
  actionButtonPrimary: {
    backgroundColor: '#007AFF',
    marginLeft: 12,
  },
  actionButtonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});

export default CaptureScreen;