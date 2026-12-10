/* global jest */
// Skia draws natively; in Jest render its primitives as plain host elements so
// component trees (icons, suitability glyphs) can be rendered and asserted on.
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const primitive = name => props =>
    React.createElement(name, props, props.children);
  return {
    Canvas: primitive('SkiaCanvas'),
    // A group's `layer` is a Paint element: render it as a child, not a prop, so trees still serialise.
    Group: ({ layer, children, ...props }) =>
      React.createElement('SkiaGroup', props, layer, children),
    Path: primitive('SkiaPath'),
    Circle: primitive('SkiaCircle'),
    RoundedRect: primitive('SkiaRoundedRect'),
    Paint: primitive('SkiaPaint'),
    Shadow: primitive('SkiaShadow'),
    // Lotties: the player is a stand-in that only keeps the file it was given.
    Skottie: primitive('SkiaSkottie'),
    Skia: { Skottie: { Make: json => ({ json }) }, RuntimeEffect: { Make: () => ({}) } },
    LinearGradient: primitive('SkiaLinearGradient'),
    vec: (x, y) => ({ x, y }),
    Fill: primitive('SkiaFill'),
    Shader: primitive('SkiaShader'),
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

// No file system in Jest: an in-memory react-native-fs. Tests can reach the
// files through RNFS.__files (path -> { content, mtime }) and clear them with __reset().
jest.mock('react-native-fs', () => {
  const files = new Map();
  const dirs = new Set();
  const enoent = p => Object.assign(new Error(`ENOENT: ${p}`), { code: 'ENOENT' });
  const childrenOf = dir =>
    [...files.keys()].filter(p => p.startsWith(`${dir}/`) && !p.slice(dir.length + 1).includes('/'));
  const api = {
    DocumentDirectoryPath: '/data/docs',
    CachesDirectoryPath: '/data/cache',
    __files: files,
    __reset: () => {
      files.clear();
      dirs.clear();
    },
    mkdir: jest.fn(async p => {
      dirs.add(p);
    }),
    exists: jest.fn(
      async p => files.has(p) || dirs.has(p) || [...files.keys()].some(f => f.startsWith(`${p}/`)),
    ),
    writeFile: jest.fn(async (p, content) => {
      files.set(p, { content, mtime: new Date() });
    }),
    readFile: jest.fn(async p => {
      if (!files.has(p)) throw enoent(p);
      return files.get(p).content;
    }),
    moveFile: jest.fn(async (from, to) => {
      if (!files.has(from)) throw enoent(from);
      files.set(to, files.get(from));
      files.delete(from);
    }),
    unlink: jest.fn(async p => {
      if (!files.has(p)) throw enoent(p);
      files.delete(p);
    }),
    readDir: jest.fn(async dir =>
      childrenOf(dir).map(p => ({
        path: p,
        name: p.slice(dir.length + 1),
        mtime: files.get(p).mtime,
        size: 0,
        isFile: () => true,
        isDirectory: () => false,
      })),
    ),
    stat: jest.fn(async p => {
      if (!files.has(p)) throw enoent(p);
      return { mtime: files.get(p).mtime, isFile: () => true };
    }),
  };
  return { __esModule: true, default: api, ...api };
});

// MapLibre draws natively: in Jest the map and its children are plain host
// elements, and the offline manager is an in-memory stand-in.
jest.mock('@maplibre/maplibre-react-native', () => {
  const React = require('react');
  // One shared handle, so tests can read the camera moves the map asked for.
  const handle = {
    getBounds: async () => [120.9, 13.9, 121.1, 14.1],
    fitBounds: jest.fn(),
    flyTo: jest.fn(),
    jumpTo: jest.fn(),
  };
  const host = name =>
    React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => handle);
      return React.createElement(name, props, props.children);
    });
  return {
    __camera: handle,
    Map: host('MLMap'),
    Camera: host('MLCamera'),
    Marker: host('MLMarker'),
    TransformRequestManager: { addHeader: jest.fn(() => 'h') },
    OfflineManager: {
      createPack: jest.fn(),
      getPacks: jest.fn(async () => []),
      getPack: jest.fn(),
      deletePack: jest.fn(async () => undefined),
      addListener: jest.fn(async () => undefined),
      removeListener: jest.fn(),
    },
  };
});

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(async () => ({ success: true, message: '' })) },
}));

// NetInfo's own Jest stand-in (online); tests that need offline mock it themselves.
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// Use Node's UUID generator for the native app's ESM-only UUID dependency.
jest.mock('uuid', () => ({ v4: require('node:crypto').randomUUID }));

// Reanimated 4 under Jest (with the resolver in jest.config.js): animations run on fake timers' clock.
require('react-native-reanimated').setUpTests();

// Synchronizables need the native worklets runtime. In Jest a plain holder with
// the same read and write calls is enough for code that only throttles with one.
jest.mock('react-native-worklets', () => {
  const actual = jest.requireActual('react-native-worklets');
  return {
    ...actual,
    createSynchronizable: initial => {
      let value = initial;
      return {
        getDirty: () => value,
        getBlocking: () => value,
        setBlocking: next => {
          value = typeof next === 'function' ? next(value) : next;
        },
      };
    },
  };
});

// Nitro's runtime is native-only. Its `callback` just marks a JS function as one a
// Nitro view may call (hybridRef, view events), so under Jest it is the function itself.
jest.mock('react-native-nitro-modules', () => ({ callback: fn => fn }));
