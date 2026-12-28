import { Hono } from 'hono';
import { AiService } from '../aiService';
import type { AuthEnv, AuthVariables } from '../authMiddleware';
import { createWorkersSupabaseClient } from '../services/supabase';

export type MembershipTier = 'free' | 'pro' | 'sovereign';
export type MembershipStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'expired'
  | 'suspended';

export interface SaasRouteEnv extends AuthEnv {
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly AI?: Ai;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
}

export interface ProfileMembershipRow {
  readonly id: string;
  readonly email: string | null;
  readonly display_name: string | null;
  readonly avatar_url: string | null;
  readonly role: string;
  readonly membership_tier?: string | null;
  readonly membership_status?: string | null;
  readonly membership_expires_at?: string | null;
  readonly membership_note?: string | null;
  readonly membership_updated_at?: string | null;
  readonly created_at?: string | null;
}

export const MEMBERSHIP_TIERS: readonly MembershipTier[] = ['free', 'pro', 'sovereign'];
export const MEMBERSHIP_STATUSES: readonly MembershipStatus[] = [
  'active',
  'trialing',
  'past_due',
  'canceled',
  'expired',
  'suspended',
];

const SAAS_PLANS = [
  {
    id: 'free',
    name: 'Explorer Free',
    priceLabel: '$0 / 月',
    aiDailyQuota: 50,
    syncRatePerMin: 60,
    runeSlots: 6,
    features: ['離線優先 PWA + 本地主權儲存', 'Supabase RLS 雲端同步', 'OmniGennie Workers AI 基礎配額', '124 張 OmniCard_TCG 圖鑑'],
  },
  {
    id: 'pro',
    name: 'Citadel Pro',
    priceLabel: '$12 / 月',
    aiDailyQuota: 500,
    syncRatePerMin: 240,
    runeSlots: 6,
    features: ['OmniGennie 優先 SSE 串流配額', '第二大腦向量檢索 RAG 強化', '多裝置即時廣播與自動快照', '進階 5T 稽核軌跡保留'],
  },
  {
    id: 'sovereign',
    name: 'Sovereign Enterprise',
    priceLabel: '$39 / 月',
    aiDailyQuota: 5000,
    syncRatePerMin: 1000,
    runeSlots: 12,
    features: ['專屬組織租戶與自訂 Workers 節點', 'SLA 99.9% Edge API 保障', '自動化熵減排程與 Webhook 整合', '完整審計日誌匯出'],
  },
] as const;

const PLAN_BY_ID = new Map(SAAS_PLANS.map((p) => [p.id, p]));
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === '42703' || err.code === 'PGRST204' || /membership_tier|membership_status/i.test(err.message ?? '');
}

function normalizeTier(value: unknown): MembershipTier {
  if (value === 'pro' || value === 'sovereign' || value === 'free') return value;
  return 'free';
}

function normalizeStatus(value: unknown): MembershipStatus {
  if (
    value === 'active' ||
    value === 'trialing' ||
    value === 'past_due' ||
    value === 'canceled' ||
    value === 'expired' ||
    value === 'suspended'
  ) {
    return value;
  }
  return 'active';
}

export function isMembershipAdminRole(role: string | null | undefined): boolean {
  return role === 'admin' || role === 'owner';
}

export function resolveEffectiveMembership(
  rawTier: unknown,
  rawStatus: unknown,
  expiresAt: string | null | undefined,
  nowMs: number = Date.now()
): {
  plan: MembershipTier;
  effectivePlan: MembershipTier;
  membershipStatus: MembershipStatus;
  isExpired: boolean;
} {
  const plan = normalizeTier(rawTier);
  const status = normalizeStatus(rawStatus);
  const expiresMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const isExpired = Number.isFinite(expiresMs) && expiresMs <= nowMs;

  if (status === 'suspended' || status === 'expired' || status === 'canceled' || isExpired) {
    return {
      plan,
      effectivePlan: 'free',
      membershipStatus: isExpired && (status === 'active' || status === 'trialing') ? 'expired' : status,
      isExpired,
    };
  }

  return {
    plan,
    effectivePlan: plan,
    membershipStatus: status,
    isExpired: false,
  };
}

export interface SaasAdminStore {
  getProfileById(userId: string): Promise<{ data: ProfileMembershipRow | null; missingMembershipColumns?: boolean; error?: string }>;
  listProfiles(limit: number): Promise<{ data: ProfileMembershipRow[]; error?: string }>;
  updateMembership(
    memberId: string,
    patch: {
      membership_tier?: MembershipTier;
      membership_status?: MembershipStatus;
      membership_expires_at?: string | null;
      membership_note?: string | null;
      membership_updated_at: string;
    }
  ): Promise<{ data: ProfileMembershipRow | null; error?: string }>;
}

