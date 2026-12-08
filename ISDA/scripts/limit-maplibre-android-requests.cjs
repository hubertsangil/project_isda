const fs = require('node:fs');
const path = require('node:path');

const moduleRoot = path.join(__dirname, '..', 'node_modules', '@maplibre', 'maplibre-react-native');
const { version } = JSON.parse(fs.readFileSync(path.join(moduleRoot, 'package.json'), 'utf8'));
if (version !== '11.5.2') {
  throw new Error(`Recheck MapLibre ${version} before applying Linaw's offline request limit.`);
}

const sourcePath = path.join(
  moduleRoot, 'android', 'src', 'main', 'java', 'org', 'maplibre', 'reactnative',
  'modules', 'MLRNTransformRequestModule.kt'
);
const source = fs.readFileSync(sourcePath, 'utf8');
const eol = source.includes('\r\n') ? '\r\n' : '\n';
const original = [
  '        // Matches core limit set on',
  '        // https://github.com/mapbox/mapbox-gl-native/blob/master/platform/android/src/http_file_source.cpp#L192',
  '        dispatcher.maxRequestsPerHost = 20',
].join(eol);
const replacement = [
  "        // OpenFreeMap caps concurrent requests per download across all hosts.",
  '        dispatcher.maxRequests = 4',
  '        dispatcher.maxRequestsPerHost = 4',
].join(eol);

if (!source.includes(replacement)) {
  if (!source.includes(original)) throw new Error('MapLibre Android request dispatcher layout changed.');
  fs.writeFileSync(sourcePath, source.replace(original, replacement));
}
