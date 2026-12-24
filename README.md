# JunAiKey Dashboard (OmniCitadel × `omniesggo_master`)

整合 **OmniCitadel RPG 生產力工作台 (PWA Web App)**、**Cloudflare Workers + Workers AI 邊緣 API** 與 **Supabase 單表多實體同步架構** 的個人主權作業系統。遵循 **5T 協議**（真 Truth、善 Goodness、美 Beauty、信 Trust、通 Transferful），以 TypeBox 強契約、Durable Objects 限流、SSE 串流推理與離線優先 PWA 打造跨裝置永續工作環境。

---

## 線上環境

- **OmniCitadel Live App (GitHub Pages PWA)**: https://dingjun1028.github.io/JunAiKey-Dashboard/
- **OmniCitadel OS 桌面啟動器**: https://dingjun1028.github.io/JunAiKey-Dashboard/os.html
- **Edge API (Cloudflare Workers)**: https://omniesggo-sync-worker.dingjunhong1028.workers.dev
- **冒險者手冊**: `docs/ADVENTURER_MANUAL.md`
- **萬能卡牌彙整表**: `docs/OMNICARD_TCG_COMPENDIUM.md`
- **程式功能總整理**: `docs/ARCHITECTURE_FEATURE_INVENTORY.md`
- **健康檢查**: `GET https://omniesggo-sync-worker.dingjunhong1028.workers.dev/health`

---

## OmniCitadel Live App 實機內容總覽

Live App 採用 **新藝術主堡單頁聚焦介面（Art Nouveau Citadel）＋ 底部 9 分頁對稱導覽（4 頁 + 中央「萬能精靈」+ 4 頁，支援行動版 `100dvh` 單手操作與零重複側欄）**，搭配 **8 大貨幣可收合狀態列** 與 **`CollapsibleDeckCard` 折疊卡片系統**。所有模組皆可在離線狀態下透過 `localStorage` + `IndexedDB` + Service Worker (`omnicitadel-v21`) 即時運作，登入後自動與 Cloudflare Workers AI (`env.AI`) 及 Supabase 同步：

### 1. 九大對稱主導覽分頁（快捷鍵 `Alt+1` ~ `Alt+9`）
| 分頁 | 快捷鍵 | Live App 實際包含功能 |
| :--- | :--- | :--- |
| **主堡中樞 (`hub`)** | `Alt+1` | 每日燈塔校準、連續天數倍率、英雄等級與五維 (`STR/INT/VIT/CHA/WIS`)、今日聚焦與神域總覽 |
| **特急件 (`quests`)** | `Alt+2` | 2×2 艾森豪四象限任務調度 (`Q1`–`Q4`)、任務星盤印記自動偵測 (`STR/VIT/INT/WIS/LUK`)、每日習慣連鎖打卡、OmniCard_TCG 出牌遭遇戰對決 (`TcgEncounterModal`) |
| **奉獻契約 (`oaths`)** | `Alt+3` | 承諾立約與兌現、冥河破緘儀式、公開見證分享與 5T 雜湊戰報卡 (`BattleReportCardModal`) |
| **神域建設 (`domains`)** | `Alt+4` | 四大神域被動建築（奧林匹斯燈塔、瓦爾哈拉反應爐、星辰古國方尖碑、高天原千本鳥居）擴建與 8 小時離線巡航收割 |
| **萬能精靈 (`gennie`, 中央主鍵)** | `Alt+5` | **萬能精靈 AI 聊天室**：全盤戰術雷達 4 顆快捷晶片（最佳策略 / 下一步 / 戰況結算 / 卡牌解析）、Cloudflare Workers AI SSE 串流對話、每則回覆附帶「複製 / 轉任務 / 存智庫 / 銘刻」4 鍵行動列、進化階段進度 |
| **萬能智庫 (`chronicle`)** | `Alt+6` | **OmniNote 萬能筆記編撰器**（Workers AI 摘要潤飾 + `#OmniTag` 自動分類）、**第二大腦知識分身 RAG 問答**、每日筆記 × 互動月曆 × 智慧提醒、主堡歷史日誌 |
| **英雄星盤 (`starchart`)** | `Alt+7` | HERO-01 荷米斯本命 60 技能三系星盤，以及雅典娜 / 機甲索爾 / 量子拉 / 天照大御神血誓雙星盤 |
| **聖典寶庫 (`seals`)** | `Alt+8` | 內含 5 大子分頁：`runes`（6 格異界符文 APP 串接插槽）、`codex`（**星輝召喚門** + **OmniCard_TCG 124 張正典收藏冊**與雙擊放大燈箱）、`seals`（48 印記與無字天書 12 卷）、`archive`（知識卡與時空迴聲）、`citadel`（貨幣曲線與 10 大獨創機制調諧） |
| **系統中心 (`settings`)** | `Alt+9` | 內核熵減煉金與 Merkle Root (`SHA-256`) 驗證、世界觀鍛造切換、雙語 (`繁中 / EN`) 與四重形態切換 (`Alt+F`)、全站 SVG 圖示說明中心 (`IconGuideModal`) 與雲端同步設定 |

