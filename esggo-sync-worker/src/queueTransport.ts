import { ok, err, type Result } from 'neverthrow';
import type { DomainError, Immutable } from './domain/registry';

export interface QueueMessage<T> {
  readonly id: string;
  readonly entityType: string;
  readonly payload: Immutable<T>;
  readonly enqueuedAt: number;
}

export class CloudflareQueueTransport<T extends { readonly id: string; readonly entityType: string }> {
  constructor(private readonly queue: Queue<QueueMessage<T>>) {}

  async send(message: Immutable<T>): Promise<Result<void, DomainError>> {
    try {
      await this.queue.send({
        id: message.id as string,
        entityType: message.entityType as string,
        payload: message,
        enqueuedAt: Date.now(),
      });
      return ok(undefined);
    } catch (e) {
      return err({
        code: 'TRANSPORT_ERROR',
        message: e instanceof Error ? e.message : 'Failed to enqueue message',
      });
    }
  }
}

/**
 * Worker Queue Consumer 入口（對應「無始無終」非同步消費迴圈）
 */
export async function handleQueueBatch<T>(
  batch: MessageBatch<QueueMessage<T>>,
  processor: (msg: QueueMessage<T>) => Promise<Result<void, DomainError>>
): Promise<void> {
  for (const message of batch.messages) {
    const res = await processor(message.body);
    if (res.isOk()) {
      message.ack();
    } else {
      // 交由 Cloudflare Queue 指數退避重試（無生法忍）
      message.retry();
    }
  }
}
