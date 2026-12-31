# ai-chat-proxy

`frontend/ai-chat.html` 的金鑰代理。前端不再持有 OpenAI Key，瀏覽器只打這支 Worker。

## 端點

- `GET /health` → `{ok:true, models:[...]}`，不需金鑰。
- `POST /chat` → 代理 `https://api.openai.com/v1/chat/completions`，回傳上游 JSON（含 `usage`）。

前端送 `{ "model": "...", "messages": [...] }`，不要送 `api_key`、不要送 `max_tokens`（會被忽略／截斷）。

## 硬規則

1. `Origin` 必須等於 `ALLOWED_ORIGIN`，否則 403；CORS 只回寫該來源。
2. `model` 白名單由 `ALLOWED_MODELS` 控制，預設 `gpt-4o-mini,gpt-4.1-mini`。
3. `max_tokens` 上限 `MAX_COMPLETION_TOKENS`（預設 1024），超出直接截。
4. 訊息數 ≤ 40、總字元 ≤ 24,000、單則 ≤ 8,000。
5. 上游非 200：只回 `upstream_error` 與狀態碼，**不回傳上游 body**，避免洩漏帳號資訊。
6. 回應一律 `Cache-Control: no-store`；不寫 log、不存訊息。
7. 缺 `OPENAI_API_KEY` 回 500 `server_misconfigured`，不曝露缺哪個綁定。

## 部署

```
cd ai-chat-proxy
npx wrangler secret put OPENAI_API_KEY   # 貼自己的 key，不入 repo
npx wrangler deploy
```

部署後把 `wrangler.toml` 的 `ALLOWED_ORIGIN` 換成實際站台網域，並在 `frontend/ai-chat.html` 把 `api.openai.com` 改成 Worker 網址。

## 狀態

**未部署**（環境無 `CLOUDFLARE_API_TOKEN`）。`npm test` 8 關通過，可驗證行為；部署與否待 DingJun 決定。
