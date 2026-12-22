import { createClient } from '@supabase/supabase-js';
import { ok, err, type Result } from 'neverthrow';
import type { SyncStorage } from './syncService';
import type {
  EntityType,
  EntityEnvelopeMap,
  Immutable,
  DomainError,
} from './domain/registry';
import type { VectorMatch } from './syncService';

export interface SupabaseStorageConfig {
  readonly url: string;
  readonly serviceRoleKey: string;
  readonly tableName?: string; // 預設 omniesggo_master
}

interface MasterRow {
  readonly id: string;
  readonly entity_type: EntityType;
  readonly origin: { readonly region: string; readonly nodeId: string };
  readonly timestamp: number;
  readonly meta: Record<string, unknown>;
}

/**
 * 單表多實體 Supabase 儲存適配器
 */
export function createSupabaseStorage(config: SupabaseStorageConfig): SyncStorage {
  const table = config.tableName ?? 'omniesggo_master';
  const supabase = createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    async put<K extends EntityType>(
      record: Immutable<EntityEnvelopeMap[K]>
    ): Promise<Result<void, DomainError>> {
      try {
        // 衝突偵測：若既有紀錄時間戳更新，回傳 CONFLICT
        const { data: existing } = await supabase
          .from(table)
          .select('timestamp')
          .eq('id', record.id as string)
          .maybeSingle();
        if (existing && (existing as { timestamp: number }).timestamp > (record.timestamp as number)) {
          return err({ code: 'CONFLICT', message: 'Record was modified by another client' } as DomainError);
        }

        const { error } = await supabase.from(table).upsert(
          {
            id: record.id as string,
            entity_type: record.entityType,
            origin: record.origin,
            timestamp: record.timestamp as number,
            meta: record.meta,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

        if (error) {
          return err({
            code: 'INTERNAL_ERROR',
            message: `Supabase upsert failed: ${error.message}`,
          });
        }
        return ok(undefined);
      } catch (e) {
        return err({
          code: 'INTERNAL_ERROR',
          message: e instanceof Error ? e.message : 'Supabase network error',
        });
      }
    },

    async listByType<K extends EntityType>(
      entityType: K
    ): Promise<Result<readonly Immutable<EntityEnvelopeMap[K]>[], DomainError>> {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('id, entity_type, origin, timestamp, meta')
          .eq('entity_type', entityType)
          .order('timestamp', { ascending: false });

        if (error) {
          return err({
            code: 'INTERNAL_ERROR',
            message: `Supabase select failed: ${error.message}`,
          });
        }

        const mapped = ((data ?? []) as MasterRow[]).map((row) =>
          Object.freeze({
            id: row.id,
            entityType: row.entity_type,
            origin: row.origin,
            timestamp: row.timestamp,
            meta: row.meta,
          })
        ) as unknown as readonly Immutable<EntityEnvelopeMap[K]>[];

        return ok(Object.freeze(mapped));
      } catch (e) {
        return err({
          code: 'INTERNAL_ERROR',
          message: e instanceof Error ? e.message : 'Supabase network error',
        });
      }
    },

    async searchByEmbedding(
      embedding: readonly number[],
      options?: { entityType?: EntityType; threshold?: number; count?: number }
    ): Promise<Result<readonly VectorMatch[], DomainError>> {
      try {
        const { data, error } = await supabase.rpc('match_omniesggo_entities', {
          query_embedding: embedding,
          match_threshold: options?.threshold ?? 0.75,
          match_count: options?.count ?? 5,
          filter_entity_type: options?.entityType ?? null,
        });

        if (error) {
          return err({
            code: 'INTERNAL_ERROR',
            message: `Supabase RPC failed: ${error.message}`,
          });
        }

        const mapped = (data ?? []).map((row: { id: string; entity_type: string; meta: Record<string, unknown>; similarity: number }) =>
          Object.freeze({
            id: row.id,
            entity_type: row.entity_type as EntityType,
            meta: row.meta,
            similarity: row.similarity,
          })
        ) as VectorMatch[];

        return ok(Object.freeze(mapped));
      } catch (e) {
        return err({
          code: 'INTERNAL_ERROR',
          message: e instanceof Error ? e.message : 'Supabase network error',
        });
      }
    },
  };
}