### 2. 可收合卡片與 8 大貨幣狀態列（`CollapsibleDeckCard`）
- **摺疊卡片集合介面 (`CollapsibleDeckCard.tsx`)**：各分頁區塊皆以可獨立展開/收合的 `CollapsibleDeckCard` 呈現，支援頂部一鍵「**全部收合 / 全部展開**」，並於收合時顯示精簡摘要與徽章。
- **8 大貨幣狀態列**：支援一鍵「**收合 8 大貨幣 / 展開 8 大貨幣**」且狀態持久化保存於本地，亦可在指令面板 (`⌘K` / `Ctrl+K`) 直接搜尋切換。

### 3. 全域快捷指令與 PWA 深層連結
- **指令面板 (`⌘K` / `Ctrl+K`)**：快速跳轉分頁、切換形態、觸發每日校準或打開圖示指南。
- **實體聖物 NFC/QR 深層連結**：
  - `?relic=lamp`：開啟專注番茄鐘
  - `?relic=quest`：開啟加密特急件焦點任務
  - `?relic=vault`：開啟聖典寶庫（符文與 124 卡圖鑑）
  - `?share_title=&share_text=&share_url=`：PWA `share_target` 直接接收外部分享內容進入隨手記與萬能智庫
  - `os.html`：內建「OmniGennie RPG」視窗、SyncWorkbench 同步工作台與桌面快捷啟動器

---

## 核心特色與獨創功能

### 1. OmniCitadel RPG 養成與工作台
- **五維屬性與動態 XP 曲線**：追蹤 `STR` / `INT` / `VIT` / `CHA` / `WIS`，結合動態階梯經驗曲線 (`xpRequiredForHeroLevel` / `xpRequiredForSpriteLevel`) 與連勝倍率 (`computeStreakXpMultiplier`)。
- **萬能精靈 (OmniGennie) 與 SSE 串流推理**：支援 Cloudflare Workers AI (`POST /api/gennie/think` 與 `POST /api/gennie/think/stream` SSE，並相容 `/api/sprite/*`)，並隨經驗值進化階段（`萬能微光` -> `維度使徒` -> `創世元鑰`）。
- **10 大獨創機制 (`omniInnovations.ts` / `InnovationsPanel.tsx`)**：
  1. **熵減煉金爐 (Entropy Alchemy)**：將擱置任務鍛造為經驗結晶 (`shards`) 並寫入後端紀錄 (`POST /api/rpg/entropy-alchemy`)。
  2. **效價天氣系統 (Valence Weather)**：依據精力效價 (`valence`) 動態切換工作台光影與氣候主題 (`data-weather`)。
  3. **跨分頁與跨裝置接力 (Cross-Device Relay)**：同源分頁透過 `BroadcastChannel` 即時同步，跨裝置透過 Supabase Realtime 訂閱。
  4. **語音轉 TCG 卡牌 (Voice-to-TCG Card)**：將快速口述或筆記封裝為 `tcg_card` 知識卡片。
  5. **業力因果時間軸 (Karma Timeline)**：完整記錄並回溯任務交付、煉金與里程碑軌跡。
  6. **非同步協力週 Boss (Async Co-op Weekly Raid Boss)**：以團隊累積任務傷害共同討伐每週 Boss。
  7. **AI 代理分派 (Agent Dispatch)**：透過 `POST /api/rpg/agent-dispatch` 委派與追蹤背景代理任務。
  8. **生理節律難度調諧器 (Circadian Difficulty Tuner)**：依當地時段動態調整任務負荷建議。
  9. **實體聖物深層連結 (Physical Relic Deep-Links)**：支援 QR / NFC 參數 `?relic=lamp|quest|vault` 直接開啟指定視圖。
  10. **SVG 五維雷達戰報與 5T 雜湊浮水印 (`BattleReportCardModal`)**：產出附帶 `5T-XXXXXXXX` 驗證指紋的戰報卡。

