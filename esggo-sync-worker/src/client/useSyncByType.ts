import { useState, useEffect, useCallback } from 'react';
import type {
  EntityType,
  EntityEnvelopeMap,
  Immutable,
  DomainError,
} from '../domain/registry';
import type { SyncClient } from './syncClient';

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
  entityType: K
): UseSyncByTypeResult<K> {
  const [items, setItems] = useState<readonly Immutable<EntityEnvelopeMap[K]>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<DomainError | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await client.listByType(entityType);
    res.match(
      (data) => {
        setItems(data);
        setError(null);
      },
      (err) => setError(err)
    );
    setLoading(false);
  }, [client, entityType]);

  const upsert = useCallback(
    async (id: string, meta: EntityEnvelopeMap[K]['meta']): Promise<boolean> => {
      const res = await client.upsert(entityType, id, meta);
      if (res.isErr()) {
        setError(res.error);
        return false;
      }
      await refresh();
      return true;
    },
    [client, entityType, refresh]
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
