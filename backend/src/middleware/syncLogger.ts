import type { MiddlewareHandler } from 'hono';

export interface SyncMetricEvent {
  level: 'info' | 'warn' | 'error';
  event: 'sync_request';
  method: string;
  path: string;
  status: number;
  durationMs: number;
  timestamp: string;
}

export const syncLogger = (): MiddlewareHandler => async (c, next) => {
  const start = Date.now();
  await next();
  const durationMs = Date.now() - start;
  const status = c.res.status;

  const logEntry: SyncMetricEvent = {
    level: status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info',
    event: 'sync_request',
    method: c.req.method,
    path: c.req.path,
    status,
    durationMs,
    timestamp: new Date().toISOString(),
  };

  console.log(JSON.stringify(logEntry));
};
