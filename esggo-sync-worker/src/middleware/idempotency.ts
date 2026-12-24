import type { MiddlewareHandler } from 'hono';

interface CachedResponseEntry {
  readonly status: number;
  readonly body: string;
  readonly expiresAt: number;
}

const IDEMPOTENCY_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 256;
const responseCache = new Map<string, CachedResponseEntry>();

function pruneExpired(now: number): void {
  if (responseCache.size < MAX_CACHE_ENTRIES) return;
  for (const [k, v] of responseCache.entries()) {
    if (v.expiresAt <= now || responseCache.size >= MAX_CACHE_ENTRIES) {
      responseCache.delete(k);
    }
    if (responseCache.size < MAX_CACHE_ENTRIES * 0.75) break;
  }
}

export function idempotencyMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    const method = c.req.method.toUpperCase();
    if (method !== 'POST' && method !== 'PATCH') {
      await next();
      return;
    }

    const key = c.req.header('X-Idempotency-Key')?.trim();
    if (!key || key.length > 128) {
      await next();
      return;
    }

    const now = Date.now();
    const userId = (c.get('userId' as never) as string | undefined) ?? 'anon';
    const cacheKey = `${userId}:${method}:${c.req.path}:${key}`;
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > now) {
      c.header('X-Idempotent-Replay', 'true');
      c.header('Content-Type', 'application/json; charset=utf-8');
      return c.body(hit.body, hit.status as 200);
    }

    await next();

    if (c.res.status >= 200 && c.res.status < 300) {
      const contentType = c.res.headers.get('Content-Type') ?? '';
      if (contentType.includes('application/json')) {
        const cloned = c.res.clone();
        const body = await cloned.text().catch(() => '');
        if (body && body.length <= 32_768) {
          pruneExpired(now);
          responseCache.set(cacheKey, {
            status: c.res.status,
            body,
            expiresAt: now + IDEMPOTENCY_TTL_MS,
          });
        }
      }
    }
  };
}
