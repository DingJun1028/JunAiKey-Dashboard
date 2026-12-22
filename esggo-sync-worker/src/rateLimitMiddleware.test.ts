import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { createRateLimitMiddleware } from './rateLimitMiddleware';

describe('createRateLimitMiddleware', () => {
  it('超過配額應回傳 429 RATE_LIMITED 與 Retry-After 標頭', async () => {
    const app = new Hono();
    app.use(
      '/api/test',
      createRateLimitMiddleware({
        windowMs: 60_000,
        maxRequests: 2,
        bucketPrefix: `unit-test-${Date.now()}`,
      })
    );
    app.get('/api/test', (c) => c.json({ ok: true }));

    const r1 = await app.request('/api/test', { headers: { 'CF-Connecting-IP': '1.2.3.4' } });
    const r2 = await app.request('/api/test', { headers: { 'CF-Connecting-IP': '1.2.3.4' } });
    const r3 = await app.request('/api/test', { headers: { 'CF-Connecting-IP': '1.2.3.4' } });

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get('Retry-After')).toBeTruthy();

    const body = await r3.json<{ ok: boolean; error: { code: string } }>();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('RATE_LIMITED');
  });
});