### 2. 可安裝 Web App (PWA) 與 RWD 體驗
- **完整 PWA 規格**：具備 `frontend/manifest.json`（`display_override`、桌面快捷方式 `shortcuts`、系統分享接收 `share_target` `?share_text=` 與 `icon-1024.png`）。
- **離線快取與背景同步**：`frontend/sw.js` 提供核心靜態資源快取與 `omnicitadel-hlc-sync` Background Sync 佇列。
- **行動端與平板最佳化**：支援 `768px-1023px` 平板斷點、手機版 `100dvh` 安全高度（避開底部導覽列裁切）、iOS `16px` 防輸入放大與 `palt` 字距排版。

### 3. 異界符文系統 (Otherworld Runes — 6 格 APP 串接插槽)
- **6 大跨界符文與自訂鑄造 (`OtherworldRunesTab.tsx` / `rpgStore.ts`)**：內建 **Gmail**（信使火漆）、**Google Calendar**（時空星盤，支援 `.ics` 排程匯出）、**Notion**（知識庫）、**GitHub**（代碼倉庫）、**Google Drive**（雲端備份）與 **Cloudflare Edge**（邊緣節點）6 枚符文，並支援自訂鑄造專屬外部 APP 符文 (`forgeCustomRune`)。
- **四階共鳴加成 (`computeRuneResonance`)**：
  - 1 槽：單符文集成啟動（`+2` 碎片）
  - 2–3 槽：雙星連線共鳴（`+5%` XP、`+5` 碎片）
  - 4–5 槽：四象全集共鳴（`+10%` XP、`+5` 碎片）
  - 6 槽全滿：**異界完全集成・萬能元鑰覺醒**（`+20%` XP、`+10` 碎片、12 萬能元素全體充能）
- **完全集成連動與底層投影 (`omniCoreKernel.ts`)**：每枚符文可自訂端點網址、帳號/倉庫與過濾語法，觸發時可選擇自動派發追蹤特急件 (`autoCreateQuest`)、自動寫入主堡日誌 (`autoChronicle`) 並提升 `LUK` 屬性。

### 4. 邊緣防線與強契約資料流
- **單表多實體 (`omniesggo_master`)**：以 8 個高內聚 `entityType` 承載 12 個 Omni 模組，擴充實體免 DB Migration。
- **TypeBox AOT + `neverthrow`**：前後端共用 `@sinclair/typebox` 編譯驗證器與共享契約（`src/shared/contracts/apiContracts.ts` + `src/domain/registry.ts`），搭配顯式 `Result<T, E>` 錯誤處理，寫入前執行 `Object.freeze()` 與 `SHA-256` Merkle Root 校驗。
- **雙層防護**：Hono CORS 白名單 + `supabaseAuthMiddleware` JWT 驗票 + `RateLimiterDO` (Durable Objects SQLite 滑動視窗限流) + 128KB Payload 硬上限 + Supabase RLS。

