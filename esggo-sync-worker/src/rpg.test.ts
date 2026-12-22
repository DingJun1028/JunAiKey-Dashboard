import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ok } from 'neverthrow';
import { createWorkerApp } from './worker';
import type { SyncStorage } from './syncService';

const getUserMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { getUser: getUserMock } }),
}));

function createInMemoryStorage(): SyncStorage {
  const table = new Map<string, any>();
  return {
    async put(record: any) { table.set(record.id, record); return ok(undefined); },
    async listByType() { return ok([] as any); },
  } as any;
}

// Minimal in-memory Supabase mock
function createMockRpgClient() {
  const tables: Record<string, any[]> = {};
  const getTable = (name: string) => {
    if (!tables[name]) tables[name] = [];
    return tables[name];
  };

  function makeQuery(table: string, mode: 'select' | 'insert' | 'update' | 'upsert' | 'delete', payload?: any, opts?: any) {
    let filters: Array<(r: any) => boolean> = [];
    let sort: { col: string; asc: boolean } | null = null;
    let lim: number | null = null;
    let selected = false;

    const q: any = {
      select() { selected = true; return q; },
      eq(col: string, val: any) { filters.push((r) => r[col] === val); return q; },
      order(col: string, o?: { ascending?: boolean }) { sort = { col, asc: o?.ascending !== false }; return q; },
      limit(n: number) { lim = n; return q; },
      async maybeSingle() {
        let rows = resolveRows();
        return { data: rows[0] ?? null, error: null };
      },
      async single() {
        let rows = resolveRows();
        return { data: rows[0] ?? null, error: rows.length ? null : { message: 'not found' } };
      },
      then(resolve: any) {
        let rows = resolveRows();
        resolve({ data: rows, error: null });
      },
    };

    function resolveRows(): any[] {
      const t = getTable(table);
      if (mode === 'select') {
        let rows = t.filter((r) => filters.every((f) => f(r)));
        if (sort) rows = [...rows].sort((a, b) => (a[sort!.col] > b[sort!.col] ? (sort!.asc ? 1 : -1) : (sort!.asc ? -1 : 1)));
        if (lim != null) rows = rows.slice(0, lim);
        return rows;
      }
      if (mode === 'insert') {
        const row = { id: crypto.randomUUID(), ...payload };
        t.push(row);
        return [row];
      }
      if (mode === 'update') {
        const targets = t.filter((r) => filters.every((f) => f(r)));
        for (const r of targets) Object.assign(r, payload);
        return targets;
      }
      if (mode === 'upsert') {
        const conflict = opts?.onConflict?.split(',') ?? [];
        const existing = conflict.length ? t.find((r) => conflict.every((c: string) => r[c.trim()] === payload[c.trim()])) : null;
        if (existing) {
          Object.assign(existing, payload);
          return [existing];
        }
        const row = { id: crypto.randomUUID(), ...payload };
        t.push(row);
        return [row];
      }
      return [];
    }

    // insert/update/upsert return q with select support
    return q;
  }

  return {
    from(table: string) {
      return {
        select() { return makeQuery(table, 'select'); },
        insert(payload: any) {
          const q = makeQuery(table, 'insert', payload);
          // allow chaining .select().single()
          return q;
        },
        update(payload: any) {
          const q = makeQuery(table, 'update', payload);
          return q;
        },
        upsert(payload: any, opts?: any) {
          const q = makeQuery(table, 'upsert', payload, opts);
          return q;
        },
      };
    },
  };
}

describe('RPG endpoints (focused)', () => {
  const env = {
    REGION: 'ap-east-1',
    NODE_ID: 'worker-test-01',
    SUPABASE_URL: 'https://demo.supabase.co',
    SUPABASE_ANON_KEY: 'anon-test-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    ALLOWED_ORIGINS: 'https://esggo.co,http://localhost:5173',
  };
  const authHeaders = { Authorization: 'Bearer valid-jwt' };
  let currentUserId = 'user-test-01';

  beforeEach(() => {
    currentUserId = 'user-test-01';
    getUserMock.mockReset();
    getUserMock.mockImplementation(() => Promise.resolve({ data: { user: { id: currentUserId, email: 'test@esggo.co' } }, error: null }));
  });

  it('GET /api/rpg/character requires auth', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/character', { method: 'GET' }, env);
    expect(res.status).toBe(401);
  });

  it('GET /api/rpg/character returns character', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/character', { method: 'GET', headers: authHeaders }, env);
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
    expect(body.character).toBeTruthy();
  });

  it('POST /api/rpg/tasks without title returns 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({}) }, env);
    expect(res.status).toBe(400);
  });

  it('POST /api/rpg/tasks creates task', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ title: 'test task' }) }, env);
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
    expect(body.task.title).toBe('test task');
  });

  it('POST /api/rpg/commitments without title returns 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/commitments', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({}) }, env);
    expect(res.status).toBe(400);
  });

  it('POST /api/rpg/fragments creates fragment', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/fragments', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ fragmentType: 'sprite', amount: 3 }) }, env);
    expect(res.status).toBe(200);
    const body = await res.json() as any;
    expect(body.ok).toBe(true);
  });

  it('POST /api/rpg/cards missing cardCode returns 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/cards', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({}) }, env);
    expect(res.status).toBe(400);
  });

  it('POST /api/rpg/items invalid quantity returns 400', async () => {
    const app = createWorkerApp(() => createInMemoryStorage(), () => createMockRpgClient());
    const res = await app.request('/api/rpg/items', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ itemCode: 'potion', quantity: 'abc' }) }, env);
    expect(res.status).toBe(400);
  });

  it('cross-user: user B cannot see user A tasks', async () => {
    const shared = createMockRpgClient();
    const factory = () => shared;
    currentUserId = 'user-a';
    const app = createWorkerApp(() => createInMemoryStorage(), factory);
    await app.request('/api/rpg/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ title: 'secret task' }) }, env);
    currentUserId = 'user-b';
    const res = await app.request('/api/rpg/tasks', { method: 'GET', headers: authHeaders }, env);
    const body = await res.json() as any;
    expect(body.tasks).toHaveLength(0);
  });

  it('cross-user: user B cannot complete user A task', async () => {
    const shared = createMockRpgClient();
    const factory = () => shared;
    currentUserId = 'user-a';
    const app = createWorkerApp(() => createInMemoryStorage(), factory);
    const createRes = await app.request('/api/rpg/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ title: 'task-a' }) }, env);
    const created = await createRes.json() as any;
    const taskId = created.task.id;
    currentUserId = 'user-b';
    const res = await app.request(`/api/rpg/tasks/${taskId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...authHeaders }, body: JSON.stringify({ completed: true }) }, env);
    const body = await res.json() as any;
    expect(body.task).toBeNull();
  });
});