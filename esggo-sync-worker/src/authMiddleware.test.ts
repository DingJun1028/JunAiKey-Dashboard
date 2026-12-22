import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { supabaseAuthMiddleware, type AuthEnv, type AuthVariables } from './authMiddleware';

const getUserMock = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      getUser: getUserMock,
    },
  }),
}));

describe('supabaseAuthMiddleware', () => {
  const env: AuthEnv = {
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test-key',
  };

  const createTestApp = () => {
    const app = new Hono<{ Bindings: AuthEnv; Variables: AuthVariables }>();
    app.use('/api/sync*', supabaseAuthMiddleware);
    app.get('/api/sync/ping', (c) => {
      const user = c.get('user');
      return c.json({ ok: true, userId: user.id, frozen: Object.isFrozen(user) });
    });
    return app;
  };

  beforeEach(() => {
    getUserMock.mockReset();
  });

  it('缺少 Authorization 標頭應回傳 401 UNAUTHORIZED', async () => {
    const app = createTestApp();
    const res = await app.request('/api/sync/ping', {}, env);
    expect(res.status).toBe(401);
    const body = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('無效或過期 Token 應回傳 401 UNAUTHORIZED', async () => {
    getUserMock.mockResolvedValue({ data: { user: null }, error: { message: 'JWT expired' } });
    const app = createTestApp();
    const res = await app.request(
      '/api/sync/ping',
      { headers: { Authorization: 'Bearer expired-token' } },
      env
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: { message: string } };
    expect(body.error.message).toBe('JWT expired');
  });

  it('合法 Token 應注入凍結的 user 物件並放行 (200)', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-dingjun-01', email: 'jun@esgsunshine.com' } },
      error: null,
    });
    const app = createTestApp();
    const res = await app.request(
      '/api/sync/ping',
      { headers: { Authorization: 'Bearer valid-jwt' } },
      env
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; userId: string; frozen: boolean };
    expect(body).toEqual({ ok: true, userId: 'user-dingjun-01', frozen: true });
  });
});
