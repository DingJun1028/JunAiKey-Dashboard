import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { idempotencyMiddleware } from '../idempotency';
import {
  ErrorLogReportSchema,
  GennieThinkRequestSchema,
} from '../../shared/contracts/apiContracts';

describe('idempotencyMiddleware', () => {
  it('replays cached 2xx JSON response when X-Idempotency-Key repeats', async () => {
    let calls = 0;
    const app = new Hono();
    app.use('/api/*', idempotencyMiddleware());
    app.post('/api/mutate', (c) => {
      calls += 1;
      return c.json({ ok: true, count: calls }, 200);
    });

    const key = `idem-${Date.now()}`;
    const res1 = await app.request('/api/mutate', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': key },
    });
    expect(res1.status).toBe(200);
    expect(res1.headers.get('X-Idempotent-Replay')).toBeNull();
    expect(await res1.json()).toEqual({ ok: true, count: 1 });

    const res2 = await app.request('/api/mutate', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': key },
    });
    expect(res2.status).toBe(200);
    expect(res2.headers.get('X-Idempotent-Replay')).toBe('true');
    expect(await res2.json()).toEqual({ ok: true, count: 1 });
    expect(calls).toBe(1);
  });

  it('does not cache requests without X-Idempotency-Key', async () => {
    let calls = 0;
    const app = new Hono();
    app.use('/api/*', idempotencyMiddleware());
    app.post('/api/mutate', (c) => {
      calls += 1;
      return c.json({ ok: true, count: calls }, 200);
    });

    await app.request('/api/mutate', { method: 'POST' });
    await app.request('/api/mutate', { method: 'POST' });
    expect(calls).toBe(2);
  });
});

describe('shared TypeBox API contracts', () => {
  it('validates GennieThinkRequestSchema and ErrorLogReportSchema', () => {
    const gennieCheck = TypeCompiler.Compile(GennieThinkRequestSchema);
    expect(
      gennieCheck.Check({
        prompt: '最佳策略',
        valence: 0.5,
        pendingTaskCount: 3,
        staleInboxCount: 1,
      })
    ).toBe(true);
    expect(
      gennieCheck.Check({
        prompt: '',
        valence: 2,
        pendingTaskCount: -1,
        staleInboxCount: 0,
      })
    ).toBe(false);

    const errCheck = TypeCompiler.Compile(ErrorLogReportSchema);
    expect(
      errCheck.Check({
        level: 'error',
        source: 'api-sync',
        message: 'Timeout',
      })
    ).toBe(true);
    expect(
      errCheck.Check({
        level: 'fatal',
        source: '',
        message: 'bad',
      })
    ).toBe(false);
  });
});