---

## 架構總覽

```text
[React 18 PWA (frontend/) / 實體 NFC·QR / CLI]
   │  Bearer JWT + TypeBox Envelope + BroadcastChannel + SW (omnicitadel-hlc-sync)
   ▼
[Cloudflare Workers + Hono (esggo-sync-worker/)]
   ├─ CORS 白名單預檢 + syncLogger 結構化日誌 + 128KB Payload 防護
   ├─ supabaseAuthMiddleware (JWT 驗證) + RateLimiterDO (Durable Objects 限流)
   ├─ POST /api/sync                  ──► TypeBox AOT 驗證 + Object.freeze() ──► Supabase omniesggo_master
   ├─ GET  /api/sync/:type            ──► 依 entityType 讀取單表集合
   ├─ POST /api/gennie/think(/stream) ──► Cloudflare Workers AI (env.AI) 串流推理
   ├─ /api/rpg/*                      ──► 角色、任務、習慣、煉金、代理分派 API
   ├─ SYNC_QUEUE (CF Queues)          ──► omniesggo-sync-events 非同步批次處理
   └─ scheduled Cron (0 16 * * *)     ──► 每日熵減排程觸發
   │
   ▼
[Supabase 平台]
   ├─ Postgres (omniesggo_master + RLS + pgvector RPC)
   ├─ Realtime (postgres_changes / broadcast / presence)
   ├─ Storage  (omniesggo-assets Private Bucket)
   ├─ Auth     (JWT / Magic Link)
   └─ Edge Functions (sync-webhook)
```

---

## 8 個 `entityType` (v2) × 12 個 Omni 模組映射

| `entityType` | 承載模組 | 核心用途與現況欄位 |
| :--- | :--- | :--- |
| `quest_dispatch` | OmniAction, OmniCoord | 特急件任務調度、狀態 (`todo` / `in_progress` / `done` / `alchemized`)、四象限 (`quadrant`)、RPG 屬性與 XP/碎片獎勵 |
| `economy_pulse` | OmniPerception, OmniGovern | 五大貨幣曲線 (`shards` / `starlight` / `soulEnergy` / `omniElementShards` / `starChartShards`) 與 ESG 指標（強制 `sourceOrigin`） |
| `citadel_layout` | OmniAdapt, OmniCreate | 主堡空間佈局 (`bento` / `canvas` / `pwa_mobile`)、效價氣象 (`weatherTheme`)、聖物連結 (`relicShortcut`) 與 `locked` 防誤觸 |
| `omnicard_tcg` | OmniCreate, OmniLearning | OmniCard_TCG 萬能卡牌（`cardCode`、`expansion`、`C`–`SEC` 稀有度、`summonSource` 星輝召喚來源、`ownedCount`） |
| `karma_truth_log` | OmniGovern, OmniMemory | 5T 真相鎖與業力稽核軌跡（`TRUTH_LOCK` / `ALCHEMY` / `SUMMON` 與 `5T-XXXXXXXX` 雜湊指紋） |
| `second_brain` | OmniMemory, OmniCognition, OmniEmotion | 第二大腦筆記 (`semantic`)、隨手記 (`episodic`)、主堡日誌 (`chronicle`)、精力效價快照 (`emotion`) |
| `rune_gennie_signal` | OmniComm, OmniPerception | 異界符文串接通道 (`otherworld_rune`)、OmniGennie SSE 串流 (`gennie_sse`) 與跨分頁接力 (`broadcast_relay`) |
| `entropy_evolution` | OmniEvolve, OmniLearning | 每週熵減煉金、星輝召喚數、協力週 Boss 傷害與星盤演化指標 (`entropyScore`) |

---

## 目錄結構

