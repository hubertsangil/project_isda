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
