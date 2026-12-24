import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ok } from 'neverthrow';
import { createWorkerApp, type Env } from './worker';
import type { SyncStorage } from './syncService';

const getUserMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: getUserMock } }),
}));

function createInMemoryStorage(): SyncStorage {
  return {
    async put() {
      return ok(undefined);
    },
    async listByType() {
      return ok([] as any);
    },
  } as any;
}

describe('Backend Security & Hardening', () => {
  const aiRunMock = vi.fn();
  const baseEnv: Env = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-hardening-test',
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-test',
    AI: { run: aiRunMock } as unknown as Ai,
  };

  let currentUserId = 'user-hardening-1';

  beforeEach(() => {
    currentUserId = 'user-hardening-1';
    getUserMock.mockReset();
    aiRunMock.mockReset();
    getUserMock.mockImplementation(() =>
      Promise.resolve({ data: { user: { id: currentUserId } }, error: null })
    );
  });

  it('idempotencyMiddleware runs AFTER auth: unauthenticated replay with same X-Idempotency-Key returns 401', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const key = `idem-auth-${Date.now()}`;

    const envelope = {
      id: 'card-idem-01',
      entityType: 'omnicard_tcg',
      origin: { region: 'ap-east-1', nodeId: 'client-01' },
      timestamp: Date.now(),
      meta: {
        cardCode: 'OM01-002',
        cardName: 'Test Card',
        expansion: 'OM01',
        rarity: 'SR',
        faction: '萬能核心',
        manaCost: 2,
        summonSource: 'starlight_gate',
      },
    };

    const authedRes = await app.request(
      '/api/sync',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-jwt',
          'X-Idempotency-Key': key,
        },
        body: JSON.stringify(envelope),
      },
      baseEnv
    );
    expect(authedRes.status).toBe(202);

    const unauthRes = await app.request(
      '/api/sync',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': key,
        },
        body: JSON.stringify(envelope),
      },
      baseEnv
    );
    expect(unauthRes.status).toBe(401);
  });

  it('POST /api/rpg/xp rejects negative or out-of-range XP with 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => ({ from: vi.fn() }));
    const resNeg = await app.request(
      '/api/rpg/xp',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ amount: -100 }),
      },
      baseEnv
    );
    expect(resNeg.status).toBe(400);

    const resHuge = await app.request(
      '/api/rpg/xp',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ amount: 9999999 }),
      },
      baseEnv
    );
    expect(resHuge.status).toBe(400);
  });

  it('POST /api/rpg/habits/:id/checkin returns 404 when habit does not exist (no free XP)', async () => {
    const insertMock = vi.fn();
    const mockSb = {
      from: (table: string) => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
        insert: insertMock,
      }),
    };
    const app = createWorkerApp(() => createInMemoryStorage(), () => mockSb);
    const res = await app.request(
      '/api/rpg/habits/nonexistent-habit/checkin',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-jwt' },
      },
      baseEnv
    );
    expect(res.status).toBe(404);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('POST /api/rpg/entropy-alchemy validates TypeBox schema and rejects invalid action/negative staleCount', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const resBadAction = await app.request(
      '/api/rpg/entropy-alchemy',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ staleCount: 3, action: 'hack_xp' }),
      },
      baseEnv
    );
    expect(resBadAction.status).toBe(400);

    const resNeg = await app.request(
      '/api/rpg/entropy-alchemy',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ staleCount: -5, action: 'transmute_dust' }),
      },
      baseEnv
    );
    expect(resNeg.status).toBe(400);

    const resOk = await app.request(
      '/api/rpg/entropy-alchemy',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ staleCount: 2, action: 'split_micro' }),
      },
      baseEnv
    );
    expect(resOk.status).toBe(200);
  });

  it('POST /api/rpg/agent-dispatch does not leak raw AI errors and returns 503 on AI failure', async () => {
    aiRunMock.mockRejectedValue(new Error('Internal secret upstream failure'));
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request(
      '/api/rpg/agent-dispatch',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ missionTitle: 'Analyze ESG metrics' }),
      },
      baseEnv
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { ok: boolean; error: { code: string; message: string } };
    expect(body.ok).toBe(false);
    expect(body.error.message).not.toContain('Internal secret upstream failure');
  });

  it('POST /api/junaikey/flow validates TypeBox schema and enforces userId from JWT', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const badRes = await app.request(
      '/api/junaikey/flow',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ input: 'hello', modules: ['not_a_module'] }),
      },
      baseEnv
    );
    expect(badRes.status).toBe(400);

    currentUserId = 'real-jwt-user';
    const okRes = await app.request(
      '/api/junaikey/flow',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({
          input: 'ESG audit',
          modules: ['omni_govern'],
          userId: 'spoofed-victim-user',
        }),
      },
      baseEnv
    );
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { ok: boolean; flow: { userId: string } };
    expect(body.flow.userId).toBe('real-jwt-user');
  });

  it('POST /api/search validates 768 finite numbers and count bounds', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const badStrings = await app.request(
      '/api/search',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ embedding: new Array(768).fill('bad') }),
      },
      baseEnv
    );
    expect(badStrings.status).toBe(400);

    const badCount = await app.request(
      '/api/search',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ embedding: new Array(768).fill(0.1), count: 5000 }),
      },
      baseEnv
    );
    expect(badCount.status).toBe(400);
  });

  it('GET /api/saas/account sets Cache-Control: private, no-store', async () => {
    const app = createWorkerApp(() => createInMemoryStorage());
    const res = await app.request(
      '/api/saas/account',
      { method: 'GET', headers: { Authorization: 'Bearer valid-jwt' } },
      baseEnv
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('Rate limiting enforces 10 req/min on /api/junaikey/flow', async () => {
    currentUserId = `rate-limit-user-${Date.now()}`;
    const app = createWorkerApp(() => createInMemoryStorage());
    let lastStatus = 200;
    for (let i = 0; i < 11; i++) {
      const res = await app.request(
        '/api/junaikey/flow',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
          body: JSON.stringify({ input: 'test', modules: ['omni_govern'] }),
        },
        baseEnv
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
