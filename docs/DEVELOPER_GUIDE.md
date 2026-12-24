# JunAiKey Dashboard 開發者指南

本指南說明 **JunAiKey × OmniCitadel** 的本地開發環境、模組化前後端架構、共享 TypeBox 契約、7 道品質閘門與 14 項 Playwright E2E 測試流程。

---

## 快速開始

### 環境需求
- Node.js 20+ 與 npm 10+
- Cloudflare Wrangler CLI（隨專案 devDependencies 安裝）
- Windows 執行 `.sh` 腳本請使用 Git Bash

### 安裝與啟動
```bash
# 1. 安裝 Worker 與前端依賴
npm --prefix esggo-sync-worker install

# 2. 同步根目錄 .env 至 esggo-sync-worker/.dev.vars
npm run env:sync

# 3. 啟動本地開發伺服器 (Cloudflare Workers + Vite)
npm run dev
```

---

## 專案結構

```text
JunAiKey-Dashboard/
├── package.json                               # 根目錄統一編排腳本
├── frontend/                                  # PWA 靜態殼與 Vite 建置輸出 (dist/)
├── docs/                                      # 架構、API、手冊與開發文件
└── esggo-sync-worker/                         # Cloudflare Worker + React 18 核心專案
    ├── wrangler.toml                          # Workers AI, Queues, RateLimiterDO, Cron 設定
    ├── playwright.config.ts                   # Playwright E2E 設定
    ├── e2e/smoke.spec.ts                      # 14 項 E2E 測試
    ├── scripts/verify-all.mjs                 # 7 道品質閘門驗證腳本
    └── src/
        ├── index.ts                           # Worker 進入點 (fetch / queue / scheduled / DO)
        ├── worker.ts                          # Hono 主應用（掛載 src/routes/*）
        ├── routes/                            # 模組化路由 (gennie, junaikey, rpgAlchemy, saas, telemetry)
        ├── middleware/                        # 日誌與冪等性中介層 (syncLogger, idempotency)
        ├── shared/contracts/apiContracts.ts   # 前後端共享 TypeBox API 契約
        ├── domain/                            # 8 大實體 Schema (registry.ts)、HLC、Merkle SHA-256
        └── client/                            # React 18 + Tailwind CSS v3 前端
            ├── OmniCitadelApp.tsx             # 9 分頁對稱導覽與主工作台
            ├── rpgStore.ts                    # RPG 狀態、SSE 串流與離線同步
            └── citadel/
                └── CollapsibleDeckCard.tsx    # 可收合卡片集合元件
```

---

## 前端架構要點

1. **九欄對稱導覽 (`OmniCitadelApp.tsx`)**：採用「4 頁 + 中央『萬能精靈』(`gennie`, `Alt+5`) + 4 頁」的底部對稱導覽列（`.citadel-bottom-nav`），嚴格維持單頁聚焦（無重複側欄），支援 `Alt+1`–`Alt+9` 與 `Ctrl+K` 指令面板。
2. **萬能精靈 AI 聊天室**：位於中央第 5 分頁，連線 `/api/gennie/think/stream` (SSE)，提供 4 顆戰術雷達快捷晶片，每則回覆附帶「複製 / 轉任務 / 存智庫 / 銘刻」操作列。
3. **`CollapsibleDeckCard` 集合 UI (`src/client/citadel/CollapsibleDeckCard.tsx`)**：所有分頁卡片皆使用可收合面板元件，支援「全部收合 / 全部展開」與「8 大貨幣狀態列」持久化收合。
4. **離線優先同步**：結合 `localStorage`、`IndexedDB`、`BroadcastChannel` 與 Service Worker (`frontend/sw.js` 的 `omnicitadel-hlc-sync`)。

---

## 後端與契約架構要點

1. **模組化 Hono 路由 (`src/routes/*.ts`)**：`worker.ts` 透過 `app.route('/api', ...)` 掛載 `gennie.ts`、`junaikey.ts`、`rpgAlchemy.ts`、`saas.ts` 與 `telemetry.ts`。
2. **共享 TypeBox 契約 (`src/shared/contracts/apiContracts.ts`)**：前後端共用請求／回應 Schema，確保執行期驗證與編譯期型別一致。
3. **單表多實體 (`src/domain/registry.ts`)**：8 個 `entityType` 透過 TypeBox AOT `TypeCompiler` 驗證並以 `Object.freeze()` 保護後寫入 Supabase `omniesggo_master`。

---

## 品質驗證與測試

```bash
# 執行 7 道完整品質閘門（Typecheck, Vitest, Tailwind CSS, Vite build, Schema 基線/現況/相容性）
npm run verify:all

# 執行 14 項 Playwright E2E 測試
# 包含：5 項 API 守衛/SaaS 測試、6 項 os.html/index.html 三視窗 RWD 測試、
# 2 項 9 分頁中央 OmniGennie AI 聊天室流程測試、1 項貨幣列/CollapsibleDeckCard/Ctrl+K 持久化測試
npm run test:e2e

# 部署 Cloudflare Worker
npm run deploy
```
