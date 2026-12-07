# JunAiKey 架構說明

純靜態 PWA，無後端建置；所有狀態留在瀏覽器，唯一外部依賴是對話用的模型端點。

## 分層

| 層 | 檔案 | 職責 |
|---|---|---|
| 展示 | `index.html`、`ai-chat.html` | 語意標記與版面；只負責掛載 |
| 共享 | `js/utils.js` | `Store`（狀態＋訂閱）、`ThemeManager`、格式化、SW 註冊 |
| 應用 | `js/app.js`、`js/chat.js` | 儀表板 13 張模組卡的渲染與事件；對話狀態機與 API 呼叫 |
| 服務 | `sw.js`、`tools/proxy.py` | 離線快取與導航備援；本機同源代理 |
| 建置 | `tools/release.sh`、`tools/check.py`、`.github/workflows/check.yml` | 版本雜湊、系統自檢、CI 守門 |

## 頁面啟動順序1. HTML 以 `?v=<雜湊>` 載入 `css/styles.css` 與各 JS（ES module）。
2. `utils.js` 先還原主題：讀 `localStorage`，未設定則跟隨 `prefers-color-scheme`，寫入 `<html data-theme>`。
3. `app.js` 建 `Store` → 首次 `render()` → `store.subscribe(render)`，此後狀態變動即重繪。
4. `chat.js` 讀 `junAiKey.chat.config` 與 `junAiKey.chat.history`，設定模型標籤與金鑰提示，渲染歷史訊息。
5. 兩頁都自行註冊 Service Worker（`../sw.js`，scope 為站根）。

## 資料流

**儀表板**：DOM 事件 → `store.setState(patch)` → 訂閱回呼 → `render()` 重繪受影響區塊。無虛擬 DOM，重繪範圍以模組卡為單位。

**對話**：送出 → 追加使用者訊息到 `history` → 立即持久化並顯示 → `POST {base}/chat/completions`（Bearer 金鑰、`messages` 帶最近 20 輪）→ 解析 `choices[0].message.content` → 追加回覆。錯誤依狀態碼分級（401/403 金鑰、429 限流、404 端點、≥500 上游、TypeError/CORS 連線），不把上游 HTML 原文倒給使用者。## 端點與代理

- 預設端點：`https://cloud.nanomuse.cn/v1`，請求路徑 `/chat/completions`。
- 該端點不保證回 CORS，瀏覽器直連會失敗。解法是 `tools/proxy.py`：以 `http://127.0.0.1:8080` 同時供靜態檔並把 `POST /api/chat/completions` 轉發上游；把對話設定端點改成 `http://127.0.0.1:8080/api`（金鑰照填）即成同源。
- 代理金鑰可放環境變數 `NANOMUSE_API_KEY`，前端請求帶的 `Authorization` 優先。

## 快取與版本

- `sw.js` 預快取清單：`./`、兩頁 HTML、三支 JS、`css/styles.css`、`manifest.json`、兩個圖示。
- 導航請求「網路優先、失敗回落快取、再回落 `./index.html`」；靜態資源「快取優先、背景更新」。
- `CACHE_VERSION` = 8 碼雜湊（`css`＋`app`＋`utils`＋`chat`＋兩張 HTML 去 `?v=`＋`sw.js` 去版本行＋`manifest.json`）。任何一項改動都會換版，`activate` 清掉舊 cache。
- 改檔後的固定流程：`sh tools/release.sh` → `python3 tools/check.py`（已內建）→ `git push origin gh-pages`；CI 會擋掉未重算雜湊或引用斷鏈的提交。

## 部署

GitHub Pages，來源分支 `gh-pages`。推送後 15–60 秒生效；`?v=` 對不上就代表 CDN 仍供舊頁，等一輪即可。## 擴充點

- **新增模組卡**：在 `index.html` 的卡片容器加一節（沿用既有 `data-*` 結構），於 `app.js` 的資料表與 `render()` 各補一筆。
- **換模型**：對話頁右上 ⚙ 的「模型」欄，或 `chat.js` 的 `DEFAULT_CONFIG.model`。
- **換端點**：同上設定框；持久化在 `localStorage`，換機不帶走。

## 已知限制

- 金鑰只存在單一瀏覽器，無帳號、無跨裝置同步。
- 沒有後端，訊息歷史不會上雲；換瀏覽器即從零開始。
- 代理需自己起（`python3 tools/proxy.py`），Pages 上沒有代理端點。
- SW 只在 https 或 `localhost` 生效；`file://` 預覽不會有離線能力。
- 版本雜湊只涵蓋被引用的資源；新增檔案記得同步 `sw.js` 預快取與 `check.py`。