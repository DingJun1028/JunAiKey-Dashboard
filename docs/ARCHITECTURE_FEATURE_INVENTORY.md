# JunAiKey Dashboard — 程式功能總整理與最佳實踐彙整

本文件盤點目前 **JunAiKey × OmniCitadel** 系統的所有核心模組、前後端架構、資料契約、RPG 經濟與自動化品質閘門，並彙整已落實的工程最佳實踐。

---

## 一、系統架構與技術堆疊總覽

| 層級 | 核心技術 | 職責與邊界 |
| :--- | :--- | :--- |
| **前端 PWA (Web App)** | React 18 + TypeScript + Tailwind CSS v3 + Vite 7 + Service Worker (`sw.js`) | 離線優先工作台（9 分頁對稱導覽 + `CollapsibleDeckCard` 折疊卡片 + 8 大貨幣列）、`BroadcastChannel` 跨分頁同步、`omnicitadel-hlc-sync` 背景佇列、`SyncWorkbench` v2 同步工作台 |
| **Edge API 閘道** | Cloudflare Workers + Hono (`src/routes/*`) + Durable Objects (`RateLimiterDO`) + Workers AI + Queues + Cron | 模組化路由（`gennie` / `junaikey` / `rpgAlchemy` / `saas` / `telemetry`）、JWT 驗票 (`supabaseAuthMiddleware`)、滑動視窗限流、128KB Payload 防護、SSE 串流推理 |
| **領域與共享契約層** | `@sinclair/typebox` (`src/shared/contracts/apiContracts.ts` + `src/domain/registry.ts`) + `neverthrow` + Web Crypto `SHA-256` Merkle + `msgpackr` | 前後端共享 TypeBox API 契約與 8 大實體單一真理來源、寫入前 `Object.freeze()`、HLC 邏輯時鐘與防竄改 Merkle Root |
| **資料與認證層** | Supabase (Postgres `omniesggo_master` + RLS + Realtime + pgvector + Storage + Edge Functions) | 單表多實體持久化、跨裝置 Realtime 訂閱、私密檔案桶與語意向量檢索 |

---

## 二、八大統一資料實體 (v2)

定義於 `esggo-sync-worker/src/domain/registry.ts`，透過 `RouteIncomingSync` 與 `TypeCompiler` 進行零誤差 AOT 驗證：

1. **`quest_dispatch`**：特急件任務調度、狀態 (`todo` / `in_progress` / `done` / `alchemized`)、四象限 (`front` / `back` / `q1`–`q4`)、屬性 (`str`–`luk`) 與 XP/碎片獎勵。
2. **`economy_pulse`**：五大貨幣曲線（`shards`、`starlight`、`soulEnergy`、`omniElementShards`、`starChartShards`）與 ESG 指標，強制 `sourceOrigin` 溯源。
3. **`citadel_layout`**：主堡空間模式 (`bento` / `canvas` / `pwa_mobile`)、效價氣象 (`weatherTheme`)、聖物連結 (`lamp` / `quest` / `vault`) 與防誤觸鎖定 (`locked`)。
4. **`omnicard_tcg`**：OmniCard_TCG 萬能卡牌（`cardCode`、`expansion`、`C`–`SEC`、`summonSource`、`ownedCount`）。
5. **`karma_truth_log`**：5T 真相鎖與業力稽核軌跡（`TRUTH_LOCK` / `ALCHEMY` / `SUMMON` 與 `5T-XXXXXXXX` 雜湊指紋）。
6. **`second_brain`**：第二大腦筆記 (`semantic`)、隨手記 (`episodic`)、主堡日誌 (`chronicle`) 與精力效價快照 (`emotion`)。
7. **`rune_gennie_signal`**：異界符文串接通道 (`otherworld_rune`)、OmniGennie SSE 串流 (`gennie_sse`) 與跨分頁接力 (`broadcast_relay`)。
8. **`entropy_evolution`**：每週熵減煉金、星輝召喚數、協力週 Boss 傷害與星盤演化指標 (`entropyScore`)。

---

## 三、前端核心功能模組彙整

### 1. OmniCard_TCG 萬能卡牌與星輝召喚門
- **星輝召喚門 (`StarlightSummonGate.tsx`)**：消耗星輝進行單抽（1 點）或三連保底 SR+ 儀式（3 點），重複卡牌自動補償 `+12 碎片`，並支援 `60 碎片 -> +1 星輝` 淬鍊。
- **萬能卡牌收藏冊 (`TcgCodex124Tab.tsx` / `tcgCardArtwork.ts`)**：
  - 6 張實體 `.webp` 原畫 + 全 124 張程式化新藝術 SVG 紋章，確保 100% 卡牌具備縮圖與大圖。
  - 支援收藏進度條、6 階稀有度收集統計列（`SEC`–`C` 點擊篩選）、9 大系列篩選、陣營篩選、排序（卡號 / 費用 / 稀有度）與「僅顯示已收錄」切換。
  - **點兩下 / 長按放大 (`CardZoomLightbox.tsx`)**：開啟 63×88 全息放大卡面，完整呈現戰術解說、關鍵字詞條拆解與世界觀背景檔案。
- **8 件現實化神器庫 (`tcgRealityCatalog.ts`)**：可裝備並改寫系統計算與獎勵規則。

