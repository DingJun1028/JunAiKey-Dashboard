import { useState, useEffect, useCallback } from 'react';
import type {
  EntityType,
  EntityEnvelopeMap,
  Immutable,
  DomainError,
} from '../domain/registry';
import type { SyncClient } from './syncClient';
import { indexedDbAdapter } from './indexedDbAdapter';
import { isRecordInUserScope } from './userScope';

export interface UseSyncByTypeResult<K extends EntityType> {
  readonly items: readonly Immutable<EntityEnvelopeMap[K]>[];
  readonly loading: boolean;
  readonly error: DomainError | null;
  readonly refresh: () => Promise<void>;
  readonly upsert: (
    id: string,
    meta: EntityEnvelopeMap[K]['meta']
  ) => Promise<boolean>;
}

export function useSyncByType<K extends EntityType>(
  client: SyncClient,
  entityType: K,
  userId?: string | null
): UseSyncByTypeResult<K> {
  const [items, setItems] = useState<readonly Immutable<EntityEnvelopeMap[K]>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DomainError | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await client.listByType(entityType);
    if (res.isOk()) {
      setItems(res.value);
      setError(null);
    } else {
      // 離線或未登入時自動由共用底層 IndexedDB (omniesggo_master) 讀取「無中生有」投影實體
      if (typeof indexedDB !== 'undefined') {
        try {
          const allLocal = await indexedDbAdapter.loadAllRecords();
          const matched = allLocal.filter(
            (r): r is Immutable<EntityEnvelopeMap[K]> =>
              r.entityType === entityType && isRecordInUserScope(r.id, userId)
          );
          if (matched.length > 0) {
            setItems(matched);
            setError(null);
            setLoading(false);
            return;
          }
        } catch {
          // ignore IDB fallback errors
        }
      }
      setError(res.error);
    }
    setLoading(false);
  }, [client, entityType, userId]);

  const upsert = useCallback(
    async (id: string, meta: EntityEnvelopeMap[K]['meta']): Promise<boolean> => {
      const res = await client.upsert(entityType, id, meta);
      if (res.isErr()) {
        if (res.error.code === 'CONFLICT') {
          setError(res.error);
          return false;
        }
        // 離線或未登入時寫入共用底層 IndexedDB (esggo_local_sync_db) 並立即更新畫面（零中斷）
        const now = Date.now();
        const localRecord = {
          id,
          entityType,
          timestamp: now,
          hlc: `${now}:0:browser-workbench-01`,
          region: 'ap-east-1',
          nodeId: 'browser-workbench-01',
          meta,
        } as unknown as Immutable<EntityEnvelopeMap[K]>;
        if (typeof indexedDB !== 'undefined') {
          try {
            await indexedDbAdapter.saveRecord(localRecord);
            await indexedDbAdapter.addToOutbox(id);
          } catch {
            // ignore IDB write errors in private mode
          }
        }
        setItems((prev) => {
          const idx = prev.findIndex((item) => item.id === id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = localRecord;
            return next;
          }
          return [localRecord, ...prev];
        });
        setError(null);
        return true;
      }
      await refresh();
      return true;
    },
    [client, entityType, items, refresh]
  );

  useEffect(() => {
    void refresh();
    // 跨分頁變更時自動重新同步（無始無終）
    return client.subscribe(entityType, () => {
      void refresh();
    });
  }, [client, entityType, refresh]);

  return { items, loading, error, refresh, upsert };
}
