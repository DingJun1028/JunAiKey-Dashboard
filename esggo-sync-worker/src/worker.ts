import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { supabaseAuthMiddleware, type AuthEnv, type AuthVariables } from './authMiddleware';
import { routeIncomingSync, type EntityType, EntityTypeSchema } from './domain/registry';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { SyncService, type SyncStorage } from './syncService';
import { JunAiKeyService } from './junaikeyService';
import { AiService } from './aiService';
import { ModuleIdSchema, type ModuleId } from './domain/junaikey';
import { createRateLimitMiddleware } from './rateLimitMiddleware';
import { syncLogger } from './middleware/syncLogger';
import { Type } from '@sinclair/typebox';

export interface Env extends AuthEnv {
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly ALLOWED_ORIGINS?: string;
  readonly AI?: Ai;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
  readonly RATE_LIMITER?: DurableObjectNamespace;
}

const entityTypeChecker = TypeCompiler.Compile(EntityTypeSchema);
const moduleIdChecker = TypeCompiler.Compile(ModuleIdSchema);

// OmniSprite think request schema
const SpriteThinkRequestSchema = Type.Object({
  prompt: Type.String({ minLength: 1, maxLength: 1000 }),
  valence: Type.Number({ minimum: -1, maximum: 1 }),
  pendingTaskCount: Type.Integer({ minimum: 0 }),
  staleInboxCount: Type.Integer({ minimum: 0 }),
});
const validateSpriteThink = TypeCompiler.Compile(SpriteThinkRequestSchema);

