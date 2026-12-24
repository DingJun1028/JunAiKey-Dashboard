import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createWorkerApp, type Env } from './worker';

const getUserMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: getUserMock } }),
}));

describe('POST /api/gennie/think (Cloudflare Workers AI)', () => {
  const aiRunMock = vi.fn();
  const env: Env = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-test',
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test',
    AI: { run: aiRunMock } as unknown as Ai,
  };

  beforeEach(() => {
    getUserMock.mockReset();
    aiRunMock.mockReset();
  });

  it('缺少有效 JWT 時應回傳 401', async () => {
    const app = createWorkerApp(() => ({} as never));
    const res = await app.request(
      '/api/gennie/think',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: '幫我排優先級',
          valence: 0.2,
          pendingTaskCount: 3,
          staleInboxCount: 1,
        }),
      },
      env
    );
    expect(res.status).toBe(401);
  });

  it('valence 超出 [-1, 1] 範圍應回傳 400 VALIDATION_ERROR', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const app = createWorkerApp(() => ({} as never));
    const res = await app.request(
      '/api/gennie/think',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-jwt',
        },
        body: JSON.stringify({
          prompt: '測試超範圍',
          valence: 2.5,
          pendingTaskCount: 1,
          staleInboxCount: 0,
        }),
      },
      env
    );
    expect(res.status).toBe(400);
  });

  it('合法請求應呼叫 env.AI.run 並回傳凍結的繁中建議 (200)', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    aiRunMock.mockResolvedValue({ response: '先完成今天最重要的一件事，剩下的交給收件匣。' });

    const app = createWorkerApp(() => ({} as never));
    const res = await app.request(
      '/api/gennie/think',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-jwt',
        },
        body: JSON.stringify({
          prompt: '我現在該先做什麼？',
          valence: 0.5,
          pendingTaskCount: 2,
          staleInboxCount: 0,
        }),
      },
      env
    );

    expect(res.status).toBe(200);
    expect(aiRunMock).toHaveBeenCalledTimes(1);
    const body = await res.json<{ ok: boolean; reply: string }>();
    expect(body.ok).toBe(true);
    expect(body.reply).toContain('最重要');
  });
});