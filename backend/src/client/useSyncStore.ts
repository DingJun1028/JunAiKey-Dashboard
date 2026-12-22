import { useSyncExternalStore, useCallback, useEffect } from 'react';
import { LocalSyncClient, type SyncEntityRecord } from './localSyncClient';

// 模組頂層單例，全應用共享同一條同步狀態與離線佇列
export const syncClient = new LocalSyncClient('https://esggo-sync-worker.your-domain.workers.dev');

export function useSyncStore() {
  const items: SyncEntityRecord[] = useSyncExternalStore(
    (onStoreChange) => syncClient.subscribe(onStoreChange),
    () => syncClient.getAll(),
    () => []
  );

  const pendingCount = useSyncExternalStore(
    (onStoreChange) => syncClient.subscribe(onStoreChange),
    () => syncClient.getPendingCount(),
    () => 0
  );

  const updateTitle = useCallback((uuid: string, title: string) => {
    syncClient.upsertLocal(uuid, { title });
  }, []);

  const softDelete = useCallback((uuid: string) => {
    syncClient.upsertLocal(uuid, { deletedAt: Date.now() });
  }, []);

  return {
    items,
    pendingCount,
    updateTitle,
    softDelete,
    flushNow: () => syncClient.flushOutbox(),
  };
}

export function useSyncAutoReconcile(): void {
  useEffect(() => {
    void syncClient.syncAll();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncClient.syncAll();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => void syncClient.syncAll(), 30_000);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);
}
