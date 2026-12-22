import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { ok, err, type Result } from 'neverthrow';
import type { EntityType, DomainError } from './domain/registry';

export interface SupabaseFreeTierConfig {
  readonly url: string;
  readonly key: string; // 前端用 ANON_KEY；Worker 用 SERVICE_ROLE_KEY
  readonly bucketName?: string;
}

export interface VectorMatch {
  readonly id: string;
  readonly entity_type: EntityType;
  readonly meta: Record<string, unknown>;
  readonly similarity: number;
}

export function createSupabaseFreeTier(config: SupabaseFreeTierConfig) {
  const bucket = config.bucketName ?? 'omniesggo-assets';
  const client: SupabaseClient = createClient(config.url, config.key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });

  // 1. Auth：Magic Link / 匿名登入 / 登出
  const auth = {
    async signInWithEmail(email: string): Promise<Result<void, DomainError>> {
      const { error } = await client.auth.signInWithOtp({ email });
      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(undefined);
    },
    async getCurrentUser(): Promise<Result<User | null, DomainError>> {
      const { data, error } = await client.auth.getUser();
      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(data.user);
    },
    async signOut(): Promise<Result<void, DomainError>> {
      const { error } = await client.auth.signOut();
      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(undefined);
    },
  };

  // 2. Storage：上傳檔案與產生限時簽名網址（Signed URL）
  const storage = {
    async upload(
      path: string,
      file: Blob | ArrayBuffer,
      contentType: string
    ): Promise<Result<string, DomainError>> {
      const { data, error } = await client.storage
        .from(bucket)
        .upload(path, file, { contentType, upsert: true });
      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(data.path);
    },
    async createSignedUrl(
      path: string,
      expiresInSeconds = 3600
    ): Promise<Result<string, DomainError>> {
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrl(path, expiresInSeconds);
      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(data.signedUrl);
    },
  };

  // 3. Realtime Broadcast & Presence：免寫 DB 的瞬時協作與在線節點狀態
  const realtime = {
    joinRoom(
      roomName: string,
      nodeId: string,
      onBroadcast: (payload: unknown) => void,
      onPresenceSync: (onlineNodes: readonly string[]) => void
    ) {
      const channel = client.channel(roomName, {
        config: { presence: { key: nodeId } },
      });

      channel
        .on('broadcast', { event: 'sync_pulse' }, ({ payload }) => {
          onBroadcast(payload);
        })
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          onPresenceSync(Object.freeze(Object.keys(state)));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({ online_at: new Date().toISOString() });
          }
        });

      return {
        sendPulse: (payload: unknown) =>
          channel.send({ type: 'broadcast', event: 'sync_pulse', payload }),
        dispose: () => void client.removeChannel(channel),
      };
    },
  };

  // 4. pgvector：呼叫 SQL RPC 做跨實體語意檢索
  const vector = {
    async search(
      queryEmbedding: readonly number[],
      options?: { entityType?: EntityType; threshold?: number; count?: number }
    ): Promise<Result<readonly VectorMatch[], DomainError>> {
      const { data, error } = await client.rpc('match_omniesggo_entities', {
        query_embedding: queryEmbedding,
        match_threshold: options?.threshold ?? 0.75,
        match_count: options?.count ?? 5,
        filter_entity_type: options?.entityType ?? null,
      });

      if (error) return err({ code: 'INTERNAL_ERROR', message: error.message });
      return ok(Object.freeze((data ?? []) as VectorMatch[]));
    },
  };

  return { client, auth, storage, realtime, vector };
}
