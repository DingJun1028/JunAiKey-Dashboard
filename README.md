# JunAiKey × `omniesggo_master`

基於 **「無」字 12 訣工程矩陣** 與 **OmniArchitecture 12 大模組** 打造的零冗餘、強契約、邊緣優先單表多實體同步系統，整合 **Supabase 免費層全家桶**、**Cloudflare Workers + Workers AI** 與 **React 個人生產力工作台**。

---

## 核心特色

- **單表多實體 (`omniesggo_master`)**：捨棄過度碎裂的多表關聯，以 8 個高內聚 `entityType` 完整承載 12 個 Omni 模組，擴充新實體無需執行 DB Migration。
- **零猜測強契約**：前後端共用 `@sinclair/typebox` (AOT 編譯) 驗證器與 `neverthrow` (`Result<T, E>`) 顯式錯誤傳遞，寫入前強制執行 `Object.freeze()`。
- **雙重邊緣防線**：Cloudflare Workers + Hono 內建 CORS 白名單與 Supabase Auth JWT 驗票 (`supabaseAuthMiddleware`)，搭配 Supabase RLS（僅 `service_role` 可寫、`authenticated` 唯讀）。
- **低成本即時與一致性**：同源跨分頁走 `BroadcastChannel`、跨裝置走 Supabase Realtime、高負載派送走 Cloudflare Queues，並以 Web Crypto `SHA-256` Merkle Root 驗證完整性。
- **個人生產力工作台 & 萬能精靈 (OmniSprite)**：單屏 Bento Box 佈局，內建 **極速捕捉、精力共振濾鏡、熵減煉金爐、428 懸浮機能鍵、真相鎖 (Truth Lock)、時空回音 (Temporal Echo)** 與 **Cloudflare Workers AI** 邊緣推理對話。

---

## 架構總覽

