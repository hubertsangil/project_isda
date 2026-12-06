import type { Transaction } from '@op-engineering/op-sqlite';
import { buildSurveyGeoJson } from './exportGeoJson';

const survey = {
  survey_id: 'survey-a',
  owner_uid: 'owner-a',
  captured_at: '2026-12-06T02:00:00.000Z',
  longitude: 121.05,
  latitude: 14.58,
  gps_accuracy_m: 5,
  fu_class: 7,
  hue_angle: 105.42,
  illumination: 'sunny',
  glare_ratio: 0.02,
  water_temp_c: 28,
  water_temp_source: 'assumed',
  salinity_ppt: 0,
  salinity_source: 'measured',
  water_body_type: 'pond',
  notes: 'Near the shore',
  hsi_model_version: 'hsi-ts-1',
  optics_model_version: 'optics-wacodi-1',
  photo_uri: '/device/private.jpg',
  access_token: 'private-token',
};

const recommendation = {
  species_id: 'milkfish',
  common_name: 'Milkfish',
  profile_version: 1,
  si_temperature: 1,
  si_salinity: 0.5,
  hsi_score: Math.sqrt(0.5),
  suitability_class: 'moderately',
  rank: 5,
  tied: 0,
};

function fixtureDb(savedSurvey = survey) {
  const execute: Transaction['execute'] = jest.fn(async (sql, params) => ({
    rowsAffected: 0,
    rows: sql.includes('FROM survey_recommendations')
      ? [recommendation]
      : params?.[0] === savedSurvey.owner_uid && params?.[1] === savedSurvey.survey_id
        ? [savedSurvey]
        : [],
  }));
  const transaction = (callback: (tx: Transaction) => Promise<void>) => callback({
    execute,
    commit: () => ({rows: [], rowsAffected: 0}),
    rollback: () => ({rows: [], rowsAffected: 0}),
  });
  return {transaction, execute};
}

test('exports an owned selection as RFC 7946 points with saved provenance', async () => {
  const db = fixtureDb();
  const collection = await buildSurveyGeoJson(db, 'owner-a', ['survey-a', 'survey-a']);

  expect(collection.type).toBe('FeatureCollection');
  expect(collection.features).toHaveLength(1);
  expect(collection.features[0]).toMatchObject({
    type: 'Feature',
    id: 'survey-a',
    geometry: {type: 'Point', coordinates: [121.05, 14.58]},
    properties: {
      captured_at: survey.captured_at,
      water_temp_source: 'assumed',
      salinity_source: 'measured',
      notes: 'Near the shore',
      hsi_model_version: 'hsi-ts-1',
      recommendations: [{...recommendation, tied: false}],
    },
  });
  const json = JSON.stringify(collection);
  for (const privateValue of ['owner_uid', 'owner-a', 'photo_uri', '/device/private.jpg', 'access_token', 'private-token']) {
    expect(json).not.toContain(privateValue);
  }
});

test('rejects a missing or foreign ID instead of exporting a partial selection', async () => {
  await expect(buildSurveyGeoJson(fixtureDb(), 'owner-a', ['survey-a', 'foreign']))
    .rejects.toThrow('unavailable');
  await expect(buildSurveyGeoJson(fixtureDb(), 'owner-b', ['survey-a']))
    .rejects.toThrow('unavailable');
});

test('rejects empty selections and invalid stored coordinates', async () => {
  await expect(buildSurveyGeoJson(fixtureDb(), 'owner-a', [])).rejects.toThrow('Select');
  await expect(buildSurveyGeoJson(fixtureDb({...survey, latitude: 100}), 'owner-a', ['survey-a']))
    .rejects.toThrow('coordinates');
});
