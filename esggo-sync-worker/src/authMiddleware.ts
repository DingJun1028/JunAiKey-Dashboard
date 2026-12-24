import { createMiddleware } from 'hono/factory';
import type { User } from '@supabase/supabase-js';
import { createWorkersSupabaseClient } from './services/supabase';

export interface AuthEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
}

export interface AuthVariables {
  readonly user: User;
  readonly userId: string;
}

/**
 * 驗證 Supabase Auth JWT 的 Hono 中介層
 * 透過 Supabase Auth API 驗證 Token 有效性並將 user 寫入 Context
 */
export const supabaseAuthMiddleware = createMiddleware<{
  Bindings: AuthEnv;
  Variables: AuthVariables;
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid Authorization Bearer token',
        },
      },
      401
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Empty Bearer token',
        },
      },
      401
    );
  }

  const supabase = createWorkersSupabaseClient(c.env.SUPABASE_URL, c.env.SUPABASE_ANON_KEY, {
    timeoutMs: 8000,
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return c.json(
      {
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          message: error?.message ?? 'Invalid or expired Supabase JWT',
        },
      },
      401
    );
  }

  // 將已驗證的使用者物件凍結並注入 Hono Context（無染清淨）
  c.set('user', Object.freeze(data.user));
  c.set('userId', data.user.id);
  await next();
});
