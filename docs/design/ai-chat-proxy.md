# ai-chat 金鑰代理設計（2026-12-31）

## 問題

`frontend/ai-chat.html` 目前是純前端測試殼：用 `prompt()` 向使用者索取 OpenAI API Key、存進 `localStorage`、由瀏覽器直打 `api.openai.com`。三件事都不能上正式入口——金鑰落地在瀏覽器、CORS 大概率失敗、任何人打開頁面都會被要求貼自己的金鑰。

要變成真入口，金鑰必須離開瀏覽器，改由伺服端代持。這個決定等於「這個站有沒有一支後端」，所以先寫清楚再動手。

## 架構

瀏覽器 → `POST /chat` → Cloudflare Worker（`ai-chat-proxy`）→ `api.openai.com/v1/chat/completions`。

Worker 只做四件事：驗來源、驗形狀、代持金鑰、原樣轉回 JSON。不做對話儲存、不做使用者系統、不寫 log。金鑰以 `wrangler secret put OPENAI_API_KEY` 綁定，repo 內任何檔案都不出現。

選 Worker 不選 VPS，理由是可與既有 Pages 同帳號部署、冷啟動可忽略、沒有伺服器要養；代價是必須接受 Cloudflare 的執行限制（單次請求時間、無長連線），串流回應暫不支援。

## 威脅與對策

**金鑰外洩**：金鑰只存在 Worker secret；前端拿不到，Worker 也不回傳任何上游憑證。若前端被 XSS，損失上限是「代打次數」，不是金鑰。

**盜打**：`Origin` 只允許站台網域（`ALLOWED_ORIGIN`），不是 `*`。這擋得住一般網頁濫用，擋不住直接 curl——那是下一步（見未決）。

**失控花費**：`model` 白名單 + `max_tokens` 硬上限 + 訊息長度上限（40 則／24,000 字元）。三道都在 Worker 端截，前端送什麼都不算數。

**資訊洩漏**：上游非 200 時只回狀態碼與 `upstream_error`，不轉貼上游 body；回應標 `Cache-Control: no-store`；不記錄訊息內容。

## 成本與限流

以 `gpt-4o-mini` 計，一次 1,024 輸出 token 的對話約在新台幣 0.03 元以內。免費額度用盡或遭遇濫用時的處理順序：先加 Worker KV 的每 IP 日額度，再加 Cloudflare Turnstile，最後才是關閉端點。現階段不做，因為還沒有真實流量可校準。

## 目前實作

`ai-chat-proxy/`：`src/index.js`（約 120 行，零依賴）、`wrangler.toml`、`test/worker.test.mjs`。`npm test` 八關：健康檢查直通、非白名單來源 403、OPTIONS 回寫 CORS、缺 secret 回 500 且不說明缺什麼、model 白名單與 token 上限、壞 body 與超量訊息、上游失敗不帶出內容、成功回應 no-store。

未部署：本機沒有 `CLOUDFLARE_API_TOKEN`，也沒有 OpenAI key，所以停在「可測試、可部署」而非「已上線」。`frontend/ai-chat.html` 未改動，仍維持 noindex。

## 未決（需決策）

1. 要不要真的開這個入口。不開，就得接受站上沒有可用對話頁；要開，就得承擔代打成本。
2. Worker 放在哪個帳號：與 Pages 同帳號最省事，但金鑰與站台同權限邊界；獨立帳號隔離較好，維運多一層。
3. 是否要串流回應。要串流就得多一層 Durable Object 或改用 SSE，複雜度明顯上升。
4. 前端要不要保留「自帶金鑰」模式當後備。保留等於兩條路都要測，不保留等於斷了離線自娛的用法。