```text
JunAiKey-Dashboard/
├── package.json                       # 根目錄統一編排腳本 (dev, build, verify:all, test:e2e, smoke:prod, deploy)
├── scripts/
│   ├── sync-env.mjs                   # 同步根目錄 .env 至 esggo-sync-worker/.dev.vars
│   └── junaikey.sh                    # JunAikey 萬能永憶成長層 CLI 包裝腳本 (Windows 需使用 Git Bash)
├── frontend/                          # GitHub Pages 靜態資源與 Vite React 建置目標 (dist/)
│   ├── index.html                     # PWA 入口頁
│   ├── os.html                        # OmniCitadel OS 獨立視圖與離線 Fallback 樣式
│   ├── manifest.json                  # Web App Manifest (shortcuts, share_target, display_override)
│   ├── sw.js                          # Service Worker (離線快取 + omnicitadel-hlc-sync)
│   └── icon-192.png / 512.png / 1024.png
├── .github/workflows/
│   ├── deploy.yml                     # Cloudflare Worker 自動部署與線上冒煙測試
│   └── pages.yml                      # GitHub Pages 自動建置與發布
└── esggo-sync-worker/                 # Cloudflare Worker + React 前端核心專案
    ├── wrangler.toml                  # Worker 設定 (AI, Queues, RateLimiterDO, Cron 0 16 * * *)
    ├── playwright.config.ts           # Playwright E2E 設定 (含 mobile/tablet/desktop 多視窗)
    ├── e2e/smoke.spec.ts              # 14 項 E2E 測試 (API 守衛、RWD、9 分頁 AI 聊天室、折疊狀態持久化)
    ├── scripts/
    │   ├── verify-all.mjs             # 7 道品質閘門整合驗證腳本
    │   └── smoke-test.mjs             # Node.js 跨平台端點冒煙測試
    └── src/
        ├── index.ts                   # Worker 進入點 (fetch / queue / scheduled Cron / RateLimiterDO)
        ├── worker.ts                  # Hono 路由主程式（掛載 src/routes/* 模組化路由）
        ├── authMiddleware.ts          # Supabase Auth JWT 驗證中介層
        ├── rateLimitMiddleware.ts     # 基於 Durable Objects 的限流中介層
        ├── rateLimiterDO.ts           # SQLite 永續限流 Durable Object
        ├── routes/                    # 模組化 Hono 路由 (gennie, junaikey, rpgAlchemy, saas, telemetry)
        ├── middleware/                # 請求日誌與冪等性中介層 (syncLogger, idempotency)
        ├── shared/contracts/          # 前後端共享 TypeBox API 契約 (apiContracts.ts)
        ├── domain/                    # TypeBox Schema (registry.ts)、HLC、Merkle SHA-256 與單元測試
        └── client/                    # React 18 前端原始碼
            ├── main.tsx               # React 掛載與 Service Worker 註冊
            ├── OmniCitadelApp.tsx     # OmniCitadel 主應用 (9 分頁導覽、8 大貨幣列、share_target / relic)
            ├── rpgStore.ts            # RPG 狀態管理、階梯 XP 曲線、SSE 串流與離線同步
            ├── omniInnovations.ts     # 10 大獨創機制核心邏輯
            └── citadel/               # UI 元件 (CollapsibleDeckCard, InnovationsPanel, BattleReportCardModal 等)
```

---

## API 系統總覽

Edge API 運行於 Cloudflare Workers (`esggo-sync-worker/src/worker.ts` 掛載 `src/routes/*`)，前後端共享 TypeBox 契約定義於 `esggo-sync-worker/src/shared/contracts/apiContracts.ts`，完整 API 規格見 `esggo-sync-worker/openapi.yaml` 與 `docs/API.md`。除 `/health` 與公開的 `/api/saas/plans` 外，所有 `/api/*` 端點皆需帶入 `Authorization: Bearer <SUPABASE_JWT>`，並受 **CORS 白名單**、**128KB Payload 上限** 與 **`RateLimiterDO` Durable Objects 限流**（`/api/sync*` 每分鐘 60 次、`/api/gennie*` 每分鐘 10 次）保護。

