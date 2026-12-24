# JunAiKey Dashboard — Edge API 文件

本文件說明運行於 Cloudflare Workers + Hono 的 Edge API 規格（實作位於 `esggo-sync-worker/src/worker.ts` 與 `esggo-sync-worker/src/routes/*.ts`）。完整 OpenAPI 規格請參閱 [openapi.yaml](../esggo-sync-worker/openapi.yaml)。

---

## 認證、共享契約與安全邊界

- **線上端點**：`https://omniesggo-sync-worker.dingjunhong1028.workers.dev`
- **認證機制**：除 `/health` 與公開的 `/api/saas/plans` 外，所有 `/api/*` 路由皆受 `supabaseAuthMiddleware` 保護，須於標頭夾帶 `Authorization: Bearer <SUPABASE_JWT>`。
- **共享 TypeBox 契約**：前後端共同引用 `esggo-sync-worker/src/shared/contracts/apiContracts.ts`（如 `GennieThinkRequestSchema`、`ErrorLogReportSchema`、`GennieHealthResponseSchema`、`SemanticSearchRequestSchema`）與 `esggo-sync-worker/src/domain/registry.ts` 進行 AOT 編譯驗證。
- **防護機制**：CORS 白名單、128KB Payload 上限、以及 `RateLimiterDO` Durable Objects SQLite 滑動視窗限流（`/api/sync*` 每分鐘 60 次、`/api/gennie*` 每分鐘 10 次）。

---

## 1. 健康檢查與單表同步 (`worker.ts`)

| Method | 端點 | 認證 | 說明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | 公開 | 回傳 `{ ok: true, region, nodeId }` 節點健康狀態 |
| `POST` | `/api/sync` | JWT | 寫入或更新單筆統一實體（TypeBox AOT 驗證 + `Object.freeze()` 寫入 `omniesggo_master`；`second_brain` 於 `env.AI` 可用時自動補齊 768 維向量） |
| `GET` | `/api/sync/:entityType` | JWT | 依 8 大 `entityType` 查詢單表集合 |
| `GET` | `/api/sync/export` | JWT | 匯出完整同步資料快照 |
| `POST` | `/api/search` | JWT | 768 維向量輸入之 pgvector 語意檢索 |
| `POST` | `/api/search/semantic` | JWT | 接收純文字 `SemanticSearchRequest`，由 Workers AI (`@cf/baai/bge-base-en-v1.5`) 生成向量並執行 pgvector 語意檢索 |
| `POST` | `/api/search/backfill` | JWT | 掃描近期 `second_brain` 筆記並補齊 768 維 `embedding` 向量索引 |

---

## 2. 萬能精靈 Workers AI 推理 (`routes/gennie.ts`)

| Method | 端點 | 認證 | 說明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/gennie/health` | JWT | 回傳 `GennieHealthResponse`，檢查 `env.AI` 綁定狀態與推論模型 |
| `POST` | `/api/gennie/think` | JWT | 接收 `GennieThinkRequest`（`prompt`, `valence`, `pendingTaskCount`, `staleInboxCount`）進行個人化推理 |
| `POST` | `/api/gennie/think/stream` | JWT | Server-Sent Events (SSE) 即時串流推理 |

---

## 3. OmniCitadel RPG 與煉金系統 (`worker.ts` & `routes/rpgAlchemy.ts`)

| Method | 端點 | 認證 | 說明 |
| :--- | :--- | :--- | :--- |
| `GET` / `POST` | `/api/rpg/character`、`/api/rpg/xp`、`/api/rpg/checkin`、`/api/rpg/character/worldview` | JWT | 角色檔案讀取、經驗值結算、每日簽到與世界觀切換 |
| `GET` / `POST` | `/api/rpg/tasks`、`/api/rpg/habits`、`/api/rpg/habits/:id/checkin` | JWT | 特急件任務與習慣養成打卡同步 |
| `GET` / `POST` | `/api/rpg/diary`、`/api/rpg/memories` | JWT | 主堡日誌與第二大腦記憶讀寫 |
| `GET` / `POST` | `/api/rpg/achievements`、`items`、`cards`、`fragments`、`skills`、`buildings`、`badges`、`titles`、`milestones`、`commitments`、`catalog` | JWT | 寶庫、TCG 卡牌、星盤技能與承諾契約同步 |
| `GET` / `POST` | `/api/rpg/community`、`/api/rpg/community/share`、`/api/rpg/worldviews` | JWT | 社群戰報分享與世界觀目錄 |
| `GET` / `POST` | `/api/rpg/gennie/insights`、`/api/rpg/gennie/realize` | JWT | 萬能精靈洞察具現化同步 |
| `POST` | `/api/rpg/entropy-alchemy` | JWT | `routes/rpgAlchemy.ts`：執行熵減煉金結算並寫入後端紀錄 |
| `POST` | `/api/rpg/agent-dispatch` | JWT | `routes/rpgAlchemy.ts`：委派與追蹤 AI 代理背景任務 |

---

## 4. JunAiKey 成長層、SaaS 與遙測 (`routes/junaikey.ts`, `routes/saas.ts`, `routes/telemetry.ts`)

| Method | 端點 | 認證 | 說明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/junaikey/health` | JWT | JunAiKey 核心服務健康狀態 |
| `GET` | `/api/junaikey/cost` | JWT | AI 與邊緣運算成本統計 |
| `GET` / `POST` | `/api/junaikey/modules`、`/api/junaikey/modules/:moduleId` | JWT | 模組狀態查詢與觸發 |
| `POST` / `GET` | `/api/junaikey/flow`、`/api/junaikey/flow/:requestId` | JWT | 啟動與追蹤跨模組編排流程 |
| `GET` | `/api/saas/plans` | 公開 | 取得 SaaS 方案列表與配額定義 |
| `GET` | `/api/saas/account` | JWT | 查詢當前使用者帳號方案與配額使用量 |
| `POST` | `/api/logs/error` | JWT | 前端結構化錯誤／警告遙測上報（以 `ErrorLogReportSchema` 驗證） |
