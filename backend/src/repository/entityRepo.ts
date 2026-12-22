import { ResultAsync } from 'neverthrow';
import type { SyncEntityInput } from '../domain/schemas.ts';
import type { SyncError } from '../domain/errors.ts';

export interface EntityRepository {
  findByUuid(uuid: string): ResultAsync<SyncEntityInput | null, SyncError>;
  upsert(entity: SyncEntityInput): ResultAsync<SyncEntityInput, SyncError>;
  findSince(sinceMs: number): ResultAsync<SyncEntityInput[], SyncError>;
}

// 模擬實作（實際可替換為 Drizzle / Kysely / NoCodeBackend 呼叫）
const mockDb = new Map<string, SyncEntityInput>();

export const entityRepo: EntityRepository = {
  findByUuid(uuid) {
    return ResultAsync.fromPromise(
      Promise.resolve(mockDb.get(uuid) ?? null),
      (err): SyncError => ({
        type: 'DB_ERROR',
        message: err instanceof Error ? err.message : 'Unknown database read error',
      })
    );
  },

  upsert(entity) {
    return ResultAsync.fromPromise(
      (async () => {
        const frozen = Object.freeze({ ...entity });
        mockDb.set(frozen.uuid, frozen);
        return frozen;
      })(),
      (err): SyncError => ({
        type: 'DB_ERROR',
        message: err instanceof Error ? err.message : 'Unknown database write error',
      })
    );
  },

  findSince(sinceMs) {
    return ResultAsync.fromPromise(
      Promise.resolve(
        Array.from(mockDb.values()).filter((e) => e.updatedAt > sinceMs)
      ),
      (err): SyncError => ({
        type: 'DB_ERROR',
        message: err instanceof Error ? err.message : 'Unknown database read error',
      })
    );
  },
};