### 1. 健康檢查與單表同步 / 檢索 (`/health`, `/api/sync*`, `/api/search`)
| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/health` | 節點健康檢查與 Region / NodeId 資訊（免驗證） |
| `POST` | `/api/sync` | 寫入或更新單筆實體（TypeBox AOT 驗證 + `Object.freeze`） |
| `GET` | `/api/sync/:entityType` | 依 `entityType` 查詢單表集合（支援 `limit` 與 `cursor` 游標分頁） |
| `GET` | `/api/sync/export` | 匯出完整同步資料快照 |
| `POST` | `/api/search` | 768 維向量相似度檢索（pgvector `match_omniesggo_entities`） |
| `POST` | `/api/search/semantic` | Workers AI (`@cf/baai/bge-base-en-v1.5`) 文字轉向量語意檢索 |

### 2. 萬能精靈 Workers AI 推理 (`routes/gennie.ts`)
| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/api/gennie/health` | 檢查 `env.AI` 綁定狀態與推論模型資訊 |
| `POST` | `/api/gennie/think` | Cloudflare Workers AI 個人化推理對話（自動整合 pgvector 語意記憶檢索，相容 `/api/sprite/think`） |
| `POST` | `/api/gennie/think/stream` | Server-Sent Events (SSE) 即時串流推理（相容 `/api/sprite/think/stream`） |

### 3. OmniCitadel RPG 系統 API (`/api/rpg/*`)
| 分類 | Method | 端點 | 說明 |
| :--- | :--- | :--- | :--- |
| 角色與成長 | `GET` / `POST` | `/api/rpg/character`、`/api/rpg/xp`、`/api/rpg/checkin`、`/api/rpg/character/worldview` | 角色檔案讀取、經驗值結算、每日簽到與世界觀切換 |
| 任務與習慣 | `GET` / `POST` | `/api/rpg/tasks`、`/api/rpg/habits`、`/api/rpg/habits/:id/checkin` | 特急件任務與習慣養成打卡同步 |
| 日記與記憶 | `GET` / `POST` | `/api/rpg/diary`、`/api/rpg/memories` | 主堡日誌與第二大腦記憶寫入讀取 |
| 寶庫與圖鑑 | `GET` / `POST` | `/api/rpg/achievements`、`items`、`cards`、`fragments`、`skills`、`buildings`、`badges`、`titles`、`milestones`、`commitments`、`catalog` | 成就、道具、TCG 卡牌、碎片、技能、建築、稱號與承諾契約同步 |
| 社群與世界觀 | `GET` / `POST` | `/api/rpg/community`、`/api/rpg/community/share`、`/api/rpg/worldviews` | 社群戰報分享與世界觀目錄 |
| 萬能精靈與創新機制 | `GET` / `POST` | `/api/rpg/gennie/insights`、`/api/rpg/gennie/realize`、`/api/rpg/entropy-alchemy`、`/api/rpg/agent-dispatch` | 萬能精靈洞察具現化、熵減煉金結算與 AI 代理背景分派 |

