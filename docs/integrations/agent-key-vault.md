# Agent Key Vault 集成（金鑰庫）

更新：2026-12-30　狀態：文件與站頁已落地；未在 iSH 本機編譯驗證

## 一、目的

JunAiKey 七鎖之四是「金鑰庫」。過去這一鎖停在規格層：講清楚「值不進上下文」，
但沒有可執行的元件。Agent Key Vault（`akv`）把這件事做成 CLI 與 MCP server，
本集成把它接到本站與代理流程。

來源：`https://github.com/DPHidalgo/agent-key-vault`（MIT，v0.3.1，Rust 2024）。

## 二、它解決什麼

代理要能用 API，就必須拿到密鑰；密鑰一旦進入上下文，就等於進入了紀錄、日誌與模型視窗。
akv 的做法是把「值」關在庫裡，只給代理四種受限出口：

```
值不出庫    akv http NAME -- <curl 參數>      代理自己打 API，明文不回頭
命令代跑    akv run --env-file .env -- <cmd>  變數以佔位符注入，子程序回吐再換回
一次性碼    akv code otp NAME                  TOTP／HOTP 現算，不落檔
人在迴路    akv request → exit 3 → akv wait   代理等核可，不是等聊天室
```

加密：XChaCha20-Poly1305 封存；解鎖用 Argon2id（128 MiB 工作記憶體）。
庫存會產出 125 bit 救援碼。MCP 版刻意不提供「執行命令」與「讀值」兩項能力。

## 三、與 JunAiKey 的對位

| 需求 | akv 對應 | 落地 |
| --- | --- | --- |
| 金鑰庫 | 庫檔加密、名字可見值加密 | `vault` + entries |
| Trustworthy | `get` 預設關閉，逐條放行 | `request`／`approve` |
| Traceable | 核可與取用留名字與時間 | `wait` 補回請求 |
| Transparent | 掃描與洩漏偵測只列位置不列值 | `scan`／`leaks` |
| Tangible | `.env` 改寫 `akv://NAME` 直接可用 | `run --env-file` |

「對 5T 的交代」是本集成的落地對位，不是協議原文。

## 四、安裝

桌面版自 Releases 取 macOS（dmg）、Windows（exe）、Linux（deb／rpm／AppImage），
GUI 為主控台，`akv` CLI 隨附。原始碼可自行 `cargo build`（Rust 2024）。

**本機現況**：iSH／aarch64-musl 沒有預編譯產物，Rust 2024 + Argon2 編譯成本高，
本次未在本機驗證；iOS 沒有原生安裝路徑。所有數字皆引自上游 README。

## 五、MCP 接法

```json
{ "mcpServers": { "akv": { "command": "akv", "args": ["mcp"] } } }
```

代理守則（寫進系統提示）：

1. 要打 API 用 `http`，不要問值。
2. 收到 `exit 3` 就 `wait`，不改寫請求、不繞路。
3. 輸出永遠打碼；名字可入紀錄，值不可。

## 六、CI 與守門

```
akv hook on            # pre-commit 擋洩漏（需 git 2.54 以上）
akv leaks --staged     # CI 一關，只看已進索引的內容
```

注意：`--staged` 模式的檢查範圍有限，未被追蹤的檔案不在其中；`hook` 的實際攔阻行為
依 git 版本而異，需在本機實測後才寫進「必過關卡」。

## 七、站頁

`frontend/vault/index.html`（自帶 CSS，無外部依賴，LINE 內可開）：
四道邊界、鎖位對映、指令速查、MCP 設定、落地五步、誠信聲明。

## 八、待驗證

1. 在 x86 Linux 或 macOS 實機建置並跑過 `request → wait → approve` 全鏈路。
2. `akv hook on` 在 git 2.54 上實際攔阻效果。
3. MCP 客戶端（Claude Desktop／其他）掛載後的工具清單是否與 CLI 一致。
4. 若可行，評估 aarch64 預編譯或容器化，讓 iOS／VPS 端也能用。
## CI 洩漏關卡（不依賴 akv）

Pages 工作流新增 guard job，在任何建置前先跑 `sh tools/secret-scan.sh`：
掃 tracked 文字檔（`git ls-files`），比對 AWS／GitHub／Slack／Google／Stripe／OpenAI 形式金鑰、JWT 與私鑰標頭，命中即 fail，只輸出檔名與行號，值不外印。

- `sh tools/secret-scan.sh --staged`：本地提交前對位（等同桌面版 `akv leaks --staged` 的角色，但不需要 akv 二進位）。
- `sh tools/secret-scan.sh --commit <sha>`：CI 對該推送提交的變更再掃一次。
- 第二層熵值：`tools/entropy.awk` 掃 24–64 字元、需同時含大小寫與數字、排除純 hex／URL／data URI，Shannon 熵 ≥ 4.3 即命中（只印前 3 字元）。`SECRET_SCAN_ENTROPY=0` 可關。
- 自訂前綴：專案根放 `.secret-patterns`，每行一條 `grep -E` 片段（`#` 註解），會併入樣式層。
- 已知限制：熵值層可能與高隨機的設計常數／測試資料衝突，屆時用 `.secret-patterns` 反向排除或區域 allowlist；`sb_publishable_`（Supabase 公開金鑰）已刻意放行，`sb_secret_` 會擋。CI 仍不安裝 akv。
