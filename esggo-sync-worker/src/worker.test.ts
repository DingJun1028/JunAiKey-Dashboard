import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ok } from 'neverthrow';
import { createWorkerApp } from './worker';
import type { SyncStorage } from './syncService';
import type { EntityType, EntityEnvelopeMap, Immutable } from './domain/registry';

const getUserMock = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: getUserMock,
    },
  }),
}));

function createInMemoryStorage(): SyncStorage {
  const table = new Map<string, Immutable<EntityEnvelopeMap[EntityType]>>();

  return {
    async put(record) {
      table.set(record.id as string, record);
      return ok(undefined);
    },
    async listByType<K extends EntityType>(entityType: K) {
      const items = [...table.values()].filter(
        (row): row is Immutable<EntityEnvelopeMap[K]> => row.entityType === entityType
      );
      return ok(items);
    },
  };
}

describe('Hono Worker API (/api/sync)', () => {
  const env = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-test-01',
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test-key',
    ALLOWED_ORIGINS: 'https://esggo.co,http://localhost:5173',
  };

  const authHeaders = { Authorization: 'Bearer valid-jwt' };

  beforeEach(() => {
    getUserMock.mockReset();
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-test-01', email: 'test@esggo.co' } },
      error: null,
    });
  });

  it('POST /api/sync 寫入合法 omnicard_tcg 應回傳 202，GET 應可依類型查詢', async () => {
    const storage = createInMemoryStorage();
    const app = createWorkerApp(() => storage);

    const cardEnvelope = {
      id: 'card-peak-01',
      entityType: 'omnicard_tcg',
      origin: { region: 'ap-east-1', nodeId: 'client-01' },
      timestamp: Date.now(),
      meta: {
        cardCode: 'OM01-001',
        cardName: '萬能元鑰·巔峰',
        expansion: 'OM01',
        rarity: 'UR',
        faction: '萬能核心',
        manaCost: 3,
        summonSource: 'starlight_gate',
      },
    };

    const postRes = await app.request(
      '/api/sync',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(cardEnvelope),
      },
      env
    );

    expect(postRes.status).toBe(202);
    const postBody = (await postRes.json()) as { ok: boolean; id: string; entityType: string };
    expect(postBody.ok).toBe(true);
    expect(postBody.entityType).toBe('omnicard_tcg');

    const getRes = await app.request('/api/sync/omnicard_tcg', { method: 'GET', headers: authHeaders }, env);
    expect(getRes.status).toBe(200);
    const getBody = (await getRes.json()) as { ok: boolean; count: number };
    expect(getBody.ok).toBe(true);
    expect(getBody.count).toBe(1);
  });

  it('POST /api/sync 傳入未知 entityType 應回傳 404 UNKNOWN_ENTITY_TYPE', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());

    const res = await app.request(
      '/api/sync',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ entityType: 'unknown_table', id: 'x-1' }),
      },
      env
    );

    expect(res.status).toBe(404);
    const body = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(body.error.code).toBe('UNKNOWN_ENTITY_TYPE');
  });

  it('GET /api/sync/:entityType 傳入非法類型應回傳 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request('/api/sync/invalid_type', { method: 'GET', headers: authHeaders }, env);
    expect(res.status).toBe(400);
  });
});

describe('Hono Worker API (/api/sync/export)', () => {
  const env = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-test-01',
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test-key',
    ALLOWED_ORIGINS: 'https://esggo.co,http://localhost:5173',
  };
  const authHeaders = { Authorization: 'Bearer valid-jwt' };

  beforeEach(() => {
    getUserMock.mockReset();
    getUserMock.mockResolvedValue({ data: { user: { id: 'user-test-01', email: 'test@esggo.co' } }, error: null });
  });

  it('format=json 回傳 JSON 結構', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request('/api/sync/export?format=json', { method: 'GET', headers: authHeaders }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    const body = (await res.json()) as { ok: boolean; data: Record<string, unknown> };
    expect(body.ok).toBe(true);
    expect(body.data).toHaveProperty('quest_dispatch');
  });

  it('format=md 回傳 markdown', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request('/api/sync/export?format=md', { method: 'GET', headers: authHeaders }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    const text = await res.text();
    expect(text).toContain('# JunAiKey Export');
  });

  it('format=csv 回傳 csv', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request('/api/sync/export?format=csv', { method: 'GET', headers: authHeaders }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    const text = await res.text();
    expect(text).toContain('type,id');
  });
});