```text
[前端 / iOS 捷徑 / CLI]
   │  Bearer JWT + TypeBox Envelope
   ▼
[Cloudflare Workers + Hono]
   ├─ CORS 白名單預檢 (OPTIONS)
   ├─ supabaseAuthMiddleware (JWT 驗票)
   ├─ POST /api/sync            ──► TypeBox AOT 驗證 + Object.freeze() ──► Supabase omniesggo_master (service_role)
   ├─ GET  /api/sync/:type      ──► 依 entityType 讀取單表集合
   ├─ POST /api/sprite/think    ──► Cloudflare Workers AI (env.AI) 繁中個人化推理
   └─ SYNC_QUEUE (CF Queues)    ──► omniesggo-sync-events 非同步批次處理
   │
   ▼
[Supabase 免費層全家桶]
   ├─ Postgres (omniesggo_master + RLS + pgvector RPC)
   ├─ Realtime (postgres_changes / broadcast / presence)
   ├─ Storage  (omniesggo-assets Private Bucket)
   ├─ Auth     (Magic Link / JWT)
   └─ Edge Functions (sync-webhook)

8 個 entityType × 12 個 Omni 模組映射

| entityType | 承載模組 | 核心用途 |
|---|---|---|
| task | OmniAction, OmniCoord | 任務執行、今日聚焦三件事、狀態流轉 (todo / in_progress / done) |
| esg_metric | OmniPerception, OmniGovern | 碳排與 ESG 指標、個人量化 KPI（強制 sourceOrigin 溯源） |
| space_template | OmniAdapt, OmniCreate | Bento / Canvas 工作台配置與 locked 版面防誤觸鎖定 |
| tcg_card | OmniCreate, OmniLearning | 知識與技能卡牌化（ROOT / CORE / PEAK 三階、12 色元素索引） |
| esg_audit_log | OmniGovern, OmniMemory | 不可竄改的操作、煉金歸檔與真相鎖查驗軌跡 |
| omni_memory | OmniMemory, OmniCognition, OmniEmotion, OmniPerception | 第二大腦筆記 (semantic)、隨手記 (episodic)、精力效價快照 (emotion)，支援 pgvector |
| omni_comm | OmniComm, OmniPerception | 多輪對話、翻譯結果與對外溝通草稿 |
| omni_evolution | OmniEvolve, OmniLearning | 每週回顧、技術債與熵減迭代紀錄 |

## 目錄結構

> 以下路徑皆相對於 `esggo-sync-worker/`（專案實際所在目錄）。

```text
.
├── src/
│   ├── authMiddleware.ts        # Hono Supabase Auth JWT 驗證中介層
│   ├── worker.ts                # Cloudflare Workers Hono 主程式（/api/sync, /api/sprite/think）
│   ├── supabaseFreeTier.ts      # Auth / Storage / Broadcast / Presence / pgvector RPC 整合模組
│   ├── queueTransport.ts        # Cloudflare Queues Producer / Consumer
│   ├── client/                  # React 前端原始碼（建置輸出至 ../frontend/dist）
│   │   ├── SyncWorkbench.tsx    # 個人生產力 Bento Box 工作台（含五大獨創機制）
│   │   ├── OmniSpriteOrb.tsx    # 萬能精靈膠囊（一鍵打點一切 + Workers AI 對話）
│   │   ├── omniSprite.ts       # 萬能精靈狀態評估引擎
│   │   ├── usePersonalMetrics.ts # 近 7 日完成數、煉金次數與平均精力趨勢 Hook
│   │   ├── useSyncByType.ts     # React 實體同步 Hook
│   │   └── useSupabaseRealtime.ts # Supabase Realtime 跨裝置訂閱 Hook
│   └── domain/                  # 契約、HLC、Merkle、Codec 等核心領域模組
│       ├── registry.ts          # 8 種實體 TypeBox Schema 與 AOT 驗證器（單一真理來源）
│       ├── merkle.ts            # canonicalStringify + Web Crypto SHA-256 Merkle Checksum
│       └── __tests__/           # Schema / HLC / Merkle 單元測試
├── supabase/
│   └── functions/sync-webhook/  # Deno Edge Function Webhook 接收端
├── scripts/
│   ├── smoke_test.sh            # 正式環境 401/202/200 煙霧測試
│   └── quick_capture.sh         # 終端機一鍵捕捉寫入 omni_memory
├── openapi.yaml                 # OpenAPI 3.1 完整 API 規格檔
└── wrangler.toml                # Cloudflare Workers 與 [ai] / Queue 設定
```

## API 總覽

所有 `/api/sync*` 與 `/api/sprite/*` 端點皆需帶入 `Authorization: Bearer <SUPABASE_JWT>`。完整定義請見 `openapi.yaml`。

| Method | 端點 | 說明 | 預期狀態碼 |
|---|---|---|---|
| OPTIONS | /api/* | CORS 預檢請求（不需 Token） | 204 |
| POST | /api/sync | 寫入或更新單筆實體（經 TypeBox AOT 驗證） | 202 / 400 / 401 / 404 / 502 |
| GET | /api/sync/:entityType | 依 entityType 查詢單表集合 | 200 / 400 / 401 / 500 |
| POST | /api/sprite/think | 萬能精靈 Cloudflare Workers AI 推理對話 | 200 / 400 / 401 / 502 |

## 環境變數與 Secrets

| 放置位置 | 變數名稱 | 用途 | 是否進版控 |
|---|---|---|---|
| wrangler.toml | REGION / NODE_ID / ALLOWED_ORIGINS | 邊緣節點識別與 CORS 白名單 | 是 |
| wrangler.toml | [ai] binding = "AI" | 啟用 Cloudflare Workers AI | 是 |
| Worker Secret | SUPABASE_URL | Supabase 專案 API URL | 否 |
| Worker Secret | SUPABASE_SERVICE_ROLE_KEY | Worker 寫入 omniesggo_master（繞過 RLS） | 否 |
| Worker Secret | SUPABASE_ANON_KEY | supabaseAuthMiddleware 驗證 JWT | 否 |
| Frontend .env.local | VITE_SUPABASE_URL | 前端連線 Auth / Realtime / Storage | 否 |
| Frontend .env.local | VITE_SUPABASE_ANON_KEY | 前端唯讀與訂閱金鑰（受 RLS 保護） | 否 |
| GitHub Secrets | CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID | CI/CD 自動部署 Worker | 否 |

## 快速開始與部署

1. 初始化 Supabase

在 Supabase SQL Editor 依序執行：
- 建立 `public.omniesggo_master` 單表、RLS 政策與 Realtime Publication。
- 啟用 pgvector 擴充、新增 embedding `vector(1536)` 欄位、建立 `match_omniesggo_entities` RPC 函式與 `omniesggo-assets` Storage Bucket。

2. 本地型別檢查與測試

```bash
cd esggo-sync-worker
npm install
npm run typecheck
npx vitest run
```

3. 部署 Cloudflare Workers 與 Edge Function

```bash
cd esggo-sync-worker
# 建立 Queue 與設定 Secrets
npx wrangler queues create omniesggo-sync-events
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put SUPABASE_ANON_KEY

# 部署 Worker (含 Workers AI 綁定)
npx wrangler deploy

# 部署 Supabase Edge Function
supabase functions deploy sync-webhook
```

4. 上線煙霧測試與極速捕捉

```bash
cd esggo-sync-worker
# 驗證 401 攔截與帶 JWT 讀寫
SUPABASE_JWT="<YOUR_ACCESS_TOKEN>" ./scripts/smoke_test.sh "https://<YOUR_WORKER_URL>"

# 終端機一鍵捕捉靈感進 omni_memory
SUPABASE_JWT="<YOUR_ACCESS_TOKEN>" ./scripts/quick_capture.sh "新的系統靈感"

# 即時查看 Worker 日誌
npx wrangler tail
```

## 個人生產力工作台快捷鍵 (FloatingCoreDeck)

- `Alt + 1`：聚焦「極速捕捉收件匣 (omni_memory)」
- `Alt + 2`：聚焦「今日聚焦三件事 (task)」
- `Alt + 3`：聚焦「知識與技能卡牌 (tcg_card)」
- `Alt + M`：執行全表 Merkle Root (SHA-256) 完整性校驗
- `Alt + L`：切換版面防誤觸鎖定（locked）

## 擴充新實體（只需 3 步）

1. 在 `src/domain/registry.ts` 定義新 `MetaSchema` 並加入 `EntityTypeSchema`、`META_SCHEMAS`、`ENVELOPE_SCHEMAS` 與 `COMPILED_VALIDATORS`。
2. 在 `src/domain/__tests__/registry.test.ts` 補上合法與非法邊界測試。
3. 在前端透過 `useSyncByType(client, '<new_type>')` 掛載新卡片即可，資料庫免 Migration。
