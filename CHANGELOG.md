# Changelog

All notable changes to JunAiKey Dashboard will be documented in this file.

## [2.1.0] - 2026-12-27

### ✨ Added
- **V3 融合版視覺與雙軌主題**（#40, #41, #44, #46）：
  - 預設 `data-theme="v3-light"` 暖象牙羊皮紙 `#FFF9ED`，右上支援 `☀️/🌙` 切換回 `data-theme="v1-dark"` 深色聖殿（偏好持久化於 `localStorage['junaikey_ui_theme_v3']`）。
  - 建檔 **44 組正典陣營框四重無障礙編碼**（主色 × 6 框形 × 6 紋樣 × 徽記字，`tcgFactionFrames.ts` / `FactionFrameBadge.tsx`）與雙版卡背。
  - 124 張圖鑑、四格漫畫 PNG 匯出與全站核心彈窗全面接入 V3 陣營框；新增 V1 / V2 / V3 風格比較文件（`docs/ART_STYLE_V1_VS_V2.md`）。
- **新手漫畫與實繪卡面**（#36）：新增 6 話一頁式 4 格漫畫（PNG 下載／儲存）、畢業免費 3 連抽獎勵包與 20 張 OmniCard_TCG 實繪 WebP 卡面（`frontend/cards/`）。
- **跨頁橋接與 junaikeyOS 啟動器**（#30, #34）：`omnimanga.html` 換話廣播 `manga_progress`，`SyncWorkbench` 即時顯示閱讀進度，`os.html` 內建 OmniManga 視窗啟動器。
- **Supabase 會員狀態與權限管理**（#37, #42）：新增 `20261227000500_membership_status_profiles.sql`、`GET/PATCH /api/saas/admin/members`（支援 `owner` 與 `admin` 角色）及統一 JWT 同步。
- **Build-time Service Worker 預快取**（#31）：新增 `inject-sw-precache.mjs`，於 Pages 建置時自動注入靜態資源清單與內容雜湊快取版本（`omnicitadel-v25-<hash>`）。
- **正式文件與治理**（#25, #39, #43, #45）：重寫並同步根目錄 `README.md`、升級 `junaikey-branch-inspector` 技能。

### 🎨 Improved
- 消除漫畫、PNG 匯出、3D 翻牌、Vault 圖鑑與全站彈窗之文字截斷／跨頁裁切，加入 `.no-break-inside` 與 `@media print` 規則（#40, #46）。
- 清除剩餘 `border-l-4` 與 `line-clamp`，強化行動端高度相容性（`dvh` → `svh`，#29）。
- GitHub Actions 升級至 Node 24 majors（#43）。
- 強化 Storage RLS 政策與 InitPlan 效能（#27, #32）；收斂 `omni-cloud-hub` 錯誤處理與 UI 警告提示（#26, #28）。

### 🔧 Fixed
- `os.html` 改用本地建置 `css/tailwind.css` 與相對路徑 `./sw.js`（修正 Pages 上 `/frontend/sw.js` 404，#35）。
- 重新產生 `esggo-sync-worker/public/output.css` 補齊 TCG 被動協同徽章類別（#33）。
- 清理重複的 `manga_progress` PR（關閉 #38，保留 #34）。

## [2.0.0] - 2024-12-07

### ✨ Added
- 三頁籤導航系統 (儀表板/模組/歷史)
- 模組詳情彈窗視窗
- WebSocket 即時數據推送
- 連線狀態指示器
- Font Awesome 圖標系統
- 活動日誌彩色編碼
- 歷史數據趨勢圖表
- 深色模式完整優化

### 🎨 Improved
- 漸層動畫效果
- 卡片懸停互動
- KPI 數值動態更新
- 響應式排版優化
- Chart.js 顏色自適應

### 🔧 Fixed
- 深色模式對比度問題
- 行動裝置顯示優化

## [1.0.0] - 2024-12-07

### ✨ Added
- 初始版本上線
- 12 大萬能模組監控
- 即時 KPI 儀表板
- 深色模式支援
- GitHub Pages 部署
