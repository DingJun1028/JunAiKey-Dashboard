import { describe, it, expect, vi } from 'vitest';
import { ok } from 'neverthrow';
import { runScheduledEntropyAlchemy } from './index';
import type { SyncStorage } from './syncService';
import type { Env } from './worker';

describe('runScheduledEntropyAlchemy (Workers Cron)', () => {
  const baseEnv = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-cron-test',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_JWT_SECRET: 'test-secret',
  } as unknown as Env;

  it('summarizes second_brain & quest_dispatch with Workers AI and records entropy_evolution', async () => {
    const put = vi.fn().mockResolvedValue(ok(undefined));
    const listByType = vi.fn().mockImplementation(async (entityType: string) => {
      if (entityType === 'second_brain') {
        return ok([
          {
            id: 'sb-1',
            entityType: 'second_brain',
            origin: { region: 'ap-east-1', nodeId: 'n1' },
            timestamp: 1735000000000,
            meta: {
              kind: 'semantic',
              content: '建立萬能知識分身自動向量寫入閉環',
              tags: ['#第二大腦'],
              importance: 0.9,
            },
          },
        ]);
      }
      return ok([
        {
          id: 'q-1',
          entityType: 'quest_dispatch',
          origin: { region: 'ap-east-1', nodeId: 'n1' },
          timestamp: 1735000000000,
          meta: { title: '完成 E2E 測試', status: 'completed' },
        },
      ]);
    });

    const storage: SyncStorage = { put, listByType };
    const env = {
      ...baseEnv,
      AI: {
        run: vi.fn().mockResolvedValue({ response: '知識分身已串聯向量檢索與任務閉環，建議持續強化週期蒸餾。' }),
      } as unknown as Ai,
    };

    const res = await runScheduledEntropyAlchemy(
      env,
      { cron: '0 4 * * *', scheduledTime: Date.UTC(2026, 11, 25, 4, 0, 0) },
      storage
    );

    expect(res.ok).toBe(true);
    expect(res.secondBrainCount).toBe(1);
    expect(res.questsCompleted).toBe(1);
    expect(res.evolvedId).toBe('cron-entropy-2026-12-25');
    expect(put).toHaveBeenCalledTimes(1);
    const saved = put.mock.calls[0]?.[0] as {
      entityType: string;
      meta: { improvements: string[]; entropyScore: number };
    };
    expect(saved.entityType).toBe('entropy_evolution');
    expect(saved.meta.improvements[0]).toContain('知識分身已串聯向量檢索');
    expect(saved.meta.entropyScore).toBe(0.55);
  });

  it('falls back cleanly without AI binding', async () => {
    const put = vi.fn().mockResolvedValue(ok(undefined));
    const listByType = vi.fn().mockResolvedValue(ok([]));
    const storage: SyncStorage = { put, listByType };

    const res = await runScheduledEntropyAlchemy(
      { ...baseEnv, AI: undefined },
      { cron: '0 4 * * *', scheduledTime: Date.UTC(2026, 11, 26, 4, 0, 0) },
      storage
    );

    expect(res.ok).toBe(true);
    expect(res.secondBrainCount).toBe(0);
    expect(put).toHaveBeenCalledTimes(1);
    const saved = put.mock.calls[0]?.[0] as { meta: { improvements: string[] } };
    expect(saved.meta.improvements[0]).toContain('定時熵減煉金完成');
  });
});
