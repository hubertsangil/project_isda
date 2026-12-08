/**
 * Saved map areas (#95): download, watch, resume and remove MapLibre offline
 * packs within the provider's terms (mapProvider.offlineTerms).
 *
 * Map tiles hold no survey data. Removing an area only frees tiles: surveys
 * and photos live in the app database and photo folder, which this never touches.
 */

import NetInfo from '@react-native-community/netinfo';
import RNFS from 'react-native-fs';
import {
  OfflineManager,
  type OfflinePack,
  type OfflinePackError,
  type OfflinePackStatus,
} from '@maplibre/maplibre-react-native';
import { configureMapRequests, mapProvider, offlineTerms } from './mapProvider';
import { isValidBounds, type Bounds, type RegionPlan } from './offlineRegion';

/** Room left for photos and the database after a download (NFR-06). */
export const FREE_SPACE_RESERVE_BYTES = 200 * 1024 * 1024;

export type SavedAreaState = 'downloading' | 'paused' | 'complete' | 'failed' | 'sizeLimit';

export interface SavedArea {
  id: string;
  name: string;
  bounds: Bounds;
  createdAt: string;
  state: SavedAreaState;
  /** 0–100. */
  percentage: number;
  /** Bytes on the phone so far. */
  bytes: number;
  /** The size we planned for, before downloading. */
  estimatedBytes: number;
}

export type AreaListener = (area: SavedArea) => void;

export class OfflineAreaError extends Error {
  constructor(
    readonly reason: 'offline' | 'noSpace' | 'tooLarge' | 'invalid' | 'failed',
    message: string,
  ) {
    super(message);
    this.name = 'OfflineAreaError';
  }
}

type Manager = Pick<
  typeof OfflineManager,
  'createPack' | 'getPacks' | 'getPack' | 'deletePack' | 'addListener' | 'removeListener'
>;

export interface OfflineAreasDeps {
  manager: Manager;
  isOnline: () => Promise<boolean>;
  freeSpace: () => Promise<number>;
}

