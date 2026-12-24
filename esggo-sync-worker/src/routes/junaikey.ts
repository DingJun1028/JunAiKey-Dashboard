import { Hono } from 'hono';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { AiService } from '../aiService';
import { JunAiKeyService } from '../junaikeyService';
import { ModuleIdSchema, type ModuleId } from '../domain/junaikey';
import type { AuthEnv, AuthVariables } from '../authMiddleware';

export interface JunAiKeyRouteEnv extends AuthEnv {
  readonly AI?: Ai;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
}

const moduleIdChecker = TypeCompiler.Compile(ModuleIdSchema);

export function createJunAiKeyRouter<E extends JunAiKeyRouteEnv>() {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  const createJKService = (c: any) =>
    new JunAiKeyService(
      new AiService({ ai: c.env.AI }),
      c.env.SUPABASE_URL,
      c.env.SUPABASE_SERVICE_ROLE_KEY
    );

  router.get('/junaikey/health', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, ...(await service.getSystemStatusAsync()) }, 200);
  });

  router.get('/junaikey/cost', async (c) => {
    return c.json(
      {
        ok: true,
        limits: {
          workersAiRequestsPerDay: 10000,
          supabaseDbSizeMB: 500,
          supabaseStorageMB: 1024,
          supabaseBandwidthGB: 5,
        },
        note: '參考 Cloudflare Workers AI 與 Supabase 免費層上限，請定期檢查儀表板。',
      },
      200
    );
  });

  router.get('/junaikey/modules', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, modules: await service.getModuleHealthAsync() }, 200);
  });

  router.post('/junaikey/modules/:moduleId', async (c) => {
    const moduleId = c.req.param('moduleId');
    if (!moduleIdChecker.Check(moduleId)) {
      return c.json(
        { ok: false, error: { code: 'UNKNOWN_MODULE', message: `Unknown module: ${moduleId}` } },
        400
      );
    }
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing request body' } },
        400
      );
    }
    const service = createJKService(c);
    const result = await service.executeModule(moduleId as ModuleId, body.input ?? body);
    return result.match(
      (r) => c.json({ ok: true, ...r }, 200),
      (error) => c.json({ ok: false, error }, 400)
    );
  });

  router.post('/junaikey/flow', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || !body.input || !Array.isArray(body.modules)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing input or modules array' } },
        400
      );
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

  router.get('/junaikey/flow/:requestId', async (c) => {
    const requestId = c.req.param('requestId');
    const service = createJKService(c);
    const flow = await service.getTaskFlowAsync(requestId);
    if (!flow) {
      return c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Task flow not found' } }, 404);
    }
    return c.json({ ok: true, flow }, 200);
  });

  return router;
}
