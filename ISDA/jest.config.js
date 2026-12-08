module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest/setup.js'],
  // Reanimated 4 runs its web implementation under Jest; its resolver picks those files.
  resolver: 'react-native-reanimated/jest/resolver',
  // react-native-dotenv is off under Jest (see babel.config.js); '@env' resolves to a stub.
  moduleNameMapper: { '^@env$': '<rootDir>/jest/env.js' },
  // React Navigation ships ESM; let Babel transform it along with React Native.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-reanimated|react-native-worklets)/)',
  ],
};
