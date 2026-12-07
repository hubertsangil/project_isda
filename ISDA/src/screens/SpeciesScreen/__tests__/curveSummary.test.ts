import { bundledSpeciesProfiles } from '../../../services/seedProfilesV2';
import { getPresentationNotes, summarizeCurve } from '../curveSummary';

describe('summarizeCurve', () => {
  it('derives optimum and tolerance ranges for Nile tilapia temperature and salinity', () => {
    const tilapia = bundledSpeciesProfiles.find(p => p.id === 'tilapia_nile')!;
    expect(summarizeCurve(tilapia.temperature, '°C')).toEqual({
      optimum: '27–32 °C',
      tolerance: '14–38 °C',
      endpointNote: null,
    });
    expect(summarizeCurve(tilapia.salinity, 'ppt')).toEqual({
      optimum: '0–8 ppt',
      tolerance: '0–21.6 ppt',
      endpointNote: null,
    });
  });

  it('captures Milkfish 0.5 suitability at 0 ppt directly from the curve', () => {
    const milkfish = bundledSpeciesProfiles.find(p => p.id === 'milkfish')!;
    expect(summarizeCurve(milkfish.salinity, 'ppt')).toEqual({
      optimum: '10–32 ppt',
      tolerance: '0–70 ppt',
      endpointNote: 'At 0 ppt, suitability is 0.5 (partial tolerance).',
    });
  });

  it('reflects the updated Striped Snakehead 0–6 ppt optimum from #103', () => {
    const snakehead = bundledSpeciesProfiles.find(p => p.id === 'snakehead_striped')!;
    expect(summarizeCurve(snakehead.salinity, 'ppt')).toEqual({
      optimum: '0–6 ppt',
      tolerance: '0–15 ppt',
      endpointNote: null,
    });
  });

  it('shows open-ended ranges and end notes when a curve ends with SI > 0', () => {
    expect(summarizeCurve([[15, 0], [26, 1], [40, 1]], '°C')).toEqual({
      optimum: '≥ 26 °C',
      tolerance: '≥ 15 °C',
      endpointNote: 'At or above 40 °C, suitability stays 1.',
    });

    expect(summarizeCurve([[20, 1], [30, 1], [38, 0]], '°C')).toEqual({
      optimum: '≤ 30 °C',
      tolerance: '≤ 38 °C',
      endpointNote: 'At or below 20 °C, suitability stays 1.',
    });
  });

  it('trims leading and trailing flat SI = 0 plateaus from tolerance', () => {
    expect(summarizeCurve([[0, 0], [10, 0], [20, 1], [30, 1], [35, 0], [50, 0]], '°C')).toEqual({
      optimum: '20–30 °C',
      tolerance: '10–35 °C',
      endpointNote: null,
    });
  });

  it('lists separate SI = 1 stretches without hiding dips between peaks', () => {
    expect(summarizeCurve([[0, 0], [10, 1], [15, 0.4], [20, 1], [30, 0]], '°C')).toEqual({
      optimum: '10 °C, 20 °C',
      tolerance: '0–30 °C',
      endpointNote: null,
    });
  });

  it('returns presentation notes only for bundled v1 so future updates never drift', () => {
    expect(getPresentationNotes('milkfish', 1)).not.toBeNull();
    expect(getPresentationNotes('milkfish', 2)).toBeNull();
  });
});
