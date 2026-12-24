import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { supabaseAuthMiddleware, type AuthEnv, type AuthVariables } from './authMiddleware';
import { routeIncomingSync, type EntityType, EntityTypeSchema } from './domain/registry';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { SyncService, type SyncStorage } from './syncService';
import { JunAiKeyService } from './junaikeyService';
import { AiService } from './aiService';
import { ModuleIdSchema, type ModuleId } from './domain/junaikey';
import { createRateLimitMiddleware } from './rateLimitMiddleware';
import { syncLogger } from './middleware/syncLogger';
import { createClient } from '@supabase/supabase-js';
import { Type } from '@sinclair/typebox';

export interface Env extends AuthEnv {
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly ALLOWED_ORIGINS?: string;
  readonly AI?: Ai;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
  readonly RATE_LIMITER?: DurableObjectNamespace;
}

const entityTypeChecker = TypeCompiler.Compile(EntityTypeSchema);
const moduleIdChecker = TypeCompiler.Compile(ModuleIdSchema);

// OmniGennie think request schema
const SpriteThinkRequestSchema = Type.Object({
  prompt: Type.String({ minLength: 1, maxLength: 4000 }),
  valence: Type.Number({ minimum: -1, maximum: 1 }),
  pendingTaskCount: Type.Integer({ minimum: 0 }),
  staleInboxCount: Type.Integer({ minimum: 0 }),
});
const validateSpriteThink = TypeCompiler.Compile(SpriteThinkRequestSchema);

const ErrorLogReportSchema = Type.Object({
  level: Type.Union([Type.Literal('error'), Type.Literal('warn')]),
  source: Type.String({ minLength: 1, maxLength: 64 }),
  message: Type.String({ minLength: 1, maxLength: 500 }),
  stack: Type.Optional(Type.String({ maxLength: 1200 })),
  url: Type.Optional(Type.String({ maxLength: 300 })),
  timestamp: Type.Optional(Type.Number()),
});
const validateErrorLogReport = TypeCompiler.Compile(ErrorLogReportSchema);

