# JunAiKey 方法庫（Active Learning Methods）

> 僅記錄**經使用者確認、實測有效且滿意**的可重用方法。詳細規則見 [`docs/ACTIVE_LEARNING_PROTOCOL.md`](../ACTIVE_LEARNING_PROTOCOL.md)。
> 模板概念改編自 [shuo4476-ship-it/muse-active-learning](https://github.com/shuo4476-ship-it/muse-active-learning)（MIT License）。

## 紀錄模板

### <方法名稱>
- **解決的問題**：
- **方案 / 倉庫**：`<owner/repo 或官方文件 URL>`
- **用法**：`<關鍵指令或步驟>`
- **限制**：`<License、收費、權限、頻率限制等>`
- **使用次數**：1
- **改進次數**：0
- **最後更新**：YYYY-MM-DD
- **升級狀態**：未達門檻（達「使用 ≥ 5 次、改進 ≥ 2 次」後才提議）

<!--
改進記錄範例（實測通過且獲使用者認可才累加）：
- 改進紀錄：YYYY-MM-DD — <簡述改進內容>

升級核准後並驗證獨立 skill 可用後，將整條精簡為單行索引：
### <方法名稱> → 已升級為 skill：<skill-name>
-->

---

## 已驗證方法

### JunAiKey 分支整合 PR-ONLY 巡檢流程
- **解決的問題**：在 `main` 會自動觸發 Cloudflare Worker 與 GitHub Pages 正式部署的前提下，安全整合多條遠端分支而不造成跨 repo 污染、無關歷史衝突或未審核部署。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（搭配遠端排程 `0 9 * * *` `Asia/Taipei`）
- **用法**：`git fetch origin '+refs/heads/*:refs/remotes/origin/*' --prune` → 排除 `gh-pages`／無共同祖先／跨 repo 污染分支 → 語意擷取至新分支 → 於 `esggo-sync-worker/` 跑 `node scripts/verify-all.mjs`（6/6，不覆蓋 `schemas/baseline.schema.json`）→ 僅開 PR，待 CI 全綠由人核准合併。
- **限制**：須遵守 `scripts/junaikey-loop.mjs` 紅線（不自動合併、不刪未合併／受保護分支）；若無安全淨差異則不產空 PR。
- **使用次數**：4
- **改進次數**：2
- **最後更新**：2026-12-27
- **升級狀態**：未達門檻（使用 4/5，改進 2/2；主要改進：2026-12-27 修復 `verify-all.mjs` 不覆蓋 baseline；2026-12-27 於 `pages.yml` 補齊 PR Tailwind/Vite 建置檢查與 `main` Branch Protection）

### JunAiKey 服務八實體持久化映射（零 DB Migration）
- **解決的問題**：`esggo-sync-worker/src/junaikeyService.ts` 原寫入 `module_health` / `omni_memory` / `task_flow`，不在 `omniesggo_master` 8 實體 `CHECK` 限制內且靜默吞錯。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（PR #11）
- **用法**：使用 `JUNAIKEY_ENTITY_MAP` 映射至 `rune_gennie_signal` / `second_brain` / `quest_dispatch` 並以 `meta.kind` 區隔，讀寫一律檢查 Supabase `{ error }` 並回傳真實 `persisted`。
- **限制**：若未來需要獨立資料表或跨使用者 `user_id` RLS 隔離，須另行核准 production DB migration。
- **使用次數**：1
- **改進次數**：0
- **最後更新**：2026-12-27
- **升級狀態**：未達門檻（使用 1/5，改進 0/2）
