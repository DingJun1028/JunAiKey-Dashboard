# JunAiKey-Dashboard — Agent 協作與被動路由規則

> 本規則整合 [`docs/ACTIVE_LEARNING_PROTOCOL.md`](docs/ACTIVE_LEARNING_PROTOCOL.md) 與 MIT 授權之 [`shuo4476-ship-it/muse-active-learning`](https://github.com/shuo4476-ship-it/muse-active-learning) 路由設計，對所有在此倉庫執行的 AI 代理自動生效。

## 主動學習與被動守護（強制路由）

| 觸發情境 | 調用技能 / 流程 |
| --- | --- |
| 任務卡住、結果不符，或準備換方案、降低標準、請使用者付費或補充資訊 | `active-learning`（先查 `docs/memory/METHODS.md`，查無才去敏搜尋） |
| 任何改碼、整合分支、PR、CI、外部查詢或排程巡檢任務 | `junaikey-passive-guard`（全程去敏、PR-ONLY 紅線、6/6 `verify-all` 閘門） |
| 同一方法累計使用 ≥ 5 次且經核可改進 ≥ 2 次 | 向使用者提議一次升級為獨立 skill，獲批後精簡為方法庫單行索引 |

## 倉庫不變量與紅線（PR-ONLY）

1. **禁止未核准自動執行**：`deploy`、production `DB migration`、密鑰／權限異動、刪除未合併或受保護分支（含 `gh-pages`）、付款操作與 `PR 合併`。
2. **`main` 分支保護**：必過 `Typecheck & Vitest`（含 Schema 向後相容檢查）與 `build`（Tailwind + Vite）；禁止 force-push 與刪除 `main`。
3. **驗證基準**：推送 PR 前於 `esggo-sync-worker/` 執行 `node scripts/verify-all.mjs`（6/6 實效閘門），**不要**在檢查前執行 `schema:baseline` 覆蓋 `schemas/baseline.schema.json`。
4. **回報前自我核對**：按使用者最後確認的範圍核對交付；若發現缺項或不符，立即調用或續接 `active-learning`。
5. **跨面範圍**：`index.html`（主城）、`os.html`（junaikeyOS）、`omnimanga.html`（OmniManga 萬能漫畫）、`/api/junaikey/*`（Edge Worker）與 `scripts/junaikey-loop.mjs`（跨平台閉環）。
