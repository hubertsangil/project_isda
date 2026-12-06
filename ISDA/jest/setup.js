/* global jest */
// Skia draws natively; in Jest render its primitives as plain host elements so
// component trees (icons, suitability glyphs) can be rendered and asserted on.
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const primitive = name => props =>
    React.createElement(name, props, props.children);
  return {
    Canvas: primitive('SkiaCanvas'),
    Group: primitive('SkiaGroup'),
    Path: primitive('SkiaPath'),
    Circle: primitive('SkiaCircle'),
    RoundedRect: primitive('SkiaRoundedRect'),
  };
});

// No keychain in Jest: an in-memory store with the same API.
jest.mock('react-native-keychain', () => {
  const items = new Map();
  return {
    ACCESSIBLE: {
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY:
        'AccessibleAfterFirstUnlockThisDeviceOnly',
    },
    setGenericPassword: jest.fn(async (username, password, options = {}) => {
      items.set(options.service, {
        username,
        password,
        service: options.service,
      });
      return { service: options.service, storage: 'mock' };
    }),
    getGenericPassword: jest.fn(
      async (options = {}) => items.get(options.service) ?? false,
    ),
    resetGenericPassword: jest.fn(async (options = {}) =>
      items.delete(options.service),
    ),
  };
});
