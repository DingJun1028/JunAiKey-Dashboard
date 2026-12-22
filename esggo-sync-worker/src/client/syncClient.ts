import { ok, err, type Result } from 'neverthrow';
import type {
  EntityType,
  EntityEnvelopeMap,
  Immutable,
  DomainError,
} from '../domain/registry';

export interface SyncClientConfig {
  readonly baseUrl: string; // e.g., https://omniesggo-sync-worker.example.workers.dev
  readonly region: string;
  readonly nodeId: string;
  readonly channelName?: string;
  readonly getAccessToken?: () => Promise<string | null>;
}

// 輔助函式：建立帶 JWT 的請求標頭
async function buildAuthHeaders(config: SyncClientConfig): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = await config.getAccessToken?.();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export class SyncClient {
  private readonly channel?: BroadcastChannel;

  constructor(private readonly config: SyncClientConfig) {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(config.channelName ?? 'omniesggo_sync');
    }
  }

  /** 寫入單筆實體至邊緣 Worker，成功後廣播給其他分頁 */
  async upsert<K extends EntityType>(
    entityType: K,
    id: string,
    meta: EntityEnvelopeMap[K]['meta']
  ): Promise<Result<Immutable<EntityEnvelopeMap[K]>, DomainError>> {
    const envelope = {
      id: id.trim().toLowerCase(),
      entityType,
      origin: {
        region: this.config.region,
        nodeId: this.config.nodeId,
      },
      timestamp: Date.now(),
      meta,
    };

    try {
      const res = await fetch(`${this.config.baseUrl}/api/sync`, {
        method: 'POST',
        headers: await buildAuthHeaders(this.config),
        body: JSON.stringify(envelope),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: DomainError;
        } | null;
        return err(
          body?.error ?? {
            code: 'INTERNAL_ERROR',
            message: `HTTP ${res.status}`,
          }
        );
      }

      const frozen = Object.freeze(structuredClone(envelope)) as Immutable<
        EntityEnvelopeMap[K]
      >;
      this.channel?.postMessage({ type: 'UPDATED', entityType });
      return ok(frozen);
    } catch (e) {
      return err({
        code: 'INTERNAL_ERROR',
        message: e instanceof Error ? e.message : 'Network error',
      });
    }
  }

  /** 依 entityType 讀取單表多實體列表 */
  async listByType<K extends EntityType>(
    entityType: K
  ): Promise<Result<readonly Immutable<EntityEnvelopeMap[K]>[], DomainError>> {
    try {
      const res = await fetch(`${this.config.baseUrl}/api/sync/${entityType}`, {
        headers: await buildAuthHeaders(this.config),
      });
      if (!res.ok) {
        return err({
          code: 'INTERNAL_ERROR',
          message: `HTTP ${res.status}`,
        });
      }
      const data = (await res.json()) as {
        ok: boolean;
        items: Immutable<EntityEnvelopeMap[K]>[];
      };
      return ok(Object.freeze(data.items));
    } catch (e) {
      return err({
        code: 'INTERNAL_ERROR',
        message: e instanceof Error ? e.message : 'Network error',
      });
    }
  }

  /** 訂閱同源分頁的同步事件（回傳清理函式，對應「無漏真智」） */
  subscribe(
    entityType: EntityType,
    onUpdate: () => void
  ): () => void {
    if (!this.channel) return () => {};

    const handler = (event: MessageEvent<{ type: string; entityType: EntityType }>) => {
      if (event.data?.type === 'UPDATED' && event.data.entityType === entityType) {
        onUpdate();
      }
    };

    this.channel.addEventListener('message', handler);
    return () => this.channel?.removeEventListener('message', handler);
  }

  dispose(): void {
    this.channel?.close();
  }
}
