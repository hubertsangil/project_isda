/// <reference types="node" />
/**
 * The native permission declarations capture depends on (#90). Without them
 * Android can never grant the camera, and iOS ends the app when it asks.
 */
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../..');
const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
const plist = fs.readFileSync(path.join(root, 'ios/ISDA/Info.plist'), 'utf8');

const plistString = (key: string) => {
  const m = new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(plist);
  return m ? m[1].trim() : null;
};

test('Android declares camera and precise location, and no microphone', () => {
  expect(manifest).toContain('android.permission.CAMERA');
  expect(manifest).toContain('android.permission.ACCESS_FINE_LOCATION');
  expect(manifest).toContain('android.permission.ACCESS_COARSE_LOCATION');
  expect(manifest).not.toContain('android.permission.RECORD_AUDIO');
});

test('iOS explains camera and location, and asks for no microphone', () => {
  expect(plistString('NSCameraUsageDescription')).toBeTruthy();
  expect(plistString('NSLocationWhenInUseUsageDescription')).toBeTruthy();
  expect(plist).not.toContain('NSMicrophoneUsageDescription');
  expect(plist).not.toContain('NSLocationAlwaysAndWhenInUseUsageDescription');
});