### 2. 五大貨幣動態曲線 (`rpgStore.ts`)
- **碎片經濟乘數 (`computeShardEconomyMultiplier`)**：依連勝與等級最高提供 `1.75x` 收益。
- **能量溢位自動轉化 (`applyCappedEnergyWithOverflow`)**：星輝／魂能滿 `9` 時，溢位點數自動轉化為 `+10 碎片` 與 `+3 星盤碎片`。
- **建築與技能成長曲線**：`computeBuildingUpgradeCost`（平滑複利）與 `computeSkillTrainCost`（隨階級遞增並享連勝熟練加成）。

### 3. 異界符文與 10 大獨創機制
- **異界符文 (`OtherworldRunesTab.tsx`)**：6 格外部 APP 插槽（Gmail、Google Calendar `.ics` 匯出、Notion、GitHub、Google Drive、Cloudflare Edge + 自訂鑄造）與四階共鳴加成（最高 +20% XP / 12 元素全充能）。
- **10 大獨創機制 (`omniInnovations.ts` / `InnovationsPanel.tsx`)**：熵減煉金爐、效價天氣、跨分頁/跨裝置接力、語音轉 TCG 卡牌、業力時間軸、非同步協力週 Boss、AI 代理分派、生理節律難度調諧器、實體聖物深層連結 (`?relic=`)、SVG 五維戰報卡 (`5T-XXXXXXXX` 浮水印)。

### 4. 九欄對稱導覽、萬能精靈聊天室與 `CollapsibleDeckCard` 介面系統
- **九欄對稱導覽 (`OmniCitadelApp.tsx`)**：將原本側欄＋5 分頁重構為「4 頁 + 中央『萬能精靈』主鍵 + 4 頁」的單頁聚焦導覽（`Alt+1`–`Alt+9`），移除重複側邊欄 (`.citadel-side-outer`)，並在各分頁頂部提供 `omnigennie-bridge-bar` 直達萬能精靈對話。
- **萬能精靈 AI 聊天室 (`gennie`, `Alt+5`)**：整合全盤戰術雷達 4 顆快捷晶片、Workers AI SSE 串流回覆（自動串接 Workers AI `@cf/baai/bge-base-en-v1.5` + pgvector 語意記憶檢索），支援 `/junaikey locks`（七鎖健檢）與 `/junaikey audit`（5T 稽核快篩），每則回覆附帶「複製 / 轉任務 / 存智庫 / 銘刻」4 鍵操作。
- **全自動萬能知識分身 (`OmniNoteTab.tsx` + `rpgStore.ts` + `index.ts`)**：支援單筆與批次 (`syncAllSecondBrainNotesToCloud`) 同步觸發 `POST /api/sync` 自動 768 維向量化、`POST /api/search/semantic` 與 `POST /api/search/backfill`、`cloneHistory` 多輪脈絡與相似度引述、一鍵「沉澱為新 OmniNote / 轉為 Quest / 交給 OmniGennie 深化」，以及 Workers Cron (`0 16 * * *`) `runScheduledEntropyAlchemy` 自動蒸餾 `entropy_evolution`。
- **摺疊卡片集合 UI (`citadel/CollapsibleDeckCard.tsx`)**：所有工作區卡片支援單卡收合/展開與頂部「全部收合 / 全部展開」，搭配「8 大貨幣狀態列」收合持久化與 `Ctrl+K` 指令面板整合。

---

## 四、已落實的工程最佳實踐

1. **強型別單一真理來源與共享契約**：`src/shared/contracts/apiContracts.ts` 與 `src/domain/registry.ts` 同時驅動前後端 TypeBox 驗證與 JSON Schema 相容性閘門。
2. **模組化 Edge 路由 (`src/routes/*`)**：將原本單體 `worker.ts` 拆分為 `gennie.ts`、`junaikey.ts`、`rpgAlchemy.ts`、`saas.ts` 與 `telemetry.ts` 五個高內聚 Hono 子路由。
3. **7 道自動化品質閘門 (`verify-all.mjs`)**：每次建置必檢全域 `.ts/.tsx` TypeScript 嚴格型別、Vitest 5 單元與邊界測試、Tailwind CSS、Vite 7 React、Schema 基線/現況/相容性。
4. **17 項 Playwright E2E 與 RWD 防線 (`e2e/smoke.spec.ts`)**：涵蓋 API 401/SaaS 守衛、`os.html` 與 `index.html` 在 `mobile (390x844)` / `tablet (768x1024)` / `desktop (1280x800)` 的零水平溢出檢查、9 分頁中央 OmniGennie AI 聊天室（含 `/junaikey locks` 與 `/junaikey audit`）互動流程、貨幣列/`CollapsibleDeckCard` 收合持久化、戰報卡匯出，以及 `OmniNote` 知識分身多輪反芻與 `OmniGennie` 串聯測試。
5. **邊緣安全防禦與可觀測性**：CORS 白名單、JWT 驗票、Durable Objects 限流、128KB Payload 限制、全域安全 HTTP 標頭、`wrangler.toml` `[observability]` 結構化日誌與追蹤、`supabase.ts` Workers 專用 Client（`AbortSignal.timeout` + 安全重試）、Supabase `migration.sql` 複合/GIN 索引與 `SET search_path` 強化，以及生產/開發依賴零漏洞。
6. **PWA 離線優先與跨平台 CI/CD**：`sw.js` Network-first 程式碼更新與 Background Sync，搭配 GitHub Actions 自動建置部署至 GitHub Pages 與 Cloudflare Workers。
7. **完整文件化**：[README.md](../README.md)、[冒險者手冊](./ADVENTURER_MANUAL.md)、[API 文件](./API.md) 與 [開發者指南](./DEVELOPER_GUIDE.md) 同步對齊現行程式碼庫。
