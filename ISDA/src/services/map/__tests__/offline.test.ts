/** Offline map areas (#95): planning within OpenFreeMap's limits, and the download lifecycle. */
import RNFS from 'react-native-fs';
import type { OfflinePack, OfflinePackStatus } from '@maplibre/maplibre-react-native';
import { mapProvider, offlineTerms } from '../mapProvider';
import {
  areaName,
  countTiles,
  covers,
  formatBytes,
  latToTileY,
  lonToTileX,
  MAX_PLANNED_TILES,
  planRegion,
  type Bounds,
} from '../offlineRegion';
import { createOfflineAreas, FREE_SPACE_RESERVE_BYTES, type SavedArea } from '../offlineAreas';

/** Around Taal Lake, ~20 × 20 km. */
const TAAL: Bounds = [120.9, 13.9, 121.1, 14.1];

describe('planning', () => {
  test('slippy-map tile indices', () => {
    expect(lonToTileX(-180, 3)).toBe(0);
    expect(lonToTileX(180, 3)).toBe(7);
    expect(latToTileY(85, 1)).toBe(0);
    expect(latToTileY(-85, 1)).toBe(1);
    expect(lonToTileX(0, 14)).toBe(8192);
    expect(latToTileY(0, 14)).toBe(8192);
    // Taal Lake at z14, worked by hand: x = (301/360)·16384 = 13698.8; y = (1 − ln(tan 14° + sec 14°)/π)/2 · 16384 = 7548.4.
    expect(lonToTileX(121.0, 14)).toBe(13698);
    expect(latToTileY(14.0, 14)).toBe(7548);
  });

  test('counts every zoom from 6 to the source max zoom', () => {
    // 0.2° is 9.1 tiles across and 9.4 tiles down at z14, so 10 × 11 tiles once edges are counted.
    expect(countTiles(TAAL, 14, 14)).toBe(10 * 11);
    expect(countTiles(TAAL)).toBeGreaterThan(countTiles(TAAL, 14, 14));
  });

  test('a field-sized area fits one download; a province-sized one does not', () => {
    const plan = planRegion(TAAL);
    expect(plan).toMatchObject({ ok: true, minZoom: 6, maxZoom: mapProvider.sourceMaxZoom });
    if (!plan.ok) throw new Error('expected a plan');
    expect(plan.tiles).toBeLessThanOrEqual(offlineTerms.maxTiles);
    expect(plan.estimatedBytes).toBeLessThan(offlineTerms.maxBytes);

    const luzon = planRegion([119.5, 12.5, 124.5, 18.5]);
    expect(luzon).toMatchObject({ ok: false, reason: 'tooLarge' });
    expect(MAX_PLANNED_TILES).toBeLessThanOrEqual(offlineTerms.maxTiles);
  });

  test('refuses bounds that are not one sensible area', () => {
    expect(planRegion([121, 14, 120, 15])).toEqual({ ok: false, reason: 'invalid' });
    expect(planRegion([NaN, 14, 121, 15])).toEqual({ ok: false, reason: 'invalid' });
    expect(planRegion([170, 14, 190, 15])).toEqual({ ok: false, reason: 'invalid' });
  });

  test('helpers', () => {
    expect(covers(TAAL, [120.95, 13.95, 121.05, 14.05])).toBe(true);
    expect(covers(TAAL, [120.95, 13.95, 121.2, 14.05])).toBe(false);
    expect(formatBytes(84 * 1024 * 1024)).toBe('84 MB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB');
    expect(formatBytes(900 * 1024)).toBe('900 KB');
    expect(areaName(TAAL)).toBe('Area near 14.00° N, 121.00° E');
  });
});

