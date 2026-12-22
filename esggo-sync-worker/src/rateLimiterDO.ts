export class RateLimiterDO {
  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const key = url.searchParams.get('key') ?? 'default';
    const limit = Number(url.searchParams.get('limit') ?? '60');
    const windowMs = Number(url.searchParams.get('windowMs') ?? '60000');
    const now = Date.now();

    const stored = (await this.state.storage.get<{ count: number; resetAt: number }>(key)) ?? null;
    let bucket = stored && now < stored.resetAt ? stored : { count: 0, resetAt: now + windowMs };

    bucket.count += 1;
    const allowed = bucket.count <= limit;
    await this.state.storage.put(key, bucket);

    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return new Response(
      JSON.stringify({ allowed, retryAfter, remaining: Math.max(0, limit - bucket.count) }),
      { status: allowed ? 200 : 429, headers: { 'Content-Type': 'application/json' } }
    );
  }
}