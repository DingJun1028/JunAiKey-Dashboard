import type { EntityType, EntityEnvelopeMap, Immutable } from '../domain/registry';

export type SyncBroadcastMessage =
  | { type: 'RECORD_UPDATED'; record: Immutable<EntityEnvelopeMap[EntityType]>; senderTabId: string }
  | { type: 'OUTBOX_FLUSHED'; uuids: string[]; senderTabId: string };

const CHANNEL_NAME = 'esggo_sync_bus_v1';

export class SyncBroadcastBus {
  private readonly channel: BroadcastChannel | null;
  public readonly tabId: string;

  constructor(onMessage: (msg: SyncBroadcastMessage) => void) {
    this.tabId = `tab-${crypto.randomUUID().slice(0, 8)}`;

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event: MessageEvent<SyncBroadcastMessage>) => {
        if (event.data?.senderTabId === this.tabId) return;
        onMessage(event.data);
      };
    } else {
      this.channel = null;
    }
  }

  emitRecordUpdated(record: Immutable<EntityEnvelopeMap[EntityType]>): void {
    this.channel?.postMessage({
      type: 'RECORD_UPDATED',
      record,
      senderTabId: this.tabId,
    } satisfies SyncBroadcastMessage);
  }

  emitOutboxFlushed(uuids: string[]): void {
    this.channel?.postMessage({
      type: 'OUTBOX_FLUSHED',
      uuids,
      senderTabId: this.tabId,
    } satisfies SyncBroadcastMessage);
  }

  close(): void {
    this.channel?.close();
  }
}