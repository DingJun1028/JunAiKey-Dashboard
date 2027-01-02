import { Hono } from 'hono';
import type { Static } from '@sinclair/typebox';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { AiService } from '../aiService';
import {
  AgentDispatchRequestSchema,
  EntropyAlchemyRequestSchema,
} from '../shared/contracts/apiContracts';
import type { AuthEnv, AuthVariables } from '../authMiddleware';

export interface RpgAlchemyRouteEnv extends AuthEnv {
  readonly AI?: Ai;
}

const validateEntropyAlchemy = TypeCompiler.Compile(EntropyAlchemyRequestSchema);
const validateAgentDispatch = TypeCompiler.Compile(AgentDispatchRequestSchema);

export function createRpgAlchemyRouter<E extends RpgAlchemyRouteEnv>() {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.post('/rpg/entropy-alchemy', async (c) => {
    const body = (await c.req.json().catch(() => null)) as Partial<
      Static<typeof EntropyAlchemyRequestSchema>
    > | null;
    if (!validateEntropyAlchemy.Check(body ?? {})) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid entropy alchemy payload' } },
        400
      );
    }
    const staleCount = body?.staleCount ?? 0;
    const action = body?.action ?? 'transmute_dust';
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
        alchemyId: `alc-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        timestamp: Date.now(),
      }),
      200
    );
  });

  router.post('/rpg/agent-dispatch', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!validateAgentDispatch.Check(body)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid agent dispatch payload' } },
        400
      );
    }
    const missionTitle = body.missionTitle.trim();
    const targetAgent = body.targetAgent?.trim() || 'OmniResearcher';
    if (!missionTitle) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing missionTitle' } },
        400
      );
    }
    const ai = new AiService({ ai: c.env.AI });
    let reportSummary = `已完成「${missionTitle}」初步情報彙整，建議拆分為 3 個行動步驟。`;
    if (ai.isAvailable) {
      const result = await ai.generateText(
        `你是 ${targetAgent}，請針對任務「${missionTitle}」產出 3 點精簡可執行的戰利品摘要報告（繁體中文）。`,
        { maxTokens: 260 }
      );
      if (result.text.startsWith('[AI error]')) {
        console.error(JSON.stringify({ level: 'error', event: 'agent_dispatch_ai_failed', detail: result.text }));
        return c.json(
          { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Workers AI inference failed' } },
          503
        );
      }
      if (result.text && !result.text.startsWith('[AI unavailable]')) {
        reportSummary = result.text;
      }
    }
    return c.json(
      Object.freeze({
        ok: true,
        missionId: `msn-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
        targetAgent,
        missionTitle,
        reportSummary,
        xpReward: 35,
        timestamp: Date.now(),
      }),
      200
    );
  });

  return router;
}
