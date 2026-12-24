import { Hono } from 'hono';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { AiService } from '../aiService';
import { GennieThinkRequestSchema } from '../shared/contracts/apiContracts';
import type { AuthEnv, AuthVariables } from '../authMiddleware';
import type { SyncStorage } from '../syncService';

export interface GennieRouteEnv extends AuthEnv {
  readonly AI?: Ai;
}

const validateGennieThink = TypeCompiler.Compile(GennieThinkRequestSchema);

async function buildSemanticMemoryContext(
  ai: AiService,
  storage: SyncStorage | undefined,
  prompt: string
): Promise<string> {
  if (!storage?.searchByEmbedding || prompt.trim().length < 4) return '';
  try {
    const timeoutPromise = new Promise<string>((resolve) => setTimeout(() => resolve(''), 1500));
    const searchPromise = (async () => {
      const embRes = await ai.generateEmbedding(prompt.trim());
      if (
        embRes.model === 'none' ||
        embRes.embedding.length !== 768 ||
        embRes.embedding.some((n) => !Number.isFinite(n)) ||
        embRes.embedding.every((n) => n === 0)
      ) {
        return '';
      }
      const matchRes = await storage.searchByEmbedding!(embRes.embedding, {
        threshold: 0.72,
        count: 3,
      });
      if (matchRes.isErr() || matchRes.value.length === 0) return '';
      const lines = matchRes.value.map((m, i) => {
        const snippet = JSON.stringify(m.meta ?? {}).slice(0, 180);
        return `${i + 1}. [${m.entity_type}] (sim=${m.similarity.toFixed(2)}) ${snippet}`;
      });
      return `\n[語意記憶檢索參考]\n${lines.join('\n')}`;
    })();
    return await Promise.race([searchPromise, timeoutPromise]);
  } catch {
    return '';
  }
}

export function createGennieRouter<E extends GennieRouteEnv>(
  storageFactory?: (env: E) => SyncStorage
) {
  const router = new Hono<{ Bindings: E; Variables: AuthVariables }>();

  router.get('/gennie/health', (c) => {
    const ai = new AiService({ ai: c.env.AI });
    return c.json(
      Object.freeze({
        ok: true,
        aiAvailable: ai.isAvailable,
        model: '@cf/meta/llama-3.2-3b-instruct',
        timestamp: Date.now(),
      }),
      200
    );
  });

  const handleGennieThink = async (c: any) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateGennieThink.Check(raw)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid gennie prompt payload' } },
        400
      );
    }

    const ai = new AiService({ ai: c.env.AI });
    if (!ai.isAvailable) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Cloudflare Workers AI binding is unavailable' } },
        503
      );
    }

    const storage = storageFactory ? storageFactory(c.env) : undefined;
    const semanticContext = await buildSemanticMemoryContext(ai, storage, raw.prompt);

    const systemPrompt = [
      '你是 JunAiKey《萬能元鑰・始源》RPG 生產力系統的全盤戰術 AI「萬能精靈 (OmniGennie)」。',
      '你深度掌握系統全局：玩家固定扮演光輝陣營荷米斯（本命 60 技能星盤）＋血誓同盟化身（雅典娜/機甲索爾/量子拉/天照大御神 60 技能星盤）、3×5 戰術矩陣、💎元素水晶出牌與🔷法力施法、STR/VIT/INT/WIS/LUK 任務星盤印記、以及四大神域被動放置。',
      '請以繁體中文條理俐落地回答，優先給出：① 最佳策略、② 明確下一步、③ 必要時的戰況結算或卡牌連攜解析。若提問內附帶「[本地精確數據校驗]」，請嚴格以該數值為準，切勿編造數字。',
      `使用者目前精力效價 (valence): ${raw.valence}（-1 疲憊 ~ 1 高能）`,
      `未完成任務數: ${raw.pendingTaskCount}，封緘／滯留任務數: ${raw.staleInboxCount}`,
      semanticContext,
    ]
      .filter(Boolean)
      .join('\n');

    const result = await ai.generateText(`${systemPrompt}\n\n使用者提問：${raw.prompt}`, { maxTokens: 480 });
    if (!result.text || result.text.startsWith('[AI error]') || result.text.startsWith('[AI unavailable]')) {
      console.error(JSON.stringify({ level: 'error', event: 'gennie_think_failed', detail: result.text }));
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Workers AI inference failed' } },
        503
      );
    }

    return c.json(
      Object.freeze({
        ok: true,
        reply: result.text,
        model: result.model,
        timestamp: Date.now(),
      }),
      200
    );
  };

  router.post('/gennie/think', handleGennieThink);
  router.post('/sprite/think', handleGennieThink);

  const handleGennieThinkStream = async (c: any) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateGennieThink.Check(raw)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid gennie prompt payload' } },
        400
      );
    }

    const ai = new AiService({ ai: c.env.AI });
    if (!ai.isAvailable) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Cloudflare Workers AI binding is unavailable' } },
        503
      );
    }

    const storage = storageFactory ? storageFactory(c.env) : undefined;
    const semanticContext = await buildSemanticMemoryContext(ai, storage, raw.prompt);

    const systemPrompt = [
      '你是 JunAiKey《萬能元鑰・始源》RPG 生產力系統的全盤戰術 AI「萬能精靈 (OmniGennie)」。',
      '請以繁體中文條理俐落地回答；若提問內附帶「[本地精確數據校驗]」，請嚴格以該數值為準，切勿編造數字。',
      `使用者精力效價: ${raw.valence}｜待辦: ${raw.pendingTaskCount}｜滯留: ${raw.staleInboxCount}`,
      semanticContext,
    ]
      .filter(Boolean)
      .join('\n');

    const result = await ai.generateText(`${systemPrompt}\n\n使用者提問：${raw.prompt}`, { maxTokens: 480 });
    if (!result.text || result.text.startsWith('[AI error]') || result.text.startsWith('[AI unavailable]')) {
      console.error(JSON.stringify({ level: 'error', event: 'gennie_think_failed', detail: result.text }));
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Workers AI inference failed' } },
        503
      );
    }
    const fullText = result.text;

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        const chunks = fullText.match(/.{1,12}/gs) ?? [fullText];
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk })}\n\n`));
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true, model: result.model, timestamp: Date.now() })}\n\n`)
        );
        controller.close();
      },
    });

    return c.newResponse(stream, 200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
  };

  router.post('/gennie/think/stream', handleGennieThinkStream);
  router.post('/sprite/think/stream', handleGennieThinkStream);

  return router;
}
