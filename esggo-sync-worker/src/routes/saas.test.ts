import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import type { User } from '@supabase/supabase-js';
import type { AuthVariables } from '../authMiddleware';
import {
  createSaasRouter,
  resolveEffectiveMembership,
  type ProfileMembershipRow,
  type SaasAdminStore,
  type SaasRouteEnv,
} from './saas';

const testEnv: SaasRouteEnv = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
  REGION: 'ap-east-1',
  NODE_ID: 'test-node',
};

const MEMBER_ID = '11111111-1111-4111-8111-111111111111';
const ADMIN_ID = '22222222-2222-4222-8222-222222222222';

function createTestApp(userId: string, store: SaasAdminStore | null) {
  const app = new Hono<{ Bindings: SaasRouteEnv; Variables: AuthVariables }>();
  app.use('/api/*', async (c, next) => {
    c.set('userId', userId);
    c.set('user', { id: userId, email: `${userId.slice(0, 8)}@example.com` } as User);
    await next();
  });
  app.route('/api', createSaasRouter(() => store));
  return app;
}

function createMemoryStore(initial: ProfileMembershipRow[]): SaasAdminStore {
  const rows = new Map(initial.map((r) => [r.id, { ...r }]));
  return {
    async getProfileById(id) {
      return { data: rows.get(id) ?? null };
    },
    async listProfiles(limit) {
      return { data: Array.from(rows.values()).slice(0, limit) };
    },
    async updateMembership(memberId, patch) {
      const existing = rows.get(memberId);
      if (!existing) return { data: null };
      const next: ProfileMembershipRow = {
        ...existing,
        ...(patch.membership_tier !== undefined ? { membership_tier: patch.membership_tier } : {}),
        ...(patch.membership_status !== undefined ? { membership_status: patch.membership_status } : {}),
        ...(patch.membership_expires_at !== undefined ? { membership_expires_at: patch.membership_expires_at } : {}),
        ...(patch.membership_note !== undefined ? { membership_note: patch.membership_note } : {}),
        membership_updated_at: patch.membership_updated_at,
      };
      rows.set(memberId, next);
      return { data: next };
    },
  };
}

describe('resolveEffectiveMembership', () => {
  const now = Date.parse('2026-12-27T00:00:00.000Z');

  it('keeps active pro membership when not expired', () => {
    const res = resolveEffectiveMembership('pro', 'active', '2027-01-27T00:00:00.000Z', now);
    expect(res.plan).toBe('pro');
    expect(res.effectivePlan).toBe('pro');
    expect(res.membershipStatus).toBe('active');
    expect(res.isExpired).toBe(false);
  });

  it('downgrades effectivePlan to free and marks expired when past expires_at', () => {
    const res = resolveEffectiveMembership('sovereign', 'active', '2026-12-01T00:00:00.000Z', now);
    expect(res.plan).toBe('sovereign');
    expect(res.effectivePlan).toBe('free');
    expect(res.membershipStatus).toBe('expired');
    expect(res.isExpired).toBe(true);
  });

  it('downgrades effectivePlan to free when suspended', () => {
    const res = resolveEffectiveMembership('pro', 'suspended', null, now);
    expect(res.effectivePlan).toBe('free');
    expect(res.membershipStatus).toBe('suspended');
  });
});

