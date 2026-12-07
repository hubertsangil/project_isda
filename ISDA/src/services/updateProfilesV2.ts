import type { DB, Transaction } from '@op-engineering/op-sqlite';
import { validateProfileCurve } from './profileCurve';

function nonEmptyText(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('A profile is missing required text');
  }
  return value.trim();
}

function prepareProfile(input: unknown) {
  if (!input || typeof input !== 'object') throw new Error('Invalid species profile');
  const profile = input as Record<string, unknown>;
  const version = profile.profile_version;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) {
    throw new Error('Invalid species profile version');
  }
  const temperature = validateProfileCurve(profile.temperature_breakpoints);
  const salinity = validateProfileCurve(profile.salinity_breakpoints);
  const {citations} = profile;
  if (!Array.isArray(citations) || citations.length === 0 ||
    citations.some(url => typeof url !== 'string' || !/^https:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(url))) {
    throw new Error('A profile requires HTTPS source links');
  }
  const publishedAt = nonEmptyText(profile.published_at);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(publishedAt) ||
    !Number.isFinite(Date.parse(publishedAt))
  ) {
    throw new Error('Invalid profile publication time');
  }
  return {
    id: nonEmptyText(profile.species_id),
    version,
    commonName: nonEmptyText(profile.common_name),
    localName: nonEmptyText(profile.local_name),
    scientificName: nonEmptyText(profile.scientific_name),
    temperature,
    salinity,
    citations: citations as string[],
    publishedAt,
  };
}

export async function readCurrentProfilesV2(db: Pick<Transaction, 'execute'>) {
  const {rows} = await db.execute(
    `SELECT species_id, profile_version, common_name, local_name, scientific_name,
            temperature_breakpoints, salinity_breakpoints, citations, published_at
     FROM species_profiles WHERE is_current = 1 ORDER BY common_name, species_id`,
  );
  if (rows.length !== 5) throw new Error('Five current species profiles are required');
  const profiles = rows.map(row => prepareProfile({
    ...row,
    temperature_breakpoints: JSON.parse(String(row.temperature_breakpoints)),
    salinity_breakpoints: JSON.parse(String(row.salinity_breakpoints)),
    citations: JSON.parse(String(row.citations)),
  }));
  if (new Set(profiles.map(profile => profile.id)).size !== 5) {
    throw new Error('Five distinct current species profiles are required');
  }
  return profiles;
}

export async function applyProfileUpdateV2(db: Pick<DB, 'transaction'>, payload: unknown): Promise<void> {
  if (!Array.isArray(payload) || payload.length !== 5) {
    throw new Error('An update requires five species profiles');
  }
  const profiles = Array.from(payload, prepareProfile);
  if (new Set(profiles.map(profile => profile.id)).size !== 5) {
    throw new Error('An update requires five distinct species profiles');
  }
  await db.transaction(async tx => {
    const {rows} = await tx.execute(
      'SELECT species_id, profile_version FROM species_profiles WHERE is_current = 1',
    );
    const current = new Map(rows.map(row => [row.species_id, row.profile_version]));
    const replacements = profiles.map(profile => {
      const previousVersion = current.get(profile.id);
      if (current.size !== 5 || typeof previousVersion !== 'number' || profile.version <= previousVersion) {
        throw new Error('Every species must have a newer profile version');
      }
      return {profile, previousVersion};
    });

    const retiredAt = new Date().toISOString();
    for (const {profile, previousVersion} of replacements) {
      await tx.execute(
        `UPDATE species_profiles SET is_current = 0, retired_at = ?
         WHERE species_id = ? AND profile_version = ? AND is_current = 1`,
        [retiredAt, profile.id, previousVersion],
      );
      await tx.execute(
        `INSERT INTO species_profiles (
          species_id, profile_version, common_name, local_name, scientific_name,
          temperature_breakpoints, salinity_breakpoints, citations, published_at, is_current
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          profile.id, profile.version, profile.commonName, profile.localName, profile.scientificName,
          JSON.stringify(profile.temperature), JSON.stringify(profile.salinity),
          JSON.stringify(profile.citations), profile.publishedAt,
        ],
      );
    }
  });
}
