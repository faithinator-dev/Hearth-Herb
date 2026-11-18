import { QueuedSyncOperation, SyncOperationType } from '../types/recipe';

const QUEUE_STORAGE_KEY = 'hh_offline_sync_queue_v1';
const IMAGE_CACHE_NAME = 'hearth-herb-images-v1';
const LOCAL_RECIPES_KEY = 'hh_cached_recipes_v1';
const LOCAL_FAVORITES_KEY = 'hh_cached_favorites_v1';
const LOCAL_RECENT_KEY = 'hh_recent_views_v1';

export function loadSyncQueue(): QueuedSyncOperation[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSyncQueue(queue: QueuedSyncOperation[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Enqueues an offline mutation with deterministic deduplication by (type + targetId)
 * so rapid toggles or multiple offline edits collapse cleanly without conflicts or duplicates.
 */
export function enqueueSyncOperation(
  type: SyncOperationType,
  targetId: string,
  payload: unknown
): QueuedSyncOperation[] {
  const queue = loadSyncQueue();
  const opKey = `${type}:${targetId}`;

  // Conflict & duplicate avoidance:
  // - If deleting a recipe that was only queued for upsert, remove both or supersede upsert
  // - If toggling favorite on/off offline, keep only the latest intent
  let filtered = queue.filter((item) => item.opKey !== opKey);

  if (type === 'DELETE_RECIPE') {
    filtered = filtered.filter((item) => item.opKey !== `UPSERT_RECIPE:${targetId}`);
  } else if (type === 'UPSERT_RECIPE') {
    filtered = filtered.filter((item) => item.opKey !== `DELETE_RECIPE:${targetId}`);
  } else if (type === 'SET_FAVORITE') {
    filtered = filtered.filter((item) => item.opKey !== `REMOVE_FAVORITE:${targetId}`);
  } else if (type === 'REMOVE_FAVORITE') {
    filtered = filtered.filter((item) => item.opKey !== `SET_FAVORITE:${targetId}`);
  }

  const nextOp: QueuedSyncOperation = {
    opKey,
    type,
    targetId,
    payload,
    queuedAt: Date.now(),
    attempts: 0,
  };

  const nextQueue = [...filtered, nextOp];
  persistSyncQueue(nextQueue);
  return nextQueue;
}

export function dequeueSyncOperation(opKey: string): QueuedSyncOperation[] {
  const next = loadSyncQueue().filter((item) => item.opKey !== opKey);
  persistSyncQueue(next);
  return next;
}

export function clearSyncQueue(): QueuedSyncOperation[] {
  persistSyncQueue([]);
  return [];
}

/**
 * Caches a recipe image URL into the browser's CacheStorage for fast offline rendering.
 */
export async function cacheRecipeImageUrl(url: string): Promise<boolean> {
  if (!url || typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(IMAGE_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return true;
    const response = await fetch(url, { mode: 'cors' });
    if (response.ok) {
      await cache.put(url, response.clone());
      return true;
    }
    return false;
  } catch {
    // Fallback: CORS-restricted third-party image URLs still work via browser HTTP cache
    return false;
  }
}

export async function getCachedImageCount(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(IMAGE_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export function saveLocalSnapshot<T>(key: 'recipes' | 'favorites' | 'recent', data: T): void {
  const storageKey =
    key === 'recipes'
      ? LOCAL_RECIPES_KEY
      : key === 'favorites'
        ? LOCAL_FAVORITES_KEY
        : LOCAL_RECENT_KEY;
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // Ignore storage overflow
  }
}

export function loadLocalSnapshot<T>(key: 'recipes' | 'favorites' | 'recent', fallback: T): T {
  const storageKey =
    key === 'recipes'
      ? LOCAL_RECIPES_KEY
      : key === 'favorites'
        ? LOCAL_FAVORITES_KEY
        : LOCAL_RECENT_KEY;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
