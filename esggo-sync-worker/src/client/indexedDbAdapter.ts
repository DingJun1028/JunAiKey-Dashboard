import type { EntityType, EntityEnvelopeMap, Immutable } from '../domain/registry';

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
        db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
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

  async addToOutbox(id: string): Promise<void> {
    await runTx(STORE_OUTBOX, 'readwrite', (store) => store.put({ id }));
  },

  async removeFromOutbox(id: string): Promise<void> {
    await runTx(STORE_OUTBOX, 'readwrite', (store) => store.delete(id));
  },
};