// ai-run 純邏輯防護（CORS allowlist / 限流鍵 / 輸入上限），無 Deno 相依，可單元測試。
// 設定皆由環境變數（Supabase secrets）注入，程式碼不含任何金鑰或專案 ref。

export interface GuardConfig {
  allowedOrigins: string[];
  rateLimitPerWindow: number;
  rateWindowSeconds: number;
  maxPromptChars: number;
  maxCsvChars: number;
  maxBodyBytes: number;
  maxAttachments: number;
  maxOutputTokens: number;
  upstreamTimeoutMs: number;
}

// 未設定 AI_CORS_ALLOWED_ORIGINS 時的預設 allowlist（收緊：不再是 '*'）。
// 含本機開發與已知自有網域；正式前端若部署於其他網域，部署前必須以
// AI_CORS_ALLOWED_ORIGINS 明確列出，否則瀏覽器請求會被拒（見 docs/SUPABASE-MIGRATION.md）。
export const DEFAULT_ALLOWED_ORIGINS = [
  'https://esggo.co',
  'https://*.esggo.co',
  'https://dingjun1028.github.io',
  'https://omnioa-esg-l0oyka.freebuff.site',
  'https://omnioa-esg-l0oyka-preview.freebuff.site',
  'http://localhost:*',
  'http://127.0.0.1:*',
];

function intEnv(env: Record<string, string | undefined>, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

export function loadGuardConfig(env: Record<string, string | undefined>): GuardConfig {
  const origins = (env.AI_CORS_ALLOWED_ORIGINS ?? '')
    .split(',').map((s) => s.trim()).filter(Boolean);
  return {
    // env 有設定即完全取代預設清單，避免舊網域殘留。
    allowedOrigins: origins.length ? origins : [...DEFAULT_ALLOWED_ORIGINS],
    rateLimitPerWindow: intEnv(env, 'AI_RATE_LIMIT_PER_WINDOW', 20, 1, 10_000),
    rateWindowSeconds: intEnv(env, 'AI_RATE_LIMIT_WINDOW_SECONDS', 60, 1, 86_400),
    maxPromptChars: intEnv(env, 'AI_MAX_PROMPT_CHARS', 100_000, 1, 2_000_000),
    // 與既有行為一致：csvText 原本即截斷至 200,000 字，改為超限明確拒絕而非默默截斷。
    maxCsvChars: intEnv(env, 'AI_MAX_CSV_CHARS', 200_000, 0, 2_000_000),
    maxBodyBytes: intEnv(env, 'AI_MAX_BODY_BYTES', 2_000_000, 1_024, 20_000_000),
    maxAttachments: intEnv(env, 'AI_MAX_ATTACHMENTS', 10, 0, 100),
    maxOutputTokens: intEnv(env, 'AI_MAX_OUTPUT_TOKENS', 8_192, 1, 200_000),
    upstreamTimeoutMs: intEnv(env, 'AI_UPSTREAM_TIMEOUT_MS', 60_000, 1_000, 300_000),
  };
}

/** origin 是否在 allowlist。支援 `https://*.example.com`（子網域，不含裸網域）與 `http://localhost:*`（任意埠）。 */
export function isOriginAllowed(origin: string | null, allowed: string[]): boolean {
  if (!origin) return false;
  let url: URL;
  try { url = new URL(origin); } catch { return false; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  return allowed.some((pattern) => {
    if (pattern === origin) return true;
    const m = pattern.match(/^(https?):\/\/(\*\.)?([^/:]+)(?::(\*|\d+))?$/);
    if (!m) return false;
    const [, scheme, wildcard, host, port] = m;
    if (`${scheme}:` !== url.protocol) return false;
    if (port && port !== '*' && port !== url.port) return false;
    if (!port && url.port) return false;
    if (wildcard) return url.hostname.endsWith(`.${host}`) && url.hostname !== host;
    return url.hostname === host;
  });
}

/** 從 JWT payload 取 sub 作為限流鍵。verify_jwt=true 時平台已驗簽，此處僅解碼不驗簽；失敗回 null。 */
export function jwtSubject(authorization: string | null): string | null {
  if (!authorization) return null;
  const token = authorization.replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    return typeof payload?.sub === 'string' && payload.sub ? payload.sub : null;
  } catch { return null; }
}

export interface AiRequestBody { prompt?: unknown; options?: Record<string, unknown> }

/** 驗證請求體上限；通過回 null，否則回 {status, error}。 */
export function validateBody(body: AiRequestBody, cfg: GuardConfig): { status: number; error: string } | null {
  if (!body || typeof body !== 'object') return { status: 400, error: 'invalid JSON body' };
  const { prompt, options = {} } = body;
  if (!prompt || typeof prompt !== 'string') return { status: 400, error: 'prompt 必填' };
  if (prompt.length > cfg.maxPromptChars) {
    return { status: 413, error: `prompt 超過上限 ${cfg.maxPromptChars} 字元` };
  }
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    return { status: 400, error: 'options 必須為物件' };
  }
  if (typeof options.csvText === 'string' && options.csvText.length > cfg.maxCsvChars) {
    return { status: 413, error: `csvText 超過上限 ${cfg.maxCsvChars} 字元` };
  }
  let attachments = 0;
  for (const key of ['images', 'pdfs', 'csvs'] as const) {
    const list = options[key];
    if (list === undefined) continue;
    if (!Array.isArray(list) || list.some((u) => typeof u !== 'string')) {
      return { status: 400, error: `${key} 必須為字串陣列` };
    }
    attachments += list.length;
    for (const u of list as string[]) {
      if (u.length > 2_048) return { status: 413, error: '附件 URL 過長' };
      let parsed: URL;
      try { parsed = new URL(u); } catch { return { status: 400, error: '附件 URL 無效' }; }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { status: 400, error: '附件 URL 僅允許 http/https' };
      }
    }
  }
  if (attachments > cfg.maxAttachments) {
    return { status: 413, error: `附件超過上限 ${cfg.maxAttachments} 個` };
  }
  return null;
}

/** 單一 isolate 內的固定視窗限流（DB 限流不可用時的後備；非全域，見 index.ts 說明）。 */
export class MemoryRateLimiter {
  buckets = new Map<string, { windowStart: number; count: number }>();
  limit: number;
  windowSeconds: number;
  constructor(limit: number, windowSeconds: number) { this.limit = limit; this.windowSeconds = windowSeconds; }
  /** 回傳 true=允許；retryAfterSeconds 僅在拒絕時有意義。 */
  check(key: string, nowMs: number): { allowed: boolean; retryAfterSeconds: number } {
    const windowMs = this.windowSeconds * 1_000;
    const windowStart = Math.floor(nowMs / windowMs) * windowMs;
    // 順手清掉舊視窗，避免 Map 無限成長。
    if (this.buckets.size > 10_000) {
      for (const [k, v] of this.buckets) if (v.windowStart < windowStart) this.buckets.delete(k);
    }
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.windowStart !== windowStart) {
      this.buckets.set(key, { windowStart, count: 1 });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (bucket.count >= this.limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((windowStart + windowMs - nowMs) / 1_000)) };
    }
    bucket.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }
}
