import { Hono } from 'hono';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { ErrorLogReportSchema } from '../shared/contracts/apiContracts';
import type { AuthEnv, AuthVariables } from '../authMiddleware';

const validateErrorLogReport = TypeCompiler.Compile(ErrorLogReportSchema);

export function createTelemetryRouter<E extends AuthEnv>() {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.post('/logs/error', async (c) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateErrorLogReport.Check(raw)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid error log payload' } },
        400
      );
    }
    const logId = `errlog-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const userId = c.get('userId');
    console.error(
      JSON.stringify({
        level: raw.level,
        event: 'client_error_report',
        logId,
        userId,
        source: raw.source,
        message: raw.message,
        url: raw.url ?? null,
        stack: raw.stack ? raw.stack.slice(0, 600) : null,
        clientTimestamp: raw.timestamp ?? null,
        serverTimestamp: new Date().toISOString(),
      })
    );
    return c.json(Object.freeze({ ok: true, logId, timestamp: Date.now() }), 202);
  });

  return router;
}
