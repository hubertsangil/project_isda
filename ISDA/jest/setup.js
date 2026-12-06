/* global jest */
// Skia draws natively; in Jest render its primitives as plain host elements so
// component trees (icons, suitability glyphs) can be rendered and asserted on.
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const primitive = name => props => React.createElement(name, props, props.children);
  return {
    Canvas: primitive('SkiaCanvas'),
    Group: primitive('SkiaGroup'),
    Path: primitive('SkiaPath'),
    Circle: primitive('SkiaCircle'),
    RoundedRect: primitive('SkiaRoundedRect'),
  };
});
