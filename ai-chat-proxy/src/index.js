/**
 * ai-chat-proxy — 代持 OpenAI 金鑰的極簡代理（Cloudflare Worker，零依賴）
 *
 * 邊界：
 *  1. 只轉發 POST /api/chat，body 只認 messages/model/temperature/max_tokens
 *  2. model 必須在白名單，max_tokens 上限硬截
 *  3. 只接受來自 ALLOWED_ORIGIN 的請求（CORS 精準回寫，不用 *）
 *  4. OPENAI_API_KEY 只存在 Worker secret，永不外流、不記錄
 *  5. 串流原樣回傳（text/event-stream），錯誤只回狀態碼與短訊息
 */

const MODELS = ["gpt-4o-mini", "gpt-4.1-mini"];
const MAX_TOKENS_CAP = 1024;
const MAX_BODY = 32 * 1024;

const cors = (origin) => ({
  "access-control-allow-origin": origin,
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "vary": "Origin",
});

const json = (status, body, origin) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...(origin ? cors(origin) : {}) },
  });

export default {
  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN || "";
    const origin = request.headers.get("origin") || "";

    if (request.method === "OPTIONS") {
      return origin === allowed ? new Response(null, { status: 204, headers: cors(origin) }) : new Response(null, { status: 403 });
    }
    if (request.url.endsWith("/health")) return json(200, { ok: true });
    if (!request.url.endsWith("/api/chat")) return json(404, { error: "not_found" });
    if (request.method !== "POST") return json(405, { error: "method_not_allowed" }, origin === allowed ? origin : null);
    if (origin !== allowed) return json(403, { error: "origin_not_allowed" });
    if (!env.OPENAI_API_KEY) return json(500, { error: "server_misconfigured" }, allowed);

    const raw = await request.text();
    if (raw.length > MAX_BODY) return json(413, { error: "payload_too_large" }, allowed);

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json(400, { error: "bad_json" }, allowed);
    }
    const messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 24) {
      return json(400, { error: "bad_messages" }, allowed);
    }
    for (const m of messages) {
      if (typeof m?.content !== "string" || m.content.length > 8000) return json(400, { error: "bad_message_content" }, allowed);
    }
    const model = MODELS.includes(body.model) ? body.model : MODELS[0];
    const maxTokens = Math.min(Number(body.max_tokens) || 512, MAX_TOKENS_CAP);

    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature: typeof body.temperature === "number" ? Math.min(Math.max(body.temperature, 0), 1.5) : 0.7,
        stream: Boolean(body.stream),
      }),
    });

    if (!upstream.ok) {
      const detail = upstream.status === 429 ? "upstream_rate_limited" : "upstream_error";
      return json(502, { error: detail, status: upstream.status }, allowed);
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
        ...cors(allowed),
      },
    });
  },
};