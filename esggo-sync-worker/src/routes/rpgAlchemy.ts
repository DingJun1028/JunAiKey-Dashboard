import { Hono } from 'hono';
import { AiService } from '../aiService';
import type { AuthEnv, AuthVariables } from '../authMiddleware';

export interface RpgAlchemyRouteEnv extends AuthEnv {
  readonly AI?: Ai;
}

export function createRpgAlchemyRouter<E extends RpgAlchemyRouteEnv>() {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.post('/rpg/entropy-alchemy', async (c) => {
    const body = await c.req.json().catch(() => null);
    const staleCount =
      typeof body?.staleCount === 'number' ? Math.max(0, Math.floor(body.staleCount)) : 0;
    const action = body?.action === 'split_micro' ? 'split_micro' : 'transmute_dust';
    const dustReward =
      action === 'transmute_dust' ? Math.max(10, staleCount * 8) : Math.max(5, staleCount * 4);
    const xpReward = Math.max(15, staleCount * 12);
    return c.json(
      Object.freeze({
        ok: true,
        action,
        staleCount,
        dustReward,
        xpReward,
        alchemyId: `alc-${Date.now()}`,
        timestamp: Date.now(),
      }),
      200
    );
  });

  router.post('/rpg/agent-dispatch', async (c) => {
    const body = await c.req.json().catch(() => null);
    const missionTitle = typeof body?.missionTitle === 'string' ? body.missionTitle.trim() : '';
    const targetAgent =
      typeof body?.targetAgent === 'string' ? body.targetAgent.trim() : 'OmniResearcher';
    if (!missionTitle) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing missionTitle' } },
        400
      );
    }
    const ai = new AiService({ ai: c.env.AI });
    const result = await ai.generateText(
      `你是 ${targetAgent}，請針對任務「${missionTitle}」產出 3 點精簡可執行的戰利品摘要報告（繁體中文）。`,
      { maxTokens: 260 }
    );
    return c.json(
      Object.freeze({
        ok: true,
        missionId: `msn-${Date.now()}`,
        targetAgent,
        missionTitle,
        reportSummary:
          result.text || `已完成「${missionTitle}」初步情報彙整，建議拆分為 3 個行動步驟。`,
        xpReward: 35,
        timestamp: Date.now(),
      }),
      200
    );
  });

  return router;
}