function createSupabaseAdminStore(env: SaasRouteEnv): SaasAdminStore | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const sb = createWorkersSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    timeoutMs: 8000,
  });

  const membershipCols =
    'id, email, display_name, avatar_url, role, membership_tier, membership_status, membership_expires_at, membership_note, membership_updated_at, created_at';
  const baseCols = 'id, email, display_name, avatar_url, role, created_at';

  return {
    async getProfileById(userId: string) {
      try {
        const full = await sb.from('profiles').select(membershipCols).eq('id', userId).maybeSingle();
        if (!full.error) {
          return { data: (full.data as ProfileMembershipRow | null) ?? null };
        }
        if (isMissingColumnError(full.error)) {
          const fallback = await sb.from('profiles').select(baseCols).eq('id', userId).maybeSingle();
          if (fallback.error) return { data: null, error: fallback.error.message };
          return {
            data: (fallback.data as ProfileMembershipRow | null) ?? null,
            missingMembershipColumns: true,
          };
        }
        return { data: null, error: full.error.message };
      } catch (err) {
        return { data: null, error: err instanceof Error ? err.message : String(err) };
      }
    },

    async listProfiles(limit: number) {
      const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
      const res = await sb
        .from('profiles')
        .select(membershipCols)
        .order('created_at', { ascending: false })
        .limit(safeLimit);
      if (res.error) return { data: [], error: res.error.message };
      return { data: (res.data as ProfileMembershipRow[]) ?? [] };
    },

    async updateMembership(memberId, patch) {
      const res = await sb
        .from('profiles')
        .update(patch)
        .eq('id', memberId)
        .select(membershipCols)
        .maybeSingle();
      if (res.error) return { data: null, error: res.error.message };
      return { data: (res.data as ProfileMembershipRow | null) ?? null };
    },
  };
}

