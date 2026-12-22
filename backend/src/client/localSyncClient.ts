import { HlcClock, type HlcTimestamp } from '../domain/hlcClock';
import { mergeFieldCrdt, type FieldCrdtState } from '../domain/hlc';
import { indexedDbAdapter } from './indexedDbAdapter';
import { SyncBroadcastBus } from './syncBroadcast';
import { BackoffTracker } from './retryPolicy';

export interface SyncEntityRecord extends FieldCrdtState<{
  title: string;
  sourceOrigin: string;
  deletedAt: number | null;
}> {
  updatedAt: number;
}

const STORAGE_CLOCK_KEY = 'esggo_hlc_clock';
const STORAGE_NODE_ID_KEY = 'esggo_node_id';
const STORAGE_LAST_PULL_KEY = 'esggo_last_pull_ts';

function getOrCreateNodeId(): string {
  if (typeof localStorage === 'undefined') return `web-${crypto.randomUUID().slice(0, 8)}`;
  const existing = localStorage.getItem(STORAGE_NODE_ID_KEY);
  if (existing) return existing;
  const created = `web-${crypto.randomUUID().slice(0, 8)}`;
  localStorage.setItem(STORAGE_NODE_ID_KEY, created);
  return created;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class LocalSyncClient {
  private readonly clock: HlcClock;
  private readonly store = new Map<string, SyncEntityRecord>();
  private readonly outbox = new Set<string>();
  private listeners = new Set<() => void>();
  private isFlushing = false;
  private hydrated = false;
  private readonly backoff = new BackoffTracker();
  private readonly bus = new SyncBroadcastBus((msg) => {
    if (msg.type === 'RECORD_UPDATED') {
      const local = this.store.get(msg.record.uuid);
      const mergedRecord: SyncEntityRecord = local
        ? {
            ...mergeFieldCrdt(local, msg.record).merged,
            updatedAt: Math.max(local.updatedAt, msg.record.updatedAt),
          }
        : msg.record;

      this.store.set(msg.record.uuid, mergedRecord);
      this.notify();
    }

    if (msg.type === 'OUTBOX_FLUSHED') {
      for (const uuid of msg.uuids) {
        this.outbox.delete(uuid);
        this.backoff.clear(uuid);
      }
      this.notify();
    }
  });

  constructor(private readonly apiBaseUrl: string) {
    const nodeId = getOrCreateNodeId();
    const persistedHlc = (typeof localStorage !== 'undefined'
      ? localStorage.getItem(STORAGE_CLOCK_KEY)
      : null) ?? undefined;
    this.clock = new HlcClock(nodeId, persistedHlc);

    if (typeof window !== 'undefined') {
      void this.hydrate();
      window.addEventListener('online', () => {
        void this.flushOutbox();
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

  private persistClock(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_CLOCK_KEY, this.clock.current());
    }
  }

  getAll(): SyncEntityRecord[] {
    return Array.from(this.store.values()).filter((r) => r.fields.deletedAt === null);
  }

  getPendingCount(): number {
    return this.outbox.size;
  }

  async hydrate(): Promise<void> {
    if (this.hydrated || typeof indexedDB === 'undefined') return;
    const [records, pendingUuids] = await Promise.all([
      indexedDbAdapter.loadAllRecords(),
      indexedDbAdapter.loadOutbox(),
    ]);

    for (const rec of records) {
      this.store.set(rec.uuid, rec);
    }
    for (const uuid of pendingUuids) {
      this.outbox.add(uuid);
    }

    this.hydrated = true;
    this.notify();

    if (typeof navigator !== 'undefined' && navigator.onLine && this.outbox.size > 0) {
      void this.flushOutbox();
    }
  }

  upsertLocal(
    uuid: string,
    patch: Partial<{ title: string; sourceOrigin: string; deletedAt: number | null }>
  ): SyncEntityRecord {
    const now = Date.now();
    const existing = this.store.get(uuid);

    const nextFields = {
      title: patch.title ?? existing?.fields.title ?? '',
      sourceOrigin: patch.sourceOrigin ?? existing?.fields.sourceOrigin ?? this.clock.nodeId,
      deletedAt: patch.deletedAt !== undefined ? patch.deletedAt : (existing?.fields.deletedAt ?? null),
    };

    const nextClocks: Partial<Record<keyof typeof nextFields, HlcTimestamp>> = {
      ...(existing?.clocks ?? {}),
    };

    for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
      if (patch[key] !== undefined) {
        nextClocks[key as keyof typeof nextFields] = this.clock.tick(now);
      }
    }

    const record: SyncEntityRecord = {
      uuid,
      fields: nextFields,
      clocks: nextClocks,
      updatedAt: now,
    };

    this.store.set(uuid, record);
    this.outbox.add(uuid);
    this.persistClock();
    this.notify();

    if (typeof indexedDB !== 'undefined') {
      void indexedDbAdapter.saveRecord(record);
      void indexedDbAdapter.addToOutbox(uuid);
    }

    this.bus.emitRecordUpdated(record);

    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void this.flushOutbox();
    }

    return record;
  }

  async flushOutbox(): Promise<void> {
    if (this.isFlushing || this.outbox.size === 0) return;
    this.isFlushing = true;

    try {
      const pendingUuids = Array.from(this.outbox);

      for (const uuid of pendingUuids) {
        if (!this.backoff.canAttempt(uuid)) continue;

        const localRecord = this.store.get(uuid);
        if (!localRecord) {
          this.outbox.delete(uuid);
          continue;
        }

        const canonical = JSON.stringify({
          uuid: localRecord.uuid,
          title: localRecord.fields.title,
          version: 1,
        });
        const payloadHash = await sha256Hex(canonical);

        let res: Response;
        try {
          res = await fetch(`${this.apiBaseUrl}/api/v1/sync/commit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uuid: localRecord.uuid,
              entityType: 'task',
              fields: localRecord.fields,
              clocks: localRecord.clocks,
              payloadHash,
              sourceOrigin: localRecord.fields.sourceOrigin,
              updatedAt: localRecord.updatedAt,
              deletedAt: localRecord.fields.deletedAt,
            }),
          });
        } catch {
          this.backoff.recordFailure(uuid);
          continue;
        }

        if (!res.ok) {
          this.backoff.recordFailure(uuid);
          continue;
        }

        const json = (await res.json()) as {
          ok: boolean;
          data?: {
            uuid: string;
            fields: SyncEntityRecord['fields'];
            clocks: SyncEntityRecord['clocks'];
          };
        };

        if (json.ok && json.data) {
          for (const clockVal of Object.values(json.data.clocks)) {
            if (clockVal) {
              this.clock.receive(clockVal);
            }
          }
          this.persistClock();

          const { merged } = mergeFieldCrdt(localRecord, {
            uuid: json.data.uuid,
            fields: json.data.fields,
            clocks: json.data.clocks,
          });

          const nextRecord: SyncEntityRecord = {
            ...merged,
            updatedAt: Date.now(),
          };

          this.store.set(uuid, nextRecord);
          this.outbox.delete(uuid);

          if (typeof indexedDB !== 'undefined') {
            void indexedDbAdapter.saveRecord(nextRecord);
            void indexedDbAdapter.removeFromOutbox(uuid);
          }

          this.backoff.clear(uuid);
          this.bus.emitOutboxFlushed([uuid]);
          this.notify();
        } else {
          this.backoff.recordFailure(uuid);
        }
      }
    } finally {
      this.isFlushing = false;
    }
  }

  async pullDelta(): Promise<number> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

    const since = Number(
      (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_LAST_PULL_KEY) : null) ?? '0'
    );

    let res: Response;
    try {
      res = await fetch(`${this.apiBaseUrl}/api/v1/sync/pull?since=${since}`, {
        method: 'GET',
      });
    } catch {
      return 0;
    }

    if (!res.ok) return 0;

    const json = (await res.json()) as {
      ok: boolean;
      serverTimestamp?: number;
      data?: SyncEntityRecord[];
    };

    if (!json.ok || !json.data) return 0;

    let mergedCount = 0;

    for (const remote of json.data) {
      for (const clockVal of Object.values(remote.clocks)) {
        if (clockVal) {
          this.clock.receive(clockVal);
        }
      }

      const local = this.store.get(remote.uuid);
      const nextRecord: SyncEntityRecord = local
        ? {
            ...mergeFieldCrdt(local, remote).merged,
            updatedAt: Math.max(local.updatedAt, remote.updatedAt),
          }
        : remote;

      this.store.set(remote.uuid, nextRecord);
      if (typeof indexedDB !== 'undefined') {
        void indexedDbAdapter.saveRecord(nextRecord);
      }
      mergedCount += 1;
    }

    this.persistClock();
    if (json.serverTimestamp && typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_LAST_PULL_KEY, String(json.serverTimestamp));
    }
    if (mergedCount > 0) {
      this.notify();
    }

    return mergedCount;
  }

  async syncAll(): Promise<void> {
    await this.flushOutbox();
    await this.pullDelta();
  }
}
