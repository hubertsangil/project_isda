/**
 * @react-native-community/geolocation 3.4.0 (iOS) only answers requestAuthorization
 * from locationManagerDidChangeAuthorization, which fires when the manager is
 * created or the status changes. Once the manager exists and the status is
 * settled, every later request waits forever, so Linaw's second GPS search
 * (Retake, Keep trying, the next survey) never starts.
 *
 * This answers the queued callbacks at once when the status the delegate already
 * reported still holds. A just-created manager has not reported yet, so it still
 * waits for the delegate, and no callback is ever invoked twice.
 */
const fs = require('node:fs');
const path = require('node:path');

const moduleRoot = path.join(__dirname, '..', 'node_modules', '@react-native-community', 'geolocation');
const { version } = JSON.parse(fs.readFileSync(path.join(moduleRoot, 'package.json'), 'utf8'));
if (version !== '3.4.0') {
  throw new Error(`Recheck geolocation ${version} before applying Linaw's iOS authorization fix.`);
}

const sourcePath = path.join(moduleRoot, 'ios', 'RNCGeolocation.mm');
const source = fs.readFileSync(sourcePath, 'utf8');
const eol = source.includes('\r\n') ? '\r\n' : '\n';
const MARKER = '// Linaw: answer at once when the status is already settled';

const anchor = [
  '  } else if (wantsWhenInUse) {',
  '    [_locationManager requestWhenInUseAuthorization];',
  '  }',
  '}',
].join(eol);

const replacement = [
  '  } else if (wantsWhenInUse) {',
  '    [_locationManager requestWhenInUseAuthorization];',
  '  }',
  '',
  '  ' + MARKER,
  '  // (the delegate only fires on a change, so the queue would otherwise wait forever).',
  '  CLAuthorizationStatus settledStatus;',
  '  if (@available(iOS 14.0, *)) {',
  '    settledStatus = _locationManager.authorizationStatus;',
  '  } else {',
  '    settledStatus = [CLLocationManager authorizationStatus];',
  '  }',
  '  if (settledStatus != kCLAuthorizationStatusNotDetermined &&',
  '      settledStatus == _lastUpdatedAuthorizationStatus &&',
  '      _queuedAuthorizationCallbacks != nil && _queuedAuthorizationCallbacks.count > 0) {',
  '    NSArray<NSDictionary<NSString *, RCTResponseSenderBlock>*>* callbacks = _queuedAuthorizationCallbacks;',
  '    _queuedAuthorizationCallbacks = nil;',
  '    BOOL authorized = settledStatus == kCLAuthorizationStatusAuthorizedWhenInUse',
  '#if !TARGET_OS_VISION',
  '      || settledStatus == kCLAuthorizationStatusAuthorizedAlways',
  '#endif',
  '      ;',
  '    NSDictionary<NSString *, id> *jsError = settledStatus == kCLAuthorizationStatusRestricted',
  '      ? RNCPositionError(RNCPositionErrorUnavailable, @"This application is not authorized to use location services")',
  '      : RNCPositionError(RNCPositionErrorDenied, nil);',
  '    for (NSDictionary<NSString *, RCTResponseSenderBlock>* callback in callbacks) {',
  '      if (authorized) {',
  '        [callback objectForKey:@"success"](@[]);',
  '      } else {',
  '        [callback objectForKey:@"error"](@[jsError]);',
  '      }',
  '    }',
  '  }',
  '}',
].join(eol);

if (!source.includes(MARKER)) {
  if (source.split(anchor).length !== 2) throw new Error('Geolocation iOS requestAuthorization layout changed.');
  fs.writeFileSync(sourcePath, source.replace(anchor, replacement));
}
