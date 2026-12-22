import type { MiddlewareHandler } from 'hono';

export interface RateLimitOptions {
  /** 時間視窗（毫秒），例如 60_000 = 1 分鐘 */
  readonly windowMs: number;
  /** 視窗內允許的最大請求數 */
  readonly maxRequests: number;
  /** 識別前綴，用於區分不同端點（例如 'sync' vs 'sprite-ai'） */
  readonly bucketPrefix: string;
}

interface BucketState {
  count: number;
  resetAt: number;
}

// 單一 Isolate 記憶體快取（適合免費層零成本防護）
// 若需跨全球節點嚴格同步配額，可改接 Cloudflare KV 或 Durable Objects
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

    // 優先使用 Supabase Auth User ID（若已通過驗票），否則退回 CF-Connecting-IP
    const userId = (c.get('userId' as never) as string | undefined) ?? null;
    const ip =
      c.req.header('CF-Connecting-IP') ??
      c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ??
      'unknown';

    const key = `${options.bucketPrefix}:${userId ?? ip}`;
    const existing = memoryBuckets.get(key);

    if (!existing || now >= existing.resetAt) {
      memoryBuckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
    } else {
      if (existing.count >= options.maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        c.header('Retry-After', String(retryAfterSec));
        c.header('X-RateLimit-Limit', String(options.maxRequests));
        c.header('X-RateLimit-Remaining', '0');

        return c.json(
          {
            ok: false,
            error: {
              code: 'RATE_LIMITED',
              message: `請求過於頻繁，請於 ${retryAfterSec} 秒後再試`,
            },
          },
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