### 4. JunAiKey、SaaS 與錯誤遙測 (`routes/junaikey.ts`, `routes/saas.ts`, `routes/telemetry.ts`)
| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/api/junaikey/health`、`/api/junaikey/cost` | JunAiKey 核心服務健康狀態與 AI 邊緣成本統計 |
| `GET` / `POST` | `/api/junaikey/modules`、`/api/junaikey/modules/:moduleId` | 模組狀態查詢與觸發 |
| `POST` / `GET` | `/api/junaikey/flow`、`/api/junaikey/flow/:requestId` | 啟動與追蹤跨模組編排流程 |
| `GET` | `/api/saas/plans`、`/api/saas/account` | 公開 SaaS 方案列表與帳號配額查詢（`/account` 需 JWT） |
| `POST` | `/api/logs/error` | 前端結構化錯誤／警告遙測上報（受 `ErrorLogReportSchema` 契約驗證） |

---

## 環境變數與 Secrets

請勿將 `.env`、`esggo-sync-worker/.dev.vars` 或 `secret-vault/` 提交至版控（已列入 `.gitignore`）。

| 位置 | 變數名稱 | 用途 |
| :--- | :--- | :--- |
| 根目錄 `.env` | `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` / `CLOUDFLARE_API_TOKEN` | 本地開發與部署憑證來源 |
| `esggo-sync-worker/.dev.vars` | 同上（由 `npm run env:sync` 自動同步生成） | `wrangler dev` 本地 Worker 執行環境 |
| `wrangler.toml` `[vars]` | `REGION` / `NODE_ID` / `SUPABASE_URL` / `ALLOWED_ORIGINS` | 邊緣節點與 CORS 白名單設定 |
| Worker Secrets / GitHub Secrets | `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_ANON_KEY` / `CLOUDFLARE_API_TOKEN` | 線上 Worker 執行與 CI/CD 部署 |

---

## 快速開始、驗證與部署

所有常用指令皆已整合至根目錄 `package.json`：

```bash
# 1. 安裝依賴並同步本地環境變數 (.env -> esggo-sync-worker/.dev.vars)
npm --prefix esggo-sync-worker install
npm run env:sync

# 2. 啟動本地開發伺服器 (Cloudflare Workers + Vite)
npm run dev

# 3. 建置 CSS 與 React 前端輸出至 frontend/dist
npm run build

# 4. 執行 7 道完整品質閘門 (TypeScript, Vitest, Tailwind CSS, Vite React, Schema 基線/現況/相容性)
npm run verify:all

# 5. 執行 16 項 Playwright E2E 測試 (API 守衛、3 視窗 RWD、9 分頁 AI 聊天室與折疊持久化)
npm run test:e2e

# 6. 執行線上環境冒煙測試 (/health, /api/sync, /api/rpg/character, /api/gennie/think)
npm run smoke:prod

# 7. 部署 Cloudflare Worker
npm run deploy
```

### JunAikey 萬能永憶成長層 (Windows)
Windows 環境執行 `.sh` 腳本請使用 **Git Bash**（避免呼叫 WSL）：

```bash
npm run junaikey:awaken
npm run junaikey:doctor
```

---

## 全域快捷鍵與導覽控制

- `Alt + 1` ~ `Alt + 9`：依序切換 9 大對稱主分頁（`Alt+5` 直達中央 **萬能精靈 AI 聊天室**）
- `⌘K` / `Ctrl + K`：開啟指令面板（快速跳轉分頁、收合/展開 8 大貨幣狀態列、觸發檢視）
- `Alt + R` / `Alt + C` / `Alt + F` / `Alt + I`：快速觸發常用視圖與四重形態切換
- 萬能精靈聊天室斜線指令：`/junaikey`、`/junaikey doctor`、`/junaikey modules`、`/junaikey cost`、`/junaikey flow <目標>`、`/junaikey locks`（七鎖即時健檢）、`/junaikey audit`（5T 稽核快篩）

---

## 擴充新實體（3 步驟免 Migration）

1. 在 `esggo-sync-worker/src/domain/registry.ts` 定義新 `MetaSchema` 並註冊至 `EntityTypeSchema`、`META_SCHEMAS`、`ENVELOPE_SCHEMAS` 與 `COMPILED_VALIDATORS`。
2. 在 `esggo-sync-worker/src/domain/__tests__/registry.test.ts` 補上邊界測試並執行 `npm run verify:all` 更新與驗證 Schema 相容性。
3. 前端透過 `useSyncByType(client, '<new_type>')` 掛載即可同步寫入 `omniesggo_master`。
