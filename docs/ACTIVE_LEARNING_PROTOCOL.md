# 主動學習協議（Active Learning Protocol）

> 改編自 MIT 授權專案 [`shuo4476-ship-it/muse-active-learning`](https://github.com/shuo4476-ship-it/muse-active-learning)（原始思路：[@HoneyBiu](https://x.com/HoneyBiu)），並與本倉庫的 `scripts/junaikey-loop.mjs`（JunAiKey v1.3.2 核准邊界與 5T 協議）及 `omni_learning` / `omni_memory`（映射至 `second_brain`）對齊。

## 一、定位與互補關係

| 模組 | 角色 |
|---|---|
| `scripts/junaikey-loop.mjs` | 自主授權成長閉環（健檢 → `verify:all` 6 道實效閘門 → E2E → `npm audit` → `smoke:prod` → `learn.py` 誠實記帳） |
| `docs/memory/METHODS.md` | **經使用者確認且滿意**的可重用方法庫（避免重複踩坑與盲試） |
| `active-learning` Skill | 遇阻、結果不符、準備降標／換方案時的標準決策與沉澱流程 |

## 二、JunAiKey 紅線（絕不自動執行）

與 `scripts/junaikey-loop.mjs` 保持完全一致，下列動作一律須經使用者明確核准：
- 正式部署（`deploy`）
- 資料庫變更（`DB migration`）
- 密鑰／權限／帳號異動
- 破壞性刪除操作（含受保護分支與未合併分支）
- 付款行為
- PR 合併（`PR 合併`）

## 三、四步標準流程

1. **判斷問題與續接狀態**：非技術問題直接答；紅線事項交由使用者核准；同一問題若已有流程，從目前步驟續接。
2. **先查方法庫，查無才搜**：
   - 先查閱 [`docs/memory/METHODS.md`](memory/METHODS.md) 與現有 skills。
   - 若無適用紀錄，依「官方文件 → GitHub → 公開社群」順序查詢。
   - **對外搜尋前必做去敏**：移除密鑰、token、個資、內部 URL、本機路徑與未公開架構細節。
3. **確認後試用與驗收**：
   - 試用新方案前說明**理由、限制、授權（License）、權限與費用**，等待使用者確認。
   - 核對結果符合確認範圍且使用者滿意後，才允許寫入方法庫。
4. **記錄與誠實記帳**：
   - 在 `docs/memory/METHODS.md` 維護「使用次數」、「改進次數」、「最後更新」與「升級狀態」。
   - 與本機驗證搭配時，使用 `node esggo-sync-worker/scripts/verify-all.mjs`（6/6 實效閘門，不覆蓋 `schemas/baseline.schema.json`）。

## 四、獨立 Skill 升級門檻（5 次 / 2 次）

- 同一方法**累計成功使用 ≥ 5 次**，且**經實測並獲使用者認可的改進 ≥ 2 次**，才向使用者提議升級為獨立 skill（提議一次並記錄決定）。
- 獲批並確認新 skill 可正常載入後，將該條目精簡為單行索引：
  `### <方法名稱> → 已升級為 skill：<skill-name>`

## 五、授權與致謝

本文件所採納之主動學習工作流與方法庫模板概念改編自 [shuo4476-ship-it/muse-active-learning](https://github.com/shuo4476-ship-it/muse-active-learning)（MIT License）。