export function createSaasRouter<E extends SaasRouteEnv>(
  adminStoreFactory: (env: E) => SaasAdminStore | null = createSupabaseAdminStore
) {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.get('/saas/plans', (c) => {
    c.header('Cache-Control', 'public, max-age=300');
    return c.json(Object.freeze({ ok: true, plans: SAAS_PLANS }), 200);
  });

  router.get('/saas/account', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }
    const authUser = c.get('user');
    c.header('Cache-Control', 'private, no-store');

    const store = adminStoreFactory(c.env);
    let profile: ProfileMembershipRow | null = null;
    let membershipSource: 'supabase_profiles' | 'default_fallback' = 'default_fallback';

    if (store) {
      const res = await store.getProfileById(userId);
      if (res.data) {
        profile = res.data;
        if (!res.missingMembershipColumns) {
          membershipSource = 'supabase_profiles';
        }
      }
    }

    const resolved = resolveEffectiveMembership(
      profile?.membership_tier,
      profile?.membership_status,
      profile?.membership_expires_at
    );
    const planConfig = PLAN_BY_ID.get(resolved.effectivePlan) ?? SAAS_PLANS[0];
    const ai = new AiService({ ai: c.env.AI });

    return c.json(
      Object.freeze({
        ok: true,
        account: {
          userId,
          email: profile?.email ?? authUser?.email ?? null,
          displayName: profile?.display_name ?? null,
          avatarUrl: profile?.avatar_url ?? null,
          role: profile?.role ?? 'member',
          plan: resolved.plan,
          effectivePlan: resolved.effectivePlan,
          membershipStatus: resolved.membershipStatus,
          membershipExpiresAt: profile?.membership_expires_at ?? null,
          membershipUpdatedAt: profile?.membership_updated_at ?? null,
          membershipSource,
          aiAvailable: ai.isAvailable,
          region: c.env.REGION,
          nodeId: c.env.NODE_ID,
          limits: {
            aiDailyQuota: planConfig.aiDailyQuota,
            syncRatePerMin: planConfig.syncRatePerMin,
            runeSlots: planConfig.runeSlots,
          },
        },
        timestamp: Date.now(),
      }),
      200
    );
  });

  router.get('/saas/admin/members', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }
    c.header('Cache-Control', 'private, no-store');

    const store = adminStoreFactory(c.env);
    if (!store) {
      return c.json(
        { ok: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Membership admin store not configured' } },
        503
      );
    }

    const caller = await store.getProfileById(userId);
    if (caller.error) {
      return c.json({ ok: false, error: { code: 'DB_ERROR', message: caller.error } }, 502);
    }
    if (!isMembershipAdminRole(caller.data?.role)) {
      return c.json({ ok: false, error: { code: 'FORBIDDEN', message: 'Admin or owner role required' } }, 403);
    }

    const limitParam = Number(c.req.query('limit') ?? 50);
    const listRes = await store.listProfiles(Number.isFinite(limitParam) ? limitParam : 50);
    if (listRes.error) {
      return c.json({ ok: false, error: { code: 'DB_ERROR', message: listRes.error } }, 502);
    }

    const members = listRes.data.map((m) => {
      const resolved = resolveEffectiveMembership(
        m.membership_tier,
        m.membership_status,
        m.membership_expires_at
      );
      return {
        id: m.id,
        email: m.email,
        displayName: m.display_name,
        role: m.role,
        membershipTier: resolved.plan,
        effectiveTier: resolved.effectivePlan,
        membershipStatus: resolved.membershipStatus,
        membershipExpiresAt: m.membership_expires_at ?? null,
        membershipNote: m.membership_note ?? null,
        membershipUpdatedAt: m.membership_updated_at ?? null,
        createdAt: m.created_at ?? null,
      };
    });

    return c.json(Object.freeze({ ok: true, members, count: members.length }), 200);
  });

  router.patch('/saas/admin/members/:memberId', async (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }
    c.header('Cache-Control', 'private, no-store');

    const memberId = c.req.param('memberId');
    if (!UUID_RE.test(memberId)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid memberId UUID' } }, 400);
    }

    const store = adminStoreFactory(c.env);
    if (!store) {
      return c.json(
        { ok: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Membership admin store not configured' } },
        503
      );
    }

    const caller = await store.getProfileById(userId);
    if (caller.error) {
      return c.json({ ok: false, error: { code: 'DB_ERROR', message: caller.error } }, 502);
    }
    if (!isMembershipAdminRole(caller.data?.role)) {
      return c.json({ ok: false, error: { code: 'FORBIDDEN', message: 'Admin or owner role required' } }, 403);
    }

    const body = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON body' } }, 400);
    }

    const patch: {
      membership_tier?: MembershipTier;
      membership_status?: MembershipStatus;
      membership_expires_at?: string | null;
      membership_note?: string | null;
      membership_updated_at: string;
    } = {
      membership_updated_at: new Date().toISOString(),
    };

    if ('membershipTier' in body) {
      if (!MEMBERSHIP_TIERS.includes(body.membershipTier as MembershipTier)) {
        return c.json(
          { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid membershipTier' } },
          400
        );
      }
      patch.membership_tier = body.membershipTier as MembershipTier;
    }

    if ('membershipStatus' in body) {
      if (!MEMBERSHIP_STATUSES.includes(body.membershipStatus as MembershipStatus)) {
        return c.json(
          { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid membershipStatus' } },
          400
        );
      }
      patch.membership_status = body.membershipStatus as MembershipStatus;
    }

    if ('membershipExpiresAt' in body) {
      const exp = body.membershipExpiresAt;
      if (exp === null || exp === '') {
        patch.membership_expires_at = null;
      } else if (typeof exp === 'string' && Number.isFinite(Date.parse(exp))) {
        patch.membership_expires_at = new Date(exp).toISOString();
      } else {
        return c.json(
          { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid membershipExpiresAt timestamp' } },
          400
        );
      }
    }

    if ('membershipNote' in body) {
      const note = body.membershipNote;
      if (note === null) {
        patch.membership_note = null;
      } else if (typeof note === 'string') {
        patch.membership_note = note.trim().slice(0, 300) || null;
      } else {
        return c.json(
          { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid membershipNote' } },
          400
        );
      }
    }

    const updated = await store.updateMembership(memberId, patch);
    if (updated.error) {
      return c.json({ ok: false, error: { code: 'DB_ERROR', message: updated.error } }, 502);
    }
    if (!updated.data) {
      return c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Member profile not found' } }, 404);
    }

    const resolved = resolveEffectiveMembership(
      updated.data.membership_tier,
      updated.data.membership_status,
      updated.data.membership_expires_at
    );

    return c.json(
      Object.freeze({
        ok: true,
        member: {
          id: updated.data.id,
          email: updated.data.email,
          displayName: updated.data.display_name,
          role: updated.data.role,
          membershipTier: resolved.plan,
          effectiveTier: resolved.effectivePlan,
          membershipStatus: resolved.membershipStatus,
          membershipExpiresAt: updated.data.membership_expires_at ?? null,
          membershipNote: updated.data.membership_note ?? null,
          membershipUpdatedAt: updated.data.membership_updated_at ?? null,
        },
      }),
      200
    );
  });

  return router;
}