export function createWorkerApp(storageFactory: (env: Env) => SyncStorage) {
  const app = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

  // 結構化請求日誌（所有 /api/*）
  app.use('/api/*', syncLogger());

  // 健康檢查端點（無需認證）
  app.get('/health', (c) => {
    c.header('Cache-Control', 'public, max-age=30');
    return c.json({ ok: true, status: 'healthy', region: c.env.REGION, nodeId: c.env.NODE_ID }, 200);
  });

  // 1. CORS 白名單（必須在 Auth 之前，避免瀏覽器 OPTIONS 預檢被 401 攔截）
  app.use(
    '/api/*',
    cors({
      origin: (origin, c) => {
        const raw = c.env.ALLOWED_ORIGINS ?? 'https://esggo.co,http://localhost:5173';
        const allowList = raw.split(',').map((s: string) => s.trim());
        return allowList.includes(origin) ? origin : null;
      },
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86400,
    })
  );

  // 1. 防止超大惡意 Payload（硬上限 128 KB）
  app.use('/api/*', async (c, next) => {
    const contentLength = Number(c.req.header('Content-Length') ?? '0');
    if (contentLength > 128 * 1024) {
      return c.json(
        { ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload exceeds 128KB limit' } },
        413
      );
    }
    await next();
  });

  // 2. 保護所有 /api/sync 與 /api/search 端點（OPTIONS 預檢請求不會進入此處）
  app.use('/api/sync*', supabaseAuthMiddleware);
  app.use('/api/sync*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'sync',
  }));
  app.use('/api/search*', supabaseAuthMiddleware);
  app.use('/api/junaikey*', supabaseAuthMiddleware);

  // 3. Cloudflare Workers AI 推理：嚴格限制每分鐘最多 10 次
  app.use('/api/sprite*', supabaseAuthMiddleware);
  app.use('/api/sprite*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 10,
    bucketPrefix: 'sprite-ai',
  }));

  // 單表多實體統一寫入入口
  app.post('/api/sync', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const routed = routeIncomingSync(raw);

    if (routed.isErr()) {
      const status = routed.error.code === 'UNKNOWN_ENTITY_TYPE' ? 404 : 400;
      return c.json({ ok: false, error: routed.error }, status);
    }

    const service = new SyncService(storageFactory(c.env));
    const saved = await service.upsertValidated(routed.value.entityType, routed.value);

    return saved.match(
      (record) => c.json({ ok: true, id: record.id, entityType: record.entityType }, 202),
      (error) => c.json({ ok: false, error }, error.code === 'CONFLICT' ? 409 : 502)
    );
  });

  // 依 entityType 查詢
  app.get('/api/sync/:entityType', async (c) => {
    const entityType = c.req.param('entityType');
    if (!entityTypeChecker.Check(entityType)) {
      return c.json(
        { ok: false, error: { code: 'UNKNOWN_ENTITY_TYPE', message: `Unsupported: ${entityType}` } },
        400
      );
    }

    const service = new SyncService(storageFactory(c.env));
    const listRes = await service.queryByType(entityType as EntityType);

    return listRes.match(
      (items) => {
        c.header('Cache-Control', 'private, max-age=10, stale-while-revalidate=30');
        return c.json({ ok: true, entityType, count: items.length, items }, 200);
      },
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // 全量資料匯出（資料可攜性）支援 format=json|md|csv
  app.get('/api/sync/export', async (c) => {
    const format = (c.req.query('format') ?? 'json').toLowerCase();
    const service = new SyncService(storageFactory(c.env));
    const allTypes: EntityType[] = [
      'task', 'esg_metric', 'space_template', 'tcg_card', 'esg_audit_log',
      'omni_memory', 'omni_comm', 'omni_evolution',
    ];
    const result: Record<string, unknown> = {};
    for (const type of allTypes) {
      const r = await service.queryByType(type);
      if (r.isErr()) {
        return c.json({ ok: false, error: r.error }, 500);
      }
      result[type] = r.value;
    }
    const exportedAt = Date.now();
    if (format === 'md') {
      const lines: string[] = [`# JunAiKey Export (${new Date(exportedAt).toISOString()})`, ''];
      for (const type of allTypes) {
        lines.push(`## ${type} (${(result[type] as unknown[]).length})`, '');
        for (const item of result[type] as Array<{ id: string }>) {
          lines.push(`- ${JSON.stringify(item)}`);
        }
        lines.push('');
      }
      c.header('Content-Type', 'text/markdown; charset=utf-8');
      c.header('Content-Disposition', 'attachment; filename="junaikey-export.md"');
      c.header('Cache-Control', 'private, no-store');
      return c.text(lines.join('\n'), 200);
    }
    if (format === 'csv') {
      const rows: string[] = ['type,id'];
      for (const type of allTypes) {
        for (const item of result[type] as Array<{ id: string }>) {
          rows.push(`${type},${item.id}`);
        }
      }
      c.header('Content-Type', 'text/csv; charset=utf-8');
      c.header('Content-Disposition', 'attachment; filename="junaikey-export.csv"');
      c.header('Cache-Control', 'private, no-store');
      return c.text(rows.join('\n'), 200);
    }
    c.header('Cache-Control', 'private, no-store');
    return c.json({ ok: true, exportedAt, data: result, format: 'json' }, 200);
  });

  // 語意向量檢索（pgvector）
  app.post('/api/search', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || !Array.isArray(body.embedding)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing or invalid "embedding" array' } },
        400
      );
    }

    const embedding = body.embedding as number[];
    if (embedding.length !== 768) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Embedding must have 768 dimensions' } },
        400
      );
    }

    const storage = storageFactory(c.env);
    if (!storage.searchByEmbedding) {
      return c.json(
        { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Search not available' } },
        501
      );
    }

    const searchRes = await storage.searchByEmbedding(embedding, {
      entityType: body.entityType,
      threshold: body.threshold,
      count: body.count,
    });

    return searchRes.match(
      (results) => c.json({ ok: true, count: results.length, results }, 200),
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // ---- JunAiKey 萬能系統 12 大模組 API ----

  // 輔助：建立 JunAiKey 服務實例
  const createJKService = (c: { env: Env }) =>
    new JunAiKeyService(
      new AiService({ ai: c.env.AI }),
      c.env.SUPABASE_URL,
      c.env.SUPABASE_SERVICE_ROLE_KEY
    );

  // 系統健康狀態
  app.get('/api/junaikey/health', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, ...(await service.getSystemStatusAsync()) }, 200);
  });

  // 成本監控（免費層配額參考）
  app.get('/api/junaikey/cost', async (c) => {
    return c.json({
      ok: true,
      limits: {
        workersAiRequestsPerDay: 10000,
        supabaseDbSizeMB: 500,
        supabaseStorageMB: 1024,
        supabaseBandwidthGB: 5,
      },
      note: '參考 Cloudflare Workers AI 與 Supabase 免費層上限，請定期檢查儀表板。',
    }, 200);
  });

  // 列出所有模組
  app.get('/api/junaikey/modules', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, modules: await service.getModuleHealthAsync() }, 200);
  });

  // 執行單一模組
  app.post('/api/junaikey/modules/:moduleId', async (c) => {
    const moduleId = c.req.param('moduleId');
    if (!moduleIdChecker.Check(moduleId)) {
      return c.json({ ok: false, error: { code: 'UNKNOWN_MODULE', message: `Unknown module: ${moduleId}` } }, 400);
    }
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing request body' } }, 400);
    }
    const service = createJKService(c);
    const result = await service.executeModule(moduleId as ModuleId, body.input ?? body);
    return result.match(
      (r) => c.json({ ok: true, ...r }, 200),
      (error) => c.json({ ok: false, error }, 400)
    );
  });

  // 執行完整任務流程
  app.post('/api/junaikey/flow', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || !body.input || !Array.isArray(body.modules)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing input or modules array' } }, 400);
    }
    const service = createJKService(c);
    const flow = await service.executeTaskFlow(
      body.requestId ?? `req-${Date.now()}`,
      body.userId ?? 'anonymous',
      body.input,
      body.modules
    );
    return c.json({ ok: true, flow }, 200);
  });

  // ---- 萬能精靈 (OmniSprite) AI 推理端點 ----
  app.post('/api/sprite/think', async (c) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateSpriteThink.Check(raw)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid sprite prompt payload' } },
        400
      );
    }

    const ai = new AiService({ ai: c.env.AI });
    const systemPrompt = [
      '你是 JunAiKey 個人生產力系統的「萬能精靈 (OmniSprite)」。',
      '請用繁體中文、溫和俐落且不超過 3 句話回覆使用者。',
      `使用者目前精力效價 (valence): ${raw.valence}（-1 疲憊 ~ 1 高能）`,
      `未完成任務數: ${raw.pendingTaskCount}，超過 3 天的收件匣碎片: ${raw.staleInboxCount}`,
    ].join('\n');

    const result = await ai.generateText(`${systemPrompt}\n\n使用者提問：${raw.prompt}`, { maxTokens: 256 });

    return c.json(
      Object.freeze({
        ok: true,
        reply: result.text || '已收到你的狀態，建議先完成手邊最關鍵的一件事。',
        model: result.model,
        timestamp: Date.now(),
      }),
      200
    );
  });

  // 查詢任務流程結果
  app.get('/api/junaikey/flow/:requestId', async (c) => {
    const requestId = c.req.param('requestId');
    const service = createJKService(c);
    const flow = await service.getTaskFlowAsync(requestId);
    if (!flow) {
      return c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Task flow not found' } }, 404);
    }
    return c.json({ ok: true, flow }, 200);
  });

  return app;
}
