import { Hono } from 'hono';
import { AiService } from '../aiService';
import type { AuthEnv, AuthVariables } from '../authMiddleware';

export interface SaasRouteEnv extends AuthEnv {
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly AI?: Ai;
}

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

export function createSaasRouter<E extends SaasRouteEnv>() {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.get('/saas/plans', (c) => {
    c.header('Cache-Control', 'public, max-age=300');
    return c.json(Object.freeze({ ok: true, plans: SAAS_PLANS }), 200);
  });

  router.get('/saas/account', (c) => {
    const userId = c.get('userId');
    if (!userId) {
      return c.json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }
    c.header('Cache-Control', 'private, no-store');
    const ai = new AiService({ ai: c.env.AI });
    return c.json(
      Object.freeze({
        ok: true,
        account: {
          userId,
          email: null,
          plan: 'free',
          aiAvailable: ai.isAvailable,
          region: c.env.REGION,
          nodeId: c.env.NODE_ID,
          limits: {
            aiDailyQuota: 50,
            syncRatePerMin: 60,
            runeSlots: 6,
          },
        },
        timestamp: Date.now(),
      }),
      200
    );
  });

  return router;
}
