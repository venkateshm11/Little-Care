/**
 * IndexedDB Offline Activity Queue
 *
 * Stores create/update/delete operations locally with stable client-generated
 * activity IDs so writes are idempotent and never duplicated when replayed.
 *
 * Sync states:
 *   - saved_locally : written to IndexedDB while offline
 *   - pending_sync  : queued and waiting to be pushed to Firestore
 *   - synced        : confirmed by Firestore server
 *   - failed        : rejected or failed after retries (shows retry UI)
 */

const DB_NAME = 'little-care-offline-v1';
const DB_VERSION = 1;
const STORE_QUEUE = 'pending_activities';
const STORE_CACHE = 'local_cache';

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(STORE_QUEUE)) {
        database.createObjectStore(STORE_QUEUE, { keyPath: 'queueId' });
      }
      if (!database.objectStoreNames.contains(STORE_CACHE)) {
        database.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onblocked = () => reject(new Error('Offline storage is busy in another tab.'));
    req.onerror = () => reject(req.error);
  });
}

function runTx(storeName, mode, operation) {
  return openDB().then(
    (database) =>
      new Promise((resolve, reject) => {
        const tx = database.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        try {
          result = operation(store);
        } catch (err) {
          database.close();
          reject(err);
          return;
        }
        tx.oncomplete = () => {
          database.close();
          resolve(result?.result);
        };
        tx.onerror = () => {
          database.close();
          reject(tx.error);
        };
      })
  );
}

export async function enqueueActivityOp(item) {
  const record = {
    queueId: item.queueId || item.activityId,
    activityId: item.activityId,
    coupleId: item.coupleId,
    operation: item.operation, // 'create' | 'update' | 'delete'
    payload: item.payload,
    syncState: item.syncState || (navigator.onLine ? 'pending_sync' : 'saved_locally'),
    attempts: item.attempts || 0,
    lastError: item.lastError || null,
    enqueuedAt: item.enqueuedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await runTx(STORE_QUEUE, 'readwrite', (store) => store.put(record));
  return record;
}

export async function getQueuedOps(coupleId = null) {
  try {
    const all = (await runTx(STORE_QUEUE, 'readonly', (store) => store.getAll())) || [];
    const filtered = coupleId ? all.filter((i) => i.coupleId === coupleId) : all;
    return filtered.sort((a, b) => String(a.enqueuedAt).localeCompare(String(b.enqueuedAt)));
  } catch {
    return [];
  }
}

export async function updateQueuedOp(queueId, patch) {
  const all = await getQueuedOps();
  const existing = all.find((i) => i.queueId === queueId);
  if (!existing) return null;
  const next = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await runTx(STORE_QUEUE, 'readwrite', (store) => store.put(next));
  return next;
}

export async function removeQueuedOp(queueId) {
  await runTx(STORE_QUEUE, 'readwrite', (store) => store.delete(queueId));
}

export async function cacheLocalActivities(coupleId, activities) {
  try {
    await runTx(STORE_CACHE, 'readwrite', (store) =>
      store.put({
        key: `activities_${coupleId}`,
        coupleId,
        data: activities,
        cachedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Non-fatal
  }
}

export async function getCachedLocalActivities(coupleId) {
  try {
    const entry = await runTx(STORE_CACHE, 'readonly', (store) => store.get(`activities_${coupleId}`));
    return Array.isArray(entry?.data) ? entry.data : [];
  } catch {
    return [];
  }
}

/**
 * Clears all sensitive offline data (called on logout so nothing lingers on shared devices).
 */
export async function clearOfflineStorage() {
  try {
    await runTx(STORE_QUEUE, 'readwrite', (store) => store.clear());
    await runTx(STORE_CACHE, 'readwrite', (store) => store.clear());
  } catch {
    // Ignore if unavailable
  }
}
