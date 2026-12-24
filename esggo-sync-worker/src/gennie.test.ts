import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ok } from 'neverthrow';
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

  it('當 storage.searchByEmbedding 存在時，gennie/think 應先做語意記憶檢索並注入 prompt', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const fakeVec = Array.from({ length: 768 }, (_, i) => (i === 0 ? 0.42 : 0.01));
    aiRunMock
      .mockResolvedValueOnce({ data: [fakeVec] })
      .mockResolvedValueOnce({ response: '依據你的歷史知識庫，建議先處理 Q1 任務。' });

    const searchByEmbedding = vi.fn().mockResolvedValue(
      ok([
        {
          id: 'mem-01',
          entity_type: 'second_brain',
          meta: { title: 'Q1 優先法則', summary: '先完成高價值任務' },
          similarity: 0.91,
        },
      ])
    );

    const app = createWorkerApp(() => ({ searchByEmbedding } as never));
    const res = await app.request(
      '/api/gennie/think',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({
          prompt: '幫我根據過去筆記排優先級',
          valence: 0.4,
          pendingTaskCount: 3,
          staleInboxCount: 1,
        }),
      },
      env
    );

    expect(res.status).toBe(200);
    expect(searchByEmbedding).toHaveBeenCalledTimes(1);
    expect(aiRunMock).toHaveBeenCalledTimes(2);
    const secondCallPrompt = (aiRunMock.mock.calls[1]?.[1] as { prompt?: string })?.prompt ?? '';
    expect(secondCallPrompt).toContain('[語意記憶檢索參考]');
    expect(secondCallPrompt).toContain('Q1 優先法則');
  });
});

describe('POST /api/search/semantic (Workers AI + pgvector)', () => {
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

  it('空白 query 應回傳 400 VALIDATION_ERROR', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const app = createWorkerApp(() => ({ searchByEmbedding: vi.fn() } as never));
    const res = await app.request(
      '/api/search/semantic',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ query: '   ' }),
      },
      env
    );
    expect(res.status).toBe(400);
  });

  it('無 AI binding 時應回傳 503 AI_UNAVAILABLE', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const app = createWorkerApp(() => ({ searchByEmbedding: vi.fn() } as never));
    const res = await app.request(
      '/api/search/semantic',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ query: '尋找荷米斯星盤筆記' }),
      },
      { ...env, AI: undefined }
    );
    expect(res.status).toBe(503);
  });

  it('合法查詢應透過 Workers AI 產生 768 維向量並呼叫 searchByEmbedding', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const fakeVec = Array.from({ length: 768 }, (_, i) => (i === 0 ? 0.5 : 0.02));
    aiRunMock.mockResolvedValueOnce({ data: [fakeVec] });

    const searchByEmbedding = vi.fn().mockResolvedValue(
      ok([
        {
          id: 'note-1',
          entity_type: 'second_brain',
          meta: { title: '荷米斯星盤筆記' },
          similarity: 0.89,
        },
      ])
    );

    const app = createWorkerApp(() => ({ searchByEmbedding } as never));
    const res = await app.request(
      '/api/search/semantic',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ query: '荷米斯星盤', entityType: 'second_brain', count: 5 }),
      },
      env
    );

    expect(res.status).toBe(200);
    expect(searchByEmbedding).toHaveBeenCalledWith(fakeVec, {
      entityType: 'second_brain',
      threshold: undefined,
      count: 5,
    });
    const body = await res.json<{ ok: boolean; count: number; model: string }>();
    expect(body.ok).toBe(true);
    expect(body.count).toBe(1);
    expect(body.model).toBe('@cf/baai/bge-base-en-v1.5');
  });

  it('auto-generates 768-dim embedding on POST /api/sync for second_brain entities', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const fakeVec = Array.from({ length: 768 }, (_, idx) => (idx === 0 ? 0.42 : 0.01));
    aiRunMock.mockResolvedValueOnce({ data: [fakeVec] });
    const put = vi.fn().mockResolvedValue(ok(undefined));

    const app = createWorkerApp(() => ({ put } as never));
    const res = await app.request(
      '/api/sync',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({
          id: 'sb-auto-embed-1',
          entityType: 'second_brain',
          origin: { region: 'citadel-web', nodeId: 'omninote-citadel' },
          timestamp: 1735000000000,
          meta: {
            kind: 'semantic',
            content: '自動嵌入測試筆記：OmniNote 知識分身閉環',
            tags: ['#第二大腦'],
            importance: 0.9,
          },
        }),
      },
      env
    );

    expect(res.status).toBe(202);
    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[1]).toEqual(fakeVec);
  });

  it('POST /api/search/backfill returns 503 when AI binding is unavailable', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const updateEmbedding = vi.fn().mockResolvedValue(ok(undefined));
    const listByType = vi.fn().mockResolvedValue(ok([]));
    const app = createWorkerApp(() => ({ updateEmbedding, listByType } as never));

    const res = await app.request(
      '/api/search/backfill',
      { method: 'POST', headers: { Authorization: 'Bearer valid-jwt' } },
      { ...env, AI: undefined }
    );

    expect(res.status).toBe(503);
    expect(listByType).not.toHaveBeenCalled();
  });

  it('POST /api/search/backfill scans second_brain entities and updates 768-dim embeddings', async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    const fakeVec = Array.from({ length: 768 }, (_, idx) => (idx === 0 ? 0.55 : 0.02));
    aiRunMock.mockResolvedValueOnce({ data: [fakeVec] });

    const listByType = vi.fn().mockResolvedValue(
      ok([
        {
          id: 'sb-backfill-1',
          entityType: 'second_brain',
          origin: { region: 'client', nodeId: 'web' },
          timestamp: 1735000000000,
          meta: { kind: 'semantic', content: '待補齊向量的舊筆記', tags: ['#第二大腦'], importance: 0.9 },
        },
      ])
    );
    const updateEmbedding = vi.fn().mockResolvedValue(ok(undefined));

    const app = createWorkerApp(() => ({ listByType, updateEmbedding } as never));
    const res = await app.request(
      '/api/search/backfill',
      { method: 'POST', headers: { Authorization: 'Bearer valid-jwt' } },
      env
    );

    expect(res.status).toBe(200);
    expect(listByType).toHaveBeenCalledWith('second_brain', { limit: 20 });
    expect(updateEmbedding).toHaveBeenCalledWith('sb-backfill-1', fakeVec);
    const body = await res.json<{ ok: boolean; processed: number; updated: number }>();
    expect(body).toMatchObject({ ok: true, processed: 1, updated: 1 });
  });
});