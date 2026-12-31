# JunAiKey Dashboard — 《萬能元鑰・始源》OmniCitadel

> **RPG 式個人生產力作業系統**：OmniCitadel PWA（React 18 + Vite 7 + Tailwind）× Cloudflare Workers 邊緣 API（Hono + Workers AI + Durable Objects + Queues）× Supabase 單表多實體同步（`omniesggo_master` + RLS + Realtime + Storage + Edge Functions）。
>
> 遵循 **5T 協議**（真 Truth、善 Goodness、美 Beauty、信 Trust、通 Transferful）：TypeBox 強契約、`neverthrow` 顯式錯誤、SHA-256 Merkle 校驗、離線優先 PWA 與 PR-ONLY 治理。

[![CI / CD — Sync Worker](https://github.com/DingJun1028/JunAiKey-Dashboard/actions/workflows/deploy.yml/badge.svg)](https://github.com/DingJun1028/JunAiKey-Dashboard/actions/workflows/deploy.yml)
[![GitHub Pages](https://github.com/DingJun1028/JunAiKey-Dashboard/actions/workflows/pages.yml/badge.svg)](https://github.com/DingJun1028/JunAiKey-Dashboard/actions/workflows/pages.yml)

---

## 目錄

1. [線上環境](#線上環境)
2. [四大使用者介面](#四大使用者介面)
3. [OmniCitadel 主城功能總覽](#omnicitadel-主城功能總覽)
4. [核心特色與獨創機制](#核心特色與獨創機制)
5. [系統架構](#系統架構)
6. [資料模型：8 個 entityType × 12 Omni 模組](#資料模型8-個-entitytype--12-omni-模組)
7. [Edge API（Cloudflare Workers）](#edge-apicloudflare-workers)
8. [Supabase 平台](#supabase-平台)
9. [PWA、離線與 Service Worker](#pwa離線與-service-worker)
10. [跨頁橋接（BroadcastChannel）](#跨頁橋接broadcastchannel)
11. [目錄結構](#目錄結構)
12. [環境需求與環境變數](#環境需求與環境變數)
13. [快速開始](#快速開始)
14. [品質閘門與測試](#品質閘門與測試)
15. [CI/CD 與部署](#cicd-與部署)
16. [治理：PR-ONLY 紅線與 AI 代理規則](#治理pr-only-紅線與-ai-代理規則)
17. [擴充新實體（免 Migration）](#擴充新實體免-migration)
18. [快捷鍵與斜線指令](#快捷鍵與斜線指令)
19. [維運與回滾](#維運與回滾)
20. [疑難排解](#疑難排解)
21. [文件索引](#文件索引)
22. [相關專案](#相關專案)
23. [授權與致謝](#授權與致謝)

---

## 線上環境

| 服務 | 網址 |
| :--- | :--- |
| OmniCitadel 主城（GitHub Pages PWA） | https://dingjun1028.github.io/JunAiKey-Dashboard/ |
| junaikeyOS 桌面啟動器 | https://dingjun1028.github.io/JunAiKey-Dashboard/os.html |
| OmniManga 萬能漫畫 | https://dingjun1028.github.io/JunAiKey-Dashboard/omnimanga.html |
| Edge API（Cloudflare Workers） | https://omniesggo-sync-worker.dingjunhong1028.workers.dev |
| Edge API 健康檢查 | `GET https://omniesggo-sync-worker.dingjunhong1028.workers.dev/health` |
| Supabase Edge Function 健康檢查 | `GET https://achguefnmctyfprajdsl.supabase.co/functions/v1/omni-cloud-hub/health` |
| 隱私權政策／服務條款 | [`privacy.html`](https://dingjun1028.github.io/JunAiKey-Dashboard/privacy.html)／[`terms.html`](https://dingjun1028.github.io/JunAiKey-Dashboard/terms.html) |

---

## 四大使用者介面

| 介面 | 檔案 | 說明 |
| :--- | :--- | :--- |
| **主城 OmniCitadel** | `frontend/index.html` → `esggo-sync-worker/src/client/`（Vite 建置至 `frontend/dist/`） | 9 分頁 RPG 生產力工作台、萬能精靈 AI 聊天室、OmniCard_TCG、第二大腦 |
| **junaikeyOS** | `frontend/os.html` | 視窗化桌面啟動器（可拖曳／縮放視窗、工作列、淺深色、雙語），內含 OmniGennie RPG、SyncWorkbench 與 OmniManga 視窗啟動器，已改用本地 `css/tailwind.css` 與 `./sw.js` |
| **OmniManga 萬能漫畫** | `frontend/omnimanga.html` | 《萬能元鑰・始源》互動漫畫閱讀器（自動播放、翻頁音效），換話時廣播閱讀進度至主城 |
| **Edge API** | `esggo-sync-worker/src/` | Hono 路由、Workers AI 推理、單表同步、RPG API；`/api/junaikey/*` 提供 JunAiKey 核心服務 |

其他靜態頁：`ai-chat.html`（AI 對話測試頁，已移除舊版 Tailwind v2 CDN 改用本地 `css/tailwind.css` 並對齊 V3 令牌）、`404.html`、`privacy.html`、`terms.html`、`robots.txt`、`sitemap.xml`、`manifest.json`、`art/`（英雄與精靈 WebP 立繪）、`cards/`（20 張 OmniCard_TCG 實繪 WebP 卡面）。

---

## OmniCitadel 主城功能總覽

採 **V3 融合版雙軌主題（預設 `data-theme="v3-light"` 暖象牙羊皮紙 `#FFF9ED`，可右上 `☀️/🌙` 切換回 `data-theme="v1-dark"` 深色聖殿，偏好存於 `localStorage['junaikey_ui_theme_v3']`）＋ 底部 9 分頁對稱導覽**（4 頁 + 中央「萬能精靈」+ 4 頁），搭配 **8 大貨幣可收合狀態列**、**`CollapsibleDeckCard` 折疊卡片系統** 與 **跨頁／列印不截斷規則**（`.no-break-inside`、`@media print`）。行動版以 `dvh`／`svh` 安全高度實作單手操作，彈窗統一使用 `svh` 避免網址列伸縮造成裁切。所有模組可離線透過 `localStorage` + `IndexedDB` + Service Worker 運作，登入後與 Cloudflare Workers AI 及 Supabase 同步。

### 九大對稱主導覽分頁（`Alt+1` ~ `Alt+9`）

| 分頁 | 快捷鍵 | 功能 |
| :--- | :--- | :--- |
| **主堡中樞 (`hub`)** | `Alt+1` | 每日燈塔校準、連續天數倍率、英雄等級與五維 (`STR/INT/VIT/CHA/WIS`)、今日聚焦與神域總覽；新手導覽 6 話一頁式 4 格漫畫（支援 PNG 下載／儲存與四重編碼陣營框）及畢業免費 3 連抽獎勵包 (`OnboardingComicModal`／`OnboardingRewardModal`) |
| **特急件 (`quests`)** | `Alt+2` | 艾森豪四象限 (`Q1`–`Q4`)、任務星盤印記自動偵測、每日習慣連鎖打卡、OmniCard_TCG 遭遇戰 (`TcgEncounterModal`，含被動協同徽章) |
| **奉獻契約 (`oaths`)** | `Alt+3` | 承諾立約與兌現、冥河破緘儀式、公開見證分享與 5T 雜湊戰報卡 (`BattleReportCardModal`) |
| **神域建設 (`domains`)** | `Alt+4` | 四大神域被動建築（奧林匹斯燈塔、瓦爾哈拉反應爐、星辰古國方尖碑、高天原千本鳥居）擴建與 8 小時離線巡航收割 |
| **萬能精靈 (`gennie`，中央主鍵)** | `Alt+5` | AI 聊天室：戰術雷達 4 快捷晶片（最佳策略／下一步／戰況結算／卡牌解析）、Workers AI SSE 串流、每則回覆「複製／轉任務／存智庫／銘刻」4 鍵行動列、進化階段 |
| **萬能智庫 (`chronicle`)** | `Alt+6` | OmniNote 筆記編撰器（Workers AI 摘要潤飾 + `#OmniTag`）、第二大腦 RAG 問答、每日筆記 × 月曆 × 智慧提醒、主堡日誌 |
| **英雄星盤 (`starchart`)** | `Alt+7` | HERO-01 荷米斯本命 60 技能三系星盤，以及雅典娜／機甲索爾／量子拉／天照大御神血誓雙星盤 |
| **聖典寶庫 (`seals`)** | `Alt+8` | 子分頁 `runes`（6 格異界符文）、`codex`（星輝召喚門 + OmniCard_TCG 124 張正典收藏冊，含 **44 組四重無障礙編碼陣營框** `tcgFactionFrames.ts`／`FactionFrameBadge.tsx`、canonical 正典卡框與雙版卡背、SVG 紋章徽記置於插畫下方，並支援 OmniUIX／RWDUIX 空間打磨）、`seals`（48 印記與無字天書 12 卷）、`archive`（知識卡與時空迴聲）、`citadel`（貨幣曲線與 10 大機制調諧） |
| **系統中心 (`settings`)** | `Alt+9` | 熵減煉金與 Merkle Root (`SHA-256`) 驗證、世界觀鍛造、雙語（繁中／EN）與四重形態 (`Alt+F`)、SVG 圖示說明中心 (`IconGuideModal`)、Supabase 雲端模組 (`SupabaseCloudModal`) |

### 可收合卡片與 8 大貨幣狀態列

- `CollapsibleDeckCard.tsx`：各區塊可獨立展開／收合，頂部一鍵「全部收合／全部展開」，收合時顯示摘要與徽章。
- 8 大貨幣狀態列可一鍵收合並持久化，亦可於指令面板（`⌘K`／`Ctrl+K`）切換。

### 深層連結與分享接收

| 參數 | 行為 |
| :--- | :--- |
| `?relic=lamp` | 開啟專注番茄鐘 |
| `?relic=quest` | 開啟加密特急件焦點任務 |
| `?relic=vault` | 開啟聖典寶庫（符文與 124 卡圖鑑） |
| `?share_title=&share_text=&share_url=` | PWA `share_target` 接收外部分享進入隨手記與萬能智庫 |

---

## 核心特色與獨創機制

### RPG 養成與萬能精靈

- **五維屬性與動態 XP 曲線**：`xpRequiredForHeroLevel`／`xpRequiredForGennieLevel` 階梯曲線與連勝倍率 `computeStreakXpMultiplier`。
- **萬能精靈 (OmniGennie)**：`POST /api/gennie/think` 與 SSE `POST /api/gennie/think/stream`，隨經驗值進化（`萬能微光` → `維度使徒` → `創世元鑰`）。

### 10 大獨創機制（`omniInnovations.ts`／`InnovationsPanel.tsx`）

1. **熵減煉金爐**：擱置任務鍛造為經驗結晶（`POST /api/rpg/entropy-alchemy`）。
2. **效價天氣系統**：依精力效價切換工作台光影主題（`data-weather`）。
3. **跨分頁與跨裝置接力**：同源 `BroadcastChannel` + Supabase Realtime。
4. **語音轉 TCG 卡牌**：口述或筆記封裝為 `tcg_card` 知識卡。
5. **業力因果時間軸**：回溯任務交付、煉金與里程碑。
6. **非同步協力週 Boss**：團隊累積任務傷害共同討伐。
7. **AI 代理分派**：`POST /api/rpg/agent-dispatch`。
8. **生理節律難度調諧器**：依當地時段調整任務負荷建議。
9. **實體聖物深層連結**：QR／NFC `?relic=`。
10. **SVG 五維雷達戰報與 5T 雜湊浮水印**：附 `5T-XXXXXXXX` 驗證指紋。

### 異界符文系統（6 格 APP 串接插槽）

- 內建 **Gmail**、**Google Calendar**（`.ics` 匯出）、**Notion**、**GitHub**、**Google Drive**、**Cloudflare Edge** 6 枚符文，並可自訂鑄造 (`forgeCustomRune`)。
- 共鳴加成 (`computeRuneResonance`)：1 槽 `+2` 碎片；2–3 槽 `+5%` XP；4–5 槽 `+10%` XP；6 槽全滿 `+20%` XP、`+10` 碎片並觸發「萬能元鑰覺醒」。
- 觸發時可自動派發特急件 (`autoCreateQuest`)、寫入主堡日誌 (`autoChronicle`) 並提升 `LUK`（`omniCoreKernel.ts`）。

### 邊緣防線與強契約資料流

- **單表多實體 `omniesggo_master`**：8 個高內聚 `entityType` 承載 12 個 Omni 模組。
- **TypeBox AOT + `neverthrow`**：前後端共用契約（`src/shared/contracts/apiContracts.ts`、`src/domain/registry.ts`），寫入前 `Object.freeze()` 與 SHA-256 Merkle 校驗。
- **多層防護**：Hono CORS 白名單 → `supabaseAuthMiddleware` JWT 驗票 → `RateLimiterDO`（Durable Objects SQLite 滑動視窗）→ 128KB Payload 上限 → Supabase RLS。

---

## 系統架構

```mermaid
flowchart TD
  subgraph Client["瀏覽器（GitHub Pages）"]
    A["主城 index.html（React 18 PWA）"]
    B["junaikeyOS os.html"]
    C["OmniManga omnimanga.html"]
    SW["Service Worker sw.js（預快取 + Background Sync）"]
  end
  C -- "BroadcastChannel manga_progress" --> A
  A -- "BroadcastChannel rpg_snapshot" --> B
  A -- "Bearer JWT + TypeBox Envelope" --> W
  subgraph CF["Cloudflare Workers（esggo-sync-worker）"]
    W["Hono 路由 + CORS + 128KB 上限"]
    RL["RateLimiterDO（Durable Objects）"]
    AI["Workers AI（env.AI）"]
    Q["Queue omniesggo-sync-events"]
    CRON["Cron 0 16 * * *"]
  end
  W --> RL
  W --> AI
  W --> Q
  subgraph SB["Supabase（achguefnmctyfprajdsl）"]
    PG["Postgres omniesggo_master + RLS + pgvector"]
    RT["Realtime"]
    ST["Storage（4 buckets）"]
    AU["Auth（JWT）"]
    EF["Edge Functions"]
  end
  W --> PG
  A -- "Realtime 訂閱" --> RT
  A -- "supabase-js" --> EF
```

```text
POST /api/sync                  ──► TypeBox AOT 驗證 + Object.freeze() ──► omniesggo_master
GET  /api/sync/:entityType      ──► 依 entityType 讀取（limit / cursor 分頁）
POST /api/gennie/think(/stream) ──► Workers AI 推理（SSE 串流）
/api/rpg/*                      ──► 角色、任務、習慣、煉金、代理分派
SYNC_QUEUE                      ──► omniesggo-sync-events（batch 25、timeout 5s、retries 3）
scheduled Cron 0 16 * * *       ──► 每日熵減排程（UTC 16:00 = 台北 00:00）
```

---

## 資料模型：8 個 entityType × 12 Omni 模組

| `entityType` | 承載模組 | 用途與欄位 |
| :--- | :--- | :--- |
| `quest_dispatch` | OmniAction, OmniCoord | 特急件任務：狀態 (`todo`/`in_progress`/`done`/`alchemized`)、`quadrant`、RPG 屬性與 XP／碎片 |
| `economy_pulse` | OmniPerception, OmniGovern | 五大貨幣曲線 (`shards`/`starlight`/`soulEnergy`/`omniElementShards`/`starChartShards`) 與 ESG 指標（強制 `sourceOrigin`） |
| `citadel_layout` | OmniAdapt, OmniCreate | 佈局 (`bento`/`canvas`/`pwa_mobile`)、`weatherTheme`、`relicShortcut`、`locked` |
| `omnicard_tcg` | OmniCreate, OmniLearning | 卡牌（`cardCode`、`expansion`、`C`–`SEC` 稀有度、`summonSource`、`ownedCount`） |
| `karma_truth_log` | OmniGovern, OmniMemory | 5T 真相鎖與稽核軌跡（`TRUTH_LOCK`/`ALCHEMY`/`SUMMON`、`5T-XXXXXXXX`） |
| `second_brain` | OmniMemory, OmniCognition, OmniEmotion | `semantic` 筆記、`episodic` 隨手記、`chronicle` 日誌、`emotion` 效價快照 |
| `rune_gennie_signal` | OmniComm, OmniPerception | `otherworld_rune`、`gennie_sse`、`broadcast_relay` |
| `entropy_evolution` | OmniEvolve, OmniLearning | 每週熵減、星輝召喚數、週 Boss 傷害、`entropyScore` |

> `omniesggo_master` 以 `user_id` + RLS 做資料隔離；`user_id IS NULL` 的列為系統保留資料（僅 service role 可寫）。

---

## Edge API（Cloudflare Workers）

入口 `esggo-sync-worker/src/index.ts`（`fetch` / `queue` / `scheduled` / `RateLimiterDO`），路由主程式 `src/worker.ts` 掛載 `src/routes/*`。完整規格見 [`esggo-sync-worker/openapi.yaml`](esggo-sync-worker/openapi.yaml) 與 [`docs/API.md`](docs/API.md)。

- 除 `/health` 與 `/api/saas/plans` 外，所有 `/api/*` 需 `Authorization: Bearer <SUPABASE_JWT>`。
- 限流：`/api/sync*` 每分鐘 60 次、`/api/gennie*` 每分鐘 10 次（`RateLimiterDO`）。
- CORS 白名單（`wrangler.toml` `ALLOWED_ORIGINS`）：`https://dingjun1028.github.io`、`https://app.esggo.co`、`https://sync.esggo.co`、`https://esggo.co`、`http://localhost:5173`。

### 健康檢查、同步與檢索

| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/health` | 節點健康與 Region／NodeId（免驗證） |
| `POST` | `/api/sync` | 寫入／更新單筆實體 |
| `GET` | `/api/sync/:entityType` | 依類型查詢（`limit`、`cursor`） |
| `GET` | `/api/sync/export` | 匯出完整同步快照 |
| `POST` | `/api/search` | 768 維向量檢索（pgvector `match_omniesggo_entities`） |
| `POST` | `/api/search/semantic` | Workers AI (`@cf/baai/bge-base-en-v1.5`) 文字轉向量語意檢索 |
| `POST` | `/api/search/backfill` | 既有資料向量回填 |

### 萬能精靈推理（`routes/gennie.ts`）

| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/api/gennie/health` | `env.AI` 綁定與模型資訊 |
| `POST` | `/api/gennie/think` | 個人化推理（整合 pgvector 記憶檢索） |
| `POST` | `/api/gennie/think/stream` | SSE 串流推理 |
| `POST` | `/api/sprite/think`、`/api/sprite/think/stream` | 相容別名 |

### RPG 系統（`/api/rpg/*`）

| 分類 | 端點 |
| :--- | :--- |
| 角色與成長 | `GET /character`、`POST /xp`、`POST /checkin`、`POST /character/worldview` |
| 任務與習慣 | `GET/POST /tasks`、`PATCH /tasks/:id`、`GET/POST /habits`、`POST /habits/:id/checkin` |
| 日記與記憶 | `GET/POST /diary`、`GET/POST /memories` |
| 寶庫與圖鑑 | `GET/POST` `/achievements`、`/items`、`/cards`、`/fragments`、`/skills`、`/buildings`、`/badges`、`/titles`、`/milestones`、`/commitments`；`GET /catalog` |
| 社群與世界觀 | `GET /community`、`POST /community/share`、`GET/POST /worldviews` |
| 精靈與創新機制 | `GET /gennie/insights`、`POST /gennie/realize`、`GET /sprite/insights`、`POST /sprite/realize`、`POST /entropy-alchemy`、`POST /agent-dispatch` |

### JunAiKey、SaaS 與遙測

| Method | 端點 | 說明 |
| :--- | :--- | :--- |
| `GET` | `/api/junaikey/health`、`/cost`、`/capabilities` | 核心服務健康、AI 成本統計、能力清單 |
| `GET` / `POST` | `/api/junaikey/modules`、`/modules/:moduleId` | 模組狀態查詢與觸發 |
| `POST` / `GET` | `/api/junaikey/flow`、`/flow/:requestId` | 跨模組編排流程 |
| `GET` | `/api/saas/plans`（公開）、`/api/saas/account`（需 JWT） | 方案、配額與會員狀態 |
| `GET` / `PATCH` | `/api/saas/admin/members`、`/api/saas/admin/members/:memberId` | 會員升降級與狀態管理（限 `owner`／`admin` 角色） |
| `POST` | `/api/logs/error` | 前端錯誤遙測（`ErrorLogReportSchema`） |

---

## Supabase 平台

專案 ref：`achguefnmctyfprajdsl`。

### Postgres 與 Migrations

`esggo-sync-worker/supabase/migrations/`（版控中的近期 migration）：

| 檔案 | 內容 |
| :--- | :--- |
| `20261227000100_omniesggo_master_user_id_rls.sql` | `omniesggo_master.user_id` + 每使用者 RLS |
| `20261227000200_security_advisor_hardening.sql` | 6 個函式 `search_path` 固定與權限收斂 |
| `20261227000300_storage_rls_hardening.sql` | Storage 政策強化 |
| `20261227000400_storage_rls_initplan_perf.sql` | Storage 政策 `TO authenticated` + `(SELECT auth.uid())` InitPlan 優化 |
| `20261227000500_membership_status_profiles.sql` | `profiles` 會員等級／狀態欄位、保護觸發器與 `TO authenticated` RLS 收斂 |
| `20261228000100_drop_duplicate_indexes_draft.sql` | 已套用（prod version `20261228011347`）：移除 6 組重複索引 |
| `20261228000200_rls_initplan_and_policy_perf.sql` | 已套用（prod version `20261228013245`）：RLS `auth.uid()` InitPlan 與 multiple_permissive_policies 效能優化 |
| `20261228000300_move_postgis_to_extensions.sql` | 已套用（prod version `20261228120634`）：PostGIS 搬移至 `extensions` schema，含安全護欄與交易內回滾 |

`esggo-sync-worker/supabase/migration.sql` 為初始單表結構參考。上述 8 支已全部套用至 Production（可用 Supabase `list_migrations` 核對）。

### Storage Buckets

| Bucket | 可見性 | 政策 |
| :--- | :--- | :--- |
| `esg-files` | private | 僅 `authenticated` 存取自身 `<uid>/` 資料夾 |
| `note-attachments` | public read | 寫入／刪除僅限 `authenticated` 自身資料夾 |
| `omni-citadel-vault` | private | 僅 `authenticated` 自身資料夾 |
| `omniesggo-assets` | private | 僅 `authenticated` 自身資料夾 |

### Edge Functions

| 函式 | 位置 | 說明 |
| :--- | :--- | :--- |
| `omni-cloud-hub` | `esggo-sync-worker/supabase/functions/omni-cloud-hub/` | `GET /health`（公開）、`POST /ai-digest`、`POST /weekly-report`（需使用者 JWT，未授權回 401）；回應含 `saved`／`saveError`／`warnings` |
| `sync-webhook` | `esggo-sync-worker/supabase/functions/sync-webhook/` | 以 `SYNC_WEBHOOK_SECRET` 常數時間比對驗證的同步 Webhook |

Production 另部署 `docs-render`、`ai-run`、`team-invite`（原始碼不在本倉庫）。

### 安全狀態與待辦

- PostGIS 已搬移至 `extensions` schema（migration `20261228000300`），原 `public.spatial_ref_sys` 未啟用 RLS、`extension_in_public` 與 `st_estimatedextent` 可執行性警告已解除。其餘已知 Security Advisor 項目：SECURITY DEFINER 函式可執行性警告、`rls_enabled_no_policy`。詳見 [Supabase Database Linter](https://supabase.com/docs/guides/database/database-linter)。
- **需手動**：啟用洩漏密碼防護（`auth_leaked_password_protection`）→ [Auth Providers 設定](https://supabase.com/dashboard/project/achguefnmctyfprajdsl/auth/providers)。

---

## PWA、離線與 Service Worker

- **Manifest**（`frontend/manifest.json`）：`display_override`、`shortcuts`、`share_target`、192／512／1024 圖示。
- **Service Worker**（`frontend/sw.js`）：
  - `CORE_ASSETS`（`./`、`index.html`、`os.html`、`manifest.json`、`icon-512.png`）＋ 建置時注入的 `PRECACHE_ASSETS`。
  - Pages 建置時由 [`inject-sw-precache.mjs`](esggo-sync-worker/scripts/inject-sw-precache.mjs) 掃描 `_site` 的 JS／CSS／圖示（排除 `.map`），並把快取名稱改寫為 `omnicitadel-vNN-<8 碼內容雜湊>`，內容一變即自動失效舊快取；缺少 `/*__PRECACHE_ASSETS__*/` 標記時 fail-closed。
  - `omnicitadel-hlc-sync` Background Sync 佇列。
- **樣式**：所有頁面使用建置產物 `css/tailwind.css`（由 `esggo-sync-worker/public/output.css` 複製），Tailwind `content` 掃描 `src/client/**/*.tsx`、`src/**/*.html` 與 `frontend/*.html`。新增 Tailwind class 後請執行 `npm run build:css` 並提交 `output.css`。

---

## 跨頁橋接（BroadcastChannel）

頻道名稱：`omnikey-unified-bridge`。

| 訊息 `type` | 發送端 | 接收端 | 備援儲存 |
| :--- | :--- | :--- | :--- |
| `rpg_snapshot` | `rpgStore.ts`（主城狀態變動） | `SyncWorkbench.tsx`、junaikeyOS | localStorage 橋接快照 |
| `manga_progress` | `omnimanga.html`（換話時） | 主城 SyncWorkbench（RPG 橋接 KPI 卡） | localStorage `omnimanga_progress_v1` |

接收端須對訊息做結構驗證，不合法即丟棄（fail-closed）。

---

## 目錄結構

```text
JunAiKey-Dashboard/
├── AGENTS.md                         # AI 代理協作與 PR-ONLY 紅線（強制）
├── README.md                         # 本文件
├── CHANGELOG.md / FINAL_REPORT.md    # 歷史版本紀錄與交付報告
├── package.json                      # 根目錄統一腳本（轉呼叫 esggo-sync-worker）
├── init-sync-stack.sh                # 同步堆疊初始化腳本
├── docs/                             # 手冊、白皮書、API、架構盤點、方法庫（memory/METHODS.md）
├── scripts/
│   ├── sync-env.mjs                  # .env → esggo-sync-worker/.dev.vars
│   ├── junaikey.sh                   # JunAiKey 成長層 CLI 包裝（Windows 用 Git Bash）
│   ├── junaikey-loop.mjs             # 跨平台自主閉環（僅唯讀／本機驗證，紅線禁區不自動執行）
│   ├── quick_capture.sh              # 隨手記快速擷取
│   └── smoke-test.mjs                # 根目錄冒煙測試
├── frontend/                         # GitHub Pages 靜態資源
│   ├── index.html / os.html / omnimanga.html / ai-chat.html
│   ├── 404.html / privacy.html / terms.html / robots.txt / sitemap.xml
│   ├── manifest.json / sw.js / icon-*.png / art/
│   └── dist/                         # Vite 建置輸出（React 主城）
├── .github/workflows/
│   ├── deploy.yml                    # Typecheck & Vitest → Worker 部署 → 冒煙測試
│   └── pages.yml                     # Tailwind + Vite 建置 → SW 預快取注入 → Pages 部署
└── esggo-sync-worker/                # Cloudflare Worker + React 前端核心
    ├── wrangler.toml                 # AI、Queues、RateLimiterDO、Cron、Observability
    ├── openapi.yaml / RUNBOOK.md / presentation.html
    ├── tailwind.config.js / vite.config.ts / vitest.config.ts / playwright.config.ts
    ├── schemas/                      # baseline / current schema（向後相容閘門）
    ├── e2e/smoke.spec.ts             # Playwright E2E
    ├── public/output.css             # Tailwind 建置產物（需提交）
    ├── scripts/                      # verify-all、schema 匯出／比對、smoke、deploy、bench、SW 注入
    ├── supabase/                     # migration.sql、migrations/、functions/
    └── src/
        ├── index.ts / worker.ts      # Worker 入口與 Hono 主程式
        ├── authMiddleware.ts / rateLimitMiddleware.ts / rateLimiterDO.ts
        ├── routes/                   # gennie、junaikey、rpgAlchemy、saas、telemetry
        ├── middleware/               # syncLogger、idempotency
        ├── services/ / shared/contracts/ / domain/
        ├── *.test.ts                 # Vitest 單元與邊界測試
        └── client/                   # React 18 前端（OmniCitadelApp、rpgStore、SyncWorkbench、citadel/ UI）
```

---

## 環境需求與環境變數

**需求**：Node.js 22（CI 使用 22）、npm；部署 Worker 需 Wrangler（已列 devDependency）與 Cloudflare 帳號；選用 Supabase CLI／Deno 以本機開發 Edge Functions。

> 請勿提交 `.env`、`esggo-sync-worker/.dev.vars` 或 `secret-vault/`（已列入 `.gitignore`）。

| 位置 | 變數 | 用途 |
| :--- | :--- | :--- |
| 根目錄 `.env` | `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`CLOUDFLARE_API_TOKEN` | 本地開發與部署憑證來源 |
| `esggo-sync-worker/.dev.vars` | 同上（`npm run env:sync` 生成） | `wrangler dev` |
| `wrangler.toml` `[vars]` | `REGION`、`NODE_ID`、`SUPABASE_URL`、`ALLOWED_ORIGINS` | 節點資訊與 CORS 白名單 |
| Worker Secrets | `SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_ANON_KEY` 等 | 線上 Worker |
| GitHub Actions Secrets | `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` | `deploy.yml` 部署 |
| Supabase Function Secrets | `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SYNC_WEBHOOK_SECRET` | Edge Functions |

---

## 快速開始

```bash
git clone https://github.com/DingJun1028/JunAiKey-Dashboard.git
cd JunAiKey-Dashboard

# 1. 安裝依賴並同步本地環境變數
npm --prefix esggo-sync-worker install
npm run env:sync

# 2. 本地開發（wrangler dev）
npm run dev

# 3. 建置 Tailwind CSS 與 React 主城（輸出至 frontend/dist）
npm run build

# 4. 6/6 品質閘門
npm run verify:all
```

根目錄腳本一覽：

| 指令 | 說明 |
| :--- | :--- |
| `npm run dev` | `wrangler dev` |
| `npm run build` / `build:css` / `build:react` | Tailwind + Vite 建置 |
| `npm run typecheck` / `test` / `verify` | TypeScript、Vitest、兩者合併 |
| `npm run verify:all` | 6 道品質閘門 |
| `npm run test:e2e` | Playwright E2E |
| `npm run smoke` / `smoke:prod` | 本機／正式環境冒煙測試 |
| `npm run deploy` | `wrangler deploy`（⚠️ 需人工核准，見治理章節） |
| `npm run junaikey:loop` | 跨平台自主閉環 |
| `npm run junaikey:awaken` / `junaikey:doctor` | JunAiKey 成長層（腳本使用 Windows Git Bash 路徑；Linux／macOS 請直接執行 `bash scripts/junaikey.sh awaken`） |
| `npm run env:sync` | 同步 `.env` → `.dev.vars` |

---

## 品質閘門與測試

`esggo-sync-worker/scripts/verify-all.mjs`（6/6）：

1. TypeScript strict typecheck（`tsc --noEmit`）
2. Vitest 單元 + 邊界測試
3. Tailwind CSS production build
4. Vite React production build
5. Schema current export（`schemas/current.schema.json`）
6. Schema backward-compat gate（對照 `schemas/baseline.schema.json`）

> ⚠️ 執行檢查前**不可**執行 `npm run schema:baseline`，否則會覆蓋基線使相容性閘門失效。

**E2E**（`e2e/smoke.spec.ts`，共 17 項展開測試）：API 驗證守衛（health／sync／rpg／gennie／saas）、`os.html` 與主城 RWD 無水平溢出、9 分頁萬能精靈聊天室流程、貨幣列與指令面板、戰報卡彈窗、OmniNote 知識分身閉環。對已上線環境執行時可傳入 `E2E_BASE_URL`（設定後會自動跳過啟動本地 `wrangler dev`，且頁面等待改用 `domcontentloaded` 避免外部字體／CDN 逾時）：

```bash
E2E_BASE_URL=https://omniesggo-sync-worker.dingjunhong1028.workers.dev npm run test:e2e
```

---

## CI/CD 與部署

| Workflow | 觸發 | 內容 |
| :--- | :--- | :--- |
| `deploy.yml`（CI / CD — omniesggo_master Sync Worker） | push／PR 至 `main`、手動 | `Typecheck & Vitest`（含 schema 相容）→ **僅 push 至 `main`** 時部署 Cloudflare Worker → Post-deploy smoke test |
| `pages.yml` | push／PR 至 `main`、手動 | `build`（Tailwind + Vite）→ 組裝 `_site` → 注入 SW 預快取 → **僅 push／手動** 時部署 GitHub Pages |

> **合併進 `main` 會立即自動部署正式 Worker 與 Pages**，因此 PR 合併屬紅線，需人工核准。

`main` 分支保護：必過 `Typecheck & Vitest` 與 `build`；禁止 force-push 與刪除。外部檢查：GitGuardian、CodeRabbit。

---

## 治理：PR-ONLY 紅線與 AI 代理規則

完整規則見 [`AGENTS.md`](AGENTS.md) 與 [`docs/ACTIVE_LEARNING_PROTOCOL.md`](docs/ACTIVE_LEARNING_PROTOCOL.md)。

- **禁止未核准自動執行**：`deploy`、production DB migration、密鑰／權限異動、刪除未合併或受保護分支（含 `gh-pages`）、付款、PR 合併。
- **送審前**：於 `esggo-sync-worker/` 執行 `node scripts/verify-all.mjs` 達 6/6。
- **主動學習**：卡關時先查 [`docs/memory/METHODS.md`](docs/memory/METHODS.md)，查無才去敏搜尋；方法使用 ≥5 次且改進 ≥2 次才提議升級為技能。
- **跨面範圍**：`index.html`、`os.html`、`omnimanga.html`、`/api/junaikey/*`、`scripts/junaikey-loop.mjs`。

---

## 擴充新實體（免 Migration）

1. 於 `esggo-sync-worker/src/domain/registry.ts` 定義 `MetaSchema`，註冊至 `EntityTypeSchema`、`META_SCHEMAS`、`ENVELOPE_SCHEMAS`、`COMPILED_VALIDATORS`。
2. 於 `src/domain/__tests__/registry.test.ts` 補邊界測試，執行 `npm run verify:all`（新增欄位須為 `Type.Optional` 以通過向後相容閘門）。
3. 前端以 `useSyncByType(client, '<new_type>')` 掛載即可同步至 `omniesggo_master`。

---

## 快捷鍵與斜線指令

- `Alt+1` ~ `Alt+9`：切換 9 大分頁（`Alt+5` 萬能精靈）
- `⌘K` / `Ctrl+K`：指令面板
- `Alt+R` / `Alt+C` / `Alt+F` / `Alt+I`：常用視圖與四重形態切換
- 萬能精靈斜線指令：`/junaikey`、`/junaikey doctor`、`/junaikey modules`、`/junaikey cost`、`/junaikey flow <目標>`、`/junaikey locks`、`/junaikey audit`

---

## 維運與回滾

詳見 [`esggo-sync-worker/RUNBOOK.md`](esggo-sync-worker/RUNBOOK.md)。

| 動作 | 指令 |
| :--- | :--- |
| 即時日誌 | `npx wrangler tail omniesggo-sync-worker --format=pretty` |
| 部署清單／回滾 | `npx wrangler deployments list`／`npx wrangler rollback` |
| 正式冒煙測試 | `npm run smoke:prod` |
| 效能基準 | `npx tsx esggo-sync-worker/scripts/bench-sync.mjs` |
| Pages 回滾 | revert 對應 commit 並經 PR 合併（勿 force-push `main`） |

---

## 疑難排解

| 症狀 | 處理 |
| :--- | :--- |
| 新 Tailwind class 在線上無效 | 執行 `npm run build:css` 並提交 `esggo-sync-worker/public/output.css` |
| PWA 仍顯示舊版 | SW 快取名稱帶內容雜湊，重新整理兩次或於 DevTools → Application 取消註冊舊 SW |
| `/api/*` 回 401 | 確認帶入有效 Supabase JWT（`Authorization: Bearer`） |
| `/api/*` 回 429 | 觸發 `RateLimiterDO` 限流，稍後重試 |
| CORS 錯誤 | 來源須在 `ALLOWED_ORIGINS` 內 |
| `schema:check` 失敗 | 新欄位改為 `Type.Optional`；勿以 `schema:baseline` 覆蓋基線規避 |
| Windows 執行 `junaikey:*` 失敗 | 安裝 Git for Windows（腳本呼叫 `C:\Program Files\Git\bin\bash.exe`） |

---

## 文件索引

| 文件 | 內容 |
| :--- | :--- |
| [`docs/ART_STYLE_V1_VS_V2.md`](docs/ART_STYLE_V1_VS_V2.md) | V1／V2／V3 融合版美術風格比較與視覺規格 |
| [`docs/ADVENTURER_MANUAL.md`](docs/ADVENTURER_MANUAL.md) | 冒險者手冊（玩家指南） |
| [`docs/TUTORIAL.md`](docs/TUTORIAL.md) | 新手教學 |
| [`docs/OMNIKEY_GAME_GUIDE_WHITEPAPER.md`](docs/OMNIKEY_GAME_GUIDE_WHITEPAPER.md) | 遊戲指南白皮書 |
| [`docs/OMNICARD_TCG_COMPENDIUM.md`](docs/OMNICARD_TCG_COMPENDIUM.md) | OmniCard_TCG 卡牌彙整 |
| [`docs/ICON_DESIGN_PLAN_AND_ADVENTURE_MANUAL.md`](docs/ICON_DESIGN_PLAN_AND_ADVENTURE_MANUAL.md) | 圖示設計規劃 |
| [`docs/OMNIMODULES.md`](docs/OMNIMODULES.md) | 12 Omni 模組說明 |
| [`docs/ARCHITECTURE_FEATURE_INVENTORY.md`](docs/ARCHITECTURE_FEATURE_INVENTORY.md) | 架構與功能盤點 |
| [`docs/API.md`](docs/API.md) | API 說明 |
| [`docs/DEVELOPER_GUIDE.md`](docs/DEVELOPER_GUIDE.md) | 開發者指南 |
| [`docs/BUILD_REPORT.md`](docs/BUILD_REPORT.md) | 建置報告 |
| [`docs/HANDOFF-2026-12-25-omniesggo-8-entities.md`](docs/HANDOFF-2026-12-25-omniesggo-8-entities.md) | 8 實體交接紀錄 |
| [`docs/ACTIVE_LEARNING_PROTOCOL.md`](docs/ACTIVE_LEARNING_PROTOCOL.md) / [`docs/memory/METHODS.md`](docs/memory/METHODS.md) | 主動學習協議與方法庫 |
| [`esggo-sync-worker/README.md`](esggo-sync-worker/README.md) / [`RUNBOOK.md`](esggo-sync-worker/RUNBOOK.md) / [`openapi.yaml`](esggo-sync-worker/openapi.yaml) | Worker 子專案文件 |

---

## 相關專案

- [`DingJun1028/junaikey`](https://github.com/DingJun1028/junaikey)：JunAiKey CLI（`junaikey`／`omnicli`／`omnikey`）與技能庫，提供 `doctor`、`learn` 等成長層指令。

---

## 授權與致謝

- 本倉庫目前**未附 LICENSE 檔**；未經作者書面同意，請勿重新散布或商用。
- 主動學習路由設計參考 MIT 授權之 [`shuo4476-ship-it/muse-active-learning`](https://github.com/shuo4476-ship-it/muse-active-learning)。
- 技術棧：React、Vite、Tailwind CSS、Hono、TypeBox、neverthrow、Cloudflare Workers、Supabase、Chart.js、msgpackr、Playwright、Vitest。
