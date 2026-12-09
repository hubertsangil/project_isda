module.exports = api => {
  const isTest = api.env('test');
  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      ...(isTest
      ? [] // Jest maps '@env' to jest/env.js so tests never read a developer's .env.
      : [
          [
            'module:react-native-dotenv',
            {
              moduleName: '@env',
              path: '.env',
              // Only these are inlined into the bundle; importing anything else fails the build.
              allowlist: ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
              allowUndefined: true,
            },
          ],
        ]),
      // Reanimated 4's worklets; must stay last.
      'react-native-worklets/plugin',
    ],
  };
};
