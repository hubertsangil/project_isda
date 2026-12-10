/**
 * @format
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ComponentGalleryScreen } from '../../screens/ComponentGallery/ComponentGalleryScreen';
import { SpeciesRow, Text } from '..';
import { ThemeProvider, classifyScore, formatScore, projectRelease, rubberBand, typography } from '../../theme';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
// The gallery's water keeps moving for as long as it's mounted.
afterEach(() => {
  ReactTestRenderer.act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

const renderIn = (node: React.ReactElement) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);
  });
  mounted.push(tree);
  return tree;
};

test('gallery renders every component', () => {
  const tree = renderIn(<ComponentGalleryScreen />);
  const text = JSON.stringify(tree.toJSON());
  for (const s of ['Save survey', 'Edit conditions', 'Not saved yet', 'Saved on this phone', 'Tilapia', 'Best match', 'No assessments yet', 'Finding location']) {
    expect(text).toContain(s);
  }
});

test.each(['light', 'dark'] as const)('kit renders in %s', scheme => {
  const tree = renderIn(
    <ThemeProvider scheme={scheme}>
      <SpeciesRow rank={2} name="Hito" commonName="African Catfish" score={0.61} limitingFactor="cloudiness" />
      <Text variant="caption">Assumed</Text>
    </ThemeProvider>,
  );
  expect(JSON.stringify(tree.toJSON())).toContain('Moderately suitable');
});

test('suitability thresholds follow the spec', () => {
  expect(classifyScore(0.75)).toBe('highly');
  expect(classifyScore(0.74)).toBe('moderately');
  expect(classifyScore(0.5)).toBe('moderately');
  expect(classifyScore(0.49)).toBe('marginally');
  expect(classifyScore(0.25)).toBe('marginally');
  expect(classifyScore(0.24)).toBe('unsuitable');
  expect(formatScore(0)).toBe('0.00');
});

test('type ramp tracking is size-specific', () => {
  expect(typography.largeTitle.letterSpacing).toBeCloseTo(-0.75, 2);
  expect(typography.body.letterSpacing).toBe(0);
  expect(typography.body.fontSize).toBeGreaterThanOrEqual(18);
});

test('gesture math', () => {
  expect(projectRelease(100, 0)).toBe(100);
  expect(projectRelease(100, 1000)).toBeCloseTo(599, 0);
  expect(Math.abs(rubberBand(200, 400))).toBeLessThan(200);
});
