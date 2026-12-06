import type { Transaction } from '@op-engineering/op-sqlite';

// Profile version 1 from docs/SCIENCE_MODEL.md.
export const BUNDLED_PROFILE_VERSION = 1;

export const bundledSpeciesProfiles = [
  {
    id: 'tilapia_nile',
    commonName: 'Nile Tilapia',
    localName: 'Tilapia',
    scientificName: 'Oreochromis niloticus',
    temperature: [[14, 0], [27, 1], [32, 1], [38, 0]],
    salinity: [[0, 1], [8, 1], [21.6, 0]],
    citations: [
      'https://doi.org/10.1111/raq.12331',
      'https://doi.org/10.1007/s00484-022-02347-6',
      'https://doi.org/10.1016/S0044-8486(96)01360-9',
      'https://ija.scholasticahq.com/article/20590.pdf',
      'https://www.fishbase.se/summary/Oreochromis-niloticus.html',
    ],
  },
  {
    id: 'milkfish',
    commonName: 'Milkfish',
    localName: 'Bangus',
    scientificName: 'Chanos chanos',
    temperature: [[15, 0], [26, 1], [32, 1], [40, 0]],
    salinity: [[0, 0.5], [10, 1], [32, 1], [70, 0]],
    citations: [
      'https://www.seafdec.org.ph/milkfish/',
      'https://www.fao.org/4/ac282e/ac282e04.htm',
      'https://www.fishbase.se/summary/Chanos-chanos.html',
      'https://doi.org/10.1111/j.1439-0426.2006.00698.x',
      'https://digitalarchive.worldfishcenter.org/server/api/core/bitstreams/13983fef-7a56-4b77-9528-a2b10ddde071/content#page=32',
    ],
  },
  {
    id: 'catfish_african',
    commonName: 'African Catfish',
    localName: 'Hito',
    scientificName: 'Clarias gariepinus',
    temperature: [[8, 0], [26, 1], [33, 1], [35, 0]],
    salinity: [[0, 1], [4, 1], [12, 0]],
    citations: [
      'https://doi.org/10.3390/ani11123497',
      'https://doi.org/10.22144/ctu.jen.2021.012',
      'https://doi.org/10.1007/s11356-022-19702-0',
      'https://www.fishbase.se/summary/Clarias-gariepinus.html',
    ],
  },
  {
    id: 'snakehead_striped',
    commonName: 'Striped Snakehead',
    localName: 'Dalag',
    scientificName: 'Channa striata',
    temperature: [[13, 0], [27, 1], [33, 1], [37, 0]],
    salinity: [[0, 1], [6, 1], [15, 0]],
    citations: [
      'https://doi.org/10.22144/ctu.jen.2021.012',
      'https://doi.org/10.22146/jfs.90616',
      'https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/49',
      'https://doi.org/10.22144/ctu.jvn.2019.051',
      'https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/3636',
    ],
  },
  {
    id: 'carp_common',
    commonName: 'Common Carp',
    localName: 'Carpa',
    scientificName: 'Cyprinus carpio',
    temperature: [[5, 0], [20, 1], [28, 1], [34.5, 0]],
    salinity: [[0, 1], [2, 1], [6, 0]],
    citations: ['https://pubs.usgs.gov/publication/fwsobs82_10_12'],
  },
] as const;

export async function seedProfilesV2(tx: Pick<Transaction, 'execute'>): Promise<void> {
  const publishedAt = '2026-12-06T00:00:00+08:00';
  for (const profile of bundledSpeciesProfiles) {
    await tx.execute(
      `INSERT INTO species_profiles (
        species_id, profile_version, common_name, local_name, scientific_name,
        temperature_breakpoints, salinity_breakpoints, citations, published_at, is_current
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        profile.id,
        BUNDLED_PROFILE_VERSION,
        profile.commonName,
        profile.localName,
        profile.scientificName,
        JSON.stringify(profile.temperature),
        JSON.stringify(profile.salinity),
        JSON.stringify(profile.citations),
        publishedAt,
      ],
    );
  }
}
