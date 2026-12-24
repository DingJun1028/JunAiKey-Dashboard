import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface WorkersSupabaseOptions {
  readonly timeoutMs?: number;
  readonly maxGetRetries?: number;
  readonly fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_GET_RETRIES = 1;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

/**
 * Clamp pagination/query limits to a safe positive integer range.
 */
export function clampLimit(raw: unknown, defaultLimit: number, maxLimit = 500): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return defaultLimit;
  return Math.min(Math.floor(num), maxLimit);
}

/**
 * Combine an optional caller AbortSignal with a timeout signal.
 */
function buildTimeoutSignal(timeoutMs: number, callerSignal?: AbortSignal | null): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!callerSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([callerSignal, timeoutSignal]);
  }
  return callerSignal;
}

/**
 * Fetch wrapper for Cloudflare Workers -> Supabase REST/PostgREST/Auth:
 * - Enforces per-attempt AbortSignal.timeout so hung upstream connections abort cleanly.
 * - Retries idempotent GET/HEAD requests once on transient 429/502/503/504 or network errors.
 */
export function createTimeoutRetryFetch(
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxGetRetries = DEFAULT_MAX_GET_RETRIES,
  baseFetch: typeof fetch = fetch
): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    const isIdempotent = method === 'GET' || method === 'HEAD';
    const attempts = isIdempotent ? Math.max(1, maxGetRetries + 1) : 1;

    let lastError: unknown;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
      if (callerSignal?.aborted) {
        throw callerSignal.reason ?? new DOMException('Aborted', 'AbortError');
      }

      const signal = buildTimeoutSignal(timeoutMs, callerSignal);
      try {
        const res = await baseFetch(input, { ...init, signal });
        if (isIdempotent && attempt + 1 < attempts && RETRYABLE_STATUSES.has(res.status)) {
          // Drain body before retrying to avoid leaking connections in Workers
          await res.body?.cancel().catch(() => {});
          continue;
        }
        return res;
      } catch (err) {
        lastError = err;
        if (callerSignal?.aborted || attempt + 1 >= attempts) {
          throw err;
        }
      }
    }

    throw lastError;
  };
}

/**
 * Create a stateless Cloudflare Workers Supabase client with:
 * - auth session persistence & auto-refresh disabled
 * - bounded request timeout & safe idempotent GET/HEAD retry
 */
export function createWorkersSupabaseClient(
  url: string,
  key: string,
  options: WorkersSupabaseOptions = {}
): SupabaseClient {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxGetRetries = options.maxGetRetries ?? DEFAULT_MAX_GET_RETRIES;
  const fetchWithTimeout = createTimeoutRetryFetch(timeoutMs, maxGetRetries, options.fetchImpl);

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetchWithTimeout },
  });
}
