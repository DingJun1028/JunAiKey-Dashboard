// Sites worker：提供靜態資源，並把平台 Secret 的 Supabase 設定注入 index.html，
// 讓正式環境可在不重新建置的情況下使用 Supabase 設定；缺值或格式不符時前端沿用建置時的值。
// 另提供 OAuth token 交換代理端點，client secret 只存於 Site secrets，不進入前端。
const URL_RE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i;
const DEFAULT_PROJECT_URL = 'https://achguefnmctyfprajdsl.supabase.co';
const DEFAULT_OAUTH_CLIENT_ID = 'da07ef79-64b6-4107-b2c4-301f85ad9cc7';
const DEFAULT_REDIRECT_URI = 'https://omnioa-esg-l0oyka.freebuff.site/auth/callback';

function firstValid(env, names, isValid) {
  for (const name of names) {
    const value = env?.[name];
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed && isValid(trimmed)) return trimmed;
  }
  return '';
}

function validKey(key) {
  return key.startsWith('sb_publishable_') || key.split('.').length === 3;
}

function projectUrl(env) {
  const url = firstValid(env, ['SUPABASE_PROJECT_URL', 'VITE_SUPABASE_URL'], (v) => URL_RE.test(v));
  return url ? url.replace(/\/$/, '') : DEFAULT_PROJECT_URL;
}

function runtimeConfig(env) {
  const url = firstValid(env, ['SUPABASE_PROJECT_URL', 'VITE_SUPABASE_URL'], (v) => URL_RE.test(v));
  const key = firstValid(
    env,
    ['SUPABASE_PUBLISHABLE', 'SUPABASE_ANON_PUBLIC', 'VITE_SUPABASE_ANON_KEY'],
    validKey,
  );
  if (!url || !key) return null;
  return {
    VITE_SUPABASE_URL: url.replace(/\/$/, ''),
    VITE_SUPABASE_ANON_KEY: key,
  };
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', ...extraHeaders },
  });
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleOAuthToken(request, env) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const body = await readJson(request);
  if (!body) return json({ error: 'invalid_json' }, 400);

  const code = String(body.code || '').trim();
  const codeVerifier = String(body.code_verifier || '').trim();
  const redirectUri = String(body.redirect_uri || '').trim() || DEFAULT_REDIRECT_URI;
  if (!code || !codeVerifier) return json({ error: 'missing_code_or_verifier' }, 400);

  const clientId = String(env?.OAUTH_CLIENT_ID || env?.SUPABASE_OAUTH_CLIENT_ID || DEFAULT_OAUTH_CLIENT_ID).trim();
  const secret = String(env?.SUPABASE_OAUTH_CLIENT_SECRET || '').trim();
  if (!secret) return json({ error: 'server_not_configured', error_description: 'client secret 未設定' }, 500);

  const url = projectUrl(env);
  const params = new URLSearchParams();
  params.set('grant_type', 'authorization_code');
  params.set('code', code);
  params.set('code_verifier', codeVerifier);
  params.set('redirect_uri', redirectUri);

  let basic;
  try { basic = btoa(clientId + ':' + secret); } catch (e) {
    return json({ error: 'invalid_secret', error_description: String(e && e.message ? e.message : e) }, 500);
  }
  let res;
  try {
    res = await fetch(url + '/auth/v1/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + basic,
      },
      body: params.toString(),
    });
  } catch (e) {
    return json({ error: 'upstream_unreachable', error_description: String(e && e.message ? e.message : e) }, 502);
  }
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return json(data, res.status);
}

async function handleOAuthUserinfo(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth) return json({ error: 'missing_authorization' }, 401);

  const url = projectUrl(env);
  let res;
  try {
    res = await fetch(url + '/auth/v1/oauth/userinfo', {
      headers: { Authorization: auth },
    });
  } catch (e) {
    return json({ error: 'upstream_unreachable', error_description: String(e && e.message ? e.message : e) }, 502);
  }
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return json(data, res.status);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/oauth/token') {
      return handleOAuthToken(request, env);
    }
    if (url.pathname === '/api/oauth/userinfo') {
      return handleOAuthUserinfo(request, env);
    }

    const response = await env.ASSETS.fetch(request);
    const type = response.headers.get('content-type') || '';
    if (!type.includes('text/html')) return response;
    const config = runtimeConfig(env);
    if (!config) return response;
    const html = await response.text();
    const jsonStr = JSON.stringify(config).replace(/</g, '\\u003c');
    const script = '<script>window.__OMNIOA_ENV__=' + jsonStr + ';</script>';
    const injected = html.includes('</head>')
      ? html.replace('</head>', script + '</head>')
      : script + html;
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(injected, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
