import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { supabaseAuthMiddleware, type AuthEnv, type AuthVariables } from './authMiddleware';
import { routeIncomingSync, type EntityType, EntityTypeSchema } from './domain/registry';
import { Type } from '@sinclair/typebox';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { SyncService, type SyncStorage } from './syncService';
import { createRateLimitMiddleware } from './rateLimitMiddleware';
import { syncLogger } from './middleware/syncLogger';
import { idempotencyMiddleware } from './middleware/idempotency';
import { createGennieRouter } from './routes/gennie';
import { createJunAiKeyRouter } from './routes/junaikey';
import { createRpgAlchemyRouter } from './routes/rpgAlchemy';
import { createSaasRouter } from './routes/saas';
import { createTelemetryRouter } from './routes/telemetry';
import { createWorkersSupabaseClient, clampLimit } from './services/supabase';
import { AiService } from './aiService';
import { SemanticSearchRequestSchema } from './shared/contracts/apiContracts';

export interface Env extends AuthEnv {
  readonly REGION: string;
  readonly NODE_ID: string;
  readonly ALLOWED_ORIGINS?: string;
  readonly AI?: Ai;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
  readonly RATE_LIMITER?: DurableObjectNamespace;
}

const entityTypeChecker = TypeCompiler.Compile(EntityTypeSchema);

const SearchRequestSchema = Type.Object({
  embedding: Type.Array(Type.Number(), { minItems: 768, maxItems: 768 }),
  entityType: Type.Optional(EntityTypeSchema),
  threshold: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
  count: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
});
const searchRequestChecker = TypeCompiler.Compile(SearchRequestSchema);
const semanticSearchRequestChecker = TypeCompiler.Compile(SemanticSearchRequestSchema);

const NullableString = (maxLength: number) => Type.Optional(Type.Union([Type.String({ maxLength }), Type.Null()]));

const rpgValidators = {
  xp: TypeCompiler.Compile(Type.Object({
    amount: Type.Integer({ minimum: 1, maximum: 10000 }),
    reason: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
  })),
  taskCreate: TypeCompiler.Compile(Type.Object({
    title: Type.String({ minLength: 1, maxLength: 200 }),
    description: NullableString(2000),
    xpReward: Type.Optional(Type.Integer({ minimum: 0, maximum: 1000 })),
    dueAt: NullableString(64),
    commitmentId: NullableString(128),
  })),
  taskPatch: TypeCompiler.Compile(Type.Object({
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
    status: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    completed: Type.Optional(Type.Boolean()),
  })),
  habitCreate: TypeCompiler.Compile(Type.Object({
    name: Type.String({ minLength: 1, maxLength: 200 }),
    frequency: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
  })),
  diaryCreate: TypeCompiler.Compile(Type.Object({
    content: Type.String({ minLength: 1, maxLength: 5000 }),
    mood: NullableString(64),
  })),
  memoryCreate: TypeCompiler.Compile(Type.Object({
    title: Type.String({ minLength: 1, maxLength: 200 }),
    content: Type.String({ minLength: 1, maxLength: 5000 }),
    tags: Type.Optional(Type.Union([Type.Array(Type.String({ maxLength: 64 }), { maxItems: 32 }), Type.Null()])),
  })),
  achievementCreate: TypeCompiler.Compile(Type.Object({
    code: Type.String({ minLength: 1, maxLength: 128 }),
  })),
  itemCreate: TypeCompiler.Compile(Type.Object({
    itemCode: Type.String({ minLength: 1, maxLength: 128 }),
    quantity: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000 })),
  })),
  cardCreate: TypeCompiler.Compile(Type.Object({
    cardCode: Type.String({ minLength: 1, maxLength: 128 }),
    level: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  })),
  fragmentCreate: TypeCompiler.Compile(Type.Object({
    fragmentType: Type.String({ minLength: 1, maxLength: 64 }),
    element: NullableString(64),
    amount: Type.Optional(Type.Integer({ minimum: 1, maximum: 1000 })),
  })),
  skillCreate: TypeCompiler.Compile(Type.Object({
    skillCode: Type.String({ minLength: 1, maxLength: 128 }),
    xp: Type.Optional(Type.Integer({ minimum: 0, maximum: 1000 })),
    maxLevel: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  })),
  buildingCreate: TypeCompiler.Compile(Type.Object({
    buildingCode: Type.String({ minLength: 1, maxLength: 128 }),
    status: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
  })),
  badgeCreate: TypeCompiler.Compile(Type.Object({
    badgeCode: Type.String({ minLength: 1, maxLength: 128 }),
  })),
  titleCreate: TypeCompiler.Compile(Type.Object({
    titleCode: Type.String({ minLength: 1, maxLength: 128 }),
    equip: Type.Optional(Type.Boolean()),
  })),
  milestoneCreate: TypeCompiler.Compile(Type.Object({
    milestoneCode: Type.String({ minLength: 1, maxLength: 128 }),
    completed: Type.Optional(Type.Boolean()),
  })),
  commitmentCreate: TypeCompiler.Compile(Type.Object({
    id: Type.Optional(Type.String({ minLength: 1, maxLength: 128 })),
    complete: Type.Optional(Type.Boolean()),
    title: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
    description: NullableString(2000),
    dueAt: NullableString(64),
    type: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    witnessName: NullableString(128),
    witnessEmail: NullableString(254),
  })),
  communityShare: TypeCompiler.Compile(Type.Object({
    commitmentId: NullableString(128),
    title: Type.String({ minLength: 1, maxLength: 200 }),
    type: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    witnessName: NullableString(128),
  })),
  worldviewCreate: TypeCompiler.Compile(Type.Object({
    code: Type.String({ minLength: 1, maxLength: 64 }),
    name: Type.String({ minLength: 1, maxLength: 128 }),
    vocab: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  })),
  characterWorldview: TypeCompiler.Compile(Type.Object({
    code: Type.String({ minLength: 1, maxLength: 64 }),
  })),
  gennieRealize: TypeCompiler.Compile(Type.Object({
    insight: Type.String({ minLength: 1, maxLength: 2000 }),
  })),
};

