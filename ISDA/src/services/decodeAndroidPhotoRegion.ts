import { NativeModules, Platform } from 'react-native';

export interface AndroidPhotoRegion {
  imageWidth: number;
  imageHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface NativePhotoDecoder {
  decodeRegion(path: string, region: AndroidPhotoRegion): Promise<{
    width: number;
    height: number;
    rgbaBase64: string;
  }>;
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const base64Values = new Int8Array(128).fill(-1);
for (let index = 0; index < alphabet.length; index += 1) {
  base64Values[alphabet.charCodeAt(index)] = index;
}

function readRgba(base64: string, expectedBytes: number): Uint8Array {
  if (base64.length !== Math.ceil(expectedBytes / 3) * 4) {
    throw new Error('Unexpected photo pixel data length');
  }
  const bytes = new Uint8Array(expectedBytes);
  let offset = 0;
  for (let index = 0; index < base64.length; index += 4) {
    const a = base64Values[base64.charCodeAt(index)];
    const b = base64Values[base64.charCodeAt(index + 1)];
    const remaining = expectedBytes - offset;
    const c = remaining > 1 ? base64Values[base64.charCodeAt(index + 2)] : 0;
    const d = remaining > 2 ? base64Values[base64.charCodeAt(index + 3)] : 0;
    if (a === undefined || b === undefined || c === undefined || d === undefined ||
      (a | b | c | d) < 0 ||
      (remaining === 1 && base64.charCodeAt(index + 2) !== 61) ||
      (remaining <= 2 && base64.charCodeAt(index + 3) !== 61)) {
      throw new Error('Invalid photo pixel data');
    }
    bytes[offset++] = (a << 2) | (b >> 4);
    if (remaining > 1) bytes[offset++] = (b << 4) | (c >> 2);
    if (remaining > 2) bytes[offset++] = (c << 6) | d;
  }
  return bytes;
}

export async function decodeAndroidPhotoRegion(path: string, region: AndroidPhotoRegion) {
  const decoder = NativeModules.AssessmentPhotoDecoder as NativePhotoDecoder | undefined;
  if ((Platform.OS !== 'android' && Platform.OS !== 'ios') || !decoder) {
    throw new Error('Photo decoding is unavailable on this build');
  }
  const decoded = await decoder.decodeRegion(path, region);
  if (decoded.width !== region.width || decoded.height !== region.height) {
    throw new Error('Decoded photo region has unexpected dimensions');
  }
  return {
    width: decoded.width,
    height: decoded.height,
    pixels: readRgba(decoded.rgbaBase64, decoded.width * decoded.height * 4),
  };
}
