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

### JunAiKey 分支整合 PR-ONLY 巡檢流程 → 已升級為 skill：junaikey-branch-inspector
- **說明**：累計使用滿 5 次且改進滿 2 次，已於 2026-12-27 獲使用者核准升級為獨立自訂技能 `junaikey-branch-inspector`（封裝八步巡檢、紅線防護、merge-tree 查驗與 6/6 驗證閘門）。

### JunAiKey 服務八實體持久化映射（零 DB Migration）
- **解決的問題**：`esggo-sync-worker/src/junaikeyService.ts` 原寫入 `module_health` / `omni_memory` / `task_flow`，不在 `omniesggo_master` 8 實體 `CHECK` 限制內且靜默吞錯。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（PR #11）
- **用法**：使用 `JUNAIKEY_ENTITY_MAP` 映射至 `rune_gennie_signal` / `second_brain` / `quest_dispatch` 並以 `meta.kind` 區隔，讀寫一律檢查 Supabase `{ error }` 並回傳真實 `persisted`。
- **限制**：若未來需要獨立資料表或跨使用者 `user_id` RLS 隔離，須另行核准 production DB migration。
- **使用次數**：1
- **改進次數**：0
- **最後更新**：2026-12-27
- **升級狀態**：未達門檻（使用 1/5，改進 0/2）

### 新增全域 XP 被動加成時保留新手 1 節點基準值
- **解決的問題**：在 `esggo-sync-worker/src/client/heroStarChartEngine.ts` 新增跨星盤或全域 XP 被動共鳴加成時，若解鎖條件為 `>= 1`（預設新手已開啟 1 個節點 `radiant-b1-n1`），會改變新手初始 XP 結算，導致 `rpgStore.test.ts` 中 4 個固定基準值斷言（如 `100`、`50`、`20`）失敗。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（PR #21）
- **用法**：將新手預設已達成之外的新增 XP 被動共鳴門檻設為 `hermesUnlockedCount >= 2`（或另行綁定首次主動解鎖行為／盟軍旗），並於新增後立即在 `esggo-sync-worker/` 執行 `node scripts/verify-all.mjs` 驗證既有 `rpgStore.test.ts` 基準與新被動測試同時通過。
- **限制**：僅適用於不打算同步重算新手期平衡公式的增量型被動加成；若遊戲設計明確要求新手即生效，須先與維護者確認並同步調整基準測試。
- **使用次數**：1
- **改進次數**：0
- **最後更新**：2026-12-27
- **升級狀態**：未達門檻（使用 1/5，改進 0/2）

### Expand-and-Contract 零停機欄位回退（`42703`/`PGRST204` + `try/catch`）
- **解決的問題**：在 Supabase schema 新增可選欄位（如 `user_id`、`membership_tier`、`membership_status`）時，若程式碼比 production migration 先部署（或測試 mock 未實作 `.from()`），會觸發 `42703` / `PGRST202` / `PGRST204` 或例外導致 API 500。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（PR #23、PR #37）
- **用法**：讀寫新欄位時先執行完整查詢；若捕捉到 `42703`、`PGRST202` 或 `PGRST204`（欄位／RPC 尚未存在），自動回退至舊欄位集合或預設安全值（例如 `free` / `active`），並於非關鍵讀取端點以 `try/catch` 防禦性降級，確保 PR 合併順序與正式環境 migration 完全解耦。
- **限制**：僅適用於具安全預設值的可選／擴充欄位；涉及強制權限隔離或不可缺欄位仍須在 migration 套用後移除舊回退路徑，並搭配 trigger + 欄位權限防止提權。
- **使用次數**：2
- **改進次數**：1
- **最後更新**：2026-12-28
- **升級狀態**：未達門檻（使用 2/5，改進 1/2）
- 改進紀錄：2026-12-28 — PR #37 於 `getProfileById` 補上 `try/catch` 防禦性降級，避免測試 mock 缺少 `sb.from` 或暫時性連線異常造成 `/api/saas/account` 回傳 500。

### 歷史無關孤立分支的二元快速排除（`git merge-base` 快篩）
- **解決的問題**：在歷經倉庫架構重組（如早期 `backend/` 結構遷移至 `esggo-sync-worker/`）之專案中，巡檢大量歷史遠端分支、Dependabot 舊分支或孤立分支時，若直接比對樹或嘗試 merge，會耗費不必要的下載與衝突計算開銷，甚至誤將不相容歷史併入。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（`junaikey-branch-inspector`）
- **用法**：巡檢前先針對候選分支執行 `git merge-base origin/main <branch>`；若指令返回非零退出碼（無共同祖先），直接歸類為無關歷史（unrelated history）並予以排除，跳過後續 `git merge-tree` 比對。
- **限制**：僅適用於確認為孤立歷史分支之篩選；若分支是跨倉庫 fork 或需進行 `git merge --allow-unrelated-histories` 之特殊遷移情境，須經維護者人工確認。
- **使用次數**：1
- **改進次數**：0
- **最後更新**：2026-12-28
- **升級狀態**：未達門檻（使用 1/5，改進 0/2）


### Dependabot Major Peer-Dependency 衝突分流（React 18 vs `@types/react-dom@19`）
- **解決的問題**：Dependabot 單獨將 `@types/react-dom` 升級至 `19.x`（或跨大版型別包）時，會要求 peer `@types/react@^19`，與鎖定 `react@18.x` 的專案在 `npm ci` 階段發生 `ERESOLVE` 失敗。
- **方案 / 倉庫**：`DingJun1028/JunAiKey-Dashboard`（PR #74 分流、`junaikey-passive-guard`）
- **用法**：先檢視失敗 job 的 `npm ci` peer tree；若確認為大版型別跨界且無意同步升級主框架（React 18 → 19），直接附上 peer 衝突理由關閉該 Dependabot PR，**禁止**以 `--legacy-peer-deps` 硬繞過。
- **限制**：僅適用於未排入框架大版遷移之被動依賴升級；若確定要升 React 19，須單獨開立完整遷移 PR 並通過 `verify-all` 6/6 與 E2E。
- **使用次數**：1
- **改進次數**：0
- **最後更新**：2026-12-31
- **升級狀態**：未達門檻（使用 1/5，改進 0/2）
