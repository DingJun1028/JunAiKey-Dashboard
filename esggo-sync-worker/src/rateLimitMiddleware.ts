import type { MiddlewareHandler } from 'hono';

export interface RateLimitOptions {
  readonly windowMs: number;
  readonly maxRequests: number;
  readonly bucketPrefix: string;
}

interface BucketState {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, BucketState>();

function cleanupExpired(now: number) {
  if (memoryBuckets.size < 2000) return;
  for (const [key, state] of memoryBuckets.entries()) {
    if (now >= state.resetAt) memoryBuckets.delete(key);
  }
}

export function createRateLimitMiddleware(options: RateLimitOptions): MiddlewareHandler {
  return async (c, next) => {
    const now = Date.now();
    cleanupExpired(now);

    const userId = (c.get('userId' as never) as string | undefined) ?? null;
    const ip =
      c.req.header('CF-Connecting-IP') ??
      c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ??
      'unknown';

    const key = `${options.bucketPrefix}:${userId ?? ip}`;

    // 全域 Durable Object（若綁定存在）優先，跨 isolate 共享配額
    const doNs = (c.env as { RATE_LIMITER?: DurableObjectNamespace } | undefined)?.RATE_LIMITER;
    if (doNs) {
      const id = doNs.idFromName(key);
      const stub = doNs.get(id);
      const url = new URL('https://rate-limiter.internal/');
      url.searchParams.set('key', key);
      url.searchParams.set('limit', String(options.maxRequests));
      url.searchParams.set('windowMs', String(options.windowMs));
      const res = await stub.fetch(url.toString());
      const data = (await res.json()) as { allowed: boolean; retryAfter: number; remaining: number };
      c.header('X-RateLimit-Limit', String(options.maxRequests));
      c.header('X-RateLimit-Remaining', String(data.remaining));
      if (!data.allowed) {
        c.header('Retry-After', String(data.retryAfter));
        return c.json(
          { ok: false, error: { code: 'RATE_LIMITED', message: `請求過於頻繁，請於 ${data.retryAfter} 秒後再試` } },
          429
        );
      }
      await next();
      return;
    }

    // 退回單一 isolate 記憶體限制器
    const existing = memoryBuckets.get(key);
    if (!existing || now >= existing.resetAt) {
      memoryBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
    } else {
      if (existing.count >= options.maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        c.header('Retry-After', String(retryAfterSec));
        c.header('X-RateLimit-Limit', String(options.maxRequests));
        c.header('X-RateLimit-Remaining', '0');
        return c.json(
          { ok: false, error: { code: 'RATE_LIMITED', message: `請求過於頻繁，請於 ${retryAfterSec} 秒後再試` } },
          429
        );
      }
      existing.count += 1;
    }

    const current = memoryBuckets.get(key)!;
    c.header('X-RateLimit-Limit', String(options.maxRequests));
    c.header('X-RateLimit-Remaining', String(Math.max(0, options.maxRequests - current.count)));
    await next();
  };
}