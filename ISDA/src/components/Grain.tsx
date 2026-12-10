import React from 'react';
import { PixelRatio } from 'react-native';
import { Fill, Shader, Skia } from '@shopify/react-native-skia';

/** Light and dark specks, one per `size` pt square. A sine-free hash: sines band on some phone GPUs. */
const effect = Skia.RuntimeEffect.Make(`
uniform float amount;
uniform float size;
float hash(float2 p) {
  float3 q = fract(float3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
half4 main(float2 p) {
  float n = hash(floor(p / size)) - 0.5;
  half a = half(abs(n) * 2.0 * amount);
  return n > 0.0 ? half4(a) : half4(0.0, 0.0, 0.0, a);
}`);
// Whole device pixels (2 on most phones), or the specks come out uneven.
const GRAIN = { amount: 0.14, size: Math.max(1, Math.round(PixelRatio.get() * 0.67)) / PixelRatio.get() };

/**
 * The illustrations' grain (DESIGN_SYSTEM §11). Put it last in a Canvas: srcATop
 * lays it only where the picture has drawn, never on the surface behind it.
 */
export function Grain() {
  return effect ? (
    <Fill blendMode="srcATop">
      <Shader source={effect} uniforms={GRAIN} />
    </Fill>
  ) : null;
}
