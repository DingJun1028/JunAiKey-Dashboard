import type { ErrorLogReport } from '../shared/contracts/apiContracts';

export type ErrorLogLevel = ErrorLogReport['level'];
export type ErrorLogSource =
  | 'react-boundary'
  | 'window-error'
  | 'unhandled-rejection'
  | 'cloudflare-ai'
  | 'api-sync'
  | 'storage';

export interface ClientErrorEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly isoTime: string;
  readonly level: ErrorLogLevel;
  readonly source: ErrorLogSource;
  readonly message: string;
  readonly stack?: string;
  readonly url?: string;
}

const STORAGE_KEY = 'omnicitadel_error_logs_v1';
const MAX_ERROR_LOGS = 100;
const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE ||
  'https://omniesggo-sync-worker.dingjunhong1028.workers.dev';

let listenersInstalled = false;
let isRelaying = false;

function safeReadLogs(): ClientErrorEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClientErrorEntry[]) : [];
  } catch {
    return [];
  }
}

function safeWriteLogs(entries: readonly ClientErrorEntry[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ERROR_LOGS)));
  } catch {
    // ignore quota errors
  }
}

async function relayErrorToCloud(entry: ClientErrorEntry): Promise<void> {
  if (isRelaying || typeof localStorage === 'undefined' || typeof fetch !== 'function') return;
  const token =
    localStorage.getItem('esggo_auth_token') || localStorage.getItem('supabase_access_token');
  if (!token) return;

  isRelaying = true;
  try {
    await fetch(`${API_BASE}/api/logs/error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        level: entry.level,
        source: entry.source,
        message: entry.message.slice(0, 500),
        stack: entry.stack?.slice(0, 1000),
        url: entry.url?.slice(0, 300),
        timestamp: entry.timestamp,
      }),
    });
  } catch {
    // never recurse on relay failures
  } finally {
    isRelaying = false;
  }
}

export function recordClientError(
  source: ErrorLogSource,
  message: string,
  options?: {
    readonly level?: ErrorLogLevel;
    readonly stack?: string;
    readonly relayToCloud?: boolean;
  }
): ClientErrorEntry {
  const now = Date.now();
  const entry: ClientErrorEntry = {
    id: `err-${now}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: now,
    isoTime: new Date(now).toISOString(),
    level: options?.level ?? 'error',
    source,
    message: String(message || 'Unknown error').slice(0, 500),
    ...(options?.stack ? { stack: String(options.stack).slice(0, 1200) } : {}),
    ...(typeof window !== 'undefined' && window.location?.href
      ? { url: window.location.href.slice(0, 300) }
      : {}),
  };

  const existing = safeReadLogs();
  safeWriteLogs([...existing, entry]);

  if (options?.relayToCloud !== false && entry.level === 'error') {
    void relayErrorToCloud(entry);
  }

  return entry;
}

export function getClientErrorLogs(): readonly ClientErrorEntry[] {
  return safeReadLogs().slice().reverse();
}

export function clearClientErrorLogs(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function exportClientErrorLogsJson(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: safeReadLogs().length,
      logs: getClientErrorLogs(),
    },
    null,
    2
  );
}

export function installGlobalErrorListeners(): void {
  if (listenersInstalled || typeof window === 'undefined') return;
  listenersInstalled = true;

  window.addEventListener('error', (event) => {
    const err = event.error instanceof Error ? event.error : null;
    recordClientError('window-error', event.message || err?.message || 'Uncaught window error', {
      level: 'error',
      stack: err?.stack ?? `${event.filename ?? ''}:${event.lineno ?? 0}:${event.colno ?? 0}`,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'Unhandled Promise rejection';
    const stack = reason instanceof Error ? reason.stack : undefined;
    recordClientError('unhandled-rejection', msg, {
      level: 'error',
      stack,
    });
  });
}
