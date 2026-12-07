# JunAiKey 架構說明

純靜態 PWA，無後端建置；狀態留在瀏覽器。外部依賴只有對話模型端點與 GitHub API（總司令台取 CI）。

## 分層

| 層 | 檔案 | 職責 |
|---|---|---|
| 展示 | `index.html`、`ai-chat.html`、`canon.html` | 語意標記與版面；只負責掛載 |
| 共享 | `js/utils.js` | `Store`（狀態＋訂閱）、`ThemeManager`、格式化、SW 註冊 |
| 應用 | `js/app.js`、`js/chat.js` | 模組卡＋總司令台；對話狀態機與 API |
| 服務 | `sw.js`、`tools/proxy.py` | 離線快取與導航備援；本機同源代理 |
| 建置 | `tools/release.sh`、`tools/check.py`、`npm run build:css` | 版本雜湊、系統自檢、本地 Tailwind |
| 測試 | `tools/test-chat.mjs`、`tools/test-status.mjs` | linkedom headless 回歸 |
| 守門 | `.githooks/pre-push`、`.github/workflows/check.yml` | 本地推送前把關、CI 覆核 |

## 頁面啟動順序

1. HTML 以 `?v=<雜湊>` 載入 `css/styles.css` 與 ES module JS。
2. `utils.js` 還原主題：`localStorage` → 未設定跟隨系統 → 寫 `<html data-theme>`。
3. `app.js` 建 `Store` → 首次 `render()` → `subscribe(render)`；`initSystemStatus()` 非阻塞抓版本與 CI。
4. `chat.js` 讀 `config`／`history`，設模型標籤、渲染歷史，並註冊 SW。
5. 兩頁各自以 `new URL('../sw.js', import.meta.url)` 註冊，scope 站根。

## 資料流

- 儀表板：`Store` 持有模組資料；渲染後 `subscribe` 負責「資料變了就重畫」。
- 總司令台：載入即抓同源 `sw.js` 讀 `CACHE_VERSION`；再打 `api.github.com/.../actions/runs?per_page=1` 取最新 run；`online/offline` 事件同步連線格。任何失敗降級 `n/a`，不擋主頁。
- 對話：使用者訊息進 `history` → 依端點序打 API → 成功渲染回覆；失敗分級（badkey／ratelimit／notfound／network／cors）並移除最後一筆使用者訊息，避免污染上下文。

## 端點與代理

對話依序嘗試：`location` 為 localhost／127.0.0.1 時先打同源 `/api/chat/completions`，否則（或 404）再打設定端點。`tools/proxy.py` 只綁 `127.0.0.1:8080`，把 `/api/chat/completions` 轉發到 `cloud.nanomuse.cn` 並補 CORS 標頭；金鑰不落盤。

## 快取與版本

- `release.sh` 依 css／tailwind.css／app／utils／chat／index／ai-chat（去 `?v=`）／sw（抹版本行）／manifest 算 8 碼雜湊，寫回 HTML 的 `?v=` 與 `sw.js` 的 `CACHE_VERSION`；冪等可重跑。
- SW：導航 network-first，失敗時依請求路徑回 `ai-chat.html` 或 `index.html`；靜態資產 stale-while-revalidate；預快取 12 筆（含本地 tailwind.css 與 canon.html）。
- 換版後舊 cache 於 `activate` 清除。

## 測試與守門

- `python3 tools/check.py`：manifest 欄位與圖示、HTML 本地引用、`?v=` 與 SW 版本一致、無外部 script／style（禁 CDN）、預快取路徑、JS/Python 語法（8 項）。
- `node tools/test-chat.mjs`：假上游驗送出→解析→渲染與 404 回退。
- `node tools/test-status.mjs`：假 SW／假 GitHub API 驗三格；`CASE=fail` 驗斷網降級、`CASE=cache` 驗 10 分鐘快取命中時零請求。
- `npm run verify` 一次跑完；`.githooks/pre-push` 推送前跑版本冪等＋上列全部；CI `check` 於 push 覆核。

## 部署

gh-pages 分支即站台根；push 後 Pages 自動部署。版本一致性以線上 `sw.js` 的 `CACHE_VERSION` 為準。

## 擴充點

- 新模組：`js/app.js` 的模組資料表＋卡片模板；跑 release 與自檢。
- 新工具：`tools/` 加腳本，納入 `check.py` 語法檢查與 `verify`。

## 已知限制

- 樣式已本地化：無 CDN 也能離線完整渲染；改 class 需重跑 `npm run build:css` 並提交產物。
- 純靜態無後端：Pages 上對話必被 CORS 擋，只能靠同源代理（本機）。
- GitHub API 匿名每小時 60 次，超過時 CI 格顯示 `n/a`。
- 儀表板模組指標為展示樣本，非真實監控數據。
- iSH 的 `/var/minis` 掛載不認 chmod：鉤子需複製到可執行路徑（如 `/root/jk-hooks`）。
