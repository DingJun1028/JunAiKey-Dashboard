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

  it('POST /api/sync 寫入合法 tcg_card 應回傳 202，GET 應可依類型查詢', async () => {
    const storage = createInMemoryStorage();
    const app = createWorkerApp(() => storage);

    const cardEnvelope = {
      id: 'card-peak-01',
      entityType: 'tcg_card',
      origin: { region: 'ap-east-1', nodeId: 'client-01' },
      timestamp: Date.now(),
      meta: {
        cardName: '萬能元鑰·巔峰',
        tier: 'PEAK',
        elementIndex: 7,
        cost: 3,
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
    expect(postBody.entityType).toBe('tcg_card');

    const getRes = await app.request('/api/sync/tcg_card', { method: 'GET', headers: authHeaders }, env);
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