export interface OfflineAreas {
  list(): Promise<SavedArea[]>;
  download(plan: Extract<RegionPlan, { ok: true }>, name: string, listener?: AreaListener): Promise<SavedArea>;
  resume(id: string): Promise<void>;
  pause(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  /** Live updates for one area; returns the unsubscribe. */
  watch(id: string, listener: AreaListener): () => void;
}

const META_APP = 'linaw';

function metaOf(pack: OfflinePack) {
  const m = pack.metadata ?? {};
  return {
    name: typeof m.name === 'string' ? m.name : 'Saved area',
    createdAt: typeof m.createdAt === 'string' ? m.createdAt : '',
    estimatedBytes: typeof m.estimatedBytes === 'number' ? m.estimatedBytes : 0,
  };
}

export function createOfflineAreas(deps: OfflineAreasDeps): OfflineAreas {
  const listeners = new Map<string, Set<AreaListener>>();
  /** Why a pack stopped, known only for this app run; otherwise an incomplete pack is "paused". */
  const stopped = new Map<string, 'failed' | 'sizeLimit'>();
  const pausing = new Map<string, Promise<void>>();
  const observed = new Set<string>();

  const toArea = (pack: OfflinePack, status: OfflinePackStatus | null): SavedArea => {
    const meta = metaOf(pack);
    const bytes = status?.completedResourceSize ?? 0;
    const complete = status?.state === 'complete';
    // A finished pack is usable whatever its size. An unfinished one over the cap stays blocked,
    // also after a restart, when `stopped` is empty again.
    const state: SavedAreaState = complete
      ? 'complete'
      : bytes > offlineTerms.maxBytes || stopped.get(pack.id) === 'sizeLimit'
        ? 'sizeLimit'
        : stopped.get(pack.id) ?? (status?.state === 'active' ? 'downloading' : 'paused');
    return {
      id: pack.id,
      name: meta.name,
      bounds: pack.bounds as Bounds,
      createdAt: meta.createdAt,
      state,
      percentage: complete ? 100 : Math.max(0, Math.min(100, status?.percentage ?? 0)),
      bytes,
      estimatedBytes: meta.estimatedBytes,
    };
  };

  const emit = (area: SavedArea) => listeners.get(area.id)?.forEach(l => l(area));

  const stopPack = (
    pack: OfflinePack,
    reason: 'failed' | 'sizeLimit',
  ) => {
    stopped.set(pack.id, reason);
    if (pausing.has(pack.id)) return;
    const pause = pack.pause()
      .then(() => pack.status())
      .then(status => emit(toArea(pack, status)))
      .catch(() => emit(toArea(pack, null)))
      .finally(() => pausing.delete(pack.id));
    pausing.set(pack.id, pause);
  };

  const onProgress = (pack: OfflinePack, status: OfflinePackStatus) => {
    if (status.state === 'active' && status.completedResourceSize > offlineTerms.maxBytes &&
      stopped.get(pack.id) !== 'sizeLimit') {
      stopPack(pack, 'sizeLimit');
    }
    emit(toArea(pack, status));
  };

  const onError = (pack: OfflinePack, error: OfflinePackError) => {
    if (stopped.has(pack.id)) return;
    console.warn('Map: offline download stopped', error.message);
    stopPack(pack, 'failed');
  };

  const observe = async (id: string) => {
    if (observed.has(id)) return;
    observed.add(id);
    await deps.manager.addListener(id, onProgress, onError);
  };

  const ours = (pack: OfflinePack) => pack.metadata?.app === META_APP;

  return {
    async list() {
      const packs = (await deps.manager.getPacks()).filter(ours);
      const areas = await Promise.all(
        packs.map(async pack => toArea(pack, await pack.status().catch(() => null))),
      );
      return areas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async download(plan, name, listener) {
      if (!isValidBounds(plan.bounds)) throw new OfflineAreaError('invalid', 'This area can’t be saved.');
      if (plan.tiles > offlineTerms.maxTiles || plan.estimatedBytes > offlineTerms.maxBytes) {
        throw new OfflineAreaError('tooLarge', 'Zoom in to save a smaller area.');
      }
      if (!(await deps.isOnline())) {
        throw new OfflineAreaError('offline', 'Connect to the internet to save this area.');
      }
      const free = await deps.freeSpace().catch(() => Number.POSITIVE_INFINITY);
      if (free < plan.estimatedBytes + FREE_SPACE_RESERVE_BYTES) {
        throw new OfflineAreaError('noSpace', 'Not enough space on this phone to save this area.');
      }
      configureMapRequests();
      let created: OfflinePack;
      try {
        created = await deps.manager.createPack(
          {
            mapStyle: mapProvider.styleUrl,
            bounds: plan.bounds,
            minZoom: plan.minZoom,
            maxZoom: plan.maxZoom,
            metadata: { app: META_APP, name, createdAt: new Date().toISOString(), estimatedBytes: plan.estimatedBytes },
          },
          onProgress,
          onError,
        );
      } catch (error) {
        console.warn('Map: could not start offline download', error);
        throw new OfflineAreaError('failed', 'Couldn’t start the download.');
      }
      observed.add(created.id);
      const area = toArea(created, { id: created.id, state: 'active', percentage: 0, completedResourceCount: 0, completedResourceSize: 0, completedTileCount: 0, completedTileSize: 0, requiredResourceCount: 0 });
      if (listener) {
        const set = listeners.get(area.id) ?? new Set();
        set.add(listener);
        listeners.set(area.id, set);
        listener(area);
      }
      return area;
    },

    async resume(id) {
      const pack = await deps.manager.getPack(id);
      if (!(await deps.isOnline())) {
        throw new OfflineAreaError('offline', 'Connect to the internet to finish this download.');
      }
      const status = await pack.status().catch(() => null);
      if (toArea(pack, status).state === 'sizeLimit') {
        throw new OfflineAreaError('tooLarge', 'This area is too big for one download. Remove it and save a smaller area.');
      }
      await pausing.get(id);
      stopped.delete(id);
      await observe(id);
      configureMapRequests();
      await pack.resume();
      emit(toArea(pack, await pack.status().catch(() => null)));
    },

    async pause(id) {
      const pack = await deps.manager.getPack(id);
      await pack.pause();
      emit(toArea(pack, await pack.status().catch(() => null)));
    },

    async remove(id) {
      try {
        const pack = await deps.manager.getPack(id);
        await pack.pause().catch(() => undefined);
      } catch {
        // Already gone: nothing to stop.
      }
      await deps.manager.deletePack(id);
      deps.manager.removeListener(id);
      observed.delete(id);
      stopped.delete(id);
      listeners.delete(id);
    },

    watch(id, listener) {
      const set = listeners.get(id) ?? new Set();
      set.add(listener);
      listeners.set(id, set);
      observe(id).catch(error => console.warn('Map: could not watch a saved area', error));
      return () => {
        set.delete(listener);
      };
    },
  };
}

let shared: OfflineAreas | null = null;

/** The app's saved areas, backed by MapLibre's offline database. */
export function getOfflineAreas(): OfflineAreas {
  shared ??= createOfflineAreas({
    manager: OfflineManager,
    isOnline: async () => (await NetInfo.fetch()).isConnected !== false,
    freeSpace: async () => (await RNFS.getFSInfo()).freeSpace,
  });
  return shared;
}
