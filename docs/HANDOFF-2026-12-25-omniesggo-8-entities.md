# OmniGennie RPG（JunAiKey-Dashboard）交接與缺口審視（2026-12-25）

這份文件由 Freebuff 對話建立，記錄本對話成果與 Supabase「八實體」現況審視。此分支從 `main`（`2bf12c6`）建立，未改動 `main`。

## 一、本對話完成的工作（位於 OmniOA_ESG）

> 注意：本對話前期工作的倉庫是 `DingJun1028/OmniOA_ESG`，不是本倉庫。

- PR #14 已合併到 OmniOA_ESG `main`：`d009684`（merge commit）。
- 內容：設定頁幫助／隱私 modal、AI 寫作風格提示詞、通知開關、modal 置中與 ESC／aria、手機版修正、OAuth callback 與 Worker 端點、報告編輯器與內容庫重用。
- 驗證（合併前於該倉庫）：`npm run build` 成功、`npm test` 21 pass / 0 fail；GitHub checks 全部通過。
- 未部署正式站；未改動 Supabase production。

## 二、Supabase 八實體現況（production）

- 專案：`achguefnmctyfprajdsl`（Omniesggo，唯一 ACTIVE）。
- 表：`public.omniesggo_master`（單表多實體）。
- `entity_type` CHECK 限 8 類：`quest_dispatch`、`economy_pulse`、`citadel_layout`、`omnicard_tcg`、`karma_truth_log`、`second_brain`、`rune_gennie_signal`、`entropy_evolution`。
- 現有資料 4 筆、3 類：`second_brain` 2、`quest_dispatch` 1、`rune_gennie_signal` 1；其餘 5 類 0 筆。
- RLS：所有登入者可 SELECT 全部列；寫入只限 `service_role`。表已加入 Realtime。
- RPC：`upsert_omniesggo_if_newer`（只 service_role）、`match_omniesggo_entities`（authenticated）。

## 三、缺口與建議（依優先度）

| 優先 | 缺口 | 建議 |
|---|---|---|
| P0 | `junaikeyService.ts` 寫入 `module_health`、`omni_memory`、`task_flow`，不在 8 實體 CHECK 內，且錯誤被 catch 吞掉；這些資料目前不會持久化 | 對映到 8 實體之一或另建表；不要吞錯 |
| P0 | `omniesggo_master` 無 `user_id`，SELECT 政策 `using (true)`；所有登入者讀到全部列，Realtime 推播全部變更 | 若屬個人資料，加 `user_id` 並改 RLS |
| P0 | `omniCoreKernel.ts` 使用固定 id（`rpg-economy-xp`、`rpg-layout-citadel` 等），而 `id` 是全域主鍵，跨使用者會互相覆寫 | 改使用者前綴或複合主鍵 |
| P0 | `get_omni_cloud_stats()` 查 `omniesggo_master.user_id`，但表無此欄；前端 `fetchOmniCloudStats` 會失敗 | 修正函式 |
| P1 | Repo 只有 1 個 `migration.sql`；production 有 31 筆 migration 記錄（含 `rpg_*`、`oesg_*`、`omnispace_*`、`v2_8_entities_*` 等） | 補齊 migration 或重建 baseline |
| P1 | Edge Function `omni-cloud-hub` 已在線上（`/health` 200），但 repo 只有 `sync-webhook`；`sync-webhook` 無認證／簽章 | 把原始碼收進 repo；加驗證或移除 |
| P1 | `omniesggo-assets` bucket：所有登入者可讀全部物件 | 若屬個人檔案，改成依 `auth.uid()` 路徑隔離 |
| P2 | sync baseUrl 不一致（`useSyncStore.ts` 用 `sync.esggo.co`，部分元件寫死 `workers.dev`） | 統一設定來源 |
| P2 | `.wrangler/tmp` 6 個檔案（約 3.2 MB）被 git 追蹤 | `git rm --cached` 移除 |
| P2 | `omniesggo_master` 向量索引用 ivfflat（lists=100）而資料僅 4 筆 | 先用 hnsw 或不建索引 |
| P2 | 23 個測試檔本輪未執行（相依未安裝） | 跑 `npm ci && npm run verify` |

## 四、下一步

1. 修正 `junaikeyService.ts` 的 entity_type 對映。
2. 決定 `omniesggo_master` 是否為個人資料；若是，新增 `user_id` 與 RLS（需 production migration 核准）。
3. 修正 `get_omni_cloud_stats()`。
4. 補齊 Supabase migration 版控與 `omni-cloud-hub` 原始碼。