describe('saved areas', () => {
  type Listener = (pack: OfflinePack, status: OfflinePackStatus) => void;
  type ErrorListener = (pack: OfflinePack, error: { id: string; message: string }) => void;

  const status = (over: Partial<OfflinePackStatus> = {}): OfflinePackStatus => ({
    id: 'p1',
    state: 'active',
    percentage: 0,
    completedResourceCount: 0,
    completedResourceSize: 0,
    completedTileCount: 0,
    completedTileSize: 0,
    requiredResourceCount: 100,
    ...over,
  });

  function setup({ online = true, free = 10 * 1024 ** 3 } = {}) {
    let current = status();
    const pack = {
      id: 'p1',
      bounds: TAAL,
      metadata: {} as Record<string, unknown>,
      status: jest.fn(async () => current),
      resume: jest.fn(async () => undefined),
      pause: jest.fn(async () => undefined),
    } as unknown as OfflinePack & { pause: jest.Mock; resume: jest.Mock };
    const foreign = { ...pack, id: 'other', metadata: { name: 'Not ours' } } as unknown as OfflinePack;
    let onProgress: Listener = () => undefined;
    let onError: ErrorListener = () => undefined;
    const manager = {
      createPack: jest.fn(async (options: { metadata: Record<string, unknown> }, p: Listener, e: ErrorListener) => {
        pack.metadata = options.metadata;
        onProgress = p;
        onError = e;
        return pack;
      }),
      getPacks: jest.fn(async () => [pack, foreign]),
      getPack: jest.fn(async () => pack),
      deletePack: jest.fn(async () => undefined),
      addListener: jest.fn(async () => undefined),
      removeListener: jest.fn(),
    };
    const areas = createOfflineAreas({ manager: manager as never, isOnline: async () => online, freeSpace: async () => free });
    const progress = (s: Partial<OfflinePackStatus>) => {
      current = status(s);
      onProgress(pack, current);
    };
    return { areas, manager, pack, progress, fail: (message: string) => onError(pack, { id: 'p1', message }) };
  }

  const plan = () => {
    const p = planRegion(TAAL);
    if (!p.ok) throw new Error('expected a plan');
    return p;
  };

  test('downloads with the provider style, records what it is, and reports progress to completion', async () => {
    const { areas, manager, progress } = setup();
    const seen: SavedArea[] = [];
    await areas.download(plan(), 'Taal', a => seen.push(a));

    expect(manager.createPack).toHaveBeenCalledWith(
      expect.objectContaining({ mapStyle: mapProvider.styleUrl, bounds: TAAL, minZoom: 6, maxZoom: 14, metadata: expect.objectContaining({ app: 'linaw', name: 'Taal' }) }),
      expect.any(Function),
      expect.any(Function),
    );
    progress({ percentage: 40, completedResourceSize: 4e6 });
    progress({ state: 'complete', percentage: 100, completedResourceSize: 9e6 });
    expect(seen.map(a => a.state)).toEqual(['downloading', 'downloading', 'complete']);
    expect(seen[2]).toMatchObject({ percentage: 100, bytes: 9e6 });
  });

  test('will not start offline, without room to spare, or past the provider cap', async () => {
    await expect(setup({ online: false }).areas.download(plan(), 'x')).rejects.toMatchObject({ reason: 'offline' });
    const tight = plan().estimatedBytes + FREE_SPACE_RESERVE_BYTES - 1;
    await expect(setup({ free: tight }).areas.download(plan(), 'x')).rejects.toMatchObject({ reason: 'noSpace' });
    const big = { ...plan(), tiles: offlineTerms.maxTiles + 1 };
    const { areas, manager } = setup();
    await expect(areas.download(big, 'x')).rejects.toMatchObject({ reason: 'tooLarge' });
    expect(manager.createPack).not.toHaveBeenCalled();
  });

  test('stops at the provider’s 50 MB cap and will not resume past it', async () => {
    const { areas, pack, progress } = setup();
    const seen: SavedArea[] = [];
    await areas.download(plan(), 'Taal', a => seen.push(a));
    progress({ percentage: 80, completedResourceSize: offlineTerms.maxBytes + 1 });
    expect(pack.pause).toHaveBeenCalled();
    expect(seen[seen.length - 1].state).toBe('sizeLimit');
    await expect(areas.resume('p1')).rejects.toMatchObject({ reason: 'tooLarge' });
  });

  test('an oversized pack stays blocked after restarting the app', async () => {
    const { areas, manager, pack, progress } = setup();
    await areas.download(plan(), 'Taal');
    progress({ state: 'inactive', completedResourceSize: offlineTerms.maxBytes + 1 });
    const reopened = createOfflineAreas({
      manager: manager as never,
      isOnline: async () => true,
      freeSpace: async () => 10 * 1024 ** 3,
    });
    expect(await reopened.list()).toMatchObject([{ state: 'sizeLimit' }]);
    await expect(reopened.resume('p1')).rejects.toMatchObject({ reason: 'tooLarge' });
    expect(pack.resume).not.toHaveBeenCalled();
  });

  test('a finished pack stays usable even if it ended just over the cap', async () => {
    const { areas, progress } = setup();
    await areas.download(plan(), 'Taal');
    progress({ state: 'complete', percentage: 100, completedResourceSize: offlineTerms.maxBytes + 1 });
    expect(await areas.list()).toMatchObject([{ state: 'complete', percentage: 100 }]);
  });

  test('an unreachable provider stops the download; resume picks it up again', async () => {
    const { areas, pack, progress, fail } = setup();
    const seen: SavedArea[] = [];
    await areas.download(plan(), 'Taal', a => seen.push(a));
    progress({ percentage: 30 });
    progress({ state: 'inactive', percentage: 30 });
    fail('Network unreachable');
    fail('Another in-flight request also failed');
    await new Promise(r => setImmediate(r));
    expect(pack.pause).toHaveBeenCalledTimes(1);
    progress({ state: 'active', percentage: 30 });
    expect(seen[seen.length - 1]).toMatchObject({ state: 'failed', percentage: 30 });

    await areas.resume('p1');
    expect(pack.resume).toHaveBeenCalled();
  });

  test('lists only Linaw’s areas; removing one deletes map tiles only', async () => {
    const { areas, manager, progress } = setup();
    await areas.download(plan(), 'Taal');
    progress({ state: 'complete', percentage: 100, completedResourceSize: 5e6 });
    const list = await areas.list();
    expect(list.map(a => a.name)).toEqual(['Taal']);
    expect(list[0]).toMatchObject({ state: 'complete', bytes: 5e6 });

    (RNFS.unlink as jest.Mock).mockClear();
    await areas.remove('p1');
    expect(manager.deletePack).toHaveBeenCalledWith('p1');
    expect(RNFS.unlink).not.toHaveBeenCalled();
  });
});