function dbError(c: any, context: string, error: { message?: string } | null) {
  console.error(JSON.stringify({ level: 'error', event: 'rpg_db_error', context, detail: error?.message ?? 'unknown' }));
  return c.json({ ok: false, error: { code: 'INTERNAL_ERROR', message: 'Database operation failed' } }, 500);
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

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
        const raw =
          c.env.ALLOWED_ORIGINS ??
          'https://esggo.co,https://dingjun1028.github.io,http://localhost:5173';
        const allowList = raw.split(',').map((s: string) => s.trim());
        return allowList.includes(origin) ? origin : null;
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key'],
      maxAge: 86400,
    })
  );

  // 1. 防止超大惡意 Payload（硬上限 128 KB）
  app.use('/api/*', async (c, next) => {
    const rawContentLength = c.req.header('Content-Length');
    if (rawContentLength !== undefined) {
      const contentLength = Number(rawContentLength);
      if (!Number.isFinite(contentLength) || contentLength < 0) {
        return c.json(
          { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid Content-Length header' } },
          400
        );
      }
      if (contentLength > 128 * 1024) {
        return c.json(
          { ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload exceeds 128KB limit' } },
          413
        );
      }
    }
    await next();
  });

  // 2. 保護所有 /api/sync 與 /api/search 端點（OPTIONS 預檢請求不會進入此處）
  //    注意：idempotencyMiddleware 必須位於 supabaseAuthMiddleware 之後，防止未認證請求重放快取
  app.use('/api/sync*', supabaseAuthMiddleware);
  app.use('/api/sync*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'sync',
  }));
  app.use('/api/sync', idempotencyMiddleware());
  app.use('/api/search*', supabaseAuthMiddleware);
  app.use('/api/search*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 30,
    bucketPrefix: 'search',
  }));

  // 3. Cloudflare Workers AI 推理：嚴格限制每分鐘最多 10 次
  const gennieRateLimit = createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 10,
    bucketPrefix: 'gennie-ai',
  });
  app.use('/api/junaikey*', supabaseAuthMiddleware);
  app.use('/api/junaikey*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 30,
    bucketPrefix: 'junaikey',
  }));
  app.use('/api/junaikey/flow', gennieRateLimit);
  app.use('/api/junaikey/modules/*', gennieRateLimit);

  app.use('/api/gennie*', supabaseAuthMiddleware);
  app.use('/api/sprite*', supabaseAuthMiddleware);
  app.use('/api/rpg*', supabaseAuthMiddleware);
  app.use('/api/rpg*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'rpg',
  }));
  app.use('/api/rpg/*', idempotencyMiddleware());
  app.use('/api/rpg/agent-dispatch', gennieRateLimit);
  app.use('/api/logs*', supabaseAuthMiddleware);
  app.use('/api/logs*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 30,
    bucketPrefix: 'error-logs',
  }));
  app.use('/api/saas/plans', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 120,
    bucketPrefix: 'saas-plans',
  }));
  app.use('/api/saas/account', supabaseAuthMiddleware);
  app.use('/api/saas/account', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 60,
    bucketPrefix: 'saas-account',
  }));
  app.use('/api/saas/admin*', supabaseAuthMiddleware);
  app.use('/api/saas/admin*', createRateLimitMiddleware({
    windowMs: 60_000,
    maxRequests: 30,
    bucketPrefix: 'saas-admin',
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

    let autoEmbedding: readonly number[] | undefined;
    if (routed.value.entityType === 'second_brain' && c.env.AI) {
      try {
        const ai = new AiService({ ai: c.env.AI });
        const meta = routed.value.meta as { content?: string };
        const textForEmbed = String(meta?.content ?? '').trim().slice(0, 1500);
        if (ai.isAvailable && textForEmbed) {
          const embRes = await Promise.race([
            ai.generateEmbedding(textForEmbed),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
          ]);
          if (
            embRes &&
            embRes.model !== 'none' &&
            embRes.embedding.length === 768 &&
            embRes.embedding.every((n) => Number.isFinite(n)) &&
            embRes.embedding.some((n) => n !== 0)
          ) {
            autoEmbedding = embRes.embedding;
          }
        }
      } catch {
        // non-blocking auto-embed fallback
      }
    }

    const storage = storageFactory(c.env);
    const service = new SyncService(storage);
    const saved = await service.upsertValidated(
      routed.value.entityType,
      routed.value,
      autoEmbedding,
      c.get('userId')
    );

    return saved.match(
      (record) => c.json({ ok: true, id: record.id, entityType: record.entityType }, 202),
      (error) => c.json({ ok: false, error }, error.code === 'CONFLICT' ? 409 : 502)
    );
  });

  // ---- RPG 角色養成系統 API ----
  function rpgClient(c: any) {
    if (!c.env.SUPABASE_URL || !c.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing Supabase service role configuration');
    }
    return createWorkersSupabaseClient(c.env.SUPABASE_URL, c.env.SUPABASE_SERVICE_ROLE_KEY);
  }

  // 角色資料（取得或建立）
  app.get('/api/rpg/character', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (error) return dbError(c, 'get_character', error);
    let character = data;
    if (!character) {
      const { data: created, error: cErr } = await sb.from('rpg_characters').insert({ user_id: userId, worldview: 'omnikey-origin' }).select().single();
      if (cErr) return dbError(c, 'create_character', cErr);
      character = created;
    }
    // 確保預設世界觀列存在
    const { error: wvErr } = await sb.from('rpg_worldviews').upsert({
      user_id: userId,
      code: 'omnikey-origin',
      name: '萬能元鑰・始源',
      vocab: {},
    }, { onConflict: 'user_id,code' });
    if (wvErr) return dbError(c, 'upsert_default_worldview', wvErr);
    return c.json({ ok: true, character }, 200);
  });

  // 增加 XP
  app.post('/api/rpg/xp', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.xp.Check(body)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid XP payload' } }, 400);
    }
    const amount = body.amount;
    const reason = (body.reason ?? 'manual').trim() || 'manual';
    const sb = makeRpgClient(c);
    const { error: evErr } = await sb.from('rpg_xp_events').insert({ user_id: userId, amount, reason });
    if (evErr) return dbError(c, 'insert_xp_event', evErr);
    const { data: ch, error: chErr } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (chErr) return dbError(c, 'select_character_xp', chErr);
    if (!ch) {
      const { error: insErr } = await sb.from('rpg_characters').insert({ user_id: userId, xp: amount, level: Math.max(1, Math.floor(amount / 100) + 1) });
      if (insErr) return dbError(c, 'insert_character_xp', insErr);
    } else {
      const newXp = Number(ch.xp) + amount;
      const newLevel = Math.max(1, Math.floor(newXp / 100) + 1);
      const { error: updErr } = await sb.from('rpg_characters').update({ xp: newXp, level: newLevel, updated_at: new Date().toISOString() }).eq('user_id', userId);
      if (updErr) return dbError(c, 'update_character_xp', updErr);
    }
    return c.json({ ok: true }, 200);
  });

  // 每日簽到
  app.post('/api/rpg/checkin', async (c) => {
    const userId = c.get('userId');
    const today = new Date().toISOString().slice(0, 10);
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_daily_checkins').select('*').eq('user_id', userId).eq('checkin_date', today).maybeSingle();
    if (exErr) return dbError(c, 'select_checkin', exErr);
    if (existing) return c.json({ ok: true, alreadyCheckedIn: true }, 200);
    // streak
    const { data: last, error: lastErr } = await sb.from('rpg_daily_checkins').select('checkin_date,streak').eq('user_id', userId).order('checkin_date', { ascending: false }).limit(1).maybeSingle();
    if (lastErr) return dbError(c, 'select_last_checkin', lastErr);
    let streak = 1;
    if (last) {
      const prev = new Date(last.checkin_date);
      const diff = (new Date(today).getTime() - prev.getTime()) / 86400000;
      if (diff === 1) streak = (last.streak ?? 0) + 1;
    }
    const { error: insCheckinErr } = await sb.from('rpg_daily_checkins').insert({ user_id: userId, checkin_date: today, streak });
    if (insCheckinErr) return dbError(c, 'insert_checkin', insCheckinErr);
    // 獎勵 XP
    const reward = 20 + streak * 5;
    await grantCharacterXp(sb, userId, reward, 'daily_checkin', 0);
    return c.json({ ok: true, streak, reward }, 200);
  });

  async function grantCharacterXp(sb: any, userId: string, amount: number, reason: string, gennieAmount = 0) {
    if (amount > 0) {
      const { error: evErr } = await sb.from('rpg_xp_events').insert({ user_id: userId, amount, reason });
      if (evErr) throw new Error(`xp_event insert failed: ${evErr.message}`);
    }
    const { data: ch, error: chErr } = await sb.from('rpg_characters').select('*').eq('user_id', userId).maybeSingle();
    if (chErr) throw new Error(`character select failed: ${chErr.message}`);
    if (!ch) {
      const xp = Math.max(0, amount);
      const gennieXp = Math.max(0, gennieAmount);
      const { error: insErr } = await sb.from('rpg_characters').insert({
        user_id: userId,
        xp,
        level: Math.max(1, Math.floor(xp / 100) + 1),
        gennie_xp: gennieXp,
        gennie_level: Math.max(1, Math.floor(gennieXp / 100) + 1),
        worldview: 'omnikey-origin',
      });
      if (insErr) throw new Error(`character insert failed: ${insErr.message}`);
    } else {
      const newXp = Number(ch.xp ?? 0) + amount;
      const newLevel = Math.max(1, Math.floor(newXp / 100) + 1);
      const newGennieXp = Number(ch.gennie_xp ?? ch.sprite_xp ?? 0) + gennieAmount;
      const newGennieLevel = Math.max(1, Math.floor(newGennieXp / 100) + 1);
      const { error: updErr } = await sb.from('rpg_characters').update({
        xp: newXp,
        level: newLevel,
        gennie_xp: newGennieXp,
        gennie_level: newGennieLevel,
        updated_at: new Date().toISOString(),
      }).eq('user_id', userId);
      if (updErr) throw new Error(`character update failed: ${updErr.message}`);
    }
  }

  // 任務 CRUD
  app.get('/api/rpg/tasks', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(200);
    if (error) return dbError(c, 'get_tasks', error);
    return c.json({ ok: true, tasks: data ?? [] }, 200);
  });
  app.post('/api/rpg/tasks', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.taskCreate.Check(body) || !body.title.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid task payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_tasks').insert({
      user_id: userId,
      title: body.title.trim(),
      description: body.description ?? null,
      xp_reward: body.xpReward ?? 10,
      due_at: body.dueAt ?? null,
      commitment_id: body.commitmentId ?? null,
    }).select().single();
    if (error) return dbError(c, 'create_task', error);
    return c.json({ ok: true, task: data }, 200);
  });
  app.patch('/api/rpg/tasks/:id', async (c) => {
    const userId = c.get('userId');
    const id = c.req.param('id');
    if (!id || id.length > 128) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid task id' } }, 400);
    }
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.taskPatch.Check(body)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid task update payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) {
      const trimmed = body.title.trim();
      if (!trimmed) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title cannot be empty' } }, 400);
      updates.title = trimmed;
    }
    if (body.status !== undefined) updates.status = body.status;
    if (body.completed === true) { updates.status = 'done'; updates.completed_at = new Date().toISOString(); }
    const { data, error } = await sb.from('rpg_tasks').update(updates).eq('id', id).eq('user_id', userId).select().maybeSingle();
    if (error) return dbError(c, 'patch_task', error);
    if (body.completed === true && data) {
      await grantCharacterXp(sb, userId, Number(data.xp_reward ?? 10), 'task_complete', 5);
    }
    return c.json({ ok: true, task: data }, 200);
  });

  // 習慣
  app.get('/api/rpg/habits', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_habits').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100);
    if (error) return dbError(c, 'get_habits', error);
    return c.json({ ok: true, habits: data ?? [] }, 200);
  });
  app.post('/api/rpg/habits', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.habitCreate.Check(body) || !body.name.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid habit payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_habits').insert({
      user_id: userId,
      name: body.name.trim(),
      frequency: body.frequency ?? 'daily',
    }).select().single();
    if (error) return dbError(c, 'create_habit', error);
    return c.json({ ok: true, habit: data }, 200);
  });
  app.post('/api/rpg/habits/:id/checkin', async (c) => {
    const userId = c.get('userId');
    const id = c.req.param('id');
    if (!id || id.length > 128) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid habit id' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data: h, error: hErr } = await sb.from('rpg_habits').select('id,streak').eq('id', id).eq('user_id', userId).maybeSingle();
    if (hErr) return dbError(c, 'select_habit', hErr);
    if (!h) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Habit not found' } }, 404);
    const { error: logErr } = await sb.from('rpg_habit_logs').insert({ habit_id: id, user_id: userId });
    if (logErr) return dbError(c, 'insert_habit_log', logErr);
    const newStreak = (h.streak ?? 0) + 1;
    const { error: updErr } = await sb.from('rpg_habits').update({ streak: newStreak, last_checkin: new Date().toISOString() }).eq('id', id).eq('user_id', userId);
    if (updErr) return dbError(c, 'update_habit_streak', updErr);
    await grantCharacterXp(sb, userId, 15, 'habit_checkin', 5);
    return c.json({ ok: true, streak: newStreak }, 200);
  });

  // 日記
  app.get('/api/rpg/diary', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_diary').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
    if (error) return dbError(c, 'get_diary', error);
    return c.json({ ok: true, entries: data ?? [] }, 200);
  });
  app.post('/api/rpg/diary', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.diaryCreate.Check(body) || !body.content.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid diary payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_diary').insert({
      user_id: userId,
      content: body.content.trim(),
      mood: body.mood ?? null,
    }).select().single();
    if (error) return dbError(c, 'create_diary', error);
    return c.json({ ok: true, entry: data }, 200);
  });

  // 回憶
  app.get('/api/rpg/memories', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_memories').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(200);
    if (error) return dbError(c, 'get_memories', error);
    return c.json({ ok: true, memories: data ?? [] }, 200);
  });
  app.post('/api/rpg/memories', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.memoryCreate.Check(body) || !body.title.trim() || !body.content.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid memory payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_memories').insert({
      user_id: userId,
      title: body.title.trim(),
      content: body.content.trim(),
      tags: body.tags ?? null,
    }).select().single();
    if (error) return dbError(c, 'create_memory', error);
    return c.json({ ok: true, memory: data }, 200);
  });

  // 成就
  app.get('/api/rpg/achievements', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_achievements').select('*').eq('user_id', userId).limit(200);
    if (error) return dbError(c, 'get_achievements', error);
    return c.json({ ok: true, achievements: data ?? [] }, 200);
  });
  app.post('/api/rpg/achievements', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.achievementCreate.Check(body) || !body.code.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid achievement payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_achievements').upsert({ user_id: userId, code: body.code.trim() }, { onConflict: 'user_id,code' }).select().single();
    if (error) return dbError(c, 'upsert_achievement', error);
    return c.json({ ok: true, achievement: data }, 200);
  });

  // 物品
  app.get('/api/rpg/items', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_items').select('*').eq('user_id', userId).limit(200);
    if (error) return dbError(c, 'get_items', error);
    return c.json({ ok: true, items: data ?? [] }, 200);
  });
  app.post('/api/rpg/items', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.itemCreate.Check(body) || !body.itemCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid item payload' } }, 400);
    }
    const item_code = body.itemCode.trim();
    const quantity = body.quantity ?? 1;
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_items').select('*').eq('user_id', userId).eq('item_code', item_code).maybeSingle();
    if (exErr) return dbError(c, 'select_item', exErr);
    if (existing) {
      const { data, error: updErr } = await sb.from('rpg_items').update({ quantity: existing.quantity + quantity }).eq('id', existing.id).eq('user_id', userId).select().single();
      if (updErr) return dbError(c, 'update_item', updErr);
      return c.json({ ok: true, item: data }, 200);
    }
    const { data, error } = await sb.from('rpg_items').insert({ user_id: userId, item_code, quantity }).select().single();
    if (error) return dbError(c, 'insert_item', error);
    return c.json({ ok: true, item: data }, 200);
  });

  // 卡牌收集
  app.get('/api/rpg/cards', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_cards').select('*').eq('user_id', userId).limit(200);
    if (error) return dbError(c, 'get_cards', error);
    return c.json({ ok: true, cards: data ?? [] }, 200);
  });
  app.post('/api/rpg/cards', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.cardCreate.Check(body) || !body.cardCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid card payload' } }, 400);
    }
    const card_code = body.cardCode.trim();
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_cards').select('*').eq('user_id', userId).eq('card_code', card_code).maybeSingle();
    if (exErr) return dbError(c, 'select_card', exErr);
    if (existing) {
      const { data, error: updErr } = await sb.from('rpg_cards').update({ count: existing.count + 1, level: body.level ?? existing.level }).eq('id', existing.id).eq('user_id', userId).select().single();
      if (updErr) return dbError(c, 'update_card', updErr);
      return c.json({ ok: true, card: data }, 200);
    }
    const { data, error } = await sb.from('rpg_cards').insert({ user_id: userId, card_code, level: body.level ?? 1, count: 1 }).select().single();
    if (error) return dbError(c, 'insert_card', error);
    return c.json({ ok: true, card: data }, 200);
  });

  // 碎片（萬能精靈碎片 / 12大元素知識碎片）
  app.get('/api/rpg/fragments', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_fragments').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_fragments', error);
    return c.json({ ok: true, fragments: data ?? [] }, 200);
  });
  app.post('/api/rpg/fragments', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.fragmentCreate.Check(body) || !body.fragmentType.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid fragment payload' } }, 400);
    }
    const fragment_type = body.fragmentType.trim();
    const element = body.element ?? null;
    const amount = body.amount ?? 1;
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_fragments').select('*').eq('user_id', userId).eq('fragment_type', fragment_type).eq('element', element).maybeSingle();
    if (exErr) return dbError(c, 'select_fragment', exErr);
    if (existing) {
      const { data, error: updErr } = await sb.from('rpg_fragments').update({ count: existing.count + amount }).eq('id', existing.id).eq('user_id', userId).select().single();
      if (updErr) return dbError(c, 'update_fragment', updErr);
      return c.json({ ok: true, fragment: data }, 200);
    }
    const { data, error } = await sb.from('rpg_fragments').insert({ user_id: userId, fragment_type, element, count: amount }).select().single();
    if (error) return dbError(c, 'insert_fragment', error);
    return c.json({ ok: true, fragment: data }, 200);
  });

  // 技能（知識技能卡升級）
  app.get('/api/rpg/skills', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_skills').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_skills', error);
    return c.json({ ok: true, skills: data ?? [] }, 200);
  });
  app.post('/api/rpg/skills', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.skillCreate.Check(body) || !body.skillCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid skill payload' } }, 400);
    }
    const skill_code = body.skillCode.trim();
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_skills').select('*').eq('user_id', userId).eq('skill_code', skill_code).maybeSingle();
    if (exErr) return dbError(c, 'select_skill', exErr);
    if (existing) {
      const newXp = existing.xp + (body.xp ?? 10);
      const newLevel = Math.min(existing.max_level, Math.floor(newXp / 50) + 1);
      const { data, error: updErr } = await sb.from('rpg_skills').update({ xp: newXp, level: newLevel, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('user_id', userId).select().single();
      if (updErr) return dbError(c, 'update_skill', updErr);
      return c.json({ ok: true, skill: data }, 200);
    }
    const { data, error } = await sb.from('rpg_skills').insert({ user_id: userId, skill_code, level: 1, xp: body.xp ?? 0, max_level: body.maxLevel ?? 10 }).select().single();
    if (error) return dbError(c, 'insert_skill', error);
    return c.json({ ok: true, skill: data }, 200);
  });

  // 建設
  app.get('/api/rpg/buildings', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_buildings').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_buildings', error);
    return c.json({ ok: true, buildings: data ?? [] }, 200);
  });
  app.post('/api/rpg/buildings', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.buildingCreate.Check(body) || !body.buildingCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid building payload' } }, 400);
    }
    const building_code = body.buildingCode.trim();
    const sb = makeRpgClient(c);
    const { data: existing, error: exErr } = await sb.from('rpg_buildings').select('*').eq('user_id', userId).eq('building_code', building_code).maybeSingle();
    if (exErr) return dbError(c, 'select_building', exErr);
    if (existing) {
      const { data, error: updErr } = await sb.from('rpg_buildings').update({ level: (existing.level ?? 1) + 1, status: body.status ?? existing.status, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('user_id', userId).select().single();
      if (updErr) return dbError(c, 'update_building', updErr);
      return c.json({ ok: true, building: data }, 200);
    }
    const { data, error } = await sb.from('rpg_buildings').insert({ user_id: userId, building_code, level: 1, status: body.status ?? 'planned' }).select().single();
    if (error) return dbError(c, 'insert_building', error);
    return c.json({ ok: true, building: data }, 200);
  });

  // 徽章
  app.get('/api/rpg/badges', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_badges').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_badges', error);
    return c.json({ ok: true, badges: data ?? [] }, 200);
  });
  app.post('/api/rpg/badges', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.badgeCreate.Check(body) || !body.badgeCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid badge payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_badges').upsert({ user_id: userId, badge_code: body.badgeCode.trim() }, { onConflict: 'user_id,badge_code' }).select().single();
    if (error) return dbError(c, 'upsert_badge', error);
    return c.json({ ok: true, badge: data }, 200);
  });

  // 稱號
  app.get('/api/rpg/titles', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_titles').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_titles', error);
    return c.json({ ok: true, titles: data ?? [] }, 200);
  });
  app.post('/api/rpg/titles', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.titleCreate.Check(body) || !body.titleCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid title payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    if (body.equip) {
      const { error: eqErr } = await sb.from('rpg_titles').update({ equipped: false }).eq('user_id', userId).eq('equipped', true);
      if (eqErr) return dbError(c, 'unequip_titles', eqErr);
    }
    const { data, error } = await sb.from('rpg_titles').upsert({ user_id: userId, title_code: body.titleCode.trim(), equipped: body.equip ?? false }, { onConflict: 'user_id,title_code' }).select().single();
    if (error) return dbError(c, 'upsert_title', error);
    return c.json({ ok: true, title: data }, 200);
  });

  // 里程碑
  app.get('/api/rpg/milestones', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_milestones').select('*').eq('user_id', userId).limit(100);
    if (error) return dbError(c, 'get_milestones', error);
    return c.json({ ok: true, milestones: data ?? [] }, 200);
  });
  app.post('/api/rpg/milestones', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.milestoneCreate.Check(body) || !body.milestoneCode.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid milestone payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const completed = body.completed === true;
    const { data, error } = await sb.from('rpg_milestones').upsert({
      user_id: userId,
      milestone_code: body.milestoneCode.trim(),
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    }, { onConflict: 'user_id,milestone_code' }).select().single();
    if (error) return dbError(c, 'upsert_milestone', error);
    return c.json({ ok: true, milestone: data }, 200);
  });

  // 承諾系統
  app.get('/api/rpg/commitments', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_commitments').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100);
    if (error) return dbError(c, 'get_commitments', error);
    return c.json({ ok: true, commitments: data ?? [] }, 200);
  });
  app.post('/api/rpg/commitments', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.commitmentCreate.Check(body)) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid commitment payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    if (body.id && body.complete) {
      const { data, error } = await sb.from('rpg_commitments').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', body.id).eq('user_id', userId).select().maybeSingle();
      if (error) return dbError(c, 'complete_commitment', error);
      if (data) await grantCharacterXp(sb, userId, 100, 'commitment_complete', 25);
      return c.json({ ok: true, commitment: data }, 200);
    }
    const title = body.title?.trim() ?? '';
    if (!title) return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'title required' } }, 400);
    const { data, error } = await sb.from('rpg_commitments').insert({
      user_id: userId,
      title,
      description: body.description ?? null,
      due_at: body.dueAt ?? null,
      type: body.type ?? 'personal',
      witness_name: body.witnessName ?? null,
      witness_email: body.witnessEmail ?? null,
    }).select().single();
    if (error) return dbError(c, 'create_commitment', error);
    return c.json({ ok: true, commitment: data }, 200);
  });

  // 社群公開（見證型承諾分享）
  app.get('/api/rpg/community', async (c) => {
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_community_posts').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) return dbError(c, 'get_community', error);
    return c.json({ ok: true, posts: data ?? [] }, 200);
  });
  app.post('/api/rpg/community/share', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.communityShare.Check(body) || !body.title.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid community share payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_community_posts').insert({
      user_id: userId,
      commitment_id: body.commitmentId ?? null,
      title: body.title.trim(),
      type: body.type ?? 'public',
      witness_name: body.witnessName ?? null,
    }).select().single();
    if (error) return dbError(c, 'create_community_post', error);
    return c.json({ ok: true, post: data }, 200);
  });

  // 世界觀（使用者自訂）
  app.get('/api/rpg/worldviews', async (c) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_worldviews').select('*').eq('user_id', userId).limit(50);
    if (error) return dbError(c, 'get_worldviews', error);
    return c.json({ ok: true, worldviews: data ?? [] }, 200);
  });
  app.post('/api/rpg/worldviews', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.worldviewCreate.Check(body) || !body.code.trim() || !body.name.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid worldview payload' } }, 400);
    }
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_worldviews').upsert({ user_id: userId, code: body.code.trim(), name: body.name.trim(), vocab: body.vocab ?? {} }, { onConflict: 'user_id,code' }).select().single();
    if (error) return dbError(c, 'upsert_worldview', error);
    return c.json({ ok: true, worldview: data }, 200);
  });
  app.post('/api/rpg/character/worldview', async (c) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.characterWorldview.Check(body) || !body.code.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid character worldview payload' } }, 400);
    }
    const code = body.code.trim();
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_characters').update({ worldview: code, updated_at: new Date().toISOString() }).eq('user_id', userId).select().maybeSingle();
    if (error) return dbError(c, 'update_character_worldview', error);
    if (!data) {
      const { data: created, error: cErr } = await sb.from('rpg_characters').insert({ user_id: userId, worldview: code }).select().single();
      if (cErr) return dbError(c, 'insert_character_worldview', cErr);
      return c.json({ ok: true, character: created }, 200);
    }
    return c.json({ ok: true, character: data }, 200);
  });

  // 萬能精靈 (OmniGennie) 體悟 → 世界觀演進
  const handleGetGennieInsights = async (c: any) => {
    const userId = c.get('userId');
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('rpg_gennie_insights').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100);
    if (error) return dbError(c, 'get_gennie_insights', error);
    return c.json({ ok: true, insights: data ?? [] }, 200);
  };
  const handlePostGennieRealize = async (c: any) => {
    const userId = c.get('userId');
    const body = await c.req.json().catch(() => null);
    if (!rpgValidators.gennieRealize.Check(body) || !body.insight.trim()) {
      return c.json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid insight payload' } }, 400);
    }
    const insight = body.insight.trim();
    const sb = makeRpgClient(c);
    const { error: insErr } = await sb.from('rpg_gennie_insights').insert({ user_id: userId, insight });
    if (insErr) return dbError(c, 'insert_gennie_insight', insErr);
    // 更新目前世界觀的體悟紀錄
    const { data: ch, error: chErr } = await sb.from('rpg_characters').select('worldview').eq('user_id', userId).maybeSingle();
    if (chErr) return dbError(c, 'select_character_worldview', chErr);
    const code = ch?.worldview ?? 'omnikey-origin';
    const { data: wv, error: wvErr } = await sb.from('rpg_worldviews').select('*').eq('user_id', userId).eq('code', code).maybeSingle();
    if (wvErr) return dbError(c, 'select_worldview', wvErr);
    const vocab = (wv?.vocab && typeof wv.vocab === 'object') ? wv.vocab : {};
    const realizations = Array.isArray(vocab.realizations) ? vocab.realizations : [];
    realizations.push(insight);
    vocab.realizations = realizations;
    const { error: upWvErr } = await sb.from('rpg_worldviews').upsert({ user_id: userId, code, name: wv?.name ?? '萬能元鑰・始源', vocab }, { onConflict: 'user_id,code' });
    if (upWvErr) return dbError(c, 'upsert_worldview_realization', upWvErr);
    await grantCharacterXp(sb, userId, 20, 'gennie_realization', 30);
    return c.json({ ok: true, insight }, 200);
  };
  app.get('/api/rpg/gennie/insights', handleGetGennieInsights);
  app.post('/api/rpg/gennie/realize', handlePostGennieRealize);
  app.get('/api/rpg/sprite/insights', handleGetGennieInsights);
  app.post('/api/rpg/sprite/realize', handlePostGennieRealize);

  // 維度檔案庫目錄（collections_catalog）
  app.get('/api/rpg/catalog', async (c) => {
    const theme = (c.req.query('theme') ?? 'omni_origin_default').slice(0, 64);
    const sb = makeRpgClient(c);
    const { data, error } = await sb.from('collections_catalog').select('*').eq('theme_id', theme).limit(200);
    if (error) return dbError(c, 'get_catalog', error);
    return c.json({ ok: true, items: data ?? [] }, 200);
  });

  // 全量資料匯出（資料可攜性）支援 format=json|md|csv
  app.get('/api/sync/export', async (c) => {
    const format = (c.req.query('format') ?? 'json').toLowerCase();
    if (!['json', 'md', 'csv'].includes(format)) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Unsupported export format' } },
        400
      );
    }
    const service = new SyncService(storageFactory(c.env));
    const allTypes: EntityType[] = [
      'quest_dispatch', 'economy_pulse', 'citadel_layout', 'omnicard_tcg',
      'karma_truth_log', 'second_brain', 'rune_gennie_signal', 'entropy_evolution',
    ];
    const entries = await Promise.all(
      allTypes.map(async (type) => [type, await service.queryByType(type)] as const)
    );
    const result: Record<string, unknown> = {};
    for (const [type, r] of entries) {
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
          rows.push(`${escapeCsvCell(type)},${escapeCsvCell(String(item.id))}`);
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

    const rawLimit = c.req.query('limit');
    const rawCursor = c.req.query('cursor');
    const limit = rawLimit !== undefined ? clampLimit(rawLimit, 500, 1000) : undefined;
    const cursorNum = rawCursor !== undefined ? Number(rawCursor) : undefined;
    const cursorTimestamp = cursorNum !== undefined && Number.isFinite(cursorNum) ? cursorNum : undefined;

    const service = new SyncService(storageFactory(c.env));
    const listRes = await service.queryByType(
      entityType as EntityType,
      limit !== undefined || cursorTimestamp !== undefined ? { limit, cursorTimestamp } : undefined
    );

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
    if (!searchRequestChecker.Check(body) || body.embedding.some((n) => !Number.isFinite(n))) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid search payload (768 finite numbers required)' } },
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

    const searchRes = await storage.searchByEmbedding(body.embedding, {
      entityType: body.entityType,
      threshold: body.threshold,
      count: body.count,
    });

    return searchRes.match(
      (results) => c.json({ ok: true, count: results.length, results }, 200),
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // 文字語意檢索（Workers AI @cf/baai/bge-base-en-v1.5 + pgvector）
  app.post('/api/search/semantic', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!semanticSearchRequestChecker.Check(body) || !body.query.trim()) {
      return c.json(
        { ok: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid semantic search payload (non-empty query required)' } },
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

    const ai = new AiService({ ai: c.env.AI });
    if (!ai.isAvailable) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Cloudflare Workers AI binding is unavailable' } },
        503
      );
    }

    const trimmedQuery = body.query.trim();
    const embRes = await ai.generateEmbedding(trimmedQuery);
    if (
      embRes.model === 'none' ||
      embRes.embedding.length !== 768 ||
      embRes.embedding.some((n) => !Number.isFinite(n)) ||
      embRes.embedding.every((n) => n === 0)
    ) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Failed to generate query embedding' } },
        503
      );
    }

    const searchRes = await storage.searchByEmbedding(embRes.embedding, {
      entityType: body.entityType,
      threshold: body.threshold,
      count: body.count,
    });

    return searchRes.match(
      (results) =>
        c.json(
          { ok: true, query: trimmedQuery, model: embRes.model, count: results.length, results },
          200
        ),
      (error) => c.json({ ok: false, error }, 500)
    );
  });

  // 補齊既有 second_brain 筆記 768 維向量索引（On-demand Backfill）
  app.post('/api/search/backfill', async (c) => {
    const storage = storageFactory(c.env);
    if (!storage.updateEmbedding) {
      return c.json(
        { ok: false, error: { code: 'INTERNAL_ERROR', message: 'Embedding update not available' } },
        501
      );
    }

    const ai = new AiService({ ai: c.env.AI });
    if (!ai.isAvailable) {
      return c.json(
        { ok: false, error: { code: 'AI_UNAVAILABLE', message: 'Cloudflare Workers AI binding is unavailable' } },
        503
      );
    }

    const listed = await storage.listByType('second_brain', { limit: 20 });
    if (listed.isErr()) {
      return c.json({ ok: false, error: listed.error }, 500);
    }

    let updated = 0;
    let model = '@cf/baai/bge-base-en-v1.5';
    for (const rec of listed.value) {
      const meta = rec.meta as { content?: string; tags?: readonly string[] };
      const text = `${meta.content ?? ''} ${Array.isArray(meta.tags) ? meta.tags.join(' ') : ''}`.trim();
      if (!text) continue;
      const embRes = await ai.generateEmbedding(text);
      model = embRes.model;
      if (
        embRes.model !== 'none' &&
        embRes.embedding.length === 768 &&
        embRes.embedding.some((n) => n !== 0)
      ) {
        const up = await storage.updateEmbedding(rec.id, embRes.embedding);
        if (up.isOk()) updated += 1;
      }
    }

    return c.json(
      { ok: true, processed: listed.value.length, updated, model },
      200
    );
  });

  // ---- JunAiKey 模組與任務流端點（已模組化至 routes/junaikey.ts） ----
  app.route('/api', createJunAiKeyRouter<Env>());

  // ---- 萬能精靈 (OmniGennie) AI 端點（已模組化至 routes/gennie.ts） ----
  app.route('/api', createGennieRouter<Env>(storageFactory));

  // ---- 熵減煉金術與代理分身派遣（已模組化至 routes/rpgAlchemy.ts） ----
  app.route('/api', createRpgAlchemyRouter<Env>());

  // ---- SaaS 方案與租戶帳號配額端點 ----
  // ---- SaaS 方案與帳號配額查詢（已模組化至 routes/saas.ts） ----
  app.route('/api', createSaasRouter<Env>());

  // ---- 前端錯誤日誌上報端點（已模組化至 routes/telemetry.ts） ----
  app.route('/api', createTelemetryRouter<Env>());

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