export function createWorkerApp(
  storageFactory: (env: Env) => SyncStorage,
  rpgClientFactory?: (c: any) => any
) {
  const makeRpgClient = rpgClientFactory ?? rpgClient;
  const app = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

  // 全域安全標頭（正式環境防禦：禁止 MIME 嗅探、禁止 iframe 嵌入、限制權限）
  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  });

  // 結構化請求日誌（所有 /api/*）
  app.use('/api/*', syncLogger());

  // 健康檢查端點（無需認證）
  app.get('/health', (c) => {
    c.header('Cache-Control', 'public, max-age=30');
    return c.json({ ok: true, status: 'healthy', region: c.env.REGION, nodeId: c.env.NODE_ID }, 200);
  });

  // 1. CORS 白名單（必須在 Auth 之前，避免瀏覽器 OPTIONS 預檢被 401 攔截）
  app.use(
    '/api/*',
    cors({
      origin: (origin, c) => {
        const raw = c.env.ALLOWED_ORIGINS ?? 'https://esggo.co,http://localhost:5173';
        const allowList = raw.split(',').map((s: string) => s.trim());
        return allowList.includes(origin) ? origin : null;
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
      maxAge: 86400,
    })
  );

  // 1. 防止超大惡意 Payload（硬上限 128 KB）
  app.use('/api/*', async (c, next) => {
    const contentLength = Number(c.req.header('Content-Length') ?? '0');
    if (contentLength > 128 * 1024) {
      return c.json(
        { ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload exceeds 128KB limit' } },
        413
      );
    }
    await next();
  });

  // 2. 保護所有 /api/sync 與 /api/search 端點（OPTIONS 預檢請求不會進入此處）
  app.use('/api/sync*', supabaseAuthMiddleware);
  app.use('/api/sync*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'sync',
  }));
  app.use('/api/search*', supabaseAuthMiddleware);
  app.use('/api/junaikey*', supabaseAuthMiddleware);

  // 3. Cloudflare Workers AI 推理：嚴格限制每分鐘最多 10 次
  const gennieRateLimit = createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 10,
    bucketPrefix: 'gennie-ai',
  });
  app.use('/api/gennie*', supabaseAuthMiddleware);
  app.use('/api/sprite*', supabaseAuthMiddleware);
  app.use('/api/rpg*', supabaseAuthMiddleware);
  app.use('/api/logs*', supabaseAuthMiddleware);
  app.use('/api/logs*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 30,
    bucketPrefix: 'error-logs',
  }));
  app.use('/api/saas/account', supabaseAuthMiddleware);
  app.use('/api/saas/account', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'saas-account',
  }));
  app.use('/api/gennie*', gennieRateLimit);
  app.use('/api/sprite*', gennieRateLimit);

  // 單表多實體統一寫入入口
  app.post('/api/sync', async (c) => {
    const raw = await c.req.json().catch(() => null);
    const routed = routeIncomingSync(raw);

    if (routed.isErr()) {
      const status = routed.error.code === 'UNKNOWN_ENTITY_TYPE' ? 404 : 400;
      return c.json({ ok: false, error: routed.error }, status);
    }

    const service = new SyncService(storageFactory(c.env));
    const saved = await service.upsertValidated(routed.value.entityType, routed.value);

    return saved.match(
      (record) => c.json({ ok: true, id: record.id, entityType: record.entityType }, 202),
      (error) => c.json({ ok: false, error }, error.code === 'CONFLICT' ? 409 : 502)
    );
  });

  // ---- RPG 角色養成系統 API ----
  function rpgClient(c: any) {
    return createClient(c.env.SUPABASE_URL, c.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  // 角色資料（取得或建立）
  app.get('/api/rpg/character', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    let character = data;
    if (!character) {
      const { data: created, error: cErr } = await sb.from('rpg_characters').insert({ user_id: userId, worldview: 'omnikey-origin' }).select().single();
      if (cErr) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: cErr.message } }, 500);
      character = created;
    }
    // 確保預設世界觀列存在
    await sb.from('rpg_worldviews').upsert({
      user_id: userId,
      code: 'omnikey-origin',
      name: '萬能元鑰・始源',
      vocab: {},
    }, { onConflict: 'user_id,code' });
    return c.json({ ok: true, character }, 200);
  });

  // 增加 XP
  app.post('/api/rpg/xp', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const amount = Number(body?.amount ?? 0);
    const reason = String(body?.reason ?? 'manual');
    if (!Number.isFinite(amount)) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'amount required' } }, 400);
    const sb = makeRpgClient(c);
    await sb.from('rpg_xp_events').insert({ user_id: userId, amount, reason });
    const { data: ch } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (!ch) {
      await sb.from('rpg_characters').insert({ user_id: userId, xp: amount, level: 1 });
    } else {
      const newXp = Number(ch.xp) + amount;
      const newLevel = Math.max(1, Math.floor(newXp / 100) + 1);
      await sb.from('rpg_characters').update({ xp: newXp, level: newLevel, updated_at: new Date().toISOString() }).eq('user_id', userId);
    }
    return c.json({ ok: true }, 200);
  });

  // 每日簽到
  app.post('/api/rpg/checkin', async (c) => {
    const userId = c.get('userId');
    const today = new Date().toISOString().slice(0, 10);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_daily_checkins').select('*').eq('user_id', userId).eq('checkin_date', today).maybeSingle();
    if (existing) return c.json({ ok: true, alreadyCheckedIn: true }, 200);
    // streak
    const { data: last } = await sb.from('rpg_daily_checkins').select('checkin_date,streak').eq('user_id', userId).order('checkin_date', { ascending: false }).limit(1).maybeSingle();
    let streak = 1;
    if (last) {
      const prev = new Date(last.checkin_date);
      const diff = (new Date(today).getTime() - prev.getTime()) / 86400000;
      if (diff === 1) streak = (last.streak ?? 0) + 1;
    }
    await sb.from('rpg_daily_checkins').insert({ user_id: userId, checkin_date: today, streak });
    // 獎勵 XP
    const reward = 20 + streak * 5;
    await sb.from('rpg_xp_events').insert({ user_id: userId, amount: reward, reason: 'daily_checkin' });
    const { data: ch } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (!ch) await sb.from('rpg_characters').insert({ user_id: userId, xp: reward, level: 1 });
    else {
      const newXp = Number(ch.xp) + reward;
      const newLevel = Math.max(1, Math.floor(newXp / 100) + 1);
      await sb.from('rpg_characters').update({ xp: newXp, level: newLevel, updated_at: new Date().toISOString() }).eq('user_id', userId);
    }
    return c.json({ ok: true, streak, reward }, 200);
  });

  async function grantCharacterXp(sb: any, userId: string, amount: number, reason: string, spriteAmount = 0) {
    if (amount > 0) {
      await sb.from('rpg_xp_events').insert({ user_id: userId, amount, reason });
    }
    const { data: ch } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (!ch) {
      const xp = Math.max(0, amount);
      const spriteXp = Math.max(0, spriteAmount);
      await sb.from('rpg_characters').insert({
        user_id: userId,
        xp,
        level: Math.max(1, Math.floor(xp / 100) + 1),
        sprite_xp: spriteXp,
        sprite_level: Math.max(1, Math.floor(spriteXp / 100) + 1),
        worldview: 'omnikey-origin',
      });
    } else {
      const newXp = Number(ch.xp ?? 0) + amount;
      const newLevel = Math.max(1, Math.floor(newXp / 100) + 1);
      const newSpriteXp = Number(ch.sprite_xp ?? 0) + spriteAmount;
      const newSpriteLevel = Math.max(1, Math.floor(newSpriteXp / 100) + 1);
      await sb.from('rpg_characters').update({
        xp: newXp,
        level: newLevel,
        sprite_xp: newSpriteXp,
        sprite_level: newSpriteLevel,
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId);
    }
  }

  // 任務 CRUD
  app.get('/api/rpg/tasks', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, tasks: data ?? [] }, 200);
  });
  app.post('/api/rpg/tasks', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const title = String(body?.title ?? '').trim();
    if (!title) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_tasks').insert({
      user_id: userId,
      title,
      description: body?.description ?? null,
      xp_reward: Number(body?.xpReward ?? 10),
      due_at: body?.dueAt ?? null,
      commitment_id: body?.commitmentId ?? null,
    }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, task: data }, 200);
  });
  app.patch('/api/rpg/tasks/:id', async (c) => {
    const userId = c.get('userId');
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => null);
    const sb = makeRpgClient(c);
    const updates: Record<string, unknown> = {};
    if (body?.title !== undefined) updates.title = body.title;
    if (body?.status !== undefined) updates.status = body.status;
    if (body?.completed === true) { updates.status = 'done'; updates.completed_at = new Date().toISOString(); }
    const { data, error } = await sb.from('rpg_tasks').update(updates).eq('id', id).eq('user_id', userId).select().maybeSingle();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    if (body?.completed === true && data) {
      await grantCharacterXp(sb, userId, Number(data.xp_reward ?? 10), 'task_complete', 5);
    }
    return c.json({ ok: true, task: data }, 200);
  });

  // 習慣
  app.get('/api/rpg/habits', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_habits').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, habits: data ?? [] }, 200);
  });
  app.post('/api/rpg/habits', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const name = String(body?.name ?? '').trim();
    if (!name) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'name required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_habits').insert({ user_id: userId, name, frequency: body?.frequency ?? 'daily' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, habit: data }, 200);
  });
  app.post('/api/rpg/habits/:id/checkin', async (c) => {
    const userId = c.get('userId');
    const id = c.req.param('id');
    const sb = makeRpgClient(c);
    await sb.from('rpg_habit_logs').insert({ habit_id: id, user_id: userId });
    const { data: h } = await sb.from('rpg_habits').select('streak').eq('id', id).eq('user_id', userId).maybeSingle();
    const newStreak = (h?.streak ?? 0) + 1;
    await sb.from('rpg_habits').update({ streak: newStreak, last_checkin: new Date().toISOString() }).eq('id', id).eq('user_id', userId);
    await grantCharacterXp(sb, userId, 15, 'habit_checkin', 5);
    return c.json({ ok: true, streak: newStreak }, 200);
  });

  // 日記
  app.get('/api/rpg/diary', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_diary').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, entries: data ?? [] }, 200);
  });
  app.post('/api/rpg/diary', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const content = String(body?.content ?? '').trim();
    if (!content) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'content required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_diary').insert({ user_id: userId, content, mood: body?.mood ?? null }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, entry: data }, 200);
  });

  // 回憶
  app.get('/api/rpg/memories', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_memories').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, memories: data ?? [] }, 200);
  });
  app.post('/api/rpg/memories', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const title = String(body?.title ?? '').trim();
    const content = String(body?.content ?? '').trim();
    if (!title || !content) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title/content required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_memories').insert({ user_id: userId, title, content, tags: body?.tags ?? null }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, memory: data }, 200);
  });

  // 成就
  app.get('/api/rpg/achievements', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_achievements').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, achievements: data ?? [] }, 200);
  });
  app.post('/api/rpg/achievements', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const code = String(body?.code ?? '').trim();
    if (!code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'code required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_achievements').upsert({ user_id: userId, code }, { onConflict: 'user_id,code' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, achievement: data }, 200);
  });

  // 物品
  app.get('/api/rpg/items', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_items').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, items: data ?? [] }, 200);
  });
  app.post('/api/rpg/items', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const item_code = String(body?.itemCode ?? '').trim();
    const quantity = Number(body?.quantity ?? 1);
    if (!item_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'itemCode required' } }, 400);
    if (!Number.isFinite(quantity)) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'quantity must be a number' } }, 400);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_items').select('*').eq('user_id', userId).eq('item_code', item_code).maybeSingle();
    if (existing) {
      const { data } = await sb.from('rpg_items').update({ quantity: existing.quantity + quantity }).eq('id', existing.id).eq('user_id', userId).select().single();
      return c.json({ ok: true, item: data }, 200);
    }
    const { data, error } = await sb.from('rpg_items').insert({ user_id: userId, item_code, quantity }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, item: data }, 200);
  });

  // 卡牌收集
  app.get('/api/rpg/cards', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_cards').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, cards: data ?? [] }, 200);
  });
  app.post('/api/rpg/cards', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const card_code = String(body?.cardCode ?? '').trim();
    if (!card_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'cardCode required' } }, 400);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_cards').select('*').eq('user_id', userId).eq('card_code', card_code).maybeSingle();
    if (existing) {
      const { data } = await sb.from('rpg_cards').update({ count: existing.count + 1, level: body?.level ?? existing.level }).eq('id', existing.id).eq('user_id', userId).select().single();
      return c.json({ ok: true, card: data }, 200);
    }
    const { data, error } = await sb.from('rpg_cards').insert({ user_id: userId, card_code, level: body?.level ?? 1, count: 1 }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, card: data }, 200);
  });

  // 碎片（萬能精靈碎片 / 12大元素知識碎片）
  app.get('/api/rpg/fragments', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_fragments').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, fragments: data ?? [] }, 200);
  });
  app.post('/api/rpg/fragments', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const fragment_type = String(body?.fragmentType ?? '').trim();
    const element = body?.element ?? null;
    const amount = Number(body?.amount ?? 1);
    if (!fragment_type) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'fragmentType required' } }, 400);
    if (!Number.isFinite(amount)) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'amount must be a number' } }, 400);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_fragments').select('*').eq('user_id', userId).eq('fragment_type', fragment_type).eq('element', element).maybeSingle();
    if (existing) {
      const { data } = await sb.from('rpg_fragments').update({ count: existing.count + amount }).eq('id', existing.id).eq('user_id', userId).select().single();
      return c.json({ ok: true, fragment: data }, 200);
    }
    const { data, error } = await sb.from('rpg_fragments').insert({ user_id: userId, fragment_type, element, count: amount }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, fragment: data }, 200);
  });

  // 技能（知識技能卡升級）
  app.get('/api/rpg/skills', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_skills').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, skills: data ?? [] }, 200);
  });
  app.post('/api/rpg/skills', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const skill_code = String(body?.skillCode ?? '').trim();
    if (!skill_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'skillCode required' } }, 400);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_skills').select('*').eq('user_id', userId).eq('skill_code', skill_code).maybeSingle();
    if (existing) {
      const newXp = existing.xp + Number(body?.xp ?? 10);
      const newLevel = Math.min(existing.max_level, Math.floor(newXp / 50) + 1);
      const { data } = await sb.from('rpg_skills').update({ xp: newXp, level: newLevel, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('user_id', userId).select().single();
      return c.json({ ok: true, skill: data }, 200);
    }
    const { data, error } = await sb.from('rpg_skills').insert({ user_id: userId, skill_code, level: 1, xp: Number(body?.xp ?? 0), max_level: body?.maxLevel ?? 10 }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, skill: data }, 200);
  });

  // 建設
  app.get('/api/rpg/buildings', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_buildings').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, buildings: data ?? [] }, 200);
  });
  app.post('/api/rpg/buildings', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const building_code = String(body?.buildingCode ?? '').trim();
    if (!building_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'buildingCode required' } }, 400);
    const sb = makeRpgClient(c);
    const { data: existing } = await sb.from('rpg_buildings').select('*').eq('user_id', userId).eq('building_code', building_code).maybeSingle();
    if (existing) {
      const { data } = await sb.from('rpg_buildings').update({ level: (existing.level ?? 1) + 1, status: body?.status ?? existing.status, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('user_id', userId).select().single();
      return c.json({ ok: true, building: data }, 200);
    }
    const { data, error } = await sb.from('rpg_buildings').insert({ user_id: userId, building_code, level: 1, status: body?.status ?? 'planned' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, building: data }, 200);
  });

  // 徽章
  app.get('/api/rpg/badges', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_badges').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, badges: data ?? [] }, 200);
  });
  app.post('/api/rpg/badges', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const badge_code = String(body?.badgeCode ?? '').trim();
    if (!badge_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'badgeCode required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_badges').upsert({ user_id: userId, badge_code }, { onConflict: 'user_id,badge_code' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, badge: data }, 200);
  });

  // 稱號
  app.get('/api/rpg/titles', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_titles').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, titles: data ?? [] }, 200);
  });
  app.post('/api/rpg/titles', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const title_code = String(body?.titleCode ?? '').trim();
    if (!title_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'titleCode required' } }, 400);
    const sb = makeRpgClient(c);
    if (body?.equip) {
      await sb.from('rpg_titles').update({ equipped: false }).eq('user_id', userId);
    }
    const { data, error } = await sb.from('rpg_titles').upsert({ user_id: userId, title_code, equipped: body?.equip ?? false }, { onConflict: 'user_id,title_code' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, title: data }, 200);
  });

  // 里程碑
  app.get('/api/rpg/milestones', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_milestones').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, milestones: data ?? [] }, 200);
  });
  app.post('/api/rpg/milestones', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const milestone_code = String(body?.milestoneCode ?? '').trim();
    if (!milestone_code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'milestoneCode required' } }, 400);
    const sb = makeRpgClient(c);
    const completed = body?.completed === true;
    const { data, error } = await sb.from('rpg_milestones').upsert({
      user_id: userId,
      milestone_code,
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    }, { onConflict: 'user_id,milestone_code' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, milestone: data }, 200);
  });

  // 承諾系統
  app.get('/api/rpg/commitments', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_commitments').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, commitments: data ?? [] }, 200);
  });
  app.post('/api/rpg/commitments', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const sb = makeRpgClient(c);
    if (body?.id && body?.complete) {
      const { data, error } = await sb.from('rpg_commitments').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', body.id).eq('user_id', userId).select().maybeSingle();
      if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
      if (data) await grantCharacterXp(sb, userId, 100, 'commitment_complete', 25);
      return c.json({ ok: true, commitment: data }, 200);
    }
    const title = String(body?.title ?? '').trim();
    if (!title) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title required' } }, 400);
    const { data, error } = await sb.from('rpg_commitments').insert({
      user_id: userId,
      title,
      description: body?.description ?? null,
      due_at: body?.dueAt ?? null,
      type: body?.type ?? 'personal',
      witness_name: body?.witnessName ?? null,
      witness_email: body?.witnessEmail ?? null,
    }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, commitment: data }, 200);
  });

  // 社群公開（見證型承諾分享）
  app.get('/api/rpg/community', async (c) => {
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_community_posts').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, posts: data ?? [] }, 200);
  });
  app.post('/api/rpg/community/share', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const commitmentId = body?.commitmentId ?? null;
    const title = String(body?.title ?? '').trim();
    if (!title) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_community_posts').insert({
      user_id: userId,
      commitment_id: commitmentId,
      title,
      type: body?.type ?? 'public',
      witness_name: body?.witnessName ?? null,
    }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, post: data }, 200);
  });

  // 世界觀（使用者自訂）
  app.get('/api/rpg/worldviews', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_worldviews').select('*').eq('user_id', userId);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, worldviews: data ?? [] }, 200);
  });
  app.post('/api/rpg/worldviews', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const code = String(body?.code ?? '').trim();
    const name = String(body?.name ?? '').trim();
    if (!code || !name) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'code/name required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_worldviews').upsert({ user_id: userId, code, name, vocab: body?.vocab ?? {} }, { onConflict: 'user_id,code' }).select().single();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, worldview: data }, 200);
  });
  app.post('/api/rpg/character/worldview', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const code = String(body?.code ?? '').trim();
    if (!code) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'code required' } }, 400);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_characters').update({ worldview: code, updated_at: new Date().toISOString() }).eq('user_id', userId).select().maybeSingle();
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    if (!data) {
      const { data: created } = await sb.from('rpg_characters').insert({ user_id: userId, worldview: code }).select().single();
      return c.json({ ok: true, character: created }, 200);
    }
    return c.json({ ok: true, character: data }, 200);
  });

  // 萬能精靈 (OmniGennie) 體悟 → 世界觀演進
  const handleGetGennieInsights = async (c: any) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_sprite_insights').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, insights: data ?? [] }, 200);
  };
  const handlePostGennieRealize = async (c: any) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    const insight = String(body?.insight ?? '').trim();
    if (!insight) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'insight required' } }, 400);
    const sb = makeRpgClient(c);
    await sb.from('rpg_sprite_insights').insert({ user_id: userId, insight });
    // 更新目前世界觀的體悟紀錄
    const { data: ch } = await sb.from('rpg_characters').select('worldview').eq('user_id', userId).maybeSingle();
    const code = ch?.worldview ?? 'omnikey-origin';
    const { data: wv } = await sb.from('rpg_worldviews').select('*').eq('user_id', userId).eq('code', code).maybeSingle();
    const vocab = (wv?.vocab && typeof wv.vocab === 'object') ? wv.vocab : {};
    const realizations = Array.isArray(vocab.realizations) ? vocab.realizations : [];
    realizations.push(insight);
    vocab.realizations = realizations;
    await sb.from('rpg_worldviews').upsert({ user_id: userId, code, name: wv?.name ?? '萬能元鑰・始源', vocab }, { onConflict: 'user_id,code' });
    await grantCharacterXp(sb, userId, 20, 'gennie_realization', 30);
    return c.json({ ok: true, insight }, 200);
  };
  app.get('/api/rpg/gennie/insights', handleGetGennieInsights);
  app.post('/api/rpg/gennie/realize', handlePostGennieRealize);
  app.get('/api/rpg/sprite/insights', handleGetGennieInsights);
  app.post('/api/rpg/sprite/realize', handlePostGennieRealize);

  // 維度檔案庫目錄（collections_catalog）
  app.get('/api/rpg/catalog', async (c) => {
    const theme = c.req.query('theme') ?? 'omni_origin_default';
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('collections_catalog').select('*').eq('theme_id', theme);
    if (error) return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: error.message } }, 500);
    return c.json({ ok: true, items: data ?? [] }, 200);
  });

  // 全量資料匯出（資料可攜性）支援 format=json|md|csv
  app.get('/api/sync/export', async (c) => {
    const format = (c.req.query('format') ?? 'json').toLowerCase();
    const service = new SyncService(storageFactory(c.env));
    const allTypes: EntityType[] = [
      'quest_dispatch', 'economy_pulse', 'citadel_layout', 'omnicard_tcg',
      'karma_truth_log', 'second_brain', 'rune_gennie_signal', 'entropy_evolution',
    ];
    const result: Record<string, unknown> = {};
    for (const type of allTypes) {
      const r = await service.queryByType(type);
      if (r.isErr()) {
        return c.json({ ok: false, error: r.error }, 500);
      }
      result[type] = r.value;
    }
    const exportedAt = Date.now();
    if (format === 'md') {
      const lines: string[] = [`# JunAiKey Export (${new Date(exportedAt).toISOString()})`, ''];
      for (const type of allTypes) {
        lines.push(`## ${type} (${(result[type] as unknown[]).length})`, '');
        for (const item of result[type] as Array<{ id: string }>) {
          lines.push(`- ${JSON.stringify(item)}`);
        }
        lines.push('');
      }
      return c.text(lines.join('\n'), 200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="junaikey-export.md"',
        'Cache-Control': 'private, no-store',
      });
    }
    if (format === 'csv') {
      const rows: string[] = ['type,id'];
      for (const type of allTypes) {
        for (const item of result[type] as Array<{ id: string }>) {
          rows.push(`${type},${item.id}`);
        }
      }
      return c.text(rows.join('\n'), 200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="junaikey-export.csv"',
        'Cache-Control': 'private, no-store',
      });
    }
    c.header('Cache-Control', 'private, no-store');
    return c.json({ ok: true, exportedAt, data: result, format: 'json' }, 200);
  });

  // 依 entityType 查詢
  app.get('/api/sync/:entityType', async (c) => {
    const entityType = c.req.param('entityType');
    if (!entityTypeChecker.Check(entityType)) {
      return c.json(
        { ok: false, error: { code: 'UNKNOWN_ENTITY_TYPE', message: `Unsupported: ${entityType}` } },
        400
      );
    }

    const service = new SyncService(storageFactory(c.env));
    const listRes = await service.queryByType(entityType as EntityType);

    return listRes.match(
      (items) => {
        c.header('Cache-Control', 'private, max-age=10, stale-while-revalidate=30');
        return c.json({ ok: true, entityType, count: items.length, items }, 200);
      },
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // 語意向量檢索（pgvector）
  app.post('/api/search', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || !Array.isArray(body.embedding)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing or invalid "embedding" array' } },
        400
      );
    }

    const embedding = body.embedding as number[];
    if (embedding.length !== 768) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Embedding must have 768 dimensions' } },
        400
      );
    }

    const storage = storageFactory(c.env);
    if (!storage.searchByEmbedding) {
      return c.json(
        { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Search not available' } },
        501
      );
    }

    const searchRes = await storage.searchByEmbedding(embedding, {
      entityType: body.entityType,
      threshold: body.threshold,
      count: body.count,
    });

    return searchRes.match(
      (results) => c.json({ ok: true, count: results.length, results }, 200),
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // ---- JunAiKey 萬能系統 12 大模組 API ----

  // 輔助：建立 JunAiKey 服務實例
  const createJKService = (c: { env: Env }) =>
    new JunAiKeyService(
      new AiService({ ai: c.env.AI }),
      c.env.SUPABASE_URL,
      c.env.SUPABASE_SERVICE_ROLE_KEY
    );

  // 系統健康狀態
  app.get('/api/junaikey/health', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, ...(await service.getSystemStatusAsync()) }, 200);
  });

  // 成本監控（免費層配額參考）
  app.get('/api/junaikey/cost', async (c) => {
    return c.json({
      ok: true,
      limits: {
        workersAiRequestsPerDay: 10000,
        supabaseDbSizeMB: 500,
        supabaseStorageMB: 1024,
        supabaseBandwidthGB: 5,
      },
      note: '參考 Cloudflare Workers AI 與 Supabase 免費層上限，請定期檢查儀表板。',
    }, 200);
  });

  // 列出所有模組
  app.get('/api/junaikey/modules', async (c) => {
    const service = createJKService(c);
    return c.json({ ok: true, modules: await service.getModuleHealthAsync() }, 200);
  });

  // 執行單一模組
  app.post('/api/junaikey/modules/:moduleId', async (c) => {
    const moduleId = c.req.param('moduleId');
    if (!moduleIdChecker.Check(moduleId)) {
      return c.json({ ok: false, error: { code: 'UNKNOWN_MODULE', message: `Unknown module: ${moduleId}` } }, 400);
    }
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing request body' } }, 400);
    }
    const service = createJKService(c);
    const result = await service.executeModule(moduleId as ModuleId, body.input ?? body);
    return result.match(
      (r) => c.json({ ok: true, ...r }, 200),
      (error) => c.json({ ok: false, error }, 400)
    );
  });

  // 執行完整任務流程
  app.post('/api/junaikey/flow', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || !body.input || !Array.isArray(body.modules)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing input or modules array' } }, 400);
    }
    const service = createJKService(c);
    const flow = await service.executeTaskFlow(
      body.requestId ?? `req-${Date.now()}`,
      body.userId ?? 'anonymous',
      body.input,
      body.modules
    );
    return c.json({ ok: true, flow }, 200);
  });

  // ---- 萬能精靈 (OmniGennie) AI 狀態檢查 ----
  app.get('/api/gennie/health', (c) => {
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

  // ---- 萬能精靈 (OmniGennie) AI 推理端點 ----
  const handleGennieThink = async (c: any) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateSpriteThink.Check(raw)) {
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
    const systemPrompt = [
      '你是 JunAiKey《萬能元鑰・始源》RPG 生產力系統的全盤戰術 AI「萬能精靈 (OmniGennie)」。',
      '你深度掌握系統全局：玩家固定扮演光輝陣營荷米斯（本命 60 技能星盤）＋血誓同盟化身（雅典娜/機甲索爾/量子拉/天照大御神 60 技能星盤）、3×5 戰術矩陣、💎元素水晶出牌與🔷法力施法、STR/VIT/INT/WIS/LUK 任務星盤印記、以及四大神域被動放置。',
      '請以繁體中文條理俐落地回答，優先給出：① 最佳策略、② 明確下一步、③ 必要時的戰況結算或卡牌連攜解析。若提問內附帶「[本地精確數據校驗]」，請嚴格以該數值為準，切勿編造數字。',
      `使用者目前精力效價 (valence): ${raw.valence}（-1 疲憊 ~ 1 高能）`,
      `未完成任務數: ${raw.pendingTaskCount}，封緘／滯留任務數: ${raw.staleInboxCount}`,
    ].join('\n');

    const result = await ai.generateText(`${systemPrompt}\n\n使用者提問：${raw.prompt}`, { maxTokens: 480 });
    if (!result.text || result.text.startsWith('[AI error]') || result.text.startsWith('[AI unavailable]')) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: result.text || 'Empty Workers AI response' } },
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

  app.post('/api/gennie/think', handleGennieThink);
  app.post('/api/sprite/think', handleGennieThink);

  // ---- 萬能精靈 (OmniGennie) SSE 串流端點 ----
  const handleGennieThinkStream = async (c: any) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateSpriteThink.Check(raw)) {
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
    const systemPrompt = [
      '你是 JunAiKey《萬能元鑰・始源》RPG 生產力系統的全盤戰術 AI「萬能精靈 (OmniGennie)」。',
      '請以繁體中文條理俐落地回答；若提問內附帶「[本地精確數據校驗]」，請嚴格以該數值為準，切勿編造數字。',
      `使用者精力效價: ${raw.valence}｜待辦: ${raw.pendingTaskCount}｜滯留: ${raw.staleInboxCount}`,
    ].join('\n');
    const result = await ai.generateText(`${systemPrompt}\n\n使用者提問：${raw.prompt}`, { maxTokens: 480 });
    if (!result.text || result.text.startsWith('[AI error]') || result.text.startsWith('[AI unavailable]')) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: result.text || 'Empty Workers AI response' } },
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

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  };

  app.post('/api/gennie/think/stream', handleGennieThinkStream);
  app.post('/api/sprite/think/stream', handleGennieThinkStream);

  // ---- 熵減煉金術 (Entropy Alchemy) ----
  app.post('/api/rpg/entropy-alchemy', async (c) => {
    const body = await c.req.json().catch(() => null);
    const staleCount = typeof body?.staleCount === 'number' ? Math.max(0, Math.floor(body.staleCount)) : 0;
    const action = body?.action === 'split_micro' ? 'split_micro' : 'transmute_dust';
    const dustReward = action === 'transmute_dust' ? Math.max(10, staleCount * 8) : Math.max(5, staleCount * 4);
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

  // ---- JunAiKey 代理分身派遣 (Agent Dispatch) ----
  app.post('/api/rpg/agent-dispatch', async (c) => {
    const body = await c.req.json().catch(() => null);
    const missionTitle = typeof body?.missionTitle === 'string' ? body.missionTitle.trim() : '';
    const targetAgent = typeof body?.targetAgent === 'string' ? body.targetAgent.trim() : 'OmniResearcher';
    if (!missionTitle) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Missing missionTitle' } }, 400);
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
        reportSummary: result.text || `已完成「${missionTitle}」初步情報彙整，建議拆分為 3 個行動步驟。`,
        xpReward: 35,
        timestamp: Date.now(),
      }),
      200
    );
  });

  // 查詢任務流程結果
  app.get('/api/junaikey/flow/:requestId', async (c) => {
    const requestId = c.req.param('requestId');
    const service = createJKService(c);
    const flow = await service.getTaskFlowAsync(requestId);
    if (!flow) {
      return c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Task flow not found' } }, 404);
    }
    return c.json({ ok: true, flow }, 200);
  });

  // ---- SaaS 方案與租戶帳號配額端點 ----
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

  app.get('/api/saas/plans', (c) => {
    c.header('Cache-Control', 'public, max-age=300');
    return c.json(Object.freeze({ ok: true, plans: SAAS_PLANS }), 200);
  });

  app.get('/api/saas/account', (c) => {
    const userId = c.get('userId');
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

  // ---- 前端錯誤日誌上報端點 (Cloudflare Workers Observability 結構化日誌) ----
  app.post('/api/logs/error', async (c) => {
    const raw = await c.req.json().catch(() => null);
    if (!validateErrorLogReport.Check(raw)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid error log payload' } },
        400
      );
    }
    const logId = `errlog-${Date.now()}`;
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

  // 全域未預期例外防護（不對外洩漏堆疊，完整記錄結構化 JSON）
  app.onError((err, c) => {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'unhandled_worker_exception',
        method: c.req.method,
        path: c.req.path,
        message: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack?.slice(0, 800) : undefined,
        timestamp: new Date().toISOString(),
      })
    );
    return c.json(
      { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      500
    );
  });

  return app;
}
