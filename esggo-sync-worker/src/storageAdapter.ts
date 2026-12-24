import { ok, err, type Result } from 'neverthrow';
import { createWorkersSupabaseClient, clampLimit } from './services/supabase';
import type { ListByTypeOptions, SyncStorage, VectorMatch } from './syncService';
import type {
  EntityType,
  EntityEnvelopeMap,
  Immutable,
  DomainError,
} from './domain/registry';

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
export function createSupabaseStorage(
  config: SupabaseStorageConfig,
  // 可注入 mock client 以利測試
  injectedClient?: any
): SyncStorage {
  const table = config.tableName ?? 'omniesggo_master';
  const supabase = injectedClient ?? createWorkersSupabaseClient(config.url, config.serviceRoleKey);

  return {
    async put<K extends EntityType>(
      record: Immutable<EntityEnvelopeMap[K]>,
      embedding?: readonly number[]
    ): Promise<Result<void, DomainError>> {
      const validEmbedding =
        embedding && embedding.length === 768 && embedding.every((n) => Number.isFinite(n))
          ? embedding
          : undefined;
      try {
        // 原子衝突檢查：優先使用 DB RPC，失敗時退回條件式更新
        const { data: rpcRes, error: rpcErr } = await supabase.rpc('upsert_omniesggo_if_newer', {
          p_id: record.id as string,
          p_entity_type: record.entityType,
          p_origin: record.origin,
          p_timestamp: record.timestamp as number,
          p_meta: record.meta,
        });

        if (!rpcErr) {
          if (rpcRes === 'CONFLICT') {
            return err({ code: 'CONFLICT', message: 'Record was modified by another client' } as DomainError);
          }
          if (validEmbedding) {
            await supabase
              .from(table)
              .update({ embedding: validEmbedding, updated_at: new Date().toISOString() })
              .eq('id', record.id as string);
          }
          return ok(undefined);
        }

        // Fallback：條件式更新 + 插入
        const { data: updated } = await supabase
          .from(table)
          .update({
            entity_type: record.entityType,
            origin: record.origin,
            timestamp: record.timestamp as number,
            meta: record.meta,
            ...(validEmbedding ? { embedding: validEmbedding } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq('id', record.id as string)
          .lte('timestamp', record.timestamp as number)
          .select('id');

        if (updated && updated.length > 0) return ok(undefined);

        const { data: existing } = await supabase
          .from(table)
          .select('timestamp')
          .eq('id', record.id as string)
          .maybeSingle();
        if (existing && (existing as { timestamp: number }).timestamp > (record.timestamp as number)) {
          return err({ code: 'CONFLICT', message: 'Record was modified by another client' } as DomainError);
        }

        const { error } = await supabase.from(table).insert({
            id: record.id as string,
            entity_type: record.entityType,
            origin: record.origin,
            timestamp: record.timestamp as number,
            meta: record.meta,
            ...(validEmbedding ? { embedding: validEmbedding } : {}),
            updated_at: new Date().toISOString(),
          });

        if (error) {
          const isDup =
            (error as { code?: string }).code === '23505' ||
            /duplicate|unique/i.test(error.message ?? '');
          if (isDup) {
            return err({ code: 'CONFLICT', message: 'Record was modified by another client' } as DomainError);
          }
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
      entityType: K,
      options?: ListByTypeOptions
    ): Promise<Result<readonly Immutable<EntityEnvelopeMap[K]>[], DomainError>> {
      try {
        const limit = clampLimit(options?.limit, 500, 1000);
        let query = supabase
          .from(table)
          .select('id, entity_type, origin, timestamp, meta')
          .eq('entity_type', entityType);

        if (typeof options?.cursorTimestamp === 'number' && Number.isFinite(options.cursorTimestamp)) {
          query = query.lt('timestamp', options.cursorTimestamp);
        }

        const { data, error } = await query
          .order('timestamp', { ascending: false })
          .limit(limit);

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

    async updateEmbedding(
      id: string,
      embedding: readonly number[]
    ): Promise<Result<void, DomainError>> {
      try {
        const { error } = await supabase
          .from(table)
          .update({
            embedding,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);

        if (error) {
          return err({
            code: 'INTERNAL_ERROR',
            message: `Supabase embedding update failed: ${error.message}`,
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
  };
}
