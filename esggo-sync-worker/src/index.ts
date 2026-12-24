import { createWorkerApp, type Env } from './worker';
import { createSupabaseStorage } from './storageAdapter';
import { RateLimiterDO } from './rateLimiterDO';
import { SyncService, type SyncStorage } from './syncService';
import { AiService } from './aiService';

export { RateLimiterDO };

function defaultStorageFactory(env: Env): SyncStorage {
  const prodEnv = env as Env & { readonly SUPABASE_SERVICE_ROLE_KEY: string };
  return createSupabaseStorage({
    url: prodEnv.SUPABASE_URL,
    serviceRoleKey: prodEnv.SUPABASE_SERVICE_ROLE_KEY,
    tableName: 'omniesggo_master',
  });
}

const app = createWorkerApp(defaultStorageFactory);

export async function runScheduledEntropyAlchemy(
  env: Env,
  event: { readonly cron: string; readonly scheduledTime: number },
  injectedStorage?: SyncStorage
): Promise<{ ok: boolean; secondBrainCount: number; questsCompleted: number; evolvedId: string }> {
  const storage = injectedStorage ?? defaultStorageFactory(env);
  const service = new SyncService(storage);

  const [brainRes, questRes] = await Promise.all([
    service.queryByType('second_brain', { limit: 15 }),
    service.queryByType('quest_dispatch', { limit: 15 }),
  ]);

  const memories = brainRes.isOk() ? brainRes.value : [];
  const quests = questRes.isOk() ? questRes.value : [];
  const questsCompleted = quests.filter((q) => (q.meta as { status?: string }).status === 'completed').length;

  const dayKey = new Date(event.scheduledTime).toISOString().slice(0, 10);
  const evolvedId = `cron-entropy-${dayKey}`;

  let insight = `定時熵減煉金完成：掃描 ${memories.length} 筆第二大腦記憶，已完成 ${questsCompleted} 項行動特急件。`;
  if (env.AI && memories.length > 0) {
    const ai = new AiService({ ai: env.AI });
    const sample = memories
      .slice(0, 5)
      .map((m) => String((m.meta as { content?: string }).content ?? '').slice(0, 80))
      .join(' | ');
    const aiRes = await ai.generateText(
      `請用一句繁體中文總結以下近期第二大腦筆記的核心演化方向：${sample}`,
      { maxTokens: 160, temperature: 0.4 }
    );
    if (aiRes.text && !aiRes.text.startsWith('[AI ')) {
      insight = aiRes.text.trim();
    }
  }

  const entropyScore = Number(
    Math.min(1, 0.5 + memories.length * 0.02 + questsCompleted * 0.03).toFixed(2)
  );

  await service.upsertValidated('entropy_evolution', {
    id: evolvedId,
    entityType: 'entropy_evolution',
    origin: {
      region: env.REGION || 'ap-east-1',
      nodeId: env.NODE_ID || 'worker-cron-01',
    },
    timestamp: event.scheduledTime,
    meta: {
      period: dayKey,
      metrics: {
        questsCompleted,
        starlightSummons: 0,
        alchemyShards: memories.length * 5,
        raidBossDamage: questsCompleted * 10,
        gennieXpGain: memories.length * 10,
      },
      improvements: [insight],
      entropyScore,
      delta: 0.05,
    },
  });

  console.log(
    JSON.stringify({
      level: 'info',
      event: 'entropy_alchemy_cron',
      cron: event.cron,
      scheduledTime: event.scheduledTime,
      secondBrainCount: memories.length,
      questsCompleted,
      evolvedId,
    })
  );

  return { ok: true, secondBrainCount: memories.length, questsCompleted, evolvedId };
}

export default {
  fetch: app.fetch,
  async queue(batch: MessageBatch<unknown>, _env: Env): Promise<void> {
    for (const message of batch.messages) {
      console.log('Queue message received:', message.body);
      message.ack();
    }
  },
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runScheduledEntropyAlchemy(env, event));
  },
};