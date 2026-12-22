import type { SyncEntityRecord } from './localSyncClient';

const DB_NAME = 'esggo_local_sync_db';
const DB_VERSION = 1;
const STORE_RECORDS = 'records';
const STORE_OUTBOX = 'outbox';

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { keyPath: 'uuid' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'uuid' });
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
        tx.oncomplete = () => db.close();
      })
  );
}

export const indexedDbAdapter = {
  async saveRecord(record: SyncEntityRecord): Promise<void> {
    await runTx(STORE_RECORDS, 'readwrite', (store) => store.put(record));
  },

  async loadAllRecords(): Promise<SyncEntityRecord[]> {
    return runTx(STORE_RECORDS, 'readonly', (store) => store.getAll());
  },

  async addToOutbox(uuid: string): Promise<void> {
    await runTx(STORE_OUTBOX, 'readwrite', (store) =>
      store.put({ uuid, queuedAt: Date.now() })
    );
  },

  async loadOutbox(): Promise<string[]> {
    const rows = await runTx<{ uuid: string; queuedAt: number }[]>(
      STORE_OUTBOX,
      'readonly',
      (store) => store.getAll()
    );
    return rows.map((r) => r.uuid);
  },

  async removeFromOutbox(uuid: string): Promise<void> {
    await runTx(STORE_OUTBOX, 'readwrite', (store) => store.delete(uuid));
  },
};
