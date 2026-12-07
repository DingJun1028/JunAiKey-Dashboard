# JunAiKey Dashboard

多模型對話與系統儀表板，純靜態前端（HTML + Tailwind CDN + ES modules），部署在 GitHub Pages。

- 線上：<https://dingjun1028.github.io/JunAiKey-Dashboard/>
- 對話頁：`ai-chat.html`

## 頁面

| 路徑 | 說明 |
| --- | --- |
| `index.html` | 儀表板：KPI、模組卡、活動記錄；點「AI 對話」模組卡會進對話頁 |
| `ai-chat.html` | 對話頁：設定端點／模型／金鑰，金鑰只存本機 `localStorage` |
| `manifest.json` | PWA manifest（`start_url`、`scope` 皆為相對路徑） |
| `sw.js` | Service Worker：預快取、離線回退、版本化快取 |

## 對話頁設定

右上 ⚙️ 開啟設定：

- **端點**：OpenAI 相容的 base URL，會自動接上 `/chat/completions`
  預設 `https://cloud.nanomuse.cn/v1`
- **模型**：例如 `qwen-3.5-397b`
- **金鑰**：只寫入本機瀏覽器的 `localStorage`，不上傳到任何第三方

## 跨源與代理（重要）

靜態頁直接呼叫 `cloud.nanomuse.cn` 會被 CORS 擋下（端點不回 `Access-Control-Allow-Origin`）。
若要可用，需要一個同源或允許 CORS 的代理：

```sh
python3 tools/proxy.py            # 127.0.0.1:8080：靜態伺服 + /api/chat/completions 代理
```

本機使用：開 <http://127.0.0.1:8080/ai-chat.html>，端點填 `http://127.0.0.1:8080/api`。
代理只綁 `127.0.0.1`，請求轉發到 `NANOMUSE_UPSTREAM`（預設 `https://cloud.nanomuse.cn/v1/chat/completions`）。

> 部署在 https 頁面時，代理也必須是 https，否則會被 mixed content 規則擋下。## 離線與安裝

- Service Worker 由 `js/utils.js` 與 `js/chat.js` 以 `import.meta.url` 相對註冊，支援子目錄部署
- 預快取含 `index.html`、`ai-chat.html`、`js/app.js`、`js/chat.js`、`js/utils.js`、CSS、manifest 與圖示
- 首次連網載入後即可離線開啟；快取名稱由 `tools/release.sh` 的內容雜湊驅動

## 開發與發佈

```sh
node --check js/*.js
python3 -m http.server 8895        # 快速預覽
sh tools/release.sh                # 重算內容雜湊、更新 ?v= 與 SW CACHE_VERSION
git push origin HEAD               # 推 gh-pages，Pages 約 15–60 秒部署
```

`release.sh` 會把 `css/styles.css`、`js/app.js`、`js/utils.js`、`js/chat.js`、兩張 HTML 的雜湊合成單一版本號，避免「HTML 改版但 SW 供舊頁」。

## 已知限制

- `browser_use` 無人模式不能按鈕互動，對話功能靠 `linkedom` 模擬 DOM 實跑驗證（`/tmp/tc3`，非專案內）
- 金鑰無法從 App 環境帶入，使用者需手動貼上
- GitHub Pages 為純靜態，不提供 `/api`，線上要能用必須自備 https 代理
- `tools/proxy.py` 僅綁 localhost，勿對外開放