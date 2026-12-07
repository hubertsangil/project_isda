import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../theme';
import type { CompletedAssessment } from '../../../services/saveAssessmentV2';
import type { SavedHsiResult } from '../../../services/scoreAssessmentV2';
import { ConditionsStep } from '../ConditionsStep';
import { ResultsStep, limitingFactorFor } from '../ResultsStep';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function render(node: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider>{node}</ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return tree;
}

const textOf = (tree: ReactTestRenderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());

const SAMPLE_ASSESSMENT: CompletedAssessment = {
  surveyId: '11111111-1111-4111-8111-111111111111',
  capturedAt: '2026-12-07T08:30:00.000Z',
  latitude: 14.6,
  longitude: 121.05,
  gpsAccuracyM: 7.4,
  photoUri: 'file:///photos/11111111.jpg',
  fuClass: 11,
  hueAngle: 65.4,
  illumination: 'sunny',
  glareRatio: 0.08,
  temperatureC: 28,
  temperatureSource: 'assumed',
  salinityPpt: 0,
  salinitySource: 'assumed',
  waterBodyType: 'pond',
  hsiModelVersion: 'hsi-ts-1',
  opticsModelVersion: 'optics-wacodi-1',
  notes: 'Calm morning pond',
};

const TIED_RESULT: SavedHsiResult = {
  hsiModelVersion: 'hsi-ts-1',
  temperatureC: 28,
  salinityPpt: 0,
  allUnsuitable: false,
  recommendations: [
    { id: 'r1', speciesId: 'carp_common', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 1, tied: true },
    { id: 'r2', speciesId: 'catfish_african', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 2, tied: true },
    { id: 'r3', speciesId: 'snakehead_striped', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 3, tied: true },
    { id: 'r4', speciesId: 'tilapia_nile', profileVersion: 1, siTemperature: 1, siSalinity: 1, hsiScore: 1, suitabilityClass: 'highly', rank: 4, tied: true },
    { id: 'r5', speciesId: 'milkfish', profileVersion: 1, siTemperature: 1, siSalinity: 0.5, hsiScore: 0.7071, suitabilityClass: 'moderately', rank: 5, tied: false },
  ],
};

const ALL_UNSUITABLE_RESULT: SavedHsiResult = {
  hsiModelVersion: 'hsi-ts-1',
  temperatureC: 44,
  salinityPpt: 40,
  allUnsuitable: true,
  recommendations: [
    { id: 'u1', speciesId: 'carp_common', profileVersion: 1, siTemperature: 0, siSalinity: 0, hsiScore: 0, suitabilityClass: 'unsuitable', rank: 1, tied: true },
    { id: 'u2', speciesId: 'catfish_african', profileVersion: 1, siTemperature: 0, siSalinity: 0, hsiScore: 0, suitabilityClass: 'unsuitable', rank: 2, tied: true },
    { id: 'u3', speciesId: 'milkfish', profileVersion: 1, siTemperature: 0, siSalinity: 0.5, hsiScore: 0, suitabilityClass: 'unsuitable', rank: 3, tied: true },
    { id: 'u4', speciesId: 'snakehead_striped', profileVersion: 1, siTemperature: 0, siSalinity: 0, hsiScore: 0, suitabilityClass: 'unsuitable', rank: 4, tied: true },
    { id: 'u5', speciesId: 'tilapia_nile', profileVersion: 1, siTemperature: 0, siSalinity: 0, hsiScore: 0, suitabilityClass: 'unsuitable', rank: 5, tied: true },
  ],
};

describe('AssessmentFlow UI (FLOW-01 / FLOW-04)', () => {
  it('disables Save and score until water body, temperature, and salinity sources are confirmed', () => {
    const onSave = jest.fn();
    const tree = render(
      <ConditionsStep
        optical={{
          ok: true,
          fuClass: 11,
          hueAngle: 65.4,
          glareRatio: 0.08,
          darkRatio: 0.02,
          illumination: 'sunny',
          opticsModelVersion: 'optics-wacodi-1',
        }}
        busy={false}
        saveError={null}
        onRetake={jest.fn()}
        onSave={onSave}
      />,
    );

    const saveBtn = tree.root.find(
      n => n.props.accessibilityLabel === 'Save and score' && typeof n.props.onPress === 'function',
    );
    expect(saveBtn.props.disabled).toBe(true);
    expect(textOf(tree)).toContain('FU 11');
    ReactTestRenderer.act(() => tree.unmount());
  });

  it('renders five ranked species, tie notice, provenance, and local-save badge on ResultsStep', () => {
    const tree = render(
      <ResultsStep
        assessment={SAMPLE_ASSESSMENT}
        result={TIED_RESULT}
        recordState="local"
        onNewAssessment={jest.fn()}
        onDone={jest.fn()}
      />,
    );

    const out = textOf(tree);
    expect(out).toContain('Saved on this phone');
    expect(out).toContain('equally suitable');
    expect(out).toContain('FU 11');
    expect(out).toContain('hsi-ts-1');
    expect(out).toContain('optics-wacodi-1');
    expect(out).toContain('Calm morning pond');
    expect(out).not.toContain('limited by equally suitable');
    expect(out).not.toContain('Best match');
    ReactTestRenderer.act(() => tree.unmount());
  });

  it('names the lower suitability index as the limiting factor, and none at full suitability', () => {
    expect(limitingFactorFor(1, 1)).toBeNull();
    expect(limitingFactorFor(1, 0.5)).toBe('salinity');
    expect(limitingFactorFor(0.4, 0.8)).toBe('temperature');
    expect(limitingFactorFor(0.5, 0.5)).toBe('temperature and salinity');
    expect(limitingFactorFor(0, 0)).toBe('temperature and salinity');
  });

  it('shows the explicit No suitable species banner when allUnsuitable is true', () => {
    const tree = render(
      <ResultsStep
        assessment={SAMPLE_ASSESSMENT}
        result={ALL_UNSUITABLE_RESULT}
        recordState="pending"
        onNewAssessment={jest.fn()}
        onDone={jest.fn()}
      />,
    );

    const out = textOf(tree);
    expect(out).toContain('No suitable species');
    expect(out).toContain('Will back up when connected');
    ReactTestRenderer.act(() => tree.unmount());
  });
});
