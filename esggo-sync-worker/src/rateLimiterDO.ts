// Cloudflare Durable Object: 全域速率限制器（跨 isolate 共享）
export class RateLimiterDO {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const key = url.searchParams.get('key') ?? 'default';
    const limit = Number(url.searchParams.get('limit') ?? '60');
    const windowMs = Number(url.searchParams.get('windowMs') ?? '60000');
    const now = Date.now();

    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      this.buckets.set(key, bucket);
    }

    bucket.count += 1;
    const allowed = bucket.count <= limit;
    const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);

    return new Response(JSON.stringify({ allowed, retryAfter, remaining: Math.max(0, limit - bucket.count) }), {
      status: allowed ? 200 : 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}