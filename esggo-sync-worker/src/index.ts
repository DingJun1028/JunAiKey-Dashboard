import { createWorkerApp, type Env } from './worker';
import { createSupabaseStorage } from './storageAdapter';
import { RateLimiterDO } from './rateLimiterDO';

export { RateLimiterDO };

const app = createWorkerApp((env) => {
  const prodEnv = env as Env & { readonly SUPABASE_SERVICE_ROLE_KEY: string };
  return createSupabaseStorage({
    url: prodEnv.SUPABASE_URL,
    serviceRoleKey: prodEnv.SUPABASE_SERVICE_ROLE_KEY,
    tableName: 'omniesggo_master',
  });
});

export default {
  fetch: app.fetch,
  async queue(batch: MessageBatch<unknown>, env: Env): Promise<void> {
    for (const message of batch.messages) {
      console.log('Queue message received:', message.body);
      message.ack();
    }
  },
  async scheduled(event: ScheduledEvent, _env: Env, _ctx: ExecutionContext): Promise<void> {
    console.log(JSON.stringify({ level: 'info', event: 'entropy_alchemy_cron', cron: event.cron, scheduledTime: event.scheduledTime }));
  },
};