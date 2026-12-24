import type { EntityType, EntityEnvelopeMap, Immutable } from '../domain/registry';
import { indexedDbAdapter } from './indexedDbAdapter';
import { SyncBroadcastBus } from './syncBroadcast';
import { BackoffTracker } from './retryPolicy';

const STORAGE_LAST_PULL_KEY = 'esggo_last_pull_ts';

function getOrCreateNodeId(): string {
  if (typeof localStorage === 'undefined') return 'ssr-node';
  const existing = localStorage.getItem('esggo_node_id');
  if (existing) return existing;
  const created = `web-${crypto.randomUUID().slice(0, 8)}`;
  localStorage.setItem('esggo_node_id', created);
  return created;
}

export class LocalSyncClient {
  private readonly nodeId: string;
  private readonly region: string;
  private readonly store = new Map<string, Immutable<EntityEnvelopeMap[EntityType]>>();
  private readonly outbox = new Set<string>();
  private readonly backoff = new BackoffTracker();
  private readonly listeners = new Set<() => void>();
  private readonly bus: SyncBroadcastBus;
  private isFlushing = false;
  private hydrated = false;

  constructor(private readonly apiBaseUrl: string, region = 'ap-east-1') {
    this.region = region;
    this.nodeId = getOrCreateNodeId();

    this.bus = new SyncBroadcastBus((msg) => {
      if (msg.type === 'RECORD_UPDATED') {
        void this.applyRemoteRecord(msg.record as Immutable<EntityEnvelopeMap[EntityType]>);
      } else if (msg.type === 'OUTBOX_FLUSHED') {
        for (const uuid of msg.uuids) {
          this.outbox.delete(uuid);
          this.backoff.clear(uuid);
        }
        this.notify();
      }
    });

    if (typeof window !== 'undefined') {
      void this.hydrate();
      window.addEventListener('online', () => {
        void this.syncAll();
      });
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }

  getAll(): Immutable<EntityEnvelopeMap[EntityType]>[] {
    return [...this.store.values()];
  }

  getPendingCount(): number {
    return this.outbox.size;
  }

  async upsertLocal<K extends EntityType>(
    id: string,
    entityType: K,
    meta: EntityEnvelopeMap[K]['meta']
  ): Promise<Immutable<EntityEnvelopeMap[K]>> {
    const now = Date.now();
    const record = Object.freeze({
      id: id.trim().toLowerCase(),
      entityType,
      origin: { region: this.region, nodeId: this.nodeId },
      timestamp: now,
      meta,
    }) as Immutable<EntityEnvelopeMap[K]>;

    const rid = record.id as string;
    this.store.set(rid, record as Immutable<EntityEnvelopeMap[EntityType]>);
    this.outbox.add(rid);

    this.bus.emitRecordUpdated(record as Immutable<EntityEnvelopeMap[EntityType]>);
    this.notify();

    if (typeof indexedDB !== 'undefined') {
      void indexedDbAdapter.saveRecord(record as any);
      void indexedDbAdapter.addToOutbox(rid);
    }

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void this.flushOutbox();
    }

    return record;
  }

  async flushOutbox(): Promise<void> {
    if (this.isFlushing || this.outbox.size === 0) return;
    this.isFlushing = true;

    try {
      const flushedUuids: string[] = [];

      for (const uuid of Array.from(this.outbox)) {
        if (!this.backoff.canAttempt(uuid)) continue;

        const localRecord = this.store.get(uuid);
        if (!localRecord) {
          this.outbox.delete(uuid);
          continue;
        }

        try {
          const res = await fetch(`${this.apiBaseUrl}/api/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localRecord),
          });

          if (!res.ok) {
            this.backoff.recordFailure(uuid);
            continue;
          }

          const json = (await res.json()) as { ok: boolean; id?: string };
          if (json.ok) {
            this.outbox.delete(uuid);
            this.backoff.clear(uuid);
            flushedUuids.push(uuid);

            if (typeof indexedDB !== 'undefined') {
              void indexedDbAdapter.removeFromOutbox(uuid);
            }
          }
        } catch {
          this.backoff.recordFailure(uuid);
        }
      }

      if (flushedUuids.length > 0) {
        this.bus.emitOutboxFlushed(flushedUuids);
        this.notify();
      }
    } finally {
      this.isFlushing = false;
    }
  }

  async pullDelta(entityType?: EntityType): Promise<number> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

    const since =
      typeof localStorage !== 'undefined'
        ? Number(localStorage.getItem(STORAGE_LAST_PULL_KEY) ?? '0')
        : 0;

    const types: EntityType[] = entityType
      ? [entityType]
      : ['quest_dispatch', 'economy_pulse', 'citadel_layout', 'omnicard_tcg'];

    let total = 0;
    for (const et of types) {
      try {
        const res = await fetch(`${this.apiBaseUrl}/api/sync/${et}`);
        if (!res.ok) continue;
        const json = (await res.json()) as { ok: boolean; items?: any[] };
        if (!json.ok || !json.items) continue;

        for (const remote of json.items) {
          await this.applyRemoteRecord(remote);
        }
        total += json.items.length;
      } catch {
        // skip
      }
    }

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_LAST_PULL_KEY, String(Date.now()));
    }

    return total;
  }

  async syncAll(): Promise<void> {
    await this.flushOutbox();
    await this.pullDelta();
  }

  private async applyRemoteRecord(remote: Immutable<EntityEnvelopeMap[EntityType]>): Promise<void> {
    const existing = this.store.get(remote.id);
    // Last-write-wins by timestamp
    if (existing && existing.timestamp >= remote.timestamp) return;

    this.store.set(remote.id, Object.freeze({ ...remote }));
    this.notify();

    if (typeof indexedDB !== 'undefined') {
      void indexedDbAdapter.saveRecord(remote as any);
    }
  }

  private async hydrate(): Promise<void> {
    if (this.hydrated || typeof indexedDB === 'undefined') return;
    this.hydrated = true;

    try {
      const records = await indexedDbAdapter.loadAllRecords();
      for (const r of records) {
        this.store.set((r as any).id, r as Immutable<EntityEnvelopeMap[EntityType]>);
      }
      this.notify();
    } catch {
      // ignore
    }
  }

  dispose(): void {
    this.bus.close();
  }
}