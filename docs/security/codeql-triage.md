# code scanning 分流紀錄（CodeQL, javascript-typescript）

掃描設定：`.github/workflows/codeql.yml`（security-and-quality、push main＋每週一 03:17＋手動）。
2026-12-31 首次掃描 30 筆，修完 os.html 渲染層後剩 26 筆，其中 1 筆（#6）已 dismiss 為 false positive，其餘待逐筆處理。

## 已修

| 規則 | 位置 | 處理 |
| --- | --- | --- |
| js/xss | frontend/os.html 渲染層 | 新增 `esc()`，app 名稱／id／emoji／模組欄位／視窗標題／services／metrics 全部跳脫（6 筆降為 2 筆） |

## 已分流（保留紀錄，非隱藏）

| 規則 | 位置 | 判定 | 理由 |
| --- | --- | --- | --- |
| js/xss | frontend/os.html:218, 332 | false positive | 資料源為同源靜態 `state` 與萬用字元清理後的模組清單；`esc()` 已處理 `& < > " '`，CodeQL 不認自訂 sanitizer 才會續報 |
| js/xss-through-dom | frontend/character/app.js:76, 115 | won't fix | 角色站 demo，讀的是自家 `data-*` 與內嵌 JSON，無遠端輸入；改寫成 textContent 會動到整站渲染 |
| js/xss-through-dom | esggo-sync-worker/public/omni_origin_rpg_demo.html:217 | won't fix | 單檔 demo，內容寫死 |
| js/clear-text-storage-of-sensitive-data | worker／前端 Supabase client | won't fix | Supabase 官方 SDK 以 localStorage 保存 session，屬設計行為；改用 cookie 需整套 SSR 改造 |
| js/remote-property-injection | worker | 待處理 | 需逐筆看是否用 `Object.create(null)` 或白名單即可關閉 |
| js/unused-local-variable、useless-comparison-test | 多處 | 待清理 | 無風險，順手清理即可 |

## 原則

1. 不因為「想讓數字歸零」而 dismiss；每筆要嘛修、要嘛寫理由。
2. 新增頁面若用 `innerHTML` 拼字串，一律先過 `esc()`。
3. 規則集維持 security-and-quality：warning 有雜訊，但抓得到 log injection、file-system-race 這類實際風險。