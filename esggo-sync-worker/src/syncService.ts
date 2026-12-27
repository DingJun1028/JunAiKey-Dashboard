import { Result, ok, err } from 'neverthrow';
import {
  type EntityType,
  type EntityEnvelopeMap,
  type Immutable,
  type DomainError,
  validateWithMeta,
} from './domain/registry';

export interface VectorMatch {
  readonly id: string;
  readonly entity_type: EntityType;
  readonly meta: Record<string, unknown>;
  readonly similarity: number;
}

export interface ListByTypeOptions {
  readonly limit?: number;
  readonly cursorTimestamp?: number;
}

export interface SyncStorage {
  put<K extends EntityType>(
    record: Immutable<EntityEnvelopeMap[K]>,
    embedding?: readonly number[],
    userId?: string
  ): Promise<Result<void, DomainError>>;
  listByType<K extends EntityType>(
    entityType: K,
    options?: ListByTypeOptions
  ): Promise<Result<readonly Immutable<EntityEnvelopeMap[K]>[], DomainError>>;
  searchByEmbedding?(
    embedding: readonly number[],
    options?: { entityType?: EntityType; threshold?: number; count?: number }
  ): Promise<Result<readonly VectorMatch[], DomainError>>;
  updateEmbedding?(id: string, embedding: readonly number[]): Promise<Result<void, DomainError>>;
}

export class SyncService {
  constructor(private readonly storage: SyncStorage) {}

  /**
   * 寫入前強制經過 TypeBox AOT 驗證與 Object.freeze()
   * 驗證失敗直接以 Result.err 回傳，不進入儲存層
   */
  async upsertValidated<K extends EntityType>(
    entityType: K,
    rawEnvelope: unknown,
    embedding?: readonly number[],
    userId?: string
  ): Promise<Result<Immutable<EntityEnvelopeMap[K]>, DomainError>> {
    const validated = validateWithMeta(entityType, rawEnvelope);
    if (validated.isErr()) {
      return err(validated.error);
    }

    const writeRes = await this.storage.put(validated.value, embedding, userId);
    if (writeRes.isErr()) {
      return err(writeRes.error);
    }

    return ok(validated.value);
  }

  /**
   * 依 entityType 讀取單表多實體集合（編譯期自動收窄型別）
   */
  async queryByType<K extends EntityType>(
    entityType: K,
    options?: ListByTypeOptions
  ): Promise<Result<readonly Immutable<EntityEnvelopeMap[K]>[], DomainError>> {
    return this.storage.listByType(entityType, options);
  }
}
