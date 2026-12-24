import type { EntityType, EntityEnvelopeMap, Immutable } from '../domain/registry';

const DB_NAME = 'esggo_local_sync_db';
const DB_VERSION = 2;
const STORE_RECORDS = 'records';
const STORE_OUTBOX = 'outbox';
const STORE_SNAPSHOTS = 'snapshots';

export interface OutboxMutationItem {
  readonly id: string;
  readonly endpoint?: string;
  readonly payload?: unknown;
  readonly createdAt?: number;
  readonly retryCount?: number;
}

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openSyncDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB tx error on ${storeName}`));
      })
  );
}

export const indexedDbAdapter = {
  async saveRecord(record: Immutable<EntityEnvelopeMap[EntityType]>): Promise<void> {
    await runTx(STORE_RECORDS, 'readwrite', (store) => store.put(record));
  },

  async loadAllRecords(): Promise<Immutable<EntityEnvelopeMap[EntityType]>[]> {
    return runTx(STORE_RECORDS, 'readonly', (store) => store.getAll());
  },

  async addToOutbox(id: string, endpoint?: string, payload?: unknown): Promise<void> {
    const item: OutboxMutationItem = {
      id,
      endpoint,
      payload,
      createdAt: Date.now(),
      retryCount: 0,
    };
    await runTx(STORE_OUTBOX, 'readwrite', (store) => store.put(item));
  },

  async listOutbox(): Promise<OutboxMutationItem[]> {
    if (typeof indexedDB === 'undefined') return [];
    return runTx(STORE_OUTBOX, 'readonly', (store) => store.getAll());
  },

  async removeFromOutbox(id: string): Promise<void> {
    await runTx(STORE_OUTBOX, 'readwrite', (store) => store.delete(id));
  },

  async flushOutbox(
    sender: (item: OutboxMutationItem) => Promise<boolean>
  ): Promise<{ flushed: number; remaining: number }> {
    if (typeof indexedDB === 'undefined') return { flushed: 0, remaining: 0 };
    const items = await this.listOutbox();
    let flushed = 0;
    for (const item of items) {
      try {
        const ok = await sender(item);
        if (ok) {
          await this.removeFromOutbox(item.id);
          flushed += 1;
        } else {
          await runTx(STORE_OUTBOX, 'readwrite', (store) =>
            store.put({ ...item, retryCount: (item.retryCount ?? 0) + 1 })
          );
        }
      } catch {
        // Keep in outbox for next online retry
      }
    }
    return { flushed, remaining: Math.max(0, items.length - flushed) };
  },

  async saveSnapshot(key: string, value: unknown): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    await runTx(STORE_SNAPSHOTS, 'readwrite', (store) =>
      store.put({ key, value, updatedAt: Date.now() })
    );
  },

  async loadSnapshot<T = unknown>(key: string): Promise<T | null> {
    if (typeof indexedDB === 'undefined') return null;
    const row = (await runTx(STORE_SNAPSHOTS, 'readonly', (store) => store.get(key))) as
      | { key: string; value: T }
      | undefined;
    return row ? row.value : null;
  },
};
