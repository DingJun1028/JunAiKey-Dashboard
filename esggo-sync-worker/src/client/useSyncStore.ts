import { useSyncExternalStore, useCallback, useEffect, useMemo } from 'react';
import { LocalSyncClient } from './localSyncClient';
import type { EntityType, EntityEnvelopeMap, Immutable } from '../domain/registry';

// 模組頂層單例，全應用共享同一條同步狀態與離線佇列
export const syncClient = new LocalSyncClient('https://sync.esggo.co');

export function useSyncStore() {
  const items: Immutable<EntityEnvelopeMap[EntityType]>[] = useSyncExternalStore(
    (onStoreChange) => syncClient.subscribe(onStoreChange),
    () => syncClient.getAll(),
    () => []
  );

  const pendingCount = useSyncExternalStore(
    (onStoreChange) => syncClient.subscribe(onStoreChange),
    () => syncClient.getPendingCount(),
    () => 0
  );

  const upsert = useCallback(
    (id: string, entityType: EntityType, meta: EntityEnvelopeMap[EntityType]['meta']) => {
      return syncClient.upsertLocal(id, entityType, meta as any);
    },
    []
  );

  const softDelete = useCallback((id: string, entityType: EntityType) => {
    // Soft delete by setting a deletedAt in meta
    const existing = syncClient.getAll().find((r) => r.id === id);
    if (existing) {
      syncClient.upsertLocal(id, entityType, { ...existing.meta, deletedAt: Date.now() } as any);
    }
  }, []);

  return {
    items,
    pendingCount,
    upsert,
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

export function useSyncByType(entityType: EntityType) {
  const { items, pendingCount, upsert, softDelete, flushNow } = useSyncStore();

  const filteredItems = useMemo(
    () => items.filter((item) => item.entityType === entityType),
    [items, entityType]
  );

  const upsertForType = useCallback(
    (id: string, meta: any) => upsert(id, entityType, meta),
    [upsert, entityType]
  );

  const softDeleteForType = useCallback(
    (id: string) => softDelete(id, entityType),
    [softDelete, entityType]
  );

  return {
    items: filteredItems,
    pendingCount,
    upsert: upsertForType,
    softDelete: softDeleteForType,
    flushNow,
  };
}