describe('SaaS membership routes', () => {
  const baseRows: ProfileMembershipRow[] = [
    {
      id: MEMBER_ID,
      email: 'member@example.com',
      display_name: 'Member One',
      avatar_url: null,
      role: 'member',
      membership_tier: 'pro',
      membership_status: 'active',
      membership_expires_at: '2027-06-01T00:00:00.000Z',
    },
    {
      id: ADMIN_ID,
      email: 'admin@example.com',
      display_name: 'Admin User',
      avatar_url: null,
      role: 'admin',
      membership_tier: 'sovereign',
      membership_status: 'active',
      membership_expires_at: null,
    },
  ];

  it('returns real membership tier, status, and limits on GET /api/saas/account', async () => {
    const app = createTestApp(MEMBER_ID, createMemoryStore(baseRows));
    const res = await app.request('/api/saas/account', { method: 'GET' }, testEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    const json = (await res.json()) as {
      ok: boolean;
      account: {
        email: string;
        plan: string;
        effectivePlan: string;
        membershipStatus: string;
        membershipSource: string;
        limits: { aiDailyQuota: number };
      };
    };
    expect(json.ok).toBe(true);
    expect(json.account.email).toBe('member@example.com');
    expect(json.account.plan).toBe('pro');
    expect(json.account.effectivePlan).toBe('pro');
    expect(json.account.membershipStatus).toBe('active');
    expect(json.account.membershipSource).toBe('supabase_profiles');
    expect(json.account.limits.aiDailyQuota).toBe(500);
  });

  it('falls back cleanly to free/active when store is unavailable', async () => {
    const app = createTestApp(MEMBER_ID, null);
    const res = await app.request('/api/saas/account', { method: 'GET' }, testEnv);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      account: { plan: string; membershipSource: string; limits: { aiDailyQuota: number } };
    };
    expect(json.account.plan).toBe('free');
    expect(json.account.membershipSource).toBe('default_fallback');
    expect(json.account.limits.aiDailyQuota).toBe(50);
  });

  it('blocks non-admin from GET and PATCH /api/saas/admin/members', async () => {
    const app = createTestApp(MEMBER_ID, createMemoryStore(baseRows));
    const listRes = await app.request('/api/saas/admin/members', { method: 'GET' }, testEnv);
    expect(listRes.status).toBe(403);

    const patchRes = await app.request(
      `/api/saas/admin/members/${MEMBER_ID}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipTier: 'sovereign' }),
      },
      testEnv
    );
    expect(patchRes.status).toBe(403);
  });

  it('allows admin to list and update member status with validation', async () => {
    const app = createTestApp(ADMIN_ID, createMemoryStore(baseRows));

    const listRes = await app.request('/api/saas/admin/members', { method: 'GET' }, testEnv);
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { ok: boolean; count: number };
    expect(listJson.ok).toBe(true);
    expect(listJson.count).toBe(2);

    const badRes = await app.request(
      `/api/saas/admin/members/${MEMBER_ID}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ membershipTier: 'invalid_tier' }),
      },
      testEnv
    );
    expect(badRes.status).toBe(400);

    const patchRes = await app.request(
      `/api/saas/admin/members/${MEMBER_ID}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipTier: 'sovereign',
          membershipStatus: 'trialing',
          membershipNote: 'VIP beta grant',
        }),
      },
      testEnv
    );
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as {
      ok: boolean;
      member: { membershipTier: string; membershipStatus: string; membershipNote: string };
    };
    expect(patchJson.ok).toBe(true);
    expect(patchJson.member.membershipTier).toBe('sovereign');
    expect(patchJson.member.membershipStatus).toBe('trialing');
    expect(patchJson.member.membershipNote).toBe('VIP beta grant');
  });

  it('allows owner role to list and manage members', async () => {
    const ownerId = '33333333-3333-4333-8333-333333333333';
    const ownerRows: ProfileMembershipRow[] = [
      ...baseRows,
      {
        id: ownerId,
        email: 'owner@example.com',
        display_name: 'Owner User',
        avatar_url: null,
        role: 'owner',
        membership_tier: 'free',
        membership_status: 'active',
        membership_expires_at: null,
      },
    ];
    const app = createTestApp(ownerId, createMemoryStore(ownerRows));
    const listRes = await app.request('/api/saas/admin/members', { method: 'GET' }, testEnv);
    expect(listRes.status).toBe(200);
    const json = (await listRes.json()) as { ok: boolean; count: number };
    expect(json.ok).toBe(true);
    expect(json.count).toBe(3);
  });
});
