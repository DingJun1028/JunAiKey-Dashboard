# JunAiKey Dashboard

多模型對話與系統儀表板，純靜態前端（HTML + Tailwind CDN + ES modules + Service Worker），部署於 GitHub Pages。

- 線上：<https://dingjun1028.github.io/JunAiKey-Dashboard/>
- 對話頁：`ai-chat.html`
- 開發聖典頁：`canon.html`（唯讀正典 PDF 入口）
- 角色與動作集：`character/`（萬能代理視覺設定、14 式動作卡；線上 <https://dingjun1028.github.io/JunAiKey-Dashboard/character/>）

## 頁面與檔案

| 路徑 | 說明 |
| --- | --- |
| `index.html` | 儀表板：KPI、模組卡、活動記錄；可進入對話頁 |
| `ai-chat.html` | 對話頁：設定端點／模型／金鑰；金鑰只存本機 `localStorage` |
| `canon.html` | 開發聖典：AIOS MECE v5.0 與開發者聖典 v3.1 入口、摘要、雜湊與下載 |
| `character/index.html` | 角色與動作集：兩相、14 式動作卡、表情、動態原則、提示詞；由 `tools/deploy.sh` 發佈（來源在 `/var/minis/shared/character`） |
| `css/styles.css` | 全域樣式（含對話框置中、深色主題、手機排版） |
| `js/app.js` | 儀表板主程式：狀態管理、渲染、錯誤分級、無障礙播報 |
| `js/chat.js` | 對話程式：設定持久化、歷史、錯誤提示分級 |
| `js/utils.js` | 共用工具：Store、Storage、ThemeManager、SW 註冊、離線偵測 |
| `manifest.json` | PWA manifest（`id`、`start_url`、`scope`、shortcuts、icons） |
| `sw.js` | Service Worker：預快取、離線回退、版本化快取 |
| `tools/proxy.py` | 本機同源代理 + 靜態伺服器（`127.0.0.1:8080`） |
| `tools/release.sh` | 發佈前處理：內容雜湊、更新 `?v=` 與 SW `CACHE_VERSION` |
| `tools/check.py` | 系統自檢：manifest 欄位、引用檔案、版本一致、SW 預快取、JS/Python 語法 |
| `tools/test-chat.mjs` | 對話頁回歸測試：假上游 ＋ linkedom，驗證送出→解析→回覆渲染 |
| `404.html` | Pages 自訂 404，導回儀表板／對話頁 |
| `.nojekyll` | 停用 Jekyll 處理，確保原樣輸出 |
| `docs/ARCHITECTURE.md` | 分層、啟動順序、資料流、快取與版本機制 |
| `docs/canon/` | 正典庫：兩份 PDF 與版本／雜湊索引（不覆寫既有版本） |

> 架構細節見 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)。

## 對話頁設定

右上 ⚙／⚙️ 開啟設定：

- **端點**：OpenAI 相容 base URL，前端會自動接上 `/chat/completions`
  預設 `https://cloud.nanomuse.cn/v1`
- **模型**：例如 `qwen-3.5-397b`
- **金鑰**：只寫入本機瀏覽器 `localStorage`，不上傳第三方

## 跨源與代理（重要）

靜態頁直接呼叫 `cloud.nanomuse.cn` 會被 CORS 擋下（端點不回 `Access-Control-Allow-Origin`）。要能用，需同源或允許 CORS 的代理：

```sh
python3 tools/proxy.py            # 127.0.0.1:8080：靜態伺服 + /api/* 代理（需常駐）
```

本機使用：開 <http://127.0.0.1:8080/ai-chat.html>。`chat.js` 在 `localhost`／`127.0.0.1` 會優先把請求送到同源 `/api/chat/completions`（即代理），失敗才退回設定的端點；代理未起時會明確提示 404。端點欄因此可留預設。
代理只綁 `127.0.0.1`，請求轉發至 `NANOMUSE_UPSTREAM`（預設 `https://cloud.nanomuse.cn/v1`）。

> 部署在 https 頁面時，代理也必須是 https，否則會被 mixed content 規則阻擋。

## 離線與快取

- Service Worker 由 `js/utils.js`、`js/chat.js` 以 `import.meta.url` 相對註冊，支援子目錄部署
- 預快取：`index.html`、`ai-chat.html`、`canon.html`、`css/styles.css`、`css/tailwind.css`、三支 JS、`manifest.json`、兩張 icon
- 導覽請求為 network-first，靜態資源為 stale-while-revalidate
- 取取名稱帶 `CACHE_VERSION`，改版時由 `tools/release.sh` 同步 bump，避免「HTML 改版、SW 供舊頁」

## 開發與發佈

```sh
node --check js/app.js js/chat.js js/utils.js   # 語法檢查
python3 tools/check.py                         # 系統自檢（發佈前必跑）
python3 -m http.server 8895                     # 快速預覽
npm i && node tools/test-chat.mjs                # 對話頁回歸（假上游，需從專案根跑）
npm run build:css                               # 改到 class 時重建本地 Tailwind（產物要提交）
node tools/test-status.mjs                       # 儀表板狀態條回歸（假 SW／假 CI）
git config core.hooksPath .githooks && chmod +x .githooks/pre-push   # 啟用推送前守門
sh tools/release.sh                             # 重算雜湊、更新 ?v= 與 CACHE_VERSION（收尾內建自檢）
git push origin gh-pages                        # 推 gh-pages，Pages 約 15–60 秒部署
```

`release.sh` 會把 `css/styles.css`、`css/tailwind.css`、`js/app.js`、`js/utils.js`、`js/chat.js`、`manifest.json`、`sw.js`（結構）與兩張 HTML 的雜湊合成單一版本號，並印出更新後的引用行供核對；自檢不過即中止。

CI：`.github/workflows/check.yml` 於 push／PR 跑同一套自檢，並驗證 `release.sh` 冪等（重跑不得產生未提交變動）。

## 知識庫（正典）

`docs/canon/` 收錄兩份唯讀正典，入口為 [`canon.html`](canon.html)：

- [AIOS-MECE-Synergy-Matrix-v5.0.pdf](docs/canon/AIOS-MECE-Synergy-Matrix-v5.0.pdf)：64 節點、12 MECE 維度、53 條索引
- [JunAiKey-Developer-Canon-v3.1.pdf](docs/canon/JunAiKey-Developer-Canon-v3.1.pdf)：OmniHeart／5T／A-B-C-D 標籤、LiquidGlass v3、零幻覺驗算

版本、大小與 SHA-256 見 [`docs/canon/README.md`](docs/canon/README.md)。更新時另存新版本，不覆寫。

## 已知限制

- `browser_use` 無人模式不能按鈕互動；對話功能以 `linkedom` 模擬 DOM 實跑驗證（非專案內）
- 金鑰無法從 App 環境帶入，使用者需手動貼上
- GitHub Pages 為純靜態，不提供 `/api`；線上要能用必須自備 https 代理
- `tools/proxy.py` 僅綁 localhost，勿對外開放
- Tailwind 已本地建置（無 CDN）；改 class 後忘記 `npm run build:css` 會少樣式，`release.sh` 不會替你重建

## 版本與授權

- 版本：以 `sw.js` 的 `CACHE_VERSION` 與 `?v=` 為準
- 授權：MIT，見 `LICENSE`